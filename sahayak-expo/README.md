<p align="center">
  <img src="assets/icon.png" alt="Sahayak Expo app logo" width="104" />
</p>

# Sahayak (Expo Android App)

> *"Built so a village health worker can speak a 30-second visit note at any doorstep — even with zero signal — and never lose a critical danger sign to late-night paperwork."*

Offline-first, voice-first visit logger and danger-sign checker for ASHA workers, built with **Expo SDK 58** (React Native 0.88, Expo Router, `expo-sqlite`, `expo-audio`, `expo-speech`). It is the native mobile companion to the web app in `../sahayak` and connects to the same `/api/*` backend (local `node server.mjs` or deployed Vercel URL).

Everything critical runs **100% offline** on the phone: keyword/number extraction, deterministic `RED` / `AMBER` / `GREEN` danger rules, daily priority planner, regional offline Q&A fallback, and local SQLite persistence. Connecting a Sahayak server unlocks live Gemini Assist, Live Voice replies, audio transcription, and visit sync.

## Screens & Features

| Route | Screen |
|---|---|
| `/` (tab) | **Speak**: record via `expo-audio` or type/tap a demo note, review & edit, run danger check, hear `expo-speech` readback, confirm & save |
| `/visits` (tab) | **Visits**: `Logged today` voice records & `Due next` priority queue (`buildPlan`) |
| `/assist` (tab) | **Assist**: 3 modes — **Chat** (`General`/`Fast` + citations + speak aloud), **Live Voice** (spoken Q&A turns), and **Transcribe** — with `हिंदी`, `मराठी`, `தமிழ்`, `తెలుగు`, `English` chips |
| `/people` (tab) | **People**: searchable household register, add person modal, and `Follow-ups` link |
| `/settings` (tab) | **Settings**: Sahayak server URL (`Save & test` / `Reset`), voice language & speed, cloud voice toggle, Light/Dark/System theme, Monthly report, data wipe |
| `/record` | Guided visit form (prefill from transcript or planned visit, live safety triage) |
| `/person/[id]` | Person profile, due items, referrals, vaccines, visit history, 1-tap call |
| `/report` | Monthly stats & shareable WhatsApp/PHC text report |
| `/supervisor` | Pending & completed follow-up referral register |

Also included across tabs: unified 3-column header (Account/Sign-in · Sahayak logo & title · Sync · Language · Theme), optional Firebase Google & Email Sign-In, stacked bottom-right **Assist** and **Speak** floating quick bubbles, and custom Sahayak Android Adaptive Icon assets.

## Run it on your phone (Expo Go)

1. Install Expo Go (SDK 58) on your phone.
2. Point `EXPO_PUBLIC_SAHAYAK_API_URL` at Vercel or a local server (optional — offline features work with none).
3. Start Expo and scan the QR code:
   ```bash
   npm install
   npx expo start -c
   ```

## Connect to Vercel or Local Server

In `.env.local` (git-ignored, `EXPO_PUBLIC_*` only — **never put `GEMINI_API_KEY` here**):

```bash
# Option A: deployed Vercel backend (works anywhere on 4G/Wi-Fi)
EXPO_PUBLIC_SAHAYAK_API_URL=https://sahayak-apx.vercel.app

# Option B: local laptop server on same Wi-Fi (run `node server.mjs` in ../sahayak)
# ipconfig getifaddr en0
EXPO_PUBLIC_SAHAYAK_API_URL=http://192.168.0.103:3000
```

You can override or reset this anytime inside the app under **Settings → Sahayak server**. Restart Expo with `npx expo start -c` after editing `.env.local`.

### Google Sign-In

- **Web (`npm run web`):** Uses Firebase `signInWithPopup` / `signInWithRedirect` automatically when `EXPO_PUBLIC_FIREBASE_*` is set (add `localhost` to Firebase Console → Authentication → Settings → Authorized domains).
- **Android / iOS EAS builds:** Add `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` (with package `org.sahayak.asha` and custom URI scheme enabled in Google Cloud Console) and/or `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` to `.env.local` (or `eas env:create`). Expo Go blocks `exp://` OAuth redirects, so use Email Sign-In in Expo Go or Google Sign-In on Web / EAS APK builds.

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

- **Latest Preview APK:** [Download APK (expo.dev)](https://expo.dev/artifacts/eas/-QJPHPE2wyc38yDJGAcmU0Fukw1RfKyKDG5nfgYPgnI.apk) · [Build Details](https://expo.dev/accounts/mohd-altamish/projects/sahayak-app/builds/d558f1f2-65f9-4ef2-ae75-d3410677d8fe)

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
