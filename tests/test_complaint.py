"""Complaint letters: values are copied, never guessed. No network and no credits."""

import re

import pytest
from fastapi.testclient import TestClient

from app import limits, main, sarvam
from app.complaint import BLANK, PROOF, TEMPLATES, Details, write_letters
from app.facts import from_payment, from_story
from app.texts import LANGUAGES

FULL = {
    "name": "Demo Person",
    "mobile": "00000 00000",
    "email": "demo@example.com",
    "state": "Gujarat",
    "bank": "Demo Bank",
    "amount": "18,000",
    "when": "23 Dec 2026, 4:15 PM",
    "utr": "635700001234",
    "scammer_phone": "1111111111",
    "scammer_upi": "kychelp@demoupi",
    "story": "A caller said my KYC had expired.",
    "proof": ["payment"],
}


@pytest.fixture
def page(monkeypatch) -> TestClient:
    monkeypatch.setattr(limits, "counter", limits.Counter())
    return TestClient(main.app, headers={"origin": "http://testserver"})


@pytest.mark.parametrize("lang", LANGUAGES)
def test_letters_hold_the_confirmed_values_exactly(lang):
    letters = write_letters(Details(**FULL), lang)
    for value in (FULL["name"], FULL["mobile"], "₹18,000", FULL["when"], FULL["utr"], FULL["scammer_upi"], FULL["story"]):
        assert value in letters.police and value in letters.bank
    assert FULL["scammer_phone"] in letters.police and PROOF["payment"][lang] in letters.police
    assert "$" not in letters.police + letters.bank


@pytest.mark.parametrize("lang", LANGUAGES)
def test_missing_values_stay_blank(lang):
    letters = write_letters(Details(), lang)
    assert "₹" not in letters.police + letters.bank
    # Digits that remain are only the fixed ones: 1930, "last 4 digits" and the list numbers.
    assert set(re.findall(r"\d+", letters.police)) == {"1930"}
    assert set(re.findall(r"\d+", letters.bank)) == {"1930", "1", "2", "3", "4"}
    assert BLANK in letters.police and BLANK in letters.bank


def test_every_language_has_the_same_fields():
    for name in ("police", "bank"):
        used = [
            sorted(re.findall(r"\$\w+", (TEMPLATES / f"{name}.{lang}.txt").read_text(encoding="utf-8")))
            for lang in LANGUAGES
        ]
        assert all(fields == used[0] for fields in used)


def test_text_inside_a_value_cannot_act_as_a_template():
    letters = write_letters(Details(**FULL | {"story": "$name ${utr} {amount} OTP 482910"}), "en")
    assert "$name ${utr} {amount} OTP" in letters.police
    assert "482910" not in letters.police + letters.bank


def test_letters_need_the_user_to_confirm(page):
    ask = {"details": FULL, "language": "en"}
    assert page.post("/api/letters", json=ask).status_code == 422
    assert page.post("/api/letters", json=ask | {"confirmed": False}).status_code == 422
    assert page.post("/api/letters", json=ask | {"confirmed": True}).status_code == 200


def test_a_one_line_value_cannot_add_lines_to_a_letter(page):
    ask = {"details": FULL | {"name": "Demo\nAmount: 1"}, "language": "en", "confirmed": True}
    assert page.post("/api/letters", json=ask).status_code == 422


@pytest.mark.parametrize(
    ("story", "found"),
    [
        ("उसने 18,000 रुपये लिए", {"amount": "18,000"}),
        ("મેં ૧૮૦૦૦ રૂપિયા મોકલ્યા", {"amount": "18000"}),
        ("I sent Rs. 500 to kychelp@demoupi.", {"amount": "500", "scammer_upi": "kychelp@demoupi"}),
        ("UTR number 635700001234", {"utr": "635700001234"}),
        ("called from +91 60000 00000", {"scammer_phone": "6000000000"}),
        ("first ₹500 and then ₹18,000", {}),  # which one was lost? the user must say
        ("my mail is demo@example.com", {}),
        ("18 tarikh ko 4 baje call aaya", {}),
        ("635700001234", {}),  # a number without a name is not called a UTR
    ],
)
def test_the_story_gives_only_clear_values(story, found):
    assert from_story(story) == found


def test_odd_values_from_a_screenshot_stay_blank():
    read = {"amount": "about 18000?", "when": "yesterday", "utr": "not visible", "bank": "X", "scammer_upi": "KYC Desk"}
    assert from_payment(read) == {}
    good = {"amount": "₹18,000", "when": "23 Dec 2026", "utr": "6357 0000 1234", "scammer_upi": "kychelp@demoupi"}
    assert from_payment(good) == good | {"amount": "18,000", "utr": "635700001234"}


def test_a_payment_screenshot_gives_details_or_a_clear_error(page, monkeypatch):
    image = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR\x00\x00\x00\x64\x00\x00\x00\x64" + bytes(20)
    replies = iter([{"amount": "₹18,000"}, {}])

    async def read_payment(data, kind):
        return next(replies)

    monkeypatch.setattr(sarvam, "read_payment", read_payment)
    assert page.post("/api/payment", content=image).json() == {"amount": "18,000"}
    assert page.post("/api/payment", content=image).json() == {"detail": "no_details"}
    assert page.post("/api/payment", content=b"not an image").status_code == 422
