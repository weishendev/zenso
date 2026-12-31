"use client";

import { useEffect, useRef } from "react";

/**
 * An ASCII knot: a trefoil rope built from 7 twisted strands, drawn into a
 * character grid (direction-aware glyphs + a z-buffer), with sparse dust and
 * three faint orbit rings, after the reference drawing.
 *
 * - slow auto-rotation, drag to turn (yaw + pitch, with inertia)
 * - colour comes from CSS variables, so day/night needs no JS palette
 * - pauses offscreen / on hidden tabs; a single still frame when reduced-motion
 */

const GLYPHS = ["-", "|", "/", "\\", ".", ":", "+", "x"];
const G_DOT = 4;
const G_PLUS = 6;
const G_X = 7;
const TIER_ALPHA = [0.34, 0.6, 0.95];
const FOCAL = 4.2;
const DIST = 6.2;

type Geo = {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  tx: Float32Array;
  ty: Float32Array;
  tz: Float32Array;
  kind: Uint8Array;
  n: number;
};

function buildGeometry(): Geo {
  const TA = Math.PI * 2;
  const strands = 13;
  const samples = 460;
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const txs: number[] = [];
  const tys: number[] = [];
  const tzs: number[] = [];
  const kinds: number[] = [];

  const push = (
    p: [number, number, number],
    t: [number, number, number],
    kind: number,
  ) => {
    xs.push(p[0]);
    ys.push(p[1]);
    zs.push(p[2]);
    txs.push(t[0]);
    tys.push(t[1]);
    tzs.push(t[2]);
    kinds.push(kind);
  };

  // The edge of a Möbius band: a loop that goes round twice with a half twist,
  // so the scribble reads as one big loop with a flip — as in the reference.
  const knot = (t: number): [number, number, number] => {
    const half = t / 2;
    const w = 0.34;
    const r = 1.0 + w * Math.cos(half);
    return [r * Math.cos(t), r * Math.sin(t), w * Math.sin(half) * 2.2];
  };

  const tube = (t: number, phase: number, seed: number): [number, number, number] => {
    const [cx, cy, cz] = knot(t);
    const rl = Math.hypot(cx, cy) || 1;
    const rx = cx / rl;
    const ry = cy / rl;
    const twist = phase + t * 9;
    const wob =
      0.036 + 0.016 * Math.sin(2 * t + seed) + 0.007 * Math.sin(5 * t + seed * 0.6);
    const lu = Math.cos(twist) * wob;
    const lv = Math.sin(twist) * wob;
    return [cx + rx * lu, cy + ry * lu, cz + lv];
  };

  const SPAN = TA * 2; // the Möbius edge is traversed twice
  for (let s = 0; s < strands; s += 1) {
    const phase = (s / strands) * TA;
    const seq: [number, number, number][] = [];
    for (let i = 0; i <= samples; i += 1) {
      seq.push(tube((i / samples) * SPAN, phase, s * 2.1));
    }
    for (let i = 0; i < samples; i += 1) {
      const p = seq[i];
      const q = seq[i + 1];
      push(p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]], 0);
    }
  }

  // Dust: sparse grains floating around the rope.
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;
  for (let i = 0; i < 760; i += 1) {
    const t = Math.random() * SPAN;
    const s = Math.floor(Math.random() * strands);
    const phase = (s / strands) * TA;
    const p = tube(t, phase, s * 2.1);
    const q = tube(t + 0.02, phase, s * 2.1);
    const spread = 0.085;
    push(
      [p[0] + gauss() * spread, p[1] + gauss() * spread, p[2] + gauss() * spread * 0.8],
      [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
      1,
    );
  }

  // Three faint orbit rings, as in the reference drawing.
  for (let k = 0; k < 3; k += 1) {
    const a = 1.62 + k * 0.12;
    const b = 1.0 + k * 0.09;
    const ax = 0.5 + k * 0.26;
    const az = -0.28 + k * 0.3;
    const n = 200;
    const seq: [number, number, number][] = [];
    for (let i = 0; i <= n; i += 1) {
      const u = (i / n) * TA;
      const x0 = a * Math.cos(u);
      const z0 = b * Math.sin(u);
      const y1 = -z0 * Math.sin(ax);
      const z1 = z0 * Math.cos(ax);
      const x2 = x0 * Math.cos(az) - y1 * Math.sin(az);
      const y2 = x0 * Math.sin(az) + y1 * Math.cos(az);
      seq.push([x2 + 0.04, y2, z1]);
    }
    for (let i = 0; i < n; i += 1) {
      const p = seq[i];
      const q = seq[i + 1];
      push(p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]], 2);
    }
  }

  const n = xs.length;
  return {
    x: Float32Array.from(xs),
    y: Float32Array.from(ys),
    z: Float32Array.from(zs),
    tx: Float32Array.from(txs),
    ty: Float32Array.from(tys),
    tz: Float32Array.from(tzs),
    kind: Uint8Array.from(kinds),
    n,
  };
}

export default function RopeCanvas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const geo = buildGeometry();

    let w = 1;
    let h = 1;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let cellW = 4;
    let cellH = 4;
    let unit = 100;
    let cx = 0;
    let cy = 0;

    let atlas: HTMLCanvasElement | null = null;
    let aw = 1;
    let ah = 1;
    let ropeRgb = "42, 87, 140";
    let glowRgb = "156, 196, 242";
    let isNight = false;

    let zbuf = new Float32Array(0);
    let hits = new Uint16Array(0);
    let gidx = new Uint8Array(0);
    let tier = new Uint8Array(0);

    let yaw = 0.72;
    let pitch = 0.42;
    let vYaw = 0;
    let vPitch = 0;
    let clock = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastMove = 0;

    let raf = 0;
    let last = 0;
    let running = false;
    let inView = true;

    const asRgb = (value: string, fallback: string) => {
      const v = value.trim() || fallback;
      const hex = /^#?([0-9a-f]{6})$/i.exec(v);
      if (hex) {
        const n = parseInt(hex[1], 16);
        return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
      }
      const fn = /rgba?\(([^)]+)\)/.exec(v);
      if (fn) {
        const parts = fn[1].split(",").map((s) => parseFloat(s));
        return `${parts[0]}, ${parts[1]}, ${parts[2]}`;
      }
      return fallback;
    };

    const readPalette = () => {
      const cs = getComputedStyle(canvas);
      isNight = document.documentElement.dataset.theme === "night";
      ropeRgb = asRgb(cs.getPropertyValue("--color-rope"), "42, 87, 140");
      glowRgb = asRgb(cs.getPropertyValue("--color-rope-glow"), "156, 196, 242");
    };

    const buildAtlas = () => {
      aw = Math.max(1, Math.round(cellW * dpr));
      ah = Math.max(1, Math.round(cellH * dpr));
      const sheet = document.createElement("canvas");
      sheet.width = aw * GLYPHS.length;
      sheet.height = ah * TIER_ALPHA.length;
      const a = sheet.getContext("2d");
      if (!a) return;
      a.fillStyle = `rgb(${ropeRgb})`;
      a.textAlign = "center";
      a.textBaseline = "middle";
      a.font = `${Math.round(ah * 1.02)}px ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace`;
      for (let ti = 0; ti < TIER_ALPHA.length; ti += 1) {
        a.globalAlpha = TIER_ALPHA[ti];
        for (let gi = 0; gi < GLYPHS.length; gi += 1) {
          a.fillText(GLYPHS[gi], gi * aw + aw / 2, ti * ah + ah / 2 + ah * 0.04);
        }
      }
      atlas = sheet;
    };

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      cols = Math.min(168, Math.max(72, Math.round(w / 4.9)));
      rows = Math.max(18, Math.round((cols * h * 0.6) / w));
      cellW = w / cols;
      cellH = h / rows;

      unit = Math.min(w * 0.34, h * 0.41);
      cx = w * 0.5;
      cy = h * 0.5;

      zbuf = new Float32Array(cols * rows);
      hits = new Uint16Array(cols * rows);
      gidx = new Uint8Array(cols * rows);
      tier = new Uint8Array(cols * rows);

      buildAtlas();
    };

    const renderFrame = (dt: number) => {
      clock += dt;
      if (!dragging) {
        yaw += (0.22 + vYaw) * dt;
        pitch += vPitch * dt;
        const damp = Math.exp(-dt / 1.0);
        vYaw *= damp;
        vPitch *= damp;
        pitch += (0.42 - pitch) * (1 - Math.exp(-dt / 0.9));
      }
      const p = pitch + 0.045 * Math.sin(clock * 0.19);

      zbuf.fill(0);
      hits.fill(0);

      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const cp = Math.cos(p);
      const sp = Math.sin(p);

      const { x: gx, y: gy, z: gz, tx, ty, tz, kind, n } = geo;

      for (let i = 0; i < n; i += 1) {
        const xr = gx[i] * cyaw + gz[i] * syaw;
        let zr = -gx[i] * syaw + gz[i] * cyaw;
        const yr = gy[i] * cp - zr * sp;
        zr = gy[i] * sp + zr * cp;

        const inv = FOCAL / (DIST + zr);
        const sx = cx + xr * inv * unit;
        const sy = cy - yr * inv * unit;
        const col = (sx / cellW) | 0;
        const row = (sy / cellH) | 0;
        if (col < 0 || row < 0 || col >= cols || row >= rows) continue;

        const idx = row * cols + col;
        hits[idx] += 1;
        if (inv <= zbuf[idx]) continue;
        zbuf[idx] = inv;

        const k = kind[i];
        let gi: number;
        if (k === 1) {
          gi = G_DOT;
        } else {
          const txr = tx[i] * cyaw + tz[i] * syaw;
          const tzr = -tx[i] * syaw + tz[i] * cyaw;
          const tyr = ty[i] * cp - tzr * sp;
          const ddx = (txr * inv * unit) / cellW;
          const ddy = -(tyr * inv * unit) / cellH;
          const ax = Math.abs(ddx);
          const ay = Math.abs(ddy);
          if (ax > ay * 2.2) gi = 0;
          else if (ay > ax * 2.2) gi = 1;
          else gi = ddx * ddy > 0 ? 3 : 2;
        }

        let ti: number;
        if (k === 2) ti = 0;
        else if (k === 1) ti = 1;
        else ti = inv < 0.58 ? 0 : inv < 0.7 ? 1 : 2;

        if (k === 0) {
          if (hits[idx] > 3) ti = Math.min(2, ti + 1);
          if (hits[idx] > 7) gi = G_PLUS;
          if (hits[idx] > 12) gi = G_X;
        }

        gidx[idx] = gi;
        tier[idx] = ti;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isNight) {
        const mid = cx * dpr;
        const midY = cy * dpr;
        const halo = ctx.createRadialGradient(mid, midY, 0, mid, midY, Math.max(w, h) * dpr * 0.56);
        halo.addColorStop(0, `rgba(${glowRgb}, 0.16)`);
        halo.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
      }

      if (!atlas) return;
      for (let row = 0; row < rows; row += 1) {
        const base = row * cols;
        const dy = Math.round(row * cellH * dpr);
        for (let col = 0; col < cols; col += 1) {
          const idx = base + col;
          if (zbuf[idx] === 0) continue;
          ctx.drawImage(
            atlas,
            gidx[idx] * aw,
            tier[idx] * ah,
            aw,
            ah,
            Math.round(col * cellW * dpr),
            dy,
            aw,
            ah,
          );
        }
      }
    };

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      renderFrame(dt);
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const shouldRun = inView && !document.hidden && !reduce.matches;
      if (shouldRun && !running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        cancelAnimationFrame(raf);
        raf = 0;
        running = false;
      }
      if (!running) renderFrame(0);
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMove = performance.now();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMove) / 1000);
      lastMove = now;
      yaw += dx * 0.0075;
      pitch = Math.max(-0.75, Math.min(1.2, pitch + dy * 0.006));
      vYaw = 0.75 * vYaw + 0.25 * ((dx * 0.0075) / dt);
      vPitch = 0.75 * vPitch + 0.25 * ((dy * 0.006) / dt);
      if (!running) renderFrame(0);
    };

    const onUp = (e: PointerEvent) => {
      dragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const themeObserver = new MutationObserver(() => {
      readPalette();
      buildAtlas();
      if (!running) renderFrame(0);
    });

    const resizeObserver = new ResizeObserver(() => {
      layout();
      if (!running) renderFrame(0);
    });

    const intersection = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        sync();
      },
      { rootMargin: "120px" },
    );

    const onVisibility = () => sync();
    const onReduce = () => sync();

    readPalette();
    layout();
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    resizeObserver.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    reduce.addEventListener("change", onReduce);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      running = false;
      themeObserver.disconnect();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduce.removeEventListener("change", onReduce);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="A blue knot drawn in ASCII characters, slowly turning. Drag to rotate it."
      className={`block ${className}`}
    />
  );
}
