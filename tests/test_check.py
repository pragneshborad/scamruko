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


def test_every_rule_has_an_official_source():
    official = ("https://www.rbi.org.in/", "https://www.pib.gov.in/", "https://www.sebi.gov.in/", "https://cybercrime.gov.in/")
    for rule in signs.scam_rules().values():
        assert rule["source"]["url"].startswith(official) and rule["source"]["name"] and rule["source"]["says"]


def test_a_scam_name_is_never_taken_as_a_sign(monkeypatch):
    reply = '{"signs": [{"id": "fake_kyc", "quote": "hello"}], "scam": "KNOWN_SCAM_fake_kyc", "needs_detail": false}'
    result = run_check(monkeypatch, reply, "hello")
    assert (result.verdict, result.signs, result.scam_id) == (Verdict.UNSURE, [], "fake_kyc")


@pytest.mark.parametrize(
    ("text", "counts"),
    [
        ("KYC expired, send ₹18,000 now", False),
        ("I was shopping, send money", False),
        ("Tell me the O.T.P. now", True),
        ("कार्ड के सोलह अंक बताइए", True),
        ("તમારો UPI PIN મોકલો", True),
    ],
)
def test_asking_for_a_secret_needs_a_secret_in_the_text(text, counts):
    assert bool(keep_quoted([FoundSign("asks_secret", text)], text)) is counts


def test_a_dropped_sign_never_becomes_a_clean_result(monkeypatch):
    reply = '{"signs": [{"id": "asks_secret", "quote": "send money"}], "scam": null, "needs_detail": false}'
    assert run_check(monkeypatch, reply, "send money").verdict is Verdict.UNSURE


def test_the_model_may_only_answer_with_our_names_and_a_quote():
    shape = signs._reply_schema()["properties"]
    sign = shape["signs"]["items"]
    assert sign["properties"]["id"]["enum"] == list(SIGNS) and sign["required"] == ["id", "quote"]
    assert {s.removeprefix(signs.SCAM) for s in shape["scam"]["anyOf"][0]["enum"]} == set(signs.scam_rules())


def test_every_sign_and_rule_speaks_all_languages():
    for lang in ("hi", "gu", "en"):
        assert all(texts.REASON[s][lang] for s in SIGNS)
        assert all(texts.TITLE[v][lang] and texts.ADVICE[v][lang] for v in Verdict)
        assert all(rule["advice"][lang] for rule in signs.scam_rules().values())
