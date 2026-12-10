"""홍보글 초안 테스트 (화면 05)."""
from app.services.promo import make_drafts, set_price
from tests.conftest import TODAY


def test_set_price_is_dessert_plus_drink_minus_1000():
    assert set_price(3500, 4000) == 6500  # 시안: 스콘 + 아메리카노 세트 6,500원


def test_set_price_without_drink_is_10_percent_off():
    assert set_price(3500, None) == 3100


def test_drafts_contain_numbers():
    d = make_drafts("하윤커피", "스콘", 4, "토", 6500, "아메리카노")
    assert set(d) == {"instagram", "daangn", "naver"}
    first = d["instagram"][0]
    assert "토요일 오전 한정" in first and "6,500원" in first and "선착순 4분" in first
    assert "#하윤커피" in first


def test_promo_api_without_leftover(client, with_sales):
    assert client.get("/api/promo").json()["leftover"] is None


def test_promo_api_picks_biggest_leftover(client, with_sales):
    client.put("/api/inventory", json={"date": TODAY.isoformat(), "items": [
        {"item_type": "menu", "item_id": with_sales["스콘"], "qty": 4},
        {"item_type": "menu", "item_id": with_sales["휘낭시에"], "qty": 1}]})
    res = client.get("/api/promo").json()
    assert res["leftover"]["name"] == "스콘" and res["leftover"]["qty"] == 4
    assert res["set"] == {"drink": "아메리카노", "price": 6500}
    assert len(res["drafts"]["daangn"]) == 2
