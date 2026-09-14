"""Cloudflare Access（メール OTP）の許可グループ管理。

共有リンク方式（access_key.py）への移行に伴い、この経路は使っていない。
ただし Access を戻す判断がありうるので消さずに残してある。CF_* が未設定なら
_enabled() が False になり、`/api/access-emails` は空を返し、管理画面側も
このセクションを丸ごと描画しない。
"""

import os
import httpx
from fastapi import HTTPException

CF_API_BASE = "https://api.cloudflare.com/client/v4"
CF_API_TOKEN = os.environ.get("CF_API_TOKEN", "")
CF_ACCOUNT_ID = os.environ.get("CF_ACCOUNT_ID", "")
CF_ACCESS_GROUP_ID = os.environ.get("CF_ACCESS_GROUP_ID", "")


def _enabled() -> bool:
    return bool(CF_API_TOKEN and CF_ACCOUNT_ID and CF_ACCESS_GROUP_ID)


def _headers() -> dict:
    return {
        "Authorization": f"Bearer {CF_API_TOKEN}",
        "Content-Type": "application/json",
    }


async def list_emails() -> list[str]:
    if not _enabled():
        return []
    url = f"{CF_API_BASE}/accounts/{CF_ACCOUNT_ID}/access/groups/{CF_ACCESS_GROUP_ID}"
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(url, headers=_headers())
    if r.status_code != 200:
        raise HTTPException(502, f"Cloudflare API error: {r.status_code} {r.text}")
    data = r.json()
    if not data.get("success"):
        raise HTTPException(502, f"Cloudflare API failure: {data}")
    include = data["result"].get("include", []) or []
    return [item["email"]["email"] for item in include if "email" in item]


async def replace_emails(emails: list[str]) -> list[str]:
    if not _enabled():
        raise HTTPException(503, "Cloudflare API is not configured")
    body = {
        "name": "Sakurai Dashboard Users",
        "include": [{"email": {"email": e}} for e in emails],
    }
    url = f"{CF_API_BASE}/accounts/{CF_ACCOUNT_ID}/access/groups/{CF_ACCESS_GROUP_ID}"
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.put(url, headers=_headers(), json=body)
    if r.status_code != 200:
        raise HTTPException(502, f"Cloudflare API error: {r.status_code} {r.text}")
    data = r.json()
    if not data.get("success"):
        raise HTTPException(502, f"Cloudflare API failure: {data}")
    include = data["result"].get("include", []) or []
    return [item["email"]["email"] for item in include if "email" in item]


def is_enabled() -> bool:
    return _enabled()
