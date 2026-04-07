import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Thoth",
  description: "Thoth ☾✧ — Intelligent Q&A System by Integration Team",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
