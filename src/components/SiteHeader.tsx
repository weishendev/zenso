"use client";

import { useEffect, useSyncExternalStore } from "react";
import { THEME_KEY, resolveTheme, sunState, type Theme } from "@/lib/sun";

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

const themeSnapshot = (): Theme =>
  document.documentElement.dataset.theme === "night" ? "night" : "day";
const themeServerSnapshot = (): Theme => "day";

function syncFavicon(theme: Theme) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) return;
  const day = link.dataset.day ?? (link.dataset.day = link.getAttribute("href") ?? "");
  if (!day) return;
  const night = day.split("?")[0].replace(/icon\.svg$/, "icon-night.svg");
  link.setAttribute("href", theme === "night" ? night : day);
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "night" ? "#0f1117" : "#ffffff");
  syncFavicon(theme);
}

const clockFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Singapore",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

const LABELS: Theme[] = ["day", "night"];

function subscribeClock(onTick: () => void) {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}
const clockSnapshot = () => Math.floor(Date.now() / 1000);
const clockServerSnapshot = () => 0;

export default function SiteHeader() {
  const theme = useSyncExternalStore(subscribeTheme, themeSnapshot, themeServerSnapshot);
  const seconds = useSyncExternalStore(subscribeClock, clockSnapshot, clockServerSnapshot);

  // Follow the sun: re-check every 30s, so the site changes at dawn/dusk on its own.
  useEffect(() => {
    syncFavicon(themeSnapshot());
    const check = () => {
      const next = resolveTheme(Date.now());
      if (document.documentElement.dataset.theme !== next) applyTheme(next);
    };
    const id = window.setInterval(check, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const other: Theme = theme === "night" ? "day" : "night";

  return (
    <header className="hero-enter pointer-events-none relative z-10 flex items-start justify-between gap-4 px-gutter text-micro">
      <div className="flex min-h-[calc(2lh+0.125rem)] flex-col justify-center text-muted">
        <span className="w-[11ch] tabular-nums">{seconds ? clockFormat.format(new Date(seconds * 1000)) : "\u00a0"}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={theme === "night"}
        aria-label="Night mode"
        onClick={() => {
          applyTheme(other);
          try {
            localStorage.setItem(THEME_KEY, `${other}:${sunState(Date.now())}`);
          } catch {
            /* private mode */
          }
        }}
        className="pointer-events-auto -my-2 -mr-2 flex min-h-11 min-w-11 cursor-pointer flex-col items-end justify-start gap-0.5 p-2 text-right transition-transform duration-100 ease-out active:scale-95 motion-reduce:transition-none"
      >
        <span className="relative inline-flex flex-col items-end gap-0.5 pl-3.5">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-[calc(0.5lh-0.1875rem)] left-0 size-1.5 rounded-full bg-ink transition-transform duration-200 ease-in-out motion-reduce:transition-none ${
              theme === "night" ? "translate-y-[calc(1lh+0.125rem)]" : "translate-y-0"
            }`}
          />
          {LABELS.map((label) => (
            <span
              key={label}
              className={`transition-colors duration-150 ease-out motion-reduce:transition-none ${
                label === theme ? "" : "text-muted"
              }`}
            >
              {label === "day" ? "Day" : "Night"}
            </span>
          ))}
        </span>
      </button>
    </header>
  );
}
