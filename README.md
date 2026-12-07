# CV Creator

[![CI](https://github.com/sjakaev/cv-creator/actions/workflows/ci.yml/badge.svg)](https://github.com/sjakaev/cv-creator/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![License](https://img.shields.io/badge/License-MIT-green)

A resume and cover letter builder that runs entirely in the browser: fill in a form, watch a live PDF preview update next to it, and download a clean CV and a matching cover letter. No backend, no sign-up — your data stays in `localStorage`.

**Live demo:** https://cv-creator-eu.netlify.app/

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img alt="CV Creator: form editor on the left, live PDF preview on the right" src="docs/screenshot-light.png">
</picture>

Two single-column templates — **Classic** and **Modern** — render the same data:

![Classic and Modern templates](docs/templates.png)

A **cover letter** shares the CV's header and template, so both documents read as a set:

![CV and matching cover letter in the Modern template](docs/cv-and-cover-letter.png)

## Features

- **Live PDF preview** — the real PDF (not an HTML imitation) re-renders as you type, debounced to stay responsive.
- **Two PDF templates**, switchable instantly:
  - *Classic* — compact one-pager in Fira Sans: underlined headings, role first with `Company — description` below, certificates as a list, skills last.
  - *Modern* — PT Sans, dark-gray text, ruled headings, skills before experience, `Role | Company` entries with full month names, one-line languages.

  Both are single-column on purpose: one linear reading order is what ATS parsers and AI screeners extract most reliably — and a test renders every template to PDF and checks the extracted text order.
- **Six fonts** — Roboto, PT Sans, Fira Sans, Inter, Noto Serif and PT Serif, all with Cyrillic; or leave it to the template.
- **Grouped achievements** — start an achievement with `#` to turn it into a subheading for the bullets below it.
- **Cover letter** — company, job title, recipient, greeting, body (paragraphs, `**bold**`, lists) and closing; name and contacts come from the CV, the signature is filled in automatically. Saved and exported together with the CV.
- **Word export** — the CV or letter as a `.docx` with real headings, lists and links, in one column without tables.
- **One-click export** — the PDF is generated on demand and saved as `firstname_lastname_cv_YYYY-MM-DD.pdf` (or `…_cover_letter_…`).
- **Sections:** personal info, summary, work experience with achievements, education, skills, certificates, languages.
- **Lightweight Markdown** in Skills and Languages: `**bold**`, `*italic*`, `- lists`.
- **Smart contacts** — paste a LinkedIn URL or just a username, `@telegram` or a `t.me` link; links in the PDF are clickable.
- **Auto-save** to `localStorage` on every keystroke — including half-filled “Add new …” entries, which survive reloads and tab switches. Saved data is versioned and migrated.
- **JSON backup** — export the CV to a file and import it on another device; imported files are validated and normalized.
- **Resilient preview** — if the PDF engine fails to load, only the preview shows an error; the form and data keep working.
- **Unicode-ready** — self-hosted fonts with Latin and Cyrillic glyphs.
- **Light and dark themes** that follow the OS setting automatically.
- **Works on phones** — Edit / Preview switch, and every PDF page is drawn with pdf.js instead of relying on the browser's PDF viewer.
- **Reorderable entries** — move jobs, education and certificates up or down.
- **Accessible forms** — every field is labelled; switches and entry buttons work from the keyboard.
- **Resizable split view** on desktop.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, static export), React 19, TypeScript (strict) |
| State | Zustand + `persist` middleware |
| PDF | `@react-pdf/renderer` |
| UI | Tailwind CSS, shadcn/ui (Radix primitives), lucide icons |
| Quality | ESLint, Vitest, GitHub Actions CI |

## Architecture

```
src/
├── app/                    # Next.js entry (layout, page, global styles)
├── components/
│   ├── form/               # Editor: CV / cover letter switch, one form per CV section, letter form
│   ├── pdf/                # CV and cover letter documents (shared header + per-template themes), viewer, download
│   ├── preview/            # Preview panel (lazy-loads PDF code client-side)
│   ├── layout/             # Resizable editor/preview split
│   └── ui/                 # shadcn/ui primitives
└── lib/
    ├── store/cv-store.ts   # Zustand store, sample data, persistence & migrations
    ├── cv-format.ts        # Pure helpers: dates, contacts, Markdown parsing, filenames
    ├── cv-file.ts          # JSON export/import with validation
    ├── templates.ts        # Template ids and names (no PDF dependency)
    └── types/cv.ts         # CV data model
```

Formatting logic lives in pure functions (`cv-format.ts`) so it is unit-tested independently of the PDF renderer.

## Getting started

Requires Node.js 22+.

```bash
git clone https://github.com/sjakaev/cv-creator.git
cd cv-creator
npm install
npm run dev          # http://localhost:3000
```

| Script | Description |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Static production build into `out/` |
| `npm start` | Serve the `out/` build locally |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |

## Deployment

The app is exported as static files (`output: 'export'`), so `out/` can be hosted anywhere: Netlify (config in `netlify.toml`), Vercel, GitHub Pages, or any CDN.

### Render API

`npm run build:server` (or the `Dockerfile`) builds a Node server that also renders documents for other apps:

```bash
curl -o cv.docx http://localhost:3000/api/render -H 'Content-Type: application/json' \
  -d '{"format": "docx", "template": "classic", "data": {"personalInfo": {"firstName": "John", "lastName": "Smith"}}}'
```

| Field | Values |
| --- | --- |
| `data` | CV data, as in an exported JSON file (required) |
| `format` | `pdf` (default), `docx` |
| `kind` | `cv` (default), `letter` — needs `coverLetter` |
| `template` | `classic` (default), `modern` |
| `font` | `auto` (default), `roboto`, `ptsans`, `firasans`, `inter`, `notoserif`, `ptserif` |
| `date` | Date on the letter, `YYYY-MM-DD` |

## License

MIT — see [LICENSE](LICENSE).
