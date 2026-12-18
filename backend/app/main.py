"""FastAPI application entrypoint for Swiggy Campus Mode (Team Sarvottam Munchies — IIT Kharagpur)."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from app.campus.db import campus_db
from app.campus.routes import router as campus_router
from app.campus.seed import seed_database
from app.concierge import gemini_runtime, router as concierge_router
from app.config import settings
from app.mcp_client import BLOCKED_TOOLS, router as mcp_router
from app.swiggy_auth import oauth_manager, router as swiggy_auth_router, swiggy_oauth_callback


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_database(campus_db)
    gemini_runtime.probe()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Swiggy Campus Mode prototype backend (IIT Kharagpur) — Campus Express fixed-time insulated "
        "hot-box waves, Campus Points OTP drop hubs, Campus Eats pre-order, and live Swiggy MCP + Gemini Concierge."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(swiggy_auth_router)
app.include_router(mcp_router)
app.include_router(campus_router)
app.include_router(concierge_router)


@app.get("/callback", tags=["Swiggy MCP Auth"])
async def root_swiggy_oauth_callback(
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
) -> Any:
    """Automatic RFC 8252 loopback OAuth callback (`http://127.0.0.1:8000/callback`)."""
    return await swiggy_oauth_callback(request=request, code=code, state=state, error=error)


@app.get("/api/health", tags=["Health"])
async def health_check() -> Dict[str, Any]:
    counts = campus_db.counts()
    auth_status = oauth_manager.status()
    gemini_status = gemini_runtime.status()

    return {
        "status": "ok",
        "service": settings.app_name,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "gemini": gemini_status,
        "swiggy_mcp": {
            "authenticated": auth_status["authenticated"],
            "client_registered": auth_status["client_registered"],
            "redirect_uri": auth_status["redirect_uri"],
            "expires_at": auth_status["expires_at"],
            "blocked_tools": sorted(BLOCKED_TOOLS),
        },
        "db": {
            "ready": counts["halls_count"] > 0,
            "halls_count": counts["halls_count"],
            "eats_count": counts["eats_count"],
            "waves_count": counts["waves_count"],
        },
    }
