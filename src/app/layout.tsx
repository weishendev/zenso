import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif, Newsreader } from "next/font/google";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://weishendev.github.io/zenso";
const description = "Bridging real world intelligence — Zenso sources, verifies and licenses real-world conversational data for AI.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Zenso", template: "%s · Zenso" },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Zenso",
    title: "Zenso",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Zenso",
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${instrument.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-paper font-sans text-ink antialiased tabular-nums">{children}</body>
    </html>
  );
}
