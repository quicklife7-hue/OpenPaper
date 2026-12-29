import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { createTextPdf, imagesToPdf, numberPdf } from "../lib/create-pdf";

describe("PDF creation", () => {
  it("creates blank and paginated documents", async () => {
    const blank = await PDFDocument.load(await createTextPdf("", "", "A4"));
    expect(blank.getPageCount()).toBe(1);
    const long = await PDFDocument.load(await createTextPdf("Report", "A paragraph.\n".repeat(150), "Letter"));
    expect(long.getPageCount()).toBeGreaterThan(1);
    expect(long.getPage(0).getWidth()).toBe(612);
  });

  it("creates one page per image and rejects unsupported images", async () => {
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=", "base64"));
    const doc = await PDFDocument.load(await imagesToPdf([png, png], "A4"));
    expect(doc.getPageCount()).toBe(2);
    await expect(imagesToPdf([new Uint8Array([1, 2, 3])], "A4")).rejects.toThrow();
  });

  it("numbers existing pages and validates the starting number", async () => {
    const source = await createTextPdf("Report", "", "Letter");
    const result = await PDFDocument.load(await numberPdf(source, 5));
    expect(result.getPageCount()).toBe(1);
    await expect(numberPdf(source, 0)).rejects.toThrow();
  });
});
