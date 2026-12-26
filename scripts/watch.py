"""Asks our Sarvam Cowork agent for new official scam warnings, checks each one, and keeps only what a person approves.

The agent searches the web and suggests. It never sees a visitor's message and never changes our rules. This script opens
every page itself: a warning is dropped unless its link is on an official site and the quoted sentence is really there.

The agent lives in Cowork (its instructions are in docs/COWORK_AGENT.md). Put its ID in .env as SARVAM_COWORK_AGENT.
Uses real Sarvam credits.

Ask for new warnings: venv/bin/python -m scripts.watch
Approve some of them:  venv/bin/python -m scripts.watch approve 1 3
"""

from __future__ import annotations

import html
import json
import os
import re
import sys
import time
import uuid
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
DRAFTS = ROOT / ".cache" / "scam_news_drafts.json"  # private until somebody has read them
APPROVED = ROOT / "data" / "scam_news.json"
AGENTS_URL = "https://chat.sarvamclaw.sarvam.ai"
OFFICIAL = ("rbi.org.in", "mha.gov.in", "cybercrime.gov.in", "trai.gov.in", "sebi.gov.in", "pib.gov.in", "dot.gov.in")
FIELDS = ("title", "date", "url", "quote", "how", "advice")
MOST_WARNINGS = 5
MOST_PAGE = 5_000_000
SHORTEST_QUOTE = 25  # a word or two would be found on almost any page
MOST_WAIT = 240
ASK = (
    "Find up to 5 warnings about scams that official Indian sites published most recently. Use web pages, not PDF files. "
    'Reply with JSON only: {"warnings": [{"title": "", "date": "YYYY-MM-DD", "url": "", "quote": "", "how": "", "advice": ""}]}. '
    "quote is one sentence copied word for word from that page. how says in simple words how the scam works. "
    'If you find nothing, reply {"warnings": []}.'
)


def is_official(url: str) -> bool:
    try:
        parts = urlsplit(url)
        host, port = (parts.hostname or "").lower(), parts.port
    except ValueError:
        return False
    plain = parts.scheme == "https" and port in (None, 443) and not parts.username
    return plain and any(host == site or host.endswith("." + site) for site in OFFICIAL)


def _plain(text: str) -> str:
    """Letters and digits only, so different spaces, quote marks and dashes do not matter."""
    return " ".join(re.findall(r"\w+", text.lower()))


def page_text(page: str) -> str:
    page = re.sub(r"(?is)<(script|style)\b.*?</\1\s*>|<!--.*?-->", " ", page)
    return _plain(html.unescape(re.sub(r"<[^>]*>", " ", page)))


def has_quote(quote: str, page: str) -> bool:
    words = _plain(quote)
    return len(words) >= SHORTEST_QUOTE and f" {words} " in f" {page_text(page)} "


def read_reply(reply: str) -> list[dict[str, str]]:
    """The agent's warnings. Anything that does not have the shape we asked for is left out."""
    starts = [m.start() for m in re.finditer(r'\{\s*"warnings"', reply)]  # the agent may write a sentence before it
    if not starts:
        return []
    try:
        found = json.JSONDecoder().raw_decode(reply[starts[-1] :])[0]["warnings"]
    except ValueError:
        return []
    if not isinstance(found, list):
        return []
    good = [w for w in found if isinstance(w, dict) and all(isinstance(w.get(f), str) and w[f].strip() for f in FIELDS)]
    return [{f: w[f].strip()[:600] for f in FIELDS} for w in good[:MOST_WARNINGS]]


def open_page(url: str, web: httpx.Client) -> str:
    """Follows redirects itself, so that a page can never send us away from the official sites."""
    for _ in range(4):
        if not is_official(url):
            raise ValueError("not an official site")
        with web.stream("GET", url) as reply:
            if reply.has_redirect_location:
                url = urljoin(url, reply.headers["location"])
                continue
            reply.raise_for_status()
            if "html" not in reply.headers.get("content-type", ""):
                raise ValueError("not a web page")
            body = b""
            for part in reply.iter_bytes():
                body += part
                if len(body) > MOST_PAGE:
                    raise ValueError("page too big")
            return body.decode(reply.charset_encoding or "utf-8", "replace")
    raise ValueError("too many redirects")


def problem(warning: dict[str, str], web: httpx.Client) -> str | None:
    """Why a warning cannot be trusted, or None if our own check found the sentence on the official page."""
    try:
        page = open_page(warning["url"], web)
    except ValueError as exc:
        return str(exc)
    except httpx.HTTPError as exc:
        return f"page did not open ({type(exc).__name__})"
    return None if has_quote(warning["quote"], page) else "the sentence is not on the page"


def ask_agent(agent: str, key: str) -> str:
    headers = {"Authorization": f"Bearer {key}"}  # with the X-Panja-Origin header of the docs, Cowork agents are not found
    with httpx.Client(base_url=AGENTS_URL, headers=headers, timeout=40) as api:

        def call(method: str, path: str, **more: object) -> dict:
            reply = api.request(method, path, **more)
            if not reply.is_success:
                raise SystemExit(f"The agent service said HTTP {reply.status_code}. Check SARVAM_COWORK_AGENT.")
            return reply.json()

        session = call("POST", "/v1/conversations", json={"agentId": agent, "title": "Scam news"})["id"]
        message = {"id": str(uuid.uuid4()), "role": "user", "parts": [{"type": "text", "text": ASK}]}
        turn = call("POST", "/v1/responses", json={"id": session, "stream": False, "message": message})["responseId"]
        path, stop = f"/v1/conversations/{session}/responses/{turn}", time.monotonic() + MOST_WAIT
        while (status := call("GET", f"{path}/status")["status"]) == "in_progress":
            if time.monotonic() > stop:
                raise SystemExit("The agent took too long. Try again.")
            time.sleep(2)
        if status != "completed":
            raise SystemExit(f"The agent did not finish: {status}")
        output = call("GET", path).get("output") or []
        answers = [m for m in output if m.get("role") != "user"]  # the list also holds our own question
        return "".join(p.get("text", "") for m in answers for p in m.get("parts", []) if p.get("type") == "text")


def _load(file: Path) -> list[dict[str, str]]:
    return json.loads(file.read_text(encoding="utf-8")) if file.exists() else []


def _save(file: Path, items: list[dict[str, str]]) -> None:
    file.parent.mkdir(exist_ok=True)
    file.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def find() -> None:
    agent, key = os.getenv("SARVAM_COWORK_AGENT", ""), os.getenv("SARVAM_API_KEY", "")
    if not agent or not key:
        raise SystemExit("Put SARVAM_API_KEY and SARVAM_COWORK_AGENT in .env first.")
    warnings = read_reply(ask_agent(agent, key))
    known, drafts = {w["url"] for w in _load(APPROVED)}, []
    with httpx.Client(timeout=20, headers={"User-Agent": "Mozilla/5.0"}) as web:
        for warning in warnings:
            why = "already approved" if warning["url"] in known else problem(warning, web)
            if why:
                print(f"DROPPED  {warning['title']}\n         {warning['url']}\n         {why}\n")
                continue
            drafts.append(warning)
            print(f"{len(drafts)}. {warning['title']} ({warning['date']})\n   {warning['url']}")
            print(f"   says: {warning['quote']}\n   how: {warning['how']}\n   do: {warning['advice']}\n")
    _save(DRAFTS, drafts)
    print(f"{len(warnings)} suggested, {len(drafts)} passed our check. Open each link and read it before you approve it.")


def approve(numbers: list[str]) -> None:
    drafts = _load(DRAFTS)
    if not numbers or any(not n.isdecimal() or not 1 <= int(n) <= len(drafts) for n in numbers):
        raise SystemExit(f"Give numbers from 1 to {len(drafts)}.")
    old = _load(APPROVED)
    known = {w["url"] for w in old}
    new = [w for i, w in enumerate(drafts, 1) if str(i) in {str(int(n)) for n in numbers} and w["url"] not in known]
    _save(APPROVED, sorted(old + new, key=lambda w: w["date"], reverse=True))
    print(f"{len(new)} added to {APPROVED.relative_to(ROOT)}")


if __name__ == "__main__":
    load_dotenv(ROOT / ".env")
    if sys.argv[1:2] == ["approve"]:
        approve(sys.argv[2:])
    elif len(sys.argv) == 1:
        find()
    else:
        raise SystemExit(__doc__)
