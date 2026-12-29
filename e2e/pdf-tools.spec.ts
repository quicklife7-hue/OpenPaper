import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

async function samplePdf(widths: number[]) {
  const doc = await PDFDocument.create();
  widths.forEach(width => doc.addPage([width, 500]));
  return Buffer.from(await doc.save());
}

async function openTool(page: Page, title: string) {
  await page.locator(".tool-card").filter({ hasText: title }).click();
  return page.getByRole("dialog");
}

async function selectPdf(page: Page, buffer: Buffer, name = "sample.pdf") {
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({ name, mimeType: "application/pdf", buffer });
}

async function downloadedPdf(page: Page, button: string) {
  const pending = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: button, exact: true }).click();
  const download = await pending;
  const path = await download.path();
  if (!path) throw new Error("Download unavailable");
  return PDFDocument.load(await readFile(path));
}

test("merges files in the chosen order", async ({ page }) => {
  await page.goto("/");
  const dialog = await openTool(page, "Merge PDF");
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: await samplePdf([200]) },
    { name: "second.pdf", mimeType: "application/pdf", buffer: await samplePdf([400]) },
  ]);
  await dialog.getByRole("button", { name: "Move second.pdf up" }).click();
  const result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([400, 200]);
});

test("splits, rotates and organizes pages", async ({ page }) => {
  const buffer = await samplePdf([200, 300, 400]);
  await page.goto("/");
  let dialog = await openTool(page, "Split PDF");
  await selectPdf(page, buffer);
  await dialog.getByLabel("Page 2", { exact: true }).check();
  let result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([300]);
  await dialog.getByRole("button", { name: "Close dialog" }).click();

  dialog = await openTool(page, "Rotate PDF");
  await selectPdf(page, buffer);
  await dialog.getByLabel("Page 1", { exact: true }).uncheck();
  await dialog.getByLabel("Page 3", { exact: true }).uncheck();
  result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getRotation().angle)).toEqual([0, 90, 0]);
  await dialog.getByRole("button", { name: "Close dialog" }).click();

  dialog = await openTool(page, "Organize PDF");
  await selectPdf(page, buffer);
  await dialog.getByRole("button", { name: "Move page 2 up" }).click();
  await dialog.getByRole("button", { name: "Remove page 3" }).click();
  result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([300, 200]);
});

test("inserts a blank page and numbers documents", async ({ page }) => {
  const buffer = await samplePdf([200, 300]);
  await page.goto("/");
  let dialog = await openTool(page, "Insert blank page");
  await selectPdf(page, buffer);
  await dialog.getByLabel("Insert after page (0 for beginning)").fill("1");
  let result = await downloadedPdf(page, "Download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([200, 200, 300]);
  await dialog.getByRole("button", { name: "Close dialog" }).click();

  dialog = await openTool(page, "Add page numbers");
  await selectPdf(page, buffer);
  await dialog.getByLabel("Starting number").fill("5");
  result = await downloadedPdf(page, "Download PDF");
  expect(result.getPageCount()).toBe(2);
});

test("converts images into a PDF", async ({ page }) => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=", "base64");
  await page.goto("/");
  const dialog = await openTool(page, "Images to PDF");
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: "one.png", mimeType: "image/png", buffer: png },
    { name: "two.png", mimeType: "image/png", buffer: png },
  ]);
  const result = await downloadedPdf(page, "Download PDF");
  expect(result.getPageCount()).toBe(2);
});


test("shows previews and rearranges individual pages across PDFs", async ({ page }) => {
  await page.goto("/");
  const dialog = await openTool(page, "Merge PDF");
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: await samplePdf([200, 300]) },
    { name: "second.pdf", mimeType: "application/pdf", buffer: await samplePdf([400]) },
  ]);
  await expect(dialog.locator(".page-tile")).toHaveCount(3);
  await expect(dialog.getByRole("img", { name: "Preview of page 1" }).first()).toBeVisible();
  const second = dialog.locator(".page-tile").filter({ hasText: "second.pdf" });
  await second.getByRole("button", { name: "Move page 1 up" }).click();
  const result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([200, 400, 300]);
});


test("selects an insertion point from the page overview", async ({ page }) => {
  await page.goto("/");
  const dialog = await openTool(page, "Insert blank page");
  await selectPdf(page, await samplePdf([200, 300]));
  await dialog.getByRole("button", { name: "Select page 1" }).click();
  await expect(dialog.getByLabel("Insert after page (0 for beginning)")).toHaveValue("1");
  const result = await downloadedPdf(page, "Download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([200, 200, 300]);
});


test("opens and closes a page preview without losing the merge order", async ({ page }) => {
  await page.goto("/");
  const editor = await openTool(page, "Merge PDF");
  await editor.locator('input[type="file"]').setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: await samplePdf([200, 300]) },
    { name: "second.pdf", mimeType: "application/pdf", buffer: await samplePdf([400]) },
  ]);
  const opener = editor.getByRole("button", { name: "View first.pdf page 2" });
  await opener.click();
  const preview = page.getByRole("dialog", { name: "first.pdf" });
  await expect(preview.getByText("Page 2 of 2")).toBeVisible();
  await preview.getByRole("button", { name: "Close preview" }).click();
  await expect(editor).toBeVisible();
  await expect(opener).toBeFocused();
  const result = await downloadedPdf(page, "Process and download");
  expect(result.getPages().map(p => p.getWidth())).toEqual([200, 300, 400]);
});

test("rotates counterclockwise", async ({ page }) => {
  await page.goto("/");
  const editor = await openTool(page, "Rotate PDF");
  await selectPdf(page, await samplePdf([200]));
  await editor.getByLabel("Rotation direction").selectOption("-90");
  const result = await downloadedPdf(page, "Process and download");
  expect(result.getPage(0).getRotation().angle).toBe(270);
});


test("exports selectable PDF text to an editable Word document", async ({ page }) => {
  const { unzipSync, strFromU8 } = await import("fflate");
  const source = await PDFDocument.create();
  source.addPage().drawText("Editable document text");
  await page.goto("/");
  const dialog = await openTool(page, "PDF to Word");
  await selectPdf(page, Buffer.from(await source.save()));
  const pending = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download", exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("converted-document.docx");
  const path = await download.path();
  if (!path) throw new Error("Download unavailable");
  const files = unzipSync(await readFile(path));
  expect(strFromU8(files["word/document.xml"])).toContain("Editable document text");
});


test("limits the viewer canvas for unusually large pages", async ({ page }) => {
  const source = await PDFDocument.create();
  source.addPage([20000, 1000]);
  await page.goto("/");
  await page.locator('.upload-panel input[type="file"]').setInputFiles({
    name: "large.pdf", mimeType: "application/pdf", buffer: Buffer.from(await source.save()),
  });
  const canvas = page.getByRole("img", { name: "PDF page 1" });
  await expect.poll(() => canvas.evaluate(element => (element as HTMLCanvasElement).width)).toBeGreaterThan(300);
  expect(await canvas.evaluate(element => (element as HTMLCanvasElement).width)).toBeLessThanOrEqual(8192);
});

test("does not export an empty text file from a blank PDF", async ({ page }) => {
  await page.goto("/");
  const dialog = await openTool(page, "Extract text");
  await selectPdf(page, await samplePdf([200]));
  await dialog.getByRole("button", { name: "Extract text", exact: true }).click();
  await expect(dialog.getByText("No selectable text was found.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Download", exact: true })).toBeDisabled();
});
