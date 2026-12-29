import type { SVGProps } from "react";

export type IconName = "toWord" | "word" | "toImages" | "extract" | "insert" | "search" | "up" | "down" | "create" | "images" | "number" | "grid" | "merge" | "split" | "rotate" | "organize" | "shield" | "upload" | "file" | "chevron" | "arrow" | "folder" | "check" | "close" | "download" | "left" | "right" | "menu";

const paths: Record<IconName, React.ReactNode> = {
  toWord: <><path d="M5 3h10l4 4v14H5zM15 3v5h4"/><path d="m8 12 2 6 2-4 2 4 2-6"/></>,
  word: <><path d="M6 3h8l5 5v13H6zM14 3v6h5"/><path d="m8 12 2 6 2-4 2 4 2-6"/></>,
  toImages: <><path d="M5 3h9l5 5v4M5 3v18h5M14 3v6h5"/><rect x="11" y="13" width="10" height="8" rx="1"/><path d="m12 19 3-3 2 2 2-3 2 3"/></>,
  extract: <><path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5"/></>,
  insert: <><path d="M6 3h8l5 5v13H6zM14 3v6h5M9 15h7m-3.5-3.5v7"/></>,
  up: <path d="m6 15 6-6 6 6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  create: <><path d="M6 3h8l5 5v13H6zM14 3v6h5"/><path d="M9 15h7m-3.5-3.5v7"/></>,
  images: <><rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="8" cy="10" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/></>,
  number: <><path d="M6 3h8l5 5v13H6zM14 3v6h5M9 14h7m-7 4h7"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  merge: <><path d="M5 3h7l4 4v5M5 3v10h5M12 3v5h4M10 15h9v6h-9z"/><path d="M14 11v4m-2-2 2 2 2-2"/></>,
  split: <><path d="M7 3h8l4 4v14H5V3h2m8 0v5h4M12 10v3m0 3v4"/><path d="m8 12-2 2 2 2m8-4 2 2-2 2"/></>,
  rotate: <><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/><path d="M10 9h5v6h-5z"/></>,
  organize: <><rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="14" y="4" width="6" height="7" rx="1.2"/><rect x="4" y="14" width="7" height="6" rx="1.2"/><rect x="14" y="14" width="6" height="6" rx="1.2"/></>,
  shield: <><path d="M12 2.5 20 6v5c0 5-3.4 8.3-8 10.5C7.4 19.3 4 16 4 11V6z"/><path d="m8.5 11.5 2.5 2.5 4.7-5"/></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 15v5h16v-5"/></>,
  file: <><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 13h7m-7 4h7"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
  folder: <path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10H3z"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/></>,
  left: <path d="m15 6-6 6 6 6"/>,
  right: <path d="m9 6 6 6-6 6"/>,
  menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
};

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

export function BrandMark() {
  return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M8 11 22 5l11 6-14 7z" fill="#B7A9FF"/><path d="m8 16 11 7 14-7v6l-14 8-11-7z" fill="#8D78FF"/><path d="m8 25 11 7 14-8v5l-14 8-11-7z" fill="#6F58F5"/></svg>;
}
