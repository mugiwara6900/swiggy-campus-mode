"""CLI smoke test for live Swiggy MCP OAuth 2.1 + PKCE, tools/list, search_restaurants, and COD safety guard.

Usage:
  cd d:\\projects\\swiggy\\backend
  .\\.venv\\Scripts\\python.exe scripts\\mcp_smoke.py --check-discovery
  .\\.venv\\Scripts\\python.exe scripts\\mcp_smoke.py --start-auth
  .\\.venv\\Scripts\\python.exe scripts\\mcp_smoke.py --exchange-url "http://localhost/callback?code=...&state=..."
  .\\.venv\\Scripts\\python.exe scripts\\mcp_smoke.py --live-test --query "pizza"
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.mcp_client import BLOCKED_TOOLS, mcp_client  # noqa: E402
from app.swiggy_auth import oauth_manager, parse_callback_input  # noqa: E402


async def run_smoke(args: argparse.Namespace) -> int:
    print("=== Swiggy Campus Mode — MCP Smoke Test ===")

    # 1. Always verify hard COD safety block first
    for blocked in sorted(BLOCKED_TOOLS):
        try:
            await mcp_client.call_tool("food", blocked, {})
            print(f"[FAIL] Safety guard failed to block '{blocked}'!")
            return 1
        except PermissionError:
            print(f"[PASS] Hard COD safety guard blocked '{blocked}'.")

    # 2. Check OAuth metadata discovery
    if args.check_discovery or (not args.start_auth and not args.exchange_url and not args.live_test):
        meta = await oauth_manager.discover_metadata(force_refresh=True)
        print("[PASS] OAuth metadata discovered:")
        print(json.dumps({
            "issuer": meta.get("issuer"),
            "registration_endpoint": meta.get("registration_endpoint"),
            "authorization_endpoint": meta.get("authorization_endpoint"),
            "token_endpoint": meta.get("token_endpoint"),
            "code_challenge_methods_supported": meta.get("code_challenge_methods_supported"),
        }, indent=2))

    # 3. Start OAuth 2.1 + PKCE flow
    if args.start_auth:
        res = await oauth_manager.start_auth(redirect_uri=args.redirect_uri)
        print("\n[ACTION REQUIRED] Open this URL in your browser to complete Swiggy Phone + OTP login:")
        print(res["authorize_url"])
        print("\nThen paste the full redirected URL using:")
        print('  .\\.venv\\Scripts\\python.exe scripts\\mcp_smoke.py --exchange-url "<PASTED_URL>"')
        return 0

    # 4. Exchange authorization code
    if args.exchange_url:
        code, state = parse_callback_input(callback_url=args.exchange_url)
        res = await oauth_manager.exchange_code(code=code, state=state)
        print("[PASS] Token exchange succeeded:", json.dumps(res, indent=2))

    # 5. Live tools/list and search_restaurants near IIT KGP
    if args.live_test:
        if not oauth_manager.is_authenticated():
            print("[INFO] Not authenticated yet. Run with --start-auth first to connect Swiggy MCP.")
            return 2

        tools = await mcp_client.list_tools("food")
        print(f"[PASS] Live Swiggy Food MCP returned {len(tools)} tools.")
        print("       Sample tools:", [t["name"] for t in tools[:10]])

        addr_id = await mcp_client.resolve_address_id("food")
        print(f"[INFO] Resolved addressId: {addr_id}")

        search_args = {"query": args.query}
        if addr_id:
            search_args["addressId"] = addr_id
        raw = await mcp_client.call_tool("food", "search_restaurants", search_args)
        print(f"[PASS] Live search_restaurants('{args.query}') response preview:")
        print(json.dumps(raw, indent=2)[:800])

    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Swiggy MCP Live Smoke Test CLI")
    parser.add_argument("--check-discovery", action="store_true", help="Verify Swiggy OAuth discovery endpoint")
    parser.add_argument("--start-auth", action="store_true", help="Register client (RFC 7591) and print PKCE auth URL")
    parser.add_argument("--redirect-uri", default=None, help="Optional override redirect URI")
    parser.add_argument("--exchange-url", default=None, help="Full redirected callback URL containing code & state")
    parser.add_argument("--live-test", action="store_true", help="Run live tools/list and search_restaurants")
    parser.add_argument("--query", default="pizza", help="Search query for live food test")
    args = parser.parse_args()
    raise SystemExit(asyncio.run(run_smoke(args)))


if __name__ == "__main__":
    main()
