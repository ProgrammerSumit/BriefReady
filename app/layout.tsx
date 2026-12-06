import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const displaySerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "BriefReady — Turn Messy Requests into Grounded Project Briefs",
  description:
    "Paste any project request and get a structured draft brief powered by Gemini's Goldfish & Elephant specialist prompts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displaySerif.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="min-h-screen bg-[#F6F4EF] font-sans text-[#171614] antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
