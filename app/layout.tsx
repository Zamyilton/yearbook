import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yearbook — Every year leaves a story",
  description: "Your memories, milestones and moments, turned into a story worth sharing.",
  applicationName: "Yearbook",
  icons: { icon: "/favicon.svg" },
  appleWebApp: { capable: true, title: "Yearbook", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff9f0",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
