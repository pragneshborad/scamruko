"""The Ruko web server."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app import limits, media, sarvam, speech, texts
from app.decide import SIGNS, Verdict
from app.guard import Guard
from app.redact import hide_secrets
from app.signs import check_text, scam_rules

load_dotenv()
log = logging.getLogger("ruko")
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

# The API description pages are off: only our own web app uses this API.
app = FastAPI(title="Ruko", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(Guard)

# Errors carry a short code in "detail". The web app shows the sentence for it in the user's language.


class CheckRequest(BaseModel):
    text: str = Field(max_length=limits.MAX_TEXT_CHARS)
    language: texts.Language = "hi"


class Reason(BaseModel):
    sign: str
    reason: str
    quote: str


class CheckResponse(BaseModel):
    verdict: Verdict
    title: str
    reasons: list[Reason]
    advice: list[str]
    scam: str | None = None
    question: str | None = None


class SpeakRequest(BaseModel):
    verdict: Verdict
    signs: list[Annotated[str, Field(max_length=40)]] = Field(default=[], max_length=len(SIGNS))
    scam: str | None = Field(default=None, max_length=40)
    question: bool = False
    language: texts.Language = "hi"


class TextResponse(BaseModel):
    text: str


@app.exception_handler(RequestValidationError)
async def bad_request(_: Request, exc: RequestValidationError) -> JSONResponse:
    too_long = any(error["type"] == "string_too_long" for error in exc.errors())
    return JSONResponse({"detail": "text_too_long" if too_long else "bad_request"}, 422)


@app.exception_handler(limits.LimitReached)
async def limit_reached(_: Request, exc: limits.LimitReached) -> JSONResponse:
    code = "visitor_limit" if exc.scope == "visitor" else "busy"
    log.warning("limit reached: %s", exc.scope)
    return JSONResponse({"detail": code}, 429, headers={"retry-after": str(exc.retry_after)})


@app.exception_handler(media.BadFile)
async def bad_file(_: Request, exc: media.BadFile) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, 422)


@app.exception_handler(sarvam.SarvamError)
async def sarvam_failed(_: Request, exc: sarvam.SarvamError) -> JSONResponse:
    # A failed check must never look like a clean one.
    log.warning("sarvam: %s", exc)
    return JSONResponse({"detail": "busy" if exc.busy else "failed"}, 503)


def count_use(kind: str, request: Request) -> None:
    peer = request.client.host if request.client else None
    limits.counter.use(kind, limits.visitor_id(peer, request.headers))


@app.get("/api/health")
async def health() -> dict[str, bool]:
    return {"ok": True}


@app.post("/api/voice")
async def voice(request: Request) -> TextResponse:
    audio = await request.body()
    media.check_audio(audio)
    count_use("voice", request)
    text = await sarvam.transcribe(audio)
    if not text:
        raise HTTPException(422, "no_speech")
    return TextResponse(text=hide_secrets(text)[: limits.MAX_TEXT_CHARS])


@app.post("/api/image")
async def image(request: Request) -> TextResponse:
    data = await request.body()
    kind = media.image_type(data)
    count_use("image", request)
    text = await sarvam.read_image(data, kind)
    if not text:
        raise HTTPException(422, "no_text")
    text = hide_secrets(text)
    if len(text) > limits.MAX_TEXT_CHARS:
        # Cutting it could drop the one line that shows the scam.
        raise HTTPException(422, "text_too_long")
    return TextResponse(text=text)


@app.post("/api/check")
async def check(body: CheckRequest, request: Request) -> CheckResponse:
    text, lang = hide_secrets(body.text.strip()), body.language
    if not text:
        raise HTTPException(422, "empty")
    count_use("check", request)
    result = await check_text(text)
    advice = [texts.ADVICE[result.verdict][lang]]
    if result.scam_id:
        advice.append(scam_rules()[result.scam_id]["advice"][lang])
    return CheckResponse(
        verdict=result.verdict,
        title=texts.TITLE[result.verdict][lang],
        reasons=[Reason(sign=s.id, reason=texts.REASON[s.id][lang], quote=s.quote) for s in result.signs],
        advice=advice,
        scam=result.scam_id,
        question=texts.ASK_DETAIL[lang] if result.needs_detail else None,
    )


@app.post("/api/speak")
async def speak(body: SpeakRequest, request: Request) -> Response:
    if any(sign not in SIGNS for sign in body.signs) or (body.scam and body.scam not in scam_rules()):
        raise HTTPException(422, "bad_request")
    lines = speech.answer_lines(body.verdict, body.signs, body.scam, body.question, body.language)
    if not speech.all_ready(lines, body.language):
        count_use("speak", request)
    return Response(await speech.speak_lines(lines, body.language), media_type="audio/wav")


if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True))
