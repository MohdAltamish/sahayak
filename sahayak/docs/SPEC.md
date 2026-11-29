# Sahayak: Product Spec (Round 2)

Track: Healthcare access. Deadline: 30 Nov 2026, 11:59 pm IST. One submission only.

## 1. Problem

ASHA workers, India's village health volunteers, record every home visit twice: first on paper, then in government apps in a language that is not their own. They do this at night after a full day of fieldwork. Entries come late, wrong or never. Danger signs, like high blood pressure in pregnancy, sit unnoticed in a register for days.

## 2. Users

| User | Need |
|---|---|
| ASHA worker (primary) | Log a visit by speaking, in her language, hands-free |
| ANM / supervisor (secondary) | See flagged cases from today, in one list |

Scale: roughly 10 lakh ASHA workers in India (verify the figure before putting it in the deck).

## 3. Core flow (the one thing that must work end to end)

1. Tap mic. App says "Boliye" and listens.
2. She speaks one visit in Hindi, Marathi or Tamil, mixed with English words.
3. App extracts: patient name, age or pregnancy month, symptoms, readings (BP, weight, temperature, sugar), medicines given, next visit.
4. Danger rules run as plain code.
5. App reads back a one-line summary. She says "haan" or corrects one field.
6. Visit saves to the device. A danger case shows a red alert and speaks the warning.

Target: one visit in under 30 seconds.

## 4. Scope

In scope:
- Voice capture and read-back in 3 languages
- Rule-based extraction that works with no keys
- Danger rules in code
- Offline save (IndexedDB) and a mock sync
- Today's visits list with flagged cases on top
- Typed-text fallback and sample phrases so judges can test without a microphone

Out of scope (say so in the deck, do not build):
- Real government system integration
- Login, multi-user accounts
- Diagnosis or treatment advice
- Audio storage

## 5. Requirements

Functional
- F1. Works in Hindi, Marathi, Tamil; accepts mid-sentence English.
- F2. Never saves a value she did not confirm.
- F3. Correcting one field changes only that field.
- F4. Danger rules are deterministic code, not model output.
- F5. Works offline after first load.
- F6. Low-confidence speech is never guessed; app asks again.

Non-functional
- N1. Starts with `docker compose up` and no secrets.
- N2. Main screen at `http://localhost:3000`.
- N3. Large touch targets, high contrast, usable one-handed.
- N4. Own code, 300+ lines, written during the hackathon.

## 6. Success metrics (pilot)

- Daily record time under 15 minutes
- 90% of visits logged same day
- 80% of danger flags lead to a recorded referral in 24 hours
- 95% accuracy on names and readings, checked on 100 samples

## 7. Submission checklist

See `SUBMISSION.md`.

## 8. Open questions

- Which speech engine for production: on-device, self-hosted Whisper, or a cloud API?
- Who clinically reviews the danger rules?
- Does the target state health department allow this to sit beside its existing app?
