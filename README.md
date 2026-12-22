# Learn Tamil Script

An installable, offline-capable web app to learn Tamil writing: **12 vowels** (உயிரெழுத்து), **18 consonants** (மெய்யெழுத்து), and **216 combined letters** (உயிர்மெய்).

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Test

```bash
npm test
```

Tests check the letter data and audio files, content ids, the phrase-audio manifest, spaced repetition and streaks, and trace scoring. CI runs them before every deploy.

## Features

- Step-by-step learning path (vowels → consonants → uyirmei)
- Bundled Tamil audio for every letter (12 vowels, 18 consonants, 216 uyirmei) **and** every word, phrase, dialogue line and grammar example. Browser speech is used only as a fallback, with an on-screen notice when the device has no Tamil voice.
- **Quizzes** for letters, word sets and phrase sets, in three modes: *Read* (Tamil → meaning), *Listen* (audio → Tamil) and *Recall* (meaning → Tamil)
- **Spaced review**: every quiz answer schedules the item (Leitner boxes); the Review page mixes everything that is due
- **Daily goal and streak** on the home page; export and import progress as JSON
- **Trace practice**: trace any letter on a canvas and get a match score; stroke-order images for 30 letters
- **Words**: numbers (including lakh/crore), colors, animals, places, home, emotions, time, family, calendar
- **Phrases** and **dialogues**: greetings, thanks, introductions, everyday conversations
- **Grammar**: includes question words and action vs non-action verbs
- Full 18×12 uyirmei chart
- Works offline once installed (service worker; audio is cached as you play it)
- Progress is saved in `localStorage` on your device

## Analytics (optional)

Page views can be counted with [GoatCounter](https://www.goatcounter.com), which uses no cookies and collects no personal data. Analytics is off unless configured:

1. Create a free GoatCounter site, for example `learntamil`.
2. In the GitHub repo, open Settings → Secrets and variables → Actions → Variables, and add `GOATCOUNTER_URL` = `https://learntamil.goatcounter.com/count`.
3. Push to `main`. Visitors with Do Not Track switched on are not counted.

## Regenerating content

- Letter audio: `pip install edge-tts`, then `npm run generate-audio -- --only vowels` (or `consonants`, `uyirmei`)
- Word, phrase, dialogue and grammar audio: after editing content, run `npm run collect-phrases`, then `npm run generate-audio -- --only phrases`. Existing files are skipped, and the manifest the app reads is updated.
- Stroke-order images: `python scripts/extract-write-guides-from-pdf.py path/to/workbook.pdf` (make sure you have rights to publish the extracted images)
