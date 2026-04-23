import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GPTDJ",
  description: "AI music radio and conversational playback planner",
  manifest: "/manifest.webmanifest"
};

export const viewport: Viewport = {
  themeColor: "#07070b"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

