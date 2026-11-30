<p align="center">
  <img src="logo.png" alt="Sahayak logo" width="110" />
</p>

<h1 align="center">Sahayak</h1>

<p align="center">
  <strong>Speak the visit. Skip the paperwork.</strong><br/>
  Voice-first visit logger, deterministic danger-sign checker, and regional AI assistant for India's ASHA community health workers.
</p>

> **Medical notice:** Sahayak flags danger signs and helps refer patients — it **never** diagnoses and **never** prescribes. Danger rules must be reviewed by a qualified clinician before real-world deployment.

---

## Contents

1. [Backstory](#1-backstory)
2. [Problem statement](#2-problem-statement)
3. [Solution](#3-solution)
4. [Screenshots & features](#4-screenshots--features)
5. [Quick start](#5-quick-start)
6. [Mobile app (`sahayak-expo`)](#6-mobile-app-sahayak-expo)
7. [Danger rules](#7-danger-rules)
8. [Architecture & API](#8-architecture--api)
9. [Configuration](#9-configuration)
10. [Project structure](#10-project-structure)
11. [Tests](#11-tests)
12. [Safety, privacy & license](#12-safety-privacy--license)

---

## 1. Backstory

Sahayak grew out of a scene repeated every night across Indian villages: an ASHA worker sitting under a dim bulb after 8–15 home visits, copying scribbled paper notes into an English mobile form while dinner waits. Critical danger signs — a mother's high BP at 32 weeks, a newborn breathing fast on day 7 — sit on loose scraps of paper until someone has time to type them in.

Built for **India Runs on Voice** (Scaler × Wispr Flow), Sahayak replaces late-night form entry with a **30-second spoken workflow** in the ASHA worker's own language across both a **Web PWA (`sahayak/`)** and a **companion Android app (`sahayak-expo/`)**.

---

## 2. Problem statement

- **Double data entry:** ASHAs record visits on paper during fieldwork, then re-enter them at night into rigid English apps.
- **Hands-full fieldwork:** At the doorstep she is holding a BP cuff, baby, or register in noisy, low-connectivity areas — typing is impractical.
- **Delayed escalation:** High-risk maternal and newborn danger signs are caught late when records are batched at the end of the day.
- **Language barrier:** Field workers speak Hindi, Marathi, Tamil, or Telugu with English medical words mixed in (*"BP"*, *"iron tablet"*).

---

## 3. Solution

Sahayak makes **voice the primary interface** while keeping clinical safety **100% deterministic and offline-first**:

- **Speak in any order:** The ASHA speaks one visit naturally in Hindi, Marathi, Tamil, Telugu, or English.
- **Offline extraction & safety floor:** `NumberParser`, `HealthDictionary`, and plain-code danger rules extract vitals/symptoms and flag `Red` / `Amber` / `Green` locally without depending on any LLM.
- **Read-back & single-field correction:** Sahayak reads back what it understood (*"Sahi hai?"*) and saves **only** after a spoken or tapped confirmation. Saying *"Nahi, BP 140 by 90"* updates only BP.
- **Instant escalation:** On any danger or warning sign, ASHAs can trigger a **1-tap Patient Alert** (In-App notification, WhatsApp, SMS), **Alert ANM**, or **Call 108**.
- **Regional AI Assist & TTS:** `Sahayak Assist` answers guideline questions from 9 curated MoHFW/NHM documents via **OpenRouter** (`openrouter/auto` with automatic `openrouter/free` fallback) or local offline search, with **keyless regional audio playback** (`/api/tts`) on every device.

### Working flow diagram

```mermaid
flowchart TD
    A["ASHA speaks or types visit (hi / mr / ta / te / en)"] --> B["Speech Input + NumberParser + HealthDictionary"]
    B --> C["Rule Extractor (name, age/month, vitals, symptoms, medicines)"]
    C --> D["Deterministic Danger Rules Engine (Red / Amber / Green)"]
    D --> E["Read-back & Confirm ('Sahi hai?')"]
    E -->|"Correction ('nahi, BP 140/90')"| C
    E -->|"Confirmed ('haan' / Yes, save)"| F["Save Locally (IndexedDB on Web / SQLite on Android)"]
    F --> G{"Danger or Warning?"}
    G -->|"Red / Amber"| H["AlertScreen / AlertModal + Persistent In-App Banner"]
    H --> I["1-Tap Notify Patient (In-App, WhatsApp, SMS) + Alert ANM / Call 108"]
    G -->|"Green"| J["Visits Queue + Monthly Report & ANMOL CSV"]
    K["Sahayak Assist (Chat / Live Voice / Transcribe)"] --> L["/api/ask (OpenRouter auto -> free fallback) or Local Knowledge"]
    L --> M["/api/tts (Keyless Regional MP3 / Gemini WAV) -> Play Aloud"]
```

---

## 4. Screenshots & features

### Screenshots

| Speak (Voice Home) | Visits & In-App Alert |
| :---: | :---: |
| ![Speak home screen](docs/screenshots/01-speak-home.png) | ![Visits and urgent alert banner](docs/screenshots/02-visits-alert.jpg) |
| Hands-free voice capture with quick-type box and sample chips. | Due visits queue with urgent banner and 1-tap **Notify Patient** / **Alert ANM**. |

| Sahayak Assist (AI Q&A) | People Registry |
| :---: | :---: |
| ![Sahayak Assist chat](docs/screenshots/03-assist-chat.jpg) | ![People registry](docs/screenshots/04-people-registry.png) |
| Grounded Chat, Live Voice, and Transcribe in 5 languages with regional TTS. | Village registry filtered by Pregnant, Newborns, Under 5, and Overdue. |

| Monthly Report | Settings |
| :---: | :---: |
| ![Monthly report and ANMOL export](docs/screenshots/05-monthly-report.png) | ![Settings screen](docs/screenshots/06-settings.png) |
| Visit summary, alert counts, ASHA incentive tracker, and ANMOL CSV export. | Firebase sign-in, language switcher, Light/Dark theme, and demo village loader. |

### Key features

- **Hands-free voice loop:** Speak, read-back, single-field correction, confirm-before-save, and automatic tap fallback after 2 low-confidence retries.
- **Offline rule extraction:** Parses spoken Indian numbers (*"dedh sau"* → `150`, *"aath mahine"* → `8 months`) and multilingual symptoms in Roman + native scripts.
- **Direct patient & ANM alerts:** Full-screen danger alert, persistent top banner, and 1-tap **In-App / WhatsApp / SMS** notifications to patients and ANMs.
- **Sahayak Assist (`/ask`):** 3 modes (**Chat**, **Live Voice**, **Transcribe**) grounded on 9 MoHFW/NHM guides; refuses dosing/prescription queries.
- **Offline-first & installable:** IndexedDB (Web PWA) + SQLite (Android) with automatic sync queue and clean 6-household / 11-patient demo village loader.

---

## 5. Quick start

Sahayak runs in **keyless mode** with no `.env` file or API keys required.

### Option A — Node.js (Web PWA + `/api/*` backend)

```bash
git clone https://github.com/MohdAltamish/sahayak.git
cd sahayak/sahayak
npm ci
npm run build
node server.mjs          # Serves app + APIs at http://localhost:3000
```

> **Note:** `npm run dev` (Vite on `:5173`) serves only the frontend without `/api/*`. Use `node server.mjs` (`:3000`) for AI Assist and `/api/tts`.

### Option B — Docker

```bash
git clone https://github.com/MohdAltamish/sahayak.git
cd sahayak
docker compose up --build   # http://localhost:3000
```

---

## 6. Mobile app (`sahayak-expo`)

`sahayak-expo/` is the **Expo SDK 58 / React Native Android & Web companion app** using `expo-sqlite`, `expo-audio`, `expo-speech`, and the same offline safety engine.

- **Android APK:** [Download Preview APK (expo.dev)](https://expo.dev/artifacts/eas/-QJPHPE2wyc38yDJGAcmU0Fukw1RfKyKDG5nfgYPgnI.apk) · [Expo Build Page](https://expo.dev/accounts/mohd-altamish/projects/sahayak-app/builds/144ad907-bdf0-4807-b454-67a4c9a37e72)

```bash
cd sahayak-expo
npm install
npx expo start -c        # Press 'a' for Android or scan QR in Expo Go
```

See [sahayak-expo/README.md](sahayak-expo/README.md) for LAN / Vercel API setup and EAS APK builds.

---

## 7. Danger rules

Danger rules are deterministic TypeScript functions in `src/rules/dangerSigns.ts` and `src/safety/voiceDanger.ts`:

| Group | Fires on |
|---|---|
| **Pregnancy** | BP ≥ 140/90 (`139/89` does not fire), severe headache + blurred vision/swelling, bleeding, fits, severe abdominal pain, reduced baby movement, leaking water |
| **Postnatal** | Heavy bleeding, high fever, foul-smelling discharge, fits, difficulty breathing |
| **Newborn** | Not feeding, fever or hypothermia, fast breathing, chest indrawing, lethargy, yellow palms/soles, fits |
| **Child (< 5 yrs)** | Unable to drink, vomits everything, fits, lethargy, fast breathing, severe dehydration |
| **Universal** | Fits/convulsions or difficulty breathing in any patient |

---

## 8. Architecture & API

All `/api/*` routes live in `sahayak/api/` and are mounted by both `server.mjs` and Vercel serverless functions:

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | `GET` | Reports `{ llm, stt, tts }` availability (never exposes keys) |
| `/api/ask` | `POST` | Grounded guideline Q&A via OpenRouter (`openrouter/auto` → `openrouter/free`) with local fallback |
| `/api/tts` | `POST` | Cross-device regional speech (`hi`, `mr`, `ta`, `te`, `en`) — Gemini WAV or keyless MP3 fallback |
| `/api/extract` | `POST` | Optional LLM extraction on PII-redacted transcripts |
| `/api/transcribe` | `POST` | Optional cloud speech-to-text (Whisper-compatible or Gemini) |
| `/api/message` | `POST` | Short localized family/patient alert message |
| `/api/sync` | `POST` | Sync endpoint validating visit payloads |
| `/api/auth-config` | `GET` | Public Firebase web auth config |

---

## 9. Configuration

All environment variables are optional. Copy `sahayak/.env.example` to `sahayak/.env.local` to enable cloud features:

| Variable | Purpose |
|---|---|
| `LLM_BASE_URL` | OpenAI-compatible base URL (e.g. `https://openrouter.ai/api/v1`) |
| `LLM_API_KEY` | Server-side API key (never sent to the browser) |
| `LLM_MODEL` | Primary model (e.g. `openrouter/auto`) |
| `LLM_FALLBACK_MODELS` | Comma-separated fallback models on `402`/`429`/`5xx` (e.g. `openrouter/free`) |
| `GEMINI_API_KEY`, `STT_MODEL` | Optional Gemini TTS/STT or Whisper STT (`whisper-large-v3`) |
| `FIREBASE_*` / `VITE_FIREBASE_*` | Optional Firebase Google & Email sign-in |
| `PORT` | Server port (default `3000`) |

---

## 10. Project structure

```text
.
├── README.md, LICENSE, CONTRIBUTING.md, SECURITY.md
├── docker-compose.yml              # Runs web app on port 3000
├── .env.example                    # Optional server env template
├── docs/
│   ├── screenshots/                # Renamed UI screenshots for README
│   └── ARCHITECTURE.md, SAFETY.md, SPEC.md, TESTING.md, PITCH.md, ...
├── sahayak/                        # Web PWA + Node/Vercel API
│   ├── server.mjs, Dockerfile, vercel.json
│   ├── api/                        # health, ask, tts, extract, transcribe, message, sync, auth-config
│   ├── tests/                      # ask.test.mjs, tts.test.mjs, startup.test.mjs
│   └── src/
│       ├── voice/                  # state machine, intents, spoken lines, read-back, langs
│       ├── speech/                 # WebSpeechInput, TypedInput, SpeechOutput, cloudTts
│       ├── extract/                # numberParser, healthDictionary, voiceExtract, inferVisitType
│       ├── safety/                 # voiceDanger, anmAlert, patientNotify
│       ├── rules/                  # dangerSigns, engine, offlineExtract
│       ├── ai/                     # client, openAiCompat, redact, schemas
│       ├── db/, store/, demo/      # IndexedDB, syncQueue, voiceVisits, demoVillage
│       ├── screens/, components/, ui/
│       ├── i18n/                   # en, hi, te UI strings
│       └── knowledge/              # 9 curated MoHFW/NHM markdown guides
└── sahayak-expo/                   # Expo SDK 58 Android & Web companion app
    ├── app.json, eas.json
    └── src/
        ├── app/                    # Expo Router tabs (Speak, Visits, Assist, People, Settings)
        ├── safety/                 # voiceDanger, anmAlert, patientNotify
        ├── extract/, rules/, voice/, speech/, store/, db/, demo/, components/
```

---

## 11. Tests

```bash
# Web PWA + API
cd sahayak
npm test          # Vitest (23 files, 138 tests)
npm run eval      # 30 benchmark transcripts danger-sign check
npm run build     # TypeScript + Vite PWA build

# Expo Android / Web App
cd ../sahayak-expo
npm run check     # tsc --noEmit + expo lint + Jest (21 suites, 137 tests)
```

---

## 12. Safety, privacy & license

- **No audio stored:** Audio is processed in-memory only when cloud transcription is triggered.
- **PII redaction:** Patient names and phone numbers are stripped before sending transcripts to `/api/extract` or `/api/ask`.
- **No diagnosis or dosing:** Clinical rules only flag danger signs and advise PHC referral; `/api/ask` refuses medicine/dose queries.
- **License:** MIT ([LICENSE](LICENSE)) · Security policy ([SECURITY.md](SECURITY.md)) · Contributing ([CONTRIBUTING.md](CONTRIBUTING.md)).
