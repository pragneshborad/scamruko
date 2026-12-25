"""Checks uploaded audio and images by their content, never by their name. Nothing here touches the disk."""

from __future__ import annotations

import io
import struct
import wave

from app.limits import MAX_AUDIO_SECONDS, MAX_IMAGE_SIDE


class BadFile(Exception):
    """The message is a short code that the web app turns into a sentence."""


def check_audio(data: bytes) -> None:
    """Accept only what our own page records: 16-bit, 16 kHz, one-channel WAV that is short enough."""
    try:
        with wave.open(io.BytesIO(data)) as clip:
            shape = (clip.getnchannels(), clip.getsampwidth(), clip.getframerate())
            # Count the sound that is really there. The length written in the file can be false.
            frames = len(clip.readframes(clip.getnframes())) // 2
    except (wave.Error, EOFError, struct.error, ValueError):
        raise BadFile("bad_file") from None
    if shape != (1, 2, 16000):
        raise BadFile("bad_file")
    # Every byte sent must be explained by the sound, so nothing can hide behind a small declared length.
    if frames > MAX_AUDIO_SECONDS * 16000 or len(data) > MAX_AUDIO_SECONDS * 32000 + 1000:
        raise BadFile("too_long")
    if frames < 16000 // 2:
        raise BadFile("no_speech")


def image_type(data: bytes) -> str:
    """Return "png" or "jpeg", or raise BadFile."""
    if data.startswith(b"\x89PNG\r\n\x1a\n") and data[12:16] == b"IHDR" and len(data) > 24:
        kind, (width, height) = "png", struct.unpack(">II", data[16:24])
    elif data.startswith(b"\xff\xd8\xff"):
        kind, (width, height) = "jpeg", _jpeg_size(data)
    else:
        raise BadFile("bad_file")
    if not width or not height:
        raise BadFile("bad_file")
    if max(width, height) > MAX_IMAGE_SIDE:
        raise BadFile("too_big")
    return kind


def _jpeg_size(data: bytes) -> tuple[int, int]:
    """Walk through the parts of a JPEG until the one that holds its size."""
    at = 2
    while at + 9 <= len(data) and data[at] == 0xFF:
        marker = data[at + 1]
        if marker == 0xFF:  # padding
            at += 1
            continue
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            height, width = struct.unpack(">HH", data[at + 5 : at + 9])
            return width, height
        at += 2 + struct.unpack(">H", data[at + 2 : at + 4])[0]
    raise BadFile("bad_file")
