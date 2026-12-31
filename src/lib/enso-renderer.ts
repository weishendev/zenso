// Two passes around the band join each strand to its opposite edge.
export type Variant = 1 | 2;
const presets = {
  1: { tempo: 75, ripple: 175, scale: 100, shift: 100, density: 100, spread: 100 },
  2: { tempo: 25, ripple: 0, scale: 75, shift: 175, density: 135, spread: 0 },
};
// Screen tuning: desktops get larger, sparser digits; small screens finer, denser ones.
type Preset = (typeof presets)[Variant];
const profiles: Record<"wide" | "narrow", Partial<Record<Variant, Partial<Preset>>>> = {
  wide: { 1: { scale: 108, density: 86 } },
  narrow: { 1: { scale: 92, density: 118 } },
};
type RunPoint = {
  x: number;
  y: number;
  height: number;
  alpha: number;
  d: number;
  ux: number;
  uy: number;
};
type Point = { x: number; y: number; v: number; ink: number };
const clamp = (x: number) => max(0, min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const { PI, sin, cos, abs, pow, exp, min, max, sqrt } = Math;
const tau = 2 * PI;
function makeBand(band = 1) {
  // `band` scales the ribbon's cross-section (desktop draws it slimmer).
  let seed = 2069;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const paths = [];
  const n = 800;
  const frames = [];
  for (let i = 0; i <= n; i++) {
    const t = (i * tau) / n;
    const twist =
      0.5 * (t - 1.12) +
      PI / 2 -
      0.48 * cos(t) -
      0.098 * sin(2 * t) +
      0.22 * sin(t) -
      0.265 * sin(t) ** 3;
    const pinch = exp(12 * (cos(t - 1.19) - 1));
    const width = 0.2 * (1 - 0.158 * cos(t) - 0.058 * cos(2 * t + 0.4) - 0.16 * pinch) * band;
    const thick = 0.071 * (1 - 0.94 * pinch) * band;
    frames.push({
      t,
      x: cos(t),
      y: sin(t),
      z: 0.264 * sin(2 * t) + 0.042 * cos(t),
      w: width,
      h: thick,
      c: cos(twist),
      s: sin(twist),
      pinch,
    });
  }
  for (let k = 0; k <= 218; k++) {
    const a = rand() * tau;
    let r = k === 0 ? 0 : pow(rand(), 0.56);
    if (k > 158) r = 1 + pow(rand(), 2) * 0.37;
    if (k > 185) r = 1.08 + rand() * 0.24;
    const u = cos(a) * r,
      v = sin(a) * r;
    const rough = k === 0 ? 0 : k > 158 ? 0.045 : 0.013;
    const p = rand() * tau,
      q = rand() * tau;
    const ink = k === 0 ? 1 : k > 158 ? 0.07 + 0.31 * rand() : 0.23 + rand() * 0.96;
    const gloss = rand() ** 5;
    const pts = new Float32Array((n + 1) * 2 * 5);
    for (let pass = 0; pass < 2; pass++) {
      const sign = pass ? -1 : 1;
      for (let j = 0; j <= n; j++) {
        const { t, x, y, z, w, h, c, s, pinch } = frames[j];
        const wave = sin(t * 4 + p) + 0.36 * cos(t * 9 + q) + 0.11 * sin(t * 20 + p);
        const across = sign * (u + rough * wave) * w,
          normal = sign * (v + rough * cos(6 * t + p)) * h;
        let radius = 1 + across * c - normal * s;
        if (k > 185) {
          radius += sign * u * (0.125 + 0.042 * sin(3 * t + q)) * exp(4 * (cos(t - 1.34) - 1));
        }
        const i = ((n + 1) * pass + j) * 5;
        pts[i] = radius * x;
        pts[i + 1] = radius * y;
        pts[i + 2] = z + across * s + normal * c;
        pts[i + 3] = ink * (0.93 + 0.18 * sin(6 * t + p)) * (1 - 0.76 * pinch);
        if (k > 185) pts[i + 3] *= 1.9 * exp(6 * (cos(t - 1.5 - 0.32 * sin(p)) - 1));
        pts[i + 4] =
          0.035 +
          0.22 * gloss +
          0.24 * pow(0.5 + 0.5 * cos(3 * t + 0.8 + sign * u * 1.7 * cos(t * 0.5)), 4) +
          0.055 * sin(5 * t + q);
      }
    }
    paths.push(pts);
  }
  return { paths, n, frames };
}
function atlas(color: string) {
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 32;
  const a = c.getContext("2d")!;
  a.strokeStyle = color;
  a.lineWidth = 4.45;
  a.lineCap = "square";
  a.lineJoin = "round";
  a.beginPath();
  a.moveTo(5.6, 12);
  a.bezierCurveTo(5.6, 1.6, 18.4, 1.6, 18.4, 12);
  a.lineTo(18.4, 20);
  a.bezierCurveTo(18.4, 30.4, 5.6, 30.4, 5.6, 20);
  a.closePath();
  a.stroke();
  a.beginPath();
  a.moveTo(30.8, 9);
  a.lineTo(37.1, 4.7);
  a.lineTo(37.1, 27.1);
  a.moveTo(30.6, 27.1);
  a.lineTo(42.2, 27.1);
  a.stroke();
  return c;
}

// The base is rasterized only when the angle, palette or size changes.
// A second transparent canvas carries the moving fibers and digits.
export function createRing(
  stage: HTMLElement,
  turner: HTMLButtonElement,
  canvas: HTMLCanvasElement,
  stream: HTMLCanvasElement,
  variant: Variant,
  view: { current: number },
  paused: boolean,
) {
  const ctx = canvas.getContext("2d")!;
  const g = stream.getContext("2d")!;
  const weave = variant === 2;
  let options = presets[variant];
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const band0 = makeBand();
  const n = band0.n;
  let paths = band0.paths,
    frames = band0.frames;
  let bandDesk: boolean | null = null;
  const isNight = () => document.documentElement.dataset.theme === "night";
  type Scene = {
    w: number;
    h: number;
    W: number;
    H: number;
    ratio: number;
    dpr: number;
    s: number;
    ox: number;
    oy: number;
    magnification: number;
    C: number;
    S: number;
    col: { ink: string; paper: string; silver: string; silk: string };
    glyph: HTMLCanvasElement;
    reverse: HTMLCanvasElement;
    runs: ReturnType<typeof makeRuns>;
    fibers: ReturnType<typeof makeSilk>;
  };
  let scene: Scene;
  const inkGlyph = atlas("#14161a"),
    paperGlyph = atlas("#ffffff"),
    silverGlyph = atlas("#e8e6df"),
    coalGlyph = atlas("#0f1117");
  let buffer: Float32Array;
  function fillLayers(size: number) {
    if (!buffer || buffer.length < size) buffer = new Float32Array(size);
    else buffer.fill(0, 0, size);
    return buffer;
  }
  function project(angle: number, W: number, H: number) {
    const theta = (angle * PI) / 180,
      C = cos(theta),
      S = sin(theta);
    let ymin = 99,
      ymax = -99;
    for (let j = 0; j < n; j++) {
      const i = j * 5,
        y = paths[0][i + 1] * C - paths[0][i + 2] * S;
      ymin = min(ymin, y);
      ymax = max(ymax, y);
    }
    const scale = min((stage.clientWidth <= 580 ? 0.389 : 0.355) * W, H / (ymax - ymin + 0.88));
    const ox = W * 0.5 + 0.038 * scale,
      oy = H * 0.5 - scale * (ymin + ymax) * 0.5;
    if (weave) return { scale, oy };
    const layers = fillLayers(W * H * 4);
    const gain = scale / 208;
    for (let k = 1; k < paths.length; k++) {
      const arr = paths[k];
      const inkShare = k % 6 === 4 && k <= 185 ? (k > 158 ? 0.24 : 0.48) : 1;
      let X = 0,
        Y = 0;
      for (let i = 0; i < arr.length; i += 5) {
        const x = ox + scale * arr[i],
          y = oy + scale * (C * arr[i + 1] - S * arr[i + 2]);
        const depth = S * arr[i + 1] + C * arr[i + 2];
        const dx = x - X,
          dy = y - Y;
        if (i === 0 || i === (n + 1) * 5) {
          X = x;
          Y = y;
          continue;
        }
        const steps = max(1, Math.ceil(max(abs(dx), abs(dy))));
        let d = (arr[i + 3] * inkShare * gain * sqrt(dx * dx + dy * dy)) / steps;
        if (k <= 185) {
          // Brush gap: fade the band out around the pinch (parametric, so both
          // tails taper along the stroke instead of being cut by a screen slit).
          const tt = (((i / 5) % (n + 1)) / n) * tau;
          let dd = abs(tt - 1.19);
          if (dd > PI) dd = tau - dd;
          d *= 1 - (1 - smooth(clamp((dd - 0.05) / 0.42))) * C ** 3;
        }
        if (k > 185) {
          const u = ((i / 5) % (n + 1)) / n;
          d *= 1.35 * C ** 3 * min(1, ((u - 0.214 + sin(k * 45) * 0.012) * 19) ** 2);
        }
        const b = arr[i + 4] + 0.34 * max(0, -depth) + 0.08 * (1 - depth) * S;
        const layer = depth > 0 ? 2 : 0;
        for (let h = 0; h < steps; h++) {
          const a = X + (h * dx) / steps,
            f = Y + (h * dy) / steps,
            ix = a | 0,
            iy = f | 0;
          if (ix < 0 || ix >= W - 1 || iy < 0 || iy >= H - 1) continue;
          let j = (iy * W + ix) * 4 + layer;
          const l = a - ix,
            m = f - iy;
          let v = d * (1 - l) * (1 - m);
          layers[j] += v;
          layers[j + 1] += b * v;
          v = d * l * (1 - m);
          layers[j + 4] += v;
          layers[j + 5] += b * v;
          j += 4 * W;
          v = d * (1 - l) * m;
          layers[j] += v;
          layers[j + 1] += b * v;
          v = d * l * m;
          layers[j + 4] += v;
          layers[j + 5] += b * v;
        }
        X = x;
        Y = y;
      }
    }
    const alpha = new Uint8ClampedArray(W * H);
    for (let i = 0; i < alpha.length; i++) {
      const j = i * 4,
        d = layers[j],
        e = layers[j + 2];
      if (!d && !e) continue;
      const far = d ? (1 - exp(-d)) * (1 - layers[j + 1] / d) : 0;
      const near = e ? (1 - exp(-e * 1.34)) * (1 - layers[j + 3] / e) : 0;
      alpha[i] = 255 * (near + far * exp(-e * 1.34));
    }
    return { alpha, scale, oy };
  }
  function draw(angle: number, quick: boolean) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const deskNow = stage.clientWidth > 580;
    if (!weave && deskNow !== bandDesk) {
      bandDesk = deskNow;
      ({ paths, frames } = makeBand(deskNow ? 0.62 : 1)); // desktop: ribbon 38% slimmer
    }
    const ratio = min(quick ? 1.4 : 2.6, (quick ? 710 : 1580) / canvas.clientWidth);
    const W = Math.round(canvas.clientWidth * ratio),
      H = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const { alpha, scale, oy: origin } = project(angle, W, H);
    canvas.style.visibility = weave ? "hidden" : "visible";
    if (alpha) {
      const tone = isNight() ? [232, 230, 223] : [20, 22, 26];
      const pixels = ctx.createImageData(W, H);
      for (let i = 0, j = 0; i < alpha.length; i++, j += 4) {
        pixels.data[j] = tone[0];
        pixels.data[j + 1] = tone[1];
        pixels.data[j + 2] = tone[2];
        pixels.data[j + 3] = alpha[i];
      }
      ctx.putImageData(pixels, 0, 0);
    }
    const w = stage.clientWidth,
      h = stage.clientHeight,
      dpr = min(3, max(2.25, window.devicePixelRatio || 1));
    if (!w || !h) return;
    options = {
      ...presets[variant],
      ...profiles[w <= 580 ? "narrow" : "wide"][variant],
    };
    const dw = Math.round(dpr * w),
      dh = Math.round(dpr * h);
    if (stream.width !== dw || stream.height !== dh) {
      stream.width = dw;
      stream.height = dh;
      stream.style.width = w + "px";
      stream.style.height = h + "px";
    }
    const s = (scale * canvas.clientWidth) / W;
    const rad = (angle * PI) / 180;
    const ox = w * 0.5 + 0.038 * s,
      oy = h * 0.5 + (origin - H * 0.5) / ratio;
    const magnification = w > 580 ? 1.25 : min(1.25, s / (w * 0.93 * 0.355));
    scene = {
      runs: [],
      fibers: [],
      glyph: isNight() ? silverGlyph : inkGlyph,
      reverse: isNight() ? coalGlyph : paperGlyph,
      w,
      h,
      W,
      H,
      ratio,
      dpr,
      s,
      ox,
      oy,
      magnification,
      C: cos(rad),
      S: sin(rad),
      col: isNight()
        ? { ink: "#e8e6df", paper: "#0f1117", silver: "#aaa9a4", silk: "#292a2c" }
        : { ink: "#14161a", paper: "#ffffff", silver: "#8b8b88", silk: "#f4f5f6" },
    };
    if (weave) scene.runs = makeRuns();
    else scene.fibers = makeSilk();
    paint();
  }

  let seconds = 0,
    playing = !paused,
    visible = true,
    anim = 0,
    previous = 0;
  let seed = 3467;
  function random() {
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const beads = Array.from({ length: 1100 }, () => ({
    t: random() * tau,
    rate: 0.175 + random() * 0.22,
    thread: 1 + Math.floor(184 * random()),
    phase: random() * tau,
    extra: (random() < 0.17 ? -1 : 1) * (0.03 + 0.41 * random() ** 2),
    rise: (random() - 0.5) * 0.53,
    size: 0.36 + random() ** 3 * 1.16,
    light: 0.36 + random() * 0.6,
  }));
  const strands = Array.from({ length: 115 }, () => ({
    thread: 1 + Math.floor(184 * random()),
    t: random() * tau * 2,
    rate: 0.29 + 0.39 * random(),
    length: 0.1 + random() * 0.85,
    weight: 0.27 + random() * 0.61,
    brightness: 0.13 + random() * 0.45,
    phase: random() * tau,
  }));
  function at(t: number, k = 0, radial = 0, lift = 0) {
    const { s, ox, oy, C, S, W, H, w, h, ratio } = scene;
    let a = ((((t / (tau * 2)) % 1) + 1) % 1) * (2 * n);
    if (a >= n) a += 1;
    const i = Math.floor(a),
      f = a - i,
      j = 5 * i,
      p = paths[k];
    const x = p[j] + (p[j + 5] - p[j]) * f + radial * cos(t);
    const y = p[j + 1] + (p[j + 6] - p[j + 1]) * f + radial * sin(t);
    const z = p[j + 2] + (p[j + 7] - p[j + 2]) * f + lift;
    const depth = y * S + z * C,
      X = ox + x * s,
      Y = oy + (y * C - z * S) * s;
    const ix = Math.round((X - w * 0.5) * ratio + W * 0.5),
      iy = Math.round((Y - h * 0.5) * ratio + H * 0.5);
    const ix4 = ix >= 0 && iy >= 0 && ix < W && iy < H ? (iy * W + ix) * 4 : -1;
    const front = ix4 === -1 ? 0 : buffer[ix4 + 2],
      back = ix4 === -1 ? 0 : buffer[ix4];
    const occlusion = 1 - smooth((-depth - 0.015) * 11) * (1 - exp(-front * 0.95));
    let gd = ((t - 1.19) % tau + tau) % tau;
    if (gd > PI) gd = tau - gd;
    const gap = 1 - (1 - smooth(clamp((gd - 0.05) / 0.42))) * C ** 5;
    return { x: X, y: Y, v: gap * occlusion * (0.72 + 0.28 * depth), ink: 1 - exp(-front - back) };
  }
  function stroke(a: Point, b: Point, color: string, alpha: number, width: number) {
    if (alpha < 0.006) return;
    g.strokeStyle = color;
    g.globalAlpha = clamp(alpha);
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  function sweep(
    t: number,
    thread: number,
    len: number,
    weight: number,
    brightness: number,
    color: string,
    steps = 6,
  ) {
    let a = at(t, thread);
    for (let i = 1; i <= steps; i++) {
      const b = at(t - (len * i) / steps, thread);
      const f = sin((PI * (i - 0.5)) / steps);
      const k = brightness * f * min(a.v, b.v);
      stroke(a, b, color, k, weight * (0.55 + 0.45 * f));
      a = b;
    }
  }

  function grain(p: Point, r: number, opacity: number, id: number) {
    const { w, h, glyph, reverse } = scene;
    const a = smooth(min(p.x, w - p.x, p.y, h - p.y) / 16);
    const k = smooth((p.ink - 0.24) / 0.6);
    const brightness = opacity * a * p.v * (1 - 0.58 * k);
    if (brightness < 0.025) return;
    const phase =
      (seconds * (1.08 + 0.82 * (0.5 + 0.5 * sin(32.98 * id))) * options.shift) / 100 + id * 3.721;
    const bit = Math.floor(phase) & 1;
    const size = (((2.75 + 1.98 * r) * options.scale) / 100) * scene.magnification;
    const high = phase % 1;
    g.globalAlpha = clamp(brightness * 1.46 * (0.64 + 0.36 * smooth(min(high, 1 - high) * 11)));
    g.drawImage(
      k > 0.47 ? reverse : glyph,
      bit * 24,
      0,
      24,
      32,
      p.x - 0.375 * size,
      p.y - 0.5 * size,
      0.75 * size,
      size,
    );
  }
  function makeSilk() {
    const { s, ox, oy, C, S, col } = scene;
    const groups = [];
    for (let k = 4; k <= 185; k += 6) {
      // Move the outer hairs with a smaller wave, keeping the brush tip still.
      const outer = k > 158;
      const p = paths[k],
        q = (k - 4) / 6;
      const group = Math.floor(q / 4),
        phase = group * 1.85 + 0.16 * (q % 4);
      const pale = !outer && (q % 4 === 1 || q % 4 === 2);
      const color = pale ? col.silk : col.ink;
      const width = min(1.3, max(0.67, s / 180)) * (0.54 + 0.58 * (0.5 + 0.5 * cos(q * 4.28)));
      for (let pass = 0; pass < 2; pass++) {
        const strip = [],
          sign = pass === 0 ? 1 : -1;
        for (let j = 0; j <= n; j += 4) {
          const idx = (pass * (n + 1) + j) * 5;
          const f = frames[j],
            t = f.t;
          const x = ox + s * p[idx],
            y = oy + s * (p[idx + 1] * C - p[idx + 2] * S);
          const radial = p[idx] * f.x + p[idx + 1] * f.y - 1,
            vertical = p[idx + 2] - f.z;
          const u = (radial * f.c + vertical * f.s) / f.w;
          const v = (-radial * f.s + vertical * f.c) / f.h;
          const taper = (outer ? 0.21 : max(0, 1 - u * u - 0.46 * v * v)) * (1 - 0.92 * f.pinch);
          const span = s * sign * f.w * taper;
          const ax = f.c * f.x * span,
            ay = (C * f.c * f.y - S * f.s) * span;
          const a = 3 * t + phase,
            b = 5 * t + phase * 1.41;
          const base = at(t + pass * tau, k);
          const opacity =
            base.v *
            (outer
              ? min(0.39, p[idx + 3] * 1.15)
              : smooth((base.ink - 0.09) / 0.58) * (pale ? 0.37 : 0.59));
          strip.push({ x, y, ax, ay, sa: sin(a), ca: cos(a), sb: sin(b), cb: cos(b), opacity });
        }
        groups.push({ strip, group, phase, width, color });
      }
    }
    return groups;
  }
  function drift() {
    if (!options.ripple) return;
    const power = options.ripple / 100;
    for (const { strip, group, phase, width, color } of scene.fibers) {
      const first = seconds * (1.06 + 0.062 * group);
      const second = seconds * (1.83 - 0.034 * group);
      const ca = 0.087 * cos(first) * power,
        sa = 0.087 * sin(first) * power;
      const cb = 0.034 * cos(second) * power,
        sb = 0.034 * sin(second) * power;
      g.lineWidth = width;
      g.strokeStyle = color;
      for (let i = 0; i < strip.length; i++) {
        const p = strip[i];
        const wave = ca * p.sa - sa * p.ca + cb * p.sb - sb * p.cb;
        const x = p.x + p.ax * wave,
          y = p.y + p.ay * wave;
        if (i) g.lineTo(x, y);
        if (i % 8 === 0 && i < strip.length - 1) {
          if (i) g.stroke();
          const mid = strip[i + 4];
          const glint =
            0.64 + 0.36 * cos((4 * tau * (i + 4)) / (strip.length - 1) - seconds * 1.62 + phase);
          g.globalAlpha = clamp(mid.opacity * glint * min(1, power));
          g.beginPath();
          g.moveTo(x, y);
        }
      }
      g.stroke();
    }
  }
  function silk() {
    const { col, s, magnification } = scene,
      unit = min(1.34, max(0.87, s / (142 * magnification)));
    drift();
    for (let i = 0; i < strands.length; i++) {
      const a = strands[i],
        t = a.t + seconds * a.rate;
      const glow = 0.64 + 0.36 * sin(seconds * 0.76 + a.phase);
      const color = i % 5 === 0 ? col.silver : i % 4 === 0 ? col.ink : col.silk;
      sweep(t, a.thread, a.length, magnification * unit * a.weight, glow * a.brightness, color, 13);
    }
    const total = min(beads.length, Math.floor(options.density * 3.65));
    const spread = options.spread / 100;
    for (let i = 0; i < total; i++) {
      const a = beads[i],
        t = a.t + seconds * a.rate;
      const plume = 0.5 + 0.5 * sin(3 * t - seconds * 0.63);
      const delta = i % 4 !== 0 ? spread * (0.26 + 0.87 * plume * plume) : 0;
      const p = at(t, a.thread, delta * a.extra, a.rise * delta);
      const opacity =
        a.light * (0.38 + 0.62 * (0.5 + 0.5 * cos(a.phase + seconds * 1.14))) * (0.8 + 0.2 * plume);
      grain(p, a.size * unit, opacity, i);
    }
    for (let j = 0; j < 2; j++) {
      const side = j === 0 ? 1 : -1;
      const origin = (j === 0 ? 3.59 : 0.67) + seconds * 0.108 + side * 0.13 * sin(seconds * 0.31);
      const count = Math.round(options.density * 0.3);
      for (let i = 0; i < count; i++) {
        const a = beads[3 * i + j],
          phase = (a.t + seconds * (0.1 + 0.043 * sin(i * 23))) % 1;
        const arc = sin(PI * phase);
        const t = origin + (phase - 0.5) * 0.88 + 0.18 * sin(i * 22.12 + side) * arc;
        const radius = (0.075 + 0.29 * sin(i * 6.747) ** 2) * arc * spread;
        const height = side * (0.155 + 0.12 * cos(i * 7.12)) * arc * spread;
        const p = at(t, a.thread, radius, height);
        grain(p, unit * (a.size * 0.83 + 0.22), arc * (0.26 + 0.57 * a.light), 1111 + j * 256 + i);
      }
    }
  }
  // Each digit keeps its own random deadline as its row circulates.
  const travel = new Float64Array(40);
  let lastPaint = 0;
  let switchClock = 0;
  const digits = weave
    ? Array.from({ length: 40 }, () => ({
        codes: Uint8Array.from({ length: 2048 }, () => (Math.random() < 0.5 ? 0 : 24)),
        next: Float64Array.from({ length: 2048 }, () => 0.04 + Math.random() * 1.6),
        changed: new Float64Array(2048).fill(-1),
      }))
    : [];
  function makeRuns() {
    const { s, ox, oy, C, S } = scene;
    const rows = [],
      center = [];
    const desk = scene.w > 580;
    const slim = desk ? 0.58 : 1; // desktop: ribbon 42% thinner
    const grow = desk ? 1.1 : 1; // desktop: digits 10% larger
    // Lanes each side of the band: 5 → 11 rows (thinner ribbon, roomier digits).
    const k = 5;
    const side = smooth((S - 0.73) / 0.27);
    for (let j = 0; j <= n; j++) {
      const a = frames[j],
        t = a.t,
        dx = -a.y,
        dy = C * a.x - S * (0.528 * cos(t * 2) - 0.042 * a.y);
      const v = Math.hypot(dx, dy);
      const nx = dy / max(0.055, v),
        ny = -dx / max(0.055, v);
      const lateral = nx * a.x + ny * a.y * C;
      const broad = a.w * (a.c * lateral - a.s * ny * S);
      const fine = a.h * (-a.s * lateral - a.c * ny * S);
      const depth = a.y * S + a.z * C;
      const width = Math.hypot(broad, fine);
      const radius =
        (width * 0.85 + (0.18 - 0.12 * a.pinch * C) * 0.15) * min(1, v / 0.29) * slim;
      const weight = 0.161 * (1 + 0.096 * a.y - 0.02 * a.x + 0.044 * cos(t * 3 + 0.3)) * slim;
      const wx = s * (nx * radius * (1 - side) + side * weight * (-0.65 * cos(2 * t) - 0.35));
      const wy = s * (ny * radius * (1 - side) + side * weight * a.y * (1 + 0.237 * a.x * a.x));
      const x = ox + s * a.x,
        y = oy + s * (C * a.y - S * a.z);
      const visible = Math.max(0.04 * s, Math.abs(wx * nx + wy * ny));
      center.push({ x, y, wx, wy, radius: visible, depth, t });
    }
    const active = center.filter((p, j) => p.depth > 0.02 && j % 4 === 0);
    for (let lane = -k - 1; lane <= k + 1; lane++) {
      const z = lane / (k + 0.21),
        outside = abs(lane) > k,
        idx = lane + 17;
      const pts: RunPoint[] = [];
      let length = 0;
      const rate =
        0.034 +
        0.0045 * sin(3.21 * lane + 1.8) +
        0.009 * cos(1.134 * lane) +
        0.004 * sin(2.43 * lane);
      const narrow = idx % 3 === 1;
      const rhythm = outside ? 0.61 : narrow ? 0.79 : 1;
      for (let j = 0; j <= n; j++) {
        const q = center[j],
          t = q.t;
        const ripple = sin(3 * t + lane * 0.74) + 0.31 * sin(7 * t + lane * 0.92);
        const u = z + ripple * (outside ? 0.066 : 0.021);
        const x = q.x + u * q.wx,
          y = q.y + u * q.wy;
        let light = 1;
        if (q.depth < -0.04 && S > 0.58) {
          let nearest = 9999;
          for (let a = 0; a < active.length; a++) {
            const point = active[a],
              ax = x - point.x,
              ay = y - point.y;
            if (abs(ax) > point.radius + 10 || abs(ay) > point.radius + 10) continue;
            nearest = min(nearest, sqrt(ax * ax + ay * ay) - point.radius * 1.08);
          }
          light =
            1 -
            smooth((-q.depth - 0.055) * 2.6) *
              (1 - smooth((nearest + 1.8) / 5)) *
              smooth((S - 0.58) / 0.23) *
              smooth((0.95 - abs(cos(t))) / 0.25);
        }
        const drop =
          1 - C ** 4 * exp(-(((cos(t) - 0.23 - 0.019 * z) * 6.8) ** 4)) * smooth(sin(t) * 2);
        const shade = 1 + 0.12 * q.depth - 0.33 * max(0, -q.depth) - 0.15 * cos(t * 3 + u * 1.35);
        const edge = outside ? 0.42 * (0.52 + 0.48 * cos(5 * t + idx)) : 0.99 - 0.5 * abs(z) ** 4;
        const alpha = light * drop * edge * shade * (narrow ? 0.9 : 1.1);
        const spacing = q.radius / (k + 0.21);
        const height =
          min(
            (10 * scene.magnification * options.scale) / 100,
            max(2.12 * scene.magnification, spacing * 1.06),
          ) *
          rhythm *
          grow;
        if (j) {
          const p = pts[j - 1];
          length +=
            Math.hypot(x - p.x, y - p.y) /
            max(2.4 * scene.magnification, (height + p.height) * 0.5);
        }
        pts.push({ ux: 0, uy: 0, x, y, alpha, height, d: length });
      }
      for (let j = 0; j <= n; j++) {
        const next = pts[(j + 1) % n],
          last = pts[(j + n - 1) % n];
        const dx = next.x - last.x,
          dy = next.y - last.y,
          l = Math.hypot(dx, dy) || 1;
        pts[j].ux = dx / l;
        pts[j].uy = dy / l;
      }
      const count = Math.min(
        2000,
        Math.round(length / ((outside ? 0.77 : narrow ? 0.63 : 0.685) * grow)),
      );
      rows.push({ pts, rate, length, count, idx });
    }
    return rows;
  }
  function binary() {
    const { glyph, runs, dpr } = scene;
    const dt = max(0, seconds - lastPaint);
    lastPaint = seconds;
    for (const { pts, rate, length, count, idx } of runs) {
      const { codes, next, changed } = digits[idx];
      travel[idx] = (travel[idx] + dt * rate * count) % count;
      const phase = (travel[idx] + 27.579 * (1 + sin(6.98 * idx))) % count;
      const start = Math.floor(phase),
        frac = phase - start,
        spacing = length / count;
      let j = 1;
      for (let i = 0; i < count; i++) {
        const id = (i - start + count) % count;
        if (switchClock >= next[id]) {
          const newCode = Math.random() < 0.5 ? 0 : 24;
          if (newCode !== codes[id]) {
            changed[id] = switchClock;
            codes[id] = newCode;
          }
          next[id] = switchClock + 0.25 + 1.5 * Math.random() ** 1.6;
        }
        const d = (i + frac) * spacing;
        while (j < n && pts[j].d < d) j++;
        const a = pts[j - 1],
          b = pts[j],
          f = (d - a.d) / (b.d - a.d || 1);
        const h = a.height + f * (b.height - a.height);
        const alpha = (a.alpha + f * (b.alpha - a.alpha)) * smooth(h / 2.88);
        if (alpha < 0.035) continue;
        const x = a.x + (b.x - a.x) * f,
          y = a.y + (b.y - a.y) * f;
        const dx = dpr * (a.ux + (b.ux - a.ux) * f),
          dy = dpr * (a.uy + (b.uy - a.uy) * f);
        g.setTransform(dx, dy, -dy, dx, dpr * x, dpr * y);
        const code = codes[id];
        const blend = smooth((switchClock - changed[id]) / 0.078);
        if (blend < 1) {
          g.globalAlpha = clamp(alpha) * (1 - blend);
          g.drawImage(glyph, 24 - code, 0, 24, 32, -h * 0.375, -h * 0.5, h * 0.75, h);
        }
        g.globalAlpha = clamp(alpha) * blend;
        g.drawImage(glyph, code, 0, 24, 32, -h * 0.375, -h * 0.5, h * 0.75, h);
      }
    }
  }
  function paint() {
    if (!scene || turner.disabled) return;
    const { dpr, w, h } = scene;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w + 1, h + 1);
    g.lineCap = "round";
    g.lineJoin = "round";
    if (weave) binary();
    else silk();
    g.globalAlpha = 1;
  }
  function tick(t: number) {
    anim = 0;
    if (
      !playing ||
      !visible ||
      turner.disabled ||
      document.hidden ||
      !stage.isConnected ||
      !stage.clientWidth
    )
      return;
    if (!previous || t - previous >= 15) {
      if (previous) {
        const elapsed = min((t - previous) / 1000, 0.08);
        seconds += (elapsed * options.tempo) / 100;
        switchClock += (elapsed * options.shift) / 100;
      }
      previous = t;
      if (!rotating && (!drag || !suppress)) paint();
    }
    anim = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(anim);
    previous = 0;
    if (playing && visible && !document.hidden) anim = requestAnimationFrame(tick);
  }
  let rotating = false,
    angle = view.current,
    drag: { id: number; x: number; angle: number; target: number } | null = null,
    raf = 0,
    suppress = false;
  function show(a: number, quick = false) {
    view.current = angle = min(90, max(0, a));
    draw(angle, quick);
  }
  const events = new AbortController();
  const listener = { signal: events.signal };
  function animate(target: number) {
    cancelAnimationFrame(raf);
    rotating = true;
    const start = angle,
      t0 = performance.now();
    const ms = reduced.matches ? 0 : (1100 * abs(target - start)) / 90;
    const frame = (t: number) => {
      const f = ms ? clamp((t - t0) / ms) : 1;
      show(start + (target - start) * (0.5 - 0.5 * cos(PI * f)), f < 1);
      if (f < 1) raf = requestAnimationFrame(frame);
      else {
        rotating = false;
      }
    };
    raf = requestAnimationFrame(frame);
  }
  turner.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      cancelAnimationFrame(raf);
      rotating = false;
      drag = { x: e.clientX, angle, target: angle, id: e.pointerId };
      suppress = false;
      turner.setPointerCapture(e.pointerId);
    },
    listener,
  );
  turner.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (abs(dx) < 4 && !suppress) return;
      suppress = true;
      const target = drag.angle + (dx / turner.clientWidth) * 190;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => show(target, true));
      drag.target = target;
    },
    listener,
  );
  function finish(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    if (suppress) {
      cancelAnimationFrame(raf);
      show(drag.target);
    }
    drag = null;
  }
  turner.addEventListener("pointerup", finish, listener);
  turner.addEventListener("lostpointercapture", finish, listener);
  turner.addEventListener(
    "click",
    (e) => {
      if (suppress && e.detail !== 0) {
        suppress = false;
        return;
      }
      animate(angle > 55 ? 0 : 90);
    },
    listener,
  );
  turner.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      rotating = false;
      cancelAnimationFrame(raf);
      show(angle + (e.key === "ArrowLeft" ? -5 : 5));
    },
    listener,
  );
  document.addEventListener("visibilitychange", sync, listener);
  const resize = new ResizeObserver(() => draw(angle, false));
  resize.observe(stage);
  resize.observe(turner);
  const theme = new MutationObserver(() => draw(angle, false));
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  visibility.observe(stage);
  draw(angle, false);
  sync();
  return {
    setPaused(stop: boolean) {
      playing = !stop;
      sync();
    },
    destroy() {
      events.abort();
      cancelAnimationFrame(anim);
      cancelAnimationFrame(raf);
      resize.disconnect();
      theme.disconnect();
      visibility.disconnect();
    },
  };
}
