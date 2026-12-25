"""Scores the scam check on data/test_messages.json. Uses real Sarvam credits.

Run from the project folder: venv/bin/python -m scripts.score
"""

from __future__ import annotations

import asyncio
import json
import time
from pathlib import Path

from dotenv import load_dotenv

from app.decide import Verdict
from app.sarvam import SarvamError
from app.signs import check_text

MESSAGES = Path(__file__).resolve().parent.parent / "data" / "test_messages.json"


async def main() -> None:
    load_dotenv()
    missed = unsure_scams = false_alarms = unsure_genuine = failed = 0
    messages = json.loads(MESSAGES.read_text(encoding="utf-8"))
    at_once = asyncio.Semaphore(4)

    async def score(message: dict):
        async with at_once:
            started = time.perf_counter()
            try:
                return await check_text(message["text"]), time.perf_counter() - started
            except SarvamError as exc:
                return exc, 0.0

    for message, (result, seconds) in zip(messages, await asyncio.gather(*map(score, messages))):
        if isinstance(result, SarvamError):
            failed += 1
            print(f"FAILED   {message['id']}: {result}")
            continue
        scam = message["label"] == "scam"
        missed += scam and result.verdict is Verdict.NO_SIGNS
        unsure_scams += scam and result.verdict is Verdict.UNSURE
        false_alarms += not scam and result.verdict is Verdict.SCAM
        unsure_genuine += not scam and result.verdict is Verdict.UNSURE
        signs = ", ".join(s.id for s in result.signs) or "-"
        print(f"{message['label']:8} {result.verdict:9} {seconds:4.1f}s {message['id']:16} {signs} [{result.scam_id}]")
    scams = sum(m["label"] == "scam" for m in messages)
    genuine = len(messages) - scams
    print(f"\nScams: {scams}. Missed: {missed}. Not sure: {unsure_scams}.")
    print(f"Genuine: {genuine}. False alarms: {false_alarms}. Not sure: {unsure_genuine}.")
    print(f"Failed calls: {failed}.")


if __name__ == "__main__":
    asyncio.run(main())
