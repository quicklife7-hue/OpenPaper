import { expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { insertBlankPage } from "../lib/insert-page";

it("inserts a matching blank page at the selected position", async () => {
  const source = await PDFDocument.create();
  source.addPage([200, 300]);
  source.addPage([400, 500]);
  const bytes = await source.save();
  const result = await PDFDocument.load(await insertBlankPage(bytes, 2, "Match"));
  expect(result.getPageCount()).toBe(3);
  expect(result.getPage(2).getSize()).toEqual({ width: 400, height: 500 });
  await expect(insertBlankPage(bytes, 3, "A4")).rejects.toThrow();
});
