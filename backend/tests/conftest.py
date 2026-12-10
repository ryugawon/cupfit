"""테스트 공통 준비물.

- 테스트마다 메모리 속 빈 DB를 새로 만들어요 (진짜 cupfit.db는 건드리지 않아요)
- '오늘'을 2026-12-11(금)로 고정 → 내일은 12-12(토)
"""
from datetime import date
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from sqlalchemy import create_engine

from app import config
from app.db import Base, get_db
from app.main import app
from app.seed.templates import seed_templates
from scripts.make_sample_sales import make_sales_frame

TODAY = date(2026, 12, 11)
SELECTED = ["휘낭시에", "스콘", "바스크 치즈케이크", "크로플", "아메리카노", "카페라떼", "바닐라라떼"]


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch):
    monkeypatch.setattr(config.settings, "cupfit_today", TODAY)


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = Session()
    seed_templates(session)
    yield session
    session.close()


@pytest.fixture
def client(db):
    app.dependency_overrides[get_db] = lambda: db
    # 'with' 없이 만들면 서버 시작 작업(진짜 DB 준비)이 실행되지 않아요
    yield TestClient(app)
    app.dependency_overrides.clear()


def excel_bytes(df) -> bytes:
    buf = BytesIO()
    df.to_excel(buf, index=False)
    return buf.getvalue()


@pytest.fixture
def sample_frame():
    """어제(12-10)까지 28일치 가짜 판매."""
    return make_sales_frame(end=date(2026, 12, 10), days=28)


@pytest.fixture
def onboarded(client):
    """시안처럼 메뉴 7개를 고른 상태."""
    menus = client.get("/api/menus", params={"include_inactive": True}).json()
    ids = [m["id"] for m in menus if m["name"] in SELECTED]
    client.post("/api/onboarding/menus", json={"menu_ids": ids})
    return {m["name"]: m["id"] for m in menus}


@pytest.fixture
def with_sales(client, onboarded, sample_frame):
    files = {"file": ("sales.xlsx", excel_bytes(sample_frame))}
    res = client.post("/api/sales/upload", files=files)
    assert res.status_code == 200, res.text
    return onboarded
