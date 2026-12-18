"""Swiggy MCP OAuth 2.1 + PKCE (S256) + RFC 7591 Dynamic Client Registration."""

from __future__ import annotations

import base64
import hashlib
import json
import re
import secrets
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
from urllib.parse import parse_qs, urlencode, urlparse

import httpx
from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

from app.config import settings

WHITELISTED_REDIRECT_URIS = [
    "http://localhost:3000/callback",
    "http://127.0.0.1:3000/callback",
    "http://127.0.0.1:8000/callback",
    "http://localhost:8000/callback",
    "http://localhost/callback",
    "http://localhost",
    "http://127.0.0.1/callback",
    "http://127.0.0.1",
]

BLOCKED_TOOLS_LIST = ["checkout", "confirm_order", "place_food_order"]


class TokenExchangeError(RuntimeError):
    """Raised when Swiggy's /auth/token rejects an authorization code or grant."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def generate_pkce_pair() -> Tuple[str, str]:
    """Generate RFC 7636 PKCE verifier and S256 code challenge."""
    verifier = secrets.token_urlsafe(64)[:96]
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return verifier, challenge


def parse_callback_input(
    callback_url: Optional[str] = None,
    code: Optional[str] = None,
    state: Optional[str] = None,
) -> Tuple[str, Optional[str]]:
    """Extract authorization code and optional state from either a pasted URL or direct fields."""
    parsed_code = (code or "").strip()
    parsed_state = (state or "").strip() or None

    if callback_url and callback_url.strip():
        raw = callback_url.strip()
        if "?" not in raw and "code=" in raw:
            raw = f"http://127.0.0.1:8000/callback?{raw.lstrip('?')}"
        parsed = urlparse(raw)
        qs = parse_qs(parsed.query)
        if "error" in qs:
            err = qs["error"][0]
            desc = qs.get("error_description", [""])[0]
            raise ValueError(f"Swiggy OAuth returned an error: {err} {desc}".strip())
        if not parsed_code and "code" in qs:
            parsed_code = qs["code"][0].strip()
        if not parsed_state and "state" in qs:
            parsed_state = qs["state"][0].strip()

        # Swiggy's cached Cookie Flow redirects to:
        # https://mcp.swiggy.com/auth?success=true&redirect_uri=<encoded callback URL containing ?code=...&state=...>
        # Unwrap nested redirect_uri cleanly so pasting a stalled "Signed in · Swiggy" URL still extracts the code.
        if not parsed_code and "redirect_uri" in qs:
            nested_raw = qs["redirect_uri"][0].strip()
            if nested_raw:
                nested_qs = parse_qs(urlparse(nested_raw).query)
                if "error" in nested_qs:
                    err = nested_qs["error"][0]
                    desc = nested_qs.get("error_description", [""])[0]
                    raise ValueError(f"Swiggy OAuth returned an error: {err} {desc}".strip())
                if "code" in nested_qs:
                    parsed_code = nested_qs["code"][0].strip()
                if not parsed_state and "state" in nested_qs:
                    parsed_state = nested_qs["state"][0].strip()

        if not parsed_code:
            if parsed.hostname and "swiggy.com" in parsed.hostname.lower():
                raise ValueError(
                    "That is the Swiggy login URL (mcp.swiggy.com/auth) without an authorization code yet. "
                    "Complete Phone + OTP on Swiggy's tab — it will automatically redirect to "
                    f"{settings.swiggy_redirect_uri} and connect without manual copy-paste."
                )
            raise ValueError(
                "No `?code=...` parameter found in that URL. Complete Swiggy Phone + OTP first, or paste the "
                f"redirected `{settings.swiggy_redirect_uri}?code=...&state=...` URL."
            )

    if not parsed_code:
        raise ValueError(
            "Missing authorization code. Complete Swiggy Phone + OTP so it redirects automatically to "
            f"{settings.swiggy_redirect_uri}, or paste the redirected callback URL containing `?code=...`."
        )

    if re.fullmatch(r"\d{4,6}", parsed_code):
        raise ValueError(
            "That looks like your SMS OTP code. Enter the SMS OTP on Swiggy's login tab (not here) — "
            f"once verified, Swiggy will automatically redirect to {settings.swiggy_redirect_uri} and finish login."
        )

    return parsed_code, parsed_state


def _extract_oauth_error_text(resp: httpx.Response) -> str:
    try:
        payload = resp.json()
        if isinstance(payload, dict):
            desc = payload.get("error_description") or payload.get("message") or payload.get("error")
            if desc:
                return str(desc)
    except Exception:
        pass
    return resp.text[:240].strip() or f"HTTP {resp.status_code}"


class SwiggyOAuthManager:
    """Manages Swiggy MCP OAuth discovery, RFC 7591 registration, PKCE flow, and token persistence."""

    def __init__(
        self,
        base_url: Optional[str] = None,
        redirect_uri: Optional[str] = None,
        scopes: Optional[str] = None,
        tokens_path: Optional[Path] = None,
    ) -> None:
        self.base_url = (base_url or settings.swiggy_mcp_base_url).rstrip("/")
        self.default_redirect_uri = (redirect_uri or settings.swiggy_redirect_uri).strip()
        self.scopes = scopes or settings.swiggy_scopes
        self.tokens_path = tokens_path or settings.swiggy_tokens_path
        self._metadata_cache: Optional[Dict[str, Any]] = None
        self._last_error: Optional[str] = None
        self._session_ids: Dict[str, str] = {}
        self._state_store: Dict[str, Any] = self._load_store()
        self._invalidate_if_redirect_changed(self.default_redirect_uri)

    def _default_store(self) -> Dict[str, Any]:
        return {
            "client_id": None,
            "client_secret": None,
            "redirect_uri": self.default_redirect_uri,
            "access_token": None,
            "refresh_token": None,
            "token_type": "Bearer",
            "expires_at": None,
            "scopes": self.scopes.split(),
            "pending_states": {},
            "latest_state": None,
        }

    def _load_store(self) -> Dict[str, Any]:
        if self.tokens_path.exists():
            try:
                data = json.loads(self.tokens_path.read_text(encoding="utf-8"))
                merged = self._default_store()
                merged.update(data)
                return merged
            except Exception:
                return self._default_store()
        return self._default_store()

    def _save_store(self) -> None:
        self.tokens_path.parent.mkdir(parents=True, exist_ok=True)
        self.tokens_path.write_text(json.dumps(self._state_store, indent=2), encoding="utf-8")

    def _invalidate_if_redirect_changed(self, target_redirect: str) -> None:
        """Clear stale client_id & pending PKCE states whenever redirect_uri changes."""
        stored_redirect = (self._state_store.get("redirect_uri") or "").strip()
        if stored_redirect and stored_redirect != target_redirect:
            self._state_store["client_id"] = None
            self._state_store["client_secret"] = None
            self._state_store["redirect_uri"] = target_redirect
            self._state_store["pending_states"] = {}
            self._state_store["latest_state"] = None
            if self.tokens_path.exists():
                self._save_store()

    def reload(self) -> None:
        self._state_store = self._load_store()

    def set_session_id(self, vertical: str, session_id: str) -> None:
        if session_id:
            self._session_ids[vertical] = session_id

    def get_session_id(self, vertical: str) -> Optional[str]:
        return self._session_ids.get(vertical)

    def clear_session_ids(self) -> None:
        self._session_ids.clear()

    def _default_metadata(self) -> Dict[str, Any]:
        return {
            "issuer": f"{self.base_url}/auth",
            "authorization_endpoint": f"{self.base_url}/auth/authorize",
            "token_endpoint": f"{self.base_url}/auth/token",
            "registration_endpoint": f"{self.base_url}/auth/register",
            "code_challenge_methods_supported": ["S256"],
            "scopes_supported": ["mcp:tools", "mcp:resources", "mcp:prompts"],
        }

    async def discover_metadata(self, force_refresh: bool = False) -> Dict[str, Any]:
        if self._metadata_cache and not force_refresh:
            return self._metadata_cache

        url = f"{self.base_url}/.well-known/oauth-authorization-server"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(url, headers={"Accept": "application/json"})
                if resp.status_code == 200:
                    data = resp.json()
                    merged = self._default_metadata()
                    merged.update({k: v for k, v in data.items() if v})
                    self._metadata_cache = merged
                    return merged
        except Exception as exc:
            self._last_error = f"OAuth metadata discovery fallback: {type(exc).__name__}"

        self._metadata_cache = self._default_metadata()
        return self._metadata_cache

    async def ensure_client_registered(self, redirect_uri: Optional[str] = None) -> str:
        target_redirect = (redirect_uri or self.default_redirect_uri).strip()
        self._invalidate_if_redirect_changed(target_redirect)

        if self._state_store.get("client_id") and self._state_store.get("redirect_uri") == target_redirect:
            return str(self._state_store["client_id"])

        meta = await self.discover_metadata()
        reg_endpoint = meta["registration_endpoint"]

        # Register the exact active redirect_uri cleanly (Swiggy enforces exact-match redirect_uri rules)
        payloads = [
            {
                "client_name": "Swiggy Campus Mode (IIT KGP)",
                "redirect_uris": [target_redirect],
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
                "token_endpoint_auth_method": "none",
                "scope": self.scopes,
            },
            {
                "client_name": "Swiggy Campus Mode (IIT KGP)",
                "redirect_uris": [target_redirect],
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
                "token_endpoint_auth_method": "none",
            },
        ]

        last_err = "Dynamic client registration failed"
        async with httpx.AsyncClient(timeout=15.0) as client:
            for payload in payloads:
                try:
                    resp = await client.post(
                        reg_endpoint,
                        json=payload,
                        headers={"Content-Type": "application/json", "Accept": "application/json"},
                    )
                    if resp.status_code in (200, 201):
                        reg = resp.json()
                        client_id = reg.get("client_id")
                        if client_id:
                            self._state_store["client_id"] = client_id
                            self._state_store["client_secret"] = reg.get("client_secret")
                            self._state_store["redirect_uri"] = target_redirect
                            self._save_store()
                            self._last_error = None
                            return str(client_id)
                    last_err = f"Registration HTTP {resp.status_code}: {_extract_oauth_error_text(resp)}"
                except Exception as exc:
                    last_err = f"Registration error: {type(exc).__name__}: {exc}"

        self._last_error = last_err
        raise RuntimeError(last_err)

    async def start_auth(self, redirect_uri: Optional[str] = None) -> Dict[str, Any]:
        target_redirect = (redirect_uri or self.default_redirect_uri).strip()
        meta = await self.discover_metadata()
        client_id = await self.ensure_client_registered(target_redirect)

        verifier, challenge = generate_pkce_pair()
        state = secrets.token_urlsafe(24)

        pending = self._state_store.get("pending_states", {})
        if len(pending) >= 5:
            oldest = sorted(pending.items(), key=lambda kv: kv[1].get("created_at", 0))[:-4]
            for old_key, _ in oldest:
                pending.pop(old_key, None)

        pending[state] = {
            "code_verifier": verifier,
            "redirect_uri": target_redirect,
            "client_id": client_id,
            "created_at": time.time(),
        }
        self._state_store["pending_states"] = pending
        self._state_store["latest_state"] = state
        self._state_store["redirect_uri"] = target_redirect
        self._save_store()

        params = {
            "response_type": "code",
            "client_id": client_id,
            "redirect_uri": target_redirect,
            "scope": self.scopes,
            "state": state,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
        }
        authorize_url = f"{meta['authorization_endpoint']}?{urlencode(params)}"

        is_auto_loopback = ":8000" in target_redirect or ":3000" in target_redirect
        instructions = (
            f"Complete Swiggy Phone + OTP in the opened tab. Swiggy will automatically redirect back to "
            f"{target_redirect} and connect automatically — no manual copy-paste needed! "
            "(If an embedded IDE browser stalls on 'Signed in · Swiggy', click Copy Auth URL and open it in Chrome/Edge, "
            "or paste the Signed-in URL directly into Step 2.)"
            if is_auto_loopback
            else (
                "Complete Swiggy Phone + OTP in the browser. If the redirected localhost page cannot connect, "
                "copy the full callback URL containing `?code=...&state=...` from the browser address bar and paste it below."
            )
        )

        return {
            "authorize_url": authorize_url,
            "state": state,
            "redirect_uri": target_redirect,
            "client_id": client_id,
            "scopes": self.scopes,
            "manual_fallback_instructions": instructions,
        }

    async def exchange_code(
        self,
        code: str,
        state: Optional[str] = None,
    ) -> Dict[str, Any]:
        pending = self._state_store.get("pending_states", {})
        resolved_state = state or self._state_store.get("latest_state")
        session = pending.get(resolved_state) if resolved_state else None

        # Reload from disk once in case uvicorn reloaded or another worker saved the pending PKCE session
        if not session and self.tokens_path.exists():
            self.reload()
            pending = self._state_store.get("pending_states", {})
            resolved_state = state or self._state_store.get("latest_state")
            session = pending.get(resolved_state) if resolved_state else None

        if not session:
            raise ValueError(
                "No matching pending PKCE login session found (it may have expired or been cleared). "
                "Close any old Swiggy tab and click 'Launch Swiggy OAuth' again for a fresh session."
            )

        meta = await self.discover_metadata()
        token_endpoint = meta["token_endpoint"]

        # Official Swiggy MCP authenticate.md spec sends JSON body to POST /auth/token
        token_body: Dict[str, Any] = {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": session["redirect_uri"],
            "client_id": session["client_id"],
            "code_verifier": session["code_verifier"],
        }
        if self._state_store.get("client_secret"):
            token_body["client_secret"] = self._state_store["client_secret"]

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                token_endpoint,
                json=token_body,
                headers={"Content-Type": "application/json", "Accept": "application/json"},
            )
            # Fallback to form-encoded if an upstream proxy requires standard RFC 6749 form payload
            if resp.status_code == 415:
                resp = await client.post(
                    token_endpoint,
                    data=token_body,
                    headers={"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"},
                )

        if resp.status_code != 200:
            err_detail = _extract_oauth_error_text(resp)
            self._last_error = f"Token exchange failed (HTTP {resp.status_code}): {err_detail}"
            hint = (
                " Swiggy authorization codes expire after 120 seconds and are single-use — "
                "close the old Swiggy tab and click 'Launch Swiggy OAuth' to retry."
                if resp.status_code == 400
                else ""
            )
            raise TokenExchangeError(
                f"Swiggy rejected authorization code (HTTP {resp.status_code}): {err_detail}.{hint}",
                status_code=400 if 400 <= resp.status_code < 500 else 502,
            )

        token_payload = resp.json()
        self._store_token_payload(token_payload)
        pending.pop(resolved_state, None)
        self._state_store["pending_states"] = pending
        self._save_store()
        self._last_error = None
        self.clear_session_ids()

        return {
            "authenticated": True,
            "message": "Swiggy MCP connected! Live Food, Instamart & Dineout tools are now active.",
            "expires_at": self.expires_at_iso(),
            "scopes": self._state_store.get("scopes", []),
        }

    def _store_token_payload(self, payload: Dict[str, Any]) -> None:
        access_token = payload.get("access_token")
        if not access_token:
            raise RuntimeError("Token response did not contain access_token.")
        self._state_store["access_token"] = access_token
        if payload.get("refresh_token"):
            self._state_store["refresh_token"] = payload["refresh_token"]
        self._state_store["token_type"] = payload.get("token_type", "Bearer")
        expires_in = payload.get("expires_in")
        if expires_in is not None:
            try:
                self._state_store["expires_at"] = time.time() + float(expires_in)
            except (TypeError, ValueError):
                self._state_store["expires_at"] = None
        scope_str = payload.get("scope")
        if isinstance(scope_str, str) and scope_str.strip():
            self._state_store["scopes"] = scope_str.split()
        self._save_store()

    async def refresh_access_token(self) -> Optional[str]:
        refresh_token = self._state_store.get("refresh_token")
        if not refresh_token:
            return None

        meta = await self.discover_metadata()
        # Per Swiggy authenticate.md: send JSON body with grant_type=refresh_token + refresh_token
        body: Dict[str, Any] = {
            "grant_type": "refresh_token",
            "refresh_token": refresh_token,
        }
        if self._state_store.get("client_id"):
            body["client_id"] = self._state_store["client_id"]
        if self._state_store.get("client_secret"):
            body["client_secret"] = self._state_store["client_secret"]

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    meta["token_endpoint"],
                    json=body,
                    headers={"Content-Type": "application/json", "Accept": "application/json"},
                )
            if resp.status_code == 200:
                self._store_token_payload(resp.json())
                self._last_error = None
                return self._state_store.get("access_token")
            self._last_error = f"Token refresh HTTP {resp.status_code}: {_extract_oauth_error_text(resp)}"
        except Exception as exc:
            self._last_error = f"Token refresh error: {type(exc).__name__}"
        return None

    async def get_valid_access_token(self) -> Optional[str]:
        token = self._state_store.get("access_token")
        if not token:
            return None
        expires_at = self._state_store.get("expires_at")
        if expires_at and time.time() >= float(expires_at) - 60:
            refreshed = await self.refresh_access_token()
            if refreshed:
                return refreshed
        return str(token)

    def is_authenticated(self) -> bool:
        token = self._state_store.get("access_token")
        if not token:
            return False
        expires_at = self._state_store.get("expires_at")
        if expires_at and time.time() >= float(expires_at) and not self._state_store.get("refresh_token"):
            return False
        return True

    def expires_at_iso(self) -> Optional[str]:
        expires_at = self._state_store.get("expires_at")
        if not expires_at:
            return None
        return datetime.fromtimestamp(float(expires_at), tz=timezone.utc).isoformat()

    def logout(self) -> Dict[str, Any]:
        self._state_store = self._default_store()
        self.clear_session_ids()
        self._last_error = None
        if self.tokens_path.exists():
            try:
                self.tokens_path.unlink()
            except OSError:
                self._save_store()
        return {"authenticated": False, "message": "Swiggy MCP session cleared."}

    def status(self) -> Dict[str, Any]:
        return {
            "authenticated": self.is_authenticated(),
            "client_registered": bool(self._state_store.get("client_id")),
            "redirect_uri": self._state_store.get("redirect_uri") or self.default_redirect_uri,
            "expires_at": self.expires_at_iso(),
            "scopes": self._state_store.get("scopes", self.scopes.split()),
            "session_ids": dict(self._session_ids),
            "blocked_tools": list(BLOCKED_TOOLS_LIST),
            "last_error": self._last_error,
        }


oauth_manager = SwiggyOAuthManager()
router = APIRouter(prefix="/api/auth/swiggy", tags=["Swiggy MCP Auth"])


class AuthStartRequest(BaseModel):
    redirect_uri: Optional[str] = None


class ExchangeCodeRequest(BaseModel):
    callback_url: Optional[str] = None
    code: Optional[str] = None
    state: Optional[str] = None


@router.post("/start")
async def start_swiggy_auth(payload: Optional[AuthStartRequest] = None) -> Dict[str, Any]:
    redirect_uri = payload.redirect_uri if payload else None
    try:
        return await oauth_manager.start_auth(redirect_uri=redirect_uri)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/callback")
async def swiggy_oauth_callback(
    request: Request,
    code: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    error: Optional[str] = Query(default=None),
) -> Any:
    accept = request.headers.get("accept", "")
    wants_json = "application/json" in accept and "text/html" not in accept

    if error:
        if wants_json:
            raise HTTPException(status_code=400, detail=f"Swiggy OAuth error: {error}")
        return HTMLResponse(
            status_code=400,
            content=_render_callback_error_html(f"Swiggy OAuth returned error: {error}"),
        )

    if not code:
        msg = "Missing authorization code in callback. Close this tab and click 'Launch Swiggy OAuth' again."
        if wants_json:
            raise HTTPException(status_code=400, detail=msg)
        return HTMLResponse(status_code=400, content=_render_callback_error_html(msg))

    try:
        result = await oauth_manager.exchange_code(code=code, state=state)
    except ValueError as exc:
        if wants_json:
            raise HTTPException(status_code=400, detail=str(exc))
        return HTMLResponse(status_code=400, content=_render_callback_error_html(str(exc)))
    except TokenExchangeError as exc:
        if wants_json:
            raise HTTPException(status_code=exc.status_code, detail=str(exc))
        return HTMLResponse(status_code=exc.status_code, content=_render_callback_error_html(str(exc)))
    except Exception as exc:
        if wants_json:
            raise HTTPException(status_code=502, detail=str(exc))
        return HTMLResponse(status_code=502, content=_render_callback_error_html(str(exc)))

    if wants_json:
        return JSONResponse(content=result)

    return HTMLResponse(content=_render_callback_success_html())


def _render_callback_success_html() -> str:
    frontend_url = settings.cors_origins[0] if settings.cors_origins else "http://localhost:3000"
    return f"""<!doctype html>
<html>
<head><meta charset="utf-8"><title>Swiggy MCP Connected</title></head>
<body style="font-family: system-ui, -apple-system, sans-serif; background:#FFF9F5; color:#1C1F26; padding:48px 20px; text-align:center;">
  <div style="max-width:480px; margin:0 auto; background:#fff; border:1px solid #f1d8c5; border-radius:20px; padding:32px; box-shadow:0 12px 32px rgba(28,31,38,0.06);">
    <div style="width:52px; height:52px; border-radius:16px; background:#ECFDF5; color:#1BA672; font-size:26px; line-height:52px; margin:0 auto 14px; font-weight:800;">✓</div>
    <h2 style="color:#FC8019; margin:0 0 8px;">Swiggy MCP Connected!</h2>
    <p style="font-size:14px; line-height:1.5; color:#374151; margin:0 0 18px;">
      Live Swiggy Food, Instamart &amp; Dineout tools are now authenticated for <strong>Swiggy Campus Mode</strong>.
      (COD checkout tools remain hard-blocked for safety.)
    </p>
    <a href="{frontend_url}" style="display:inline-block; background:#FC8019; color:#fff; text-decoration:none; font-weight:700; padding:10px 20px; border-radius:12px; font-size:14px;">
      Return to Swiggy Campus Mode
    </a>
    <p style="font-size:12px; color:#6B7280; margin-top:16px;">You can also close this tab — your Campus Mode window updates automatically on focus.</p>
  </div>
  <script>
    try {{
      if (window.opener) {{
        window.opener.postMessage({{ type: "SWIGGY_MCP_AUTH_SUCCESS" }}, "*");
      }}
    }} catch (e) {{}}
  </script>
</body>
</html>"""


def _render_callback_error_html(detail: str) -> str:
    safe_detail = (
        detail.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    return f"""<!doctype html>
<html>
<head><meta charset="utf-8"><title>Swiggy MCP Auth Retry</title></head>
<body style="font-family: system-ui, -apple-system, sans-serif; background:#FFF9F5; color:#1C1F26; padding:48px 20px; text-align:center;">
  <div style="max-width:480px; margin:0 auto; background:#fff; border:1px solid #fecaca; border-radius:20px; padding:32px;">
    <h2 style="color:#DC2626; margin:0 0 10px;">Swiggy OAuth Needs a Fresh Session</h2>
    <p style="font-size:14px; line-height:1.5; color:#374151;">{safe_detail}</p>
    <p style="font-size:12px; color:#6B7280; margin-top:16px;">Close this tab, return to Swiggy Campus Mode, and click <strong>Launch Swiggy OAuth</strong> again.</p>
  </div>
</body>
</html>"""


@router.post("/exchange-code")
async def exchange_swiggy_code(payload: ExchangeCodeRequest) -> Dict[str, Any]:
    try:
        code, state = parse_callback_input(
            callback_url=payload.callback_url,
            code=payload.code,
            state=payload.state,
        )
        return await oauth_manager.exchange_code(code=code, state=state)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except TokenExchangeError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/status")
async def swiggy_auth_status() -> Dict[str, Any]:
    return oauth_manager.status()


@router.post("/logout")
async def swiggy_auth_logout() -> Dict[str, Any]:
    return oauth_manager.logout()
