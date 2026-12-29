export async function printWordPreview(preview: HTMLElement): Promise<void> {
  const frame = document.createElement("iframe");
  frame.title = "Word document print preview";
  frame.className = "word-print-frame";
  const parent = preview.closest("dialog") ?? document.body;
  parent.querySelectorAll("iframe.word-print-frame").forEach(previous => previous.remove());
  parent.appendChild(frame);
  const target = frame.contentDocument;
  const view = frame.contentWindow;
  if (!target || !view) { frame.remove(); throw new Error("Print preview is unavailable."); }

  try {
    target.title = "OpenPaper document";
    const style = target.createElement("style");
    style.textContent = `
      @page { margin: 0; }
      html, body { margin: 0; padding: 0; }
      .docx-wrapper { padding: 0 !important; background: white !important; }
      .docx-wrapper > section.docx { margin: 0 !important; box-shadow: none !important; break-after: page; }
      .docx-wrapper > section.docx:last-child { break-after: auto; }
    `;
    target.head.appendChild(style);
    for (const node of Array.from(preview.childNodes)) target.body.appendChild(target.importNode(node, true));
    await Promise.all(Array.from(target.images, image => image.decode().catch(() => undefined)));
    await target.fonts.ready;
    if (!frame.isConnected) throw new Error("Print preview was closed.");

    const cleanup = () => frame.remove();
    view.addEventListener("afterprint", cleanup, { once: true });
    view.focus();
    view.print();
  } catch (error) {
    frame.remove();
    throw error;
  }
}
