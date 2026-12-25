"""Every call to Sarvam goes through here. Never logs keys, what a user said, or Sarvam's replies."""

from __future__ import annotations

import asyncio
import base64
import binascii
import json
import os
import time
from typing import Any

import httpx

BASE_URL = "https://api.sarvam.ai"
READ_SECONDS = 25  # the longest we wait for a screenshot
SPEECH_RATE = 16000  # clear enough for speech, and quick to load on a phone
SCREENSHOT_SCHEMA = {
    "type": "object",
    "properties": {
        "text": {
            "type": "string",
            "description": "All the text visible in the image, copied exactly as written, in reading order, in its own "
            "language and script. Do not summarise, translate or leave anything out.",
        }
    },
}


def _printed(what: str) -> dict[str, str]:
    return {"type": "string", "description": f"{what}, copied exactly as printed. Null if it is not in the image."}


PAYMENT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "amount": _printed("The amount paid"),
        "when": _printed("The date and time of the payment"),
        "utr": _printed("The UTR, RRN or UPI transaction number"),
        "bank": _printed("The bank of the person who paid, without the account number"),
        "scammer_upi": _printed("The UPI ID or account number that received the money"),
    },
}


class SarvamError(Exception):
    """A Sarvam call failed. The message is safe to log: it holds no user text."""

    def __init__(self, message: str, *, busy: bool = False) -> None:
        super().__init__(message)
        self.busy = busy


def tts_model() -> str:
    return os.environ.get("SARVAM_TTS_MODEL") or "bulbul:v4-flash"


def _headers() -> dict[str, str]:
    key = os.environ.get("SARVAM_API_KEY", "").strip()
    if not key:
        raise SarvamError("SARVAM_API_KEY is not set")
    return {"api-subscription-key": key}


async def _call(name: str, method: str, path: str, *, timeout: float, **request: Any) -> dict:
    """`name` is what goes in the log. Paths can hold a job number, so they stay out of it."""
    try:
        async with httpx.AsyncClient(base_url=BASE_URL, timeout=timeout) as client:
            response = await client.request(method, path, headers=_headers(), **request)
    except httpx.HTTPError as exc:
        raise SarvamError(f"{name}: {type(exc).__name__}") from None
    if not response.is_success:
        raise SarvamError(f"{name}: HTTP {response.status_code}", busy=response.status_code == 429)
    try:
        data = response.json()
    except ValueError:
        raise SarvamError(f"{name}: reply was not JSON") from None
    if not isinstance(data, dict):
        raise SarvamError(f"{name}: unexpected reply")
    return data


async def chat(system: str, user: str, *, schema: dict[str, Any], max_tokens: int = 600) -> str:
    """Returns JSON text. Sarvam is told to keep strictly to the schema, and the caller must still check it."""
    body = {
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "reply", "schema": schema, "strict": True},
        },
        "model": os.environ.get("SARVAM_CHAT_MODEL") or "sarvam-105b-conversations",
        "temperature": 0,
        "max_tokens": max_tokens,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }
    data = await _call("chat", "POST", "/v1/chat/completions", json=body, timeout=20)
    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        content = None
    if not isinstance(content, str) or not content.strip():
        raise SarvamError("chat: empty reply")
    return content


async def transcribe(wav: bytes) -> str:
    """Speech to text. The language is detected, because people do not always speak the language of the screen."""
    form = {
        "model": os.environ.get("SARVAM_STT_MODEL") or "saaras:v4",
        "mode": "transcribe",
        "language_code": "unknown",
    }
    files = {"file": ("voice.wav", wav, "audio/wav")}
    data = await _call("speech to text", "POST", "/speech-to-text", data=form, files=files, timeout=30)
    text = data.get("transcript")
    if not isinstance(text, str):
        raise SarvamError("speech to text: unexpected reply")
    return text.strip()


async def speak(text: str, language: str, voice: str) -> bytes:
    body = {
        "text": text,
        "language_code": language,
        "speaker": voice,
        "model": tts_model(),
        "speech_sample_rate": SPEECH_RATE,
    }
    data = await _call("text to speech", "POST", "/text-to-speech", json=body, timeout=20)
    try:
        audio = base64.b64decode(data["audios"][0], validate=True)
    except (KeyError, IndexError, TypeError, binascii.Error):
        audio = b""
    if not audio:
        raise SarvamError("text to speech: no audio in the reply")
    return audio


async def read_image(image: bytes, kind: str) -> str:
    """Read all the words in a screenshot."""
    text = (await _extract(image, kind, SCREENSHOT_SCHEMA)).get("text")  # null when the image has no words
    return text.strip() if isinstance(text, str) else ""


async def read_payment(image: bytes, kind: str) -> dict[str, str]:
    """Read the details of a payment screenshot. A detail that is not in the image is left out."""
    found = await _extract(image, kind, PAYMENT_SCHEMA)
    names = PAYMENT_SCHEMA["properties"]
    return {name: found[name].strip() for name in names if isinstance(found.get(name), str) and found[name].strip()}


async def _extract(image: bytes, kind: str, schema: dict[str, Any]) -> dict:
    """Only the fields we asked for leave this function: the full reply holds a link to the image."""
    form = {
        "schema": json.dumps(schema),
        "mode": "basic",
        "model": os.environ.get("SARVAM_VISION_MODEL") or "sarvam-vision-v1",
    }
    files = {"file": (f"screenshot.{'jpg' if kind == 'jpeg' else kind}", image, f"image/{kind}")}
    deadline = time.monotonic() + READ_SECONDS
    job = (await _call("screenshot", "POST", "/doc-ai/v1/job/extract", data=form, files=files, timeout=20)).get("job_id")
    if not isinstance(job, str) or not job.replace("-", "").replace("_", "").isalnum():
        raise SarvamError("screenshot: no job in the reply")
    while True:
        await asyncio.sleep(0.6)
        status = (await _call("screenshot status", "GET", f"/doc-ai/v1/job/{job}/status", timeout=10)).get("status")
        if status in ("completed", "partially_completed"):
            break
        if status in ("failed", "rejected"):
            raise SarvamError(f"screenshot: job {status}")
        if time.monotonic() > deadline:
            raise SarvamError("screenshot: took too long")
    result = (await _call("screenshot result", "GET", f"/doc-ai/v1/job/{job}/results", timeout=10)).get("result")
    if not isinstance(result, dict) or not result.keys() & schema["properties"].keys():
        raise SarvamError("screenshot: unexpected reply")
    return result
