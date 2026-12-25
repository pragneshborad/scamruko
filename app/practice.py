"""The practice call: a voice agent on Sarvam's Voice Agents platform plays a made-up scammer, so people can say no.

The browser talks to the agent directly. This server only fetches a one-time link, so the key never leaves it.
The feature stays hidden until all four settings below are in the environment.
"""

from __future__ import annotations

import os
from urllib.parse import quote, urlsplit

import httpx

from app.sarvam import SarvamError

RUNTIME = "https://apps.sarvam.ai/api/app-runtime"
HOST = "apps.sarvam.ai"
SETTINGS = ("SARVAM_AGENTS_KEY", "SARVAM_AGENTS_ORG", "SARVAM_AGENTS_WORKSPACE", "SARVAM_AGENTS_APP")


def _settings() -> list[str]:
    return [os.environ.get(name, "").strip() for name in SETTINGS]


def is_ready() -> bool:
    return all(_settings())


async def call_link() -> dict[str, str]:
    """A link that works for one call. Never logged: whoever holds it can use our credits for that call."""
    if not is_ready():
        raise SarvamError("practice call: not set up")
    key, org, workspace, agent = _settings()
    path = f"/orgs/{quote(org, safe='')}/workspaces/{quote(workspace, safe='')}/apps/{quote(agent, safe='')}/url"
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                RUNTIME + path, params={"interaction_type": "call"}, headers={"X-API-Key": key}
            )
        data = response.json() if response.is_success else {}
    except (httpx.HTTPError, ValueError) as exc:
        raise SarvamError(f"practice call: {type(exc).__name__}") from None
    if not response.is_success:
        raise SarvamError(f"practice call: HTTP {response.status_code}", busy=response.status_code == 429)
    link, reference = data.get("url"), data.get("reference_id")
    if not isinstance(link, str) or not isinstance(reference, str):
        raise SarvamError("practice call: unexpected reply")
    # The page's security policy allows only this address, so say so here instead of failing silently in the browser.
    if urlsplit(link).scheme != "wss" or urlsplit(link).hostname != HOST:
        raise SarvamError("practice call: unexpected address")
    return {"url": link, "reference_id": reference}
