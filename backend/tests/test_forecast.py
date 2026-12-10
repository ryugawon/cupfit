"""예측 계산 테스트 — 손으로 계산한 값과 비교해요."""
from datetime import date, timedelta

import pandas as pd

from app.services.forecast import (
    backtest_accuracy, compare_result, forecast_for_date, round_half_up, weekday_effect,
)

SAT = date(2026, 12, 12)  # 예측할 날 (토요일이라고 가정한 기준일)


def sales(rows):
    return pd.DataFrame(rows, columns=["date", "menu_id", "qty"])


def weeks_before(n):
    return SAT - timedelta(weeks=n)


def test_four_week_average_and_range():
    # 지난 4번의 같은 요일: 10, 12, 14, 16 → 평균 13, 범위 10~16
    df = sales([(weeks_before(k), 1, q) for k, q in zip([4, 3, 2, 1], [10, 12, 14, 16])])
    [p] = forecast_for_date(df, [1], SAT)
    assert (p["predicted"], p["low"], p["high"]) == (13, 10, 16)
    assert p["days_used"] == 4 and p["basis"] == "same_weekday"


def test_only_same_weekday_is_used():
    df = sales([
        (weeks_before(1), 1, 20),
        (SAT - timedelta(days=1), 1, 100),  # 어제(다른 요일)는 무시
    ])
    [p] = forecast_for_date(df, [1], SAT)
    assert p["predicted"] == 20


def test_older_than_four_weeks_is_ignored():
    df = sales([(weeks_before(5), 1, 100), (weeks_before(1), 1, 10)])
    [p] = forecast_for_date(df, [1], SAT)
    assert p["predicted"] == 10 and p["days_used"] == 1


def test_fewer_weeks_uses_what_exists():
    df = sales([(weeks_before(2), 1, 9), (weeks_before(1), 1, 12)])
    [p] = forecast_for_date(df, [1], SAT)
    assert (p["predicted"], p["days_used"]) == (11, 2)  # 10.5 → 반올림 11


def test_open_day_without_menu_counts_as_zero():
    # 2주 전엔 메뉴 2만 팔렸음(가게는 열었음) → 메뉴 1은 그날 0개
    df = sales([(weeks_before(2), 2, 5), (weeks_before(1), 1, 10), (weeks_before(1), 2, 5)])
    p1, _ = forecast_for_date(df, [1, 2], SAT)
    assert (p1["predicted"], p1["low"], p1["high"]) == (5, 0, 10)


def test_closed_day_is_excluded():
    # 3주 전 토요일은 기록이 아예 없음 = 휴무 → 평균에서 빠짐
    df = sales([(weeks_before(4), 1, 10), (weeks_before(2), 1, 12), (weeks_before(1), 1, 14)])
    [p] = forecast_for_date(df, [1], SAT)
    assert (p["predicted"], p["days_used"]) == (12, 3)


def test_no_same_weekday_falls_back_to_recent_days():
    df = sales([(SAT - timedelta(days=d), 1, q) for d, q in [(1, 4), (2, 6)]])
    [p] = forecast_for_date(df, [1], SAT)
    assert p["basis"] == "recent_days" and p["predicted"] == 5


def test_no_data_gives_zero():
    [p] = forecast_for_date(sales([]), [1], SAT)
    assert (p["predicted"], p["basis"]) == (0, "no_data")


def test_future_data_is_not_used():
    df = sales([(weeks_before(1), 1, 10), (SAT, 1, 999)])
    [p] = forecast_for_date(df, [1], SAT)
    assert p["predicted"] == 10


def test_round_half_up():
    assert round_half_up(12.5) == 13
    assert round_half_up(13.49) == 13


def test_weekday_effect():
    # 지난 토요일들 20개, 다른 날 10개 → 최근 평균보다 토요일이 몇 % 많은지
    rows = []
    for d in range(1, 29):
        day = SAT - timedelta(days=d)
        rows.append((day, 1, 20 if day.weekday() == SAT.weekday() else 10))
    eff = weekday_effect(sales(rows), SAT)
    # 최근 평균 = (20*4 + 10*24) / 28 = 11.43 → 20 / 11.43 - 1 = +75%
    assert eff == 75


def test_backtest_accuracy_is_100_when_pattern_is_perfect():
    rows = [(SAT - timedelta(days=d), 1, 10) for d in range(1, 50)]
    assert backtest_accuracy(sales(rows), [1], SAT) == 100


def test_compare_result():
    assert compare_result(12, 11) == "거의 딱 맞았어요"
    assert compare_result(10, 15) == "5개 더 팔렸어요"
    assert compare_result(10, 5) == "5개 덜 팔렸어요"
