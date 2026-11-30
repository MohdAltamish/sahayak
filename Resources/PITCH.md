# Idea Deck: Text Content

Submission rules: PDF, at most 30 pages, at most 10 MB. Only the text is read, not the images. Put every key point as real text, written in full sentences, and export with selectable text. Compress or skip large images (the repo logo.png is about 1.1 MB).

Required coverage: problem and solution, addressable market, third-party dependencies with cost or availability risks, go-to-market plan.

# Sahayak: Speak the visit. Skip the paperwork.

## Slide 1: Title

Sahayak is a voice-first visit logger and danger-sign checker for India's ASHA (Accredited Social Health Activist) workers. It runs on a basic Android phone, supports five languages, and keeps its core functions working without a network.

## Slide 2: Problem and solution

**Who has the problem.** ASHA workers are community health workers who visit 8 to 15 homes a day to check on pregnant women, new mothers, newborns and young children. They record each visit by hand in paper registers, often at night and from memory, and the same details are later re-entered into government reporting systems.

**What goes wrong.** Records arrive late, contain errors or are never made. A danger sign, such as blood pressure of 140/90 or above in pregnancy or a newborn breathing fast, can sit in a register for days before anyone acts. At the doorstep her hands are full, the network is patchy and typing is slow.

**Our solution.** After a visit she speaks for about 30 seconds. Sahayak then does four things:

- It extracts the name, age or pregnancy month, symptoms, readings, medicines given and next visit date.
- It reads the record back to her.
- It saves the record only after she confirms with a spoken yes ("haan" in Hindi).
- It shows a full-screen red alert with a spoken warning if a danger sign is present.

**Two promises.**

- Danger rules are plain code, not AI output, so a doctor can read and review every rule.
- Sahayak flags and refers. It never diagnoses or advises treatment.

## Slide 3: How it works

**Capture.** She taps, speaks, hears the summary and says yes. To fix a mistake she says no and gives the correction, for example "nahi, BP 140 by 90" in Hindi. Only that field changes.

**Safety rules.**

- Nothing is saved without a yes.
- Fields she did not mention stay empty.
- Patient names are never autocorrected.
- Unclear speech is never guessed. The app asks again twice, then offers a tap option.

**Offline first.** Extraction, danger rules, the daily priority planner and storage all run on the phone with no signal. Visits sync when the network returns. Offline voice capture needs the Android app with the language pack installed. Where a pack is not available, she can type or tap instead.

**Extras.**

- A guideline Q&A assistant built on 9 MoHFW/NHM knowledge files. It refuses dosage questions.
- A monthly report.
- An ANMOL/RCH-style CSV export for supervisors.

**Verified so far.**

- Web app: 119 tests pass, and 30 of 30 benchmark transcripts pass the danger-sign check.
- Mobile app: 133 tests pass.
- Sahayak is built as a React web app (PWA) and an Expo Android app with a downloadable APK.

## Slide 4: Addressable market

**Primary users.** India has about 10 lakh (1 million) ASHA workers, according to the National Health Mission.

**Total addressable market.** Every ASHA worker in India. Sahayak gives each of them a tool for a daily task they already do.

**Serviceable market.** ASHA workers in states where Hindi, Marathi, Tamil or Telugu is spoken. These include the Hindi-speaking states, Maharashtra, Tamil Nadu, Andhra Pradesh and Telangana, which together account for a large share of the ASHA workforce. English is supported for mixed-language speech.

**First target.** 50 workers in one district, then one state.

**Secondary users.** ANMs (Auxiliary Nurse Midwives) and supervisors, who see the day's flagged cases in one list. The app includes 1-tap escalation to the ANM and a follow-up referral register.

**Beneficiaries.** Pregnant women, new mothers, newborns and children under 5 in every village these workers serve.

**Who pays.** A state health mission, NGO or CSR partner pays a low fee per worker. ASHA workers never pay.

**Illustrative revenue.** This is an assumption, not validated pricing. At Rs 50 per worker per month, 10 lakh workers would bring in Rs 60 crore a year. We will set the real price after the pilot.

**Adjacent markets.** Anganwadi workers and other frontline workers who face the same paperwork problem.

## Slide 5: Third-party dependencies, with cost and availability risks

**On-device speech to text (Android speech recognition with offline language packs).**
- Cost: none per use.
- Risk: a language pack for Marathi, Tamil or Telugu may be missing on some phones.
- Fallback: typed input and tap options. Nothing is guessed.

**Browser speech to text (Chrome Web Speech API, used by the web app).**
- Cost: free, with no key.
- Risk: it works only in Chrome, needs internet, sends audio to Google, and can change or stop without notice.
- Fallback: typed input. For production we will move to on-device or self-hosted speech.

**Cloud speech to text (Gemini or a Whisper-compatible service).**
- Cost: usage-based, so it grows with each audio clip. It is optional and off by default.
- Risk: quota limits and price changes.
- Fallback: on-device speech or typing. The core flow never needs it.

**Language model (Gemini, or any OpenAI-compatible endpoint such as OpenRouter).**
- Used for: optional extraction merge, Assist chat and Live Voice replies only.
- Cost: usage-based, so it grows with each query.
- Risk: providers retire models and change prices, so the model name is a setting rather than fixed in code.
- Fallback: a chain that tries the primary model, then fallback models (including a free routing option), then the offline rule extractor and bundled regional guidance. Calls time out after about 8 seconds.
- Limit: the model never decides danger flags.

**Text to speech (device voices, with optional Gemini TTS).**
- Cost: device voices are free.
- Risk: some phones have no voice for some regional languages.
- Fallback: large on-screen text and a tone.

**Hosting and sign-in (a small Node server or Vercel, with optional Firebase Auth).**
- Cost: free or low tiers at pilot scale, growing with the number of workers and sync volume.
- Risk: free-tier limits.
- Fallback: the app runs with no server and no keys (keyless mode). Only sync, Assist and sign-in degrade.

**Build service (Expo EAS, used to build the Android APK).**
- Cost: the free tier is enough at pilot scale.
- Risk: build queue limits. This affects how fast we release, not the app in the field.

**What stays free and safe.** Extraction, danger rules, storage and the planner run on the phone. The safety-critical path therefore has no cost per visit and no third-party outage risk. Paid calls are limited to optional features. Speech and extraction sit behind interfaces, so we can swap providers without rebuilding screens.

**Privacy.** Sahayak itself stores no audio. When browser or cloud speech is used, the audio is processed by that provider. This is acceptable for a demo with invented patients. For production we will use on-device or self-hosted speech and follow the DPDP Act, 2023. Before any text goes to a language model, names and phone numbers are replaced with tokens.

## Slide 6: Safety and trust

- Sahayak flags and refers. It never diagnoses.
- Rules fail safe: when unsure, they fire.
- Rules cover pregnancy, the period after delivery, newborns, children under 5, and universal signs such as fits and breathing difficulty.
- Sahayak itself stores no audio.
- The danger thresholds are not yet clinically validated. A doctor must review them before real use.

## Slide 7: Go-to-market plan

1. **Clinical review (weeks 0 to 4).** A doctor or MoHFW-aligned reviewer validates the danger rules. Native speakers review the Marathi, Tamil and Telugu lines.
2. **Onboarding (weeks 4 to 6).** We enrol 50 ASHA workers in one district, with approval from the district health officer.
3. **How we reach them.** We work through ANMs and block health officers, who already train and supervise ASHA workers. We start with a 10-minute in-person demo, hand over the Android APK, and use WhatsApp groups for support.
4. **Measured pilot (weeks 6 to 14).** For 8 weeks we track four targets:
   - Daily record time is under 15 minutes.
   - 90% of visits are logged the same day.
   - 80% of danger flags are followed by a recorded referral within 24 hours.
   - Names and readings are 95% accurate, checked on 100 samples.
5. **Growth.** We add languages, take the pilot data to the state health mission, and expand to more districts and states. We move to self-hosted speech before scaling.
6. **Pricing.** We use the pilot data to set the per-worker fee with the paying partner.

## Slide 8: Risks and ask

**Risks and mitigations.**

- Dialect and noise errors: read-back, retries and tap options.
- Speech privacy: a move to on-device or self-hosted speech.
- Provider cost or outage: an offline core and a fallback chain.
- Unvalidated rules: clinical review before any real use.
- No testing yet with real ASHA workers: the field pilot.

**Our ask.** We are looking for pilot partners, a clinical reviewer, and speech models for more Indian languages.

