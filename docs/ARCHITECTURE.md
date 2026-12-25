# Architecture

**One rule shapes everything: AI finds the warning signs, our code decides, and the user always sees why.**

```mermaid
flowchart TD
    User([User]) --> Web[React web app]
    Web -->|https| API[FastAPI server]
    API --> Limits[Usage and size limits]
    Limits -->|voice| STT[Saaras: speech to text]
    Limits -->|screenshot| Vision[Sarvam Vision: read the image]
    Limits -->|typed text| Text[Plain text]
    STT --> Text
    Vision --> Text
    Text --> LLM[Sarvam-105B: find warning signs, two readings]
    Rules[(scam_rules.json)] --> LLM
    LLM --> Quotes[Our code: is each quote really in the text?]
    Quotes --> Decide[Our code: decide the result]
    Decide --> Answer[Result, reasons, advice]
    Answer --> TTS[Bulbul: speak the answer]
    TTS --> Web
```

## Parts

| Part | File | Job | Status |
|---|---|---|---|
| Web server | `app/main.py` | API: `voice`, `image`, `check`, `speak`. Serves the built web app | Built |
| Guard | `app/guard.py` | Only our page, request size, security headers | Built |
| File checks | `app/media.py` | Accepts only short WAV, and PNG or JPG | Built |
| Hide secrets | `app/redact.py` | Hides OTP, PIN, CVV and card numbers | Built |
| Voice answers | `app/speech.py` | Speaks our fixed sentences, buys each one once | Built |
| Sarvam calls | `app/sarvam.py` | The only place that uses the key | Built |
| Find signs | `app/signs.py` | Asks the model twice, checks its answer | Built |
| Decide | `app/decide.py` | Checks quotes, applies the decision table | Built |
| Words | `app/texts.py` | Fixed sentences in three languages | Built |
| Scam rules | `data/scam_rules.json` | Known scams and what to do | 16, each with an official source |
| Limits | `app/limits.py` | Protects the credits | Built |
| Find details | `app/facts.py` | Copies amount, UTR, UPI ID from the story or screenshot | Built |
| Complaint | `app/complaint.py`, `templates/` | Fills the letters from confirmed details | Built |
| Web app | `frontend/` | React screens, microphone, photo upload | Built: Home, Result, After a loss |

## Checking a message

1. Voice or a screenshot becomes text. Typed text goes straight on.
2. The model reads the text twice at the same time and lists warning signs, each with an exact quote.
3. Our code removes any sign whose quote is not in the text.
4. Our code picks the result: looks like a scam, not sure, or no scam signs found.
5. The app shows the reasons and advice, and speaks them.

If any step fails, the user is told that the check could not be completed.

## After money is lost

1. **Call 1930** is shown first.
2. The payment screenshot gives the amount, date, UTR and UPI ID.
3. The user tells the story by voice, and is asked only for what is missing.
4. The user confirms every value.
5. Our code puts the values into the complaint draft and bank letter. The user files them.

## Choices

- **No database or login.** Nothing personal is kept by us, and there is nothing to sign up for.
- **Two voices.** Fixed lines, such as the main warning, are recorded in advance with Sarvam's latest TTS model. Live
  sentences use Bulbul Flash, which is fast and spells UPI IDs reliably in our tests.
- **One container** will serve both the API and the web app, so there is one link.

Security is covered in [SECURITY.md](SECURITY.md), and the decision table in [DETECTION.md](DETECTION.md).
