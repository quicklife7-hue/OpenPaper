"use client";

import { useMemo, useRef, useState, type DragEvent } from "react";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { PageThumbnail } from "./page-thumbnail";
import { PdfViewerDialog } from "./pdf-viewer-dialog";
import { useDialogLifetime } from "./use-dialog-lifetime";
import { arrangePdf, composePdf, downloadPdf, type Tool } from "@/lib/pdf";

type Source = { id: number; file: File };
type Page = { id: number; source: number; index: number };
const titles: Record<Tool, string> = { merge: "Merge PDF", split: "Split PDF", rotate: "Rotate PDF", organize: "Organize PDF" };

export function PageEditor({ tool, onClose }: { tool: Tool; onClose: () => void }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [rotation, setRotation] = useState<90 | -90>(90);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [preview, setPreview] = useState<{ file: File; page: number } | null>(null);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const dragged = useRef<number | null>(null);
  const active = useDialogLifetime();
  const canReorder = tool === "merge" || tool === "organize";
  const sourceById = useMemo(() => new Map(sources.map(source => [source.id, source])), [sources]);
  const selectedIds = useMemo(() => new Set(selected), [selected]);

  async function addFiles(list: FileList) {
    const incoming = Array.from(list);
    setError(""); setDone(false);
    if (tool !== "merge") { setSources([]); setPages([]); setSelected([]); }
    if (!incoming.length || incoming.some(file => !/\.pdf$/i.test(file.name) || !file.size)) {
      setError("Choose non-empty PDF files."); return;
    }
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const loaded = await Promise.all(incoming.map(async file => {
        const document = await PDFDocument.load(await file.arrayBuffer());
        return { file, count: document.getPageCount() };
      }));
      if (!active.current) return;
      const newSources: Source[] = [];
      const newPages: Page[] = [];
      for (const { file, count } of loaded) {
        const source = { id: nextId.current++, file };
        newSources.push(source);
        for (let index = 0; index < count; index++) newPages.push({ id: nextId.current++, source: source.id, index });
      }
      setSources(old => tool === "merge" ? [...old, ...newSources] : newSources);
      setPages(old => tool === "merge" ? [...old, ...newPages] : newPages);
      setSelected(tool === "rotate" ? newPages.map(page => page.id) : []);
    } catch { if (active.current) setError("A PDF could not be opened. Check that the files can be opened."); }
    finally { if (active.current) setBusy(false); }
  }

  function move(id: number, target: number) {
    setPages(old => {
      const from = old.findIndex(page => page.id === id);
      if (from < 0 || target < 0 || target >= old.length || from === target) return old;
      const next = [...old];
      next.splice(target, 0, next.splice(from, 1)[0]);
      return next;
    });
    setDone(false);
  }

  function moveSource(id: number, direction: number) {
    const from = sources.findIndex(source => source.id === id);
    const target = from + direction;
    if (from < 0 || target < 0 || target >= sources.length) return;
    const next = [...sources];
    [next[from], next[target]] = [next[target], next[from]];
    setSources(next);
    const positions = new Map(next.map((source, i) => [source.id, i]));
    setPages(old => [...old].sort((a, b) => positions.get(a.source)! - positions.get(b.source)!));
    setDone(false);
  }

  function removeSource(id: number) {
    setSources(old => old.filter(source => source.id !== id));
    setPages(old => old.filter(page => page.source !== id));
    setDone(false);
  }

  function drop(event: DragEvent, index: number) {
    event.preventDefault();
    if (dragged.current !== null) move(dragged.current, index);
    dragged.current = null;
  }

  async function run() {
    setBusy(true); setError(""); setDone(false);
    try {
      let result: Uint8Array;
      if (tool === "merge") {
        const bytes = await Promise.all(sources.map(async source => new Uint8Array(await source.file.arrayBuffer())));
        const indices = new Map(sources.map((source, index) => [source.id, index]));
        result = await composePdf(bytes, pages.map(page => ({ file: indices.get(page.source)!, page: page.index })));
      } else {
        const order = pages.filter(page => tool !== "split" || selectedIds.has(page.id)).map(page => page.index);
        const rotated = pages.filter(page => selectedIds.has(page.id)).map(page => page.index);
        result = await arrangePdf(new Uint8Array(await sources[0].file.arrayBuffer()), order, tool === "rotate" ? rotated : [], rotation);
      }
      if (!active.current) return;
      downloadPdf(result, `${tool === "merge" ? "merged" : tool === "split" ? "split" : tool + "d"}-document.pdf`);
      setDone(true);
    } catch { if (active.current) setError("The PDF could not be processed. Check that the files can be opened."); }
    finally { if (active.current) setBusy(false); }
  }

  const usedSources = new Set(pages.map(page => page.source)).size;
  const disabled = busy || !pages.length || (tool === "merge" && usedSources < 2)
    || ((tool === "split" || tool === "rotate") && !selected.length);
  const instructions = tool === "merge" ? "Add PDFs, then drag pages into the order you want."
    : tool === "organize" ? "Drag pages to reorder them or remove pages you do not need."
    : tool === "split" ? "Select the pages to include in your new PDF."
    : "Select pages to rotate and choose a direction. The previews show the result.";

  return <>
  <Dialog title={titles[tool]} onClose={onClose} wide>
    <p className="dialog-description">{instructions} Select a thumbnail to view the full page. Files stay in this browser.</p>
    <input ref={input} hidden type="file" accept=".pdf,application/pdf" multiple={tool === "merge"} onChange={e => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }}/>
    <button className="secondary-button" disabled={busy} onClick={() => input.current?.click()}><Icon name="folder"/>{tool === "merge" ? "Add PDFs" : sources.length ? "Replace PDF" : "Choose PDF"}</button>
    {tool === "merge" && sources.length > 0 && <ul className="file-list">{sources.map((source, index) => <li key={source.id}>
      <Icon name="file"/><span>{source.file.name}</span><div className="row-actions">
        <button className="icon-button" disabled={busy || index === 0} onClick={() => moveSource(source.id, -1)} aria-label={`Move ${source.file.name} up`}><Icon name="up"/></button>
        <button className="icon-button" disabled={busy || index === sources.length - 1} onClick={() => moveSource(source.id, 1)} aria-label={`Move ${source.file.name} down`}><Icon name="down"/></button>
        <button className="icon-button" disabled={busy} onClick={() => removeSource(source.id)} aria-label={`Remove ${source.file.name}`}><Icon name="close"/></button>
      </div>
    </li>)}</ul>}
    {pages.length > 0 && <>
      {tool === "rotate" && <label className="rotation-control">Rotation direction<select value={rotation} onChange={event => { setRotation(Number(event.target.value) as 90 | -90); setDone(false); }}><option value={90}>Clockwise 90°</option><option value={-90}>Counterclockwise 90°</option></select></label>}
      <div className="page-overview-heading"><strong>Page overview</strong><span>{pages.length} {pages.length === 1 ? "page" : "pages"}</span></div>
      {(tool === "split" || tool === "rotate") && <div className="selection-actions">
        <button className="text-button" onClick={() => { setSelected(pages.map(page => page.id)); setDone(false); }}>Select all</button>
        <button className="text-button" onClick={() => { setSelected([]); setDone(false); }}>Clear selection</button>
      </div>}
      <div className="page-overview">{pages.map((page, index) => {
        const source = sourceById.get(page.source)!;
        const checked = selectedIds.has(page.id);
        return <div key={page.id} className={`page-tile ${checked ? "page-selected" : ""}`} draggable={canReorder && !busy}
          onDragStart={e => { dragged.current = page.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(page.id)); }}
          onDragOver={e => { if (canReorder) e.preventDefault(); }} onDrop={e => { if (canReorder) drop(e, index); }}
          onDragEnd={() => { dragged.current = null; }}>
          <button className="thumbnail-button" draggable={false} aria-label={`View ${source.file.name} page ${page.index + 1}`} onClick={() => setPreview({ file: source.file, page: page.index + 1 })}>
            <PageThumbnail file={source.file} page={page.index} rotation={tool === "rotate" && checked ? rotation : 0}/>
            <span className="preview-hint">View page</span>
          </button>
          {tool === "split" || tool === "rotate" ? <label className="tile-label"><input type="checkbox" checked={checked} onChange={e => { setSelected(old => e.target.checked ? [...old, page.id] : old.filter(id => id !== page.id)); setDone(false); }}/> Page {page.index + 1}</label>
            : <span className="tile-label">Page {page.index + 1}</span>}
          {tool === "merge" && <small className="tile-source" title={source.file.name}>{source.file.name}</small>}
          {canReorder && <div className="tile-actions">
            <button className="icon-button" disabled={busy || index === 0} onClick={() => move(page.id, index - 1)} aria-label={`Move page ${page.index + 1} up`}><Icon name="up"/></button>
            <button className="icon-button" disabled={busy || index === pages.length - 1} onClick={() => move(page.id, index + 1)} aria-label={`Move page ${page.index + 1} down`}><Icon name="down"/></button>
            <button className="icon-button" disabled={busy || pages.length <= 1} onClick={() => { setPages(old => old.filter(p => p.id !== page.id)); setDone(false); }} aria-label={`Remove page ${page.index + 1}`}><Icon name="close"/></button>
          </div>}
        </div>;
      })}</div>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
    {done && <p className="success" role="status">Your PDF download is ready.</p>}
    <button className="primary-button action-button" disabled={disabled} onClick={() => void run()}><Icon name="download"/>{busy ? "Processing…" : "Process and download"}</button>
  </Dialog>
  {preview && <PdfViewerDialog file={preview.file} initialPage={preview.page} onClose={() => setPreview(null)}/>}
  </>;
}
