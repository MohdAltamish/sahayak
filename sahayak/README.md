# Sahayak

**Speak the visit. Skip the paperwork.**

Sahayak is an offline-first, voice-first visit logger and danger-sign checker for India's ASHA workers. It runs out of the box in **keyless mode** with no `.env` file and no API keys required.

## Run in one command

```bash
docker compose up --build
```

Then open **http://localhost:3000** in **Google Chrome** (desktop or Android Chrome).

Or run locally without Docker (Node 22+):

```bash
npm ci
npm run build
node server.mjs
```

## Supported browser

- **Voice input:** Google Chrome (desktop & Android) is required for Web Speech API capture (`hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `en-IN`).
- **Spoken replies:** work in any modern browser. Sahayak uses a voice installed on the device when one exists, and automatically falls back to the server voice when the device has no voice for that language (for example Marathi on desktop Chrome or iPhone).
- **Safari / Firefox / other browsers:** automatically fall back to typed input for capture with a clear explanation in the selected language.

## Testing without a microphone

You do not need a microphone to test every flow:

1. Open http://localhost:3000 in Chrome (or any browser).
2. Use the **typed input box** and **sample phrase chips** (Hindi, Marathi, Tamil, and a low-confidence mumble sample).
3. You can type or tap `"haan"` / `"nahi, BP 140 by 90"` to test confirmation and single-field corrections.

## Optional API keys (keyless mode is default)

Sahayak works with **no `.env` file** and **no API keys**:
- Extraction runs on-device using the offline rule-based extractor and number parser.
- Danger rules run deterministically in the browser.
- When keys are absent, the UI displays `"LLM key not set, using offline extractor"` and `/api/health` returns `{"llm":false,"stt":false}`.

To optionally enable LLM extraction or opt-in cloud Whisper transcription, copy `.env.example` to `.env` (never commit `.env`) and set `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` (and optionally `STT_MODEL`). Cloud voice uploads are **off by default** and must be enabled in Settings.

For spoken replies on every device, set `GEMINI_API_KEY` (a free key from [Google AI Studio](https://aistudio.google.com/apikey) works). This activates Gemini TTS server-side, so Marathi, Tamil and Telugu replies play even on phones and desktops with no regional voice installed. End users do not configure anything. Without this key, Sahayak still uses whatever voices are installed on the device.

## What is new in Round 2 vs earlier baseline

- **Built earlier (baseline starter, dated 10 Oct):** existing React/Vite/Tailwind/IndexedDB/PWA shell, `src/rules/dangerSigns.ts`, `src/rules/engine.ts`, `src/ai/redact.ts`, planner/people/ask/report/supervisor screens, and `api/*.js` Vercel handlers.
- **New in Round 2:** `server.mjs`, `Dockerfile`, `docker-compose.yml`, `/api/health`, `/api/sync`, keyless capability detection (`useServerCaps`), opt-in cloud voice guard, the hands-free voice home loop (`src/voice/*`, `src/speech/*`, `VoiceHome.tsx`), `numberParser.ts`, `healthDictionary.ts`, `voiceExtract.ts`, `inferVisitType.ts`, `voiceDanger.ts`, Marathi & Tamil support, low-confidence noise handling, and `VisitsToday.tsx` with offline sync queue.

## Honest limits

- **Browser speech privacy:** Chrome's Web Speech API sends microphone audio to Google's speech servers. This is acceptable only for a prototype with invented patient names; production requires on-device or self-hosted speech recognition and DPDP Act compliance.
- **Clinical safety:** Sahayak only records visits and flags potential danger signs ("refer to the nearest health centre"). It never diagnoses or prescribes. Thresholds are **not clinically validated** and must be reviewed by a doctor before real field use.
- **Language review:** Marathi, Tamil, and Telugu spoken prompts and dictionaries were drafted for the prototype and must be reviewed by native speakers before production or video publication.
- **Cloud spoken replies:** when `GEMINI_API_KEY` is set, the text of a reply is sent to Gemini to generate audio. No microphone audio is sent for this step. With no key, replies use only the voices installed on the device and some regional languages may be missing.
