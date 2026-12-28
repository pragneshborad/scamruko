"""The ScamRuko web server."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Annotated, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app import facts, limits, media, practice, sarvam, speech, spoken, texts
from app.complaint import Details, Letters, write_letters
from app.decide import SIGNS, Verdict
from app.guard import Guard
from app.redact import hide_secrets
from app.signs import check_text, scam_rules
from app.translate import translate

load_dotenv()
log = logging.getLogger("scamruko")
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

# The API description pages are off: only our own web app uses this API.
app = FastAPI(title="ScamRuko", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(Guard)

# Errors carry a short code in "detail". The web app shows the sentence for it in the user's language.


class CheckRequest(BaseModel):
    text: str = Field(max_length=limits.MAX_TEXT_CHARS)
    language: texts.Language = "hi"


class TranslateRequest(BaseModel):
    text: str = Field(max_length=limits.MAX_TRANSLATE_CHARS)
    language: texts.Language


class Reason(BaseModel):
    sign: str
    reason: str
    quote: str


class Source(BaseModel):
    """An official warning about this scam. Always from data/scam_rules.json, never from the model."""

    name: str
    url: str


class CheckResponse(BaseModel):
    verdict: Verdict
    title: str
    reasons: list[Reason]
    advice: list[str]
    scam: str | None = None
    source: Source | None = None
    question: str | None = None


class SpeakRequest(BaseModel):
    verdict: Verdict
    signs: list[Annotated[str, Field(max_length=40)]] = Field(default=[], max_length=len(SIGNS))
    scam: str | None = Field(default=None, max_length=40)
    question: bool = False
    language: texts.Language = "hi"


class TextResponse(BaseModel):
    text: str


class StoryRequest(BaseModel):
    text: str = Field(max_length=limits.MAX_TEXT_CHARS)


class DetailsRequest(StoryRequest):
    asked: str | None = Field(default=None, max_length=20)


class AskRequest(BaseModel):
    field: str = Field(max_length=20)
    value: str | None = Field(default=None, max_length=80)
    language: texts.Language = "hi"


class LettersRequest(BaseModel):
    details: Details
    confirmed: Literal[True]  # the user has checked every value
    language: texts.Language = "hi"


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


@app.post("/api/story")
async def story(request: Request) -> TextResponse:
    """What happened, spoken for the complaint. Dictate leaves out "um" and slips such as "5,000, no, 18,000".

    The scam check uses /api/voice instead, because there every word may matter.
    """
    audio = await request.body()
    media.check_audio(audio)
    count_use("voice", request)
    try:
        text = await sarvam.dictate(audio)
    except sarvam.SarvamError as exc:
        log.warning("sarvam: %s", exc)
        text = await sarvam.transcribe(audio)
    if not text:
        raise HTTPException(422, "no_speech")
    return TextResponse(text=hide_secrets(text)[: limits.MAX_TEXT_CHARS])


@app.post("/api/translate")
async def translate_message(body: TranslateRequest, request: Request) -> TextResponse:
    text = hide_secrets(body.text.strip())
    if not text:
        raise HTTPException(422, "empty")
    count_use("translate", request)
    return TextResponse(text=await translate(text, body.language))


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
        source=Source(**scam_rules()[result.scam_id]["source"]) if result.scam_id else None,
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


@app.post("/api/payment")
async def payment(request: Request) -> dict[str, str]:
    """Details from a payment screenshot, for the user to check. A detail that was not found is left out."""
    data = await request.body()
    kind = media.image_type(data)
    count_use("image", request)
    found = facts.from_payment(await sarvam.read_payment(data, kind))
    if not found:
        raise HTTPException(422, "no_details")
    return found


@app.post("/api/facts")
async def story_facts(body: StoryRequest) -> dict[str, str]:
    """Details from the user's own story, for the user to check. Uses no credits."""
    return facts.from_story(hide_secrets(body.text))


@app.post("/api/details")
async def spoken_details(body: DetailsRequest, request: Request) -> dict[str, str]:
    """What the user said for the form: name, mobile, email, bank, payment. Only suggestions, for the user to check."""
    if body.asked and body.asked not in spoken.FIELDS:
        raise HTTPException(422, "bad_request")
    text = hide_secrets(body.text.strip())
    if not text:
        raise HTTPException(422, "empty")
    try:
        count_use("details", request)
    except limits.LimitReached:
        return {} if body.asked else spoken.plain(text)  # the user can still type, so this is no reason to stop anyone
    return await spoken.from_speech(text, body.asked)


@app.post("/api/ask")
async def ask(body: AskRequest, request: Request) -> Response:
    """Speaks one of our own questions, or reads the user's answer back. An answer is never kept, not even as sound."""
    if body.value is not None:
        words = spoken.read_back(body.field, hide_secrets(body.value))
        if not words:
            raise HTTPException(422, "bad_request")
        count_use("ask", request)
        return Response(await speech.say_once(words, body.language), media_type="audio/wav")
    question = spoken.questions()[body.language].get(body.field)
    if not question:
        raise HTTPException(422, "bad_request")
    if not speech.all_ready([question], body.language):
        count_use("ask", request)
    return Response(await speech.speak_lines([question], body.language), media_type="audio/wav")


@app.post("/api/letters")
async def letters(body: LettersRequest) -> Letters:
    """The police and bank letters. Built, sent back and forgotten. Uses no credits."""
    return write_letters(body.details, body.language)


@app.get("/api/practice")
async def practice_ready() -> dict[str, bool]:
    return {"ready": practice.is_ready()}


@app.get("/api/practice/orgs/{names:path}/url")
async def practice_link(names: str, request: Request) -> dict[str, str]:
    """Sarvam's web kit asks for this path. The names in it are ignored: only our own agent can be called."""
    if request.headers.get("sec-fetch-site") != "same-origin":  # a GET has no Origin for the guard to check
        raise HTTPException(403, "forbidden")
    if practice.is_ready():
        count_use("practice", request)
    return await practice.call_link()


if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True))
