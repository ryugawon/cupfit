"""DB에서 데이터를 꺼내 services(계산 함수)에 넘겨주는 연결 코드.

계산 규칙은 services/ 에 있고, 여기서는 '무엇을 읽고 무엇을 저장할지'만 다룹니다.
"""
from collections import defaultdict
from datetime import date, timedelta

import pandas as pd
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import today
from app.models import Forecast, Ingredient, InventoryCount, Menu, RecipeItem, Sale, StoreSetting, Supplier
from app.services.forecast import forecast_for_date
from app.services.ordering import (
    RecipeRow, days_until_empty, ingredient_needs, order_packs, packs_needed,
)


def today_plus(days: int) -> date:
    """오늘(한국 시간)에서 days일 뒤 날짜. 내일 = today_plus(1)"""
    return today() + timedelta(days=days)


WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"]


def date_label(d: date) -> str:
    """2026-12-13 → '12.13 (토)'"""
    return f"{d.month}.{d.day:02d} ({WEEKDAYS[d.weekday()]})"


def get_store_name(db: Session) -> str:
    row = db.get(StoreSetting, "store_name")
    return row.value if row else ""


def active_menus(db: Session) -> list[Menu]:
    return list(db.scalars(select(Menu).where(Menu.is_active).order_by(Menu.sort_order)))


def menu_ids_by_name(db: Session) -> dict[str, int]:
    """판매 엑셀의 메뉴 이름을 맞춰볼 사전 (우리 가게에서 파는 메뉴만)."""
    return {m.name: m.id for m in active_menus(db)}


def sales_df(db: Session) -> pd.DataFrame:
    rows = db.execute(select(Sale.date, Sale.menu_id, Sale.qty)).all()
    return pd.DataFrame(rows, columns=["date", "menu_id", "qty"])


def last_sales_date(db: Session) -> date | None:
    return db.scalar(select(func.max(Sale.date)))


def save_sales(db: Session, daily: pd.DataFrame) -> int:
    """날짜·메뉴별 판매를 저장. 이미 있으면 덮어써요(같은 파일을 두 번 올려도 두 배가 안 되게)."""
    if daily.empty:
        return 0
    existing = {
        (s.date, s.menu_id): s
        for s in db.scalars(select(Sale).where(Sale.date.in_(set(daily["date"]))))
    }
    for row in daily.itertuples(index=False):
        key = (row.date, int(row.menu_id))
        if key in existing:
            existing[key].qty = int(row.qty)
        else:
            db.add(Sale(date=row.date, menu_id=int(row.menu_id), qty=int(row.qty)))
    db.commit()
    return len(daily)


def recipe_rows(db: Session, menu_ids: list[int]) -> list[RecipeRow]:
    rows = db.execute(
        select(RecipeItem.menu_id, RecipeItem.ingredient_id, RecipeItem.amount, Menu.batch_size)
        .join(Menu, Menu.id == RecipeItem.menu_id)
        .where(RecipeItem.menu_id.in_(menu_ids))
    ).all()
    return [RecipeRow(*r) for r in rows]


def used_ingredients(db: Session, menu_ids: list[int]) -> list[Ingredient]:
    """선택한 메뉴들의 레시피에 들어가는 재료 목록."""
    return list(db.scalars(
        select(Ingredient)
        .where(Ingredient.id.in_(select(RecipeItem.ingredient_id).where(RecipeItem.menu_id.in_(menu_ids))))
        .order_by(Ingredient.sort_order)
    ))


# ---------- 예측 ----------

def make_forecast(db: Session, target: date, save: bool = True) -> list[dict]:
    """target 날짜의 메뉴별 예측을 계산하고(저장도 하고) 메뉴 정보와 함께 돌려줘요."""
    menus = active_menus(db)
    ids = [m.id for m in menus]
    preds = forecast_for_date(sales_df(db), ids, target) if ids else []
    saved = {f.menu_id: f for f in db.scalars(select(Forecast).where(Forecast.target_date == target))}
    by_id = {m.id: m for m in menus}
    results = []
    for p in preds:
        row = saved.get(p["menu_id"])
        if save:
            if row is None:
                row = Forecast(target_date=target, menu_id=p["menu_id"], predicted=0, low=0, high=0)
                db.add(row)
            if (row.predicted, row.low, row.high) != (p["predicted"], p["low"], p["high"]):
                row.predicted, row.low, row.high = p["predicted"], p["low"], p["high"]
                row.adopted = None  # 예측이 바뀌면 예전 채택은 무효
        menu = by_id[p["menu_id"]]
        results.append({
            **p,
            "name": menu.name,
            "category": menu.category,
            "is_baked": menu.is_baked,
            "adopted": row.adopted if row else None,
        })
    if save:
        db.commit()
    return results


def adopt_forecast(db: Session, target: date) -> int:
    """'모두 채택': 미리 굽는 디저트의 추천 수량을 그대로 채택해요."""
    make_forecast(db, target)
    rows = db.scalars(
        select(Forecast).join(Menu, Menu.id == Forecast.menu_id)
        .where(Forecast.target_date == target, Menu.is_baked)
    ).all()
    for r in rows:
        r.adopted = r.predicted
    db.commit()
    return len(rows)


# ---------- 재고 ----------

def latest_stock(db: Session, item_type: str, on_or_before: date) -> dict[int, tuple[int, date]]:
    """품목별 가장 최근 마감 재고: {item_id: (수량, 입력한 날짜)}"""
    rows = db.scalars(
        select(InventoryCount)
        .where(InventoryCount.item_type == item_type, InventoryCount.date <= on_or_before)
        .order_by(InventoryCount.date)
    ).all()
    result = {}
    for r in rows:  # 날짜 순으로 덮어쓰니 마지막 값이 가장 최근
        result[r.item_id] = (r.qty, r.date)
    return result


def save_inventory(db: Session, day: date, items: list[dict]) -> int:
    existing = {
        (r.item_type, r.item_id): r
        for r in db.scalars(select(InventoryCount).where(InventoryCount.date == day))
    }
    for it in items:
        key = (it["item_type"], it["item_id"])
        if key in existing:
            existing[key].qty = it["qty"]
        else:
            db.add(InventoryCount(date=day, item_type=it["item_type"], item_id=it["item_id"], qty=it["qty"]))
    db.commit()
    return len(items)


# ---------- 발주 ----------

def build_orders(db: Session, target: date, stock_day: date) -> dict:
    """거래처별 발주 목록.

    - 매일 주문하는 거래처: target 하루치 필요량 기준
    - 주 1회 거래처(원두): target부터 7일치 필요량 기준 + 며칠 뒤 떨어지는지
    """
    menus = active_menus(db)
    ids = [m.id for m in menus]
    sales = sales_df(db)
    recipes = recipe_rows(db, ids)

    day_qty = {p["menu_id"]: p["predicted"] for p in forecast_for_date(sales, ids, target)} if ids else {}
    week_qty: dict[int, int] = defaultdict(int)
    for k in range(7):
        for p in forecast_for_date(sales, ids, target + timedelta(days=k)) if ids else []:
            week_qty[p["menu_id"]] += p["predicted"]

    need_day = ingredient_needs(day_qty, recipes)
    need_week = ingredient_needs(dict(week_qty), recipes)
    stock = latest_stock(db, "ingredient", stock_day)

    groups: dict[int | None, dict] = {}
    for ing in used_ingredients(db, ids):
        sup: Supplier | None = ing.supplier
        weekly = sup is not None and sup.order_cycle == "weekly"
        need_amount = need_week.get(ing.id, 0.0) if weekly else need_day.get(ing.id, 0.0)
        stock_packs, stock_date = stock.get(ing.id, (0, None))
        need = packs_needed(need_amount, ing.pack_size)
        line = {
            "ingredient_id": ing.id,
            "name": f"{ing.name} {ing.pack_label}",
            "pack_name": ing.pack_name,
            "need_amount": round(need_amount, 1),
            "unit": ing.unit,
            "need_packs": need,
            "stock_packs": stock_packs,
            "stock_entered": stock_date is not None,
            "order_packs": order_packs(need, stock_packs),
            "days_left": days_until_empty(stock_packs, ing.pack_size, need_week.get(ing.id, 0.0) / 7)
            if weekly else None,
        }
        key = sup.id if sup else None
        if key not in groups:
            groups[key] = {
                "supplier_id": key,
                "name": sup.name if sup else "거래처 미지정",
                "note": sup.note if sup else "",
                "order_cycle": sup.order_cycle if sup else "daily",
                "sort": sup.sort_order if sup else 999,
                "items": [],
            }
        groups[key]["items"].append(line)

    suppliers = sorted(groups.values(), key=lambda g: g["sort"])
    for g in suppliers:
        g.pop("sort")
    order_lines = [i for g in suppliers for i in g["items"] if i["order_packs"] > 0]
    return {
        "target_date": target.isoformat(),
        "stock_date": max((d for _, d in stock.values()), default=None),
        "suppliers": suppliers,
        "order_supplier_count": sum(1 for g in suppliers if any(i["order_packs"] > 0 for i in g["items"])),
        "order_item_count": len(order_lines),
        "missing_stock": any(not i["stock_entered"] for g in suppliers for i in g["items"]),
    }
