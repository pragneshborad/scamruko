"""Dubs the short safety lesson into our other languages with the Dubbing API of Sarvam's Content Studio.

Uses real Sarvam credits: about 8 rupees for each language. Listen to every lesson again after a run, above all to the
number 1930. Gujarati was made with DUB_STYLE=formal. Kannada is not a dub: both styles said the number wrongly, so it
has the same pictures with a Bulbul voice.

Run from the project folder: venv/bin/python -m scripts.dub gu ta
For every language: venv/bin/python -m scripts.dub all
"""

from __future__ import annotations

import asyncio
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

from app import sarvam, texts

LESSONS = Path(__file__).resolve().parent.parent / "frontend" / "public" / "lesson"
SOURCE = "hi"
MOST_WAIT = 20 * 60


def dubbing_code(lang: str) -> str:
    return f"{lang}-IN"  # Dubbing calls Odia or-IN, while Sarvam's speech and translation call it od-IN


async def start(video: bytes, langs: list[str]) -> str:
    body = {
        "src_lang": dubbing_code(SOURCE),
        "target_langs": [dubbing_code(lang) for lang in langs],
        "export_options": ["video"],
        "voice_cloning": False,  # our Hindi voice is an AI voice too, so there is no person to copy
        "voice_id": "ishita",
        "num_speakers": 1,
        "register": os.environ.get("DUB_STYLE", "classic-colloquial"),
        "job_name": "scamruko-lesson",
    }
    job = (await sarvam._call("dub: create", "POST", "/dubbing/jobs", json=body, timeout=30))["data"]
    async with httpx.AsyncClient(timeout=60) as client:  # a signed link to storage, so our key is not sent
        headers = {"content-type": "video/mp4", "x-ms-blob-type": "BlockBlob"}
        (await client.put(job["upload_url"], content=video, headers=headers)).raise_for_status()
    await sarvam._call("dub: start", "POST", f"/dubbing/jobs/{job['job_id']}/start", timeout=30)
    return job["job_id"]


async def finished(job_id: str, count: int) -> list[dict]:
    """The dub is ready first and the files a little later, so wait for the files."""
    give_up = time.monotonic() + MOST_WAIT
    while time.monotonic() < give_up:
        await asyncio.sleep(10)
        job = (await sarvam._call("dub: status", "GET", f"/dubbing/jobs/{job_id}/live-status", timeout=30))["data"]
        print(job.get("status"), job.get("progress"), flush=True)
        if job["status"] in ("failed", "deleted"):
            raise SystemExit(f"The dub failed: {job.get('error_message')}")
        if job["status"] in ("completed", "partial_failure"):
            path = f"/dubbing/jobs/{job_id}/export-status"
            reply = await sarvam._call("dub: files", "GET", path, params={"limit": 100}, timeout=30)
            files = reply["data"].get("exports") or []
            if len([f for f in files if f["status"] in ("completed", "failed")]) >= count:
                return files
            if job["status"] == "partial_failure" and files and all(f["status"] != "in_progress" for f in files):
                return files
    raise SystemExit("The dub took too long.")


async def main() -> None:
    others = [lang for lang in texts.LANGUAGES if lang != SOURCE]
    langs = others if sys.argv[1:] == ["all"] else sys.argv[1:]
    if not langs or not set(langs) <= set(others):
        raise SystemExit(f"Choose from: all {' '.join(others)}")
    files = await finished(await start((LESSONS / f"{SOURCE}.mp4").read_bytes(), langs), len(langs))
    async with httpx.AsyncClient(timeout=60, follow_redirects=True) as client:
        for file in files:
            if file["status"] != "completed":
                print("not made:", file["target_language"])
                continue
            video = (await client.get(file["download_url"])).raise_for_status().content
            path = LESSONS / f"{file['target_language'].removesuffix('-IN')}.mp4"
            path.write_bytes(video)
            print(path.name, len(video) // 1000, "KB")


if __name__ == "__main__":
    load_dotenv()
    asyncio.run(main())
