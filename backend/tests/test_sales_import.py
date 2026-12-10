"""판매 엑셀 읽기 테스트."""
from datetime import date

import pandas as pd
import pytest

from app.services.sales_import import SalesFileError, read_sales_excel
from tests.conftest import excel_bytes

MENUS = {"아메리카노": 1, "카페라떼": 2, "바닐라라떼": 3}


def frame(rows):
    return pd.DataFrame(rows, columns=["날짜", "메뉴", "수량"])


def test_rows_of_same_day_and_menu_are_added_up():
    df = frame([("2026-12-01", "아메리카노", 3), ("2026-12-01", "아메리카노", 4), ("2026-12-01", "카페라떼", 2)])
    result = read_sales_excel(excel_bytes(df), MENUS)
    got = {(r.date, r.menu_id): r.qty for r in result.daily.itertuples()}
    assert got == {(date(2026, 12, 1), 1): 7, (date(2026, 12, 1), 2): 2}
    s = result.summary()
    assert (s["days"], s["total_qty"], s["daily_avg"], s["total_rows"]) == (1, 9, 9, 3)


def test_sample_file_summary(sample_frame):
    names = {n: i for i, n in enumerate(sample_frame["메뉴"].unique(), start=1)}
    s = read_sales_excel(excel_bytes(sample_frame), names).summary()
    assert s["days"] == 28
    assert (s["start"], s["end"]) == ("2026-11-13", "2026-12-10")
    assert (s["matched_menu_count"], s["file_menu_count"]) == (7, 7)
    assert s["error_count"] == 0


def test_missing_column_is_rejected():
    df = pd.DataFrame({"날짜": ["2026-12-01"], "메뉴": ["아메리카노"]})
    with pytest.raises(SalesFileError, match="수량"):
        read_sales_excel(excel_bytes(df), MENUS)


def test_not_an_excel_file():
    with pytest.raises(SalesFileError):
        read_sales_excel(b"hello", MENUS)


def test_unknown_menu_is_reported_and_skipped():
    df = frame([("2026-12-01", "아메리카노", 3), ("2026-12-01", "민트초코", 2)])
    result = read_sales_excel(excel_bytes(df), MENUS)
    assert result.unknown_menus == ["민트초코"]
    assert len(result.daily) == 1


def test_bad_rows_report_excel_line_number():
    df = frame([
        ("2026-12-01", "아메리카노", 3),
        ("어제", "아메리카노", 3),      # 엑셀 3번째 줄
        ("2026-12-01", "카페라떼", -1),  # 4번째 줄
        ("2026-12-01", "카페라떼", 1.5),  # 5번째 줄
    ])
    result = read_sales_excel(excel_bytes(df), MENUS)
    assert [e["row"] for e in result.errors] == [3, 4, 5]
    assert result.summary()["total_qty"] == 3


def test_spaces_in_menu_name_still_match():
    df = frame([("2026-12-01", " 바닐라 라떼", 2)])
    result = read_sales_excel(excel_bytes(df), MENUS)
    assert result.daily.iloc[0]["menu_id"] == 3
