"""Tests never reach Sarvam. A test that needs an answer from Sarvam must bring its own."""

import pytest

from app import sarvam


@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    async def refuse(name, *_, **__):
        raise sarvam.SarvamError(f"{name}: no network in tests")

    monkeypatch.setattr(sarvam, "_call", refuse)
