# How a scam is decided

1. Turn the input into text (Saaras for voice, Sarvam Vision for screenshots).
2. `sarvam-105b-conversations` answers fixed yes/no questions about warning signs and returns JSON with an exact quote for each "yes".
3. Our code drops any sign whose quote is not in the input. `asks_secret` also needs a word such as OTP, PIN or card in it.
4. Our code decides the result from the table below.
5. The matching scam rule supplies the advice, which is shown and spoken.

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

Run `venv/bin/python -m scripts.score`. Result on 25 Dec 2026, all messages written by us, in Hindi, Gujarati, English
and Hindi in English letters:

| Messages | Count | Looks like a scam | Not sure | No signs found |
|---|---|---|---|---|
| Scams | 29 | 26 | 3 | **0 missed** |
| Genuine | 26 | **0 false alarms** | 0 | 26 |

Read these numbers with care:

- We wrote the messages ourselves and changed the signs after seeing some results. Real messages will be harder.
- On the 8 scams in `fresh_messages.json`, seen for the first time, 7 were called scams and 1 was "Not sure".
- The model varies a little between runs, so one or two results can move between "scam" and "Not sure".
- The result can be right while one of the listed reasons does not fit well.

## What it cannot know

Who owns a number or UPI ID, whether a caller is really from the bank, brand-new tricks, or details the user leaves out.
