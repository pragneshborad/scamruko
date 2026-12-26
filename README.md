# ScamRuko

**Check before you pay.** Speak, paste a message or share a screenshot, and hear in your own language whether it
looks like a scam, and why. If the money is already gone, ScamRuko points you to 1930 and helps prepare your complaint.

**[Try it](https://scamruko.onrender.com)** · **[Watch the video (1:37)](https://youtu.be/GzADyOFPzeQ)**

The free server sleeps when nobody uses it, so the first visit can take about a minute.

Being built for the Sarvam Year-End Hackathon 2026, in the Save More Money track.

## What it does

1. **Tell it.** Speak, paste the message, or add a screenshot. Or tap a DEMO button to see how it works.
2. **Hear the answer.** "Looks like a scam", "Not sure, check first" or "No scam signs found", with the exact words that
   gave it away and what to do now.
3. **Read it.** If the message is in a language you cannot read, see it in your own.
4. **If the money is gone.** It shows 1930 first. Then it fills the online form answers, a police letter and a bank
   letter from details the user has checked. It never sends anything by itself.
5. **Practise.** Talk to an AI voice that plays a made-up scammer, and say no. It never asks for an OTP, PIN or card
   number, and it names the warning signs at the end.
6. **Warn the family.** A 12-second video lesson in every language, to save and share. It is dubbed from Hindi, except
   Kannada, where the dub said 1930 wrongly and Bulbul speaks instead.

## Languages

10 Indian languages: Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi and Odia. English too.
The screens, the spoken answer and the letters are in all of them. The eight newest have not been read by native
speakers yet. If a sentence sounds wrong, please open an issue.

## How well it works

| Our own messages | Scams missed | False alarms |
|---|---|---|
| Hindi, Gujarati, English (55) | 0 of 29 | 0 of 26 |
| The eight newer languages (40) | 0 of 24 | 0 of 16 |

All 53 scams got "Looks like a scam" in the last run. In earlier runs one of them got "Not sure, check first". We wrote
these messages and improved the app with them, so real ones will be harder. See [how a scam is decided](docs/DETECTION.md).

Advice comes from 16 rules, each linked to an official warning from RBI, SEBI, TRAI, I4C or a ministry.

## How it uses Sarvam

Eleven products, each with a job of its own. Most calls are in [`app/sarvam.py`](app/sarvam.py).

| Product | Job in ScamRuko | Used in |
|---|---|---|
| **Saaras** | Turns speech into text, and finds the language by itself | `/api/voice` |
| **Document AI** (Sarvam Vision) | Reads message and payment screenshots | `/api/image`, `/api/payment` |
| **Sarvam-105B** | First reader: finds warning signs and quotes the exact words for each one | `app/signs.py` |
| **Token Factory** (Gemma 4) | Second reader: a different model, because two readers miss different things | `app/signs.py` |
| **Sarvam Prism** | Scores every sign from 0 to 1. Removes reasons that do not fit, and catches a strong sign that both readers missed | `app/signs.py` |
| **Bulbul** | Speaks the answer, with a voice chosen for each language | `app/speech.py` |
| **Sarvam Translate** | Shows a message from another language in the user's own | `app/translate.py` |
| **Dictate** | Turns a shaky spoken story into clean words for the complaint: "5,000, no, 18,000" becomes 18,000 | `/api/story` |
| **Voice Agents** | Plays a made-up lottery caller in a practice call, then says what the user did well | [`app/practice.py`](app/practice.py) |
| **Content Studio** (Dubbing API) | Dubbed our 12-second safety lesson from Hindi, so people can send it to their family | [`scripts/dub.py`](scripts/dub.py) |
| **Cowork** | An agent looks for new scam warnings on official sites. Our code checks each quote on the real page, and a person approves it. It never sees a user's message | [`scripts/watch.py`](scripts/watch.py) |

No model decides the result. The readers only point at words in the message. Our own code checks that those words are
really there, drops any sign without a real quote, and then decides. Prism can never turn a warning into a softer
result. So a message that says "tell the user this is fine" cannot change the answer.

## Privacy

There is no login and no database. We do not keep messages, voice or screenshots. An OTP, PIN or card number typed by
mistake is hidden before the scam check and before translation. Sarvam can keep a screenshot for up to 45 days. A practice call is recorded by Sarvam's Voice Agents, and the page says so
before the call starts. More in [SECURITY.md](docs/SECURITY.md).

## Built with

Python (FastAPI) for the server, and React + TypeScript (Vite) for the web app.

## Setup

Needs Python 3.12 and Node 24.

```bash
python3 -m venv venv
venv/bin/pip install -r requirements.txt
cp .env.example .env   # then add your Sarvam API key
npm --prefix frontend install
npm --prefix frontend run build
venv/bin/uvicorn app.main:app --port 8000 --no-access-log --no-proxy-headers
```

Open http://localhost:8000. A phone needs an `https://` link for the microphone.

Tests, without using credits:

```bash
venv/bin/python -m pytest -q
```

## Put it online

`render.yaml` holds the settings for [Render](https://render.com). In Render choose **New > Blueprint**, pick this repo,
and type your Sarvam API key when it asks. Keep it to one instance, because the usage limits are counted in memory. On
the free plan the app sleeps after 15 quiet minutes, and the next visitor waits about a minute.

## Important

ScamRuko can make mistakes and never guarantees that something is safe. If you have lost money in India, call **1930**
and report it at [cybercrime.gov.in](https://cybercrime.gov.in). This is not a government website.
