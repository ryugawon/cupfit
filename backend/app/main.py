"""CupFit 백엔드 시작점.

실행: (backend 폴더에서) uvicorn app.main:app --reload
API 문서: http://localhost:8000/docs  ← 브라우저로 열면 모든 API를 직접 눌러볼 수 있어요
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.routers import briefing, forecast, inventory, menus, orders, promo, sales, sample


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 서버가 켜질 때: DB 표를 최신 구조로 맞추고, 기본 메뉴를 넣어요.
    from app.init_db import init_db

    init_db()
    yield


app = FastAPI(title="CupFit API", lifespan=lifespan)


@app.get("/api/health")
def health():
    return {"ok": True}


for module in (menus, sales, forecast, inventory, orders, briefing, promo, sample):
    app.include_router(module.router)
