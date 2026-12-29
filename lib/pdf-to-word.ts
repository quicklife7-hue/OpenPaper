import { extractPdfPages } from "./pdf-export";

export async function pdfToWord(file: File): Promise<Blob> {
  const pages = await extractPdfPages(file);
  if (!pages.some(page => page.trim())) throw new Error("No selectable text was found. Scanned PDFs require OCR.");
  const { Document, Paragraph, Packer } = await import("docx");
  const paragraphs = pages.flatMap((page, index) => {
    const lines = page.split("\n");
    return lines.map((line, lineIndex) => new Paragraph({
      text: line,
      pageBreakBefore: index > 0 && lineIndex === 0,
    }));
  });
  return Packer.toBlob(new Document({ sections: [{ children: paragraphs }] }));
}
