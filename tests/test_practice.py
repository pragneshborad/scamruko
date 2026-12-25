"""The practice call and the family lesson. No network and no credits."""

from pathlib import Path
from typing import get_args

import httpx
import pytest
from fastapi.testclient import TestClient

from app import limits, main, practice, texts

URL = "/api/practice/orgs/-/workspaces/-/apps/-/url"
OURS = {"sec-fetch-site": "same-origin"}
LESSONS = Path(__file__).resolve().parent.parent / "frontend" / "public" / "lesson"


@pytest.fixture
def page(monkeypatch) -> TestClient:
    monkeypatch.setattr(limits, "counter", limits.Counter())
    for name in practice.SETTINGS:
        monkeypatch.setenv(name, f"our-{name[-3:].lower()}")
    return TestClient(main.app)


def sarvam_answers(monkeypatch, link: str) -> list[httpx.Request]:
    """Answers like Sarvam, and remembers what we asked."""
    seen: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json={"url": link, "reference_id": "r1"})

    real = httpx.AsyncClient
    monkeypatch.setattr(practice.httpx, "AsyncClient", lambda **_: real(transport=httpx.MockTransport(answer)))
    return seen


@pytest.fixture
def asked(monkeypatch) -> list[httpx.Request]:
    return sarvam_answers(monkeypatch, "wss://apps.sarvam.ai/call?token=once")


def test_the_call_is_hidden_until_everything_is_set(page, monkeypatch):
    assert page.get("/api/practice").json() == {"ready": True}
    monkeypatch.delenv("SARVAM_AGENTS_APP")
    assert page.get("/api/practice").json() == {"ready": False}
    assert page.get(URL, headers=OURS).status_code == 503


def test_only_our_agent_is_called_and_the_key_stays_here(page, asked):
    reply = page.get("/api/practice/orgs/other/workspaces/other/apps/other/url", headers=OURS)
    assert reply.json() == {"url": "wss://apps.sarvam.ai/call?token=once", "reference_id": "r1"}
    assert asked[0].headers["x-api-key"] == "our-key" and "our-key" not in reply.text
    assert "other" not in str(asked[0].url)


@pytest.mark.parametrize("headers", [{}, {"sec-fetch-site": "cross-site"}])
def test_other_websites_cannot_start_a_call(page, asked, headers):
    assert page.get(URL, headers=headers).status_code == 403
    assert not asked


def test_calls_are_limited(page, asked):
    codes = [page.get(URL, headers=OURS).status_code for _ in range(3)]
    assert codes == [200, 200, 429] and len(asked) == 2


def test_an_address_the_page_cannot_open_is_refused(page, monkeypatch):
    sarvam_answers(monkeypatch, "wss://example.com/call")
    assert page.get(URL, headers=OURS).status_code == 503


def test_every_language_has_its_own_lesson():
    assert {path.stem for path in LESSONS.glob("*.mp4")} == set(get_args(texts.Language))
