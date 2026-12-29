"use client";

import { useRef, useState } from "react";
import { Dialog } from "./dialog";
import { PagePicker } from "./page-picker";
import { useDialogLifetime } from "./use-dialog-lifetime";
import { Icon } from "./icons";
import { getPdfPageCount, extractPdfText, exportPdfImages } from "@/lib/pdf-export";
import { pdfToWord } from "@/lib/pdf-to-word";
import { insertBlankPage } from "@/lib/insert-page";
import { downloadPdf } from "@/lib/pdf";
import type { PaperSize } from "@/lib/create-pdf";

export type UtilityTool = "toImages" | "toWord" | "extract" | "insert";
const titles: Record<UtilityTool, string> = { toImages: "PDF to images", toWord: "PDF to Word", extract: "Extract text", insert: "Insert blank page" };

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = name; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function UtilityDialog({ tool, onClose }: { tool: UtilityTool; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const active = useDialogLifetime();
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState("1");
  const [all, setAll] = useState(true);
  const [scale, setScale] = useState("1.5");
  const [after, setAfter] = useState("0");
  const [size, setSize] = useState<PaperSize | "Match">("Match");
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function choose(next: File) {
    const token = ++generation.current;
    setError(""); setDone(false); setText(null); setFile(null); setCount(0); setBusy(false);
    if (!/\.pdf$/i.test(next.name) || !next.size) { setError("Choose a non-empty PDF."); return; }
    setBusy(true);
    try {
      const pages = await getPdfPageCount(next);
      if (token !== generation.current || !active.current) return;
      setFile(next); setCount(pages); setPage("1"); setAfter(String(pages));
    } catch { if (token === generation.current) setError("This PDF could not be opened."); }
    finally { if (token === generation.current) setBusy(false); }
  }

  async function run() {
    if (!file) return;
    setBusy(true); setError(""); setDone(false); setProgress(0);
    try {
      if (tool === "toImages") {
        const chosen = Number(page);
        if (!all && (!Number.isInteger(chosen) || chosen < 1 || chosen > count)) {
          setError("Choose a page within the document."); return;
        }
        const pages = all ? Array.from({ length: count }, (_, i) => i + 1) : [chosen];
        const blob = await exportPdfImages(file, pages, Number(scale), setProgress);
        if (!active.current) return;
        downloadBlob(blob, pages.length > 1 ? "pdf-pages.zip" : `page-${pages[0]}.png`);
      } else if (tool === "toWord") {
        const blob = await pdfToWord(file);
        if (!active.current) return;
        downloadBlob(blob, "converted-document.docx");
      } else if (tool === "extract") {
        if (text === null) { const extracted = await extractPdfText(file); if (active.current) setText(extracted); return; }
        downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), "extracted-text.txt");
      } else {
        const position = Number(after);
        if (!after.trim() || !Number.isInteger(position) || position < 0 || position > count) {
          setError("Choose a position within the document."); return;
        }
        const result = await insertBlankPage(new Uint8Array(await file.arrayBuffer()), position, size);
        if (!active.current) return;
        downloadPdf(result, "document-with-blank-page.pdf");
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error && (e.message === "Page is too large to export at this resolution." || e.message === "No selectable text was found. Scanned PDFs require OCR.")
        ? e.message : "The PDF could not be processed. Try opening a different document.");
    } finally { setBusy(false); }
  }

  return <Dialog title={titles[tool]} onClose={onClose} wide={tool === "toImages" || tool === "insert"}>
    <p className="dialog-description">{tool === "toImages" ? "Export pages as PNG images. Multiple pages are packaged in a ZIP." : tool === "toWord" ? "Convert selectable PDF text into an editable Word document. Complex layouts and images are not preserved. Scanned pages require OCR." : tool === "extract" ? "Extract selectable text to a plain text file. Scanned pages require OCR, which is not yet available." : "Add a blank page at any position in your document."} Files stay in this browser.</p>
    <div className="creation-fields">
      <input ref={input} hidden type="file" accept=".pdf,application/pdf" onChange={e => { if (e.target.files?.[0]) void choose(e.target.files[0]); e.target.value = ""; }}/>
      <button className="secondary-button" disabled={busy} onClick={() => input.current?.click()}><Icon name="folder"/>{file ? "Replace PDF" : "Choose PDF"}</button>
      {file && <p className="selected-document"><Icon name="file"/><span>{file.name} · {count} {count === 1 ? "page" : "pages"}</span></p>}
      {file && tool === "toImages" && <>
        <label className="check-label"><input type="checkbox" checked={all} onChange={e => { setAll(e.target.checked); setDone(false); }}/> Export all pages</label>
        {!all && <label>Page number<input type="number" min="1" max={count} value={page} onChange={e => { setPage(e.target.value); setDone(false); }}/></label>}
        <label>Resolution<select value={scale} onChange={e => { setScale(e.target.value); setDone(false); }}><option value="1">Standard</option><option value="1.5">High</option><option value="2">Higher</option></select></label>
      </>}
      {file && tool === "insert" && <>
        <label>Insert after page (0 for beginning)<input type="number" min="0" max={count} value={after} onChange={e => { setAfter(e.target.value); setDone(false); }}/></label>
        <label>Page size<select value={size} onChange={e => { setSize(e.target.value as PaperSize | "Match"); setDone(false); }}><option value="Match">Match nearby page</option><option>A4</option><option>Letter</option></select></label>
      </>}
      {text !== null && <label>Extracted text<textarea rows={8} value={text} onChange={e => { setText(e.target.value); setDone(false); }}/>{!text.trim() && <small>No selectable text was found.</small>}</label>}
    </div>
    {file && tool === "toImages" && <PagePicker key={file.name + file.lastModified} file={file} count={count} selected={all ? 0 : Number(page)} onSelect={number => { setAll(false); setPage(String(number)); setDone(false); }}/>}
    {file && tool === "insert" && <PagePicker key={file.name + file.lastModified} file={file} count={count} selected={Number(after)} onSelect={number => { setAfter(String(number)); setDone(false); }}/>}
    {busy && tool === "toImages" && progress > 0 && <p role="status">Exported {progress} page(s)…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {done && <p className="success" role="status">Your download is ready.</p>}
    <button className="primary-button action-button" disabled={busy || !file || (tool === "extract" && text !== null && !text.trim())} onClick={() => void run()}><Icon name="download"/>{busy ? "Processing…" : tool === "extract" && text === null ? "Extract text" : "Download"}</button>
  </Dialog>;
}
