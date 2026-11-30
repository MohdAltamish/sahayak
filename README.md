<p align="center">
  <img src="logo.png" alt="Sahayak logo" width="120" />
</p>

# Sahayak

**Speak the visit. Skip the paperwork.**

Sahayak is a voice-first visit logger and danger-sign checker for India's **ASHA workers**, the village health volunteers who visit 8 to 15 homes a day. After a home visit she speaks for about 30 seconds. Sahayak writes the record, reads it back, saves it only after she says yes, and shows a full-screen red alert if a danger sign is present.

Built for the **India Runs on Voice** hackathon (Scaler x Wispr Flow), Round 2, **Healthcare access** track.

> **Sahayak flags and refers. It never diagnoses and never advises treatment.** The danger rules are **not clinically validated** and must be reviewed by a doctor before any real use. See [Safety and privacy](#safety-and-privacy).

---

## Contents

1. [Screenshots](#screenshots)
2. [Backstory](#backstory)
3. [The problem](#the-problem)
4. [Quick start](#quick-start)
5. [Try it without a microphone](#try-it-without-a-microphone)
6. [Demo script](#demo-script)
7. [How a visit works](#how-a-visit-works)
8. [Working flow diagram](#working-flow-diagram)
9. [Features](#features)
10. [Danger rules](#danger-rules)
11. [Architecture](#architecture)
12. [Configuration](#configuration)
13. [API](#api)
14. [Tests](#tests)
15. [Safety and privacy](#safety-and-privacy)
16. [Status: what is verified and what is not](#status-what-is-verified-and-what-is-not)
17. [What is new in Round 2](#what-is-new-in-round-2)
18. [Mobile app (`sahayak-expo`)](#mobile-app-sahayak-expo)
19. [Project layout](#project-layout)
20. [Docs](#docs)
21. [Not built](#not-built)
22. [Contributing, security and license](#contributing-security-and-license)

---

## Screenshots

| Speak (Voice Home) | Visits & In-App Alert |
|---|---|
| ![Speak home screen](docs/screenshots/01-speak-home.png)<br/>Hands-free voice capture with quick-type fallback and sample phrase chips. | ![Visits and urgent alert banner](docs/screenshots/02-visits-alert.jpg)<br/>Due visits queue with the persistent urgent alert banner and 1-tap **Notify Patient** / **Alert ANM** actions. |

| Sahayak Assist (AI Q&A) | People Registry |
|---|---|
| ![Sahayak Assist chat](docs/screenshots/03-assist-chat.jpg)<br/>Grounded Chat, Live Voice, and Transcribe across 5 languages with regional TTS playback. | ![People registry](docs/screenshots/04-people-registry.png)<br/>Village registry filtered by Pregnant, Newborns, Under 5, and Overdue follow-ups. |

| Monthly Report | Settings |
|---|---|
| ![Monthly report and ANMOL export](docs/screenshots/05-monthly-report.png)<br/>Monthly visit summary, alert counts, ASHA incentive tracker, and ANMOL/RCH CSV export. | ![Settings screen](docs/screenshots/06-settings.png)<br/>Firebase sign-in, language switcher, Light/Dark/System theme, and demo village loader. |

---

## Backstory

Sahayak grew out of a simple late-night scene repeated across thousands of Indian villages: an ASHA worker sitting under a dim bulb after visiting ten homes, copying scribbled paper notes into a rigid English mobile form while dinner waits. Important danger signs — a mother's headache and swelling at 32 weeks, a newborn breathing too fast on day 7 — live on loose scraps of paper until someone has time to type them in.

Work began on a baseline React + rules-engine web prototype in October 2026 (`sahayak/`), focused on proving deterministic danger-sign checks could run offline without touching an AI model. For Round 2 of **India Runs on Voice** (Scaler x Wispr Flow), we rebuilt the interface into the voice-first CareClose experience: hands-free spoken capture in five regional languages, single-field spoken corrections, regional AI Q&A and Live Voice assistance, and a companion **Expo Android app (`sahayak-expo/`)** powered by SQLite and the exact same offline clinical safety engine.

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

Run directly from the repository root (or inside `sahayak/`):

```bash
git clone https://github.com/MohdAltamish/sahayak.git
cd sahayak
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

## Working flow diagram

```mermaid
flowchart TD
    A["ASHA speaks or types visit (hi / mr / ta / te / en)"] --> B["Speech Input + NumberParser + HealthDictionary"]
    B --> C["Rule Extractor (name, age/month, vitals, symptoms, medicines)"]
    C --> D["Deterministic Danger Rules Engine (Red / Amber / Green)"]
    D --> E["Read-back & Confirm ('Sahi hai?')"]
    E -->|"Correction ('nahi, BP 140/90')"| C
    E -->|"Confirmed ('haan' / Yes, save)"| F["Save Locally (IndexedDB on Web / SQLite on Android)"]
    F --> G{"Danger or Warning?"}
    G -->|"Red / Amber"| H["AlertScreen / AlertModal + In-App Banner"]
    H --> I["1-Tap Notify Patient (In-App, WhatsApp, SMS) + Alert ANM / Call 108"]
    G -->|"Green"| J["Visits Queue + Monthly Report & ANMOL CSV"]
    K["Sahayak Assist (Chat / Live Voice)"] --> L["/api/ask (OpenRouter auto -> free fallback) or Local Knowledge"]
    L --> M["/api/tts (Keyless Regional MP3 / Gemini WAV) -> Play Aloud"]
```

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

**Seamless CareClose workflow & tools**
- Unified 3-column header across every route: left **Sign-in / Profile** pill (optional Firebase Auth with Google & Email), centered **Sahayak** logo + brand mark, right **Sync** pill · **Language switcher** (`hi`, `mr`, `ta`, `te`, `en`) · **Theme toggle** (Light / Dark / System).
- 5-tab navigation (**Speak**, **Visits**, **Assist**, **People**, **Settings**) plus stacked bottom-right quick bubbles for **AI Assist** and **Voice Record**.
- Tools integrated cleanly where ASHAs work: **Visits** toggles between `Logged today` and `Due next` (priority planner), **People** links directly to the **Follow-ups** referral register, **Supervisor** / **In-app alert banner** supports 1-tap ANM escalation for red flags, and **Settings** houses **Monthly report** & **ANMOL / RCH CSV export** and data controls.
- **Sahayak Assist (`/ask`)**: 3 modes — **Chat** (`General` / `Fast` with 9-doc curated MoHFW/NHM knowledge citations and `Speak` read-aloud, refusing dose/prescription queries), **Live Voice**, and **Transcribe** — with curated regional offline fallbacks in all 5 languages.

**Platform**
- Installable PWA with an offline app shell (custom Sahayak logo, favicons, and `192×192` / `512×512` icons). The `/api/*` routes are never cached.
- Vercel serverless deployment (`vercel.json` bundles `src/knowledge/**` with `/api/ask`), self-hosted Sen and DM Mono fonts, and Vercel Analytics / Speed Insights when deployed.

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
| `GEMINI_API_KEY` | Gemini for Ask, Live Voice, and audio transcription (`GEMINI_MODEL` and `GEMINI_STT_MODEL` default to `gemini-3.8-flash` with `404` fallback and an 8s timeout guard) |
| `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID` | Optional Firebase Auth (served via `/api/auth-config`; `VITE_FIREBASE_*` optional for local Vite dev) |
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
npm test            # vitest run (21 files, 119 tests)
npm run eval        # 30 benchmark transcripts offline danger-sign check
npm run build       # tsc -b && vite build
```

Coverage areas: danger rules (139/89 does not fire, 140/90 fires, missing BP, every group, normal visit), number parser (garbage returns `null`), extractor (name never altered, unmentioned fields stay empty), intent parsing and correction (only one field changes), the voice state machine (an unconfirmed draft never saves), read-back, speech helpers, offline store, sync queue, ANMOL/RCH export, local knowledge search, UI primitives, `/api/ask` dosing refusal and LLM proxy tests, and a `server.mjs` startup test with `SAHAYAK_SKIP_ENV_FILE=1`.

Last verified run on local macOS: **21 of 21 test files passed (119 of 119 tests)**, **`npm run eval` passed (all 30 benchmark transcripts)**, and **`npm run build` (`tsc -b && vite build`) passed**.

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
| Unit & integration tests (`npm test`) | **21 test files, 119 tests passed** |
| Safety recall eval (`npm run eval`) | **30 / 30 benchmark transcripts passed** |
| Expo mobile checks (`sahayak-expo`: `npm run check`) | **20 Jest suites, 133 tests passed; `tsc --noEmit` & `expo lint` 0 errors** |
| Secret scan of tracked files for common key patterns | None found. Only `.env.example` is tracked (`.env.local` is git-ignored) |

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

- **Updated for Round 2 & continuous deployment:**
  - `server.mjs`, `Dockerfile`, `docker-compose.yml`, `/api/health`, `/api/sync`, `/api/auth-config`, keyless capability detection (`useServerCaps`), and `SAHAYAK_SKIP_ENV_FILE=1` test support.
  - The hands-free voice loop: `src/voice/*`, `src/speech/*`, `src/screens/VoiceHome.tsx`, `src/screens/RecordVisit.tsx`, `src/screens/ReviewVisit.tsx`.
  - Extraction: `numberParser.ts`, `healthDictionary.ts`, `voiceExtract.ts`, `inferVisitType.ts`, `mergeLlmExtraction.ts`.
  - Safety: `src/safety/voiceDanger.ts` (fail-safe visit type handling and universal rules) and `api/ask.js` (Vercel `includeFiles: "src/knowledge/**"`, `gemini-3.8-flash` default, `8s` timeout guard, and regional offline fallback).
  - CareClose redesign (`src/ui/*`, Light/Dark theme tokens, unified 3-column `AppHeader`, stacked floating Chat + Voice FABs, integrated **Visits** / **People** / **Settings** workflows, and custom brand logo/icons).
  - Companion `sahayak-expo/` Expo SDK 58 Android & web app with SQLite storage, Firebase Google & Email Auth, 3-mode Assist (**Chat**, **Live Voice**, **Transcribe**) with bundled offline knowledge, 1-tap ANM escalation (`AlertModal` & `InAppAlertBanner`), ANMOL/RCH CSV export, and EAS APK build configuration.

---

## Mobile app (`sahayak-expo`)

`sahayak-expo/` is the **Expo / React Native Android app** (Expo SDK 58, React Native 0.88, Expo Router, `expo-sqlite`, `expo-audio`, `expo-speech`). It reuses Sahayak's offline clinical rules, extractors, safety danger engine, planner, and voice state machine locally on the phone, and connects optionally to your deployed Vercel or local `/api/*` backend for Gemini Assist, transcription, and sync.

Included screens and features:
- **5 bottom tabs** (**Speak**, **Visits** with `Logged today` / `Due next`, **Assist** with `Chat` / `Live Voice` / `Transcribe` and regional chips, **People**, **Settings**) plus stack routes (`/record`, `/person/[id]`, `/report`, `/supervisor`).
- **CareClose mobile UI**: 3-column header with brand logo, Firebase Google & Email Auth (`AuthSheet`), Light/Dark/System theme, stacked floating Chat + Voice quick bubbles, 1-tap ANM escalation (`AlertModal`), ANMOL/RCH CSV export, and custom padded Android Adaptive Icon (`assets/android-icon-foreground.png`).
- **EAS Build ready**: `eas.json` defines `development`, `preview` (`.apk`), and `production` (`.aab`) profiles linked to EAS project `b016e518-25f6-4b84-a029-0f523c063c93`.
- **Android APK download**: [Download Preview APK (expo.dev)](https://expo.dev/artifacts/eas/-QJPHPE2wyc38yDJGAcmU0Fukw1RfKyKDG5nfgYPgnI.apk) · [Expo Build Page](https://expo.dev/accounts/mohd-altamish/projects/sahayak-app/builds/144ad907-bdf0-4807-b454-67a4c9a37e72) · [GitHub Releases](https://github.com/MohdAltamish/sahayak/releases)

```bash
cd sahayak-expo
npm install
npx expo start -c
```

See [sahayak-expo/README.md](sahayak-expo/README.md) for Expo Go LAN vs Vercel backend configuration and EAS APK build steps. Its `.env.local` (`EXPO_PUBLIC_*` only — never `GEMINI_API_KEY`) is git-ignored.

---

## Project layout

```
.
├─ README.md, LICENSE, CONTRIBUTING.md, SECURITY.md, THIRD_PARTY_NOTICES.md
├─ docker-compose.yml         starts the web app on port 3000 from repo root
├─ .env.example               optional keys, placeholders only
├─ .github/                   pull request and bug report templates
├─ docs/                      spec, architecture, safety, tickets, testing, pitch, design system
│  └─ screenshots/            UI screenshots embedded in README.md
├─ sahayak/                   the web app (this is what Docker runs)
│  ├─ Dockerfile, docker-compose.yml, server.mjs
│  ├─ .env.example            optional keys, placeholders only
│  ├─ api/                    health, sync, extract, transcribe, ask, tts, message, auth-config
│  ├─ public/                 icons, self-hosted fonts
│  ├─ eval/, scripts/         offline rule evaluation, live check script
│  ├─ tests/                  server startup, Ask, and TTS tests
│  └─ src/
│     ├─ voice/               state machine, intents, spoken lines, read-back, languages
│     ├─ speech/              WebSpeechInput, TypedInput, SpeechOutput, cloudTts
│     ├─ extract/             numberParser, healthDictionary, voiceExtract, inferVisitType
│     ├─ safety/              voiceDanger, anmAlert, patientNotify
│     ├─ rules/               dangerSigns, engine, offline extractor, vocabulary
│     ├─ store/               voiceVisits, syncQueue, theme, firebaseAuth
│     ├─ db/                  IndexedDB schema
│     ├─ ai/                  client, openAiCompat (OpenRouter auto-fallback), redaction, schemas
│     ├─ ui/                  Button, Card, StatusPill, Notice, AlertScreen, MicButton2, ...
│     ├─ screens/             VoiceHome, VisitsToday, People, Ask, Settings, Report, ...
│     ├─ components/          layout, nav, InAppAlertBanner, assist (chat, live voice, transcribe)
│     ├─ demo/                clean 6-household / 11-patient demoVillage loader
│     ├─ i18n/                en, hi, te UI strings
│     └─ knowledge/           9 curated MoHFW/NHM guideline files for Ask
└─ sahayak-expo/              Expo SDK 58 Android & web companion app
   ├─ app.json, eas.json      Android APK/AAB build config
   └─ src/
      ├─ app/                 Expo Router tabs (Speak, Visits, Assist, People, Settings) & stack screens
      ├─ safety/              voiceDanger, anmAlert, patientNotify (In-App, WhatsApp, SMS)
      ├─ extract/, rules/, voice/, speech/, store/, db/, demo/, components/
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
