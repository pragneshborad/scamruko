# How a scam is decided

1. Turn the input into text (Saaras for voice, Sarvam Vision for screenshots).
2. `sarvam-105b-conversations` answers fixed yes/no questions about warning signs and returns JSON with an exact quote for each "yes".
3. Our code drops any sign whose quote is not in the input.
4. Our code decides the result from the table below.
5. The matching scam rule supplies the advice, which is shown and spoken.

## Warning signs

| ID | Sign | Strength |
|---|---|---|
| `asks_secret` | Asks for an OTP, PIN, CVV or password | very strong |
| `pay_to_receive` | Scan a QR or enter a PIN to receive money | very strong |
| `fake_authority_payment` | "Police", "CBI" or similar demands money on a call | very strong |
| `screen_share` | Asks to install a screen-sharing app | very strong |
| `pay_to_keep` | Demands money to update KYC or keep an account, SIM or service running | strong |
| `advance_fee` | Fee first for a job, loan or prize | strong |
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

`data/scam_rules.json` will hold about 15 scams: name, signs, truth, what to do now, official source link.
Every rule needs a real source (I4C, RBI, 1930, or similar) that has been opened and read.

Planned: fake KYC, digital arrest, electricity cut-off, fake job, courier parcel, lottery, loan app,
QR to receive money, screen sharing, fake customer care, investment group, family emergency, fake refund,
SIM or number blocking, fake online seller.

## Testing

`data/test_messages.json`: 15 scams and 15 genuine messages. Report two numbers separately:

- Missed scams (more dangerous)
- False alarms

## What it cannot know

Who owns a number or UPI ID, whether a caller is really from the bank, brand-new tricks, or details the user leaves out.
