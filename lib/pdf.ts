import { PDFDocument, degrees } from "pdf-lib";

export type Tool = "merge" | "split" | "rotate" | "organize";

export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  const output = await PDFDocument.create();
  for (const bytes of files) {
    const source = await PDFDocument.load(bytes);
    const pages = await output.copyPages(source, source.getPageIndices());
    pages.forEach(page => output.addPage(page));
  }
  return output.save();
}

export async function arrangePdf(bytes: Uint8Array, order: number[], rotated: number[] = []): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes);
  if (!order.length || order.some(i => !Number.isInteger(i) || i < 0 || i >= source.getPageCount())) {
    throw new Error("Choose at least one valid page.");
  }
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, order);
  pages.forEach((page, index) => {
    if (rotated.includes(order[index])) page.setRotation(degrees((page.getRotation().angle + 90) % 360));
    output.addPage(page);
  });
  return output.save();
}

export function downloadPdf(bytes: Uint8Array, name: string) {
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
