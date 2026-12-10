"""샘플 카페로 둘러보기 / 내 가게로 시작하기."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import today
from app.db import get_db
from app.seed.sample_store import has_own_data, is_sample, load_sample, reset_all

router = APIRouter(prefix="/api/sample", tags=["샘플"])


@router.post("/load")
def load(db: Session = Depends(get_db)):
    if has_own_data(db):
        raise HTTPException(409, "이미 내 가게 데이터가 있어서 샘플을 넣지 않았어요. 홈에서 내 가게를 확인해 주세요.")
    load_sample(db, today())
    return {"is_sample": True}


@router.post("/exit")
def exit_sample(db: Session = Depends(get_db)):
    """샘플을 지우고 처음 상태로. 샘플 모드가 아니면 아무것도 지우지 않아요."""
    if not is_sample(db):
        return {"reset": False}
    reset_all(db)
    return {"reset": True}
