export type Theme = "day" | "night";

export const THEME_KEY = "zenso-theme";

/** Zenso runs on Singapore time. */
export const SITE = {
  lat: 1.3521,
  lon: 103.8198,
  tz: "Asia/Singapore",
  coords: "1.3521° N, 103.8198° E",
} as const;

/**
 * Solar elevation at Singapore, in degrees, for a given timestamp.
 * NOAA low-precision approximation — good to a fraction of a degree, which is all
 * a day/night default needs.
 */
export function solarElevation(ms: number): number {
  const rad = Math.PI / 180;
  const r = ms / 864e5 - 10957.5;
  const M = (357.529 + 0.98560028 * r) * rad;
  const L = (280.459 + 0.98564736 * r + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * rad;
  const e = (23.439 - 36e-8 * r) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const gmst = (18.697374558 + 24.06570982441908 * r) * 15 * rad;
  const H = gmst + SITE.lon * rad - ra;
  const lat = SITE.lat * rad;
  return (
    Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)) / rad
  );
}

export function sunState(ms: number): Theme {
  return solarElevation(ms) < -2.6 ? "night" : "day";
}

/**
 * A manual choice is stored as "theme:sunState" so it lapses as soon as the
 * computed sun state changes (e.g. you picked "day" at noon, night returns at sunset).
 */
export function resolveTheme(ms: number): Theme {
  const sun = sunState(ms);
  try {
    const [forced, at] = (localStorage.getItem(THEME_KEY) ?? "").split(":");
    if (at === sun && (forced === "day" || forced === "night")) return forced;
  } catch {
    /* private mode */
  }
  return sun;
}
