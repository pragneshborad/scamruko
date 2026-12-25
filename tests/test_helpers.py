"""The second reader, Prism, Dictate and Translate. No network and no credits."""

import asyncio
import io
import wave

import pytest
from fastapi.testclient import TestClient

from app import limits, main, sarvam, signs
from app.decide import FoundSign, Verdict
from app.translate import PIECE, pieces

NOTHING = '{"signs": [], "scam": null, "needs_detail": false}'
AUTHORITY = '{"signs": [{"id": "asks_secret", "quote": "tell me the OTP"}, {"id": "fake_authority_payment", "quote": "bank"}], "scam": null, "needs_detail": false}'


@pytest.fixture
def page(monkeypatch) -> TestClient:
    monkeypatch.setattr(limits, "counter", limits.Counter())
    return TestClient(main.app, headers={"origin": "http://testserver"})


def fake(monkeypatch, name: str, answer):
    async def call(*args, **kwargs):
        result = answer(*args, **kwargs) if callable(answer) else answer
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(sarvam, name, call)


def clip() -> bytes:
    out = io.BytesIO()
    with wave.open(out, "wb") as sound:
        sound.setnchannels(1)
        sound.setsampwidth(2)
        sound.setframerate(16000)
        sound.writeframes(bytes(32000))
    return out.getvalue()


def test_two_different_models_read_every_message(monkeypatch):
    asked = []

    def chat(*_, open_model, **__):
        asked.append(open_model)
        return NOTHING

    fake(monkeypatch, "chat", chat)
    asyncio.run(signs.check_text("hello"))
    assert sorted(asked) == [False, True]


def test_when_the_second_model_fails_the_first_reads_twice(monkeypatch):
    fake(monkeypatch, "chat", lambda *_, open_model, **__: sarvam.SarvamError("down") if open_model else AUTHORITY)
    assert asyncio.run(signs.check_text("The bank said tell me the OTP")).verdict is Verdict.SCAM


def test_a_reason_that_does_not_fit_is_left_out(monkeypatch):
    fake(monkeypatch, "chat", AUTHORITY)
    fake(monkeypatch, "yes_scores", {"asks_secret": 0.97, "fake_authority_payment": 0.03})
    result = asyncio.run(signs.check_text("The bank said tell me the OTP"))
    assert result.verdict is Verdict.SCAM and [s.id for s in result.signs] == ["asks_secret"]


@pytest.mark.parametrize("ids", [["asks_secret"], ["pay_to_keep", "fear_or_hurry"], ["fear_or_hurry"]])
def test_prism_can_never_make_a_result_softer(ids):
    found = [FoundSign(i, "x") for i in ids]
    assert signs.drop_doubtful(found, dict.fromkeys(ids, 0.0)) == found


@pytest.mark.parametrize(
    ("scores", "expected"),
    [
        ({"advance_fee": 0.95}, Verdict.UNSURE),
        ({"advance_fee": 0.5}, Verdict.NO_SIGNS),
        ({"fear_or_hurry": 0.95}, Verdict.NO_SIGNS),  # a due date can feel like hurry, so a weak sign is not enough
    ],
)
def test_a_strong_sign_only_prism_saw_is_not_a_clean_result(monkeypatch, scores, expected):
    fake(monkeypatch, "chat", NOTHING)
    fake(monkeypatch, "yes_scores", scores)
    assert asyncio.run(signs.check_text("hello")).verdict is expected


def test_the_spoken_story_uses_dictate_and_hides_secrets(monkeypatch, page):
    fake(monkeypatch, "dictate", "I sent 18000 rupees and my OTP was 482910")
    text = page.post("/api/story", content=clip(), headers={"content-type": "audio/wav"}).json()["text"]
    assert "18000" in text and "482910" not in text


def test_the_story_still_works_when_dictate_is_down(monkeypatch, page):
    fake(monkeypatch, "dictate", sarvam.SarvamError("down"))
    fake(monkeypatch, "transcribe", "what I said")
    reply = page.post("/api/story", content=clip(), headers={"content-type": "audio/wav"})
    assert reply.json() == {"text": "what I said"}


def test_translation_hides_secrets_and_uses_the_right_code(monkeypatch, page):
    asked = []
    fake(monkeypatch, "find_language", lambda text: asked.append(text) or "en-IN")
    fake(monkeypatch, "translate", lambda text, *languages: asked.append((text, *languages)) or "ok")
    assert page.post("/api/translate", json={"text": "Your OTP is 482910", "language": "or"}).json() == {"text": "ok"}
    assert asked[1][1:] == ("en-IN", "od-IN") and "482910" not in str(asked)


def test_the_same_language_only_gets_other_letters(monkeypatch):
    async def call(name, method, path, **_):
        return {"/transliterate": {"transliterated_text": "letters"}, "/translate": {"translated_text": "words"}}[path]

    monkeypatch.setattr(sarvam, "_call", call)
    assert asyncio.run(sarvam.translate("Aapka khata", "hi-IN", "hi-IN")) == "letters"
    assert asyncio.run(sarvam.translate("Aapka khata", "hi-IN", "gu-IN")) == "words"


def test_too_much_text_is_not_translated(page):
    reply = page.post("/api/translate", json={"text": "a" * (limits.MAX_TRANSLATE_CHARS + 1), "language": "hi"})
    assert (reply.status_code, reply.json()["detail"]) == (422, "text_too_long")


@pytest.mark.parametrize("text", ["word " * 390, "x" * 1950, "यह एक वाक्य है। " * 120, "line\n" * 380])
def test_a_long_message_is_cut_without_losing_anything(text):
    parts = pieces(text)
    assert all(len(part) <= PIECE for part in parts)
    assert "".join("".join(parts).split()) == "".join(text.split())
