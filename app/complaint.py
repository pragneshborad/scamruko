"""Puts the values the user confirmed into fixed letters. No model takes part, and nothing is stored."""

from __future__ import annotations

import re
from functools import cache
from pathlib import Path
from string import Template
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.redact import hide_secrets
from app.texts import MORE, Language

TEMPLATES = Path(__file__).resolve().parent.parent / "templates"
BLANK = "______________"  # to be filled in by hand

Line = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120, pattern=r"^[^\r\n]*$")]
Proof = Literal["payment", "messages", "calls", "statement"]

PROOF: dict[Proof, dict[Language, str]] = {
    "payment": {"en": "Payment screenshot", "hi": "भुगतान का स्क्रीनशॉट", "gu": "ચુકવણીનો સ્ક્રીનશૉટ"},
    "messages": {"en": "Messages or chat", "hi": "संदेश या चैट", "gu": "સંદેશ કે ચેટ"},
    "calls": {"en": "Call record", "hi": "कॉल का रिकॉर्ड", "gu": "કૉલનો રેકોર્ડ"},
    "statement": {"en": "Bank statement", "hi": "बैंक स्टेटमेंट", "gu": "બેંક સ્ટેટમેન્ટ"},
}
for _lang, _words in MORE.items():
    for _proof, _names in PROOF.items():
        _names[_lang] = _words["proof"][_proof]


class Details(BaseModel):
    """What the user typed or confirmed. A missing value stays blank."""

    name: Line = ""
    mobile: Line = ""
    email: Line = ""
    state: Line = ""
    dob: Line = ""
    bank: Line = ""
    amount: Line = ""
    when: Line = ""
    utr: Line = ""
    scammer_phone: Line = ""
    scammer_upi: Line = ""
    story: Annotated[str, StringConstraints(strip_whitespace=True, max_length=4000)] = ""
    proof: list[Proof] = Field(default=[], max_length=len(PROOF))


class Letters(BaseModel):
    police: str
    bank: str


@cache
def _template(name: str, lang: Language) -> Template:
    return Template((TEMPLATES / f"{name}.{lang}.txt").read_text(encoding="utf-8"))


def write_letters(details: Details, lang: Language) -> Letters:
    values = {name: value or BLANK for name, value in details.model_dump(exclude={"proof"}).items()}
    if details.amount:
        values["amount"] = "₹" + re.sub(r"^(?:₹|rs\.?|inr)\s*", "", details.amount, flags=re.IGNORECASE)
    values["story"] = hide_secrets(details.story) or BLANK
    chosen = [f"- {PROOF[proof][lang]}" for proof in PROOF if proof in details.proof]
    values["proof"] = "\n".join(chosen) or BLANK
    # Every value goes in exactly as confirmed, in one pass, so text inside a value cannot act as a template.
    return Letters(
        police=_template("police", lang).substitute(values), bank=_template("bank", lang).substitute(values)
    )
