import type { Metadata, Viewport } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";

const themeScript = readFileSync(path.join(process.cwd(), "src/app/site-theme.js"), "utf8");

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
  themeColor: "#0d0a1c",
};

// Swap the tab icon with the sun-driven theme (same mark, day ink / night ink).
const FAVICON_SYNC = `(function(){function s(){var l=document.querySelector('link[rel="icon"]');if(!l)return;if(!l.dataset.day)l.dataset.day=l.getAttribute('href')||'';var d=l.dataset.day;if(!d)return;var n=d.split('?')[0].replace(/icon\\.svg$/,'icon-night.svg');l.setAttribute('href',document.documentElement.dataset.theme==='night'?n:d)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',s);else s();new MutationObserver(s).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: FAVICON_SYNC }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
