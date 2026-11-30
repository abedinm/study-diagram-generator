# Study Diagram Generator

A clean, student-focused web app that converts educational notes into visual study diagrams.

## Features

- Paste educational notes
- Generate five diagram types:
  - Flowchart
  - Comparison table
  - Timeline
  - Mind map
  - Exam poster
- Local AI-style note structuring
- Visual rendering with HTML/CSS
- Download diagrams as PNG or PDF
- Responsive layout for desktop, tablet, and phone

## Run Locally

```bash
npm install
npm run dev
```

## Test

```bash
npm test
```

Unit tests cover the note parsing in `src/notes.js`.

## Build

```bash
npm run build
```

## Tech Stack

- React
- Vite
- Lucide React
- html-to-image
- jsPDF
- Vitest (unit tests)
