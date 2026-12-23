import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Billion Universe · Reach",
  description:
    "Billion Universe is a universal gateway between human intention and the capabilities of the world. Reach returns a verified outcome.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
