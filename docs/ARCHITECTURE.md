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
    Text --> LLM[Sarvam-105B: find warning signs]
    Text --> Second[Gemma 4 on Token Factory: find warning signs too]
    Text --> Prism[Sarvam Prism: score every sign]
    Rules[(scam_rules.json)] --> LLM
    Rules --> Second
    LLM --> Quotes[Our code: is each quote really in the text?]
    Second --> Quotes
    Quotes --> Decide[Our code: decide the result]
    Prism --> Decide
    Decide --> Answer[Result, reasons, advice]
    Answer --> TTS[Bulbul: speak the answer]
    TTS --> Web
    Answer -->|message in another language| Translate[Sarvam Translate: show it in the user's language]
    Translate --> Web
    Limits -->|spoken story after a loss| Dictate[Dictate: clean words for the complaint]
    Dictate --> Web
```

## Parts

| Part | File | Job | Status |
|---|---|---|---|
| Web server | `app/main.py` | API: `voice`, `image`, `check`, `speak`, `translate`, `story`, `payment`, `facts`, `details`, `ask`, `letters`. Serves the built web app | Built |
| Guard | `app/guard.py` | Only our page, request size, security headers | Built |
| File checks | `app/media.py` | Accepts only short WAV, and PNG or JPG | Built |
| Hide secrets | `app/redact.py` | Hides OTP, PIN, CVV and card numbers | Built |
| Voice answers | `app/speech.py` | Speaks our fixed sentences, buys each one once | Built |
| Sarvam calls | `app/sarvam.py` | The only place that uses the key | Built |
| Find signs | `app/signs.py` | Asks two models and Prism, checks their answers | Built |
| Translate | `app/translate.py` | Shows a message in the user's language. The check uses the original | Built |
| First page | `Home.tsx`, `RoadView.tsx`, `road.js` and `roadEffects.js` (Three.js), `tour.ts` | A 3D road that shows how a scam works as you scroll, with grass, rough surfaces, wet patches that mirror the scene, street lamps that glow, light beams and film colours. Phones get no mirror and no glow, and a slow device drops them by itself. Loaded after the checker, and skipped on data saver and weak phones. With "less movement" on, it stands still | Built |
| Family lesson | `scripts/dub.py`, `frontend/public/lesson/` | A 12-second video, dubbed once and then served as files | Built |
| Scam news watcher | `scripts/watch.py`, Sarvam Cowork | Run by hand on our computer: finds new official warnings, checks them, waits for a person | Built, not shown in the app |
| Practice call | `app/practice.py`, `frontend/src/Practice.tsx` | A made-up scammer to say no to. The server fetches a one-time link, the browser talks to Sarvam | Built |
| Decide | `app/decide.py` | Checks quotes, applies the decision table | Built |
| Words | `app/texts.py`, `data/languages/` | Fixed sentences in 10 Indian languages and English | Built |
| Scam rules | `data/scam_rules.json` | Known scams and what to do | 16, each with an official source |
| Limits | `app/limits.py` | Protects the credits | Built |
| Find details | `app/facts.py` | Copies amount, UTR, UPI ID from the story or screenshot | Built |
| Form by voice | `app/spoken.py` | Sarvam-105B points at the name, mobile, email, bank and payment in the spoken words. Our code keeps a value only if it was really said and fits its box | Built |
| Ask one by one | `AskMe.tsx`, `data/questions.json`, `/api/ask` | Asks aloud for each empty box, listens until the user stops, reads the answer back and goes on. Page and server use the same questions file | Built |
| Complaint | `app/complaint.py`, `templates/` | Fills the letters from confirmed details. The browser itself makes the PDF files (`frontend/src/pdf.ts`), so nothing is sent for that | Built |
| Web app | `frontend/` | React screens, microphone, photo upload | Built: Home, Result, After a loss |

## Checking a message

1. Voice or a screenshot becomes text. Typed text goes straight on.
2. Two models read the text at the same time and list warning signs, each with an exact quote. Prism scores every sign.
3. Our code removes any sign whose quote is not in the text, and reasons that Prism finds very unlikely.
4. Our code picks the result: looks like a scam, not sure, or no scam signs found.
5. The app shows the reasons and advice, and speaks them.

If Gemma fails, Sarvam-105B reads twice. If Prism fails, the check goes on without it. If any other step fails, the user
is told that the check could not be completed.

## After money is lost

1. **Call 1930** is shown first.
2. The payment screenshot gives the amount, date, UTR and UPI ID.
3. The user tells the story by voice, with their name, mobile, email and bank if they like. They can speak again to add
   more. Unclear values stay blank: two different amounts, or an email that was not spelled out.
4. The user confirms every value.
5. Our code puts the values into the complaint draft and bank letter. The user files them.

## Choices

- **No database or login.** Nothing personal is kept by us, and there is nothing to sign up for.
- **Two voices.** Fixed lines, such as the main warning, are recorded in advance with Sarvam's latest TTS model. Live
  sentences use Bulbul Flash, which is fast and spells UPI IDs reliably in our tests.
- **One container** will serve both the API and the web app, so there is one link.

Security is covered in [SECURITY.md](SECURITY.md), and the decision table in [DETECTION.md](DETECTION.md).
