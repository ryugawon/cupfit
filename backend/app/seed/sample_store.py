"""샘플 카페(하윤커피): 시작 화면의 '샘플 카페로 먼저 둘러보기'.

- 샘플은 '아직 내 가게 데이터가 없을 때'만 넣어요 (실수로 내 데이터를 덮어쓰지 않게).
- '내 가게로 시작하기'를 누르면 샘플을 깨끗이 지우고 처음 상태로 돌려요.
  (샘플 판매 기록이 내 가게 예측에 섞이면 안 되니까요)
"""
from datetime import date, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app import data
from app.models import (
    Forecast, Ingredient, InventoryCount, Menu, RecipeItem, Sale, StoreSetting, Supplier,
)
from app.seed.sample_sales import make_sales_frame
from app.seed.templates import seed_templates

SAMPLE_STORE = "하윤커피"
SAMPLE_MENUS = ["휘낭시에", "스콘", "바스크 치즈케이크", "크로플", "아메리카노", "카페라떼", "바닐라라떼"]
# 오늘 마감 재고 (시안 화면 08과 비슷하게)
SAMPLE_DESSERT_STOCK = {"휘낭시에": 1, "스콘": 4, "바스크 치즈케이크": 0}
SAMPLE_INGREDIENT_STOCK = {
    "우유": 3, "생크림": 1, "버터": 1, "아몬드가루": 1, "박력분": 2, "설탕": 2, "달걀": 1,
    "크림치즈": 1, "크로플 생지": 1, "바닐라시럽": 1, "하우스 블렌드": 2,
}
MODE_KEY = "mode"


def is_sample(db: Session) -> bool:
    row = db.get(StoreSetting, MODE_KEY)
    return row is not None and row.value == "sample"


def has_own_data(db: Session) -> bool:
    """내 가게 데이터가 있는지 (메뉴를 골랐거나 판매 기록이 있으면)."""
    if is_sample(db):
        return False
    return bool(data.active_menus(db)) or db.scalar(select(Sale.id).limit(1)) is not None


def reset_all(db: Session) -> None:
    """모든 데이터를 지우고 기본 메뉴·레시피만 다시 넣어요."""
    for model in (Forecast, InventoryCount, Sale, RecipeItem, Menu, Ingredient, Supplier, StoreSetting):
        db.execute(delete(model))
    db.commit()
    seed_templates(db)


def load_sample(db: Session, today: date) -> None:
    reset_all(db)
    db.merge(StoreSetting(key="store_name", value=SAMPLE_STORE))
    db.merge(StoreSetting(key=MODE_KEY, value="sample"))
    db.execute(update(Menu).values(is_active=Menu.name.in_(SAMPLE_MENUS)))
    db.commit()

    # 어제까지 4주치 판매 기록
    ids = data.menu_ids_by_name(db)
    frame = make_sales_frame(end=today - timedelta(days=1), days=28)
    frame["menu_id"] = frame["메뉴"].map(ids)
    daily = frame.groupby(["날짜", "menu_id"], as_index=False)["수량"].sum()
    daily.columns = ["date", "menu_id", "qty"]
    data.save_sales(db, daily)

    # 오늘 마감 재고
    ingredients = {i.name: i.id for i in db.scalars(select(Ingredient))}
    items = [{"item_type": "menu", "item_id": ids[n], "qty": q} for n, q in SAMPLE_DESSERT_STOCK.items()]
    items += [{"item_type": "ingredient", "item_id": ingredients[n], "qty": q}
              for n, q in SAMPLE_INGREDIENT_STOCK.items()]
    data.save_inventory(db, today, items)
