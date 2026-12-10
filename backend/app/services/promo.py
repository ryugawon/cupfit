"""남은 재고 홍보글 초안 (화면 05).

AI(LLM)를 쓰지 않고, 정해진 문장 틀에 오늘 숫자(메뉴·개수·가격)만 채워 넣어요.
나중에 LLM을 붙이면 이 틀 대신 '말투를 다듬는' 용도로만 씁니다.
"""

SET_DISCOUNT = 1000  # 세트 할인 금액 (원)


def set_price(dessert_price: int, drink_price: int | None, discount: int = SET_DISCOUNT) -> int:
    """세트 가격 = 디저트 + 음료 − 할인. 음료가 없으면 디저트만 10% 할인 (100원 단위 내림)."""
    if drink_price is None:
        return dessert_price * 9 // 10 // 100 * 100
    return max(0, dessert_price + drink_price - discount)


def tag(text: str) -> str:
    return "#" + "".join(text.split())


def make_drafts(store: str, dessert: str, qty: int, weekday: str, price: int, drink: str | None) -> dict[str, list[str]]:
    """채널별 초안 2개씩. '다시 쓰기'를 누르면 다음 초안으로 바뀌어요."""
    combo = f"{dessert} + {drink} 세트" if drink else f"{dessert}"
    shop = store or "저희 가게"
    store_tag = f" {tag(store)}" if store else ""
    return {
        "instagram": [
            f"☀ {weekday}요일 오전 한정\n\n갓 구운 {combo}\n{price:,}원 (선착순 {qty}분)\n\n"
            f"{shop} {dessert}, 아침에 딱이에요.\n\n{tag(dessert + '맛집')} {tag('카페')}{store_tag}",
            f"오늘의 한정 수량 ☕\n\n{combo} {price:,}원\n딱 {qty}개만 준비했어요.\n\n"
            f"{weekday}요일 오전에 만나요!\n\n{tag(dessert)} {tag('오늘의디저트')}{store_tag}",
        ],
        "daangn": [
            f"[{shop}] {weekday}요일 오전 {combo} {price:,}원\n\n"
            f"선착순 {qty}분께만 드려요. 오전에 들러주세요!",
            f"이웃님들 {weekday}요일 오전 한정 이벤트예요.\n{combo}를 {price:,}원에 드려요. (선착순 {qty}분)",
        ],
        "naver": [
            f"{weekday}요일 오전 한정 메뉴 안내\n\n{combo} {price:,}원\n수량: 선착순 {qty}개\n\n"
            f"준비된 수량이 소진되면 마감됩니다.",
            f"[오전 한정] {combo} {price:,}원\n\n{weekday}요일 오전, 선착순 {qty}분께 드립니다.",
        ],
    }
