# Agent Skills for Sahayak

Only the skills that fit this project. Call them in your editor at the phase shown. Everything else in the installed list is skipped on purpose.

## Plan

| Skill | Use it for |
|---|---|
| spec-driven-development | Tighten `SPEC.md` against the Round 2 rules |
| planning-and-task-breakdown | Confirm the 12 tickets in `TICKETS.md` |
| domain-modeling | Keep `GLOSSARY.md` terms the same in code and UI |

## Design

| Skill | Use it for |
|---|---|
| software_architecture | Component layout in `ARCHITECTURE.md` |
| api-and-interface-design | The `SpeechInput`, `Extractor` and `VisitStore` interfaces, each with a keyless default |
| archify | Architecture and voice-flow diagram for the deck |

## Build

| Skill | Use it for |
|---|---|
| incremental-implementation | One working slice per ticket |
| tdd | Tests first, especially `DangerRules` and `NumberParser`. Use this or `test-driven-development`, not both |
| ponytail | Keep the code small. This is a prototype |
| frontend-design | Screens and layout |
| ui-ux-pro-max | Large touch targets, high contrast, one-handed use |
| fixing-accessibility | Contrast, focus and screen reader pass |
| debugging-and-error-recovery | Mic, speech and offline failures |

## Verify

| Skill | Use it for |
|---|---|
| webapp-testing | Run the five-step demo script in a real browser |
| browser-testing-with-devtools | Check the PWA, offline mode and the service worker |
| security-and-hardening | The risk table in `SAFETY.md` |
| review-security | No secrets, `textContent` only, clear-data action |
| code-review-and-quality | Final pass before submitting |

## Ship

| Skill | Use it for |
|---|---|
| git-workflow-and-versioning | Clean history on the public repo |
| conventional-commit | Commit messages |
| shipping-and-launch | The clean-machine `docker compose up` check in `SUBMISSION.md` |
| pptx | Build the pitch deck from `PITCH.md` |
| pdf | Export the deck with selectable text. Judges read words, not images |
| screen-recording | The 3-minute demo video |
| humanizer | Final pass on the deck and README so they read like you |

## Optional, only if time remains

- ui-taste
- anti-ui-slop

## Skip

- Science, chemistry, genomics and structural biology
- Dart, Flutter, Android, iOS, Xcode
- Firebase
- three.js, GSAP and heavy animation
- SQL and PostgreSQL
- MCP and agent-building skills

None of these fit a keyless, single-container Chrome PWA.

## Order of use

1. Plan: spec, task breakdown, glossary
2. Design: interfaces, then the diagram
3. Build tickets 1 to 7 with incremental-implementation and tdd
4. Verify in a browser and run both security skills
5. Ship: commits, clean-machine check, deck, video

## Note

These skills were not opened or run while writing the docs. The file paths could not be read from the chat tool, so the docs were written from general practice. Run the skills yourself and let them correct anything here.
