"""Filling the complaint form by voice. Only what was really said may go into a box."""

import asyncio
import json

import pytest
from fastapi.testclient import TestClient

from app import limits, sarvam, spoken
from app.main import app

SAID = (
    "मेरा नाम आशा डेमो है। मेरा मोबाइल नंबर 98765 43210 है। ठग का नंबर 9123456789 था। मेरा ईमेल asha.demo@example.com है। "
    "मैंने डेमो बैंक से 18,000 रुपये भेजे।"
)
FOUND = {
    "name": "आशा डेमो",
    "mobile": "98765 43210",
    "scammer_phone": "9123456789",
    "email": "asha.demo@example.com",
    "bank": "डेमो बैंक",
    "amount": "18,000",
}


def answer(monkeypatch, reply):
    async def chat(*_, **__):
        if isinstance(reply, Exception):
            raise reply
        return reply if isinstance(reply, str) else json.dumps(reply)

    monkeypatch.setattr(sarvam, "chat", chat)


def fill(text):
    return asyncio.run(spoken.from_speech(text))


def test_everything_that_was_said_is_filled(monkeypatch):
    answer(monkeypatch, FOUND)
    assert fill(SAID) == FOUND | {"mobile": "9876543210"}


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("name", "आशा शर्मा"),  # never said
        ("mobile", "9876543211"),  # one digit off
        ("mobile", "43210"),  # half a number
        ("amount", "8,000"),  # a part of 18,000
        ("email", "demo@example"),  # not an address
        ("utr", "9123456789"),  # not 12 digits
        ("when", "रुपये भेजे"),  # no date
        ("name", ["आशा डेमो"]),
    ],
)
def test_what_was_not_said_or_does_not_fit_stays_blank(field, value):
    assert spoken.keep_said({field: value}, SAID) == {}


@pytest.mark.parametrize("email", ["123@gmail.com", "रमेश.डेमो@gmail.com"])
def test_half_an_email_stays_blank(email):
    assert spoken.keep_said({"email": email}, f"मेरा ईमेल रमेश {email} है") == {}


def test_an_email_said_in_words():
    text = "my email is ravi dot demo at example dot com"
    assert spoken.keep_said({"email": "ravi dot demo at example dot com"}, text) == {"email": "ravi.demo@example.com"}


def test_one_number_for_two_people_stays_blank():
    assert spoken.keep_said({"mobile": "9123456789", "scammer_phone": "9123456789"}, SAID) == {}


def test_two_amounts_stay_blank(monkeypatch):
    answer(monkeypatch, {"amount": "10,000"})
    assert fill("They asked for ₹5,000, then I sent ₹10,000.") == {}


@pytest.mark.parametrize("reply", [sarvam.SarvamError("chat: down"), "not json", "[]"])
def test_without_the_model_a_phone_number_is_not_called_the_scammers(monkeypatch, reply):
    answer(monkeypatch, reply)
    assert fill("My number is 9876543210. I sent ₹18,000.") == {"amount": "18,000"}


def test_the_page_gets_the_details_and_secrets_never_reach_the_model(monkeypatch):
    seen = []

    async def chat(_, user, **__):
        seen.append(user)
        return json.dumps({"name": "Asha Demo"})

    monkeypatch.setattr(sarvam, "chat", chat)
    monkeypatch.setattr(limits, "counter", limits.Counter())
    page = TestClient(app, headers={"origin": "http://testserver"})
    text = "My name is Asha Demo and I told them the OTP 482910."
    assert page.post("/api/details", json={"text": text}).json() == {"name": "Asha Demo"}
    assert "482910" not in seen[0]
    for _ in range(limits.LIMITS["details"].visitor_minute + 1):
        reply = page.post("/api/details", json={"text": text})
    assert (reply.status_code, reply.json()) == (200, {})  # over the limit: the user fills the boxes by hand


def test_a_bare_answer_goes_into_the_box_we_asked_about(monkeypatch):
    answer(monkeypatch, sarvam.SarvamError("not needed"))
    assert asyncio.run(spoken.from_speech("98765 43210", "scammer_phone")) == {"scammer_phone": "9876543210"}


def test_i_do_not_know_skips_the_question(monkeypatch):
    answer(monkeypatch, {"skip": True})
    assert asyncio.run(spoken.from_speech("मुझे नहीं पता", "utr")) == {"skip": "yes"}


def test_skip_does_not_throw_away_an_answer(monkeypatch):
    answer(monkeypatch, {"skip": True, "name": "आशा डेमो"})
    assert asyncio.run(spoken.from_speech(SAID, "name"))["name"] == "आशा डेमो"


@pytest.mark.parametrize(
    ("field", "value", "said"),
    [
        ("mobile", "9876543210", "9 8 7 6 5, 4 3 2 1 0"),
        ("email", "asha.demo@example.com", "a s h a dot d e m o at example dot com"),
        ("amount", "18,000", "₹18,000"),
        ("name", "आशा डेमो", "आशा डेमो"),
        ("mobile", "please read this text", None),
        ("name", "x" * 81, None),
        ("story", "anything", None),
    ],
)
def test_an_answer_is_read_back_only_if_it_fits_its_box(field, value, said):
    assert spoken.read_back(field, value) == said


def test_every_language_has_every_question():
    asked = {"story", *spoken.FIELDS}
    assert len(spoken.questions()) == 11
    assert all(set(q) == asked and all(q.values()) for q in spoken.questions().values())


def test_an_answer_that_is_read_back_is_not_kept(monkeypatch, tmp_path):
    from app import speech

    async def speak(*_):
        return b"sound"

    monkeypatch.setattr(sarvam, "speak", speak)
    monkeypatch.setattr(speech, "CACHE", tmp_path)
    monkeypatch.setattr(limits, "counter", limits.Counter())
    page = TestClient(app, headers={"origin": "http://testserver"})
    reply = page.post("/api/ask", json={"field": "mobile", "value": "9876543210", "language": "en"})
    assert (reply.status_code, reply.content, list(tmp_path.iterdir())) == (200, b"sound", [])
