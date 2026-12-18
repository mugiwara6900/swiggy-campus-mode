"""Application configuration loaded from backend/.env without ever leaking secrets."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BACKEND_DIR / ".env"
if ENV_PATH.exists():
    load_dotenv(dotenv_path=ENV_PATH, override=False)


def _parse_csv(value: str) -> List[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str = "Swiggy Campus Mode API"
    app_version: str = "1.0.0"

    # Gemini API (loaded from .env; never printed or returned in responses)
    gemini_api_key: str = field(
        default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip(),
        repr=False,
    )
    gemini_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite").strip()
    )

    # Swiggy MCP OAuth 2.1 + PKCE
    swiggy_mcp_base_url: str = field(
        default_factory=lambda: os.getenv("SWIGGY_MCP_BASE_URL", "https://mcp.swiggy.com").rstrip("/")
    )
    swiggy_redirect_uri: str = field(
        default_factory=lambda: os.getenv("SWIGGY_REDIRECT_URI", "http://127.0.0.1:8000/callback").strip()
    )
    swiggy_scopes: str = field(
        default_factory=lambda: os.getenv("SWIGGY_SCOPES", "mcp:tools mcp:resources mcp:prompts").strip()
    )

    # Paths
    database_path: Path = field(
        default_factory=lambda: _resolve_backend_path(os.getenv("DATABASE_PATH", "campus_mode.db"))
    )
    swiggy_tokens_path: Path = field(
        default_factory=lambda: _resolve_backend_path(os.getenv("SWIGGY_TOKENS_PATH", ".swiggy_tokens.json"))
    )

    # Server & CORS
    cors_origins: List[str] = field(
        default_factory=lambda: _parse_csv(
            os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
        )
    )

    @property
    def has_gemini_key(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def is_vertex_express_key(self) -> bool:
        return self.gemini_api_key.startswith("AQ.")


def _resolve_backend_path(raw: str) -> Path:
    path = Path(raw)
    if path.is_absolute():
        return path
    return BACKEND_DIR / path


settings = Settings()
