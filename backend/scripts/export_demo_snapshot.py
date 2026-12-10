"""샘플 카페(하윤커피) 화면 데이터를 JSON으로 내보내기.

프론트만 배포했을 때(백엔드 연결 안 됨) 이 파일로 샘플 화면을 보여줘요.
숫자는 모두 이 백엔드(Python)가 계산한 값이에요. 브라우저는 계산하지 않아요.

실행 (backend 폴더에서):
    .venv\\Scripts\\python -m scripts.export_demo_snapshot
    .venv\\Scripts\\python -m scripts.export_demo_snapshot --today 2026-12-11   ← 날짜 고정

결과: frontend/src/demo/sample-snapshot.json
"""
import argparse
import json
from datetime import date
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import config
from app.db import Base, get_db
from app.main import app
from app.models import Ingredient, Menu
from app.seed.sample_store import load_sample

OUTPUT = Path(__file__).resolve().parents[2] / "frontend" / "src" / "demo" / "sample-snapshot.json"


def build_snapshot(today: date) -> dict:
    config.settings.cupfit_today = today
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    db = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    load_sample(db, today)

    app.dependency_overrides[get_db] = lambda: db
    client = TestClient(app)  # 진짜 서버 없이 API를 그대로 불러요
    try:
        paths = [
            "/api/health", "/api/status", "/api/menus", "/api/menus?include_inactive=true",
            "/api/ingredients", "/api/forecast", "/api/orders", "/api/inventory",
            "/api/briefing", "/api/promo",
        ]
        paths += [f"/api/menus/{m.id}" for m in db.scalars(select(Menu).order_by(Menu.id))]
        responses = {}
        for path in paths:
            res = client.get(path)
            res.raise_for_status()
            responses[path] = res.json()

        # 온보딩 '원재료 N종 자동 연결' 미리보기용: 메뉴별 재료 이름 (재료 순서대로)
        order = [i.name for i in db.scalars(select(Ingredient).order_by(Ingredient.sort_order))]
        by_menu = {
            str(m.id): sorted({r.ingredient.name for r in m.recipe_items}, key=order.index)
            for m in db.scalars(select(Menu))
        }
    finally:
        app.dependency_overrides.clear()
        db.close()

    return {
        "generated_for": today.isoformat(),
        "ingredient_order": order,
        "ingredients_by_menu": by_menu,
        "responses": responses,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="샘플 카페 화면 데이터 내보내기")
    parser.add_argument("--today", type=date.fromisoformat, default=None, help="기준 날짜 (기본: 오늘)")
    parser.add_argument("--out", type=Path, default=OUTPUT)
    args = parser.parse_args()

    snapshot = build_snapshot(args.today or config.today())
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(snapshot, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"만들었어요: {args.out}  (기준일 {snapshot['generated_for']}, 화면 {len(snapshot['responses'])}개)")


if __name__ == "__main__":
    main()
