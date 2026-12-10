"""내일 판매 예측 (화면 06).

기본 방법: '같은 요일 최근 4주 평균'
  예) 내일이 토요일이면 지난 4번의 토요일 판매량 평균 → 예측값
      범위(최소~최대) = 그 4개 값 중 가장 적은 값 ~ 가장 많은 값

약속
- 판매 기록이 한 줄이라도 있는 날 = 영업일. 영업일에 기록이 없는 메뉴는 0개 판매로 봐요.
- 판매 기록이 아예 없는 날 = 휴무일로 보고 계산에서 빼요.
- 같은 요일 데이터가 하나도 없으면 최근 영업일(최대 28일) 전체 평균으로 대신해요.
"""
import math
from datetime import date, timedelta

import pandas as pd

WEEKS = 4
RECENT_DAYS = 28


def round_half_up(x: float) -> int:
    """반올림 (13.5 → 14). 파이썬 기본 round는 13.5 → 14, 12.5 → 12 처럼 짝수로 가서 따로 만들었어요."""
    return int(math.floor(x + 0.5))


def daily_table(sales: pd.DataFrame, menu_ids: list[int]) -> pd.DataFrame:
    """판매 기록을 '행=영업일, 열=메뉴, 값=수량' 표로 바꿔요. 영업일에 기록 없는 메뉴는 0."""
    if sales.empty:
        return pd.DataFrame(columns=menu_ids, dtype="int64")
    table = sales.pivot_table(index="date", columns="menu_id", values="qty", aggfunc="sum", fill_value=0)
    return table.reindex(columns=menu_ids, fill_value=0).sort_index()


def _history_rows(table: pd.DataFrame, target: date, weeks: int) -> tuple[pd.DataFrame, str]:
    """예측에 쓸 과거 날짜들을 골라요. 돌려주는 값: (고른 행들, 근거 종류)"""
    past = table[table.index < target]
    same_weekdays = [target - timedelta(weeks=k) for k in range(1, weeks + 1)]
    rows = past[past.index.isin(same_weekdays)]
    if not rows.empty:
        return rows, "same_weekday"
    rows = past[past.index >= target - timedelta(days=RECENT_DAYS)]
    if not rows.empty:
        return rows, "recent_days"
    return rows, "no_data"


def forecast_for_date(
    sales: pd.DataFrame, menu_ids: list[int], target: date, weeks: int = WEEKS
) -> list[dict]:
    """target 날짜의 메뉴별 예측.

    sales: 열이 date, menu_id, qty 인 판매 기록 (target 이전 기록만 사용)
    돌려주는 값: [{menu_id, predicted, low, high, days_used, basis}, ...]
    """
    table = daily_table(sales, menu_ids)
    rows, basis = _history_rows(table, target, weeks)
    results = []
    for menu_id in menu_ids:
        values = rows[menu_id] if not rows.empty else pd.Series(dtype="int64")
        if values.empty:
            predicted = low = high = 0
        else:
            predicted = round_half_up(float(values.mean()))
            low, high = int(values.min()), int(values.max())
        results.append({
            "menu_id": menu_id,
            "predicted": predicted,
            "low": low,
            "high": high,
            "days_used": len(values),
            "basis": basis,
        })
    return results


def weekday_effect(sales: pd.DataFrame, target: date, weeks: int = WEEKS) -> int | None:
    """'토요일 +18%' 칩: 같은 요일 하루 평균 판매가 최근 평균보다 몇 % 많은지."""
    if sales.empty:
        return None
    totals = sales.groupby("date")["qty"].sum()
    recent = totals[(totals.index < target) & (totals.index >= target - timedelta(days=RECENT_DAYS))]
    same = recent[recent.index.isin([target - timedelta(weeks=k) for k in range(1, weeks + 1)])]
    if same.empty or recent.mean() == 0:
        return None
    return round_half_up((same.mean() / recent.mean() - 1) * 100)


def backtest_accuracy(sales: pd.DataFrame, menu_ids: list[int], before: date, days: int = 7) -> int | None:
    """정확도(%): 최근 영업일 N일을 '그날 아침에 예측했다면' 얼마나 맞았을지 되돌려 계산.

    정확도 = 100 × (1 − 예측과 실제의 차이 합 ÷ 실제 판매 합)
    """
    table = daily_table(sales, menu_ids)
    check_days = [d for d in table.index if d < before][-days:]
    total_error = total_actual = 0
    for d in check_days:
        preds = forecast_for_date(sales, menu_ids, d)
        if preds[0]["basis"] != "same_weekday":
            continue  # 비교할 과거 데이터가 부족한 날은 빼요
        for p in preds:
            actual = int(table.at[d, p["menu_id"]])
            total_error += abs(p["predicted"] - actual)
            total_actual += actual
    if total_actual == 0:
        return None
    return max(0, round_half_up(100 * (1 - total_error / total_actual)))


def compare_result(predicted: int, actual: int) -> str:
    """'어제 추천 vs 실제' 한 줄 평가 (정해진 문구, LLM 아님)."""
    diff = actual - predicted
    if abs(diff) <= max(1, round_half_up(predicted * 0.1)):
        return "거의 딱 맞았어요"
    if diff > 0:
        return f"{diff}개 더 팔렸어요"
    return f"{-diff}개 덜 팔렸어요"
