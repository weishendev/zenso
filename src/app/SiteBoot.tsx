"use client";
import { useEffect } from "react";

// Runs the page's inline scene script after hydration, so the server HTML is
// hydrated untouched (the script resizes canvases and binds controls).
export default function SiteBoot({ code }: { code: string }) {
  useEffect(() => {
    const el = document.createElement("script");
    el.textContent = code;
    document.body.appendChild(el);
    return () => el.remove();
  }, [code]);
  return null;
}
