"use client";

import { useEffect, useRef } from "react";

/**
 * A single-stroke 3D infinity loop (lemniscate) drawn into a character grid.
 *
 * - one strand: sample the curve, project it, then walk every segment cell by
 *   cell (DDA) so the line is continuous; a per-cell depth buffer resolves the
 *   crossing (nearer pass wins) and picks the direction glyph (`- | / \`)
 * - wide by construction: sits in a 2:1 box at ~50vw
 * - gentle 3D sway when idle, drag to turn (yaw + roll) and it eases back
 * - colour from CSS variables; pauses offscreen; one still frame on reduce
 */

const GLYPHS = ["─", "│", "╱", "╲"];
const TIER_ALPHA = [0.62, 0.84, 1];
const FOCAL = 7;
const DIST = 9;

export default function InfinityCanvas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---- geometry: lemniscate of Gerono, lifted in z so it crosses in depth
    const N = 420;
    const P = new Float32Array(N * 3);
    for (let i = 0; i < N; i += 1) {
      const t = (i / N) * Math.PI * 2;
      P[i * 3] = Math.cos(t);
      P[i * 3 + 1] = 0.4 * Math.sin(2 * t);
      P[i * 3 + 2] = 0.28 * Math.sin(t);
    }
    const SX = new Float32Array(N);
    const SY = new Float32Array(N);
    const IV = new Float32Array(N);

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
    let ropeRgb = "42, 87, 140";
    let glowRgb = "156, 196, 242";
    let isNight = false;

    let zbuf = new Float32Array(0);
    let gidx = new Uint8Array(0);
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
      a.font = `700 ${Math.round(ah * 1.02)}px ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace`;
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

      cols = Math.min(120, Math.max(48, Math.round(w / 7.2)));
      rows = Math.max(14, Math.round((cols * h * 0.6) / w));
      cellW = w / cols;
      cellH = h / rows;

      // Wide by design: the curve spans 2 units in x, so fit that to the box.
      unit = Math.min(w * 0.58, h * 1.0);
      cx = w * 0.5;
      cy = h * 0.5;

      zbuf = new Float32Array(cols * rows);
      gidx = new Uint8Array(cols * rows);
      tier = new Uint8Array(cols * rows);

      buildAtlas();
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
      const yaw = yawU + 0.8 * Math.sin(clock * 0.27);
      const roll = rollU + 0.18 + 0.3 * Math.sin(clock * 0.19);

      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const croll = Math.cos(roll);
      const sroll = Math.sin(roll);

      for (let i = 0; i < N; i += 1) {
        const x = P[i * 3];
        const y = P[i * 3 + 1];
        const z = P[i * 3 + 2];
        const y1 = y * croll - z * sroll;
        const z1 = y * sroll + z * croll;
        const x2 = x * cyaw + z1 * syaw;
        const z2 = -x * syaw + z1 * cyaw;
        const inv = FOCAL / (DIST + z2);
        SX[i] = cx + x2 * inv * unit;
        SY[i] = cy - y1 * inv * unit;
        IV[i] = inv;
      }

      zbuf.fill(0);

      for (let i = 0; i < N; i += 1) {
        const j = i + 1 === N ? 0 : i + 1;
        const c0 = SX[i] / cellW;
        const r0 = SY[i] / cellH;
        const dc = SX[j] / cellW - c0;
        const dr = SY[j] / cellH - r0;
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dc), Math.abs(dr)) * 1.3));

        let gi: number;
        const ax = Math.abs(dc);
        const ay = Math.abs(dr);
        if (ax > ay * 2.2) gi = 0;
        else if (ay > ax * 2.2) gi = 1;
        else gi = dc * dr > 0 ? 3 : 2;

        for (let k = 0; k <= steps; k += 1) {
          const col = Math.round(c0 + (dc * k) / steps);
          const row = Math.round(r0 + (dr * k) / steps);
          if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
          const idx = row * cols + col;
          const depth = IV[i] + (IV[j] - IV[i]) * (k / steps);
          if (depth <= zbuf[idx]) continue;
          zbuf[idx] = depth;
          gidx[idx] = gi;
          tier[idx] = depth < 0.772 ? 0 : depth < 0.798 ? 1 : 2;
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isNight) {
        const mid = cx * dpr;
        const midY = cy * dpr;
        const halo = ctx.createRadialGradient(mid, midY, 0, mid, midY, Math.min(w, h) * dpr * 0.5);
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
      rollU = Math.max(-1.4, Math.min(1.4, rollU + dy * 0.008));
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
      aria-label="A blue infinity loop drawn in ASCII characters, slowly turning in 3D. Drag to rotate it."
      className={`block ${className}`}
    />
  );
}
