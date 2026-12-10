"""오늘 밤 발주 (화면 07)."""
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import data
from app.config import today
from app.db import get_db

router = APIRouter(prefix="/api/orders", tags=["발주"])


@router.get("")
def get_orders(target: date | None = None, db: Session = Depends(get_db)):
    """target(기본: 내일) 판매에 필요한 재료를 오늘 밤 주문할 양으로 계산해요."""
    target = target or data.today_plus(1)
    return data.build_orders(db, target, stock_day=today())
