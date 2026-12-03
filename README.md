# Yearbook

**Every year leaves a story.**

Yearbook is a lightweight, browser-only year-in-review maker. Answer thoughtful prompts about each month, choose a visual theme, and turn your entries into shareable story slides.

## Current scope

- No account, database, AI API, or backend.
- 12-month guided journal plus annual reflection.
- Local browser autosave using localStorage.
- Six visual themes: Noir, Solace, Cosmos, Bloom, Evergreen, Mono.
- Automatically composed story slides from the user's own answers.
- Individual PNG slide export and full PDF export.
- JSON data backup.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

Import this repository into Vercel. No environment variables are required.

## Privacy

Entries are stored in the current browser on the current device. They are not sent to a server. Clearing browser/site data can permanently remove them, so use **Download data backup** to keep a copy.

## Notes

This is the deliberately small first release. Interactive public story links, cloud sync, accounts and AI storytelling are not part of this version.
