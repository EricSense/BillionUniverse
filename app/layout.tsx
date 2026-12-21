import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TouchAI · TAP Gateway",
  description:
    "A demonstration of TouchAI: neutral infrastructure that lets models propose actions and lets TAP authorize, execute, and verify them on different machines.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
