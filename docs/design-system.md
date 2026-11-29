---
name: "CareClose"
description: "Warm, approachable telehealth and appointment scheduling design system built on organic alabaster surfaces, soft pastel cards, and Sen geometric typography."
---

## Overview

CareClose embodies calm, human-centered healthcare. Designed for patients managing online consultations, checkups, and follow-ups on mobile, the interface replaces clinical sterility with warm organic neutrals, friendly pastel color-coding, and crisp ink-black actions.

The design movement is **Soft Minimalism with Tactile Pastel Containment**: generous warm-alabaster whitespace (`#F6F4F0`) pairs with flat, saturated-pastel surface blocks (`#C3E4EE`, `#F6D0EF`, `#C1C8FF`) that categorize appointment types at a glance without relying on heavy shadows or visual clutter.

## Colors

The palette anchors on six extracted brand colors: **Charcoal Ink** (`#1D1C1B`) for primary actions and high-legibility text, **Warm Alabaster** (`#F6F4F0`) for clean screen surfaces, **Warm Sand** (`#D8D1AF`) for active date pills and ambient accents, and three soft pastel fills—**Powder Sky** (`#C3E4EE`), **Pastel Pink** (`#F6D0EF`), and **Periwinkle Lavender** (`#C1C8FF`)—to distinguish appointment cards and illustrations.

- **Primary (`#1D1C1B`)**: High-contrast charcoal ink used for primary CTA buttons, the floating/header add action, active navigation icons, and primary typography.
- **Pastel Card Fills**: Flat background surfaces for appointment cards and illustrations, always paired with dark `#1D1C1B` text (`on-pastel`) and `#484645` secondary text (`on-pastel-muted`) to exceed WCAG AA contrast.
- **Warm Neutrals**: `#F6F4F0` serves as the default app canvas, while `#D8D1AF` highlights active calendar selections and subtle decorative elements.

```yaml
colors:
  charcoal-ink: "#1D1C1B"
  warm-alabaster: "#F6F4F0"
  warm-sand: "#D8D1AF"
  pastel-pink: "#F6D0EF"
  periwinkle-lavender: "#C1C8FF"
  powder-sky: "#C3E4EE"
  on-pastel: "#1D1C1B"
  on-pastel-muted: "#484645"
  success: "#2E7D32"
  on-success: "#FFFFFF"
  warning: "#B26A00"
  on-warning: "#0F0F0F"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  light:
    primary: "#1D1C1B"
    on-primary: "#F6F4F0"
    primary-container: "#D8D1AF"
    on-primary-container: "#1D1C1B"
    secondary: "#484645"
    on-secondary: "#FFFFFF"
    secondary-container: "#C3E4EE"
    on-secondary-container: "#1D1C1B"
    tertiary: "#3C4372"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#C1C8FF"
    on-tertiary-container: "#1D1C1B"
    surface: "#F6F4F0"
    on-surface: "#1D1C1B"
    surface-variant: "#E4E2DE"
    on-surface-variant: "#484645"
    surface-container-low: "#FEFCF8"
    surface-container: "#F2F0EC"
    surface-container-high: "#E4E2DE"
    outline: "#777774"
    outline-variant: "#C8C6C3"
  dark:
    primary: "#F6F4F0"
    on-primary: "#1D1C1B"
    primary-container: "#4B472E"
    on-primary-container: "#EAE3C0"
    secondary: "#C3E4EE"
    on-secondary: "#001F26"
    secondary-container: "#14353C"
    on-secondary-container: "#C7E8F2"
    tertiary: "#C1C8FF"
    on-tertiary: "#0F1744"
    tertiary-container: "#252D5A"
    on-tertiary-container: "#DEE0FF"
    surface: "#1B1C1A"
    on-surface: "#F2F0EC"
    surface-variant: "#30312E"
    on-surface-variant: "#C8C6C3"
    surface-container-low: "#1C1B1A"
    surface-container: "#252422"
    surface-container-high: "#31302F"
    outline: "#91918D"
    outline-variant: "#474744"
```

## Typography

CareClose uses **Sen** across all display, heading, body, and label roles. Sen's geometric proportions, open counters, and slightly rounded terminals give clinical schedules a warm, approachable voice while maintaining crisp legibility at small mobile sizes. **DM Mono** is reserved for optional technical codes or reference IDs.

```yaml
typography:
  display-lg:
    fontFamily: "Sen"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Sen"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Sen"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Sen"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Sen"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Sen"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Sen"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Sen"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Sen"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Sen"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Sen"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Sen"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Sen"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "DM Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a **Fluid Single-Column Mobile Grid** with `20px` horizontal page margins and a `4px`/`8px` spacing rhythm. On tablet and desktop viewports (`768px` and `1024px+`), content centers within a `max-width: 720px`–`960px` container or transitions into a two-column schedule + detail split while preserving the `20px` card gutters.

- **Page Margins**: `20px` on mobile, expanding to `32px` on tablet and desktop.
- **Card Stack Rhythm**: `12px` vertical gap between stacked appointment cards; `16px`–`20px` internal card padding.
- **Header & Navigation**: `56px`–`64px` top header bar with right-aligned action buttons; `64px` minimal bottom navigation bar on mobile.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

CareClose uses **Flat Tonal Layering** with zero drop shadows. Visual hierarchy relies on color contrast between the warm alabaster base (`#F6F4F0`) and flat pastel cards (`#C3E4EE`, `#F6D0EF`, `#C1C8FF`, `#D8D1AF`). Inside multi-part cards (such as doctor-assigned consultations), a subtle `1px` hairline divider (`rgba(29, 28, 27, 0.08)`) separates the appointment summary from the clinician row.

## Shapes

Corner radii are generous and soft to reinforce a calm, approachable tone:

- **Buttons & Inputs**: `16px` (`rounded-md`) for full-width primary CTAs and form fields.
- **Date Pills & Icon Buttons**: `12px` (`rounded-DEFAULT`) for compact square-rounded `+` buttons and calendar day chips.
- **Appointment Cards**: `20px`–`24px` (`rounded-lg` / `rounded-xl`) for pastel schedule cards.
- **Avatars**: `8px`–`10px` (`rounded-sm`) soft-square portraits for clinician photos.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is gentle, responsive, and unhurried. Interactive taps (buttons, date pills, card selection) respond within `120ms` with subtle scale or opacity feedback, while sheets and modal views glide in over `260ms` with smooth deceleration. Decorative elements remain static, and `prefers-reduced-motion` is respected across all transitions.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-press:
    duration: 100ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is **warm, plain-spoken, and reassuring**—never overly clinical or robotic.

- **Capitalisation**: Sentence case for all headings, card titles, and buttons (e.g., `"Care That's Always Close"`, `"Let's go"`, `"Final doctor consultation"`, `"Blood pressure check"`).
- **Button Labels**: Short, encouraging verb phrases (`"Let's go"`, `"Book visit"`, `"Reschedule"`).
- **Time & Date Formatting**: Lowercase 12-hour time ranges with a spaced hyphen (`"11.30 am - 12.00 am"`), and abbreviated month/day + weekday pairs in date pills (`"Jun 29"` / `"Wed"`).
- **Clinician Attribution**: Full title and name (`"Dr. David Wilson"`) paired directly below with the medical specialty (`"Endocrinologist"`).
- **Empty & Error States**: Calm, supportive phrasing with a clear next action (e.g., `"No appointments scheduled for this day. Tap + to book a consultation."`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
