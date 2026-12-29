import { expect, test } from "@playwright/test";

test("workspace exposes the PDF tools", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your PDF workspace" })).toBeVisible();
  await page.getByRole("button", { name: /Merge PDF/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Process and download" })).toBeDisabled();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("opens and navigates a local PDF", async ({ page }) => {
  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.create();
  document.addPage([400, 500]);
  document.addPage([500, 400]);
  const buffer = Buffer.from(await document.save());
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles({
    name: "example.pdf", mimeType: "application/pdf", buffer,
  });
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await expect.poll(() => page.locator("canvas").evaluate(canvas => (canvas as HTMLCanvasElement).width)).toBeGreaterThan(300);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.getByRole("button", { name: "example.pdf" })).toBeVisible();
});

test("creates a PDF from text", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Create PDF/ }).first().click();
  await page.getByLabel("Document title (optional)").fill("Example");
  await page.getByLabel("Document text").fill("A locally created document.");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toBe("new-document.pdf");
  await expect(page.getByRole("status")).toHaveText("Your PDF download is ready.");
});


test("filters the toolbox", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Find a PDF tool" }).fill("extract text");
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Find a PDF tool" }).fill("no matching tool");
  await expect(page.getByText("No matching tools")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator(".tool-card")).toHaveCount(12);
});

test("extracts text and exports PDF pages", async ({ page }) => {
  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.create();
  document.addPage().drawText("Hello OpenPaper");
  document.addPage().drawText("Second page");
  const buffer = Buffer.from(await document.save());
  await page.goto("/");
  await page.locator(".tool-card").filter({ hasText: "Extract text" }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({ name: "sample.pdf", mimeType: "application/pdf", buffer });
  await page.getByRole("dialog").getByRole("button", { name: "Extract text", exact: true }).click();
  await expect(page.getByLabel("Extracted text")).toHaveValue(/Hello OpenPaper/);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.locator(".tool-card").filter({ hasText: "PDF to images" }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({ name: "sample.pdf", mimeType: "application/pdf", buffer });
  await expect(page.getByText("sample.pdf · 2 pages")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("pdf-pages.zip");
});
