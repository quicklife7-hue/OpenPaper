# OpenPaper

**A free, privacy-first PDF workspace**

[Official website](https://openpaper-docs.netlify.app/) · [Source code](https://github.com/quicklife7-hue/OpenPaper) · [Report an issue](https://github.com/quicklife7-hue/OpenPaper/issues)

OpenPaper is a browser-based workspace for creating, viewing, converting and organizing PDFs. Document processing happens locally in the browser. No account is required.

## Tools

| Tool | What it does |
| --- | --- |
| Create PDF | Write a document or create blank A4 or Letter pages. |
| Word to PDF | Preview a DOCX file and use the browser’s **Save as PDF** print option. |
| PDF to Word | Export selectable PDF text to an editable DOCX file. |
| Images to PDF | Combine and reorder PNG or JPEG images. |
| PDF to images | Export pages as PNG files or a ZIP archive. |
| Extract text | Save selectable PDF text as a TXT file. |
| Merge PDF | Combine PDFs and arrange or remove individual pages. |
| Split PDF | Select pages to export as a new PDF. |
| Rotate PDF | Rotate selected pages clockwise or counterclockwise. |
| Organize PDF | Reorder or remove pages. |
| Insert blank page | Insert a blank page at a chosen position. |
| Add page numbers | Add sequential numbers to a PDF. |

Page-editing tools include thumbnail overviews. Select a thumbnail to open the full-page viewer, then close it to return to the editor. Merge and organize also support drag-and-drop ordering and keyboard-accessible move buttons.

## Getting started

Install Node.js and npm, then run

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build

```sh
npm run build
npm start
```

## Development checks

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

The project uses Next.js, React, TypeScript, Tailwind CSS, PDF.js, pdf-lib, Vitest and Playwright.

## Current limitations

- Word import supports DOCX. Save legacy DOC files as DOCX first. Complex layouts may differ in the browser print preview.
- PDF to Word exports selectable text and page breaks. It does not preserve images or complex formatting.
- Scanned PDFs require OCR, which is not yet available.
- Password-protected or damaged PDFs may not open. Some document-level features, including forms, outlines and signatures, may not survive page operations.
- The PDF viewer currently renders to canvas and does not provide selectable text or screen-reader document content.
- Large documents and image exports are limited by browser memory. Text creation uses a built-in font with a limited character set.
- Recent files are kept in the current session and cleared on refresh.

## Contributing

Contributions are welcome. Open an issue to report a problem or discuss a feature, and submit a pull request with a clear description of your changes. Run the development checks above before submitting. Please use sample documents without personal information when reporting PDF issues.
