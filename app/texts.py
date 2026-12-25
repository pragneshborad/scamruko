"""Every fixed sentence the user sees or hears, in all languages of the app.

Hindi, Gujarati and English are written here. Every other language is one file in data/languages/.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Literal, get_args

from app.decide import Verdict

Language = Literal["hi", "gu", "en", "mr", "bn", "ta", "te", "kn", "ml", "pa", "or"]
LANGUAGES: tuple[Language, ...] = get_args(Language)

TITLE: dict[Verdict, dict[Language, str]] = {
    Verdict.SCAM: {
        "en": "Ruko! This looks like a scam.",
        "hi": "रुको! यह ठगी लगती है।",
        "gu": "રોકાઈ જાઓ! આ છેતરપિંડી લાગે છે.",
    },
    Verdict.UNSURE: {
        "en": "Not sure. Check first.",
        "hi": "पक्का नहीं कह सकते। पहले जाँच कीजिए।",
        "gu": "પાકું ન કહી શકાય. પહેલાં તપાસ કરો.",
    },
    Verdict.NO_SIGNS: {
        "en": "No scam signs found.",
        "hi": "ठगी का कोई संकेत नहीं मिला।",
        "gu": "છેતરપિંડીની કોઈ નિશાની મળી નથી.",
    },
}

ADVICE: dict[Verdict, dict[Language, str]] = {
    Verdict.SCAM: {
        "en": "Do not send money. Do not share any OTP or PIN.",
        "hi": "पैसे मत भेजिए। कोई OTP या PIN मत बताइए।",
        "gu": "પૈસા ન મોકલો. કોઈ OTP કે PIN ન આપો.",
    },
    Verdict.UNSURE: {
        "en": "Do not pay yet. Call the company on a number you already trust.",
        "hi": "अभी पैसे मत दीजिए। जिस नंबर पर आपको भरोसा है, उसी पर कंपनी से पूछिए।",
        "gu": "હમણાં પૈસા ન આપો. તમને ભરોસો હોય એ જ નંબર પર કંપનીને પૂછો.",
    },
    Verdict.NO_SIGNS: {
        "en": "We can make mistakes. Never share an OTP or PIN with anyone.",
        "hi": "हमसे गलती हो सकती है। OTP या PIN कभी किसी को मत बताइए।",
        "gu": "અમારી ભૂલ થઈ શકે છે. OTP કે PIN ક્યારેય કોઈને ન આપો.",
    },
}

ASK_DETAIL: dict[Language, str] = {
    "en": "Did they ask for money, an OTP or a PIN?",
    "hi": "क्या उन्होंने पैसे, OTP या PIN माँगा?",
    "gu": "શું તેમણે પૈસા, OTP કે PIN માંગ્યો?",
}

REASON: dict[str, dict[Language, str]] = {
    "asks_secret": {
        "en": "They want your OTP, PIN, password or card number",
        "hi": "वे आपका OTP, PIN, पासवर्ड या कार्ड नंबर माँग रहे हैं",
        "gu": "તેઓ તમારો OTP, PIN, પાસવર્ડ કે કાર્ડ નંબર માંગે છે",
    },
    "pay_to_receive": {
        "en": "You never need a QR scan or PIN to receive money",
        "hi": "पैसे पाने के लिए QR स्कैन या PIN की ज़रूरत नहीं होती",
        "gu": "પૈસા મેળવવા માટે QR સ્કેન કે PIN ની જરૂર નથી હોતી",
    },
    "fake_authority_payment": {
        "en": "Real officers and banks do not demand money on a call",
        "hi": "असली अफ़सर और बैंक फ़ोन पर पैसे नहीं माँगते",
        "gu": "સાચા અધિકારીઓ અને બેંક ફોન પર પૈસા માંગતા નથી",
    },
    "screen_share": {
        "en": "They want you to install an app that can take control of your phone",
        "hi": "वे ऐसा ऐप डलवाना चाहते हैं जिससे आपका फ़ोन उनके हाथ में जा सकता है",
        "gu": "તેઓ એવી ઍપ નખાવવા માંગે છે જેનાથી તમારો ફોન તેમના હાથમાં જઈ શકે",
    },
    "pay_to_keep": {
        "en": "They demand money to keep an account or service running",
        "hi": "वे खाता या सेवा चालू रखने के लिए पैसे माँग रहे हैं",
        "gu": "તેઓ ખાતું કે સેવા ચાલુ રાખવા પૈસા માંગે છે",
    },
    "advance_fee": {
        "en": "They want a fee before giving you anything",
        "hi": "वे कुछ देने से पहले फ़ीस माँग रहे हैं",
        "gu": "તેઓ કંઈ આપતાં પહેલાં ફી માંગે છે",
    },
    "sure_profit": {
        "en": "They promise sure profit. No real investment can promise that",
        "hi": "वे पक्के मुनाफ़े का वादा कर रहे हैं। कोई असली निवेश ऐसा वादा नहीं कर सकता",
        "gu": "તેઓ પાકા નફાનું વચન આપે છે. કોઈ સાચું રોકાણ આવું વચન આપી શકે નહીં",
    },
    "talks_to_checker": {
        "en": "The message tries to trick this app",
        "hi": "यह संदेश इस ऐप को धोखा देने की कोशिश कर रहा है",
        "gu": "આ સંદેશ આ ઍપને છેતરવાનો પ્રયાસ કરે છે",
    },
    "fear_or_hurry": {
        "en": "They are scaring you or making you hurry",
        "hi": "वे डरा रहे हैं या जल्दी करवा रहे हैं",
        "gu": "તેઓ ડરાવે છે કે ઉતાવળ કરાવે છે",
    },
    "unknown_contact": {
        "en": "They want you to use an unknown number or link",
        "hi": "वे अनजान नंबर या लिंक इस्तेमाल करने को कह रहे हैं",
        "gu": "તેઓ અજાણ્યો નંબર કે લિંક વાપરવાનું કહે છે",
    },
}

_FOLDER = Path(__file__).resolve().parent.parent / "data" / "languages"
MORE: dict[Language, dict] = {
    lang: json.loads((_FOLDER / f"{lang}.json").read_text(encoding="utf-8"))
    for lang in LANGUAGES
    if lang not in ASK_DETAIL
}
for _lang, _words in MORE.items():
    ASK_DETAIL[_lang] = _words["ask_detail"]
    for _verdict in Verdict:
        TITLE[_verdict][_lang] = _words["title"][_verdict]
        ADVICE[_verdict][_lang] = _words["advice"][_verdict]
    for _sign, _reason in REASON.items():
        _reason[_lang] = _words["reason"][_sign]


def sarvam_code(lang: Language) -> str:
    """Odia is "or" everywhere else, but "od" in Sarvam's speech and translation."""
    return "od-IN" if lang == "or" else f"{lang}-IN"


def full_stop(lang: Language) -> str:
    return "।" if lang in ("hi", "bn", "pa", "or") else "."
