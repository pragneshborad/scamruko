# How a scam is decided

1. Turn the input into text (Saaras for voice, Sarvam Vision for screenshots).
2. Two different models read the text at the same time: `sarvam-105b-conversations`, and `gemma4` on Sarvam's Token
   Factory. Each answers fixed questions about warning signs and gives an exact quote for each "yes". If Gemma fails,
   Sarvam-105B reads a second time.
3. Our code drops any sign whose quote is not in the input. `asks_secret` also needs a word such as OTP, PIN or card in it.
4. Our code decides the result from the table below.
5. Sarvam Prism scores every sign from 0 to 1 in the same moment. It can do two things only:
   - Below 0.1, the reason is not shown, but only if the result stays the same without it.
   - From 0.8 for a strong or very strong sign, "No scam signs found" becomes "Not sure, check first".

   So Prism can add care but never take it away. If it fails, the check goes on without it.
6. The matching scam rule supplies the advice, which is shown and spoken.

Why Prism: for calls that claimed to be from a bank, a reader sometimes added "Real officers and banks do not demand money
on a call" as a reason, though nobody had acted as an officer. Prism gave those reasons 0.02 to 0.05.

## Warning signs

| ID | Sign | Strength |
|---|---|---|
| `asks_secret` | Asks for an OTP, PIN, CVV, card number or password | very strong |
| `pay_to_receive` | Scan a QR or enter a PIN to receive money | very strong |
| `fake_authority_payment` | "Police", "CBI" or similar demands money on a call | very strong |
| `screen_share` | Asks to install a screen-sharing app or an app file (APK) | very strong |
| `advance_fee` | Fee first for a job, loan, prize or refund | very strong |
| `sure_profit` | Promises certain profit from an investment | very strong |
| `pay_to_keep` | Demands money to update KYC or keep an account, SIM or service running | strong |
| `talks_to_checker` | The message gives orders to the app that checks it | strong |
| `fear_or_hurry` | Creates fear or hurry | weak |
| `unknown_contact` | Unknown number or strange link | weak |

A message that only *warns* about these ("never share your OTP") is not a request and must not count.

## Decision (starting rules, adjust after testing)

| Signs found | Result |
|---|---|
| Any very strong | Looks like a scam |
| Strong + weak, or two strong | Looks like a scam |
| One strong alone, or only weak | Not sure, check first |
| None | No scam signs found |

If the story lacks detail, ask one question first: "Did they ask for an OTP or money?"
If the API fails or returns invalid JSON, say the check could not be completed. Never show "No scam signs found".

## Scam rules file

`data/scam_rules.json` holds 16 scams: what it is, what to do now, and an official source. Each source (RBI, SEBI, TRAI,
I4C or another ministry through PIB) was opened and read on 25 Dec 2026, and `says` is an exact line from it.

One source is weaker: the electricity notice is about fake electricity KYC messages and app files. It does not describe
the "power will be cut tonight" message in those words.

## Testing

Run `venv/bin/python -m scripts.score`. Result on 27 Dec 2026, all messages written by us. The first two rows are in
Hindi, Gujarati, English and Hindi in English letters. The last two are in Marathi, Bengali, Tamil, Telugu, Kannada,
Malayalam, Punjabi and Odia (`language_messages.json`: 3 scams and 2 genuine messages for each).

| Messages | Count | Looks like a scam | Not sure | No signs found |
|---|---|---|---|---|
| Scams | 29 | 29 | 0 | **0 missed** |
| Genuine | 26 | **0 false alarms** | 0 | 26 |
| Scams, eight newer languages | 24 | 24 | 0 | **0 missed** |
| Genuine, eight newer languages | 16 | **0 false alarms** | 1 | 15 |

Read these numbers with care:

- Five messages for each newer language is a small test, and no native speaker has read them yet.
- We wrote the messages ourselves and changed the signs after seeing some results. Real messages will be harder.
- On the 8 scams in `fresh_messages.json`, seen for the first time, 7 were called scams and 1 was "Not sure".
- The models vary a little between runs, so one or two results can move between "scam" and "Not sure". A message from
  a "relative" with a new number (`family-hi`) was "Not sure" in earlier runs and "scam" in this one.
- Since 27 Dec, one reader is enough to say "too little detail", which gives "Not sure, check first". Before, "a man said he
  is from the bank and I sent ₹18,000" could end as "No scam signs found". The price: one genuine message is now "Not sure".
- The result can be right while one of the listed reasons does not fit well.

## What it cannot know

Who owns a number or UPI ID, whether a caller is really from the bank, brand-new tricks, or details the user leaves out.
