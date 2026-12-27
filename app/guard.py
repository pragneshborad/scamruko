"""Wraps every request: who may call the API, how big a request may be, and which security headers go back."""

from __future__ import annotations

import json
from urllib.parse import urlsplit

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.limits import MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, MAX_JSON_BYTES

BODY_LIMITS = {
    "/api/voice": MAX_AUDIO_BYTES,
    "/api/story": MAX_AUDIO_BYTES,
    "/api/image": MAX_IMAGE_BYTES,
    "/api/payment": MAX_IMAGE_BYTES,
}

SECURITY_HEADERS = {
    "content-security-policy": (
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; media-src 'self' blob:; font-src 'self'; "
        "connect-src 'self' wss://apps.sarvam.ai; "  # the practice call (app/practice.py)
        "manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    ),
    "permissions-policy": "microphone=(self), camera=(), geolocation=()",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
}


def _from_our_page(headers: Headers) -> bool:
    """Browsers add Origin to every POST and a web page cannot change it. Other programs can, so limits still apply."""
    origin = urlsplit(headers.get("origin", ""))
    return origin.scheme in ("http", "https") and origin.netloc == headers.get("host", "")


class Guard:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        path = scope["path"]
        is_api = path.startswith("/api/")

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = MutableHeaders(scope=message)
                for name, value in SECURITY_HEADERS.items():
                    headers[name] = value
                if is_api:
                    headers["cache-control"] = "no-store"
            await send(message)

        if is_api and scope["method"] == "POST":
            headers = Headers(scope=scope)
            if not _from_our_page(headers):
                await _refuse(send_with_headers, 403, "forbidden")
                return
            most = BODY_LIMITS.get(path, MAX_JSON_BYTES)
            declared = headers.get("content-length", "0")
            if not declared.isdecimal() or int(declared) > most:
                await _refuse(send_with_headers, 413, "too_big")
                return
            # Count the real bytes too, because the declared size can be missing or false.
            body = bytearray()
            while True:
                message = await receive()
                if message["type"] != "http.request":
                    return  # the visitor left
                body += message.get("body", b"")
                if len(body) > most:
                    await _refuse(send_with_headers, 413, "too_big")
                    return
                if not message.get("more_body"):
                    break
            receive = _replay(bytes(body), receive)
        await self.app(scope, receive, send_with_headers)


def _replay(body: bytes, receive: Receive) -> Receive:
    sent = False

    async def replay() -> Message:
        nonlocal sent
        if sent:
            return await receive()
        sent = True
        return {"type": "http.request", "body": body, "more_body": False}

    return replay


async def _refuse(send: Send, status: int, code: str) -> None:
    body = json.dumps({"detail": code}).encode()
    headers = [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]
    await send({"type": "http.response.start", "status": status, "headers": headers})
    await send({"type": "http.response.body", "body": body})
