"""The safety rules of the scam check. No network and no credits."""

import asyncio

import pytest
from fastapi.testclient import TestClient

from app import main, sarvam, signs, texts
from app.decide import SIGNS, FoundSign, Verdict, decide, keep_quoted


def found(*ids: str) -> list[FoundSign]:
    return [FoundSign(i, "x") for i in ids]


@pytest.mark.parametrize(
    ("ids", "expected"),
    [
        ([], Verdict.NO_SIGNS),
        (["asks_secret"], Verdict.SCAM),
        (["pay_to_keep"], Verdict.UNSURE),
        (["pay_to_keep", "fear_or_hurry"], Verdict.SCAM),
        (["pay_to_keep", "advance_fee"], Verdict.SCAM),
        (["fear_or_hurry", "unknown_contact"], Verdict.UNSURE),
    ],
)
def test_decision_table(ids, expected):
    assert decide(found(*ids)) is expected


def test_only_signs_with_a_real_quote_count():
    text = "बोला, OTP बताओ! अभी."
    kept = keep_quoted(
        [
            FoundSign("asks_secret", "otp बताओ"),
            FoundSign("asks_secret", "अभी"),
            FoundSign("fear_or_hurry", "account बंद"),
            FoundSign("made_up", "अभी"),
            FoundSign("unknown_contact", " "),
        ],
        text,
    )
    assert kept == [FoundSign("asks_secret", "otp बताओ")]


def run_check(monkeypatch, reply: str, text: str) -> signs.Check:
    async def fake_chat(system, user, **_):
        return reply

    monkeypatch.setattr(sarvam, "chat", fake_chat)
    return asyncio.run(signs.check_text(text))


def test_an_unmatched_quote_is_never_a_clean_result(monkeypatch):
    reply = '{"signs": [{"id": "asks_secret", "quote": "not there"}], "scam": null, "needs_detail": false}'
    assert run_check(monkeypatch, reply, "hello").verdict is Verdict.UNSURE


def test_a_sign_seen_by_only_one_reading_still_counts(monkeypatch):
    replies = iter(
        [
            '{"signs": [], "scam": null, "needs_detail": false}',
            '{"signs": [{"id": "asks_secret", "quote": "tell me the OTP"}], "scam": null, "needs_detail": false}',
        ]
    )

    async def fake_chat(system, user, **_):
        return next(replies)

    monkeypatch.setattr(sarvam, "chat", fake_chat)
    assert asyncio.run(signs.check_text("Tell me the OTP now")).verdict is Verdict.SCAM


@pytest.mark.parametrize("reply", ["no idea", "{}", '{"signs": "none", "scam": null, "needs_detail": false}'])
def test_a_bad_reply_is_an_error_not_a_clean_result(monkeypatch, reply):
    async def fake_chat(system, user, **_):
        return reply

    monkeypatch.setattr(sarvam, "chat", fake_chat)
    page = TestClient(main.app, headers={"origin": "http://testserver"})
    response = page.post("/api/check", json={"text": "hello", "language": "en"})
    assert response.status_code == 503


def test_every_sign_and_rule_speaks_all_languages():
    for lang in ("hi", "gu", "en"):
        assert all(texts.REASON[s][lang] for s in SIGNS)
        assert all(texts.TITLE[v][lang] and texts.ADVICE[v][lang] for v in Verdict)
        assert all(rule["advice"][lang] for rule in signs.scam_rules().values())
