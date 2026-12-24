"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { BrandMark, Icon, type IconName } from "./icons";
import { PaperIllustration } from "./paper-illustration";
import { PdfCanvas } from "./pdf-canvas";
import { arrangePdf, downloadPdf, mergePdfs, type Tool } from "@/lib/pdf";

const tools: { id: Tool; title: string; description: string; color: string }[] = [
  { id: "merge", title: "Merge PDF", description: "Combine multiple PDFs into one file.", color: "violet" },
  { id: "split", title: "Split PDF", description: "Extract pages from a PDF document.", color: "blue" },
  { id: "rotate", title: "Rotate PDF", description: "Turn pages to the right orientation.", color: "orange" },
  { id: "organize", title: "Organize PDF", description: "Reorder or remove document pages.", color: "mint" },
];

function Dialog({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} className={wide ? "dialog wide" : "dialog"} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="dialog-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><Icon name="close"/></button></div>
    {children}
  </dialog>;
}

function Viewer({ file, onClose }: { file: File; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [error, setError] = useState("");
  const handleError = useCallback((message: string) => setError(message), []);
  return <Dialog title={file.name} onClose={onClose} wide>
    <div className="viewer-controls">
      <button className="icon-button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} aria-label="Previous page"><Icon name="left"/></button>
      <span>Page {page} of {pages || "…"}</span>
      <button className="icon-button" disabled={!pages || page >= pages} onClick={() => setPage(p => p + 1)} aria-label="Next page"><Icon name="right"/></button>
    </div>
    <div className="viewer-body">{error ? <p role="alert">{error}</p> : <PdfCanvas file={file} page={page} onPages={setPages} onError={handleError}/>}</div>
  </Dialog>;
}

function ToolDialog({ tool, onClose }: { tool: Tool; onClose: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const generation = useRef(0);

  async function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    setError(""); setDone(false);
    if (!incoming.length || incoming.some(f => !f.name.toLowerCase().endsWith(".pdf") || !f.size)) {
      setError("Choose non-empty PDF files."); return;
    }
    if (tool === "merge") { setFiles(old => [...old, ...incoming]); return; }
    const token = ++generation.current;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await incoming[0].arrayBuffer());
      if (token !== generation.current) return;
      const indices = doc.getPageIndices();
      setFiles([incoming[0]]); setOrder(indices); setSelected(tool === "rotate" ? indices : []);
    } catch { if (token === generation.current) setError("This PDF could not be opened. It may be damaged or password-protected."); }
    finally { if (token === generation.current) setBusy(false); }
  }

  function move(index: number, direction: number) {
    setOrder(old => {
      const next = [...old]; const target = index + direction;
      if (target < 0 || target >= next.length) return old;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function run() {
    setError(""); setBusy(true); setDone(false);
    try {
      const bytes = await Promise.all(files.map(async f => new Uint8Array(await f.arrayBuffer())));
      let result: Uint8Array;
      if (tool === "merge") result = await mergePdfs(bytes);
      else {
        const pages = tool === "split" ? order.filter(i => selected.includes(i)) : order;
        result = await arrangePdf(bytes[0], pages, tool === "rotate" ? selected : []);
      }
      downloadPdf(result, `${tool === "merge" ? "merged" : tool === "split" ? "split" : tool + "d"}-document.pdf`);
      setDone(true);
    } catch (e) { setError(e instanceof Error && e.message === "Choose at least one valid page." ? e.message : "The PDF could not be processed. Check that the files can be opened."); }
    finally { setBusy(false); }
  }

  const title = tools.find(t => t.id === tool)!.title;
  return <Dialog title={title} onClose={onClose}>
    <p className="dialog-description">{tools.find(t => t.id === tool)!.description} Files stay in this browser.</p>
    <input ref={input} type="file" accept=".pdf,application/pdf" multiple={tool === "merge"} hidden onChange={e => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }}/>
    <button className="secondary-button" disabled={busy} onClick={() => input.current?.click()}><Icon name="folder"/>{files.length && tool !== "merge" ? "Replace PDF" : "Choose PDF files"}</button>
    {files.length > 0 && <ul className="file-list">{files.map((f, i) => <li key={i}><Icon name="file"/><span>{f.name}</span>{tool === "merge" && <button className="icon-button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(old => old.filter((_, n) => n !== i))}><Icon name="close"/></button>}</li>)}</ul>}
    {files.length > 0 && tool !== "merge" && <div className="page-options">
      <p>{tool === "organize" ? "Reorder or remove pages" : tool === "rotate" ? "Select pages to rotate 90° clockwise" : "Select pages to extract"}</p>
      <div className="page-list">{order.map((n, i) => <div className="page-row" key={n}>
        {tool === "organize" ? <><span>Page {n + 1}</span><div className="row-actions">
          <button className="icon-button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move page ${n + 1} up`}><Icon name="left"/></button>
          <button className="icon-button" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move page ${n + 1} down`}><Icon name="right"/></button>
          <button className="icon-button" disabled={order.length <= 1} onClick={() => setOrder(old => old.filter(i => i !== n))} aria-label={`Remove page ${n + 1}`}><Icon name="close"/></button>
        </div></> : <label><input type="checkbox" checked={selected.includes(n)} onChange={e => setSelected(old => e.target.checked ? [...old, n] : old.filter(i => i !== n))}/> Page {n + 1}</label>}
      </div>)}</div>
    </div>}
    {error && <p className="error" role="alert">{error}</p>}
    {done && <p className="success" role="status">Your PDF download is ready.</p>}
    <button className="primary-button action-button" disabled={busy || !files.length || (tool === "merge" && files.length < 2) || ((tool === "split" || tool === "rotate") && !selected.length)} onClick={() => void run()}><Icon name="download"/>{busy ? "Processing…" : "Process and download"}</button>
  </Dialog>;
}

export default function Workspace() {
  const input = useRef<HTMLInputElement>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [viewing, setViewing] = useState<File | null>(null);
  const [recent, setRecent] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState(false);
  const dragDepth = useRef(0);

  function openFile(list: FileList | File[]) {
    const file = Array.from(list)[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") || !file.size) { setError("Choose a non-empty PDF file."); return; }
    setError(""); setViewing(file);
    setRecent(old => [file, ...old.filter(f => f.name !== file.name || f.size !== file.size || f.lastModified !== file.lastModified)].slice(0, 8));
  }

  function drop(e: DragEvent) {
    e.preventDefault(); dragDepth.current = 0; setDragging(false);
    openFile(e.dataTransfer.files);
  }

  function selectTool(id: Tool) { setTool(id); setMenu(false); }

  return <div className="app-shell">
    <aside className={menu ? "sidebar mobile-open" : "sidebar"}>
      <div className="brand"><div className="brand-mark"><BrandMark/></div><span>OpenPaper</span></div>
      <div className="side-label">WORKSPACE</div>
      <nav aria-label="Workspace navigation" className="side-nav">
        <button className="nav-item active" onClick={() => { setMenu(false); setTool(null); setViewing(null); }}><Icon name="grid"/>Overview</button>
      </nav>
      <div className="side-label tools-label">PDF TOOLS</div>
      <nav aria-label="PDF tools" className="side-nav">
        {tools.map(t => <button key={t.id} className="nav-item" onClick={() => selectTool(t.id)}><Icon name={t.id as IconName}/>{t.title}</button>)}
      </nav>
      <div className="side-bottom">
        <div className="privacy-card"><div className="privacy-icon"><Icon name="shield"/></div><strong>Privacy by design</strong><p>Your documents are processed locally in your browser.</p></div>
        <div className="side-version"><span className="version-dot"/> OpenPaper workspace</div>
      </div>
    </aside>
    {menu && <button className="menu-backdrop" aria-label="Close navigation" onClick={() => setMenu(false)}/>}
    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setMenu(m => !m)} aria-label="Toggle navigation"><Icon name="menu"/></button>
        <div className="breadcrumb"><span>Workspace</span><Icon name="chevron"/><strong>Overview</strong></div>
        <div className="local-badge"><span/>Local processing</div>
      </header>
      <div className="content">
        <section className="intro"><div className="eyebrow"><span/> PDF WORKSPACE</div><h1>Your PDF workspace</h1><p>View and manage your PDFs in one private workspace.</p></section>
        <section className={dragging ? "upload-panel dragging" : "upload-panel"}
          onDragEnter={e => { e.preventDefault(); dragDepth.current++; setDragging(true); }}
          onDragOver={e => e.preventDefault()}
          onDragLeave={e => { e.preventDefault(); if (--dragDepth.current <= 0) setDragging(false); }}
          onDrop={drop} aria-label="Open a PDF">
          <div className="upload-copy">
            <div className="upload-icon"><Icon name="upload"/></div>
            <h2>Open a PDF</h2>
            <p>Drag and drop a file here, or browse to open it.</p>
            <button className="primary-button" onClick={() => input.current?.click()}><Icon name="folder"/>Browse files</button>
            <input ref={input} type="file" accept=".pdf,application/pdf" hidden onChange={e => { if (e.target.files) openFile(e.target.files); e.target.value = ""; }}/>
          </div>
          <PaperIllustration/>
        </section>
        {error && <p className="error" role="alert">{error}</p>}
        <section className="tools-section">
          <div className="section-heading"><div><div className="eyebrow subtle">TOOLBOX</div><h2>PDF tools</h2></div><span className="tool-count">4 tools</span></div>
          <div className="tool-grid">{tools.map(t => <button key={t.id} className="tool-card" onClick={() => selectTool(t.id)}>
            <span className={`tool-icon ${t.color}`}><Icon name={t.id}/></span>
            <span className="card-arrow"><Icon name="arrow"/></span>
            <strong>{t.title}</strong><span className="card-description">{t.description}</span>
          </button>)}</div>
        </section>
        <section className="recent-section">
          <div className="section-heading"><div><div className="eyebrow subtle">THIS SESSION</div><h2>Recent files</h2></div>
            {recent.length > 0 && <button className="text-button" onClick={() => setRecent([])}>Clear list</button>}
          </div>
          {recent.length ? <ul className="recent-list">{recent.map((f, i) => <li key={i}><button onClick={() => setViewing(f)}><span className="recent-file-icon"><Icon name="file"/></span><span>{f.name}</span><Icon name="chevron"/></button></li>)}</ul> :
            <div className="empty-recent"><span className="empty-icon"><Icon name="folder"/></span><div><strong>No recent files yet</strong><p>Files you open will appear here during this session.</p></div></div>}
        </section>
      </div>
    </main>
    {tool && <ToolDialog key={tool} tool={tool} onClose={() => setTool(null)}/>}
    {viewing && <Viewer key={`${viewing.name}-${viewing.lastModified}`} file={viewing} onClose={() => setViewing(null)}/>}
  </div>;
}

