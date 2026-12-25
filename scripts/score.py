"""Scores the scam check on the messages in data/. Uses real Sarvam credits (a few rupees) and about 2 minutes.

Run from the project folder: venv/bin/python -m scripts.score
For one file only: venv/bin/python -m scripts.score language_messages
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

from dotenv import load_dotenv

from app.decide import Verdict
from app.sarvam import SarvamError
from app.signs import Check, check_text

DATA = Path(__file__).resolve().parent.parent / "data"
# The fresh messages were written after the signs were last changed, and must not be used to tune them.
FILES = {
    "test_messages": "Test messages",
    "fresh_messages": "Fresh messages",
    "language_messages": "The eight languages added on 25 December",
}
SECONDS_BETWEEN = 1.2  # one check uses 1 of the 60 Sarvam-105B requests we may make in a minute


async def score(number: int, message: dict) -> Check | SarvamError:
    await asyncio.sleep(number * SECONDS_BETWEEN)
    try:
        return await check_text(message["text"])
    except SarvamError as exc:
        return exc


async def main() -> None:
    load_dotenv()
    chosen = [file for file in FILES if file in sys.argv[1:]] or list(FILES)
    sets = {file: json.loads((DATA / f"{file}.json").read_text(encoding="utf-8")) for file in chosen}
    messages = [message for one_set in sets.values() for message in one_set]
    results = iter(await asyncio.gather(*(score(i, m) for i, m in enumerate(messages))))
    for file, one_set in sets.items():
        report(FILES[file], one_set, [next(results) for _ in one_set])


def report(title: str, messages: list[dict], results: list[Check | SarvamError]) -> None:
    print(f"\n== {title}")
    count = {(label, v): 0 for label in ("scam", "genuine") for v in Verdict}
    failed = 0
    for message, result in zip(messages, results):
        if isinstance(result, SarvamError):
            failed += 1
            print(f"FAILED   {message['id']}: {result}")
            continue
        count[message["label"], result.verdict] += 1
        signs = ", ".join(s.id for s in result.signs) or "-"
        print(f"{message['label']:8} {result.verdict:9} {message['id']:16} {signs} [{result.scam_id}]")
    for label, wrong, name in (("scam", Verdict.NO_SIGNS, "Missed"), ("genuine", Verdict.SCAM, "False alarms")):
        checked = sum(count[label, v] for v in Verdict)
        print(f"\n{label}: {checked} checked. {name}: {count[label, wrong]}. Not sure: {count[label, Verdict.UNSURE]}.")
    print(f"\nFailed calls: {failed}.")


if __name__ == "__main__":
    asyncio.run(main())
