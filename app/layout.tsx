import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Billion Universe · Change",
  description:
    "Billion Universe is a universal gateway between human intention and the capabilities of the world. A person asks for a change, and Reach returns what actually changed.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
