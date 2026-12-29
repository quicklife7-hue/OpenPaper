"use client";

import { useRef, useState, type DragEvent } from "react";
import { BrandMark, Icon } from "./icons";
import { PaperIllustration } from "./paper-illustration";
import { PdfViewerDialog } from "./pdf-viewer-dialog";
import { PageEditor } from "./page-editor";
import { CreationDialog } from "./creation-dialog";
import type { CreationTool } from "@/lib/create-pdf";
import { UtilityDialog, type UtilityTool } from "./utility-dialog";
import type { Tool } from "@/lib/pdf";

type WorkspaceTool = Tool | CreationTool | UtilityTool;
type Category = "Create & convert" | "Edit PDF";
const categories: Category[] = ["Create & convert", "Edit PDF"];

function isUtilityTool(tool: WorkspaceTool): tool is UtilityTool {
  return tool === "toImages" || tool === "toWord" || tool === "extract" || tool === "insert";
}

function categoryFor(tool: WorkspaceTool): Category {
  return ["create", "word", "images", "toImages", "toWord", "extract"].includes(tool) ? "Create & convert" : "Edit PDF";
}

function isCreationTool(tool: WorkspaceTool): tool is CreationTool {
  return tool === "create" || tool === "word" || tool === "images" || tool === "number";
}

const tools: { id: WorkspaceTool; title: string; description: string; color: string }[] = [
  { id: "create", title: "Create PDF", description: "Write a document or start with a blank page.", color: "violet" },
  { id: "word", title: "Word to PDF", description: "Convert a Word DOCX document to PDF.", color: "blue" },
  { id: "toWord", title: "PDF to Word", description: "Convert selectable PDF text to an editable DOCX.", color: "violet" },
  { id: "images", title: "Images to PDF", description: "Turn PNG and JPEG images into a PDF.", color: "blue" },
  { id: "toImages", title: "PDF to images", description: "Export pages as PNG images or a ZIP.", color: "mint" },
  { id: "extract", title: "Extract text", description: "Save selectable text as a text file.", color: "blue" },
  { id: "insert", title: "Insert blank page", description: "Add a blank page anywhere in a PDF.", color: "violet" },
  { id: "merge", title: "Merge PDF", description: "Combine multiple PDFs into one file.", color: "violet" },
  { id: "split", title: "Split PDF", description: "Extract pages from a PDF document.", color: "blue" },
  { id: "rotate", title: "Rotate PDF", description: "Turn pages to the right orientation.", color: "orange" },
  { id: "organize", title: "Organize PDF", description: "Reorder or remove document pages.", color: "mint" },
  { id: "number", title: "Add page numbers", description: "Number the pages of a PDF document.", color: "orange" },
];

export default function Workspace() {
  const input = useRef<HTMLInputElement>(null);
  const [tool, setTool] = useState<WorkspaceTool | null>(null);
  const [viewing, setViewing] = useState<File | null>(null);
  const [recent, setRecent] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState(false);
  const [category, setCategory] = useState<Category | "All">("All");
  const [query, setQuery] = useState("");
  const visibleTools = tools.filter(t => (category === "All" || categoryFor(t.id) === category) && `${t.title} ${t.description}`.toLowerCase().includes(query.trim().toLowerCase()));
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

  function selectTool(id: WorkspaceTool) { setTool(id); setMenu(false); }

  return <div className="app-shell">
    <aside className={menu ? "sidebar mobile-open" : "sidebar"}>
      <div className="brand"><div className="brand-mark"><BrandMark/></div><span>OpenPaper</span></div>
      <div className="side-label">WORKSPACE</div>
      <nav aria-label="Workspace navigation" className="side-nav">
        <button className="nav-item active" onClick={() => { setMenu(false); setTool(null); setViewing(null); setCategory("All"); setQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Icon name="grid"/>Overview</button>
      </nav>
      <div className="side-label tools-label">PDF TOOLS</div>
      <nav aria-label="PDF tools" className="tool-navigation">
        {categories.map(group => <div className="nav-group" key={group}>
          <div className="nav-group-label">{group}</div>
          <div className="side-nav">{tools.filter(t => categoryFor(t.id) === group).map(t => <button key={t.id} className="nav-item" onClick={() => selectTool(t.id)}><Icon name={t.id}/>{t.title}</button>)}</div>
        </div>)}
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
          <div className="section-heading"><div><div className="eyebrow subtle">TOOLBOX</div><h2>PDF tools</h2></div><span className="tool-count">{tools.length} tools</span></div>
          <div className="tool-toolbar">
            <div className="category-tabs" aria-label="Filter tools">
              {(["All", ...categories] as const).map(item => <button key={item} className={category === item ? "selected" : ""} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
            </div>
            <label className="tool-search"><Icon name="search"/><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a tool" aria-label="Find a PDF tool"/></label>
          </div>
          {visibleTools.length === 0 && <div className="empty-recent"><div><strong>No matching tools</strong><p>Try another search or category.</p></div><button className="text-button" onClick={() => { setQuery(""); setCategory("All"); }}>Reset</button></div>}
          <div className="tool-grid">{visibleTools.map(t => <button key={t.id} className="tool-card" onClick={() => selectTool(t.id)}>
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
    {tool && (isUtilityTool(tool) ? <UtilityDialog key={tool} tool={tool} onClose={() => setTool(null)}/> : isCreationTool(tool) ? <CreationDialog key={tool} tool={tool} onClose={() => setTool(null)}/> : <PageEditor key={tool} tool={tool} onClose={() => setTool(null)}/>)}
    {viewing && <PdfViewerDialog key={`${viewing.name}-${viewing.lastModified}`} file={viewing} onClose={() => setViewing(null)}/>}
  </div>;
}
