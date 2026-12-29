import type { PDFDocumentProxy } from "pdfjs-dist";

async function withPdf<T>(file: File, operation: (document: PDFDocumentProxy) => Promise<T>): Promise<T> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    return await operation(await task.promise);
  } finally {
    await task.destroy();
  }
}

export function getPdfPageCount(file: File): Promise<number> {
  return withPdf(file, async document => document.numPages);
}

export function extractPdfPages(file: File): Promise<string[]> {
  return withPdf(file, async document => {
    const pages: string[] = [];
    for (let index = 1; index <= document.numPages; index++) {
      const page = await document.getPage(index);
      try {
        const content = await page.getTextContent();
        pages.push(content.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim());
      } finally { page.cleanup(); }
    }
    return pages;
  });
}

export async function extractPdfText(file: File): Promise<string> {
  return (await extractPdfPages(file)).join("\n\n");
}

function canvasPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image export failed.")), "image/png"));
}

export function exportPdfImages(file: File, pages: number[], scale: number, progress: (completed: number) => void): Promise<Blob> {
  return withPdf(file, async document => {
    if (!pages.length || pages.some(n => !Number.isInteger(n) || n < 1 || n > document.numPages)) throw new Error("Choose valid pages.");
    const images: Record<string, Uint8Array> = {};
    let single: Blob | undefined;
    const canvas = window.document.createElement("canvas");
    try {
      for (const [index, number] of pages.entries()) {
        const page = await document.getPage(number);
        try {
          const viewport = page.getViewport({ scale });
          const width = Math.ceil(viewport.width);
          const height = Math.ceil(viewport.height);
          if (!width || !height || width * height > 32_000_000) throw new Error("Page is too large to export at this resolution.");
          canvas.width = width;
          canvas.height = height;
          await page.render({ canvas, viewport }).promise;
          const blob = await canvasPng(canvas);
          if (pages.length === 1) single = blob;
          else images[`page-${String(number).padStart(3, "0")}.png`] = new Uint8Array(await blob.arrayBuffer());
          progress(index + 1);
        } finally { page.cleanup(); }
      }
      if (single) return single;
      const { zipSync } = await import("fflate");
      return new Blob([new Uint8Array(zipSync(images, { level: 0 }))], { type: "application/zip" });
    } finally { canvas.width = 0; canvas.height = 0; }
  });
}
