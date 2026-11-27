"""Central application settings, read from environment variables / backend/.env."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]  # .../backend
load_dotenv(BASE_DIR / ".env")


def _csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


class Settings:
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    GEMINI_TIMEOUT: int = int(os.getenv("GEMINI_TIMEOUT", "90"))
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "").strip()

    CORS_ORIGINS: list[str] = _csv(
        os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,"
            "http://localhost:4173,http://127.0.0.1:4173",
        )
    )

    # Accounts + support messages live in a small SQLite file (git-ignored).
    DATA_DIR: Path = Path(os.getenv("DATA_DIR", str(BASE_DIR / "data")))
    SECRET_KEY: str = os.getenv("SECRET_KEY", "").strip()
    TOKEN_TTL_DAYS: int = int(os.getenv("TOKEN_TTL_DAYS", "14"))

    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "5"))
    MAX_LINKS: int = int(os.getenv("MAX_LINKS", "5"))
    PROMPT_DIR: Path = BASE_DIR / "app" / "prompts"


settings = Settings()
