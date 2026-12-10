"""발주 계산 (화면 07).

1) 필요 재료량 = Σ(메뉴별 예측 수량 × 1개당 재료량)
     1개당 재료량 = 레시피 1회 사용량 ÷ 1회 만드는 개수
2) 필요 포장 수 = 필요 재료량 ÷ 포장 크기 → 올림   (예: 우유 15,369ml ÷ 1,000 → 16팩)
3) 주문량 = max(0, 필요 포장 수 − 재고 포장 수)     (예: 16 − 3 = 13팩)
"""
import math
from collections import defaultdict
from dataclasses import dataclass


@dataclass
class RecipeRow:
    menu_id: int
    ingredient_id: int
    amount: float  # 1회 만들 때 사용량
    batch_size: int  # 1회 만드는 개수


def ingredient_needs(menu_qty: dict[int, int], recipes: list[RecipeRow]) -> dict[int, float]:
    """메뉴별 수량 → 재료별 필요량 (레시피 단위: g, ml, 개)."""
    need: dict[int, float] = defaultdict(float)
    for r in recipes:
        qty = menu_qty.get(r.menu_id, 0)
        if qty and r.batch_size > 0:
            need[r.ingredient_id] += qty * r.amount / r.batch_size
    return dict(need)


def packs_needed(amount: float, pack_size: float) -> int:
    """필요량을 포장 개수로 (올림). 아주 작은 계산 오차 때문에 한 개 더 올라가지 않게 1e-9를 빼요."""
    if amount <= 0:
        return 0
    return math.ceil(amount / pack_size - 1e-9)


def order_packs(need_packs: int, stock_packs: int) -> int:
    return max(0, need_packs - stock_packs)


def days_until_empty(stock_packs: int, pack_size: float, daily_usage: float) -> int | None:
    """지금 재고로 며칠 버틸 수 있는지 (원두처럼 주 1회 주문하는 재료용)."""
    if daily_usage <= 0:
        return None
    return math.floor(stock_packs * pack_size / daily_usage)


def scale_recipe(amount: float, batch_size: int, qty: int) -> float:
    """화면 09 '내일 14개 굽기 기준 필요량': 1회 사용량을 qty개 기준으로 바꿔요."""
    return amount / batch_size * qty
