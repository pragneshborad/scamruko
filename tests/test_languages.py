"""Every language must be complete, and just as careful as the first three. No network and no credits."""

import asyncio
import json
from pathlib import Path

import pytest

from app import sarvam, signs, speech, texts
from app.complaint import PROOF, TEMPLATES
from app.decide import SIGNS, FoundSign, Verdict, keep_quoted
from app.facts import from_story
from app.redact import HIDDEN, hide_secrets

ROOT = Path(__file__).resolve().parent.parent
# The Unicode block each language is written in.
SCRIPT = {
    "mr": (0x0900, 0x097F),
    "bn": (0x0980, 0x09FF),
    "pa": (0x0A00, 0x0A7F),
    "or": (0x0B00, 0x0B7F),
    "ta": (0x0B80, 0x0BFF),
    "te": (0x0C00, 0x0C7F),
    "kn": (0x0C80, 0x0CFF),
    "ml": (0x0D00, 0x0D7F),
}
INDIC = range(0x0900, 0x0D80)
SHARED = {0x0964, 0x0965}  # the Devanagari full stop, used by several scripts


def sentences(value) -> list[str]:
    return [value] if isinstance(value, str) else [s for v in value.values() for s in sentences(v)]


def test_there_are_ten_indian_languages_and_english():
    assert len(texts.LANGUAGES) == 11 and set(texts.MORE) == set(SCRIPT)
    assert set(speech.VOICES) == set(texts.LANGUAGES)


@pytest.mark.parametrize("lang", SCRIPT)
def test_a_language_file_is_complete_and_in_one_script(lang):
    words = texts.MORE[lang]
    assert set(words["title"]) == set(words["advice"]) == {v.value for v in Verdict}
    assert set(words["reason"]) == set(SIGNS)
    assert set(words["scam_advice"]) == set(signs.scam_rules())
    assert set(words["proof"]) == set(PROOF)
    first, last = SCRIPT[lang]
    letters = [(TEMPLATES / f"{name}.{lang}.txt").read_text(encoding="utf-8") for name in ("police", "bank")]
    page = (ROOT / "frontend" / "src" / "lang" / f"{lang}.ts").read_text(encoding="utf-8")
    for text in [*sentences(words), *letters, page]:
        assert any(first <= ord(c) <= last for c in text)
        strays = {c for c in text if ord(c) in INDIC and not first <= ord(c) <= last and ord(c) not in SHARED}
        assert not strays, f"letters from another script: {strays}"


@pytest.mark.parametrize("lang", SCRIPT)
def test_important_words_are_never_translated_away(lang):
    words = texts.MORE[lang]
    assert "OTP" in words["advice"]["scam"] and "PIN" in words["advice"]["scam"]
    for scam in ("digital_arrest", "parcel"):
        assert "1930" in words["scam_advice"][scam]
    assert "SEBI" in words["scam_advice"]["investment"]


def test_kannada_says_1930_as_a_separate_word():
    """With the ending joined on (1930ಕ್ಕೆ), the voice was heard as 1900."""
    assert not [s for s in sentences(texts.MORE["kn"]) if "1930" in s and "1930 " not in s]


def test_odia_uses_the_code_sarvam_speech_expects(monkeypatch, tmp_path):
    asked = []

    async def fake_speak(text, language, voice):
        asked.append((language, voice))
        return b"sound"

    monkeypatch.setattr(speech, "CACHE", tmp_path)
    monkeypatch.setattr(sarvam, "speak", fake_speak)
    asyncio.run(speech._say("x", "or"))
    asyncio.run(speech._say("x", "ta"))
    assert asked == [("od-IN", "ipsita_or_customer"), ("ta-IN", "nila_ta_customer")]


@pytest.mark.parametrize(
    "text",
    [
        "माझा पासवर्ड आहे demo123",
        "আমার ওটিপি হল 482910",
        "আমার পাসওয়ার্ড demo123",
        "என் ஓடிபி 482910",
        "என் பின் நம்பர் 4829",
        "நான் பாஸ்வேர்டு demo123 சொன்னேன்",
        "నా ఓటీపీ 482910",
        "నా పిన్ 4829",
        "నా పాస్‌వర్డ్ demo123",
        "ನನ್ನ ಒಟಿಪಿ 482910",
        "ನನ್ನ ಪಿನ್ 4829",
        "ನನ್ನ ಪಾಸ್‌ವರ್ಡ್ demo123",
        "എന്റെ ഒടിപി 482910",
        "എന്റെ പിൻ 4829",
        "എന്റെ പാസ്‌വേഡ് demo123",
        "ਮੇਰਾ ਓਟੀਪੀ 482910 ਹੈ",
        "ਮੇਰਾ ਪਿੰਨ 4829 ਹੈ",
        "ਮੇਰਾ ਪਾਸਵਰਡ demo123",
        "ମୋର ଓଟିପି 482910",
        "ମୋର ପିନ୍ 4829",
        "ମୋର ପାସୱାର୍ଡ demo123",
        "482910 என் ஓடிபி",
    ],
)
def test_a_secret_is_hidden_in_every_script(text):
    hidden = hide_secrets(text)
    assert HIDDEN in hidden and not any(secret in hidden for secret in ("4829", "demo123"))


@pytest.mark.parametrize(
    "text",
    [
        "ওটিপি চাইল, তারপর 18000 টাকা নিল",
        "ஓடிபி கேட்டு 18000 ரூபாய் எடுத்தார்",
        "பின் 5000 அனுப்பச் சொன்னார்",  # here "pin" means "then"
        "ఓటీపీ అడిగి 18000 రూపాయలు తీసుకున్నారు",
        "ಒಟಿಪಿ ಕೇಳಿ 18000 ರೂಪಾಯಿ ತೆಗೆದರು",
        "ഒടിപി ചോദിച്ച് 18000 രൂപ എടുത്തു",
        "ਓਟੀਪੀ ਲੈ ਕੇ 18000 ਰੁਪਏ ਕੱਢ ਲਏ",
        "ଓଟିପି ନେଇ 18000 ଟଙ୍କା ନେଲେ",
    ],
)
def test_an_amount_is_not_hidden(text):
    assert hide_secrets(text) == text


@pytest.mark.parametrize(
    "story",
    [
        "त्यांनी रु. 18,000 घेतले",
        "ওরা 18,000 টাকা নিয়েছে",
        "ரூ. 18,000 அனுப்பினேன்",
        "18,000 ரூபாய் அனுப்பினேன்",
        "నేను 18,000 రూపాయలు పంపాను",
        "ನಾನು 18,000 ರೂಪಾಯಿ ಕಳುಹಿಸಿದೆ",
        "ഞാൻ 18,000 രൂപ അയച്ചു",
        "ਮੈਂ 18,000 ਰੁਪਏ ਭੇਜੇ",
        "ମୁଁ 18,000 ଟଙ୍କା ପଠାଇଲି",
    ],
)
def test_the_amount_is_found_in_every_script(story):
    assert from_story(story) == {"amount": "18,000"}


def test_invisible_joiners_do_not_break_a_quote():
    text = "మీ పాస్\u200cవర్డ్ చెప్పండి"
    assert keep_quoted([FoundSign("asks_secret", "పాస్వర్డ్ చెప్పండి")], text)


def test_the_test_messages_cover_every_new_language():
    messages = json.loads((ROOT / "data" / "language_messages.json").read_text(encoding="utf-8"))
    for lang in SCRIPT:
        labels = [m["label"] for m in messages if m["id"].startswith(f"{lang}-")]
        assert labels.count("scam") == 3 and labels.count("genuine") == 2
