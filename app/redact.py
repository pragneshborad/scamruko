"""Hides an OTP, PIN, CVV, password or card number that someone typed or said, before the text goes any further."""

from __future__ import annotations

import re

HIDDEN = "••••"

_SECRET = (
    r"(?:(?<![a-z])(?:o\.?t\.?p|[mt]?-?pin|cvv2?|cvc|pass ?code|password)(?![a-z])"
    r"|ओ ?टी ?पी|पिन|सी ?वी ?वी|पासवर्ड|ઓ ?ટી ?પી|પિન|સી ?વી ?વી|પાસવર્ડ)"
)
_MONEY = r"(?:₹|rs|inr|rupee|रु|રૂ|/-)"
# A few words that are not digits, not money and not the end of a sentence.
_GAP = rf"(?:(?!{_MONEY})[^\d\n।]){{0,25}}?"
_CODE = rf"\d(?:[ -]?\d){{2,7}}(?![ -]?\d)(?!\s*{_MONEY})"

_AFTER = re.compile(rf"({_SECRET}{_GAP}){_CODE}", re.IGNORECASE)
_BEFORE = re.compile(rf"(?<!\d)(?<!\d[ -])(?<!₹)(?<!₹ )(?<!rs )(?<!rs\. ){_CODE}({_GAP}{_SECRET})", re.IGNORECASE)
_PASSWORD = re.compile(
    r"((?:password|passcode|पासवर्ड|પાસવર્ડ)\s*(?:is|hai|che|है|છે|:|=|-)*\s*)(?!•)\S*\d\S*", re.IGNORECASE
)
_CARD = re.compile(r"(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)")


def _is_card(number: str) -> bool:
    """The checksum that every real card number passes."""
    digits = [int(c) for c in number if c.isdecimal()]
    doubled = [d if i % 2 == 0 else (d * 2 - 9 if d > 4 else d * 2) for i, d in enumerate(reversed(digits))]
    return sum(doubled) % 10 == 0


def hide_secrets(text: str) -> str:
    text = _CARD.sub(lambda m: HIDDEN if _is_card(m[0]) else m[0], text)
    text = _AFTER.sub(rf"\1{HIDDEN}", text)
    text = _BEFORE.sub(rf"{HIDDEN}\1", text)
    return _PASSWORD.sub(rf"\1{HIDDEN}", text)
