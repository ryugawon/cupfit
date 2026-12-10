"""내일 판매 예측 (화면 06)."""
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import data
from app.db import get_db
from app.schemas import AdoptIn
from app.services.forecast import WEEKS, backtest_accuracy, weekday_effect

router = APIRouter(prefix="/api/forecast", tags=["예측"])


@router.get("")
def get_forecast(target: date | None = None, db: Session = Depends(get_db)):
    target = target or data.today_plus(1)
    items = data.make_forecast(db, target)
    sales = data.sales_df(db)
    ids = [i["menu_id"] for i in items]
    basis = items[0]["basis"] if items else "no_data"
    return {
        "target_date": target,
        "date_label": data.date_label(target),
        "weekday": data.WEEKDAYS[target.weekday()],
        "basis": basis,  # same_weekday | recent_days | no_data
        "weeks_used": items[0]["days_used"] if items and basis == "same_weekday" else 0,
        "weeks_wanted": WEEKS,
        "weekday_effect": weekday_effect(sales, target),
        "accuracy": backtest_accuracy(sales, ids, target) if ids else None,
        "items": items,
    }


@router.post("/adopt")
def adopt(body: AdoptIn, db: Session = Depends(get_db)):
    target = body.date or data.today_plus(1)
    count = data.adopt_forecast(db, target)
    return {"target_date": target, "adopted_count": count}
