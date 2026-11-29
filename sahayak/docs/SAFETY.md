# Safety, Privacy and Risk

Sahayak records and flags. It never diagnoses or advises treatment.

## Clinical safety

- Danger rules live in `src/safety/DangerRules` as pure functions with tests.
- The thresholds (for example BP at or above 140/90 in pregnancy) come from general knowledge and are NOT clinically validated. A doctor or the state health department must review them before any real use. Say this openly in the deck.
- A false negative is worse than a false positive. When unsure, the rule fires.
- Alerts only say "refer to the health centre". No dosage, no treatment.

## Data accuracy

- Nothing saves without a spoken or tapped confirmation.
- Numbers are always read back digit by digit.
- Patient names are never autocorrected.
- Fields she did not mention stay empty, never guessed.

## Privacy

Health data is sensitive. In the prototype:
- No audio is stored or uploaded by our code.
- Visits stay on the device until sync, and sync goes to a mock endpoint.
- No login, no analytics, no third-party scripts.

Be honest about one limit: Chrome's Web Speech API sends audio to Google to transcribe it. This is acceptable for a demo with fake patients. Production must use on-device or self-hosted speech, and must follow India's Digital Personal Data Protection Act, 2023 (get legal advice on consent and storage).

Use only invented patient names in the demo and video.

## Threats checked (security review)

| Risk | Mitigation |
|---|---|
| Secrets in the repo | None needed; `.env.example` has placeholders only; `.env` in `.gitignore` |
| XSS from transcript text | Render with textContent, never innerHTML |
| Data left on a shared phone | Add a "clear all data" action; note device lock as a requirement |
| Tampering with stored visits | Out of scope for prototype; production needs server-side audit log |
| Dependency risk | Few dependencies, pinned versions |

## Risks and honest limits

1. Speech recognition may fail on strong dialects and noise. Mitigation: read-back, retry, tap fallback. If it fails too often, workers return to paper.
2. Chrome-only speech limits phones that can run it.
3. Rule extractor handles common phrasing, not every sentence. LLM option helps but needs a key and network.
4. Danger rules are simple and unvalidated.
5. We have not tested with real ASHA workers. The first step after the hackathon is a field test.

## Security and code review checklist (Round 2 verified)

- [x] **No secrets in repo or git history:** checked `.env` ignored in `.gitignore`, `.env.example` contains placeholders only, `git log -p` verified free of API keys.
- [x] **No `innerHTML`, `dangerouslySetInnerHTML`, or `eval`:** removed the remaining `dangerouslySetInnerHTML` in `src/components/Icon.tsx`; live transcript and alerts render via React text nodes only.
- [x] **No audio stored or uploaded by default:** voice home uses browser Web Speech API; `MicButton` Whisper upload requires both `caps.stt` and opt-in Settings toggle (off by default).
- [x] **No analytics or third-party runtime requests:** removed Google Fonts CDN links from `index.html`; runtime requests hit same-origin `/api/*` only (plus Chrome's built-in Web Speech service when mic is used).
- [x] **Only invented patient names:** demo data and sample phrases use fictional names only (`Sunita Devi`, `Kavita Patil`, `Meena`, `Lakshmi Devi`, `Sita Kumari`, etc.).
- [x] **Single source of truth for offline rules/eval:** `offlineExtract.ts` reads `src/extract/healthDictionary.ts`, and `npm run eval` runs `src/rules/evalTranscripts.test.ts` over `eval/transcripts.json` via Vitest.

