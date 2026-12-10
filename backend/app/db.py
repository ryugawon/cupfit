"""DB 연결.

DATABASE_URL만 바꾸면 SQLite → PostgreSQL로 옮길 수 있게 SQLAlchemy를 씁니다.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    pass


def make_engine(url: str):
    # SQLite만 필요한 옵션 (여러 요청이 같은 연결을 써도 되게 허용)
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(url, connect_args=connect_args)


engine = make_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db():
    """API 요청 하나마다 DB 세션을 열고, 끝나면 닫아요."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
