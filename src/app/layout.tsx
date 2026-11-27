import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qimatu Cafe — Dine-In & Take-Away QR Ordering",
  description: "QR-code-based cafe ordering for dine-in tables and take-away.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
