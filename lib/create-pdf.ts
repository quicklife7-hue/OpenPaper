import { PDFDocument, PageSizes, StandardFonts, rgb, degrees, type PDFFont } from "pdf-lib";

export type PaperSize = "A4" | "Letter";
export type CreationTool = "create" | "word" | "images" | "number";

function wrapLine(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= width) { line = candidate; continue; }
    if (line) { lines.push(line); line = ""; }
    for (const char of word) {
      if (line && font.widthOfTextAtSize(line + char, size) > width) { lines.push(line); line = ""; }
      line += char;
    }
  }
  lines.push(line);
  return lines;
}

export async function createTextPdf(title: string, text: string, size: PaperSize): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const dimensions = size === "A4" ? PageSizes.A4 : PageSizes.Letter;
  const [width, height] = dimensions;
  const margin = 48;
  let page = doc.addPage(dimensions);
  let y = height - margin;
  function drawLines(content: string, font: PDFFont, fontSize: number) {
    for (const paragraph of content.replace(/\r\n?/g, "\n").split("\n")) {
      for (const line of wrapLine(paragraph, font, fontSize, width - margin * 2)) {
        if (y - fontSize < margin) { page = doc.addPage(dimensions); y = height - margin; }
        if (line) page.drawText(line, { x: margin, y: y - fontSize, size: fontSize, font, color: rgb(.13, .15, .22) });
        y -= fontSize * 1.4;
      }
    }
  }
  if (title.trim()) { drawLines(title.trim(), bold, 22); y -= 14; }
  if (text) drawLines(text, regular, 12);
  return doc.save();
}

export async function imagesToPdf(images: Uint8Array[], size: PaperSize): Promise<Uint8Array> {
  if (!images.length) throw new Error("Choose at least one image.");
  const doc = await PDFDocument.create();
  const [width, height] = size === "A4" ? PageSizes.A4 : PageSizes.Letter;
  for (const bytes of images) {
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!isPng && !isJpeg) throw new Error("Choose PNG or JPEG images.");
    const image = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const scale = Math.min(width / image.width, height / image.height);
    const w = image.width * scale, h = image.height * scale;
    const page = doc.addPage([width, height]);
    page.drawImage(image, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h });
  }
  return doc.save();
}

export async function numberPdf(bytes: Uint8Array, start: number): Promise<Uint8Array> {
  if (!Number.isSafeInteger(start) || start < 1) throw new Error("Enter a positive whole number.");
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.getPages().forEach((page, index) => {
    const label = String(start + index);
    const size = 10;
    const { width, height } = page.getSize();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    const textWidth = font.widthOfTextAtSize(label, size);
    // Keep the footer at the visible bottom edge for rotated pages.
    const positions = {
      0: { x: (width - textWidth) / 2, y: 18, angle: 0 },
      90: { x: width - 18, y: (height - textWidth) / 2, angle: 90 },
      180: { x: (width + textWidth) / 2, y: height - 18, angle: 180 },
      270: { x: 18, y: (height + textWidth) / 2, angle: 270 },
    };
    const position = positions[rotation as keyof typeof positions] ?? positions[0];
    page.drawText(label, { x: position.x, y: position.y, size, font, rotate: degrees(position.angle), color: rgb(.15, .15, .15) });
  });
  return doc.save();
}
