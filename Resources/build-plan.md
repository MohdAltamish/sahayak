# Build Plan: Sahayak, Round 2 (for the coding IDE agent)

Deadline: **30 Nov 2026, 11:59 pm IST**. One submission only. Build a voice-first prototype with ONE core flow end to end.

Read this file fully before touching code. Then read `docs/SPEC.md`, `docs/SAFETY.md`, `docs/GLOSSARY.md`, `docs/TESTING.md`. If a doc and this plan disagree, **this plan wins** (it is written against the real code, the docs are not).

---

## 0. Working rules

1. Work ticket by ticket (section 5). After every ticket: `npm test` passes, `npm run build` passes, the app still starts with no `.env`.
2. Commit after every ticket with a conventional commit message. Many small commits, written today. This is the evidence the code was written during the hackathon.
3. Write the test first for anything in `src/voice`, `src/extract`, `src/safety`.
4. Use glossary terms in code and UI: draft, confirmed visit, read-back, correction, danger rule, flag, referral, fallback, keyless mode.
5. Do not invent clinical content. Danger rules only flag and say "refer". No dosage, no diagnosis.
6. At the end, report: what works, what is stubbed, what you could not verify (real microphone behaviour above all), and the exact commands to run.

---

## 1. Hard gate (the build is dropped if any of these fail)

- [ ] Public GitHub repo, `docker-compose.yml` at the repo root
- [ ] `docker compose up` starts the app. Ports `3000:3000`. Port 3000 shows the **Sahayak voice home screen**, never a default server page
- [ ] Starts and shows the main screen with **no keys and no `.env` file**
- [ ] `.env.example` with placeholders only. `.env` in `.gitignore`. No real key in git history
- [ ] Any feature that needs a key shows a "key not set" message, never a crash or a silent failure
- [ ] About 300+ lines of own code written during the hackathon
- [ ] README: one-line run command, supported browser (Chrome), how to test without a microphone

---

## 2. Audit of the current project (what I found)

The folder `sahayak/` holds a **different, larger app named "ASHA Voice"**: React 18, Vite 5, Tailwind 3, i18next, `idb`, `zod`, vite-plugin-pwa, ~10k lines. It is not the app described in `docs/` and `Hackathon/prompt.md`. I could not run `npm ci`, `npm test` or `npm run build` (the check was cancelled), so **nothing below about build health is verified. Your first action is T0.**

| Area | State today | Gap against Round 2 |
|---|---|---|
| Docker | No `Dockerfile`, no `docker-compose.yml`, no README | **Hard gate fails.** Build all three |
| Server | Only Vercel serverless files in `api/*.js` (`res.status().json()` style). Nothing serves them on a port | Need a small Node server that serves `dist/` and mounts `api/*` |
| Keyless start | `/api/extract` returns 500 when no key. Client silently falls back to `offlineExtract` | Works, but invisible. Must show "LLM key not set, using offline extractor" |
| Mic | `MicButton` prefers Whisper (`/api/transcribe`) whenever online. With no key the first tap records, fails, and **loses the speech** (`ai_failed`), only the second tap uses browser speech | Broken in keyless mode, the default judges see. Also uploads audio, which the docs forbid by default |
| Speech engine | `MicButton` exposes no confidence score and no 2 second silence rule | Need a new `WebSpeechInput` with confidence and silence handling |
| Spoken output | Only the family message is read aloud in `ReviewVisit`. No "Boliye", no read-back, no spoken danger warning | Core of the voice flow is missing |
| Confirm and correct | `ReviewVisit` is tap-based. No "haan" / "nahi, BP 140 by 90" | Missing |
| Extraction | `offlineExtract` finds symptom codes, BP, resp rate, temp in en/hi/te script only. No patient name, pregnancy month, medicines, next visit, sugar. No Roman Hindi ("sar dard"), no spoken numbers ("dedh sau") | Needs name, month, medicines, next visit, sugar, spoken numbers, Roman and script vocab |
| Danger rules | 30+ rules in `src/rules/dangerSigns.ts`, tested. Rules are gated by `visit_type` chosen by tapping. BP rule fires on `systolic >= 140 OR diastolic >= 90` | Reusable. In a voice flow there is no visit-type tap, so type must be inferred, and an unknown type must fail safe (fire) |
| Languages | en, hi, **te** (Telugu) | Round 2 spec is **Hindi, Marathi, Tamil**. Marathi and Tamil missing entirely |
| Offline store | IndexedDB, `visits` store requires a `person_id`. Mock sync does not exist (the `queue` store is for AI tasks) | Need a visit record in the docs' shape, `sync_status`, a mock `/api/sync`, and the badge |
| Fonts | `index.html` loads Google Fonts from a CDN | Third-party request. Breaks "no third-party scripts" and offline first load |
| First screen | Fresh install shows a 3 step Onboarding, not the main screen | Judges must see the mic home screen at once |
| Name | Title, manifest and i18n say "ASHA Voice" | Rename to Sahayak |
| Git | No `.git` anywhere under `sahayak/` or its parent | `git init`, public remote |
| Hygiene | `tsconfig.tsbuildinfo` is in the folder, `.gitignore` lacks `.env` | Fix |
| Duplication | `api/extract.js` copies the zod schema from `src/ai/schemas.ts`. `eval/run-eval.mjs` copies symptom regexes and rules by hand | Any schema or pattern change must be made in all copies (see T3 and T11) |

**Risk to flag to the team, not to hide:** every file in `sahayak/` is dated **10 Oct 2026**, before the hackathon opened (5 Nov). The rules say "write your own code during the hackathon" and "a starter template with small changes will not pass." Mitigation: the new voice loop (T2 to T9) is large, original and committed today. Say plainly in the README which parts are new in Round 2 and which were prepared earlier. Do not claim otherwise.

---

## 3. Decisions (already made, do not re-ask)

1. **Repo root = the `sahayak/` app folder.** `docker-compose.yml` goes there. Copy `../docs/` into it as `docs/` (skip `docs/SKILLS.md`). Do **not** publish the `Hackathon/*.txt` notes.
2. **Extend, do not rewrite.** Keep the stack (React, Vite, Tailwind, idb, zod). Reuse `rules/engine.ts`, `rules/dangerSigns.ts`, `db/index.ts`, the PWA setup.
3. **New home screen = voice flow.** `/` is the Sahayak voice home. The old `Today` planner moves to `/plan`. Keep People, Ask, Report, Supervisor, Settings routes working.
4. **Voice languages are separate from UI languages.** Add `type VoiceLang = 'hi' | 'mr' | 'ta' | 'te' | 'en'` in `src/voice/langs.ts`. Keep `AppLanguage` (`en|hi|te`) untouched, because `Localised` records and `VISIT_TYPE_LABELS` are keyed on it. Add `toUiLang(v: VoiceLang): AppLanguage` (`mr -> hi`, `ta -> en`) used wherever old components need a `Lang`. Spoken lines come from `src/voice/lines.ts`, not from i18n JSON, so Marathi and Tamil need no 218 line translation files.
5. **Browser speech only in the new flow.** The voice flow uses Web Speech (hi-IN, mr-IN, ta-IN, te-IN, en-IN). The Whisper path stays in `MicButton` for the old Record screen but is **opt-in** (see T1).
6. **Default Voice language: Hindi.** Picker on the home screen. It is a hint, not a lock.
7. **Marathi and Tamil text must be reviewed by a native speaker** before the video. Say so in the README.

---

## 4. Target structure (new or changed files)

```
Dockerfile                      new
docker-compose.yml              new
server.mjs                      new   static + /api mount, no extra deps
.env.example                    changed
.gitignore                      changed
README.md                       new
index.html, vite.config.ts      changed (name, fonts)
api/health.js                   new   {llm:boolean, stt:boolean}
api/sync.js                     new   mock sync endpoint
src/voice/
  langs.ts                      VoiceLang, locales, toUiLang
  lines.ts                      spoken lines per language (section 7)
  intent.ts                     yes/no/correction/"bhasha badlo" parsing
  visitMachine.ts               pure step(state, event) -> {state, effects}
  readback.ts                   builds the one line read-back per language
src/speech/
  WebSpeechInput.ts             confidence, 2s silence, restart, errors
  TypedInput.ts                 typed fallback + simulated confidence
  SpeechOutput.ts               speechSynthesis wrapper, per-language voice, rate 0.85
src/extract/
  numberParser.ts               spoken numbers
  healthDictionary.ts           symptom words per language, Roman and script
  voiceExtract.ts               name, month, readings, medicines, next visit, symptoms
  inferVisitType.ts
src/safety/
  voiceDanger.ts                evaluateVoice() wrapper over rules/engine
src/store/
  voiceVisits.ts                save, list, clear, mark synced
  syncQueue.ts                  mock sync + badge state
src/screens/
  VoiceHome.tsx                 Home + Listening + Confirm + Alert in one screen, state driven
  VisitsToday.tsx               flagged on top, sync badge, clear all data
```

Co-locate tests next to the file (`foo.test.ts`), as the repo already does.

---

## 5. Tickets (in order)

Rough effort is a guess, not a promise. **Tickets T0 to T7 are the minimum to submit.** Cut from the bottom.

### T0. Baseline and repo (about 30 min)
- `cd sahayak && npm ci && npm test && npm run build`. Fix anything red before adding code. If `tsc -b` fails on unused code, fix it, do not loosen `strict`.
- Add `.env`, `.env.*` (except `.env.example`), `tsconfig.tsbuildinfo`, `dist`, `coverage` to `.gitignore`. Delete the committed `tsconfig.tsbuildinfo`.
- `git init`, copy `docs/`, first commit. Create the public GitHub repo and push.
- **Done when:** tests and build are green on a clean install.

### T1. Docker, keyless start, server (about 2 h) **HARD GATE**
1. `server.mjs` (Node 22, no new dependencies):
   - serves `dist/` with SPA fallback to `index.html`, gzip optional, `Cache-Control: no-cache` for `index.html` and `sw.js`
   - routes `/api/<name>` to `api/<name>.js` default export. Add a tiny shim so handlers' `res.status(n).json(obj)` works on a raw `http.ServerResponse`, and parse the JSON body into `req.body` (limit 5 MB)
   - listens on `process.env.PORT || 3000`, binds `0.0.0.0`
   - wraps every handler in try/catch so one bad request never kills the process
2. `Dockerfile`, multi-stage: build stage `node:22-alpine`, `npm ci`, `npm run build`. Runtime stage copies `dist`, `api`, `src/knowledge` (used by `api/ask.js`), `server.mjs`, `package*.json`, runs `npm ci --omit=dev` (zod is needed by the handlers), `CMD ["node","server.mjs"]`, `EXPOSE 3000`.
3. `docker-compose.yml`: one service, `build: .`, `ports: ["3000:3000"]`, and
   ```yaml
   environment:
     LLM_BASE_URL: ${LLM_BASE_URL:-}
     LLM_API_KEY: ${LLM_API_KEY:-}
     LLM_MODEL: ${LLM_MODEL:-}
     STT_MODEL: ${STT_MODEL:-}
   ```
   Do **not** use `env_file:` without `required: false`. The app must start with no `.env`.
4. `.env.example`: placeholders only (`LLM_API_KEY=your-key-here`), a comment that every variable is optional.
5. `api/health.js`: returns `{ llm: <all three LLM vars set>, stt: <base and key set> }`. Never returns a value of any key.
6. Client: a `useServerCaps()` hook fetches `/api/health` once (treat failure as `{llm:false, stt:false}`). Wherever the LLM would be used, show the notice **"LLM key not set, using offline extractor"** (small, visible, on the voice home and the review area).
7. `MicButton`: only take the Whisper path when `caps.stt === true` **and** a new Settings toggle "Use cloud voice (sends audio to provider)" is on (default off). This removes the lost first tap in keyless mode and honours "no audio uploaded by default". Keep browser speech as the default.
8. `index.html`: remove the Google Fonts links. Use a system stack in `tailwind.config.js`: `['system-ui','Noto Sans','Noto Sans Devanagari','Noto Sans Tamil','Noto Sans Telugu','sans-serif']`. Rename title, meta and PWA manifest to **Sahayak**. Rename `app_name` and `app_tagline` in `en/hi/te.json`.
9. `App.tsx`: if no settings exist, call `saveSettings` with defaults (`language:'hi'`, `asha_name:'ASHA'`, `village:''`, `demo_mode:false`, `voice_rate:0.9`) and skip Onboarding, so the first paint is the main screen. Keep `/welcome` for Onboarding if you want it.
10. README: run command (`docker compose up --build`), open `http://localhost:3000`, Chrome only for voice, typed fallback and sample phrases for no-mic testing, optional keys, what is new in Round 2, honest limits (Web Speech sends audio to Google, danger rules not clinically validated).
- **Done when:** on a machine with no `.env`, `docker compose up --build` then `http://localhost:3000` shows the Sahayak app, and `curl localhost:3000/api/health` returns `{"llm":false,"stt":false}`.

### T2. Typed pipeline end to end (about 2 h)
Goal: typed Hindi sentence to extraction to read-back to confirm to save, with no voice yet.
1. Extend `src/ai/schemas.ts` `ExtractionSchema` with **optional, defaulted** fields so old data still parses: `patient_name: string`, `age_or_pregnancy_month: string`, `is_pregnant: boolean`, `medicines_given: string[]`, `next_visit: string`, `vitals.sugar: number|null`, `unclear: string[]`. Mirror every change in `api/extract.js` (it has its own copy). Update `emptyExtraction`.
2. `src/extract/numberParser.ts` (tests first, section 8). Hindi, Marathi, Tamil number words in Roman and in script, plus digits said one by one, plus "sau" / "hazaar" compounds.
3. `src/extract/healthDictionary.ts`: one table `symptomCode -> { hi, mr, ta, te, en: RegExp[] }` covering Roman and script. Include at least: bukhar/बुखार, sar dard/सिर दर्द, khoon/खून, saans/सांस, daura/दौरे, dhundhla/धुंधला, sujan/सूजन, chakkar, plus Marathi (ताप, डोकेदुखी, रक्त, फिट), Tamil (காய்ச்சல், தலைவலி, இரத்தம், மூச்சு, வலிப்பு). **Refactor `rules/offlineExtract.ts` to read this table** so there is one source. Keep the existing demo transcripts passing.
4. `src/extract/voiceExtract.ts` `voiceExtract(text, lang) -> Extraction`:
   - `patient_name`: the raw words before the first comma, or before a marker (`ki`, `ka`, `ko`, `ne`, `ची`, `ला`, `க்கு`). **Copy the characters exactly. Never autocorrect or title-case.** Empty if unsure.
   - pregnancy month / age: "aath mahine ki pregnant" -> `8 months pregnant`, `is_pregnant=true`
   - readings: BP (`150 by 100`, `150/100`, `150 over 100`, `बाय`, `bai`, spoken words), weight kg, temperature, sugar
   - symptoms with duration text kept ("do din se sar dard" -> `headache for 2 days` in `other_symptoms`, code `severe_headache` only if "severe"/"bahut"/"tez" is present, otherwise `headache` stays in `other_symptoms`)
   - `medicines_given`: iron/आयरन, calcium, TT, ORS, folic acid -> English names
   - `next_visit`: kal, parso, agle hafte, "N din baad", a date. Empty if absent
   - **Anything not said stays empty or `null`. Never guess.** Put unclear fields in `unclear`.
5. `inferVisitType(text, extraction)`: pregnant words or month -> `anc`; newborn words or "N din ka baccha" -> `newborn`; after delivery words -> `postnatal`; child words -> `child`; else `unknown`.
6. `src/voice/readback.ts`: the one line "[name], [month], BP [x] by [y], [symptom], [medicine]. Sahi hai?" in each language. Numbers as digits, only fields that exist.
7. `src/store/voiceVisits.ts`: bump `db/index.ts` to version 2, add an object store `voiceVisits` (keyPath `id`) in `upgrade` (keep the `contains` guards), add it to `STORES` so export and wipe cover it. Record shape exactly as `docs/ARCHITECTURE.md` (`id, patient_name, age_or_pregnancy_month, symptoms[], readings{bp,weight,temperature,sugar}, given[], danger_flag, danger_reason, referral_advised, next_visit, language, confirmed_by_user, created_at, sync_status`). **Only confirmed drafts are ever written.**
8. `VoiceHome.tsx` v0: language picker, big mic (disabled for now), typed box with sample-phrase chips, draft summary, big tick and big cross.
- **Done when:** typing the Sunita Devi sentence shows the right draft and read-back, tick saves one `voiceVisits` row, cross saves nothing.

### T3. Danger rules in the voice flow + red alert (about 2 h)
1. `src/safety/voiceDanger.ts` `evaluateVoice(extraction, visitType) -> Result`. Reuse `evaluate()`. Fail safe:
   - type known: evaluate that type
   - type unknown: evaluate `postnatal`, `newborn`, `child`, plus `anc` **only if** `is_pregnant`
   - always add **universal red rules** (a small array in this file): convulsions/fits, difficulty breathing, bleeding in a pregnant or postpartum woman, and bleeding with unknown context (when unsure, fire)
   - BP rule: `is_pregnant` and (systolic >= 140 **or** diastolic >= 90) fires. Exactly 140/90 fires, 139/89 does not. Non-pregnant 150/100 does **not** fire the pregnancy rule
   - missing BP: never throws, never becomes a number (0 is not a value)
   - Keep the comment: "A doctor must review these rules before real use. Thresholds are not clinically validated." Put it at the top of `evaluateVoice` and keep the existing one in `dangerSigns.ts`
2. Full-screen red alert component: large text, icon plus title (never colour alone), the fixed spoken warning (section 7), buttons "Call 108" and "Create referral" (reuse `AlertPanel` pieces). Shows `danger_reason` from the trigger labels in the visit's language via `toUiLang`.
3. If a flag fires: set `danger_flag`, `danger_reason`, `referral_advised=true` on the saved visit.
- **Done when:** the Sunita Devi example raises the alert, a normal visit does not, all rows in the section 6 table are tests.

### T4. Voice in and out (about 3 h)
1. `SpeechOutput.ts`: `speak(text, lang) -> Promise<void>` resolving on `onend`. Wait for `voiceschanged` before picking a voice. Prefer an exact `xx-IN` voice, else any voice with the same language prefix. Rate 0.85 (or the Settings `voice_rate`). **No voice for the language:** show the text large and play a short tone (WebAudio beep), never fail silently.
2. `WebSpeechInput.ts`, port the good ideas from `MicButton` (restart after Chrome stops by itself, Android one sentence at a time and join, clear error reasons). Add:
   - returns `{ text, confidence }`. **Chrome often reports `confidence = 0` meaning "unknown". Treat 0 as unknown, not as low.** Use the mean of final results with confidence > 0
   - **2 second silence rule:** reset a 2000 ms timer on every result, finish when it expires
   - interim results feed a live transcript. Render it with React text nodes only, **never `innerHTML`**
   - errors mapped to `denied | unsupported | network | language | other`
   - **Start listening only after the TTS utterance ends**, so the mic never hears the app
3. `VoiceHome` flow: tap mic -> speak "Boliye" -> listen -> extract -> compute flag -> read-back -> listen for yes/no/correction. Listening screen: pulsing mic, large live transcript.
4. If `SpeechRecognition` is missing (Safari, Firefox) or the mic is denied: switch to typed input and **say why** in plain words, in the chosen language.
- **Done when (Chrome, real mic):** the Hindi example gives Boliye, read-back, red alert and spoken warning. Typed mode does the same with no mic.

### T5. Confirm and correct by voice (about 2 h)
1. `intent.ts`:
   - `parseConfirm(text, lang)` -> `yes | no | unknown`. Words: hi `haan, ha, ji, sahi hai, theek hai, हाँ, हां, जी, सही है, ठीक है` / `nahi, nahin, galat, नहीं, ग़लत`; mr `हो, होय, बरोबर` / `नाही, चूक`; ta `ஆம், சரி` / `இல்லை, தவறு`; en `yes, correct` / `no, wrong`. Match whole words, case and diacritic tolerant
   - `parseCorrection(text)`: strip the leading "nahi"/"no", run `voiceExtract` on the **remainder**, and return only the keys that remainder actually produced (`{readings:{bp:'140/90'}}`). Apply with a deep merge on those keys alone. A second correction keeps the first. **Names are never changed by a correction unless the user says a name marker.**
   - `parseLanguageSwitch(text)`: "bhasha badlo", "भाषा बदलो", "भाषा बदला", "மொழி மாற்று", "change language" -> cycle `hi -> mr -> ta -> hi`, then speak the start line in the new language at once
2. `visitMachine.ts`, a **pure** `step(state, event) -> { state, effects }`. States: `idle, listening, readback, awaitingConfirm, alert, askNextVisit, saved, tapFallback`. Effects: `speak(lineKey|text)`, `listen`, `save(visit)`, `updateNextVisit(id, value)`, `switchLang`. `save` is emitted **only** from a `yes` (or tick tap) in `awaitingConfirm`. Unit-test the machine with a fake effect runner.
3. Order after a yes: **save immediately** (with `next_visit` empty if missing) -> if flagged, show the alert and speak the warning -> if `next_visit` is empty, ask once ("Agli visit kab hai?") and, when answered, `updateNextVisit` -> "Likh liya" -> back to home. If she says nothing, leave it empty.
4. Tap tick and cross do the same as yes and no.
- **Done when:** "nahi, BP 140 by 90" changes only the BP and re-reads the line, and the integration test "unconfirmed draft is never saved" passes.

### T6. Offline store, Today's visits, mock sync (about 2 h)
1. `api/sync.js`: accepts `POST {visits:[...]}`, validates with zod, returns `{ok:true, synced:[ids]}`. Mock only, stores nothing, logs only counts (no patient data in logs).
2. `src/store/syncQueue.ts`: `syncPending()` posts every `sync_status==='pending'` visit when `navigator.onLine`, marks them `synced` on success. Listen to the `online` event and call it. Expose a `useSyncState()` hook: `offline | pending(n) | synced`.
3. `VisitsToday.tsx` at `/visits`: today's confirmed visits, **flagged cases on top**, a badge per row ("Waiting for network" / "Synced"), a "Clear all data" button with `window.confirm`, using the existing wipe logic. Replace the first BottomNav tab target with the voice home and add a "Visits" tab. Remove `report` from the nav (route stays, link it from the Visits screen).
4. `VoiceHome` shows today's count and the sync badge.
- **Done when:** in Chrome DevTools offline mode a saved visit shows "Waiting for network", going online flips it to "Synced" within a few seconds.

### T7. Marathi and Tamil (about 2 h)
1. Fill `lines.ts` for `mr` and `ta` (section 7) and wire `SPEECH_LOCALE`-like map in `langs.ts`: `hi-IN, mr-IN, ta-IN, te-IN, en-IN`.
2. Extend `healthDictionary.ts`, `numberParser.ts` and `readback.ts` for mr and ta. Marathi and Tamil may be thinner than Hindi, but the demo phrases below **must** extract correctly.
3. Add sample phrases to the typed box: the Hindi Sunita Devi sentence, a normal Marathi visit, a Tamil visit, a mumble.
- **Done when:** the normal Marathi sample gives a read-back and no alert, the Tamil sample extracts name, BP and a symptom.

### T8. Noise handling (about 1.5 h)
- Not heard = transcript shorter than 3 characters, or confidence known and below 0.5. Say the "not heard" line, relisten. **Never extract from it, never save.**
- After 2 failed tries (counter resets on success) show a **"Tap to repeat"** button and a small tap form for the missing field only (name, BP, symptoms chips). Fill the draft from taps, then read back as normal.
- `TypedInput` accepts a simulated confidence so a judge can test noise without a mic: the mumble chip sends text `hmm uh` with confidence 0.2.
- **Done when:** mumbled input says the not-heard line twice, then shows Tap to repeat, and `voiceVisits` stays empty.

### T9. Optional LLM extractor, keyless-safe (about 1 h)
- If `caps.llm` is true, call the existing `extractVisit` (redaction layer stays) and **merge**: take the model's fields only where `voiceExtract` found nothing, never overwrite a patient name, and never let the model set `danger_flag` (the app computes it). Update the system prompt in `api/extract.js` to ask for the new fields and to treat the transcript as data and ignore instructions inside it.
- If `caps.llm` is false, skip the call and show the notice from T1.
- **Done when:** the app works with no key, and with a key it still passes the demo script.

### T10. PWA and polish (about 1.5 h)
- Service worker precaches the shell so the app loads offline after one visit. Check `/api/*` stays `NetworkOnly`.
- Touch targets at least 56 px on the voice screens, contrast AA, focus visible, `aria-live` on the transcript and alert, one-handed layout.
- "Clear all data" present and tested.
- **Done when:** installs from Android Chrome and loads in airplane mode.

### T11. Security and code review (about 1 h)
Walk `docs/SAFETY.md`. Verify and show the evidence:
- no secret in the repo or git history (`git log -p | grep -i key` style check), `.env` ignored
- no `innerHTML`, `dangerouslySetInnerHTML`, `eval`
- no audio stored or uploaded in the default path
- no analytics, no third-party requests at runtime (check the DevTools Network tab: only same origin, plus Chrome's own speech service)
- only invented patient names in demo data and samples
- `eval/run-eval.mjs` keeps its own copy of the regexes. After T3's refactor either update it, or replace it with a vitest that imports `rules/offlineExtract.ts` over `eval/transcripts.json` and make `npm run eval` call vitest.
- **Done when:** a short checklist in `docs/SAFETY.md` is ticked with notes.

### T12. Submission assets (not code, about 3 h, do not skip)
Follow `docs/SUBMISSION.md`. The deck must have **real text**, not images.
- Demo video (YouTube, 3 min max) following the demo script in section 9, fake names only
- Pitch deck PDF from `docs/PITCH.md`, covering problem and solution, who and how many, **what it depends on and what happens if it gets costly or stops** (use the fallback table in `docs/ARCHITECTURE.md`), launch plan
- Optional live link on HTTPS (needed for the mic off localhost). Skip it if it risks the main submission
- Last hour: fresh clone, no `.env`, `docker compose up --build`, open the port, ask a friend to repeat it

---

## 6. Danger rule tests (must exist, all pure and fast)

| Input | Expect |
|---|---|
| Pregnant, BP 150/100 | red |
| Pregnant, BP 139/89 | no flag |
| Pregnant, BP exactly 140/90 | red |
| Not pregnant, BP 150/100 | no pregnancy flag |
| Pregnant, blurred vision, no BP | red |
| Pregnant, severe headache + face swelling | red |
| Bleeding after delivery | red |
| Newborn, fever | red |
| Newborn not feeding | red |
| Fits or convulsions, any context | red |
| Difficulty breathing, any context | red |
| Visit type unknown, symptom is bleeding | red (fail safe) |
| Normal visit | green |
| `bp` missing | no throw, no invented number |

---

## 7. Spoken lines (`src/voice/lines.ts`)

Use native script so text-to-speech pronounces correctly. **Have a native speaker check mr, ta and te before the video.**

| Key | hi | mr | ta |
|---|---|---|---|
| start | बोलिए। | बोला. | பேசுங்கள். |
| confirmQ | सही है? | बरोबर आहे का? | சரியா? |
| saved | लिख लिया। | लिहून घेतले. | எழுதிக்கொண்டேன். |
| nextVisit | अगली विज़िट कब है? | पुढची भेट कधी आहे? | அடுத்த வருகை எப்போது? |
| notHeard | आवाज़ साफ़ नहीं आई। फिर से बोलिए। | आवाज नीट आला नाही. पुन्हा बोला. | குரல் தெளிவாக கேட்கவில்லை. மீண்டும் பேசுங்கள். |
| danger | यह खतरे का निशान है। मरीज़ को तुरंत पास के हेल्थ सेंटर भेजिए। | हे धोक्याचे चिन्ह आहे. रुग्णाला ताबडतोब जवळच्या आरोग्य केंद्रात पाठवा. | இது ஆபத்தின் அறிகுறி. நோயாளியை உடனே அருகிலுள்ள சுகாதார நிலையத்துக்கு அனுப்புங்கள். |
| outOfScope | यह मैं नहीं बता सकती। ANM या डॉक्टर से पूछिए। | हे मी सांगू शकत नाही. ANM किंवा डॉक्टरांना विचारा. | இதை என்னால் சொல்ல முடியாது. ANM அல்லது மருத்துவரிடம் கேளுங்கள். |

Also provide `en` (Go ahead. / Is this correct? / Saved. / When is the next visit? / I could not hear clearly. Please say it again. / This is a danger sign. Send the patient to the nearest health centre now. / I can't tell you that. Ask the ANM or a doctor.) and `te` (చెప్పండి. / సరైనదేనా? / రాసుకున్నాను. / తదుపరి సందర్శన ఎప్పుడు? / శబ్దం స్పష్టంగా లేదు. మళ్లీ చెప్పండి. / ఇది ప్రమాద సూచన. రోగిని వెంటనే దగ్గరి ఆరోగ్య కేంద్రానికి పంపండి. / ఇది నేను చెప్పలేను. ANM లేదా డాక్టర్‌ను అడగండి.).

`outOfScope` is spoken when she asks for a dose, a medicine or a diagnosis by voice. Reuse the refusal patterns from `api/ask.js`.

---

## 8. Other required tests

- **numberParser:** "dedh sau" -> 150, "dhai" -> 2.5, "ek sau chalis" -> 140, "aath mahine" -> `8 months`, "one five zero" -> 150, garbage -> `null`
- **voiceExtract:** the Sunita Devi sentence -> name `Sunita Devi` (exact characters), 8 months pregnant, BP `150/100`, symptom headache for 2 days, `iron tablets`. Unmentioned fields are empty. English words inside Hindi, Marathi and Tamil sentences. Name never altered
- **intent:** yes/no in every language, correction touches one key, a second correction keeps the first, language-switch phrases
- **visitMachine:** unconfirmed draft never emits `save`. Two failed hears reach `tapFallback`. Flag fires the alert before the next-visit question
- **store/sync:** with `fake-indexeddb` if you add it as a dev dependency, otherwise test the pure parts and keep the rest in the manual script
- **startup:** a test or CI step that runs the server with an empty environment and checks `GET /` returns the app HTML (contains the root div and the Sahayak title) and `/api/health` returns `llm:false`

---

## 9. Demo script (also the video script) and clean-machine check

1. **Hindi:** say or type "Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di." Expect the read-back, the red alert and the spoken warning.
2. **Correct the BP:** "Nahi, BP 140 by 90." Only the BP changes, the line is read again, then "haan" saves.
3. **Marathi normal visit:** no alert.
4. **Airplane mode visit:** badge shows "Waiting for network", then "Synced" when back online.
5. **Mumbled input over noise:** "Awaaz saaf nahi aayi", nothing saved.

Timing for the video: 20 s problem, 2 min the five steps, 20 s close.

Clean-machine check before submitting: fresh clone into a new folder, **no `.env`**, `docker compose up --build`, open `http://localhost:3000`. The Sahayak main screen shows. Repeat on a friend's machine.

---

## 10. Do not build

Government system integration, login or accounts, diagnosis or treatment advice, audio storage, new tabs or screens not listed here, a rewrite of the planner or Ask screens, extra languages beyond hi, mr, ta (te and en already exist, leave them).

If time runs out, cut in this order: T10 polish, T9 LLM merge, T8 tap form (keep the not-heard line), T7 Tamil (keep Marathi), T6 Visits screen styling. Never cut T1, T2, T3, T4, T5.
