"""샘플 카페 테스트: 넣기 / 내 데이터 보호 / 내 가게로 시작하기."""
from sqlalchemy import func, select

from app.models import Sale
from tests.conftest import TODAY


def test_load_sample_fills_everything(client, db):
    assert client.post("/api/sample/load").status_code == 200
    s = client.get("/api/status").json()
    assert s["is_sample"] is True and s["store_name"] == "하윤커피" and s["onboarded"] is True
    assert len(client.get("/api/menus").json()) == 7
    days = db.scalar(select(func.count(func.distinct(Sale.date))))
    assert days == 28

    b = client.get("/api/briefing").json()
    assert b["is_sample"] is True
    assert b["leftovers"][0]["name"] == "스콘" and b["leftovers"][0]["qty"] == 4
    assert b["yesterday"]["status"] == "ok"  # 어제까지 판매 기록이 있어요
    assert client.get("/api/inventory").json()["date"] == TODAY.isoformat()


def test_load_sample_refuses_when_own_data_exists(client, onboarded):
    res = client.post("/api/sample/load")
    assert res.status_code == 409
    assert client.get("/api/status").json()["is_sample"] is False
    assert len(client.get("/api/menus").json()) == 7  # 내가 고른 메뉴 그대로


def test_load_sample_twice_is_fine(client):
    client.post("/api/sample/load")
    assert client.post("/api/sample/load").status_code == 200


def test_exit_sample_resets_to_fresh(client, db):
    client.post("/api/sample/load")
    mid = client.get("/api/menus").json()[0]["id"]
    client.put(f"/api/menus/{mid}", json={"price": 1, "batch_size": 1, "recipe": []})  # 샘플 중 레시피 수정

    assert client.post("/api/sample/exit").json() == {"reset": True}
    s = client.get("/api/status").json()
    assert (s["is_sample"], s["onboarded"], s["has_sales"], s["store_name"]) == (False, False, False, "")
    assert db.scalar(select(func.count(Sale.id))) == 0
    menus = client.get("/api/menus", params={"include_inactive": True}).json()
    assert len(menus) == 10 and next(m for m in menus if m["name"] == "휘낭시에")["price"] == 3200  # 기본값으로


def test_exit_does_nothing_for_own_store(client, with_sales, db):
    before = db.scalar(select(func.count(Sale.id)))
    assert client.post("/api/sample/exit").json() == {"reset": False}
    assert db.scalar(select(func.count(Sale.id))) == before
