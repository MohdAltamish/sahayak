# Third-party notices

Sahayak's own code is under the MIT License (see `LICENSE`). It bundles or depends on the third-party material below. This file lists what is in the repository so you can check each license yourself. It is not legal advice.

## Bundled files

### Fonts (`sahayak/public/fonts/`)

| Font | Files | Source |
|---|---|---|
| Sen (400, 500, 600, 700, Latin subset) | `sen-latin-*-normal.woff2` | Google Fonts, "Sen" |
| DM Mono (400, Latin subset) | `dm-mono-latin-400-normal.woff2` | Google Fonts, "DM Mono" |

These files are self-hosted so the app makes no font requests to a CDN. As far as I know both families are published under the **SIL Open Font License 1.1**, but this repository does not yet include the license text or the copyright lines for them.

**To do before you publish:** open each family's page on Google Fonts, confirm the license, and add the exact copyright line and the full OFL 1.1 text (for example as `sahayak/public/fonts/LICENSE-OFL.txt`). The OFL asks that the copyright notice and license travel with the font files.

### Icons

`sahayak/public/icons/` and `sahayak/public/icons.svg` are the project's own app icons. `sahayak/src/components/Icon.tsx` draws inline line icons in code.

## Expo template (`sahayak-expo/`)

The React Native app started from an Expo project template. The file `sahayak-expo/LICENSE` is Expo's MIT license (Copyright (c) 2015-present 650 Industries, Inc.) and is kept as it came. It applies to the template files. Code added on top of it is covered by the root `LICENSE`.

## npm dependencies

Installed through `package.json` and not copied into this repository. Their licenses ship inside each package in `node_modules/`. Direct dependencies of the web app:

`react`, `react-dom`, `react-router-dom`, `i18next`, `react-i18next`, `idb`, `zod`, `firebase`, and the build and test tools `vite`, `@vitejs/plugin-react`, `vite-plugin-pwa`, `tailwindcss`, `postcss`, `autoprefixer`, `typescript`, `vitest`.

Direct dependencies of `sahayak-expo`: `expo`, `expo-router`, `expo-av`, `expo-speech`, `expo-sqlite`, `expo-file-system`, `expo-status-bar`, `react`, `react-native`, `react-native-screens`, `react-native-safe-area-context`, `react-native-svg`, `nativewind`, `tailwindcss`, `@firebase/app`, `@firebase/auth`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`.

To list every license in the dependency tree, run from `sahayak/` (this downloads a tool, review it first):

```bash
npx license-checker --summary
```

## Services the app can call (optional)

Off unless you set a key or turn the feature on. Their terms apply to you if you use them.

- **Browser speech (Web Speech API).** In Chrome, audio is sent to Google for transcription.
- **An OpenAI-compatible LLM endpoint** you configure with `LLM_BASE_URL`.
- **Google Gemini** if you set `GEMINI_API_KEY`.
- **Firebase Authentication** if you set the `FIREBASE_*` values.

## Clinical references

Danger-rule labels cite public Indian health guidance by name (MoHFW Mother and Child Protection card, Home Based Newborn Care, IMNCI). The text of those documents is not reproduced here. The rules are the authors' reading of general guidance and are **not clinically validated**.
