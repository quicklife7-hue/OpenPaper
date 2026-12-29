"use client";

import { useEffect, useRef, useState } from "react";

export function PdfCanvas({ file, page, onPages, onError }: {
  file: File;
  page: number;
  onPages: (count: number) => void;
  onError: (message: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [document, setDocument] = useState<import("pdfjs-dist").PDFDocumentProxy | null>(null);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof import("pdfjs-dist")["getDocument"]> | undefined;
    async function load() {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const data = await file.arrayBuffer();
        if (cancelled) return;
        task = pdfjs.getDocument({ data });
        const doc = await task.promise;
        if (!cancelled) {
          setDocument(doc);
          onPages(doc.numPages);
        }
      } catch {
        if (!cancelled) onError("This PDF could not be opened. It may be damaged or password-protected.");
      }
    }
    void load();
    return () => { cancelled = true; if (task) void task.destroy().catch(() => undefined); };
  }, [file, onPages, onError]);

  useEffect(() => {
    if (!document || !canvas.current) return;
    let cancelled = false;
    let render: import("pdfjs-dist").RenderTask | undefined;
    const target = canvas.current;
    async function draw() {
      try {
        const pdfPage = await document!.getPage(page);
        if (cancelled) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const scale = Math.min(1.4, 8192 / base.width, 8192 / base.height, Math.sqrt(16_000_000 / (base.width * base.height)));
        const viewport = pdfPage.getViewport({ scale });
        target.width = viewport.width;
        target.height = viewport.height;
        render = pdfPage.render({ canvas: target, viewport });
        await render.promise;
      } catch {
        if (!cancelled) onError("This page could not be rendered.");
      }
    }
    void draw();
    return () => { cancelled = true; render?.cancel(); };
  }, [document, page, onError]);

  return <canvas key={page} ref={canvas} role="img" className="pdf-canvas" aria-label={`PDF page ${page}`} />;
}
