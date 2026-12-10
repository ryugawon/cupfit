"""처음 시작할 때 넣어두는 기본 메뉴·재료·레시피 (화면 02).

사장님이 메뉴를 고르면 이 기본 레시피가 연결되고, 나중에 메뉴 화면에서 고칠 수 있어요.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Ingredient, Menu, RecipeItem, StoreSetting, Supplier

# (이름, 메모, 발주 주기)
SUPPLIERS = [
    ("우유 대리점", "마감 22:00", "daily"),
    ("베이킹 재료몰", "내일 오전 배송", "daily"),
    ("원두", "주 1회 발주", "weekly"),
]

# (이름, 레시피 단위, 포장 크기, 포장 표시, 포장 세는 말, 거래처)
INGREDIENTS = [
    ("우유", "ml", 1000, "1L", "팩", "우유 대리점"),
    ("생크림", "ml", 1000, "1L", "팩", "우유 대리점"),
    ("버터", "g", 450, "450g", "개", "베이킹 재료몰"),
    ("아몬드가루", "g", 1000, "1kg", "개", "베이킹 재료몰"),
    ("박력분", "g", 1000, "1kg", "개", "베이킹 재료몰"),
    ("설탕", "g", 1000, "1kg", "개", "베이킹 재료몰"),
    ("달걀", "개", 30, "30구", "판", "베이킹 재료몰"),
    ("크림치즈", "g", 1000, "1kg", "개", "베이킹 재료몰"),
    ("크로플 생지", "개", 20, "20개입", "봉", "베이킹 재료몰"),
    ("바닐라시럽", "ml", 1000, "1L", "병", "베이킹 재료몰"),
    ("하우스 블렌드", "g", 1000, "1kg", "봉", "원두"),
    ("디카페인 원두", "g", 1000, "1kg", "봉", "원두"),
]

# 메뉴: (이름, 분류, 미리 굽나, 판매가, 보관기간, 1회 만드는 개수, {재료: 1회 사용량})
MENUS = [
    ("휘낭시에", "dessert", True, 3200, 3, 12,
     {"버터": 180, "아몬드가루": 120, "박력분": 60, "설탕": 200, "달걀": 6}),
    ("스콘", "dessert", True, 3500, 2, 8,
     {"박력분": 400, "버터": 120, "설탕": 60, "우유": 150, "생크림": 100}),
    ("바스크 치즈케이크", "dessert", True, 6500, 3, 8,
     {"크림치즈": 500, "설탕": 120, "달걀": 4, "생크림": 200}),
    ("크로플", "dessert", False, 4500, None, 1, {"크로플 생지": 1, "생크림": 20}),
    ("마들렌", "dessert", True, 2500, 3, 12,
     {"버터": 100, "박력분": 100, "설탕": 100, "달걀": 2}),
    ("쿠키", "dessert", True, 3000, 5, 10,
     {"버터": 150, "박력분": 250, "설탕": 120, "달걀": 1}),
    ("아메리카노", "drink", False, 4000, None, 1, {"하우스 블렌드": 18}),
    ("카페라떼", "drink", False, 4500, None, 1, {"하우스 블렌드": 18, "우유": 200}),
    ("바닐라라떼", "drink", False, 5000, None, 1,
     {"하우스 블렌드": 18, "우유": 200, "바닐라시럽": 20}),
    ("디카페인", "drink", False, 4500, None, 1, {"디카페인 원두": 18}),
]


def seed_templates(db: Session) -> None:
    """메뉴가 하나도 없을 때만 기본 데이터를 넣어요. (여러 번 실행해도 안전)"""
    if db.scalar(select(Menu.id).limit(1)) is not None:
        return

    suppliers = {}
    for i, (name, note, cycle) in enumerate(SUPPLIERS):
        suppliers[name] = Supplier(name=name, note=note, order_cycle=cycle, sort_order=i)
        db.add(suppliers[name])

    ingredients = {}
    for i, (name, unit, size, label, pack_name, supplier) in enumerate(INGREDIENTS):
        ingredients[name] = Ingredient(
            name=name, unit=unit, pack_size=size, pack_label=label,
            pack_name=pack_name, supplier=suppliers[supplier], sort_order=i,
        )
        db.add(ingredients[name])

    for i, (name, category, baked, price, shelf, batch, recipe) in enumerate(MENUS):
        menu = Menu(
            name=name, category=category, is_baked=baked, price=price,
            shelf_life_days=shelf, batch_size=batch, sort_order=i,
        )
        menu.recipe_items = [
            RecipeItem(ingredient=ingredients[ing], amount=amount) for ing, amount in recipe.items()
        ]
        db.add(menu)

    db.add(StoreSetting(key="store_name", value=""))
    db.commit()
