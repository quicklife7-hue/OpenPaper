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
