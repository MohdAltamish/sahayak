# Sahayak (Expo app)

Offline-first, voice-first visit logger and danger-sign checker for ASHA workers, built with
Expo SDK 58 (React Native 0.88, Expo Router). It is the mobile version of the web app in
`../sahayak` and talks to the same `/api/*` backend.

Everything important works with no network: extraction rules, danger rules, the visit planner,
and storage (SQLite on the phone). The server adds LLM extraction, Assist answers, audio
transcription and sync.

## Screens

| Route | Screen |
|---|---|
| `/` (tab) | Speak: record or type a visit, review, danger check, confirm and save |
| `/visits` (tab) | Today's visits and the due-visit plan |
| `/assist` (tab) | Assist chat and audio transcription |
| `/people` (tab) | People register |
| `/settings` (tab) | Server address, voice language and speed, cloud voice, theme, sign-in, data |
| `/record` | Form-based visit entry (prefill from a note, live danger check) |
| `/person/[id]` | Person profile, due items, referrals, vaccines, visit history |
| `/report` | Counts by period, visit type and referral status; share as text |
| `/supervisor` | Flagged cases (red first) for today or the last 7 days |

## Run it on your phone (Expo Go)

1. Install Expo Go (SDK 58) on the phone. Connect the phone and the computer to the same Wi-Fi.
2. Start the backend in another terminal:
   ```bash
   cd ../sahayak
   npm install
   node server.mjs        # listens on 0.0.0.0:3000, keyless mode by default
   ```
3. Point the app at the computer's Wi-Fi address in `.env.local`:
   ```bash
   ipconfig getifaddr en0                     # macOS; prints e.g. 192.168.0.101
   EXPO_PUBLIC_SAHAYAK_API_URL=http://192.168.0.101:3000
   ```
   You can also change it in the app under Settings → Sahayak server (this overrides the env value).
4. Start the app and scan the QR code:
   ```bash
   npm install
   npx expo start -c
   ```

Restart with `-c` after editing `.env.local`. `EXPO_PUBLIC_*` values are compiled into the app,
so never put secret keys there. LLM and speech keys belong in the server's `.env.local`.

### Voice recording

Recording sends audio to the server for transcription, so it is off until you turn on
**Settings → Use cloud voice**. The server also needs a speech key (`GEMINI_API_KEY`, or
`LLM_BASE_URL` + `LLM_API_KEY`); Settings shows "Speech-to-text off" when it has none. Without
it, type the visit or tap a demo transcript.

## Checks

```bash
npm run typecheck   # tsc --noEmit (typed routes come from `expo start`)
npm run lint        # expo lint
npm test            # jest-expo: rules, extraction, voice flow, 30-transcript safety eval, app helpers
npm run check       # all three
npx expo-doctor
```

## Build an installable Android APK (EAS)

```bash
npx eas-cli@latest login
# EAS cloud builds do not read .env.local. Set the public values for the preview environment:
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SAHAYAK_API_URL --value http://192.168.0.101:3000 --visibility plaintext
# repeat for each EXPO_PUBLIC_FIREBASE_* value if you use sign-in
npm run build:preview   # eas build --profile preview --platform android
```

`app.config.js` allows plain `http://` traffic in development and preview builds so the APK
can reach a laptop on the LAN. Production builds keep Android's default and need an `https://`
server (for example the web app deployed to Vercel).

The `development` profile needs a dev client: `npx expo install expo-dev-client` first.

## Project notes

- Routes live in `src/app/`; everything else in `src/` is shared logic and components.
- `src/visits/review.ts` is the single review-and-save path used by Speak and Record. A visit is
  only written after the ASHA confirms it.
- Danger rules (`src/rules`, `src/safety`) are code, not model output. The thresholds are not
  clinically validated and need a doctor's review before real use.
- Recording uses `expo-audio` (`src/speech/useVoiceRecorder.ts`); `expo-av` is not part of SDK 58.
