# LexiLens

LexiLens is a calm, dyslexia-friendly reading assistant. Paste text, upload a photo of a page, or enter a website URL to read simplified language with comfortable typography, read-aloud word highlighting, syllable breakdowns, and an adaptive list of words you find hard.

> **Note:** LexiLens is a reading support tool, never a diagnostic one. There is no login and no database — your preferences and saved words stay in your browser.

---

## Project Status

- **Frontend:** Completed (running with mock API responses behind `USE_MOCKS = true` and temporary website-extractor stubs)
- **Backend:** Remaining (`app/api/**`, `lib/target-url.js`, `lib/extract.js`, `lib/cache.js`, `lib/rate-limit.js`)
- **AI:** Remaining (`lib/ai/**`, Gemini simplification & quiz, `hyphen` syllabification, `scripts/test-ai.mjs`)

---

## Features

- **Multiple ways to read**
  - Paste any text (with two built-in demo passages)
  - Upload or take a photo of a page (in-browser OCR with `tesseract.js` and an editable text preview)
  - Open a website article via `/<website-url>`
- **Dyslexia-friendly reader**
  - Fonts: **Lexend**, **OpenDyslexic** (if installed or bundled locally), or **System Sans**
  - Adjustable text size, line height, letter spacing, and soft background tints (cream default)
  - Line-focus mode to dim every paragraph except the one you are reading
  - Display settings available both on `/settings` and in a reader side panel
- **Lazy language simplification**
  - Simplifies paragraphs as they scroll near the viewport, one request at a time
  - Splits paragraphs over 2,000 characters at sentence boundaries
  - Toggle between **Original** and **Simplified** text and switch between **easy** and **medium** levels
  - Shows a skeleton loader while simplifying and falls back to original text if a request fails
  - Sends your top 50 saved hard words as `knownWords`
- **Read aloud with highlighting**
  - Built-in Web Speech API (free, no backend TTS required)
  - Speaks one sentence per utterance with play, pause, stop, and speed controls
  - Maps `onboundary` events to word highlighting, or highlights the whole sentence when boundary events are unavailable
- **Adaptive hard words**
  - Click any word to open a popover with syllables (`·`), **Say it**, and **This is hard**
  - Saved words and counts are stored locally and viewable/manageable on `/words`
- **Quick comprehension check**
  - Optional **Check understanding** button calling `POST /api/quiz`

---

## Routes

| Route | Description |
| --- | --- |
| `/` | Paste text, try sample passages, enter a website URL, or upload a page photo |
| `/read` | Reader for pasted or OCR text (loaded from `sessionStorage`) |
| `/[...url]` | Server-rendered reader for a website URL |
| `/settings` | Reading preferences with live preview |
| `/words` | Saved hard words with syllables, counts, remove, and clear all |

---

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Tesseract.js](https://img.shields.io/badge/Tesseract.js-OCR-4B5563?style=for-the-badge)
![Web Speech API](https://img.shields.io/badge/Web_Speech_API-TTS-0369A1?style=for-the-badge)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

- **Framework:** Next.js (App Router), React, JavaScript
- **Styling:** Tailwind CSS v4
- **AI:** `@google/genai` (server-side)
- **OCR:** `tesseract.js` (browser-side)
- **Audio:** Web Speech API (`window.speechSynthesis`)
- **Syllables:** `hyphen` (AI module) with a temporary browser fallback
- **Web extraction:** `@mozilla/readability`, `linkedom`, `ipaddr.js`
- **Hosting:** Vercel

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Create a `.env.local` file (never commit it) when enabling the live Gemini backend:

```bash
GEMINI_API_KEY=your_api_key_here
```

---

## Frontend Mocks & Backend Integration

Until the Backend and AI routes are connected, the frontend runs with `USE_MOCKS = true` in `lib/client/api.js` and temporary stubs for `lib/target-url.js` and `lib/extract.js`.

Once Backend and AI are merged:

1. Set `USE_MOCKS = false` in `lib/client/api.js`.
2. Let Backend replace `lib/target-url.js` and `lib/extract.js` with full SSRF protection and Readability extraction.
3. Switch syllable imports in `components/Reader.js`, `components/WordPopover.js`, and `app/words/page.js` from `lib/client/words.js` to `@/lib/ai/syllabify`.
4. Optionally remove `lib/client/words.js` and the unused legacy components `components/ReaderView.js` and `components/ReaderControls.js`.

---

## Shared API & Storage Contract

### `POST /api/simplify`
- Request: `{ text: string (max 2000 chars), level: "easy" | "medium", knownWords: string[] (max 50) }`
- Response: `{ simplifiedText: string, hardWords: string[], source: "gemini" | "fallback" }`

### `POST /api/quiz`
- Request: `{ text: string (max 6000 chars) }`
- Response: `{ questions: [{ question: string, options: string[4], answerIndex: 0-3 }] }`

Errors return an HTTP status plus `{ error: { code: string, message: string } }`.

### Browser storage
- `localStorage["lexi:settings"]` — `{ font, fontSize, lineHeight, letterSpacing, overlay, rate, level }`
- `localStorage["lexi:hardWords"]` — `{ [word]: count }`
- `sessionStorage["lexi:text"]` — `{ title, paragraphs }`

---

## Team Ownership

| Track | Files |
| --- | --- |
| **Frontend** | `app/**/page.js`, `app/layout.js`, `components/**`, `lib/client/**` |
| **Backend** | `app/api/**`, `lib/target-url.js`, `lib/extract.js`, `lib/cache.js`, `lib/rate-limit.js`, config |
| **AI** | `lib/ai/**`, `scripts/test-ai.mjs` |
