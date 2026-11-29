# Sahayak

**Speak the visit. Skip the paperwork.**

Sahayak is a voice-first visit logger and danger-sign checker for India's **ASHA workers**, the village health volunteers who visit 8 to 15 homes a day. After a home visit she speaks for about 30 seconds. Sahayak writes the record, reads it back, saves it only after she says yes, and shows a full-screen red alert if a danger sign is present.

Built for the **India Runs on Voice** hackathon (Scaler x Wispr Flow), Round 2, **Healthcare access** track.

> **Sahayak flags and refers. It never diagnoses and never advises treatment.** The danger rules are **not clinically validated** and must be reviewed by a doctor before any real use. See [Safety and privacy](#safety-and-privacy).

---

## Contents

1. [The problem](#the-problem)
2. [Quick start](#quick-start)
3. [Try it without a microphone](#try-it-without-a-microphone)
4. [Demo script](#demo-script)
5. [How a visit works](#how-a-visit-works)
6. [Features](#features)
7. [Danger rules](#danger-rules)
8. [Architecture](#architecture)
9. [Configuration](#configuration)
10. [API](#api)
11. [Tests](#tests)
12. [Safety and privacy](#safety-and-privacy)
13. [Status: what is verified and what is not](#status-what-is-verified-and-what-is-not)
14. [What is new in Round 2](#what-is-new-in-round-2)
15. [Mobile app (in progress)](#mobile-app-in-progress)
16. [Project layout](#project-layout)
17. [Docs](#docs)
18. [Not built](#not-built)
19. [Contributing, security and license](#contributing-security-and-license)

---

## The problem

An ASHA worker records every visit twice: on paper, then in government apps written in a language that is not her own. She does it at night, after a full day of fieldwork. Entries come late, wrong or never. A danger sign such as high blood pressure in pregnancy can sit in a register for days.

At the doorstep her hands are full (BP cuff, a baby, medicines), the network is patchy and it is noisy. She cannot type. So the microphone is the whole interface.

**Users:** ASHA workers (primary), and the ANM or supervisor who wants today's flagged cases in one list (secondary).
**Languages:** Hindi, Marathi, Tamil (the core three), plus Telugu and English, with English words mixed in mid-sentence ("BP", "iron tablet").

---

## Quick start

Sahayak starts and shows its main screen with **no `.env` file and no API keys** (keyless mode). Use **Google Chrome** (desktop or Android) for voice.

### Docker (one command)

The Docker files live in the `sahayak/` app folder, not the repository root.

```bash
git clone https://github.com/MohdAltamish/sahayak.git
cd sahayak/sahayak
docker compose up --build
```

Open **http://localhost:3000**. Port `3000:3000` serves the Sahayak app (not a default server page).

Check keyless mode:

```bash
curl http://localhost:3000/api/health
# {"llm":false,"stt":false}
```

### Without Docker (Node 22 or newer)

```bash
cd sahayak/sahayak
npm ci
npm run build
node server.mjs          # http://localhost:3000
```

`server.mjs` loads `.env.local` (or `.env`) automatically if one exists. Without one it still starts.

### Development server

```bash
cd sahayak/sahayak
npm ci
npm run dev              # Vite on http://localhost:5173
```

The Vite dev server does not mount the `/api/*` routes. For those, build and run `node server.mjs`. The app handles a missing API cleanly and falls back to offline mode.

### Supported browsers

| Browser | Voice | Notes |
|---|---|---|
| Chrome (desktop, Android) | Yes | Web Speech API: `hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `en-IN` |
| Safari, Firefox, others | No | Typed input appears automatically with a plain-language reason |

The microphone works on `localhost`. A deployed copy needs HTTPS.

---

## Try it without a microphone

Every flow can be tested by typing.

1. Open the app. On the home screen use the **typed box** and the **sample phrase chips** (Hindi "Sunita Devi" example, Marathi, Tamil, and a "Mumble" sample for the noise path).
2. On the read-back screen, say or tap **yes** to save, or use **Change** to correct one field.
3. Correct by typing too, for example `nahi, BP 140 by 90`.
4. If you have Wispr Flow installed, you can dictate straight into the typed box. It is a plain text field.

---

## Demo script

This is also the video script. The logic behind each step is covered by automated tests. **Real microphone behaviour has not been verified in this repository** (see [Status](#status-what-is-verified-and-what-is-not)).

1. **Hindi, danger case.** Say or type: *"Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di."* Expect the read-back, a red alert and the spoken warning.
2. **Correct the BP.** Say *"Nahi, BP 140 by 90."* Only the BP changes, and the line is read again. Then say *"Haan"* to save.
3. **Marathi, normal visit.** Expect a read-back and no alert.
4. **Airplane mode.** Save a visit offline. The badge shows **Waiting for network**, then **Synced** when the connection returns.
5. **Mumbled input.** Expect *"Awaaz saaf nahi aayi. Phir se boliye."* and nothing saved. After two failed tries a **Tap to repeat** form appears.

---

## How a visit works

```
tap mic ──> "Boliye" ──> she speaks one visit, in any order
                              │
                              ▼
        speech ─> transcript + confidence
                              │  low or empty? say "not heard", retry twice,
                              │  then tap fallback (nothing is guessed)
                              ▼
        NumberParser + HealthDictionary normalise ("dedh sau" -> 150)
                              ▼
        Extractor -> draft  (name, age or month, symptoms, readings,
                              medicines given, next visit)
                              ▼
        Danger rules (plain code) run on the draft
                              ▼
        Read-back: "Sunita Devi, 8 mahine, BP 150 by 100 ... Sahi hai?"
                              │
              ┌───────────────┴────────────────┐
         "haan" / tick                  "nahi, BP 140 by 90"
              │                          changes ONLY that field,
              ▼                          then reads back again
   save confirmed visit (IndexedDB)
              ▼
   flagged? red full-screen alert + spoken warning
              ▼
   next visit missing? ask once "Agli visit kab hai?"
              ▼
   "Likh liya." -> back to home        target: under 30 seconds
```

Rules that never bend:

- **Nothing is saved without a yes**, spoken or tapped.
- **Fields she did not say stay empty.** Nothing is guessed.
- **Patient names are never autocorrected.** They are read back for correction.
- **Correcting one field changes only that field.**
- **The mic does not listen while the app is speaking.**

---

## Features

**Voice core**
- Hands-free loop: speak, read-back, confirm or correct, save, next-visit question.
- Spoken output in the chosen language (browser `speechSynthesis`, slow rate). If no voice exists for a language, the text is shown large and a tone plays.
- Language is a hint, not a lock. Switching mid-sentence works. Say *"bhasha badlo"* to switch the voice at once.
- Noise handling: speech-engine confidence, a 2 second silence rule, two retries, then a tap fallback for the missing field only.

**Extraction (works offline, no key)**
- Spoken numbers: "dedh sau" = 150, "dhai" = 2.5, "ek sau chalis" = 140, "aath mahine" = 8 months, digits said one by one.
- A health dictionary with Roman and native-script words in five languages (for example bukhar, sar dard, khoon, saans, daura, TT).
- Visit type is inferred from what she says (pregnancy, newborn, after delivery, child). If it is unknown, the safety check fails safe.
- Optional LLM extraction when a key is set. The app merges it in without overwriting names and without letting the model decide danger flags.

**Records and sync**
- Confirmed visits are saved to IndexedDB immediately, so the app works offline.
- Today's visits list with flagged cases on top, a sync badge on every row, and a **Clear all data** action.
- Mock sync to `/api/sync` with a **Waiting for network** or **Synced** badge.

**Around the core** (carried over from the earlier baseline, see [What is new](#what-is-new-in-round-2))
- People and household records, a visit planner, a monthly report, and a supervisor view.
- An **Ask** screen with chat (answers only from a small built-in guideline knowledge base and refuses dose or medicine questions), a live voice call mode, and audio file transcription. Live voice and transcription use your server keys when set.
- Optional sign-in with Firebase Auth (Google or email). Off unless configured.
- Light and dark themes following the CareClose design system.

**Platform**
- Installable PWA with an offline app shell. The `/api/*` routes are never cached.
- Fonts are self-hosted (no CDN requests). No analytics, no third-party scripts.

---

## Danger rules

Danger rules are **plain functions, not model output**. They live in `src/rules/dangerSigns.ts` and `src/safety/voiceDanger.ts`, with tests.

| Group | Fires on |
|---|---|
| Pregnancy | BP at or above 140/90 (exactly 140/90 fires, 139/89 does not), severe headache with blurred vision or swelling, bleeding, fits, severe abdominal pain, reduced baby movement, leaking water |
| After delivery | Heavy bleeding, fever, foul-smelling discharge, fits, difficulty breathing |
| Newborn | Not feeding, fever or low temperature, fast breathing, chest indrawing, lethargy, yellow palms or soles, fits |
| Child under 5 | Unable to drink, vomits everything, fits, lethargy, fast breathing for age, severe dehydration |
| Any patient | Fits or convulsions, difficulty breathing, bleeding in pregnancy or after delivery |

Design choices:
- **When unsure, the rule fires.** A missed danger sign is worse than a false alarm.
- If the visit type is unknown, the checker tries every relevant type.
- A missing BP never crashes a rule and never turns into an invented number.
- Alerts only say to refer to the health centre. No dosage, no diagnosis.
- Alerts show an icon, a title and a colour, never colour alone.

> **A doctor must review these rules before real use.** The thresholds come from general guideline knowledge (MoHFW MCP card, HBNC, IMNCI references named in the code) and are not clinically validated.

---

## Architecture

Principle: **the app runs with zero keys.** Every networked or paid service is optional and has a free local fallback.

```
Browser (Chrome, PWA)
 ├─ UI                     React 18 + Vite + Tailwind (CareClose design system)
 ├─ Speech in              WebSpeechInput (default) | TypedInput (fallback, test mode)
 ├─ Speech out             speechSynthesis, per-language voice
 ├─ Extraction             voiceExtract + NumberParser + HealthDictionary (offline)
 │                         + optional LLM merge via /api/extract
 ├─ Danger rules           pure functions, no model involved
 ├─ Voice state machine    pure step(state, event) -> { state, effects }
 ├─ Store                  IndexedDB (idb): visits, people, settings, queue
 └─ Sync                   syncQueue -> /api/sync (mock), online/offline badge

Server (server.mjs, Node, no web framework)
 ├─ serves dist/ with SPA fallback and gzip
 └─ mounts api/<name>.js handlers at /api/<name>
```

Key decisions:
- **Web Speech API is the default** (no key, Indian languages in Chrome). Limit: Chrome only, and Chrome sends audio to Google for transcription.
- **A rule extractor is the default**, so the main flow never depends on an LLM.
- **A pure voice state machine** (`src/voice/visitMachine.ts`) emits a `save` effect only from a confirmed yes. This is unit-tested.
- **Voice languages are separate from UI languages.** Voice supports `hi, mr, ta, te, en`. The i18n UI files cover `en, hi, te`. Marathi and Tamil spoken lines live in `src/voice/lines.ts`.
- **Interfaces around speech and extraction** let you swap in Whisper or a cloud engine without touching the screens.

Tech: React 18, Vite 5, TypeScript, Tailwind 3, i18next, `idb`, `zod`, `vite-plugin-pwa`, Vitest. The optional `firebase` SDK loads only when auth is configured.

Failure behaviour:

| Failure | What happens |
|---|---|
| Mic denied or unsupported browser | Switches to typed input and says why |
| Low confidence speech | "Awaaz saaf nahi aayi", retry twice, then tap fallback. Nothing saved |
| No LLM key | Offline extractor, notice shown: "LLM key not set, using offline extractor" |
| Offline | Saved locally, badge shows "Waiting for network" |
| No voice for a language | Text shown large, tone plays |

---

## Configuration

Everything is **optional**. The app starts with no `.env`. Copy `sahayak/.env.example` to `sahayak/.env` only if you want a feature below. Never commit `.env`.

| Variable | Enables |
|---|---|
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | LLM extraction and Ask (any OpenAI-compatible endpoint). All three are needed |
| `STT_MODEL` | Whisper model name for opt-in cloud transcription (default `whisper-large-v3`). Uses the `LLM_BASE_URL` and `LLM_API_KEY` pair |
| `GEMINI_API_KEY` | Gemini for Ask, live voice and transcription (optional `GEMINI_MODEL`, `GEMINI_STT_MODEL`) |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` | Google and email sign-in |
| `PORT` | Server port (default `3000`) |

Without keys, `/api/health` returns `{"llm":false,"stt":false}` and `/api/auth-config` returns `{"configured":false}`. Each keyed feature shows a "key not set" message instead of failing.

**Docker note.** `docker-compose.yml` currently passes only `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` and `STT_MODEL` into the container. To use `GEMINI_API_KEY` or the `FIREBASE_*` variables with Docker, add them to the `environment:` block, or run with `node server.mjs`, which reads `.env.local` and `.env` itself.

**Cloud voice is off by default.** Even with a key, uploading audio for transcription needs an explicit toggle in **Settings** (it sends audio to the provider).

---

## API

All routes are in `sahayak/api/` and served at `/api/<name>`. Responses never contain a key value.

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | `{ llm, stt }` flags for configured keys |
| `/api/sync` | POST | Mock sync. Validates `{ visits: [...] }` (max 500), stores nothing, logs only a count, returns `{ ok, synced: [ids] }` |
| `/api/extract` | POST | LLM extraction of a redacted transcript, validated with zod, one retry. 500 if no LLM is configured |
| `/api/transcribe` | POST | Optional cloud speech-to-text (Whisper-compatible or Gemini) |
| `/api/ask` | POST | Guideline Q&A from the built-in knowledge base. Refuses dose, medicine and prescription questions. Works offline-style without a key |
| `/api/message` | POST | Short family message after a visit |
| `/api/auth-config` | GET | Public Firebase web config, or `{ configured: false }` |

---

## Tests

```bash
cd sahayak/sahayak
npm test            # vitest run
npm run build       # tsc -b && vite build
```

Coverage areas: danger rules (139/89 does not fire, 140/90 fires, missing BP, every group, normal visit), number parser (garbage returns `null`), extractor (name never altered, unmentioned fields stay empty), intent parsing and correction (only one field changes), the voice state machine (an unconfirmed draft never saves), read-back, speech helpers, offline store, sync queue, the UI primitives, and a server startup test that boots `server.mjs` with an empty environment.

Last run on the author's machine: **110 of 113 tests passed**. The three that did not pass are the server tests (`tests/startup.test.mjs`, `tests/ask.test.mjs`). They need to open a local port, which the sandbox used for that run blocked (`listen EPERM`). That is an environment limit, not a known code failure. Run them on your machine to confirm.

`npm run eval` runs the offline rule engine over `eval/transcripts.json` and checks danger-sign recall.

---

## Safety and privacy

Sahayak records and flags. It never diagnoses or advises treatment.

- **No audio is stored.** Nothing is uploaded unless the user turns on cloud voice.
- **Honest limit:** Chrome's Web Speech API sends audio to Google to transcribe it. That is acceptable for a demo with invented patients. Production must use on-device or self-hosted speech and follow India's Digital Personal Data Protection Act, 2023 (get legal advice on consent and storage).
- Visits stay on the device until sync, and sync goes to a **mock** endpoint that stores nothing.
- Before any text goes to an LLM, names, phone numbers and ID-like numbers are replaced with tokens (`[NAME_1]`, `[PHONE_1]`) and swapped back locally. The mapping never leaves the browser.
- No login is required. No analytics. No third-party scripts. Fonts are self-hosted.
- Transcript text is rendered as text, never as HTML.
- A **Clear all data** action removes everything on the device.
- Use only **invented patient names** in demos and videos.

Known risks: speech recognition can fail on strong dialects and noise (read-back, retry and tap fallback are the mitigations, but if it fails too often workers will return to paper). Chrome-only speech limits usable phones. The rule extractor handles common phrasing, not every sentence. Danger rules are simple and unvalidated. **Sahayak has not been tested with real ASHA workers.** The first step after the hackathon is a field test.

---

## Status: what is verified and what is not

Checked while writing this README:

| Item | Result |
|---|---|
| `tsc -b` (type check) | Passed |
| `vite build` (production build and PWA) | Passed |
| Unit and integration tests | 110 of 113 passed, 3 blocked by the sandbox (see [Tests](#tests)) |
| Secret scan of tracked files for common key patterns | None found. Only `.env.example` is tracked |

**Not verified yet. Please check before you submit:**

- `docker compose up --build` on a clean machine. It was not run while writing this README.
- Real microphone behaviour in Chrome and on Android (accuracy, the 2 second silence rule, Marathi and Tamil recognition).
- That a spoken voice exists on the target phone for Marathi and Tamil.
- The full five-step demo above, end to end in a browser.
- Marathi, Tamil and Telugu spoken lines and dictionaries need a **native speaker's review**.

---

## What is new in Round 2

Be clear about provenance. The repository's git history is a **single initial commit** made on 29 Nov 2026, so history alone does not show what was written when.

**Existing before Round 2 (baseline, files dated 10 Oct 2026):** the React, Vite, Tailwind, IndexedDB and PWA shell, `src/rules/dangerSigns.ts`, `src/rules/engine.ts`, `src/ai/redact.ts`, the planner, People, Ask, Report and Supervisor screens, and the Vercel-style `api/*.js` handlers.

**Built for Round 2:**
- `server.mjs`, `Dockerfile`, `docker-compose.yml`, `/api/health`, `/api/sync`, keyless detection (`useServerCaps`), and the opt-in cloud voice guard.
- The hands-free voice loop: `src/voice/*`, `src/speech/*`, `src/screens/VoiceHome.tsx`.
- Extraction: `numberParser.ts`, `healthDictionary.ts`, `voiceExtract.ts`, `inferVisitType.ts`, `mergeLlmExtraction.ts`.
- Safety: `src/safety/voiceDanger.ts` (fail-safe visit type handling and universal rules).
- Marathi and Tamil voice support, noise handling, and the tap fallback.
- `VisitsToday.tsx`, the offline store and the sync queue.
- The CareClose redesign (`src/ui/*`, tokens, self-hosted Sen font), the Ask assist screens, and optional Firebase auth.

---

## Mobile app (in progress)

`sahayak-expo/` is an early **Expo / React Native** port (Expo SDK 58, Expo Router, NativeWind). It reuses the platform-independent logic (extraction, danger rules, voice state machine, i18n) and targets a native Android build through EAS (`eas.json` has development, preview APK and production profiles). It is **work in progress**: native speech input is a stub and the screens are not built yet. It is not part of the Docker build and is not needed to run or judge the web app.

```bash
cd sahayak-expo
npm install
npx expo start
```

Its `.env.local` (Firebase and API URL values) is git-ignored. Do not commit it.

---

## Project layout

```
.
├─ README.md, LICENSE, CONTRIBUTING.md, SECURITY.md, THIRD_PARTY_NOTICES.md
├─ .github/                   pull request and bug report templates
├─ docs/                      spec, architecture, safety, tickets, testing, pitch, design system
├─ sahayak/                   the web app (this is what Docker runs)
│  ├─ Dockerfile, docker-compose.yml, server.mjs
│  ├─ .env.example            optional keys, placeholders only
│  ├─ api/                    health, sync, extract, transcribe, ask, message, auth-config
│  ├─ public/                 icons, self-hosted fonts
│  ├─ eval/, scripts/         offline rule evaluation, live check script
│  ├─ tests/                  server startup and Ask tests
│  └─ src/
│     ├─ voice/               state machine, intents, spoken lines, read-back, languages
│     ├─ speech/              WebSpeechInput, TypedInput, SpeechOutput
│     ├─ extract/             numberParser, healthDictionary, voiceExtract, inferVisitType
│     ├─ safety/              voiceDanger
│     ├─ rules/               dangerSigns, engine, offline extractor, vocabulary
│     ├─ store/               voiceVisits, syncQueue, theme, firebaseAuth
│     ├─ db/                  IndexedDB schema
│     ├─ ai/                  client, redaction, schemas
│     ├─ ui/                  Button, Card, StatusPill, Notice, AlertScreen, MicButton2, ...
│     ├─ screens/             VoiceHome, VisitsToday, People, Ask, Settings, Report, ...
│     ├─ components/          layout, nav, assist (chat, live voice, transcribe)
│     ├─ i18n/                en, hi, te UI strings
│     └─ knowledge/           guideline snippets for Ask
└─ sahayak-expo/              React Native port (in progress)
```

---

## Docs

- [Spec](docs/SPEC.md), [Architecture](docs/ARCHITECTURE.md), [Safety](docs/SAFETY.md), [Glossary](docs/GLOSSARY.md)
- [Build plan](docs/build-plan.md), [Tickets](docs/TICKETS.md), [Testing](docs/TESTING.md)
- [Design system](docs/design-system.md), [UI and UX structure](docs/ui-ux-structure.md)
- [Pitch](docs/PITCH.md), [Submission checklist](docs/SUBMISSION.md)

Glossary terms used in code and UI: **draft**, **confirmed visit**, **read-back**, **correction**, **danger rule**, **flag**, **referral**, **fallback**, **keyless mode**.

---

## Not built

By design, for the prototype: government system integration, accounts or login requirements, diagnosis or treatment advice, audio storage, and a real sync backend (sync is a mock).

Pilot success targets (not yet measured): daily record time under 15 minutes, 90 percent of visits logged the same day, 80 percent of danger flags leading to a recorded referral within 24 hours, and 95 percent accuracy on names and readings across 100 samples.

---

## Contributing, security and license

- **Contributing:** see [CONTRIBUTING.md](CONTRIBUTING.md). The short version: keep keyless mode working, never save an unconfirmed draft, never guess, and get a clinician to review any danger-rule change.
- **Security:** report problems privately, as described in [SECURITY.md](SECURITY.md). Do not open a public issue for a vulnerability or a leaked key.
- **License:** Sahayak's own code is under the [MIT License](LICENSE). The license file also repeats the medical notice: this is a prototype, not a medical device.
- **Third-party material:** fonts, the Expo template and dependencies are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Sen and DM Mono font license text still needs to be added there before you publish.
- **Expo template:** `sahayak-expo/LICENSE` is Expo's own MIT license and stays with that folder.
