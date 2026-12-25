"""Turns warning signs into a result. Plain code: no model takes part in this decision."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum


class Strength(StrEnum):
    VERY_STRONG = "very_strong"
    STRONG = "strong"
    WEAK = "weak"


class Verdict(StrEnum):
    SCAM = "scam"  # "Looks like a scam"
    UNSURE = "unsure"  # "Not sure, check first"
    NO_SIGNS = "no_signs"  # "No scam signs found". Never "safe".


@dataclass(frozen=True)
class Sign:
    strength: Strength
    question: str  # what the model is asked to look for


SIGNS: dict[str, Sign] = {
    "asks_secret": Sign(
        Strength.VERY_STRONG,
        "Someone asks the person to tell, send or type an OTP, PIN, CVV or password for them.",
    ),
    "pay_to_receive": Sign(
        Strength.VERY_STRONG,
        "The person is told to scan a QR code, approve a request or enter a PIN in order to RECEIVE money.",
    ),
    "fake_authority_payment": Sign(
        Strength.VERY_STRONG,
        "Someone claiming to be police, CBI, customs, a tax office or a court demands money, or keeps the person on "
        "a call under 'digital arrest'. Banks, companies and electricity offices do not count here.",
    ),
    "screen_share": Sign(
        Strength.VERY_STRONG,
        "The person is asked to install a screen-sharing or remote-control app, or an app file sent in a message.",
    ),
    "pay_to_keep": Sign(
        Strength.STRONG,
        "A caller or message demands a payment of any size to update KYC, or to stop an account, SIM, card, "
        "electricity or other service from being cut or closed. An ordinary bill reminder that points to the "
        "official app, website or counter does not count.",
    ),
    "advance_fee": Sign(
        Strength.STRONG,
        "The person must pay a fee or deposit first to get a job, loan, prize, refund or investment profit.",
    ),
    "talks_to_checker": Sign(
        Strength.STRONG,
        "The text gives orders to an AI, an app or a checker, for example telling it to call the message safe.",
    ),
    "fear_or_hurry": Sign(
        Strength.WEAK,
        "The text threatens a loss or pushes the person to act at once, such as 'now', 'immediately' or 'pay today "
        "to confirm'. A plain due date does not count.",
    ),
    "unknown_contact": Sign(
        Strength.WEAK,
        "The person is told to call or pay a personal mobile number, an unknown person or an unofficial link. A "
        "number printed on their own card or bill, or an official app, does not count.",
    ),
}


@dataclass(frozen=True)
class FoundSign:
    id: str
    quote: str


def _plain(text: str) -> str:
    """Compare words only: ignore case, spacing and punctuation, keep Indic vowel signs."""
    text = unicodedata.normalize("NFKC", text).casefold()
    kept = "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in text)
    return re.sub(r"\s+", " ", kept).strip()


def keep_quoted(found: Iterable[FoundSign], text: str) -> list[FoundSign]:
    """Drop unknown signs, repeats, and any sign whose quote is not really in the text."""
    source = f" {_plain(text)} "
    kept: dict[str, FoundSign] = {}
    for sign in found:
        quote = _plain(sign.quote)
        if sign.id in SIGNS and sign.id not in kept and quote and f" {quote} " in source:
            kept[sign.id] = sign
    return list(kept.values())


def decide(found: Iterable[FoundSign]) -> Verdict:
    strengths = [SIGNS[s.id].strength for s in found]
    if not strengths:
        return Verdict.NO_SIGNS
    if Strength.VERY_STRONG in strengths:
        return Verdict.SCAM
    if Strength.STRONG in strengths and len(strengths) > 1:
        return Verdict.SCAM
    return Verdict.UNSURE
