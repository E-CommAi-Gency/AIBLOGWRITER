import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "n8n Intake Tool | DutchAIGuy",
  description:
    "Intelligente intake tool voor het genereren van n8n workflow automatiseringen",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <body className="font-sans">{children}</body>
    </html>
  );
}
