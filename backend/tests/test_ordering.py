"""발주 계산 테스트 — 시안 화면 07, 09의 숫자로 확인해요."""
from app.services.ordering import (
    RecipeRow, days_until_empty, ingredient_needs, order_packs, packs_needed, scale_recipe,
)

BUTTER, MILK, BEANS = 1, 2, 3
FINANCIER, SCONE, LATTE, VANILLA = 10, 11, 12, 13


def test_financier_14_needs_210g_butter():
    # 화면 09: 1회(12개)에 버터 180g → 14개면 210g
    assert scale_recipe(180, 12, 14) == 210
    assert round(scale_recipe(200, 12, 14)) == 233  # 설탕
    assert scale_recipe(6, 12, 14) == 7  # 달걀


def test_milk_example_from_screen_07():
    recipes = [
        RecipeRow(LATTE, MILK, 200, 1),
        RecipeRow(VANILLA, MILK, 200, 1),
        RecipeRow(SCONE, MILK, 150, 8),
    ]
    need = ingredient_needs({LATTE: 55, VANILLA: 21, SCONE: 9}, recipes)
    assert need[MILK] == 55 * 200 + 21 * 200 + 9 * 150 / 8  # 15,368.75ml
    packs = packs_needed(need[MILK], 1000)
    assert packs == 16
    assert order_packs(packs, stock_packs=3) == 13


def test_enough_stock_means_no_order():
    assert order_packs(need_packs=1, stock_packs=1) == 0
    assert order_packs(need_packs=1, stock_packs=5) == 0


def test_packs_round_up_but_exact_amount_does_not():
    assert packs_needed(1001, 1000) == 2
    assert packs_needed(2000, 1000) == 2
    assert packs_needed(0.1 + 0.2, 0.3) == 1  # 소수 계산 오차가 있어도 1
    assert packs_needed(0, 1000) == 0


def test_menu_without_recipe_needs_nothing():
    recipes = [RecipeRow(FINANCIER, BUTTER, 180, 12)]
    assert ingredient_needs({LATTE: 50}, recipes) == {}


def test_needs_add_up_across_menus():
    recipes = [RecipeRow(FINANCIER, BUTTER, 180, 12), RecipeRow(SCONE, BUTTER, 120, 8)]
    need = ingredient_needs({FINANCIER: 12, SCONE: 8}, recipes)
    assert need[BUTTER] == 300


def test_days_until_empty():
    # 원두 2봉(2,000g), 하루 600g 사용 → 3일
    assert days_until_empty(2, 1000, 600) == 3
    assert days_until_empty(2, 1000, 0) is None
