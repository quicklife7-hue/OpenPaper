import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { arrangePdf, mergePdfs } from "../lib/pdf";

async function makePdf(widths: number[]) {
  const doc = await PDFDocument.create();
  widths.forEach(width => doc.addPage([width, 500]));
  return doc.save();
}

describe("PDF operations", () => {
  it("merges documents in the supplied order", async () => {
    const result = await PDFDocument.load(await mergePdfs([await makePdf([200, 300]), await makePdf([400])]));
    expect(result.getPages().map(p => p.getWidth())).toEqual([200, 300, 400]);
  });

  it("extracts and reorders pages with optional rotation", async () => {
    const result = await PDFDocument.load(await arrangePdf(await makePdf([200, 300, 400]), [2, 0], [2]));
    expect(result.getPages().map(p => p.getWidth())).toEqual([400, 200]);
    expect(result.getPage(0).getRotation().angle).toBe(90);
    expect(result.getPage(1).getRotation().angle).toBe(0);
  });

  it("rejects empty or invalid page selections", async () => {
    const bytes = await makePdf([200]);
    await expect(arrangePdf(bytes, [])).rejects.toThrow();
    await expect(arrangePdf(bytes, [1])).rejects.toThrow();
  });
});

it("composes pages in an arbitrary cross-document order", async () => {
  const { composePdf } = await import("../lib/pdf");
  const first = await makePdf([200, 300]);
  const second = await makePdf([400]);
  const result = await PDFDocument.load(await composePdf([first, second], [
    { file: 0, page: 0 }, { file: 1, page: 0 }, { file: 0, page: 1 },
  ]));
  expect(result.getPages().map(page => page.getWidth())).toEqual([200, 400, 300]);
  await expect(composePdf([first], [{ file: 0, page: 5 }])).rejects.toThrow();
});
