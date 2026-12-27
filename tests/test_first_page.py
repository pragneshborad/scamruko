"""The first page tells people how well the check did in our test, so its numbers must be the real ones."""

import json
import re
from pathlib import Path

from app.guard import SECURITY_HEADERS

ROOT = Path(__file__).resolve().parent.parent
HOME = (ROOT / "frontend" / "src" / "Home.tsx").read_text(encoding="utf-8")
TOUR = (ROOT / "frontend" / "src" / "tour.ts").read_text(encoding="utf-8")


def test_the_page_counts_the_messages_we_really_have():
    labels = []
    for name in ("test", "fresh", "language"):
        labels += [m["label"] for m in json.loads((ROOT / "data" / f"{name}_messages.json").read_text(encoding="utf-8"))]
    genuine = labels.count("genuine")
    assert [int(n) for n in re.findall(r"<small>/(\d+)</small>", HOME)] == [len(labels) - genuine, genuine]
    assert [int(n) for n in re.findall(r"test: \"\D*(\d+)", TOUR)] == [len(labels)] * 11


def test_1930_is_a_fixed_link():
    assert re.findall(r'href="(tel:[^"]*)"', HOME) == ["tel:1930"] * 3


def test_letters_come_only_from_our_own_server():
    assert "font-src 'self';" in SECURITY_HEADERS["content-security-policy"]
