import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenPaper — PDF workspace",
  description: "A local-first workspace for viewing and organizing PDFs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
