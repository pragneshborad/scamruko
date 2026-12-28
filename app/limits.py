"""Protects the Sarvam credits: how often, how much, and how big. Every check here runs before Sarvam is called.

Counts live in memory, so they start again when the server restarts, and the server must run as one process.
"""

from __future__ import annotations

import ipaddress
import os
import time
from collections import deque
from collections.abc import Callable, Mapping
from dataclasses import dataclass

MAX_TEXT_CHARS = 4000
MAX_TRANSLATE_CHARS = 2000  # paid by the letter, about ₹4 at most
MAX_AUDIO_BYTES = 1_000_000  # 29 seconds of 16 kHz WAV is 928,000
MAX_AUDIO_SECONDS = 29  # Sarvam's limit is 30
MAX_IMAGE_BYTES = 5_000_000
MAX_IMAGE_SIDE = 6000  # pixels
MAX_JSON_BYTES = 40_000

MINUTE = 60.0
DAY = 24 * 60 * 60.0


@dataclass(frozen=True)
class Limit:
    visitor_minute: int
    visitor_day: int
    everyone_minute: int
    everyone_day: int


# Sarvam allows 60 chat requests a minute. One check uses 1, or 2 when the second reader fails.
LIMITS: dict[str, Limit] = {
    "check": Limit(visitor_minute=6, visitor_day=60, everyone_minute=25, everyone_day=600),
    "details": Limit(visitor_minute=10, visitor_day=60, everyone_minute=20, everyone_day=300),
    # One short answer for each box of the complaint form
    "voice": Limit(visitor_minute=12, visitor_day=60, everyone_minute=60, everyone_day=300),
    "image": Limit(visitor_minute=3, visitor_day=15, everyone_minute=15, everyone_day=80),
    "speak": Limit(visitor_minute=10, visitor_day=80, everyone_minute=60, everyone_day=300),
    # The complaint form: each question, and each answer read back
    "ask": Limit(visitor_minute=20, visitor_day=100, everyone_minute=60, everyone_day=400),
    "translate": Limit(visitor_minute=4, visitor_day=20, everyone_minute=15, everyone_day=150),
    # A practice call costs ₹3.50 a minute. The page ends it after 2 minutes, and the agent has its own limit too.
    "practice": Limit(visitor_minute=2, visitor_day=4, everyone_minute=4, everyone_day=20),
}


class LimitReached(Exception):
    def __init__(self, scope: str, retry_after: int) -> None:
        super().__init__(scope)
        self.scope = scope  # "visitor" or "everyone"
        self.retry_after = retry_after


class Counter:
    """Remembers when each recent use happened, for one minute or one day."""

    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._uses: dict[tuple[str, str, float], deque[float]] = {}
        self._next_sweep = 0.0

    def use(self, kind: str, visitor: str) -> None:
        """Count one use, or raise LimitReached and count nothing."""
        now = self._clock()
        self._sweep(now)
        limit = LIMITS[kind]
        # The visitor's own limits come first, so one busy visitor is told about their own limit.
        rules = [
            ("visitor", visitor, MINUTE, limit.visitor_minute),
            ("visitor", visitor, DAY, limit.visitor_day),
            ("everyone", "*", MINUTE, limit.everyone_minute),
            ("everyone", "*", DAY, limit.everyone_day),
        ]
        for scope, who, window, most in rules:
            uses = self._recent((kind, who, window), now)
            if len(uses) >= most:
                raise LimitReached(scope, int(uses[0] + window - now) + 1)
        for _, who, window, _ in rules:
            self._uses.setdefault((kind, who, window), deque()).append(now)

    def _recent(self, key: tuple[str, str, float], now: float) -> deque[float]:
        uses = self._uses.get(key, deque())
        while uses and uses[0] <= now - key[2]:
            uses.popleft()
        return uses

    def _sweep(self, now: float) -> None:
        """Forget visitors with no recent use, so memory does not grow."""
        if now < self._next_sweep:
            return
        self._next_sweep = now + MINUTE
        for key in list(self._uses):
            if not self._recent(key, now):
                del self._uses[key]


def visitor_id(peer: str | None, headers: Mapping[str, str]) -> str:
    """The visitor's internet address, used only for counting and never logged.

    Through the tunnel every request arrives from this computer, and on Render from Render's own proxy. In both cases
    Cloudflare stands in front and puts the real address in its header. Anywhere else the header could be made up, so
    it is not believed. On Render without the header, everyone shares one count, which keeps the credits protected.
    """
    address = peer or "unknown"
    try:
        if os.environ.get("RENDER") == "true":
            address = headers.get("cf-connecting-ip", "unknown").strip()
        elif ipaddress.ip_address(address).is_loopback:
            address = headers.get("cf-connecting-ip", address).strip()
        ip = ipaddress.ip_address(address)
    except ValueError:
        return "unknown"
    # One home or phone usually owns a whole /64 of IPv6 addresses.
    return str(ipaddress.ip_network(f"{ip}/64", strict=False)) if ip.version == 6 else str(ip)


counter = Counter()
