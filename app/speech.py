"""Speaks the answer. It says our own fixed sentences, and short values from the complaint form (`spoken.read_back`),
so nobody can use it as a free voice service."""

from __future__ import annotations

import asyncio
import hashlib
import io
import os
import wave
from collections.abc import Sequence
from pathlib import Path

from app import sarvam, texts
from app.decide import Verdict
from app.signs import scam_rules

# Each sentence is bought once and kept. These files hold only our own words, never a visitor's.
CACHE = Path(__file__).resolve().parent.parent / ".cache" / "speech"
PAUSE_SECONDS = 0.35
VOICES: dict[texts.Language, str] = {
    "hi": "ritu_hi_customer_warm",
    "gu": "pooja_gu_customer",
    "en": "simran_en_customer",
    "mr": "ritu_mr_insurance",
    "bn": "roopa_bn_conversational",
    "ta": "nila_ta_customer",
    "te": "bindu_te_customer",
    "kn": "spoorthi_kn_customer",
    "ml": "nimisha_ml_companion",
    "pa": "anand_pa_customer",
    "or": "ipsita_or_customer",
}


def answer_lines(
    verdict: Verdict, signs: Sequence[str], scam: str | None, needs_detail: bool, lang: texts.Language
) -> list[str]:
    lines = [texts.TITLE[verdict][lang]]
    lines += [texts.REASON[sign][lang] + texts.full_stop(lang) for sign in signs[:2]]
    lines.append(texts.ADVICE[verdict][lang])
    if scam:
        lines.append(scam_rules()[scam]["advice"][lang])
    if needs_detail:
        lines.append(texts.ASK_DETAIL[lang])
    return lines


def _file(line: str, lang: texts.Language) -> Path:
    name = "\n".join([sarvam.tts_model(), str(sarvam.SPEECH_RATE), VOICES[lang], line])
    return CACHE / f"{hashlib.sha256(name.encode()).hexdigest()[:32]}.wav"


def all_ready(lines: Sequence[str], lang: texts.Language) -> bool:
    return all(_file(line, lang).exists() for line in lines)


async def _say(line: str, lang: texts.Language) -> bytes:
    file = _file(line, lang)
    if file.exists():
        return file.read_bytes()
    audio = await sarvam.speak(line, texts.sarvam_code(lang), VOICES[lang])
    CACHE.mkdir(parents=True, exist_ok=True)
    part = file.with_suffix(f".{os.urandom(4).hex()}.part")
    part.write_bytes(audio)
    part.replace(file)
    return audio


async def say_once(words: str, lang: texts.Language) -> bytes:
    """For a user's own words: spoken and forgotten."""
    return await sarvam.speak(words, texts.sarvam_code(lang), VOICES[lang])


async def speak_lines(lines: Sequence[str], lang: texts.Language) -> bytes:
    return _join(await asyncio.gather(*(_say(line, lang) for line in lines)))


def _join(clips: Sequence[bytes]) -> bytes:
    """Put the sentences into one WAV with a short pause between them."""
    out = io.BytesIO()
    try:
        with wave.open(out, "wb") as joined:
            for i, clip in enumerate(clips):
                with wave.open(io.BytesIO(clip)) as part:
                    if i == 0:
                        joined.setparams(part.getparams())
                    else:
                        joined.writeframes(bytes(int(part.getframerate() * PAUSE_SECONDS) * part.getsampwidth()))
                    joined.writeframes(part.readframes(part.getnframes()))
    except (wave.Error, EOFError):
        raise sarvam.SarvamError("speech: reply was not WAV audio") from None
    return out.getvalue()
