# Pitch Deck: Text Content

The judges read the words in the PDF, not the pictures. Put every key point as real text on the slides. Export to PDF with selectable text. Keep slides short but written in full sentences.

## Slide 1: Title
Sahayak. Speak the visit. Skip the paperwork.
A voice-first visit logger for India's ASHA workers.

## Slide 2: Problem and solution
Problem: ASHA workers visit 8 to 15 homes a day, then copy each visit into registers and apps in a language that is not their own. Entries are late, wrong or missing, so danger signs in pregnancy and newborns go unseen.
Solution: She speaks for 30 seconds at the doorstep. Sahayak records the visit, reads it back, and warns her out loud if something looks dangerous.

## Slide 3: Who it is for
Primary users: about 10 lakh ASHA workers across India (confirm the number with a source).
Secondary users: ANMs and supervisors who need flagged cases quickly.
Beneficiaries: pregnant women and newborns in every village they serve.
First market: one district, 50 workers, then one state.

## Slide 4: How it works
Tap, speak, hear the summary, say "haan". Works in Hindi, Marathi and Tamil with English words mixed in. Works offline and syncs later. Danger rules are plain code a doctor can review.

## Slide 5: What it depends on, and what if it breaks
Speech to text: browser speech today; self-hosted Whisper or an on-device model for production.
Extraction: a rule-based engine that works with no keys; an optional language model for messy speech.
Text to speech: the device voice.
Hosting: a simple static app plus a small sync endpoint.
If a cloud service gets costly or stops: the app falls back to the offline rule engine and typed input, so visits can still be logged. Speech and extraction sit behind interfaces, so we can swap providers without rebuilding.
Honest limit: browser speech sends audio to a third party, so production must move to on-device or self-hosted speech.

## Slide 6: Safety
Sahayak flags and refers. It never diagnoses. Nothing saves without a spoken confirmation. A doctor must validate the danger thresholds before real use.

## Slide 7: Launch plan
1. Pilot: 50 ASHA workers in one district, with the district health officer's approval.
2. Reach them through the ANM and block health officer, who already train ASHAs, plus a 10-minute in-person demo.
3. Measure for 8 weeks: daily record time, same-day logging, referral follow-up, accuracy.
4. Grow: add languages, then pitch the state health mission with pilot data.
5. Revenue idea: low per-worker fee paid by a state or NGO partner. ASHA workers never pay.

## Slide 8: Impact targets
Under 15 minutes of daily record time. 90% same-day logging. 80% of danger flags followed by a recorded referral within 24 hours. 95% accuracy on names and readings.

## Slide 9: Risks
Dialect and noise errors, Chrome-only speech, unvalidated danger rules, no field testing yet. Each has a plan: read-back and fallback, on-device speech, clinical review, and a field pilot.

## Slide 10: Ask
Pilot partners, a clinical reviewer, and speech models for more Indian languages.
