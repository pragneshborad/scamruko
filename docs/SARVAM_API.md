# Sarvam API facts

Read from docs.sarvam.ai on 24 Dec 2026. All four APIs tested with our key on 25 Dec 2026, a few calls each:

- Chat (`sarvam-105b-conversations`): 0.3 to 0.6 s per check. Use this model, not plain `sarvam-105b`.
- Speech to text: 0.8 to 1.0 s for a 5-second clip.
- Text to speech (Flash): 0.4 to 1.0 s for a short line.
- Screenshot reading (Extract, basic): 2.8 to 4.1 s, including waiting for the job.
- Extract gives a missing field as `null` with confidence 1, so test for `null` and not for low confidence.
- Speak UPI IDs, UTRs and amounts with Flash only. Remove emotion tags before sending text to Flash.

Page index: https://docs.sarvam.ai/llms.txt

Base URL `https://api.sarvam.ai`, header `api-subscription-key`.

| Job | Model | Endpoint | Pay-as-you-go price |
|---|---|---|---|
| Speech to text | `saaras:v4` | `POST /speech-to-text` (form, up to 30 s) | ₹0.49 per minute |
| Explain and find signs | `sarvam-105b-conversations` (text only) | `POST /v1/chat/completions` | ₹10 in / ₹25 out per 1M tokens |
| Text to speech | `bulbul:v4-flash` | `POST /text-to-speech` | ₹2 per 1,000 characters |
| Read a screenshot | `sarvam-vision-v1` | `POST /doc-ai/v1/job/extract` | ₹1 per page (basic) |

The 105B price is introductory "through the end of 2026". 1 credit = ₹1 is implied by the docs, not stated.

## Speech

- Speech to text covers 22 Indian languages plus English, with a `codemix` mode for mixed speech.
- Text to speech covers 11 languages, including `hi-IN`, `gu-IN` and `en-IN`. REST limit 2,500 characters.
- Always set `model`; text to speech uses `bulbul:v3` when it is missing.
- Example voice in the docs: `simran_en_customer`.
- Sarvam's latest TTS model (hackathon preview) speaks our fixed expressive lines. Its name is private: it lives only in
  `.env` as `SARVAM_EXPRESSIVE_TTS_MODEL`. Clips are made in advance, because access ends on 30 Dec.

## Screenshots (Extract)

- Always a job: submit, poll `GET /doc-ai/v1/job/{id}/status`, then `GET /doc-ai/v1/job/{id}/results`.
- Sarvam keeps the file and the result for 45 days by default. Only enterprise plans can change this.
- Accepts JPG, PNG, PDF, TIFF. HEIC is not listed, so convert it first.
- Send `file`, `schema` (a JSON string), `language`, and `mode` (`basic` or `advanced`).
- Returns a `confidence` and a location box for each field. Missing fields come back as `null`.
- Measure the real waiting time on Day 1. If too slow, try `gemma4`, a chat model that accepts base64 images.

## Limits (requests per minute, pay-as-you-go)

Speech to text 150, text to speech 150, `sarvam-105b` 60, Extract 30.
Out of credits returns 402, rate limit returns 429.
