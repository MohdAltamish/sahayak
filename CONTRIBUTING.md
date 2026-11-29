# Contributing to Sahayak

Thanks for helping. Sahayak is a hackathon prototype for ASHA workers, so a few rules matter more than usual.

## Set up

```bash
cd sahayak
npm ci
npm run dev          # http://localhost:5173
npm test             # vitest
npm run build        # tsc -b && vite build
node server.mjs      # after a build, http://localhost:3000 with the /api routes
```

Node 22 or newer. Use Chrome to test voice. No keys are needed for any of this.

## Rules that must not break

1. **Keyless mode.** The app must start and show its main screen with no `.env` and no keys. A feature that needs a key shows a "key not set" message.
2. **Never save an unconfirmed draft.** Only a spoken or tapped yes saves a visit.
3. **Never guess.** Fields the user did not say stay empty. Names are never autocorrected.
4. **Danger rules are plain code.** Any change to `src/rules/dangerSigns.ts` or `src/safety/voiceDanger.ts` needs tests, including the edge cases (139/89 does not fire, 140/90 fires, missing BP). When unsure, a rule fires. Flag and refer only, never diagnose or advise treatment.
5. **Clinical content needs a clinician.** Do not change thresholds or wording from memory. Cite the source and ask a qualified person to review.
6. **No real patient data.** Use invented names in code, tests, screenshots and videos.
7. **No secrets in git.** Never commit `.env`, API keys or the Expo `.env.local`. Use placeholders in `.env.example`.
8. **No audio storage, no analytics, no third-party scripts, no CDN fonts.**
9. **Render text safely.** No `innerHTML` or `dangerouslySetInnerHTML` for transcripts or names.

## Language changes

Spoken lines (`src/voice/lines.ts`), the health dictionary and number words for Marathi, Tamil, Telugu and Hindi need a **native speaker's review** before they are called done. Say in the pull request who reviewed them.

## Style

- Use the glossary terms in code and UI: draft, confirmed visit, read-back, correction, danger rule, flag, referral, fallback, keyless mode (see `docs/GLOSSARY.md`).
- Follow the CareClose tokens in `docs/design-system.md` and `docs/ui-ux-structure.md`: 56px touch targets, 16px minimum body text, no shadows, never colour alone.
- Write the test first for anything in `src/voice`, `src/extract` or `src/safety`.
- Keep functions small and comments honest.

## Commits and pull requests

- Use conventional commits, for example `feat: add Tamil read-back` or `fix: keep BP when correcting symptoms`.
- Keep each pull request to one change. `npm test` and `npm run build` must pass.
- Fill in the pull request template, including the safety checklist.

## Reporting bugs

Open an issue with the steps, the browser and device, and what you expected. For anything security related, follow `SECURITY.md` instead of opening a public issue.

## License

By contributing you agree your work is released under the MIT License in `LICENSE`.
