import type { Metadata, Viewport } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";

const appDir = path.join(process.cwd(), "src/app");
const themeScript = readFileSync(path.join(appDir, "site-theme.js"), "utf8").trim();
const faviconHref = readFileSync(path.join(appDir, "favicon-href.txt"), "utf8").trim();

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://weishendev.github.io/zenso";
const description =
  "Bridging real world intelligence — Zenso turns the world’s unrecorded work into data that AI can learn from.";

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
  themeColor: "#0b0716",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="u8MhCG_variable _2oylma_variable Tx0qMG_variable"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="icon" type="image/svg+xml" href={faviconHref} />
      </head>
      <body className="bg-paper font-sans text-ink antialiased tabular-nums">{children}</body>
    </html>
  );
}
