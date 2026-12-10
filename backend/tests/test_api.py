"""API 전체 흐름 테스트: 메뉴 고르기 → 판매 업로드 → 예측 → 재고 → 발주 → 홈."""
from datetime import date, timedelta

import pandas as pd

from tests.conftest import TODAY, excel_bytes

TOMORROW = TODAY + timedelta(days=1)  # 12-12 (토)


def test_health(client):
    assert client.get("/api/health").json() == {"ok": True}


# ---------- 단계 1: 메뉴·레시피 ----------

def test_status_before_onboarding(client):
    s = client.get("/api/status").json()
    assert s["onboarded"] is False and s["has_sales"] is False


def test_templates_have_10_menus(client):
    menus = client.get("/api/menus", params={"include_inactive": True}).json()
    assert len(menus) == 10
    assert client.get("/api/menus").json() == []  # 아직 고른 메뉴 없음


def test_select_menus_links_ingredients(client, onboarded):
    active = client.get("/api/menus").json()
    assert len(active) == 7
    preview = client.get("/api/onboarding/ingredients-preview",
                         params={"menu_ids": str(onboarded["아메리카노"])}).json()
    assert preview["ingredients"] == ["하우스 블렌드"]


def test_select_unknown_menu_fails(client):
    assert client.post("/api/onboarding/menus", json={"menu_ids": [999]}).status_code == 404


def test_store_name(client):
    client.put("/api/store", json={"store_name": "하윤커피"})
    assert client.get("/api/status").json()["store_name"] == "하윤커피"


def test_menu_detail_shows_batch_recipe(client, onboarded):
    d = client.get(f"/api/menus/{onboarded['휘낭시에']}").json()
    assert d["batch_size"] == 12
    butter = next(r for r in d["recipe"] if r["name"] == "버터")
    assert butter["amount"] == 180


def test_update_recipe(client, onboarded):
    mid = onboarded["휘낭시에"]
    ings = {i["name"]: i["id"] for i in client.get("/api/ingredients").json()}
    body = {"price": 3500, "shelf_life_days": 2, "batch_size": 24,
            "recipe": [{"ingredient_id": ings["버터"], "amount": 360}]}
    res = client.put(f"/api/menus/{mid}", json=body)
    assert res.status_code == 200
    again = client.get(f"/api/menus/{mid}").json()
    assert (again["price"], again["batch_size"], len(again["recipe"])) == (3500, 24, 1)


def test_update_recipe_rejects_bad_values(client, onboarded):
    mid = onboarded["휘낭시에"]
    ings = {i["name"]: i["id"] for i in client.get("/api/ingredients").json()}
    negative = {"price": 0, "batch_size": 1, "recipe": [{"ingredient_id": ings["버터"], "amount": -5}]}
    assert client.put(f"/api/menus/{mid}", json=negative).status_code == 422
    dup = {"price": 0, "batch_size": 1, "recipe": [
        {"ingredient_id": ings["버터"], "amount": 5}, {"ingredient_id": ings["버터"], "amount": 6}]}
    assert client.put(f"/api/menus/{mid}", json=dup).status_code == 422
    zero_batch = {"price": 0, "batch_size": 0, "recipe": []}
    assert client.put(f"/api/menus/{mid}", json=zero_batch).status_code == 422


# ---------- 단계 2: 판매 업로드 ----------

def test_preview_does_not_save(client, onboarded, sample_frame):
    res = client.post("/api/sales/preview", files={"file": ("s.xlsx", excel_bytes(sample_frame))})
    body = res.json()
    assert body["days"] == 28 and body["matched_menu_count"] == 7
    assert client.get("/api/status").json()["has_sales"] is False


def test_upload_twice_does_not_double(client, onboarded, sample_frame, db):
    from sqlalchemy import func, select
    from app.models import Sale

    files = {"file": ("s.xlsx", excel_bytes(sample_frame))}
    client.post("/api/sales/upload", files=files)
    total1 = db.scalar(select(func.sum(Sale.qty)))
    client.post("/api/sales/upload", files={"file": ("s.xlsx", excel_bytes(sample_frame))})
    total2 = db.scalar(select(func.sum(Sale.qty)))
    assert total1 == total2 == int(sample_frame["수량"].sum())


def test_upload_before_choosing_menus(client, sample_frame):
    res = client.post("/api/sales/upload", files={"file": ("s.xlsx", excel_bytes(sample_frame))})
    assert res.status_code == 400


def test_upload_wrong_columns(client, onboarded):
    df = pd.DataFrame({"일자": ["2026-12-01"], "상품": ["아메리카노"], "개수": [1]})
    res = client.post("/api/sales/upload", files={"file": ("s.xlsx", excel_bytes(df))})
    assert res.status_code == 400 and "열" in res.json()["detail"]


# ---------- 단계 3: 예측 ----------

def test_forecast_matches_hand_calculation(client, with_sales, sample_frame):
    res = client.get("/api/forecast").json()
    assert res["target_date"] == TOMORROW.isoformat() and res["weekday"] == "토"

    # 엑셀에서 직접 계산: 지난 4번의 토요일 아메리카노 판매 평균
    df = sample_frame.copy()
    df["날짜"] = pd.to_datetime(df["날짜"]).dt.date
    days = [TOMORROW - timedelta(weeks=k) for k in range(1, 5)]
    daily = df[(df["메뉴"] == "아메리카노") & df["날짜"].isin(days)].groupby("날짜")["수량"].sum()
    item = next(i for i in res["items"] if i["name"] == "아메리카노")
    assert item["predicted"] == int(daily.mean() + 0.5)
    assert (item["low"], item["high"]) == (daily.min(), daily.max())
    assert res["accuracy"] is not None and res["weekday_effect"] > 0


def test_adopt(client, with_sales):
    client.post("/api/forecast/adopt", json={})
    items = client.get("/api/forecast").json()["items"]
    baked = [i for i in items if i["is_baked"]]
    assert all(i["adopted"] == i["predicted"] for i in baked)


# ---------- 단계 4: 마감 재고 ----------

def test_inventory_save_and_overwrite(client, with_sales):
    inv = client.get("/api/inventory").json()
    assert [d["name"] for d in inv["desserts"]] == ["휘낭시에", "스콘", "바스크 치즈케이크"]
    scone = next(d for d in inv["desserts"] if d["name"] == "스콘")
    for qty in (5, 4):  # 같은 날 두 번 입력 → 마지막 값
        client.put("/api/inventory", json={"date": TODAY.isoformat(), "items": [
            {"item_type": "menu", "item_id": scone["item_id"], "qty": qty}]})
    inv = client.get("/api/inventory").json()
    assert inv["saved"] is True
    assert next(d for d in inv["desserts"] if d["name"] == "스콘")["qty"] == 4


def test_inventory_rejects_negative(client, with_sales):
    res = client.put("/api/inventory", json={"date": TODAY.isoformat(), "items": [
        {"item_type": "menu", "item_id": with_sales["스콘"], "qty": -1}]})
    assert res.status_code == 422


def test_inventory_prefills_latest_value(client, with_sales):
    yesterday = (TODAY - timedelta(days=1)).isoformat()
    client.put("/api/inventory", json={"date": yesterday, "items": [
        {"item_type": "menu", "item_id": with_sales["스콘"], "qty": 3}]})
    inv = client.get("/api/inventory").json()
    assert inv["saved"] is False
    assert next(d for d in inv["desserts"] if d["name"] == "스콘")["qty"] == 3


# ---------- 단계 5: 발주 ----------

def _milk_id(client):
    return next(i["id"] for i in client.get("/api/ingredients").json() if i["name"] == "우유")


def test_orders_use_forecast_and_stock(client, with_sales):
    fc = {i["name"]: i["predicted"] for i in client.get("/api/forecast").json()["items"]}
    need_ml = (fc["카페라떼"] + fc["바닐라라떼"]) * 200 + fc["스콘"] * 150 / 8
    need_packs = -(-need_ml // 1000)  # 올림

    client.put("/api/inventory", json={"date": TODAY.isoformat(), "items": [
        {"item_type": "ingredient", "item_id": _milk_id(client), "qty": 3}]})
    orders = client.get("/api/orders").json()
    milk = next(i for s in orders["suppliers"] for i in s["items"] if i["name"] == "우유 1L")
    assert milk["need_packs"] == need_packs
    assert milk["stock_packs"] == 3
    assert milk["order_packs"] == need_packs - 3

    names = [s["name"] for s in orders["suppliers"]]
    assert names == ["우유 대리점", "베이킹 재료몰", "원두"]
    beans = orders["suppliers"][2]["items"][0]
    assert beans["days_left"] is not None  # 주 1회 거래처는 소진 예상일 표시


def test_orders_without_stock_order_everything(client, with_sales):
    orders = client.get("/api/orders").json()
    assert orders["missing_stock"] is True
    for s in orders["suppliers"]:
        for i in s["items"]:
            assert i["order_packs"] == i["need_packs"]


# ---------- 단계 6: 홈 브리핑 ----------

def test_briefing_first_day_does_not_break(client, onboarded):
    b = client.get("/api/briefing").json()
    assert b["has_sales"] is False
    assert b["yesterday"]["status"] == "no_sales"
    assert all(i["predicted"] == 0 for i in b["bake"])


def test_briefing_full(client, with_sales):
    client.put("/api/inventory", json={"date": TODAY.isoformat(), "items": [
        {"item_type": "menu", "item_id": with_sales["스콘"], "qty": 4}]})
    b = client.get("/api/briefing").json()
    assert b["tomorrow_label"] == "12.12 (토)" and b["is_weekend"] is True
    assert [i["name"] for i in b["bake"]] == ["휘낭시에", "스콘", "바스크 치즈케이크"]
    assert b["orders"]["item_count"] > 0
    assert b["leftovers"][0] == {"menu_id": with_sales["스콘"], "name": "스콘", "qty": 4, "shelf_life_days": 2}
    y = b["yesterday"]
    assert y["status"] == "ok" and y["source"] == "recomputed"
    assert {i["name"] for i in y["items"]} == {"휘낭시에", "스콘", "바스크 치즈케이크"}


def test_briefing_uses_saved_yesterday_forecast(client, with_sales, monkeypatch):
    from app import config

    # 그저께(12-09) 시점에 예측을 미리 저장해두고 채택
    monkeypatch.setattr(config.settings, "cupfit_today", TODAY - timedelta(days=2))
    client.get("/api/forecast")  # 어제(12-10) 예측 저장
    client.post("/api/forecast/adopt", json={})
    monkeypatch.setattr(config.settings, "cupfit_today", TODAY)
    y = client.get("/api/briefing").json()["yesterday"]
    assert y["source"] == "saved"
