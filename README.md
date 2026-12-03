# Yearbook

**Every year leaves a story.**

Yearbook is a personal year-in-review maker. Capture a few moments from each month, choose a visual theme, and turn your entries into a story worth keeping.

## Features

- No account required.
- 12-month journal with three short prompts and an optional rating per month.
- Browser autosave and JSON data backup.
- Six visual themes.
- A classic, local story generator that works without an API.
- Optional AI storytelling that shapes your entries into a coherent 5–7 slide narrative.
- Individual PNG slide export and full PDF export.
- Optional, anonymous response research with explicit separate consent.
- Private creator analytics dashboard at `/admin`, backed by a restricted Google Sheet.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Enable AI storytelling

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`.
3. Add the same `GEMINI_API_KEY` value in Vercel under **Project Settings → Environment Variables**, then redeploy.

The app calls Gemini from a server route. The key is never sent to the browser. The integration uses Gemini Flash-Lite and requests structured JSON for the story slides.

**Privacy:** AI storytelling is opt-in. Before the first AI generation, the user must acknowledge that their journal entries will be sent to Google for processing. Google's Gemini API free tier currently states that submitted content may be used to improve Google products. Users can choose the classic local generator instead. Entries are not stored by this app's server; normal autosave remains in the user's browser. See [Google's Gemini API pricing and data-use details](https://ai.google.dev/gemini-api/docs/pricing).

## Deploy

Import this repository into Vercel. The classic generator works without environment variables. AI storytelling requires `GEMINI_API_KEY`.

## Local data

Journal entries and generated stories are saved in localStorage on the current device. They are not uploaded automatically. Clearing browser/site data can permanently remove them, so use **Download data backup** to keep a copy.


## Private response analytics

See [the Google Sheets setup guide](docs/google-sheets-setup.md) to connect a private spreadsheet and configure the protected creator dashboard. Response storage is optional and requires its own explicit consent. It is not implied by AI consent.
