"""Hides an OTP, PIN, CVV, password or card number that someone typed or said, before the text goes any further."""

from __future__ import annotations

import re

HIDDEN = "••••"

# Some keyboards put an invisible joiner (\u200c) inside "password".
_PASSWORDS = (
    r"(?:पासवर्ड|પાસવર્ડ|পাসও(?:\u09df|\u09af\u09bc)ার্ড|பாஸ்வேர்ட|கடவுச்சொல்|పాస్\u200c?వర్డ్|ಪಾಸ್\u200c?ವರ್ಡ್"
    r"|പാസ്\u200c?വേർ?ഡ്|ਪਾਸਵਰਡ|ପାସ୍?[ୱଵ]ାର୍ଡ)"
)
_SECRET = (
    r"(?:(?<![a-z])(?:o\.?t\.?p|[mt]?-?pin|cvv2?|cvc|pass ?code|password)(?![a-z])"
    rf"|{_PASSWORDS}"
    r"|ओ ?टी ?पी|ઓ ?ટી ?પી|ও[ .]?টি[ .]?পি|ஓ[ .]?டி[ .]?பி|ఓ[ .]?ట[ిీ][ .]?ప[ిీ]|[ಓಒ][ .]?ಟಿ[ .]?ಪಿ|[ഒഓ][ .]?ടി[ .]?പി"
    r"|ਓ[ .]?ਟੀ[ .]?ਪੀ|ଓ[ .]?ଟି[ .]?ପି"
    r"|सी ?वी ?वी|સી ?વી ?વી|সি ?ভি ?ভি|சி ?வி ?வி|సీ ?వీ ?వీ|ಸಿ ?ವಿ ?ವಿ|സി ?വി ?വി|ਸੀ ?ਵੀ ?ਵੀ|ସି ?ଭି ?ଭି"
    # In Telugu, Kannada, Malayalam and Odia longer words start like "pin". In Tamil "pin" alone means "then".
    r"|पिन|પિન|পিন|ਪਿੰ?ਨ|பின் ?(?:நம்பர்|எண்)|పిన్(?![\u0c00-\u0c7f])|ಪಿನ್(?![\u0c80-\u0cff])|പിൻ(?![\u0d00-\u0d7f])"
    r"|ପିନ୍?(?![\u0b00-\u0b7f]))"
)
_MONEY = (
    r"(?:₹|rs|inr|rupee|रु|રૂ|/-|টাকা|(?<![\u0b80-\u0bff])ரூ|(?<![\u0c00-\u0c7f])రూ|(?<![\u0c80-\u0cff])ರೂ|രൂപ|ਰੁਪ|ଟଙ୍କା)"
)
# A few words that are not digits, not money and not the end of a sentence.
_GAP = rf"(?:(?!{_MONEY})[^\d\n।]){{0,25}}?"
_CODE = rf"\d(?:[ -]?\d){{2,7}}(?![ -]?\d)(?!\s*{_MONEY})"

_AFTER = re.compile(rf"({_SECRET}{_GAP}){_CODE}", re.IGNORECASE)
_BEFORE = re.compile(rf"(?<!\d)(?<!\d[ -])(?<!₹)(?<!₹ )(?<!rs )(?<!rs\. ){_CODE}({_GAP}{_SECRET})", re.IGNORECASE)
_PASSWORD = re.compile(
    rf"((?:password|passcode|{_PASSWORDS})\w*\s*(?:is|hai|che|है|છે|आहे|হল|ਹੈ|ହେଉଛି|:|=|-)*\s*)(?!•)\S*\d\S*",
    re.IGNORECASE,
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
