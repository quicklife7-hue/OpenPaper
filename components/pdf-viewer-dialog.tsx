"use client";

import { useCallback, useState } from "react";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { PdfCanvas } from "./pdf-canvas";

export function PdfViewerDialog({ file, initialPage = 1, onClose }: {
  file: File;
  initialPage?: number;
  onClose: () => void;
}) {
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(0);
  const [error, setError] = useState("");
  const handleError = useCallback((message: string) => setError(message), []);
  return <Dialog title={file.name} onClose={onClose} wide>
    <div className="viewer-controls">
      <button className="icon-button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} aria-label="Previous page"><Icon name="left"/></button>
      <span>Page {page} of {pages || "…"}</span>
      <button className="icon-button" disabled={!pages || page >= pages} onClick={() => setPage(p => p + 1)} aria-label="Next page"><Icon name="right"/></button>
    </div>
    <div className="viewer-body">{error ? <p role="alert">{error}</p> : <PdfCanvas file={file} page={page} onPages={setPages} onError={handleError}/>}</div>
    <button className="secondary-button close-preview" onClick={onClose}>Close preview</button>
  </Dialog>;
}
