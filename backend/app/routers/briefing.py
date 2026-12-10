"""홈 브리핑 (화면 04): 카드 4개에 필요한 데이터를 한 번에 내려줘요."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import data
from app.config import today
from app.db import get_db
from app.models import Forecast, Sale
from app.seed.sample_store import is_sample
from app.services.forecast import compare_result, forecast_for_date

router = APIRouter(prefix="/api", tags=["홈"])


def _yesterday_review(db, menus) -> dict:
    """어제 추천 vs 실제. 저장된 어제 예측이 없으면 '그때 데이터로 다시 계산한 값'을 써요."""
    yesterday = data.today_plus(-1)
    baked = [m for m in menus if m.is_baked]
    actual = {s.menu_id: s.qty for s in db.scalars(select(Sale).where(Sale.date == yesterday))}
    base = {"date": yesterday, "date_label": data.date_label(yesterday), "items": []}
    if not actual or not baked:
        return {**base, "status": "no_sales"}

    saved = {f.menu_id: f for f in db.scalars(select(Forecast).where(Forecast.target_date == yesterday))}
    source = "saved" if all(m.id in saved for m in baked) else "recomputed"
    if source == "recomputed":
        preds = forecast_for_date(data.sales_df(db), [m.id for m in baked], yesterday)
        recommended = {p["menu_id"]: p["predicted"] for p in preds}
    else:
        recommended = {
            m.id: saved[m.id].adopted if saved[m.id].adopted is not None else saved[m.id].predicted
            for m in baked
        }
    items = []
    for m in baked:
        rec, act = recommended.get(m.id, 0), actual.get(m.id, 0)
        items.append({"menu_id": m.id, "name": m.name, "recommended": rec, "actual": act,
                      "verdict": compare_result(rec, act)})
    return {**base, "status": "ok", "source": source, "items": items}


@router.get("/briefing")
def briefing(db: Session = Depends(get_db)):
    now = today()
    tomorrow = data.today_plus(1)
    menus = data.active_menus(db)
    forecast = data.make_forecast(db, tomorrow)
    orders = data.build_orders(db, tomorrow, stock_day=now)

    # 오늘 남은 디저트 (오늘 마감 재고를 입력했을 때만)
    menu_stock = data.latest_stock(db, "menu", now)
    leftovers = [
        {"menu_id": m.id, "name": m.name, "qty": menu_stock[m.id][0], "shelf_life_days": m.shelf_life_days}
        for m in menus
        if m.is_baked and m.id in menu_stock and menu_stock[m.id][1] == now and menu_stock[m.id][0] > 0
    ]
    leftovers.sort(key=lambda x: -x["qty"])

    order_lines = [
        {"name": i["name"], "order_packs": i["order_packs"], "pack_name": i["pack_name"]}
        for s in orders["suppliers"] for i in s["items"] if i["order_packs"] > 0
    ]

    return {
        "store_name": data.get_store_name(db),
        "is_sample": is_sample(db),
        "today": now,
        "tomorrow": tomorrow,
        "tomorrow_label": data.date_label(tomorrow),
        "is_weekend": tomorrow.weekday() >= 5,
        "has_sales": data.last_sales_date(db) is not None,
        "last_sales_date": data.last_sales_date(db),
        "bake": [f for f in forecast if f["is_baked"]],
        "bake_adopted": all(f["adopted"] is not None for f in forecast if f["is_baked"]) and any(
            f["is_baked"] for f in forecast),
        "orders": {
            "supplier_count": orders["order_supplier_count"],
            "item_count": orders["order_item_count"],
            "lines": order_lines,
            "missing_stock": orders["missing_stock"],
        },
        "leftovers": leftovers,
        "closing_entered_today": any(d == now for _, d in menu_stock.values()),
        "yesterday": _yesterday_review(db, menus),
    }
