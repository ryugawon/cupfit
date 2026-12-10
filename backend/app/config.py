"""설정값 읽기.

.env 파일(프로젝트 맨 위 폴더)에 적힌 값을 읽어옵니다.
API 키 같은 비밀 값은 코드에 쓰지 말고 반드시 .env 에만 넣으세요.
"""
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = BACKEND_DIR.parent

# 한국 시간(UTC+9). 서머타임이 없어서 고정 시차로 충분해요.
KST = timezone(timedelta(hours=9))


class Settings(BaseSettings):
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'cupfit.db').as_posix()}"
    # 비워두면 실제 오늘 날짜를 씁니다. 시연·테스트용으로 날짜를 고정할 때만 채우세요.
    cupfit_today: date | None = None
    # 프론트 주소(다른 주소에서 이 API를 불러도 되는 곳). 쉼표로 여러 개.
    # 예: CORS_ORIGINS=https://cupfit.vercel.app,http://localhost:5173
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @field_validator("database_url")
    @classmethod
    def use_psycopg_driver(cls, url: str) -> str:
        """Render 같은 곳은 postgres:// 주소를 줘요. SQLAlchemy가 쓰는 드라이버(psycopg) 이름으로 바꿔요."""
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url

    model_config = SettingsConfigDict(
        env_file=PROJECT_DIR / ".env", env_file_encoding="utf-8", extra="ignore"
    )


settings = Settings()


def today() -> date:
    """오늘 날짜 (한국 시간 기준)."""
    if settings.cupfit_today:
        return settings.cupfit_today
    return datetime.now(KST).date()
