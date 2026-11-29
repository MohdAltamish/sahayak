# Testing

Write each test before the code it covers (red, green, refactor). Keep tests on behaviour, not internals.

## Unit tests

DangerRules (must be thorough, this is the safety core)
- Pregnant, BP 150/100 -> flag
- Pregnant, BP 139/89 -> no flag
- Pregnant, BP exactly 140/90 -> flag
- Not pregnant, BP 150/100 -> no pregnancy flag
- Pregnant with blurred vision, no BP -> flag
- Bleeding after delivery -> flag
- Newborn, fever -> flag
- Fits -> flag
- Difficulty breathing -> flag
- Normal visit -> no flag
- Missing BP value -> never crashes, never invents a number

NumberParser
- "dedh sau" -> 150
- "dhai" -> 2.5
- "ek sau chalis" -> 140
- "aath mahine" -> 8 months
- Digits said one by one: "one five zero" -> 150
- Garbage -> null, not a guess

RuleExtractor
- Sunita Devi example -> correct name, month, BP, symptom, medicine
- Fields not mentioned stay empty
- English words inside Hindi, Marathi and Tamil sentences
- Name is never altered

Correction
- "nahi, BP 140 by 90" changes only BP
- A second correction keeps the first

## Integration tests

- Typed input -> draft -> confirm -> saved in IndexedDB
- Unconfirmed draft is never saved
- Low confidence twice -> tap fallback appears
- Offline save -> "Waiting", then "Synced" when online
- App starts with no `.env` and no keys

## Manual demo script (also the video script)

1. Hindi: say the Sunita Devi example. Read-back, red alert, spoken warning.
2. Correct the BP. Only BP changes.
3. Marathi normal visit. No alert.
4. Airplane mode visit. "Waiting for network", then "Synced".
5. Mumble over noise. "Awaaz saaf nahi aayi", nothing saved.

## Clean-machine check (do this before submitting)

1. Fresh clone of the public repo into a new folder.
2. No `.env` file.
3. `docker compose up`.
4. Open `http://localhost:3000`. Main screen shows, not a default server page.
5. Ask a friend to repeat it on their machine.

## Test the browser limits

- Chrome desktop and Android Chrome
- Safari and Firefox: confirm the typed fallback appears with a clear message
