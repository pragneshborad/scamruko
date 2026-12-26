# Sarvam API facts

Read from docs.sarvam.ai on 24 Dec 2026. The first four APIs, tested with our key on 25 Dec 2026, a few calls each:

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
| Second reader (Token Factory) | `gemma4` | `POST /v2/chat/completions` | ₹35 in / ₹90 out per 1M tokens |
| Score yes/no questions | `sarvam-prism` | `POST /v2/systemone` | ₹4 per 1M input tokens |
| Speech to finished text | Dictate | `POST /v2/dictate` (form, up to 30 s) | ₹0.50 per minute |
| Translate | `sarvam-translate:v1` | `POST /translate` | ₹2 per 1,000 characters |
| Find the language | none to choose | `POST /text-lid` | ₹0.35 per 1,000 characters |
| Same language, other letters | none to choose | `POST /transliterate` | ₹2 per 1,000 characters |
| Dub a video | Content Studio | `POST /dubbing/jobs`, then upload, start, wait | ₹40 per minute for each language |

Voice Agents: ₹3.50 per started minute. It needs its own key, made under Voice Agents > Settings; the normal API key is
refused. `GET https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{app}/url` gives a one-time
`wss://apps.sarvam.ai` link, and the browser talks to that. The call fails if the agent has no committed version.

A 12-second video took about 1 minute to dub into 2 languages, and about 2 minutes into 9. Dubbing calls Odia `or-IN`. The
helpline number 1930 came out wrong in Kannada, and in one of three Gujarati dubs, so always listen to numbers.

The second reader, Prism, Dictate and translation, tested on 25 Dec 2026:

- Of four open models, `gemma4` was the quickest (0.6 to 1.0 s) with the same signs as the others on three messages.
- Prism answers ten questions in about 0.4 s.
- Dictate keeps the corrected amount when someone says "5,000, no, 18,000", and keeps both when there were two payments.
- `sarvam-translate:v1` kept "send money now" and "registration fee". `mayura:v1` lost them. Sarvam Translate refuses the
  same language on both sides (HTTP 400), so Hindi typed in English letters goes to `/transliterate`.

Cowork agents, tested on 26 Dec 2026: `GET https://chat.sarvamclaw.sarvam.ai/v2/agents` with the normal key lists them, but only
without the `X-Panja-Origin: managed_agents` header that the docs show. One search took about 36 s, page checks included.

The 105B price is introductory "through the end of 2026". 1 credit = ₹1 is implied by the docs, not stated.

## Speech

- Speech to text covers 22 Indian languages plus English, with a `codemix` mode for mixed speech.
- Text to speech covers 11 languages, including `hi-IN`, `gu-IN` and `en-IN`. REST limit 2,500 characters.
- Odia is `od-IN` in the speech API, not `or-IN`.
- In Kannada, "1930" with the ending joined on (`1930ಕ್ಕೆ`) was heard back as 1900. "1930 ನಂಬರ್‌ಗೆ" was heard correctly.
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
