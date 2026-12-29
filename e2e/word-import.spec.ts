import { expect, test } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

function wordDocument() {
  const files = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?>
      <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Default Extension="xml" ContentType="application/xml"/>
        <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
      </Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
      </Relationships>`),
    "word/document.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body><w:p><w:r><w:t>My normal Word document</w:t></w:r></w:p>
        <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body>
      </w:document>`),
  };
  return Buffer.from(zipSync(files));
}

test("imports a Word document from Word to PDF", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      if (window.frameElement?.closest("dialog")) window.parent.document.documentElement.dataset.printInDialog = "yes";
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await page.goto("/");
  await page.locator(".tool-card").filter({ hasText: "Word to PDF" }).click();
  const dialog = page.getByRole("dialog");

  await dialog.locator('input[type="file"]').setInputFiles({
    name: "document.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: wordDocument(),
  });
  await expect(dialog.getByText("My normal Word document")).toBeVisible();
  await dialog.getByRole("button", { name: "Print / Save as PDF" }).click();
  await expect(dialog.getByRole("status")).toContainText("Save as PDF");
  await expect(page.locator("html")).toHaveAttribute("data-print-in-dialog", "yes");
  await expect(page.locator("iframe.word-print-frame")).toHaveCount(0);
});

test("opens Word to PDF directly and explains legacy files", async ({ page }) => {
  await page.goto("/");
  await page.locator(".tool-card").filter({ hasText: "Word to PDF" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "old.doc", mimeType: "application/msword", buffer: Buffer.from("legacy"),
  });
  await expect(dialog.getByRole("alert")).toContainText("saved as .docx");
  await expect(dialog.getByRole("button", { name: "Print / Save as PDF" })).toBeDisabled();
});


test("Create PDF has a single writing flow", async ({ page }) => {
  await page.goto("/");
  await page.locator(".tool-card").filter({ hasText: "Create PDF" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Document text")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Import Word" })).toHaveCount(0);
});
