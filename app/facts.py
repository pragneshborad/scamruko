"""Finds payment details in a story or in Sarvam's reading of a screenshot. Plain code: it copies, it never guesses.

Everything found here is only a suggestion. The user checks each value before it goes into a letter.
"""

from __future__ import annotations

import re
import unicodedata

_NUMBER = r"\d[\d,]*(?:\.\d{1,2})?"
_RUPEES_BEFORE = re.compile(rf"(?:₹|\b(?:rs|रु|રૂ|ரூ|రూ|ರೂ|രൂ|ਰੁ)\.?|\binr)\s*({_NUMBER})", re.IGNORECASE)
_RUPEES_AFTER = re.compile(
    rf"(?<![\d,.])({_NUMBER})\s*(?:/-|rupee|रुप|रूप|રૂપ|રુપ|টাকা|রুপি|ரூ|రూ|ರೂ|രൂ|ਰੁਪ|ଟଙ୍କା)", re.IGNORECASE
)
_PHONE = re.compile(r"(?<!\d)(?:\+?91[ -]?|0)?([6-9]\d{4})[ -]?(\d{5})(?!\d)")
_UPI = re.compile(r"(?<![\w.-])[\w.-]{2,}@[a-z]{2,}(?![a-z0-9]|\.[a-z])", re.IGNORECASE)
_UTR = re.compile(
    r"(?:utr|rrn|transaction|यूटीआर|યુટીઆર|ইউটিআর|யு?ூ?டிஆர்|యూటీఆర్|ಯುಟಿಆರ್|യുടിആർ|ਯੂਟੀਆਰ|ୟୁଟିଆର)[^\d\n]{0,25}(\d{12})(?!\d)",
    re.IGNORECASE,
)


def plain_digits(text: str) -> str:
    """१८ and ૧૮ become 18."""
    return "".join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in text)


def _only(found: list[str]) -> str | None:
    """One clear answer, or nothing. Two different amounts in a story mean we do not know which one was lost."""
    return found[0] if len(set(found)) == 1 else None


def _amounts(text: str) -> list[str]:
    return [m.rstrip(",") for m in _RUPEES_BEFORE.findall(text) + _RUPEES_AFTER.findall(text)]


def has_two_amounts(text: str) -> bool:
    return len(set(_amounts(plain_digits(text)))) > 1


def phone(value: str) -> str | None:
    """An Indian mobile number, also when it was said in groups such as 98 765 43210."""
    match = _PHONE.fullmatch(re.sub(r"[ ,.-]", "", value))
    return match[1] + match[2] if match else None


def amount(value: str) -> str | None:
    match = re.fullmatch(rf"(?:₹|rs\.?|inr)?\s*({_NUMBER})\s*(?:/-)?", value, re.IGNORECASE)
    return match[1].rstrip(",") if match else None


def from_story(text: str) -> dict[str, str]:
    text = plain_digits(text)
    found = {
        "amount": _only(_amounts(text)),
        "scammer_phone": _only([a + b for a, b in _PHONE.findall(text)]),
        "scammer_upi": _only(_UPI.findall(text)),
        "utr": _only(_UTR.findall(text)),
    }
    return {name: value for name, value in found.items() if value}


def from_payment(read: dict[str, str]) -> dict[str, str]:
    """Keep a value only if it looks like what it should be. Anything odd stays blank for the user to fill."""
    kept = {}
    if amount := re.fullmatch(rf"(?:₹|rs\.?|inr)?\s*({_NUMBER})\s*(?:/-)?", plain_digits(read.get("amount", "")), re.I):
        kept["amount"] = amount[1]
    if re.search(r"\d", when := read.get("when", "")) and len(when) <= 60:
        kept["when"] = when
    if re.fullmatch(r"(?=.*\d)[A-Za-z0-9]{8,35}", utr := read.get("utr", "").replace(" ", "")):
        kept["utr"] = utr
    if 2 <= len(bank := read.get("bank", "")) <= 80:
        kept["bank"] = bank
    if re.fullmatch(r"[\w.-]{2,}@[A-Za-z]{2,}|[Xx*\d ]{6,24}", receiver := read.get("scammer_upi", "")):
        kept["scammer_upi"] = receiver
    return kept
