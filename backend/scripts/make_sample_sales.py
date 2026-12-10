"""테스트용 가짜 판매 엑셀 만들기.

실행 (backend 폴더에서):
    .venv\\Scripts\\python -m scripts.make_sample_sales
    .venv\\Scripts\\python -m scripts.make_sample_sales --end 2026-12-08   ← 마지막 날짜 지정

만드는 규칙은 app/seed/sample_sales.py 에 있어요 (샘플 카페와 같은 데이터).
"""
import argparse
from datetime import date, timedelta
from pathlib import Path

from app.seed.sample_sales import make_sales_frame

OUTPUT = Path(__file__).resolve().parents[2] / "sample_data" / "sales_4weeks.xlsx"

__all__ = ["make_sales_frame"]


def main() -> None:
    parser = argparse.ArgumentParser(description="가짜 판매 엑셀 만들기")
    parser.add_argument("--end", type=date.fromisoformat, default=date.today() - timedelta(days=1),
                        help="마지막 날짜 (기본: 어제)")
    parser.add_argument("--days", type=int, default=28)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()

    df = make_sales_frame(args.end, args.days)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    df.to_excel(args.out, index=False)
    start = args.end - timedelta(days=args.days - 1)
    print(f"만들었어요: {args.out}  ({start} ~ {args.end}, {len(df)}줄)")


if __name__ == "__main__":
    main()
