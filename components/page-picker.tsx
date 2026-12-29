"use client";

import { useState } from "react";
import { PageThumbnail } from "./page-thumbnail";

export function PagePicker({ file, count, selected, onSelect }: {
  file: File;
  count: number;
  selected: number;
  onSelect: (page: number) => void;
}) {
  const [limit, setLimit] = useState(60);
  return <section className="page-picker" aria-label="Page overview">
    <div className="page-overview-heading"><strong>Page overview</strong><span>Select a page</span></div>
    <div className="page-overview">{Array.from({ length: Math.min(count, limit) }, (_, index) => {
      const page = index + 1;
      return <button key={page} className={`page-tile ${selected === page ? "page-selected" : ""}`} aria-pressed={selected === page}
        aria-label={`Select page ${page}`} onClick={() => onSelect(page)}>
        <PageThumbnail file={file} page={index}/>
        <span className="tile-label">Page {page}</span>
      </button>;
    })}</div>
    {count > limit && <button className="text-button" onClick={() => setLimit(old => old + 60)}>Show more pages</button>}
  </section>;
}
