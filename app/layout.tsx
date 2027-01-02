import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.billionuniverse.com"),
  title: "Billion Universe · The layer",
  description:
    "Billion Universe is the access layer between a person and the capabilities of the world. A person asks, and Reach returns what actually happened.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
