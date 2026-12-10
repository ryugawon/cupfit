"""배포 준비 테스트: CORS 허용, 샘플 화면 데이터 내보내기."""
from datetime import date

from scripts.export_demo_snapshot import build_snapshot


def test_cors_allows_local_frontend(client):
    res = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_blocks_unknown_origin(client):
    res = client.get("/api/health", headers={"Origin": "https://evil.example.com"})
    assert "access-control-allow-origin" not in res.headers


def test_snapshot_has_every_screen():
    snap = build_snapshot(date(2026, 12, 11))
    r = snap["responses"]
    for path in ["/api/status", "/api/briefing", "/api/forecast", "/api/orders", "/api/inventory", "/api/promo",
                 "/api/menus", "/api/menus?include_inactive=true", "/api/ingredients"]:
        assert path in r
    assert r["/api/briefing"]["store_name"] == "하윤커피" and r["/api/briefing"]["is_sample"] is True
    assert r["/api/briefing"]["tomorrow_label"] == "12.12 (토)"
    assert len([p for p in r if p.startswith("/api/menus/")]) == 10
    assert snap["ingredients_by_menu"]


def test_database_url_uses_psycopg_driver():
    from app.config import Settings

    assert Settings(database_url="postgres://u:p@h/db").database_url == "postgresql+psycopg://u:p@h/db"
    assert Settings(database_url="postgresql://u:p@h/db").database_url == "postgresql+psycopg://u:p@h/db"
    assert Settings(database_url="sqlite:///x.db").database_url == "sqlite:///x.db"
