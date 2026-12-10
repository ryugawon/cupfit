"""판매 엑셀 읽기 (화면 03).

엑셀 열: 날짜 | 메뉴 | 수량
- POS 엑셀처럼 같은 날짜·메뉴가 여러 줄로 나뉘어 있어도 합쳐서 하루 1줄로 만듭니다.
- 등록 안 된 메뉴, 잘못된 날짜·수량은 건너뛰고 "몇 번째 줄이 왜 문제인지" 알려줍니다.
"""
from dataclasses import dataclass, field
from datetime import date
from io import BytesIO

import pandas as pd

REQUIRED_COLUMNS = ["날짜", "메뉴", "수량"]
MAX_ERRORS_SHOWN = 20


class SalesFileError(ValueError):
    """파일 자체를 읽을 수 없을 때 (열이 없거나 엑셀이 아님)."""


@dataclass
class SalesImportResult:
    daily: pd.DataFrame  # 열: date, menu_id, qty (날짜·메뉴별로 합친 값)
    total_rows: int = 0
    errors: list[dict] = field(default_factory=list)  # {"row": 엑셀 줄번호, "message": 이유}
    error_count: int = 0
    matched_menus: list[str] = field(default_factory=list)
    unknown_menus: list[str] = field(default_factory=list)

    def summary(self) -> dict:
        """화면 03 '읽어온 내용'에 보여줄 요약."""
        d = self.daily
        days = d["date"].nunique() if not d.empty else 0
        total_qty = int(d["qty"].sum()) if not d.empty else 0
        return {
            "start": d["date"].min().isoformat() if days else None,
            "end": d["date"].max().isoformat() if days else None,
            "days": int(days),
            "total_rows": self.total_rows,
            "total_qty": total_qty,
            "daily_avg": round(total_qty / days) if days else 0,
            "matched_menu_count": len(self.matched_menus),
            "file_menu_count": len(self.matched_menus) + len(self.unknown_menus),
            "unknown_menus": self.unknown_menus,
            "errors": self.errors,
            "error_count": self.error_count,
        }


def normalize_name(name: str) -> str:
    """메뉴 이름 비교용: 앞뒤·중간 공백을 없애요. ('바닐라 라떼' == '바닐라라떼')"""
    return "".join(str(name).split())


def read_sales_excel(content: bytes, menu_ids_by_name: dict[str, int]) -> SalesImportResult:
    """엑셀 파일 내용(bytes)을 읽어서 날짜·메뉴별 판매 수량으로 정리해요."""
    try:
        raw = pd.read_excel(BytesIO(content), dtype=object)
    except Exception as exc:  # 엑셀이 아닌 파일 등
        raise SalesFileError("엑셀 파일(.xlsx)을 읽을 수 없어요. 파일 형식을 확인해 주세요.") from exc

    raw.columns = [str(c).strip() for c in raw.columns]
    missing = [c for c in REQUIRED_COLUMNS if c not in raw.columns]
    if missing:
        raise SalesFileError(
            f"필요한 열이 없어요: {', '.join(missing)}. 첫 줄에 '날짜, 메뉴, 수량' 열 이름이 있어야 해요."
        )

    raw = raw[REQUIRED_COLUMNS].dropna(how="all")
    lookup = {normalize_name(n): mid for n, mid in menu_ids_by_name.items()}

    dates = pd.to_datetime(raw["날짜"], errors="coerce")
    qtys = pd.to_numeric(raw["수량"], errors="coerce")
    names = raw["메뉴"].fillna("").astype(str).str.strip()

    errors: list[dict] = []
    good_rows = []
    matched, unknown = set(), set()
    for idx in raw.index:
        excel_row = int(idx) + 2  # 엑셀은 1번 줄이 열 이름이라 +2
        name = names[idx]
        if pd.isna(dates[idx]):
            errors.append({"row": excel_row, "message": f"날짜를 읽을 수 없어요: {raw['날짜'][idx]}"})
            continue
        if not name:
            errors.append({"row": excel_row, "message": "메뉴 이름이 비어 있어요"})
            continue
        qty = qtys[idx]
        if pd.isna(qty) or qty < 0 or qty != int(qty):
            errors.append({"row": excel_row, "message": f"수량은 0 이상의 정수여야 해요: {raw['수량'][idx]}"})
            continue
        menu_id = lookup.get(normalize_name(name))
        if menu_id is None:
            unknown.add(name)
            continue
        matched.add(name)
        good_rows.append({"date": dates[idx].date(), "menu_id": menu_id, "qty": int(qty)})

    daily = pd.DataFrame(good_rows, columns=["date", "menu_id", "qty"])
    if not daily.empty:
        daily = daily.groupby(["date", "menu_id"], as_index=False)["qty"].sum()
        daily["qty"] = daily["qty"].astype(int)

    return SalesImportResult(
        daily=daily,
        total_rows=len(raw),
        errors=errors[:MAX_ERRORS_SHOWN],
        error_count=len(errors),
        matched_menus=sorted(matched),
        unknown_menus=sorted(unknown),
    )


def to_date(value) -> date:
    return pd.Timestamp(value).date()
