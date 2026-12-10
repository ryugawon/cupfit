"""가짜 판매 기록 만들기 (샘플 카페, 테스트, 가짜 엑셀 파일이 함께 써요).

- 시안 화면 숫자와 비슷하게, 주말에 더 많이 팔리는 패턴 + 약간의 무작위 변동
- seed(난수 시작값)를 고정해서 매번 같은 결과가 나와요
"""
from datetime import date, timedelta

import numpy as np
import pandas as pd

# 평일 기준 하루 평균 판매량
BASE_DAILY = {
    "휘낭시에": 11,
    "스콘": 7,
    "바스크 치즈케이크": 5,
    "크로플": 14,
    "아메리카노": 58,
    "카페라떼": 44,
    "바닐라라떼": 17,
}
# 요일별 배수: 월 화 수 목 금 토 일
WEEKDAY_FACTOR = [0.8, 0.85, 0.9, 0.95, 1.05, 1.25, 1.15]
NOISE = 0.12  # ±12% 정도 흔들림


def make_sales_frame(end: date, days: int = 28, seed: int = 42) -> pd.DataFrame:
    """end 날짜까지 days일치 가짜 판매 기록. 열: 날짜 | 메뉴 | 수량 (POS처럼 하루치가 오전/오후 두 줄)"""
    rng = np.random.default_rng(seed)
    rows = []
    for k in range(days):
        day = end - timedelta(days=days - 1 - k)
        factor = WEEKDAY_FACTOR[day.weekday()]
        for menu, base in BASE_DAILY.items():
            qty = max(0, round(base * factor * (1 + rng.normal(0, NOISE))))
            morning = int(rng.binomial(qty, 0.45))
            for part in (morning, qty - morning):
                if part > 0:
                    rows.append({"날짜": day, "메뉴": menu, "수량": part})
    return pd.DataFrame(rows, columns=["날짜", "메뉴", "수량"])
