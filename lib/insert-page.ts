import { PDFDocument, PageSizes } from "pdf-lib";
import type { PaperSize } from "./create-pdf";

export async function insertBlankPage(bytes: Uint8Array, after: number, size: PaperSize | "Match"): Promise<Uint8Array> {
  const document = await PDFDocument.load(bytes);
  const count = document.getPageCount();
  if (!Number.isInteger(after) || after < 0 || after > count) throw new Error("Choose a valid insertion position.");
  const reference = document.getPage(Math.max(0, Math.min(after - 1, count - 1)));
  const dimensions = size === "Match" ? [reference.getWidth(), reference.getHeight()] as [number, number]
    : size === "A4" ? PageSizes.A4 : PageSizes.Letter;
  const inserted = document.insertPage(after, dimensions);
  if (size === "Match") inserted.setRotation(reference.getRotation());
  return document.save();
}
