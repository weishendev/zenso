"use client";

import { useEffect, useRef } from "react";

/**
 * A shaded ASCII ribbon folded into a 3D infinity loop.
 *
 * - the centreline is a lemniscate; a band is swept around it with a
 *   calligraphic width (thick–thin) and a half twist, then lit from the
 *   upper left. Every sampled surface point becomes a glyph from an
 *   engraving-style ramp (`. : - = + * x # % @`) chosen by ink coverage, so
 *   highlights read as sparse dots and shadow as solid characters.
 * - per-cell z-buffer resolves the crossing; edges stipple out into dust
 * - gentle 3D sway when idle; drag to turn (yaw + roll) and it eases back
 * - colour from CSS variables; pauses offscreen; one still frame on reduce
 */

const RAMP = [".", ":", "-", "=", "+", "*", "x", "#", "%", "@"];
const TIER_ALPHA = [0.62, 0.82, 1];
const FOCAL = 7;
const DIST = 9;

const U = 420; // samples along the loop
const V = 29; // samples across the ribbon
const M = U * V;

// light, in camera space: upper-left, slightly in front
const LX = -0.45;
const LY = 0.78;
const LZ = 0.44;
const LN = Math.hypot(LX, LY, LZ);

export default function InfinityCanvas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---- geometry: ribbon around a lemniscate --------------------------------
    const PX = new Float32Array(M);
    const PY = new Float32Array(M);
    const PZ = new Float32Array(M);
    const NX = new Float32Array(M);
    const NY = new Float32Array(M);
    const NZ = new Float32Array(M);
    const AV = new Float32Array(M); // |v|: 0 centre → 1 edge

    for (let vi = 0; vi < V; vi += 1) {
      const v = -1.35 + (2.7 * vi) / (V - 1);
      for (let ui = 0; ui < U; ui += 1) {
        const i = vi * U + ui;
        const t = (ui / U) * Math.PI * 2;

        // centreline: lemniscate of Bernoulli (rounder lobes than Gerono)
        const ct = Math.cos(t);
        const st = Math.sin(t);
        const den = 1 + st * st;
        const cx = ct / den;
        const cy = (1.18 * st * ct) / den;
        const cz = 0.26 * st;

        // tangent by central difference
        const e = 0.001;
        const t1 = t - e;
        const t2 = t + e;
        const d1 = 1 + Math.sin(t1) * Math.sin(t1);
        const d2 = 1 + Math.sin(t2) * Math.sin(t2);
        let tx = Math.cos(t2) / d2 - Math.cos(t1) / d1;
        let ty = (1.18 * Math.sin(t2) * Math.cos(t2)) / d2 - (1.18 * Math.sin(t1) * Math.cos(t1)) / d1;
        let tz = 0.26 * Math.sin(t2) - 0.26 * Math.sin(t1);
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl;
        ty /= tl;
        tz /= tl;

        // frame around the tangent: n1 = in-plane normal (band lies in the picture plane)
        let n1x = ty;
        let n1y = -tx;
        const n1l = Math.hypot(n1x, n1y) || 1;
        n1x /= n1l;
        n1y /= n1l;
        const n1z = 0;
        const n2x = ty * n1z - tz * n1y;
        const n2y = tz * n1x - tx * n1z;
        const n2z = tx * n1y - ty * n1x;

        // half twist along the loop + calligraphic width
        const phi = 0.0;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);
        const bx = n1x * cp + n2x * sp;
        const by = n1y * cp + n2y * sp;
        const bz = n1z * cp + n2z * sp;

        const half = 0.17 * (0.56 + 0.44 * Math.cos(2 * t + 0.6));

        PX[i] = cx + bx * half * v;
        PY[i] = cy + by * half * v;
        PZ[i] = cz + bz * half * v;

        // surface normal = t × b (unit, since t ⟂ b)
        NX[i] = ty * bz - tz * by;
        NY[i] = tz * bx - tx * bz;
        NZ[i] = tx * by - ty * bx;

        AV[i] = Math.abs(v);
      }
    }

    const SX = new Float32Array(M);
    const SY = new Float32Array(M);
    const IV = new Float32Array(M);
    const CHAR = new Int8Array(M);
    const TIER = new Uint8Array(M);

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
    let aw = 1;
    let ah = 1;

    let atlas: HTMLCanvasElement | null = null;
    let ropeRgb = "31, 74, 134";
    let glowRgb = "156, 196, 242";
    let isNight = false;

    let zbuf = new Float32Array(0);
    let gidx = new Int8Array(0);
    let tier = new Uint8Array(0);

    let clock = 0;
    let yawU = 0;
    let rollU = 0;
    let vYaw = 0;
    let vRoll = 0;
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
      ropeRgb = asRgb(cs.getPropertyValue("--color-rope"), "31, 74, 134");
      glowRgb = asRgb(cs.getPropertyValue("--color-rope-glow"), "156, 196, 242");
    };

    const buildAtlas = () => {
      aw = Math.max(1, Math.round(cellW * dpr));
      ah = Math.max(1, Math.round(cellH * dpr));
      const sheet = document.createElement("canvas");
      sheet.width = aw * RAMP.length;
      sheet.height = ah * TIER_ALPHA.length;
      const a = sheet.getContext("2d");
      if (!a) return;
      a.fillStyle = `rgb(${ropeRgb})`;
      a.textAlign = "center";
      a.textBaseline = "middle";
      a.font = `400 ${Math.round(ah * 1.02)}px ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace`;
      for (let ti = 0; ti < TIER_ALPHA.length; ti += 1) {
        a.globalAlpha = TIER_ALPHA[ti];
        for (let gi = 0; gi < RAMP.length; gi += 1) {
          a.fillText(RAMP[gi], gi * aw + aw / 2, ti * ah + ah / 2 + ah * 0.04);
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

      cols = Math.min(150, Math.max(48, Math.round(w / 5.6)));
      rows = Math.max(14, Math.round((cols * h * 0.6) / w));
      cellW = w / cols;
      cellH = h / rows;

      unit = Math.min(w * 0.58, h * 1.0);
      cx = w * 0.5;
      cy = h * 0.5;

      zbuf = new Float32Array(cols * rows);
      gidx = new Int8Array(cols * rows);
      tier = new Uint8Array(cols * rows);

      buildAtlas();
    };

    const hash = (i: number) => {
      const x = Math.sin(i * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    };

    const renderFrame = (dt: number) => {
      clock += dt;
      if (!dragging) {
        yawU += vYaw * dt;
        rollU += vRoll * dt;
        const damp = Math.exp(-dt / 1.1);
        vYaw *= damp;
        vRoll *= damp;
        const back = 1 - Math.exp(-dt / 2.4);
        yawU -= yawU * back;
        rollU -= rollU * back;
      }
      const yaw = yawU + 0.55 * Math.sin(clock * 0.25);
      const roll = rollU + 0.14 + 0.22 * Math.sin(clock * 0.17);

      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const croll = Math.cos(roll);
      const sroll = Math.sin(roll);

      // the light drifts a little, so a sheen travels along the ribbon
      const ldx = LX + 0.22 * Math.sin(clock * 0.21);
      const ldz = LZ + 0.16 * Math.cos(clock * 0.17);
      const lln = Math.hypot(ldx, LY, ldz) || 1;
      const lx = ldx / lln;
      const ly = LY / lln;
      const lz = ldz / lln;

      for (let i = 0; i < M; i += 1) {
        // position
        const x = PX[i];
        const y = PY[i];
        const z = PZ[i];
        const y1 = y * croll - z * sroll;
        const z1 = y * sroll + z * croll;
        const x2 = x * cyaw + z1 * syaw;
        const z2 = -x * syaw + z1 * cyaw;
        const inv = FOCAL / (DIST + z2);
        SX[i] = cx + x2 * inv * unit;
        SY[i] = cy - y1 * inv * unit;
        IV[i] = inv;

        // normal (same rotation, no translation)
        const nx = NX[i];
        const ny = NY[i];
        const nz = NZ[i];
        const ny1 = ny * croll - nz * sroll;
        const nz1 = ny * sroll + nz * croll;
        const nx2 = nx * cyaw + nz1 * syaw;
        const nz2 = -nx * syaw + nz1 * cyaw;

        const light = Math.abs(nx2 * lx + ny1 * ly + nz2 * lz);
        const spec = light * light * light * light * light * light * light * light;
        const av = AV[i];

        let ch: number;
        let ti = inv < 0.772 ? 0 : inv < 0.798 ? 1 : 2;

        if (av > 1) {
          // stippled feather just outside the ribbon edge
          const keep = hash(i) < (1.3 - av) * 1.8;
          ch = keep ? 0 : -1;
          if (keep) ti = 0;
        } else {
          // brush-stroke profile: bright spine, shadowed edges, plus a little light
          const ridge = Math.sqrt(Math.max(0, 1 - av * av));
          const cover = Math.max(
            0,
            Math.min(1, 1.02 - 0.94 * Math.pow(ridge, 0.85) - 0.2 * (light - 0.5) - 0.25 * spec * ridge),
          );
          ch = Math.min(RAMP.length - 1, Math.floor(cover * 9.5));
        }

        CHAR[i] = ch;
        TIER[i] = ti;
      }

      zbuf.fill(0);

      for (let vi = 0; vi < V; vi += 1) {
        const base = vi * U;
        for (let ui = 0; ui < U; ui += 1) {
          const i = base + ui;
          if (CHAR[i] < 0) continue;
          const j = base + (ui + 1 === U ? 0 : ui + 1);
          const c0 = SX[i] / cellW;
          const r0 = SY[i] / cellH;
          const dc = SX[j] / cellW - c0;
          const dr = SY[j] / cellH - r0;
          const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dc), Math.abs(dr)) * 1.25));
          const ch = CHAR[i];
          const ti = TIER[i];
          const d0 = IV[i];
          const dd = IV[j] - d0;

          for (let k = 0; k <= steps; k += 1) {
            const col = Math.round(c0 + (dc * k) / steps);
            const row = Math.round(r0 + (dr * k) / steps);
            if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
            const idx = row * cols + col;
            const depth = d0 + (dd * k) / steps;
            if (depth <= zbuf[idx]) continue;
            zbuf[idx] = depth;
            gidx[idx] = ch;
            tier[idx] = ti;
          }
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isNight) {
        const mid = cx * dpr;
        const midY = cy * dpr;
        const halo = ctx.createRadialGradient(
          mid,
          midY,
          0,
          mid,
          midY,
          Math.min(w, h) * dpr * 0.5,
        );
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
      yawU = Math.max(-1.25, Math.min(1.25, yawU + dx * 0.008));
      rollU = Math.max(-1.3, Math.min(1.3, rollU + dy * 0.008));
      vYaw = 0.7 * vYaw + 0.3 * ((dx * 0.008) / dt);
      vRoll = 0.7 * vRoll + 0.3 * ((dy * 0.008) / dt);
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
      aria-label="A shaded blue ribbon folded into an infinity loop, drawn in characters and slowly turning in 3D. Drag to rotate it."
      className={`block ${className}`}
    />
  );
}
