import { PDFDocument, degrees, type PDFPage } from "pdf-lib";

export type Tool = "merge" | "split" | "rotate" | "organize";

export type PdfPageReference = { file: number; page: number };

export async function composePdf(files: Uint8Array[], order: PdfPageReference[]): Promise<Uint8Array> {
  if (!order.length || order.some(item => !Number.isInteger(item.file) || item.file < 0 || item.file >= files.length || !Number.isInteger(item.page) || item.page < 0)) {
    throw new Error("Choose valid pages.");
  }
  const output = await PDFDocument.create();
  const copied: PDFPage[] = new Array(order.length);
  const positionsByFile = new Map<number, number[]>();
  order.forEach((item, index) => {
    const positions = positionsByFile.get(item.file) ?? [];
    positions.push(index);
    positionsByFile.set(item.file, positions);
  });
  for (const [fileIndex, positions] of positionsByFile) {
    const source = await PDFDocument.load(files[fileIndex]);
    const indices = positions.map(index => order[index].page);
    if (indices.some(index => index >= source.getPageCount())) throw new Error("Choose valid pages.");
    const pages = await output.copyPages(source, indices);
    positions.forEach((position, index) => { copied[position] = pages[index]; });
  }
  copied.forEach(page => output.addPage(page));
  return output.save();
}

export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  const output = await PDFDocument.create();
  for (const bytes of files) {
    const source = await PDFDocument.load(bytes);
    const pages = await output.copyPages(source, source.getPageIndices());
    pages.forEach(page => output.addPage(page));
  }
  return output.save();
}

export async function arrangePdf(bytes: Uint8Array, order: number[], rotated: number[] = [], rotation = 90): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes);
  if (!order.length || order.some(i => !Number.isInteger(i) || i < 0 || i >= source.getPageCount())) {
    throw new Error("Choose at least one valid page.");
  }
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, order);
  const rotatedPages = new Set(rotated);
  pages.forEach((page, index) => {
    if (rotatedPages.has(order[index])) page.setRotation(degrees(((page.getRotation().angle + rotation) % 360 + 360) % 360));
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
