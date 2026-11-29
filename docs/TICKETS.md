# Build Tickets

Ordered thin slices. Each ticket leaves the app working. Time budget: about one day, so cut from the bottom if needed. Tickets 1 to 7 are the minimum to submit.

Legend: `blocked by` shows order.

## 1. Skeleton and Docker (blocked by: none)
Static app, one screen with a mic button, Dockerfile, docker-compose.yml on port 3000, .env.example, .gitignore, README with run steps.
Done when: `docker compose up` on a clean machine with no `.env` shows the main screen.

## 2. Typed pipeline end to end (blocked by: 1)
Typed input -> RuleExtractor -> read-back text -> confirm -> save. Use the Sunita Devi sentence.
Done when: typing the example produces the right draft on screen.

## 3. Danger rules (blocked by: 2)
Pure functions plus tests for all five rule groups. Red alert screen.
Done when: example triggers the alert; a normal visit does not.

## 4. Voice in and out (blocked by: 2)
WebSpeechInput with language hint, live transcript, confidence check, 2-second silence. speechSynthesis read-back.
Done when: speaking the example in Hindi works in Chrome.

## 5. Confirm and correct (blocked by: 4)
"Haan", "nahi", and single-field correction by voice and by tap.
Done when: "nahi, BP 140 by 90" changes only the BP.

## 6. Offline store and visits list (blocked by: 2)
IndexedDB, Today's visits, flagged cases on top, Synced / Waiting badge, mock sync.
Done when: a visit saved in airplane mode shows "Waiting", then "Synced".

## 7. Marathi and Tamil (blocked by: 4)
Dictionary and spoken lines for both languages.
Done when: a normal Marathi and a Tamil visit extract correctly.

## 8. Noise handling (blocked by: 4)
Retry twice, then tap fallback for the missing field.
Done when: mumbled input never saves.

## 9. Optional LLM extractor (blocked by: 2)
Only active if `LLM_API_KEY` is set; otherwise show "key not set".
Done when: app starts and works with no key.

## 10. PWA and polish (blocked by: 6)
Manifest, service worker, large touch targets, contrast pass, "clear all data".
Done when: installs on Android Chrome and loads offline.

## 11. Security and code review (blocked by: 1 to 10)
Run through SAFETY.md table; check no secrets, no innerHTML, tests pass.

## 12. Submission assets (blocked by: 11)
Demo video, deck PDF, public repo, optional live link. See `SUBMISSION.md`.
