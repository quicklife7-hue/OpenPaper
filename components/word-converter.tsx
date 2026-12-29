"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { printWordPreview } from "@/lib/word-print";

export function WordConverter() {
  const input = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"empty" | "loading" | "ready" | "error">("empty");
  const [message, setMessage] = useState("");
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!file || !preview.current) return;
    let cancelled = false;
    const destination = preview.current;
    async function render() {
      try {
        const { renderAsync } = await import("docx-preview");
        const container = document.createElement("div");
        const styles = document.createElement("div");
        const body = document.createElement("div");
        container.append(styles, body);
        await renderAsync(file!, body, styles, {
          useBase64URL: true,
          ignoreLastRenderedPageBreak: false,
          renderAltChunks: false,
        });
        if (cancelled) return;
        destination.replaceChildren(container);
        setState("ready");
      } catch {
        if (!cancelled) { setState("error"); setMessage("This Word document could not be opened. Try another DOCX file."); }
      }
    }
    void render();
    return () => { cancelled = true; destination.replaceChildren(); };
  }, [file]);

  function choose(next: File) {
    setMessage("");
    setFile(null);
    if (!/\.docx$/i.test(next.name) || !next.size) {
      setState("error"); setMessage("Choose a non-empty Word .docx file. Older .doc files need to be saved as .docx first."); return;
    }
    setState("loading");
    setFile(next);
  }

  async function print() {
    if (!preview.current || state !== "ready") return;
    setPrinting(true); setMessage("");
    try {
      await printWordPreview(preview.current);
      setMessage("Choose Save as PDF in the print dialog to save your document.");
    } catch { setMessage("The print dialog could not be opened. Please try again."); }
    finally { setPrinting(false); }
  }

  return <div className="word-converter">
    <p className="dialog-description">Choose a Word document, review the preview, then select Save as PDF in your browser’s print dialog.</p>
    <input ref={input} hidden type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={e => { if (e.target.files?.[0]) choose(e.target.files[0]); e.target.value = ""; }}/>
    <button className="secondary-button" onClick={() => input.current?.click()}><Icon name="folder"/>{file ? "Replace Word document" : "Choose Word document"}</button>
    {file && <p className="selected-document"><Icon name="file"/><span>{file.name}</span></p>}
    {state === "loading" && <p role="status">Preparing preview…</p>}
    <div ref={preview} className={state === "ready" ? "word-preview" : "word-preview hidden-preview"} aria-label="Word document preview"/>
    {message && <p className={state === "error" ? "error" : "dialog-description"} role={state === "error" ? "alert" : "status"}>{message}</p>}
    <small className="word-note">DOCX files are processed locally. Complex layouts may differ from Word.</small>
    <button className="primary-button action-button" disabled={state !== "ready" || printing} onClick={() => void print()}><Icon name="download"/>Print / Save as PDF</button>
  </div>;
}
