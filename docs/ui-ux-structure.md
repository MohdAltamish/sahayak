# Sahayak: UI and UX Structure (CareClose design system)

Source of truth: `design-system.md` (CareClose: warm alabaster canvas, flat pastel cards, charcoal ink actions, Sen type, zero shadows).
Companion to `build-plan.md`. Screen names and states match the tickets T2 to T8 there.

Notes before you build:
- `design-system.md` points to `components/*.html` sticker sheets. **Those files are not in this folder**, so the component specs below are derived from the written tokens and rules. If you have the sheets, check them against section 7.
- Contrast numbers in this file were computed, not guessed (WCAG ratio, 4.5 needed for normal text, 3 for large text and UI borders).

---

## 1. UX principles for Sahayak

CareClose is built for a patient booking visits. Sahayak's user is an ASHA worker at a doorstep, with a BP cuff or a baby in her hands, in sunlight and noise. Keep the CareClose look, but apply these rules first. They win over the design system when they conflict.

1. **The mic is the interface.** One primary action per screen, always the biggest thing on it.
2. **Eyes optional.** Every screen state is also spoken. Nothing important is shown only on screen.
3. **Never save silently.** The only way to save is a clear yes (voice or tap).
4. **Big and close to the thumb.** Targets at least 56px, primary actions in the bottom half of the screen.
5. **Colour never works alone.** Every status has an icon and a word.
6. **Danger interrupts everything.** The red alert takes the whole screen, speaks, and has two clear actions.
7. **Short words, her language.** One or two short sentences, the same text on screen and in speech.
8. **Failure is calm.** No error codes. Say what happened and what to do next.

---

## 2. Design tokens and how they map to the code

### 2.1 Colours

| Token | Hex | Use in Sahayak |
|---|---|---|
| `charcoal-ink` | `#1D1C1B` | Primary buttons, mic button, active nav, text |
| `warm-alabaster` | `#F6F4F0` | App canvas, text on ink |
| `warm-sand` | `#D8D1AF` | Active chip, selected language, child visit cards |
| `powder-sky` | `#C3E4EE` | Newborn visit cards, info, "synced" |
| `pastel-pink` | `#F6D0EF` | Pregnancy (ANC) visit cards |
| `periwinkle-lavender` | `#C1C8FF` | Mother after delivery cards, listening state |
| `on-pastel` / `on-pastel-muted` | `#1D1C1B` / `#484645` | Text on any pastel |
| `error` / `on-error` | `#BA1A1A` / `#FFFFFF` | Danger alert, flagged badge, destructive action |
| `success` / `on-success` | `#2E7D32` / `#FFFFFF` | Saved, synced tick |
| `warning` / `on-warning` | `#B26A00` / `#0F0F0F` | Waiting for network (as a fill) |
| `surface-container-low` | `#FEFCF8` | Input fields, raised plain cards |
| `outline` | `#777774` | Input borders |
| hairline | `rgba(29,28,27,0.08)` | Card dividers |

**Contrast checks (computed):**

| Pair | Ratio | Verdict |
|---|---|---|
| Ink on alabaster | 15.49 | Pass |
| Muted `#484645` on alabaster | 8.54 | Pass |
| Muted on pink / sky / lavender / sand | 6.79 / 7.00 / 5.80 / 6.10 | Pass |
| White on error `#BA1A1A` | 6.46 | Pass |
| White on success `#2E7D32` | 5.13 | Pass |
| Error text on alabaster | 5.88 | Pass |
| Success text on alabaster | 4.67 | Pass |
| `on-warning` `#0F0F0F` on warning `#B26A00` | 4.52 | Pass, barely. Use for big labels only |
| **Warning `#B26A00` as text on alabaster** | **3.86** | **Fails for normal text** |
| **Ink on error** | **2.63** | **Fails. Never put dark text on red** |
| **Outline `#777774` on alabaster** | **4.09** | Fine for borders (needs 3), **not for text** |

**Three additions to the system (needed, mine, not in CareClose):**
- `warning-text: #8A5300`. Amber text on alabaster passes at 5.76. Use this wherever amber is text.
- `warning-container: #FBE3B8`. Soft amber card fill, ink text on it is 13.60. Used for "waiting" and amber alerts.
- Red surfaces always carry **white** text, never ink.

### 2.2 Tailwind mapping (re-themes the old screens at once)

The existing screens use the class names `primary`, `danger`, `watch`, `safe`, `bg`. Keep the names, change the values, and the old planner, People and Settings screens pick up the new look without edits. Replace `sahayak/tailwind.config.js` theme with:

```js
theme: {
  extend: {
    colors: {
      // legacy names, new values (keeps old screens working)
      primary: '#1D1C1B',
      danger:  '#BA1A1A',
      watch:   '#8A5300',
      safe:    '#2E7D32',
      bg:      '#F6F4F0',
      // CareClose tokens
      ink: '#1D1C1B', alabaster: '#F6F4F0', sand: '#D8D1AF',
      sky: '#C3E4EE', pink: '#F6D0EF', lavender: '#C1C8FF',
      muted: '#484645', outline: '#777774',
      field: '#FEFCF8', 'surface-variant': '#E4E2DE',
      'warn-fill': '#FBE3B8', tertiary: '#3C4372',
    },
    fontFamily: {
      sans: ['Sen', 'system-ui', 'Noto Sans', 'Noto Sans Devanagari',
             'Noto Sans Tamil', 'Noto Sans Telugu', 'sans-serif'],
      mono: ['DM Mono', 'ui-monospace', 'monospace'],
    },
    borderRadius: { sm: '8px', DEFAULT: '12px', md: '16px', lg: '20px', xl: '24px' },
    spacing: { 4.5: '18px', 13: '52px', 14: '56px', 16: '64px', 24: '96px' },
    boxShadow: { sm: 'none', DEFAULT: 'none', md: 'none', lg: 'none', xl: 'none' }, // zero shadows
    transitionDuration: { 120: '120ms', 260: '260ms' },
  },
}
```

Also in the existing code:
- `src/index.css`: change `background:#f6f7f5` to `#F6F4F0`, text colour to `#1D1C1B`, the focus ring from `#0f766e` to `#1D1C1B` (3px, offset 2px, plus a white inner ring on dark backgrounds).
- Remove gradients: `Layout.tsx` and `MicButton.tsx` use `bg-gradient-to-br from-primary to-teal-800`. Replace with flat `bg-ink`.
- Remove `ring-4 ring-white`, `shadow-*` classes where they carry meaning. The `boxShadow` override above already flattens them.
- `vite.config.ts` and `index.html`: `theme_color` and `background_color` to `#F6F4F0`.
- Emoji icons (`🎤 🚨 🏥`) in new screens are replaced by the existing `Icon` component (line icons, ink coloured). Emoji render differently on every Android, so they are not allowed in the voice flow.

### 2.3 Typography

Sen is the type family, DM Mono for IDs only. Two real constraints:
- **Sen covers Latin only, as far as I know (please verify).** Hindi, Marathi, Tamil and Telugu text falls back to Noto Sans Devanagari, Tamil and Telugu. Those fall back to the phone's system fonts. Do not load them from a CDN.
- **No CDN fonts.** Self-host the Sen `woff2` files in `public/fonts/` and declare `@font-face` in `index.css` with `font-display: swap`. Download them from Google Fonts' Sen page, or check npm for a font package and verify its name yourself before installing. Precache the font files in the service worker so the app is identical offline.

| Role | Size / line | Weight | Used for |
|---|---|---|---|
| `display-lg-mobile` | 32 / 38 | 700 | **Live transcript, read-back sentence** |
| `headline-lg-mobile` | 28 / 34 | 700 | Alert title, screen greeting |
| `headline-md` | 24 / 30 | 700 | Card headline, saved confirmation |
| `title-lg` | 20 / 26 | 700 | Section titles |
| `title-md` | 17 / 22 | 700 | Card titles, patient name in lists |
| `body-lg` | 16 / 24 | 500 | **Minimum body size in Sahayak** |
| `body-md` | 14 / 20 | 400 | Secondary text only |
| `label-lg` | 15 / 20 | 600 | Buttons, chips |
| `label-sm` | 11 / 14 | 500 | Never for anything she must read at arm's length |

Sahayak rules on top of the system:
- Body text on voice screens is **16px or larger** (`body-md` and smaller only for secondary hints).
- Indic scripts need more height. Add `line-height: 1.5` minimum for hi, mr, ta, te text, and raise sizes by 1px for Tamil.
- Sentence case everywhere. Numbers as digits (`150/100`), never spelled out.

### 2.4 Spacing, shape, depth

- Page margin **20px** (32px at 768px and up). Stack gap **12px** between cards. Card padding **16 to 20px**. Spacing rhythm 4 and 8.
- Radii: buttons and inputs **16px**, chips and icon buttons **12px**, cards **20 to 24px**, avatars **8 to 10px**, mic button and status dots full.
- **No shadows.** Depth comes from tonal layers: alabaster canvas, then pastel or `field` cards, then 1px hairline dividers `rgba(29,28,27,0.08)`.
- Inputs: `field` fill, 1.5px `outline` border, 16px radius, 56px height.

### 2.5 Motion

| Event | Spec |
|---|---|
| Tap feedback (buttons, chips, cards) | 120ms ease-out, scale 0.98 |
| Card press | 100ms `cubic-bezier(0.2,0,0,1)` |
| Sheet or screen enter | 260ms `cubic-bezier(0.2,0,0,1)` |
| Exit | 160ms `cubic-bezier(0.3,0,1,1)` |
| Listening pulse | 1.6s loop, ring scale 1 to 1.25, opacity 0.5 to 0. **Static ring under `prefers-reduced-motion`**, the word "Listening" stays |

`index.css` already kills animations for reduced motion. Keep that, and make sure state is still obvious without motion (label plus icon change).

---

## 3. Where Sahayak deliberately differs from CareClose

| CareClose says | Sahayak does | Why |
|---|---|---|
| Body 14px | 16px minimum on voice screens | Arm's length, sunlight, tired eyes |
| Buttons about 48px | 56px minimum, primary 64px | Gloves, a baby on the other arm |
| Ink buttons everywhere | Ink for primary, **red fill only for danger** | Danger must be unmistakable |
| Pastels are decorative categories | Pastels also encode **visit type**, always paired with a text label | She scans a list fast |
| Light theme (dark tokens exist) | **Ship light only for Round 2.** Keep the dark tokens in section 2 for later | Outdoor use, less to test |
| `warning` amber as text | Use `warning-text #8A5300` | `#B26A00` fails on alabaster |
| Doctor avatar rows | No avatars. Patient initials in an 8px-radius square | We never store photos |
| Date pills for booking | Not used. Visits are logged, not booked | Out of scope |

---

## 4. Information architecture and navigation

```
/              Voice home           (the whole voice flow lives here, state driven)
/visits        Today's visits       (flagged on top, sync badge, clear all data)
/plan          Planner              (old "Today" screen, moved)
/people        People               (old)
/ask           Ask                  (old)
/settings      Settings             (old, plus cloud voice toggle, voice speed)
/report        Report               (old, linked from Visits)
/supervisor    Supervisor           (old, linked from Settings)
```

**Bottom navigation (64px, 4 tabs, icon plus label, active = ink icon on sand pill):**

| Tab | Label (en) | Route |
|---|---|---|
| mic | Speak | `/` |
| list | Visits | `/visits` |
| users | People | `/people` |
| gear | Settings | `/settings` |

`/plan`, `/ask`, `/report`, `/supervisor` are reached from cards on Visits and Settings. The nav is **hidden during Listening, Confirm and Danger alert** so nothing competes with the mic.

Header: 56px bar, left = app name "Sahayak" (title-md), right = language chip (e.g. "हिन्दी") and sync badge. No back arrow on `/`.

---

## 5. Screen specifications

All screens are one column, 20px margins, content centred at `max-w 480px` on phones and `max-w 720px` from 768px up. Bottom actions sit inside the thumb zone (lower 40% of the screen).

### 5.1 Home (idle)

```
┌────────────────────────────────┐
│ Sahayak            [हिन्दी ▾] ● │  56px header: language chip, sync badge
├────────────────────────────────┤
│  Namaste                       │  headline-lg-mobile
│  3 visits today · 1 flagged    │  body-lg, muted
│                                │
│         ┌──────────┐           │
│         │   (mic)  │           │  mic: 112px circle, ink fill, alabaster icon
│         └──────────┘           │
│        Tap and speak           │  title-lg
│  Say one visit in one go       │  body-md, muted
│                                │
│  Or type it                    │  label-lg
│ ┌────────────────────────────┐ │
│ │                            │ │  textarea, 3 rows, field fill
│ └────────────────────────────┘ │
│ (Sunita Devi…) (Marathi) (Tamil)│  sample chips, horizontal scroll
│ (Mumble)                       │
│  LLM key not set, using        │  label-md, notice (only when no key)
│  offline extractor             │
├────────────────────────────────┤
│  Speak   Visits  People  More  │  64px nav
└────────────────────────────────┘
```

- Mic: ink `#1D1C1B`, 112px, 4px alabaster ring then 2px hairline ring. Pressed: scale 0.96 in 100ms.
- Language chip: sand fill when it is the active language, opens a bottom sheet with Hindi, Marathi, Tamil, Telugu, English as 56px rows.
- Typed box and chips are the **no-microphone path for judges**. They are always visible, never hidden behind a menu.
- Mic unsupported or denied: the mic stays visible but turns `surface-variant` with a slash icon, and a lavender notice card explains why in her language and points to the typed box.

### 5.2 Listening

```
┌────────────────────────────────┐
│ ✕                       हिन्दी  │
│                                │
│        ◎ pulsing ring ◎        │  lavender ring around ink mic, 144px
│          Listening…            │  title-lg, aria-live
│                                │
│ ┌────────────────────────────┐ │
│ │ Sunita Devi, aath mahine   │ │  lavender card (20px radius)
│ │ ki pregnant, BP 150 by 100…│ │  live transcript, display-lg-mobile 32px
│ └────────────────────────────┘ │
│                                │
│ ┌────────────────────────────┐ │
│ │        Stop                │ │  64px, ink outline button, bottom
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- Transcript is rendered as text nodes only. Interim words are muted `#484645`, final words ink. Scrolls to the newest line.
- Two seconds of silence ends the turn (a thin 2px progress line under the card fills over 2s, hidden under reduced motion).
- Nav hidden. Close (✕) cancels and saves nothing.

### 5.3 Confirm (read-back)

```
┌────────────────────────────────┐
│ Is this correct?               │  headline-md
│ ┌────────────────────────────┐ │
│ │ (SD) Sunita Devi           │ │  pastel by visit type (pink for pregnancy)
│ │ 8 months pregnant          │ │  initials square 40px, 8px radius
│ │────────────────────────────│ │  hairline
│ │ BP 150/100                 │ │  readings as chips, body-lg
│ │ Headache, 2 days           │ │
│ │ Given: iron tablets        │ │
│ └────────────────────────────┘ │
│ Not said: next visit           │  body-md muted (shows empty fields honestly)
│                                │
│ Say "yes", or tell me what     │  body-md muted
│ to change                      │
│ ┌──────────┐ ┌───────────────┐ │
│ │ ✕ Change │ │ ✓ Yes, save   │ │  56–64px, change = outline, save = ink fill
│ └──────────┘ └───────────────┘ │
└────────────────────────────────┘
```

- The read-back sentence is spoken at the same time. Card text and speech say the same thing.
- A field that was corrected gets a 2px `sand` outline for 1.5s so she sees what changed.
- Numbers are large (title-md bold) because they are the dangerous ones to mishear.
- Names are shown exactly as heard. Tapping the name opens the one-field tap editor (5.7).
- Nothing is saved on this screen until "Yes, save" or a spoken yes.

### 5.4 Danger alert (full screen)

```
┌────────────────────────────────┐   background #BA1A1A, text white
│                                │
│        ⚠  (icon, 64px)         │
│   Danger sign                  │   headline-lg-mobile
│   Send Sunita Devi to the      │   display-lg-mobile 32px
│   health centre now            │
│                                │
│ ┌────────────────────────────┐ │   white card, ink text
│ │ BP 150/100 in pregnancy    │ │   the reason, from the rule label
│ │ Headache, 2 days           │ │
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ 📞 Call 108                │ │   white fill, ink text, 64px
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ Create referral            │ │   outline white, 64px
│ └────────────────────────────┘ │
│  I flag danger signs. I do not │   label-md, white 85% (still above 4.5)
│  give treatment advice.        │
│ ┌────────────────────────────┐ │
│ │ Continue                   │ │   text button, appears after the warning ends
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- **White text on red only** (6.46). Never ink on red (2.63).
- The warning line is spoken first, then the screen shows Continue. If she says nothing, it waits.
- Amber (watch) level uses `warn-fill #FBE3B8`, ink text, `warning-text` title, a clock icon and the word "Watch". It is a card inside Confirm, not a full-screen takeover.
- Status is carried by icon plus word plus colour. A colour-blind user still reads "Danger sign".
- Entry: 260ms enter. No shake, no flashing (flashing is an accessibility hazard).

### 5.5 Next visit question and Saved

- Next visit: a lavender card with the question large, a 3-chip quick pick (Tomorrow, In 3 days, Next week) as 56px chips, and the mic. Skipping is allowed and leaves the field empty.
- Saved: ink check in a `success` circle, "Saved" (headline-md), the patient name, and an auto return to Home after 1.5s (a visible "Done" button for those who do not want to wait). The spoken line is "Saved."

### 5.6 Today's visits (`/visits`)

```
┌────────────────────────────────┐
│ Today's visits          ● Synced│
│ 3 visits · 1 flagged           │
│ ┌────────────────────────────┐ │
│ │ ⚠ Flagged                  │ │  error-tinted pill: icon + word
│ │ Sunita Devi · 8 months     │ │  pink card (pregnancy)
│ │ BP 150/100 · Headache      │ │
│ │ ◔ Waiting for network      │ │  sync badge in warn-fill
│ └────────────────────────────┘ │
│ ┌────────────────────────────┐ │
│ │ Meena Patil · Baby, 12 days│ │  sky card (newborn)
│ │ ✓ Synced                   │ │  sync badge in sky
│ └────────────────────────────┘ │
│  Flagged cases are always on top
│ ┌────────────────────────────┐ │
│ │ 🗑 Clear all data          │ │  outline error button, confirm dialog
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- Visit-type colour: pregnancy = pink, newborn = sky, after delivery = lavender, child = sand, unknown = surface-variant. **Always with a text label**, colour is only a scan aid.
- Sort: flagged first, then newest first. Cards are `card-interactive` (tap opens a read-only detail sheet).
- Sync badge states: `Waiting for network` (warn-fill, clock icon), `Synced` (sky, check icon), `Offline` banner at the top when `navigator.onLine` is false.
- Empty state (system voice): "No visits yet today. Tap the mic to log one."
- Clear all data: confirm dialog with two 56px buttons, destructive one in `error` with white text.

### 5.7 Tap fallback (after two failed hearings)

- A lavender card: "I could not hear that. Tap to fill it in." Then a short form with only the missing fields: name (text field), BP (two number steppers, 56px), symptom chips (headache, fever, bleeding, swelling, fits, breathing).
- Primary button "Done" returns to Confirm. Never more than 3 fields on screen at once.

### 5.8 Settings additions

- Voice speed slider (0.6 to 1.2, default 0.9) with a "Play sample" button.
- Toggle "Use cloud voice (sends audio to the provider)", off by default, with a one-line privacy note, and disabled with "Key not set" when the server has no key.
- Language list, Clear all data, About and safety notice (flags and refers, never diagnoses, rules need doctor review).

---

## 6. Voice state to UI map

| Machine state (T5) | Screen | Spoken | Mic | Nav |
|---|---|---|---|---|
| `idle` | Home | none | Ready (ink) | Visible |
| `listening` | Listening | "Boliye." first | Pulsing (lavender ring) | Hidden |
| `readback` | Confirm | Read-back sentence + "Sahi hai?" | Listening for yes, no or fix | Hidden |
| `awaitingConfirm` | Confirm | none | Listening | Hidden |
| `alert` | Danger alert | Fixed danger warning | Off | Hidden |
| `askNextVisit` | Next visit | "Agli visit kab hai?" | Listening | Hidden |
| `saved` | Saved | "Likh liya." | Off | Hidden, then Home |
| `tapFallback` | Tap form | Not-heard line | Off | Hidden |
| not heard (once) | Stays on Listening | Not-heard line, then relisten | Re-arms | Hidden |
| unsupported or denied | Home, typed box focused | Plain reason | Disabled | Visible |

Rules: the mic never listens while the app is speaking. Every spoken line is also on screen. If a speech voice for her language is missing, show the line at display size and play a short tone.

---

## 7. Component inventory (CareClose to Sahayak)

| CareClose component | Sahayak component | Notes |
|---|---|---|
| `button-primary` | `Button` primary | Ink fill, alabaster text, 56px (64px for the main action), 16px radius, full width |
| `button-icon` | `IconButton` | 56px square, 12px radius, used for close and language |
| `button-with-icon` | `Button` with icon | Icon left, label-lg. Used for Call 108 and Create referral |
| (new) `button-danger` | `Button` danger | `error` fill, white text, destructive actions only |
| (new) `button-outline` | `Button` outline | 1.5px ink border, transparent |
| `card-elevated` | `Card` plain | `field` fill, no shadow, hairline border |
| `card-action` | `Card` visit | Pastel fill by visit type, 20px radius, hairline divider, flagged pill |
| `card-interactive` | `Card` tappable | 100ms press scale 0.98 |
| `card-interactive-2` | `Card` notice | Lavender or warn-fill, used for hints and the key-not-set notice |
| `tabs-horizontal` | `LanguageSheet` rows, sample chips | Chips 12px radius, 56px tall, active = sand |
| `tabs-with-icon` | `BottomNav` | 64px, icon above label, active = sand pill |
| `avatar-image` | `Initials` | 40px, 8px radius, no photos |
| `typography-*` | Text roles in 2.3 | Utility classes `.t-display`, `.t-headline`, `.t-title`, `.t-body`, `.t-label` |
| (new) | `MicButton` v2 | 112px ink, listening ring, states idle, listening, disabled, unsupported |
| (new) | `TranscriptCard` | Live text, interim muted, final ink, `aria-live="polite"` |
| (new) | `StatusPill` | Icon + word + fill (Flagged, Watch, Synced, Waiting, Offline) |
| (new) | `AlertScreen` | Section 5.4 |
| (new) | `Notice` | Key not set, mic denied, offline |

Put the shared ones in `src/ui/` (`Button.tsx`, `Card.tsx`, `StatusPill.tsx`, `Notice.tsx`, `Initials.tsx`, `MicButton2.tsx`, `TranscriptCard.tsx`, `AlertScreen.tsx`, `BottomSheet.tsx`). Do not restyle the old components one by one. The Tailwind value swap in 2.2 re-themes them, then fix only what looks wrong.

---

## 8. Content and copy

Follow the system voice: warm, plain, reassuring, sentence case, short verb buttons. Spoken lines come from `src/voice/lines.ts` (see `build-plan.md` section 7) and the screen text must match them word for word.

| Where | Copy (en) |
|---|---|
| Home headline | Namaste, {name} |
| Mic hint | Tap and speak. Say one visit in one go. |
| Listening | Listening… |
| Confirm title | Is this correct? |
| Confirm buttons | Change / Yes, save |
| Not said | Not said: next visit |
| Saved | Saved |
| Danger title | Danger sign |
| Danger body | Send {name} to the health centre now |
| Danger safety line | I flag danger signs. I do not give treatment advice. |
| Not heard | I could not hear clearly. Please say it again. |
| Tap fallback | I could not hear that. Tap to fill it in. |
| Waiting badge | Waiting for network |
| Synced badge | Synced |
| Key not set | LLM key not set, using offline extractor |
| Empty visits | No visits yet today. Tap the mic to log one. |
| Mic denied | The microphone is off. You can type instead. |
| Unsupported | Voice works in Chrome. You can type instead. |
| Clear data | This removes every visit on this phone. Continue? |

Formatting: times lowercase 12-hour (`11.30 am`), dates as `Nov 29`, `Sun`. Patient names exactly as spoken. Medical terms in English, numbers as digits. Hindi, Marathi, Tamil and Telugu strings need a native speaker check before the video.

---

## 9. Accessibility checklist (verify before submitting)

- [ ] Every interactive element 56px or larger on voice screens, 48px minimum elsewhere (the existing global `min-height: 48px` stays)
- [ ] Body text 16px or larger, transcript 32px
- [ ] All text pairs from section 2.1 only, no new colour pairs without a computed ratio
- [ ] Status never colour only: icon plus word on every pill and alert
- [ ] `aria-live="polite"` on transcript and sync badge, `aria-live="assertive"` and focus move on the danger alert
- [ ] Visible focus ring (3px ink, 2px offset) on every focusable element
- [ ] Mic button has `aria-pressed` and a label that changes ("Start recording" and "Stop recording")
- [ ] `prefers-reduced-motion`: pulse becomes a static ring, no screen transitions, state still clear
- [ ] Works at 200% text size without clipping (cards grow, no fixed heights on text)
- [ ] Tested on a 360px wide screen, one hand, sunlight brightness
- [ ] No emoji as the only icon, no text inside images
- [ ] Hindi, Marathi, Tamil, Telugu render with no missing glyph boxes on a real Android phone

---

## 10. Build order for the UI (maps to the tickets in `build-plan.md`)

1. **U0, with T1.** Swap tokens in `tailwind.config.js`, `index.css`, manifest colours. Self-host Sen. Flatten gradients and shadows. Check the old screens still look right.
2. **U1, with T2.** Build `src/ui/` primitives (`Button`, `Card`, `StatusPill`, `Notice`, `Initials`). Build Home (5.1) and Confirm (5.3) with the typed path only.
3. **U2, with T3.** `AlertScreen` (5.4) and the amber card variant.
4. **U3, with T4 and T5.** Listening (5.2), `MicButton2`, `TranscriptCard`, next visit and Saved (5.5), the state table in section 6.
5. **U4, with T6.** `/visits` (5.6), sync badge, new bottom nav (section 4), header.
6. **U5, with T7 and T8.** Language sheet, tap fallback (5.7), Settings additions (5.8), Indic type tuning.
7. **U6, with T10.** Run the accessibility checklist, fix, record the video on a real phone.

If time runs short, cut in this order: Settings additions, amber card variant, language sheet (use a plain select), detail sheet on visit cards. Never cut Home, Confirm, the Danger alert, Listening or the Visits sync badge.
