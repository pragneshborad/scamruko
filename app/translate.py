"""Shows a message in the user's own language. Only for reading: the scam check always uses the original words."""

from __future__ import annotations

import asyncio
import re

from app import sarvam, texts

PIECE = 450  # all pieces are translated at once, so short ones make a long message much quicker


def pieces(text: str, most: int = PIECE) -> list[str]:
    """Cut a long message at line ends, sentence ends or spaces, in that order. Nothing is left out."""
    parts = []
    while len(text) > most:
        head = text[:most]
        ends = [m.end() for m in re.finditer(r"\n", head)] or [m.end() for m in re.finditer(r"[.!?।]\s", head)]
        cut = ends[-1] if ends else (head.rfind(" ") + 1 or most)
        parts.append(text[:cut])
        text = text[cut:]
    return [part.strip() for part in [*parts, text] if part.strip()]


async def translate(text: str, lang: texts.Language) -> str:
    source, target = await sarvam.find_language(text[:PIECE]), texts.sarvam_code(lang)
    done = await asyncio.gather(*(sarvam.translate(piece, source, target) for piece in pieces(text)))
    return "\n".join(done)
