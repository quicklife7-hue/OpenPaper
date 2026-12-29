"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist";

type Entry = { refs: number; promise: Promise<PDFDocumentProxy>; task?: PDFDocumentLoadingTask };
const documents = new Map<File, Entry>();

function acquire(file: File) {
  let entry = documents.get(file);
  if (!entry) {
    const created: Entry = { refs: 0, promise: Promise.resolve(null as unknown as PDFDocumentProxy) };
    created.promise = (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const data = await file.arrayBuffer();
      created.task = pdfjs.getDocument({ data });
      return created.task.promise;
    })();
    entry = created;
    documents.set(file, entry);
  }
  entry.refs++;
  const current = entry;
  return {
    promise: current.promise,
    release() {
      current.refs--;
      if (current.refs === 0) {
        if (documents.get(file) === current) documents.delete(file);
        void current.promise.then(() => current.task?.destroy(), () => current.task?.destroy()).catch(() => undefined);
      }
    },
  };
}

export function PageThumbnail({ file, page, rotation = 0 }: { file: File; page: number; rotation?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(item => item.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !canvas.current) return;
    const target = canvas.current;
    const handle = acquire(file);
    let cancelled = false;
    let render: RenderTask | undefined;
    async function draw() {
      try {
        const document = await handle.promise;
        const pdfPage = await document.getPage(page + 1);
        if (cancelled) return;
        const angle = ((pdfPage.rotate + rotation) % 360 + 360) % 360;
        const base = pdfPage.getViewport({ scale: 1, rotation: angle });
        const scale = Math.min(150 / base.width, 190 / base.height);
        const viewport = pdfPage.getViewport({ scale: scale * Math.min(window.devicePixelRatio || 1, 2), rotation: angle });
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        target.style.width = `${base.width * scale}px`;
        target.style.height = `${base.height * scale}px`;
        render = pdfPage.render({ canvas: target, viewport });
        await render.promise;
        if (!cancelled) setStatus("ready");
      } catch { if (!cancelled) setStatus("error"); }
    }
    void draw();
    return () => { cancelled = true; render?.cancel(); handle.release(); };
  }, [file, page, rotation, visible]);

  return <div ref={host} className="thumbnail-preview">
    {status !== "ready" && <span className="thumbnail-placeholder">{status === "error" ? "Preview unavailable" : "Loading…"}</span>}
    <canvas ref={canvas} role="img" aria-label={`Preview of page ${page + 1}`} className={status === "ready" ? "" : "thumbnail-hidden"}/>
  </div>;
}
