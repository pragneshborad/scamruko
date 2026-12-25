# Plan

## Hackathon facts (read from the official pages on 24 Dec 2026)

- Build window: 12 AM IST 25 Dec to 12 AM IST 30 Dec 2026. **29 Dec is the last full day.**
- Judges' review is 90% of the score, the leaderboard is 10%.
- Leaderboard points: progress updates, Sarvam products used in public code, days with commits, social posts, product feedback.
- Solo or a team of up to 4. One main track; a team can win one track.
- The final submission form is shared on Discord before 30 Dec.

Still to confirm:

- [ ] Registration. Luma showed "Registration Closed" while Sarvam's page showed it open.
- [ ] Discord `#rules`: existing code, AI coding tools, non-Sarvam services.
- [x] Preview voice: our key has access until the hackathon ends on 30 Dec. We may share the project, but in
      code, docs and posts it is only ever called "Sarvam's latest TTS model".

## Who it is for

Parents and older relatives who get a strange call, SMS or QR code, cannot type well, and need one clear
answer in their own language. Their children save the link on the phone for them.

## Scope

Must have:

1. Check by voice, text or screenshot
2. Clear result with reasons, spoken aloud
3. Complaint draft, bank letter and Call 1930 button
4. Hindi, Gujarati, English. Added on 25 Dec: Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia
5. Three "try a sample" buttons: fake bank call, scam message, genuine message

Expressive voice (Sarvam's latest TTS model): only for fixed lines made in advance, such as the "Ruko!" warning and
the sample scam call. Everything else is spoken live by Bulbul v4 Flash.

Only if time is left: "Ask my family" sharing.

Not building: live call listening, mobile app, login, WhatsApp bot, automatic portal filing, Kaagaz.

## Schedule

| Day | Goal | Done when |
|---|---|---|
| 25 Dec | Voice, text and screenshot check | A fake KYC story gets a spoken warning |
| 26 Dec | Complaint draft and bank letter | One story + one screenshot = finished draft |
| 27 Dec | 15 scam rules, 3 languages, live link | It works on someone else's phone |
| 28 Dec | 30 test messages and 5 real people | Mistakes counted, worst ones fixed |
| 29 Dec | Video and submission, no new features | Submitted by evening |

If the complaint draft is not working by the night of 26 Dec, drop the bank letter and extra languages first.

## Complaint draft

The government complaint is an online form behind an OTP login. We do not fill it automatically. We produce:

1. **Portal helper:** each answer with a Copy button, in the portal's order
2. **Complaint letter** to print for the police station or cyber cell
3. **Bank letter** with the same details

Fields: name, mobile, email, state, date of birth, bank, amount, date and time, UTR, scammer's phone,
UPI ID or account, what happened, list of proof.

- [ ] Before 26 Dec: check the live portal's field names, order and character limits, without submitting.
      Our field list comes from an older manual.

## Two-minute demo

1. A teammate plays a fake bank caller asking for ₹18,000
2. The "victim" asks the app by voice; it warns them aloud and shows the reasons
3. "I already paid": Call 1930 appears, the screenshot fills the details, one question is asked, the draft is ready
4. The same warning plays in another language

Keep a recorded backup. Never call 1930 or submit a fake complaint.

## Pitch

"Police help after the crime. We help in the 60 seconds before it. And if the money is already gone,
we get the person to 1930 quickly, with the right details ready."

Figures to use, after re-checking the source:

- Reported cyber fraud losses in 2024: ₹22,845.73 crore (Lok Sabha answer, 22 July 2025)
- Over ₹11,158 crore saved through the reporting system as of 30 June 2026 (PIB release 2287039)
- New RBI customer liability rules reportedly start 1 Jan 2027. Confirm in RBI's own circular first.
