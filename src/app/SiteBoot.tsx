"use client";
import { useEffect } from "react";

declare global {
  interface Window {
    __zensoSceneEl?: HTMLElement | null;
  }
}

// Runs the page's inline scene script after hydration, so the server HTML is
// hydrated untouched (the script resizes canvases and binds controls).
// The guard on the canvas node keeps React StrictMode's double effect in dev
// from booting the scene twice, while a real remount still boots it again.
export default function SiteBoot({ code }: { code: string }) {
  useEffect(() => {
    const cv = document.getElementById("scene");
    if (!cv || window.__zensoSceneEl === cv) return;
    window.__zensoSceneEl = cv;
    const el = document.createElement("script");
    el.textContent = code;
    document.body.appendChild(el);
  }, [code]);
  return null;
}
