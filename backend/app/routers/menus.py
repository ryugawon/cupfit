"""메뉴·재료·레시피, 가게 설정, 온보딩 (화면 01, 02, 09)."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app import data
from app.config import today
from app.db import get_db
from app.models import Forecast, Ingredient, Menu, RecipeItem, StoreSetting
from app.schemas import MenuSelectionIn, MenuUpdateIn, StoreIn
from app.seed.sample_store import is_sample
from app.services.ordering import scale_recipe

router = APIRouter(prefix="/api", tags=["메뉴"])


@router.get("/status")
def status(db: Session = Depends(get_db)):
    """앱 첫 화면에서 '처음 쓰는 사람인지' 확인할 때 써요."""
    last = data.last_sales_date(db)
    return {
        "store_name": data.get_store_name(db),
        "onboarded": len(data.active_menus(db)) > 0,
        "has_sales": last is not None,
        "last_sales_date": last,
        "today": today(),
        "is_sample": is_sample(db),
    }


@router.put("/store")
def set_store(body: StoreIn, db: Session = Depends(get_db)):
    row = db.get(StoreSetting, "store_name") or StoreSetting(key="store_name", value="")
    row.value = body.store_name.strip()
    db.add(row)
    db.commit()
    return {"store_name": row.value}


def menu_summary(m: Menu) -> dict:
    return {
        "id": m.id, "name": m.name, "category": m.category, "is_baked": m.is_baked,
        "is_active": m.is_active, "price": m.price, "shelf_life_days": m.shelf_life_days,
        "batch_size": m.batch_size,
    }


@router.get("/menus")
def list_menus(include_inactive: bool = False, db: Session = Depends(get_db)):
    query = select(Menu).order_by(Menu.sort_order)
    if not include_inactive:
        query = query.where(Menu.is_active)
    return [menu_summary(m) for m in db.scalars(query)]


@router.post("/onboarding/menus")
def select_menus(body: MenuSelectionIn, db: Session = Depends(get_db)):
    """화면 02: 파는 메뉴를 고르면 그 메뉴만 '사용 중'으로 바꿔요."""
    found = set(db.scalars(select(Menu.id).where(Menu.id.in_(body.menu_ids))))
    if missing := set(body.menu_ids) - found:
        raise HTTPException(404, f"없는 메뉴 번호예요: {sorted(missing)}")
    db.execute(update(Menu).values(is_active=Menu.id.in_(body.menu_ids)))
    db.commit()
    ingredients = data.used_ingredients(db, body.menu_ids)
    return {"menu_count": len(found), "ingredients": [i.name for i in ingredients]}


@router.get("/onboarding/ingredients-preview")
def ingredients_preview(menu_ids: str = "", db: Session = Depends(get_db)):
    """화면 02 아래 안내: 고른 메뉴에 자동 연결될 원재료 (저장 전 미리보기)."""
    ids = [int(x) for x in menu_ids.split(",") if x.strip().isdigit()]
    return {"ingredients": [i.name for i in data.used_ingredients(db, ids)] if ids else []}


@router.get("/ingredients")
def list_ingredients(db: Session = Depends(get_db)):
    return [
        {"id": i.id, "name": i.name, "unit": i.unit, "pack_label": i.pack_label, "pack_name": i.pack_name}
        for i in db.scalars(select(Ingredient).order_by(Ingredient.sort_order))
    ]


@router.get("/menus/{menu_id}")
def menu_detail(menu_id: int, db: Session = Depends(get_db)):
    """화면 09: 레시피 + 내일 예측 수량 기준 필요량."""
    menu = db.get(Menu, menu_id)
    if menu is None:
        raise HTTPException(404, "메뉴를 찾을 수 없어요")
    tomorrow = data.today_plus(1)
    fc = db.scalar(select(Forecast).where(Forecast.target_date == tomorrow, Forecast.menu_id == menu_id))
    if fc is None and menu.is_active:
        data.make_forecast(db, tomorrow)
        fc = db.scalar(select(Forecast).where(Forecast.target_date == tomorrow, Forecast.menu_id == menu_id))
    tomorrow_qty = (fc.adopted if fc and fc.adopted is not None else fc.predicted) if fc else 0
    items = sorted(menu.recipe_items, key=lambda r: r.ingredient.sort_order)
    return {
        **menu_summary(menu),
        "recipe": [
            {
                "ingredient_id": r.ingredient_id,
                "name": r.ingredient.name,
                "unit": r.ingredient.unit,
                "amount": r.amount,
                "tomorrow_amount": round(scale_recipe(r.amount, menu.batch_size, tomorrow_qty)),
            }
            for r in items
        ],
        "tomorrow_qty": tomorrow_qty,
        "tomorrow_label": data.date_label(tomorrow),
    }


@router.put("/menus/{menu_id}")
def update_menu(menu_id: int, body: MenuUpdateIn, db: Session = Depends(get_db)):
    """레시피 수정. 같은 재료를 두 번 넣으면 거절해요."""
    menu = db.get(Menu, menu_id)
    if menu is None:
        raise HTTPException(404, "메뉴를 찾을 수 없어요")
    ids = [r.ingredient_id for r in body.recipe]
    if len(ids) != len(set(ids)):
        raise HTTPException(422, "같은 재료가 두 번 들어 있어요")
    known = set(db.scalars(select(Ingredient.id).where(Ingredient.id.in_(ids))))
    if set(ids) - known:
        raise HTTPException(422, "없는 재료가 들어 있어요")

    menu.price = body.price
    menu.shelf_life_days = body.shelf_life_days
    menu.batch_size = body.batch_size
    menu.recipe_items.clear()
    db.flush()  # 예전 레시피 줄을 먼저 지워야 같은 재료를 다시 넣을 수 있어요
    menu.recipe_items.extend(RecipeItem(ingredient_id=r.ingredient_id, amount=r.amount) for r in body.recipe)
    db.commit()
    return menu_detail(menu_id, db)
