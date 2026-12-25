"""Limits, file checks, hidden secrets and page security. No network and no credits."""

import io
import json
import struct
import wave

import pytest
from fastapi.testclient import TestClient

from app import limits, main, media, sarvam, speech
from app.redact import HIDDEN, hide_secrets

CLEAN = '{"signs": [], "scam": null, "needs_detail": false}'


@pytest.fixture
def calls(monkeypatch, tmp_path):
    """Replaces Sarvam with fakes and records each call. Limits and saved speech start empty."""
    made = []

    async def chat(system, user, **_):
        made.append(("chat", json.loads(user)["text"]))
        return CLEAN

    async def transcribe(audio):
        made.append(("voice", len(audio)))
        return "मेरा OTP 482910 है"

    async def read_image(image, kind):
        made.append(("image", kind))
        return "Pay now"

    async def speak(text, language, voice):
        made.append(("speak", text))
        return wav(0.1, rate=22050)

    for name, fake in [("chat", chat), ("transcribe", transcribe), ("read_image", read_image), ("speak", speak)]:
        monkeypatch.setattr(sarvam, name, fake)
    monkeypatch.setattr(limits, "counter", limits.Counter())
    monkeypatch.setattr(speech, "CACHE", tmp_path)
    return made


def page() -> TestClient:
    return TestClient(main.app, headers={"origin": "http://testserver"})


def wav(seconds: float, rate: int = 16000, channels: int = 1) -> bytes:
    out = io.BytesIO()
    with wave.open(out, "wb") as clip:
        clip.setnchannels(channels)
        clip.setsampwidth(2)
        clip.setframerate(rate)
        clip.writeframes(bytes(int(seconds * rate) * 2 * channels))
    return out.getvalue()


def png(width: int = 100, height: int = 100) -> bytes:
    return b"\x89PNG\r\n\x1a\n" + struct.pack(">I", 13) + b"IHDR" + struct.pack(">II", width, height) + bytes(20)


def jpeg(width: int, height: int) -> bytes:
    app0 = b"\xff\xe0" + struct.pack(">H", 16) + bytes(14)
    return b"\xff\xd8" + app0 + b"\xff\xc0" + struct.pack(">HBHH", 17, 8, height, width) + bytes(20)


# Limits


def use_until_stopped(counter, kind, visitor) -> tuple[int, limits.LimitReached]:
    for used in range(10_000):
        try:
            counter.use(kind, visitor)
        except limits.LimitReached as stop:
            return used, stop
    raise AssertionError("never stopped")


def test_one_visitor_is_stopped_each_minute_and_each_day():
    now = [0.0]
    counter = limits.Counter(lambda: now[0])
    limit = limits.LIMITS["image"]
    used, stop = use_until_stopped(counter, "image", "a")
    assert (used, stop.scope) == (limit.visitor_minute, "visitor")
    assert 0 < stop.retry_after <= 61
    counter.use("image", "b")  # someone else is not affected
    counter.use("voice", "a")  # nor is another kind of use
    total = used
    for _ in range(100):
        now[0] += 61
        more, stop = use_until_stopped(counter, "image", "a")
        total += more
    assert total == limit.visitor_day
    now[0] += limits.DAY
    counter.use("image", "a")


def test_everyone_together_is_stopped():
    now = [0.0]
    counter = limits.Counter(lambda: now[0])
    limit = limits.LIMITS["check"]
    for i in range(limit.everyone_minute):
        counter.use("check", f"visitor {i}")
    with pytest.raises(limits.LimitReached) as stop:
        counter.use("check", "one more")
    assert stop.value.scope == "everyone"
    now[0] += 61
    for i in range(limit.everyone_day - limit.everyone_minute):
        now[0] += 3
        counter.use("check", f"later visitor {i}")
    now[0] += 61
    with pytest.raises(limits.LimitReached):
        counter.use("check", "too many today")


def test_checks_stay_inside_the_sarvam_chat_limit():
    assert limits.LIMITS["check"].everyone_minute * 2 <= 60


def test_old_visitors_are_forgotten():
    now = [0.0]
    counter = limits.Counter(lambda: now[0])
    counter.use("check", "a")
    now[0] += 2 * limits.DAY
    counter.use("check", "b")
    assert not any(who == "a" for _, who, _ in counter._uses)


def test_the_cloudflare_address_is_believed_only_from_this_computer():
    header = {"cf-connecting-ip": "203.0.113.9"}
    assert limits.visitor_id("127.0.0.1", header) == "203.0.113.9"
    assert limits.visitor_id("198.51.100.1", header) == "198.51.100.1"
    assert limits.visitor_id("127.0.0.1", {"cf-connecting-ip": "junk"}) == "unknown"
    same_home = [limits.visitor_id(f"2001:db8:1:2::{i}", {}) for i in (1, 2)]
    assert same_home[0] == same_home[1]


def test_on_render_visitors_are_told_apart_by_the_cloudflare_address(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    assert limits.visitor_id("10.0.0.5", {"cf-connecting-ip": "203.0.113.9"}) == "203.0.113.9"
    # Anyone can send this one, so it must not give a visitor a fresh count.
    assert limits.visitor_id("10.0.0.5", {"x-forwarded-for": "203.0.113.9"}) == "unknown"


def test_a_visitor_over_the_limit_never_reaches_sarvam(calls):
    most = limits.LIMITS["check"].visitor_minute
    replies = [page().post("/api/check", json={"text": "hello"}) for _ in range(most + 1)]
    assert [r.status_code for r in replies] == [200] * most + [429]
    assert replies[-1].json() == {"detail": "visitor_limit"} and "retry-after" in replies[-1].headers
    assert len(calls) == most * 2


# Sizes and file types: refused before Sarvam is called


@pytest.mark.parametrize(
    ("path", "body", "status", "code"),
    [
        ("/api/check", json.dumps({"text": "a" * 4001}).encode(), 422, "text_too_long"),
        ("/api/check", b" " * (limits.MAX_JSON_BYTES + 1), 413, "too_big"),
        ("/api/check", json.dumps({"text": "  "}).encode(), 422, "empty"),
        ("/api/voice", bytes(limits.MAX_AUDIO_BYTES + 1), 413, "too_big"),
        ("/api/voice", wav(30), 422, "too_long"),
        ("/api/voice", wav(0.2), 422, "no_speech"),
        ("/api/voice", wav(5, rate=44100), 422, "bad_file"),
        ("/api/voice", wav(5, channels=2), 422, "bad_file"),
        ("/api/voice", b"RIFF not really", 422, "bad_file"),
        ("/api/image", bytes(limits.MAX_IMAGE_BYTES + 1), 413, "too_big"),
        ("/api/image", png(9000, 10), 422, "too_big"),
        ("/api/image", jpeg(9000, 10), 422, "too_big"),
        ("/api/image", b"GIF89a" + bytes(50), 422, "bad_file"),
        ("/api/image", b"<svg onload=alert(1)>", 422, "bad_file"),
        ("/api/image", b"\xff\xd8\xff", 422, "bad_file"),
        ("/api/image", b"", 422, "bad_file"),
    ],
)
def test_wrong_input_is_refused_before_sarvam(calls, path, body, status, code):
    reply = page().post(path, content=body, headers={"content-type": "application/json"})
    assert (reply.status_code, reply.json()) == (status, {"detail": code})
    assert calls == []


def test_a_false_length_does_not_get_past_the_size_limit(calls):
    def pieces():
        for _ in range(60):
            yield bytes(100_000)

    assert page().post("/api/image", content=pieces()).status_code == 413
    assert calls == []


def test_a_false_length_inside_the_audio_is_refused():
    clip = bytearray(wav(29.5))
    clip[40:44] = struct.pack("<I", 32000)  # says one second
    with pytest.raises(media.BadFile):
        media.check_audio(bytes(clip))


def test_good_files_are_read(calls):
    assert page().post("/api/voice", content=wav(29)).status_code == 200
    assert page().post("/api/image", content=png()).json() == {"text": "Pay now"}
    assert page().post("/api/image", content=jpeg(720, 1280)).status_code == 200
    assert [c[1] for c in calls if c[0] == "image"] == ["png", "jpeg"]


# Secrets


@pytest.mark.parametrize(
    "text",
    [
        "My OTP is 482910",
        "482910 is your OTP for login",
        "otp: 48-29-10",
        "UPI PIN 4821 daal diya",
        "cvv 123",
        "मेरा OTP ४८२९१० है",
        "ओटीपी 4 8 2 9 1 0 बताया",
        "મારો પિન 4821 છે",
        "password is hunter22",
        "card 4111 1111 1111 1111 diya",
    ],
)
def test_secrets_are_hidden(text):
    hidden = hide_secrets(text)
    assert HIDDEN in hidden
    assert not any(c.isdecimal() for c in hidden)


@pytest.mark.parametrize(
    "text",
    [
        "Tell me the OTP and send Rs 5000",
        "OTP बताओ और 5000 रुपये भेजो",
        "₹18000 bhejo aur PIN daalo",
        "OTP ke liye 1234567890 par call karo",
        "UTR 412345678901, amount 18,000",
        "Never share your password or OTP.",
        "रुको, यह कॉपीराइट है",
    ],
)
def test_other_numbers_and_words_are_kept(text):
    assert hide_secrets(text) == text


def test_sarvam_chat_and_the_reply_never_get_the_secret(calls):
    heard = page().post("/api/voice", content=wav(2)).json()["text"]
    assert "482910" not in heard
    page().post("/api/check", json={"text": "I told him my OTP is 482910"})
    assert all("482910" not in str(call) for call in calls)


# Spoken answers


def test_speech_says_only_our_sentences_and_buys_each_once(calls):
    ask = {"verdict": "scam", "signs": ["asks_secret"], "scam": "fake_kyc", "language": "hi"}
    first, second = (page().post("/api/speak", json=ask) for _ in range(2))
    assert first.headers["content-type"] == "audio/wav" and first.content == second.content
    assert len(calls) == 4  # title, reason, advice, what to do about this scam
    with wave.open(io.BytesIO(first.content)) as clip:
        assert clip.getnframes() / clip.getframerate() == pytest.approx(4 * 0.1 + 3 * 0.35, abs=0.01)


@pytest.mark.parametrize("change", [{"verdict": "safe"}, {"signs": ["say anything"]}, {"scam": "../../etc"}])
def test_speech_refuses_anything_else(calls, change):
    ask = {"verdict": "scam", "signs": [], "scam": None, "language": "en"} | change
    assert page().post("/api/speak", json=ask).status_code == 422
    assert calls == []


# The page


def test_only_our_own_page_may_call_the_api(calls):
    for headers in ({}, {"origin": "https://evil.example"}, {"origin": "null"}):
        assert TestClient(main.app).post("/api/check", json={"text": "x"}, headers=headers).status_code == 403
    assert calls == []


def test_security_headers_and_no_api_pages(calls):
    for reply in (page().get("/api/health"), page().post("/api/voice", content=b"x"), TestClient(main.app).post("/api/check")):
        assert "frame-ancestors 'none'" in reply.headers["content-security-policy"]
        assert reply.headers["referrer-policy"] == "no-referrer"
        assert reply.headers["permissions-policy"].startswith("microphone=(self)")
        assert reply.headers["cache-control"] == "no-store"
    assert main.app.openapi_url is None and main.app.docs_url is None and main.app.redoc_url is None


@pytest.mark.parametrize(("busy", "code"), [(True, "busy"), (False, "failed")])
def test_a_sarvam_failure_is_a_clear_error(calls, monkeypatch, busy, code):
    async def broken(*_, **__):
        raise sarvam.SarvamError("chat: HTTP 429", busy=busy)

    monkeypatch.setattr(sarvam, "chat", broken)
    reply = page().post("/api/check", json={"text": "hello"})
    assert (reply.status_code, reply.json()) == (503, {"detail": code})
