# Demo Video Script (3 minutes max, target 2:40)

Rules: show the real app working, not slides. Use invented patient names only. Upload to YouTube (public or unlisted) and test the link in a private window.

Timing: 20s problem, 2m for the five demo steps, 20s close, 20s spare.

## Before you record

- Fresh run: `cd sahayak/sahayak && npm run build && node server.mjs`, or `docker compose up --build`. Open http://localhost:3000 in Chrome.
- Click **Clear all data** in Settings so the Visits list starts empty.
- Set the language to Hindi. Turn the volume up so the spoken read-back and warning are audible in the recording.
- Record the screen at 1080p with system audio and your voiceover. A phone-sized browser window looks right for an ASHA app.
- The README says real microphone behaviour is not verified. Do a dry run first. If the mic is unreliable, use the typed box or the sample chips (they run the same flow) and say so in the narration.
- Close notifications. Use a clean browser profile.

## Script

### 0:00 to 0:20: Problem (voiceover over the Sahayak home screen)
Show: the home screen with the mic button and the sample chips.
Say: "ASHA workers are India's village health volunteers. They visit up to fifteen homes a day, then at night they copy every visit from paper into apps in a language that is not their own. Entries come late, wrong or never, and a danger sign like high blood pressure in pregnancy can sit unseen for days. Sahayak fixes that with her voice."

### 0:20 to 1:00: Step 1, Hindi danger case
Show: tap the mic (or the **Sunita Devi** chip). The app says "Boliye".
Speak or type: "Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di."
Show: the draft and read-back, then the full-screen red alert, and let the spoken warning play.
Say: "She speaks for thirty seconds. Sahayak pulls out the name, month, blood pressure, symptom and medicine, reads it back, and shows a red alert. The danger rule is plain code, not an AI guess. It only says to refer her to the health centre."

### 1:00 to 1:20: Step 2, correct one field
Show: the read-back screen.
Say or type: "Nahi, BP 140 by 90."
Show: only the BP field changes, then the line is read again. Say or tap "Haan" and the visit saves.
Say: "A correction changes only that field. Nothing is saved until she says yes."

### 1:20 to 1:40: Step 3, Marathi normal visit
Show: tap the **Marathi** chip ("Kavita Patil, BP 110 by 70").
Show: the read-back appears with no red alert. Confirm and save.
Say: "Same flow in Marathi, with English words mixed in. A normal visit gives no alert, so she is not flooded with false alarms."

### 1:40 to 2:05: Step 4, offline save and sync
Show: turn on airplane mode (or Chrome DevTools, Network, Offline). Log a visit and confirm it. Open the Visits list.
Show: the badge reads **Waiting for network**. Turn the network back on and the badge changes to **Synced**.
Say: "Villages have patchy signal, so everything works offline. Visits are stored on the phone and sync when the network returns."

### 2:05 to 2:20: Step 5, unclear speech
Show: tap the **Mumble** chip (or mumble into the mic).
Show: the message "Awaaz saaf nahi aayi. Phir se boliye." and nothing saved. If time allows, repeat once to show the tap fallback.
Say: "If the speech is unclear, Sahayak never guesses. It asks again, then falls back to a tap form."

### 2:20 to 2:40: Close
Show: the Visits list with the flagged case on top, then briefly the Android app or the repo README.
Say: "Sahayak works with no keys and no internet for the safety-critical parts. Extraction, danger rules and storage run on the phone, and paid AI is optional. It flags and refers, and it never diagnoses. The danger thresholds still need a doctor's review, and our next step is a field pilot with fifty ASHA workers. Sahayak: speak the visit, skip the paperwork."

## Shot checklist

- [ ] Red alert is on screen long enough to read (3 seconds minimum)
- [ ] Spoken warning is audible
- [ ] Only invented names appear (Sunita Devi, Kavita Patil)
- [ ] Offline badge shows both **Waiting for network** and **Synced**
- [ ] Mumble step shows nothing saved
- [ ] Total length is under 3:00
- [ ] Link opens in a private window

## Optional extras if you have spare seconds

- Show the Assist tab answering a guideline question, then refusing a dosage question.
- Show the Expo Android app (APK) running the same Sunita Devi example.
- Show `npm test` passing (119 tests) or `npm run eval` passing (30 of 30 transcripts).

## Backup plan if the mic fails on the day

Use the typed box and sample chips for every step. Say once, near the start: "For a reliable recording I am using the built-in sample phrases, which run the same pipeline as the microphone." Do not claim microphone accuracy you have not tested.
