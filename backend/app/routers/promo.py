"""남은 재고 홍보 (화면 05)."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import data
from app.config import today
from app.db import get_db
from app.services.promo import make_drafts, set_price

router = APIRouter(prefix="/api", tags=["홍보"])

SET_DRINK = "아메리카노"


@router.get("/promo")
def promo(db: Session = Depends(get_db)):
    now = today()
    tomorrow = data.today_plus(1)
    menus = data.active_menus(db)
    stock = data.latest_stock(db, "menu", now)
    leftovers = sorted(
        (m for m in menus if m.is_baked and m.id in stock and stock[m.id][1] == now and stock[m.id][0] > 0),
        key=lambda m: -stock[m.id][0],
    )
    if not leftovers:
        return {"leftover": None, "drafts": None}

    dessert = leftovers[0]
    qty = stock[dessert.id][0]
    drink = next((m for m in menus if m.name == SET_DRINK), None)
    price = set_price(dessert.price, drink.price if drink else None)
    weekday = data.WEEKDAYS[tomorrow.weekday()]
    return {
        "leftover": {"menu_id": dessert.id, "name": dessert.name, "qty": qty,
                     "shelf_life_days": dessert.shelf_life_days},
        "tomorrow_label": data.date_label(tomorrow),
        "set": {"drink": drink.name if drink else None, "price": price},
        "drafts": make_drafts(data.get_store_name(db), dessert.name, qty, weekday, price,
                              drink.name if drink else None),
    }
