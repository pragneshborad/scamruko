"""The scam news watcher: the agent only suggests, and our own code checks every warning."""

import json

import httpx
import pytest

from scripts import watch

URL = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1"
QUOTE = "Never share your OTP with a caller who says he is from TRAI."
PAGE = "<html><script>var a='x'</script><p>Never share your <b>OTP</b>&nbsp;with a caller who says he is from TRAI.</p></html>"
WARNING = {"title": "Fake TRAI calls", "date": "2026-12-01", "url": URL, "quote": QUOTE, "how": "They scare you.", "advice": "Cut the call."}


def web(answer) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(answer))


def page(text: str = PAGE, kind: str = "text/html") -> httpx.Response:
    return httpx.Response(200, text=text, headers={"content-type": kind})


@pytest.mark.parametrize("url", [URL, "https://i4c.mha.gov.in/news", "https://RBI.org.in/x"])
def test_official_sites(url):
    assert watch.is_official(url)


@pytest.mark.parametrize(
    "url",
    ["http://www.pib.gov.in/x", "https://pib.gov.in.example.com/x", "https://fakepib.gov.in/x", "https://pib.gov.in@example.com/x",
     "https://pib.gov.in:8443/x", "https://example.com/?u=pib.gov.in", "javascript:alert(1)", "https://pib.gov.in:x/", ""],
)  # fmt: skip
def test_other_sites_are_refused(url):
    assert not watch.is_official(url)


def test_the_sentence_must_be_on_the_page():
    assert watch.problem(WARNING, web(lambda _: page())) is None
    assert watch.problem(WARNING, web(lambda _: page("<p>Something else</p>"))) == "the sentence is not on the page"
    assert not watch.has_quote("OTP", PAGE)  # too short to prove anything
    assert not watch.has_quote("var a x " * 5, PAGE)


def test_a_redirect_cannot_leave_the_official_sites():
    asked = []

    def answer(request):
        asked.append(request.url.host)
        return httpx.Response(302, headers={"location": "https://example.com/copy"})

    assert watch.problem(WARNING, web(answer)) == "not an official site"
    assert asked == ["www.pib.gov.in"]


def test_only_web_pages_that_open():
    assert watch.problem(WARNING, web(lambda _: page(kind="application/pdf"))) == "not a web page"
    assert "did not open" in watch.problem(WARNING, web(lambda _: httpx.Response(404)))


def test_reads_only_the_shape_we_asked_for():
    reply = "Here you go:\n```json\n" + json.dumps({"warnings": [WARNING, {**WARNING, "quote": ""}, {"title": "x"}, "text"]}) + "\n```"
    assert watch.read_reply(reply) == [WARNING]
    assert watch.read_reply(json.dumps({"warnings": [WARNING] * 9})) == [WARNING] * watch.MOST_WARNINGS
    assert watch.read_reply(watch.ASK + "I will search." + json.dumps({"warnings": [WARNING]})) == [WARNING]
    assert watch.read_reply("I found nothing") == watch.read_reply('{"warnings": "none"}') == watch.read_reply("[1]") == []


def test_nothing_is_kept_until_a_person_approves(tmp_path, monkeypatch):
    monkeypatch.setattr(watch, "ROOT", tmp_path)
    monkeypatch.setattr(watch, "DRAFTS", tmp_path / "drafts.json")
    monkeypatch.setattr(watch, "APPROVED", tmp_path / "news.json")
    watch._save(watch.DRAFTS, [WARNING, {**WARNING, "url": URL + "2"}])
    assert watch._load(watch.APPROVED) == []
    for wrong in ([], ["0"], ["3"], ["x"]):
        with pytest.raises(SystemExit):
            watch.approve(wrong)
    watch.approve(["2"])
    watch.approve(["2"])
    assert [w["url"] for w in watch._load(watch.APPROVED)] == [URL + "2"]
