# Security policy

Sahayak is a hackathon prototype that handles health-visit data, so please report problems privately.

## Reporting a vulnerability

1. Use GitHub's **private vulnerability reporting**: on the repository page choose **Security**, then **Report a vulnerability**. (The owner must enable this under **Settings**, then **Code security**.)
2. If that is not available, contact the repository owner through their GitHub profile and **do not post details in a public issue**.

Please include what you found, the steps to reproduce it, and which file or route is involved. There is no bug bounty and no guaranteed response time, because this is a student prototype.

## What counts

- Secrets, tokens or real patient data committed to the repository or its history
- Cross-site scripting through transcript text or patient names
- An API route that returns a key value or accepts unsafe input
- A way to save a visit the user did not confirm
- A way to make a danger rule miss a case it should catch (this is a safety bug, report it the same way)

## Built-in protections

- No keys are needed to run. `.env` files are git-ignored, and only `sahayak/.env.example` (placeholders) is tracked.
- `/api/health` and `/api/auth-config` never return a secret value.
- Transcript text is rendered as text, never as HTML.
- No audio is stored. Nothing is uploaded unless cloud voice is switched on in Settings.
- Names, phone numbers and ID-like numbers are replaced with tokens before text goes to a language model.
- `/api/sync` is a mock. It stores nothing and logs only a count.

## Known limits (not vulnerabilities)

- Chrome's Web Speech API sends audio to Google. Production would need on-device or self-hosted speech.
- Visits are stored unencrypted in the browser's IndexedDB. Use device lock, and use the **Clear all data** action on shared phones.
- There is no server-side audit log and no tamper protection on stored visits.
- Danger rules are not clinically validated.

## If you find a real key

Treat any key found in the git history as leaked. Revoke it at the provider first, then remove it from the code. Rewriting history does not make a leaked key safe.
