"""마감 재고 입력 (화면 08)."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import data
from app.config import today
from app.db import get_db
from app.models import Ingredient, InventoryCount, Menu
from app.schemas import InventoryIn

router = APIRouter(prefix="/api/inventory", tags=["재고"])


@router.get("")
def get_inventory(day: date | None = None, db: Session = Depends(get_db)):
    """입력 화면용 목록. 그날 입력한 값이 없으면 가장 최근 값을 미리 채워줘요."""
    day = day or today()
    menus = [m for m in data.active_menus(db) if m.is_baked]
    ingredients = data.used_ingredients(db, [m.id for m in data.active_menus(db)])
    menu_stock = data.latest_stock(db, "menu", day)
    ing_stock = data.latest_stock(db, "ingredient", day)
    saved_today = db.scalar(select(InventoryCount.id).where(InventoryCount.date == day).limit(1)) is not None

    def row(item_type, item_id, name, stock):
        qty, when = stock.get(item_id, (0, None))
        return {"item_type": item_type, "item_id": item_id, "name": name, "qty": qty,
                "from_date": when}

    return {
        "date": day,
        "date_label": data.date_label(day),
        "saved": saved_today,
        "desserts": [row("menu", m.id, m.name, menu_stock) for m in menus],
        "ingredients": [
            {**row("ingredient", i.id, f"{i.name} {i.pack_label}", ing_stock), "pack_name": i.pack_name}
            for i in ingredients
        ],
    }


@router.put("")
def put_inventory(body: InventoryIn, db: Session = Depends(get_db)):
    for it in body.items:
        model = Menu if it.item_type == "menu" else Ingredient
        if db.get(model, it.item_id) is None:
            raise HTTPException(404, f"없는 품목이에요: {it.item_type} {it.item_id}")
    count = data.save_inventory(db, body.date, [it.model_dump() for it in body.items])
    return {"date": body.date, "saved_count": count}
