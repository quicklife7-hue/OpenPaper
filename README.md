# OpenPaper (Beta)

**Beta release** — OpenPaper is a privacy-first PDF workspace built with Next.js, React, TypeScript and Tailwind CSS. PDF viewing uses PDF.js and page operations use pdf-lib. Documents are processed in the browser.

## Getting started

Install Node.js and run the following commands.

```sh
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

## Current features

- Open and navigate PDFs locally, including drag and drop.
- Merge PDFs in selection order.
- Extract selected pages, rotate selected pages clockwise, and reorder or remove pages.
- Reopen files from the current session. The list is cleared on refresh.

## Limitations

Password-protected or damaged PDFs may not open. The viewer renders pages to a canvas and does not yet provide selectable text, search or screen-reader document content. Page operations create a new PDF and may not preserve document-level features such as forms, outlines or signatures. Large files can be limited by browser memory. Split exports one PDF containing the selected pages.
