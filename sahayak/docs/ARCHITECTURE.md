# Architecture

Principle: the app must run with zero keys. Every paid or networked service is optional and sits behind an interface, with a free local fallback.

## Components

```
Browser (Chrome, PWA)
 ├─ UI screens: Home, Listening, Confirm, Danger, Visits
 ├─ SpeechInput (interface)
 │    ├─ WebSpeechInput   default, no key, hi-IN / mr-IN / ta-IN
 │    └─ TypedInput       fallback and test mode
 ├─ Extractor (interface)
 │    ├─ RuleExtractor    default, no key, runs offline
 │    └─ LlmExtractor     optional, only if a key is set
 ├─ NumberParser          "dedh sau" -> 150, "aath mahine" -> 8 months
 ├─ HealthDictionary      editable word map per language
 ├─ DangerRules           pure functions, no model involved
 ├─ SpeechOutput          device speechSynthesis -> /api/tts server voice (optional)
 ├─ VisitStore            IndexedDB
 └─ SyncQueue             mock endpoint, Synced / Waiting badge

Container
 └─ Node/Vercel server on port 3000: serves the built app and /api/*
      └─ /api/tts  optional Gemini TTS, used only when the device has no voice
```

## Why these choices

- **Web Speech API as default.** It needs no key and handles Indian languages in Chrome. Limits: Chrome only, and Chrome sends audio to Google's servers. Fine for a prototype, not for patient data in production (see SAFETY.md).
- **Rule extractor as default.** Judges start the app without keys, so the main flow cannot depend on an LLM. The LLM only improves messy input.
- **Danger rules in code.** Predictable, testable, reviewable by a doctor line by line.
- **Interfaces around speech and extraction.** Lets us swap in Whisper or a cloud engine without touching the UI.
- **Device voice first, server voice only when needed.** A voice already installed on the phone costs nothing and works offline. If the device has no voice for Marathi/Tamil/Telugu, `SpeechOutput` calls `/api/tts` (Gemini) so the reply still plays. The key stays on the server; users install nothing.

## Data flow

```
speech -> transcript + confidence
  -> low confidence? ask again (max 2), then tap fallback
  -> NumberParser + HealthDictionary normalise
  -> Extractor -> draft visit
  -> DangerRules(draft) -> flags
  -> read-back -> haan / correction (one field)
  -> confirmed -> VisitStore -> SyncQueue
```

## Visit record

```json
{
  "id": "uuid",
  "patient_name": "",
  "age_or_pregnancy_month": "",
  "symptoms": [],
  "readings": {"bp": "", "weight": "", "temperature": "", "sugar": ""},
  "given": [],
  "danger_flag": false,
  "danger_reason": "",
  "referral_advised": false,
  "next_visit": "",
  "language": "",
  "confirmed_by_user": true,
  "created_at": "",
  "sync_status": "pending"
}
```

## Repo layout

```
/
├─ docker-compose.yml
├─ Dockerfile
├─ .env.example
├─ README.md
├─ public/            manifest, service worker, icons
├─ src/
│   ├─ speech/        WebSpeechInput, TypedInput, SpeechOutput, cloudTts
│   ├─ extract/       RuleExtractor, LlmExtractor, NumberParser, dictionary
│   ├─ safety/        DangerRules
│   ├─ store/         VisitStore, SyncQueue
│   └─ ui/            screens
├─ tests/
└─ docs/
```

## Docker

- One service, port `3000:3000`.
- Builds and serves the app; starts with no `.env`.
- `.env.example` lists optional `LLM_API_KEY` with a placeholder. If unset, the UI shows "LLM key not set, using offline extractor".
- Optional `GEMINI_API_KEY` enables server-side spoken replies on devices with no regional voice. If unset, replies use device voices only.
- Microphone access works on `localhost`, which is why the port mapping matters.

## Failure handling

| Failure | Behaviour |
|---|---|
| Mic denied or unsupported browser | Switch to typed input and say why |
| Low confidence | Say "Awaaz saaf nahi aayi", retry twice, then tap fallback for that field |
| No LLM key | Rule extractor, notice shown |
| Offline | Save locally, badge "Waiting for network" |
| No local voice for a language | Try `/api/tts` (Gemini) when configured, then the browser's online TTS via `utterance.lang`; show text and play a tone only if all fail |
