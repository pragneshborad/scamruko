# ScamRuko

**Check before you pay.** Speak, paste a message or share a screenshot, and hear in your own language whether it
looks like a scam, and why. If the money is already gone, ScamRuko points you to 1930 and helps prepare your complaint.

Being built for the Sarvam Year-End Hackathon 2026, in the Save More Money track.

> Status: the scam check works by voice, text and screenshot. After a loss, it shows 1930 first, then fills a police
> letter and a bank letter from details the user has checked.

## How well it works

On our own 55 test messages: 0 of 29 scams missed (26 "looks like a scam", 3 "not sure") and 0 false alarms on 26
genuine messages. We wrote these messages, so real ones will be harder. See [how a scam is decided](docs/DETECTION.md).

Advice comes from 16 rules, each linked to an official warning from RBI, SEBI, TRAI, I4C or a ministry.

## Sarvam products

- **Saaras** for speech to text
- **Sarvam Vision** for reading screenshots
- **Sarvam-105B** for finding warning signs
- **Bulbul** for spoken answers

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

## Put it online

`render.yaml` holds the settings for [Render](https://render.com). In Render choose **New > Blueprint**, pick this repo,
and type your Sarvam API key when it asks. Keep it to one instance, because the usage limits are counted in memory. On
the free plan the app sleeps after 15 quiet minutes, and the next visitor waits about a minute.

## Important

ScamRuko can make mistakes and never guarantees that something is safe. If you have lost money in India, call **1930**
and report it at [cybercrime.gov.in](https://cybercrime.gov.in). This is not a government website.
