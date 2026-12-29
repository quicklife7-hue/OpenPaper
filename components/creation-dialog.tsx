"use client";

import { useRef, useState } from "react";
import { Dialog } from "./dialog";
import { WordConverter } from "./word-converter";
import { useDialogLifetime } from "./use-dialog-lifetime";
import { Icon } from "./icons";
import { createTextPdf, imagesToPdf, numberPdf, type CreationTool, type PaperSize } from "@/lib/create-pdf";
import { downloadPdf } from "@/lib/pdf";

const titles: Record<CreationTool, string> = { create: "Create PDF", word: "Word to PDF", images: "Images to PDF", number: "Add page numbers" };

export function CreationDialog({ tool, onClose }: { tool: CreationTool; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [size, setSize] = useState<PaperSize>("A4");
  const [files, setFiles] = useState<File[]>([]);
  const [start, setStart] = useState("1");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const active = useDialogLifetime();

  function addFiles(list: FileList) {
    const incoming = Array.from(list);
    setError(""); setDone(false);
    const valid = incoming.every(file => file.size > 0 && (tool === "number"
      ? /\.pdf$/i.test(file.name)
      : /\.(png|jpe?g)$/i.test(file.name)));
    if (!valid) { if (tool === "number") setFiles([]); setError(tool === "number" ? "Choose a non-empty PDF." : "Choose PNG or JPEG images."); return; }
    setFiles(old => tool === "number" ? incoming.slice(0, 1) : [...old, ...incoming]);
  }

  function move(index: number, offset: number) {
    setFiles(old => {
      const next = [...old];
      const target = index + offset;
      if (target < 0 || target >= next.length) return old;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function run() {
    setBusy(true); setError(""); setDone(false);
    try {
      let result: Uint8Array;
      if (tool === "create") result = await createTextPdf(title, text, size);
      else if (tool === "images") result = await imagesToPdf(await Promise.all(files.map(async file => new Uint8Array(await file.arrayBuffer()))), size);
      else result = await numberPdf(new Uint8Array(await files[0].arrayBuffer()), Number(start));
      if (!active.current) return;
      downloadPdf(result, tool === "create" ? "new-document.pdf" : tool === "images" ? "images.pdf" : "numbered-document.pdf");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error && (e.message === "Enter a positive whole number." || e.message === "Choose PNG or JPEG images.")
        ? e.message : tool === "create" ? "Some characters cannot be rendered with the built-in font. Try Latin characters." : "The file could not be processed. Check that it can be opened.");
    } finally { setBusy(false); }
  }

  return <Dialog title={titles[tool]} onClose={onClose} wide={tool === "word"}>
    {tool === "word" ? <WordConverter/> : <>
    <p className="dialog-description">{tool === "create" ? "Write a document or leave the fields empty for a blank PDF." : tool === "images" ? "Combine PNG and JPEG images into a PDF in the order shown." : "Place a number at the bottom of every page."} Files stay in this browser.</p>
    <div className="creation-fields">
      {tool === "create" && <>
        <label>Document title (optional)<input value={title} onChange={e => setTitle(e.target.value)} placeholder="Document title"/></label>
        <label>Document text<textarea value={text} onChange={e => setText(e.target.value)} rows={7} placeholder="Write your document here…"/></label>
        <small>Text flows onto new pages automatically. The built-in font supports Latin characters.</small>
      </>}
      {tool !== "create" && <>
        <input ref={input} type="file" hidden accept={tool === "number" ? ".pdf,application/pdf" : ".png,.jpg,.jpeg,image/png,image/jpeg"} multiple={tool === "images"} onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}/>
        <button className="secondary-button" disabled={busy} onClick={() => input.current?.click()}><Icon name="folder"/>{tool === "number" ? "Choose PDF" : "Add images"}</button>
        <ul className="file-list">{files.map((file, i) => <li key={i}><Icon name={tool === "images" ? "images" : "file"}/><span>{file.name}</span>
          {tool === "images" && <div className="row-actions">
            <button className="icon-button" disabled={i === 0 || busy} onClick={() => move(i, -1)} aria-label={`Move image ${i + 1} up`}><Icon name="up"/></button>
            <button className="icon-button" disabled={i === files.length - 1 || busy} onClick={() => move(i, 1)} aria-label={`Move image ${i + 1} down`}><Icon name="down"/></button>
          </div>}
          <button className="icon-button" disabled={busy} onClick={() => setFiles(old => old.filter((_, n) => n !== i))} aria-label={`Remove ${file.name}`}><Icon name="close"/></button>
        </li>)}</ul>
      </>}
      {tool !== "number" && <label>Page size<select value={size} onChange={e => setSize(e.target.value as PaperSize)}><option>A4</option><option>Letter</option></select></label>}
      {tool === "number" && <label>Starting number<input type="number" min="1" step="1" value={start} onChange={e => setStart(e.target.value)}/></label>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {done && <p className="success" role="status">Your PDF download is ready.</p>}
    <button className="primary-button action-button" disabled={busy || (tool !== "create" && !files.length)} onClick={() => void run()}><Icon name="download"/>{busy ? "Processing…" : "Download PDF"}</button>
    </>}
  </Dialog>;
}
