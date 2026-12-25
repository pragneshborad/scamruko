# Ruko

**Check before you pay.** Speak, paste a message or share a screenshot, and hear in your own language whether it
looks like a scam, and why. If the money is already gone, Ruko points you to 1930 and helps prepare your complaint.

Being built for the Sarvam Year-End Hackathon 2026, in the Save More Money track.

> Status: the scam check works by voice, text and screenshot. The complaint help is not built yet.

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

## Important

Ruko can make mistakes and never guarantees that something is safe. If you have lost money in India, call **1930**
and report it at [cybercrime.gov.in](https://cybercrime.gov.in). This is not a government website.
