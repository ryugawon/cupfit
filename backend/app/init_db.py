"""DB 준비: Alembic으로 표 구조를 최신으로 맞춘 뒤 기본 데이터를 넣어요."""
from alembic import command
from alembic.config import Config

from app.config import BACKEND_DIR, settings
from app.db import SessionLocal
from app.seed.templates import seed_templates


def init_db() -> None:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    cfg.set_main_option("sqlalchemy.url", settings.database_url)
    command.upgrade(cfg, "head")
    with SessionLocal() as db:
        seed_templates(db)


if __name__ == "__main__":
    init_db()
    print("DB 준비 완료")
