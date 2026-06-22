import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Veilbox — encrypted messaging on Ritual", description: "Encrypted messaging on Ritual" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="grain">{children}</body>
    </html>
  );
}
