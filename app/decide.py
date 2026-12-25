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
        "Someone asks the person to tell, send or type an OTP, PIN, CVV (the digits on the back of a card), full card "
        "number or password for them, on a call, in a message or on a link they sent.",
    ),
    "pay_to_receive": Sign(
        Strength.VERY_STRONG,
        "The person is told to scan a QR code, approve a request or enter a PIN in order to RECEIVE money. Paying a tax "
        "or fee to get money is advance_fee, not this.",
    ),
    "fake_authority_payment": Sign(
        Strength.VERY_STRONG,
        "Someone claiming to be police, CBI, customs, a tax office or a court demands money, or keeps the person on "
        "a call under 'digital arrest'. Banks, companies and electricity offices do not count here.",
    ),
    "screen_share": Sign(
        Strength.VERY_STRONG,
        "The person is asked to install a screen-sharing or remote-control app, or to open or install an app file (APK) "
        "sent in a message.",
    ),
    "advance_fee": Sign(
        Strength.VERY_STRONG,
        "The person must first pay a fee, tax, charge or deposit to get a job, loan, prize or refund. An ordinary "
        "school, course, shop or service payment does not count.",
    ),
    "pay_to_keep": Sign(
        Strength.STRONG,
        "A caller or message demands a payment of any size to update KYC, or to stop an account, SIM, card, "
        "electricity or other service from being cut or closed. An ordinary bill reminder that points to the "
        "official app, website or counter does not count.",
    ),
    "sure_profit": Sign(
        Strength.VERY_STRONG,
        "Someone promises certain, guaranteed or doubled profit from shares, crypto, trading or another investment.",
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
    """Compare words only: ignore case, spacing, punctuation and invisible joiners, keep Indic vowel signs."""
    text = unicodedata.normalize("NFKC", text).casefold()
    seen = (c for c in text if unicodedata.category(c) != "Cf")
    kept = "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in seen)
    return re.sub(r"\s+", " ", kept).strip()


# "They want your OTP" is only believable if the text names something secret. Matched at the start of a word.
SECRET_WORDS = (
    *("otp", "o t p", "pin", "upin", "mpin", "cvv", "password", "passcode", "code", "card", "digit", "number", "login"),
    *("aadhaar", "aadhar", "credential", "net banking", "netbanking"),
    *("ओटीपी", "ओ टी पी", "पिन", "सीवीवी", "पासवर्ड", "कोड", "कार्ड", "अंक", "नंबर", "नम्बर", "आधार", "लॉगिन"),
    *("ઓટીપી", "ઓ ટી પી", "પિન", "સીવીવી", "પાસવર્ડ", "કોડ", "કાર્ડ", "અંક", "આંકડા", "નંબર", "આધાર", "લોગિન", "લૉગિન"),
    *("ओटिपी", "क्रमांक", "आकडे"),
    *("ওটিপি", "ও টি পি", "পিন", "সিভিভি", "পাসওয়ার্ড", "কোড", "কার্ড", "সংখ্যা", "নম্বর", "আধার", "লগইন"),
    *("ஓடிபி", "ஓ டி பி", "பின் நம்பர்", "பின் எண்", "சிவிவி", "பாஸ்வேர்ட", "கடவுச்சொல்", "கோடு", "கார்ட", "இலக்க", "நம்பர்", "ஆதார்"),
    *("ఓటీపీ", "ఓటిపి", "ఓ టీ పీ", "పిన్", "సీవీవీ", "పాస్‌వర్డ్", "కోడ్", "కార్డ్", "కార్డు", "అంకె", "నంబర్", "నెంబర్", "ఆధార్", "లాగిన్"),
    *("ಓಟಿಪಿ", "ಒಟಿಪಿ", "ಓ ಟಿ ಪಿ", "ಪಿನ್", "ಸಿವಿವಿ", "ಪಾಸ್‌ವರ್ಡ್", "ಕೋಡ್", "ಕಾರ್ಡ್", "ಅಂಕಿ", "ನಂಬರ್", "ಸಂಖ್ಯೆ", "ಆಧಾರ್", "ಲಾಗಿನ್"),
    *("ഒടിപി", "ഒ ടി പി", "പിൻ", "സിവിവി", "പാസ്‌വേഡ്", "പാസ്‌വേർഡ്", "കോഡ്", "കാർഡ്", "അക്ക", "നമ്പർ", "ആധാർ", "ലോഗിൻ"),
    *("ਓਟੀਪੀ", "ਓ ਟੀ ਪੀ", "ਪਿੰਨ", "ਪਿਨ", "ਸੀਵੀਵੀ", "ਪਾਸਵਰਡ", "ਕੋਡ", "ਕਾਰਡ", "ਅੰਕ", "ਨੰਬਰ", "ਆਧਾਰ", "ਲੌਗਇਨ"),
    *("ଓଟିପି", "ଓ ଟି ପି", "ପିନ", "ସିଭିଭି", "ପାସୱାର୍ଡ", "ପାସ୍ୱାର୍ଡ", "କୋଡ", "କାର୍ଡ", "ଅଙ୍କ", "ନମ୍ବର", "ଆଧାର", "ଲଗଇନ"),
)


def keep_quoted(found: Iterable[FoundSign], text: str) -> list[FoundSign]:
    """Drop unknown signs, repeats, and any sign whose quote is not really in the text."""
    source = f" {_plain(text)} "
    names_secret = any(f" {_plain(word)}" in source for word in SECRET_WORDS)
    kept: dict[str, FoundSign] = {}
    for sign in found:
        if sign.id == "asks_secret" and not names_secret:
            continue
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
