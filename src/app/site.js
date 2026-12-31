/* Pixel Merlion — every frame is a pure function of time, so scenes can be sought and scrubbed. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const cv = $('#scene'), stage = $('#stage'), ctx = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * t * (t * (t * 6 - 15) + 10));
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v + .5) / 16);
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

/* ───────── 1. The figure: 72 × 100 cells, shaded in five tones ───────── */
const FW = 72, FH = 100;
const tone = new Uint8Array(FW * FH), part = new Int8Array(FW * FH).fill(-1);
// parts: 0 face · 2 mane · 3 collar and chest · 5 body · 6 tail · 7 waves
const PART_BLOCK = [3, 3, 3, 2, 2, 1, 1, 0];   // blocks: 0 waves · 1 body · 2 chest · 3 head
const BLOCK_CX = [37, 36, 36, 38], BLOCK_BOT = [0, 13, 38, 59];

(function sculpt() {
  const g = document.createElement('canvas').getContext('2d');
  const poly = p => { const q = new Path2D(); p.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); return q; };
  const has = (p, x, y) => g.isPointInPath(p, x + .5, y + .5);
  const face = poly([[37,9],[43,6],[49,8],[52,11],[54,14],[60,16],[65,17],[66,20],[65,23],[65,27],[62,29],[54,29],[51,31],[52,34],[58,35],[62,34],[63,38],[60,41],[58,46],[54,48],[51,44],[46,43],[39,38],[35,28],[34,17]]);
  const mane = poly([[49,9],[46,4],[43,6],[39,1],[37,4],[31,1],[31,5],[24,4],[25,9],[17,10],[20,15],[12,18],[17,22],[10,27],[16,30],[10,36],[17,38],[13,45],[20,46],[18,53],[25,53],[25,60],[31,56],[34,63],[38,57],[43,61],[45,55],[51,57],[50,50],[56,49],[53,43],[57,38],[48,30]]);
  const ear = poly([[33,14],[33,5],[38,7],[42,13],[39,17]]), earIn = poly([[35,13],[35,8],[38,10],[39,14]]);
  const fluke = poly([[8,76],[3,70],[0,62],[0,55],[4,58],[8,64],[11,58],[16,53],[21,52],[20,59],[17,66],[14,76]]);
  // body: a tapered tube along a spine
  const K = [[37,44,13],[40,54,14],[41,64,14.5],[38,74,13],[31,82,10],[21,85,7],[13,82,4.5],[10,74,3]], S = [];
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < 24; j++) {
    const a = K[Math.max(0, i-1)], b = K[i], c = K[i+1], d = K[Math.min(K.length-1, i+2)], t = j / 24;
    S.push([0,1,2].map(k => .5 * (2*b[k] + (c[k]-a[k])*t + (2*a[k]-5*b[k]+4*c[k]-d[k])*t*t + (3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)));
  }
  let L = 0; S.forEach((p, i) => { if (i) L += Math.hypot(p[0]-S[i-1][0], p[1]-S[i-1][1]); p[3] = L; });
  const waveTop = x => { const u = ((x - 5) % 16 + 16) % 16 - 8; return 92 - Math.sqrt(Math.max(0, 64 - u * u)) * .75; };

  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    let v = -1, p = -1;
    // waves (seigaiha)
    if (x >= 5 && x < 69 && y >= waveTop(x) && (y < 97 || (x >= 8 && x < 66))) {
      p = 7;
      let r = 0;
      for (let row = 0; row < 4; row++) { // lower rows overlap upper ones
        const cy = 92 + row * 4, ox = row & 1 ? 8 : 0, u = ((x - 5 + ox) % 16 + 16) % 16 - 7.5, d = Math.hypot(u, (y - cy) * 1.25);
        if (y <= cy && d < 8.4) r = d;
      }
      v = r > 6.7 ? 1 : r > 5.2 ? .12 : r > 3.6 ? .62 : r > 2.1 ? .12 : .5;
      if (y >= 97) v = y === 97 ? .1 : .5;
      v *= 1 - Math.abs(x - 40) / 110;
    } else if (has(face, x, y) || (has(ear, x, y))) {
      p = 0;
      v = .62 + .3 * clamp((x - 36) / 22) - .22 * clamp((y - 24) / 16);
      if (y < 13) v += .08;
      if (x < 40 && y > 16) v -= .25 * (40 - x) / 5;                         // cheek turns away
      if (Math.abs(x - (47 + (y-20)*.25)) < 1 && y > 22 && y < 31) v -= .3; // cheek fold
      if (Math.hypot(x - 59, (y - 24) * 1.1) < 5.6) v = .97 - .05 * Math.max(0, y - 25); // muzzle
      if (x > 52 && y >= 34) v = y < 38 ? .8 : (x + (y >> 2)) % 3 ? .66 : .2;  // jaw and beard
      if (has(ear, x, y)) v = has(earIn, x, y) ? .1 : .9;
    } else if (has(mane, x, y)) {
      const dx = x - 44, dy = y - 24, d = Math.hypot(dx, dy * .92), a = Math.atan2(dy, dx);
      const tier = d / 9.5, lock = Math.sin(a * 13 + d * .16 + Math.floor(tier) * 1.7);
      v = .5 + .36 * lock - .34 * (tier % 1 < .16 ? 1 : 0) + .16 * (tier % 1);
      v += .14 * clamp((24 - y) / 24) - .12 * clamp((y - 40) / 20);
      p = y >= 41 ? 3 : x >= 44 || (y < 10 && x >= 36) ? 0 : 2;
    } else {
      let m = 1e9, b = null, k = 0;
      S.forEach((s, i) => { const d = Math.hypot(x + .5 - s[0], y + .5 - s[1]) / s[2]; if (d < m) { m = d; b = s; k = i; } });
      if (m < 1 && y >= 46) {
        const n = S[Math.min(k+1, S.length-1)], q = S[Math.max(0, k-1)], tx = n[0]-q[0], ty = n[1]-q[1], l = Math.hypot(tx, ty) || 1;
        const w = ((x + .5 - b[0]) * ty - (y + .5 - b[1]) * tx) / l / b[2];   // −1 back … 1 belly
        const lit = .3 + .62 * Math.sqrt(Math.max(0, 1 - (w - .28) ** 2 * .82));
        if (w > .52) v = b[3] % 4 < 1.1 ? lit - .5 : lit + .12;              // belly plates
        else {                                                              // scales
          const row = y >> 2, f = y & 3, h = Math.abs((x + (row & 1) * 3) % 6 - 2.5);
          v = lit + ((f < 2 ? h > 2 : f === 2 ? h > 1 && h < 2 : h < 1) ? -.5 : f === 0 ? .1 : 0);
        }
        if (w < -.86) v -= .15;
        p = y < 62 ? 3 : (x < 21 ? 6 : 5);
      }
      if (p < 0 && has(fluke, x, y)) {
        p = 6;
        const a = Math.atan2(x - 11, 80 - y), d = Math.hypot(x - 11, 80 - y);
        v = .48 + .3 * Math.sin(a * 30) + .2 * clamp((d - 14) / 14);
      }
    }
    if (p < 0) continue;
    part[y * FW + x] = p;
    tone[y * FW + x] = 1 + clamp(Math.floor(clamp(v) * 4 + (bay(x, y) - .5) * (p === 7 ? 0 : y > 45 ? .35 : .7) + .5), 0, 4);
  }
  // hand-placed pixels
  const px = (t, ...pts) => pts.forEach(([x, y, w = 1, h = 1]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (part[(y+j)*FW+x+i] >= 0) tone[(y+j)*FW+x+i] = t; });
  px(5, [47,12,6,2], [54,16,7,2]);
  px(1, [47,14,7,1], [48,15,6,2], [53,28,11,1], [51,29,3,2], [52,27,1,1]);
  px(5, [50,16,2,1]); px(2, [62,17,4,3], [63,20,2,1]); px(4, [63,17,2,1]);
  px(2, [56,23,1,1], [58,25,1,1], [55,25,1,1], [64,21,1,6]);
  for (let y = 29; y < 34; y++) for (let x = 52; x < 62; x++) if (part[y*FW+x] < 0) { part[y*FW+x] = 0; tone[y*FW+x] = 1; } // mouth
  for (let y = 29; y < 32; y++) if (y < 31) { part[y*FW+61] = 0; tone[y*FW+61] = 5; }
  part[33*FW+61] = 0; tone[33*FW+61] = 5; px(5, [55,34,7,1]);
  // carve a dark seam where the face meets the mane
  for (let y = 16; y < 40; y++) for (let x = 1; x < FW - 1; x++) { const i = y*FW+x; if (part[i] === 0 && part[i-1] > 0 && part[i-1] < 4) tone[i-1] = 1; }
})();

/* ───────── 2. Data blocks: the figure cut into 4 × 4 chunks, one owner part each ───────── */
const rim = new Uint8Array(FW * FH);
for (let y = 0; y < FH; y++) { let a = -1, b = -1; for (let x = 0; x < FW; x++) if (part[y*FW+x] >= 0 && part[y*FW+x] !== 7) { if (a < 0) a = x; b = x; } if (a >= 0) { rim[y*FW+a] = 45; rim[y*FW+b] = 46; if (y & 1) { rim[y*FW+a+1] = 45; rim[y*FW+b-1] = 46; } } }
const chunks = [];
{
  const m = new Map();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const p = part[y*FW+x]; if (p < 0) continue;
    const key = p * 10000 + (y >> 2) * 100 + (x >> 2);
    if (!m.has(key)) m.set(key, { p, b: PART_BLOCK[p], hx: (x >> 2) * 4, hy: (y >> 2) * 4, cells: [] });
    m.get(key).cells.push([x & 3, y & 3, tone[y*FW+x], hash(x, y)]);
  }
  m.forEach(c => { if (c.cells.length > 2) chunks.push(c); else { // tiny slivers join a neighbour, so nothing is lost
    const n = [...m.values()].filter(o => o !== c && o.b === c.b && o.cells.length > 2).sort((a, b) => Math.hypot(a.hx-c.hx, a.hy-c.hy) - Math.hypot(b.hx-c.hx, b.hy-c.hy))[0];
    c.cells.forEach(q => n.cells.push([q[0] + c.hx - n.hx, q[1] + c.hy - n.hy, q[2], q[3]]));
  }});
  const ang = c => { const a = Math.atan2(c.hy - 50, c.hx - 36) - 2.05; return ((a % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI) + hash(c.hx, c.hy) * .5; };
  chunks.sort((a, b) => ang(a) - ang(b)).forEach((c, i) => { c.i = i; c.r1 = hash(i, 7); c.r2 = hash(i, 13); });
}

// ring slots: an ensō whose brush swells and thins
function ringSlots(R) {
  const cols = Math.round(R * 1.3), N = chunks.length, w = k => { const u = (k + .5) / cols; return Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .7) * (1 - .3 * u); };
  let sum = 0; for (let k = 0; k < cols; k++) sum += w(k);
  const slots = []; let acc = 0, used = 0;
  for (let k = 0; k < cols; k++) {
    acc += w(k) / sum * N; const n = Math.max(0, Math.round(acc) - used); used += n;
    for (let j = 0; j < n; j++) slots.push({ a: 2.05 + (k + .5) / cols * 5.95, r: R + (j - (n - 1) / 2) * 4.3, u: k / cols });
  }
  chunks.forEach((c, i) => { c.s = slots[Math.min(i, slots.length - 1)]; });
}

/* ───────── 3. Layout and timeline ───────── */
let W, H, cell, cx, gy, narrow, T, frame, img, buf, pal, own, gimg, gbuf;
const glow = $('#glow'), gctx = glow.getContext('2d');
const REST = 12;                         // height of the robot's hands when it carries nothing
const LIFT = [0, 8, 16, 24];             // blocks float apart along the figure's own axis
const PART_OFF = { 0: [13, -25], 2: [-13, -25], 3: [0, -15], 5: [8, -6], 6: [-13, -6], 7: [0, 0] };
const DEPTH = { 0: 1.5, 2: -1, 3: .4, 5: 1, 6: -1.4, 7: 0 };  // parallax: near parts lean toward the pointer
const PARTS = [0, 2, 3, 5, 6], NAMES = { 0: 'Face', 2: 'Mane', 3: 'Chest', 5: 'Body', 6: 'Tail' }, BLOCK_NAMES = ['', 'Body', 'Chest', 'Head'];
const u = {}; PARTS.forEach(p => { u[p] = { x: 0, y: 0, vx: 0, vy: 0, placed: false, at: -9 }; });

function layout() {
  const r = stage.getBoundingClientRect();
  narrow = r.width < 700;
  cell = narrow ? Math.max(2, Math.floor(Math.min(r.width / 112, r.height * .5 / 104))) : Math.max(3, Math.floor(Math.min(r.width / 172, r.height * .62 / 104)));
  W = Math.ceil(r.width / cell); H = Math.ceil(r.height / cell);
  cv.width = W; cv.height = H; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
  stage.style.setProperty('--cell', cell + 'px'); stage.classList.toggle('grid-on', cell >= 4);
  img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); frame = new Uint8Array(W * H); own = new Uint8Array(W * H);
  cx = W >> 1; gy = Math.round(H * (narrow ? .7 : .775));
  ringSlots(narrow ? 43 : 53);
  // timeline (seconds)
  const speed = 34, edge = W / 2 + 12;
  T = { ring: 0, parts: 4.5, blocks: 14, robot: 17.5, trips: [] };
  let t = T.robot, x = -edge; T.path = [[t, x]];
  const go = to => { t += Math.max(.6, Math.abs(to - x) / speed); x = to; T.path.push([t, x]); };
  const rest = d => { t += d; T.path.push([t, x]); };
  go(0); T.arrive = t; rest(.3);
  for (const b of [1, 2, 3]) {
    const climb = Math.max(.45, (BLOCK_BOT[b] + LIFT[b] - REST) / 44), q = T.trips[b] = { start: t };
    q.grab = t + climb; q.lower = q.grab + .25; q.set = q.lower + .9; q.end = q.set + .2 + climb * .7;
    rest(q.end - t + .15);
  }
  T.done = T.trips[3].set;
  T.leave = t; T.edge = edge; T.seatX = narrow ? -48 : -66; go(T.seatX); T.seat = t;
  T.merlion = T.done; T.water = Math.max(T.done + 1.2, T.seat - .6);
  T.trade = T.water + 5; market();
  T.dissolve = T.full + 4; T.end = T.dissolve + 4.5;
  T.scenes = [T.ring, T.parts, T.blocks, T.robot, T.merlion, T.trade];
  city(); glow.width = W; glow.height = H; glow.style.cssText = cv.style.cssText; gimg = gctx.createImageData(W, H); gbuf = new Uint32Array(gimg.data.buffer);
}
function robotX(t) { if (byHand && t >= T.done) return lerp(-T.edge, T.seatX, clamp((t - T.done) / (T.seat - T.done))); const p = T.path; if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return lerp(p[i-1][1], p[i][1], (t - p[i-1][0]) / (p[i][0] - p[i-1][0])); return p[p.length-1][1]; }
function hands(t) { // height of the robot's hands above the ground; −1 when it carries nothing
  if (byHand) return -1;
  for (const b of [1, 2, 3]) { const q = T.trips[b], top = BLOCK_BOT[b] + LIFT[b];
    if (t >= q.start && t < q.end) {
      if (t < q.grab) return lerp(REST, top, ease((t - q.start) / (q.grab - q.start)));
      if (t < q.lower) return top;
      if (t < q.set) return lerp(top, BLOCK_BOT[b], ease((t - q.lower) / (q.set - q.lower)));
      return lerp(BLOCK_BOT[b], REST, ease((t - q.set - .2) / (q.end - q.set - .2)));
    } }
  return -1;
}
// where part p floats, relative to its home: opened up → gathered into blocks → set down by the robot
function floatOff(p, t) {
  const b = PART_BLOCK[p]; if (!b || t >= T.trips[b].set) return [0, 0];
  const q = T.trips[b]; if (t >= q.lower) return [0, BLOCK_BOT[b] - hands(t)];
  const e = ease((t - T.blocks) / 2.2), o = PART_OFF[p], free = clamp((q.start - t) / .8), open = 1 + .09 * Math.sin(amb * .8);
  const px = lean.x * lerp(DEPTH[p] * 2.4, (b - 2) * 1.6, e) * free, py = lean.y * lerp(Math.abs(DEPTH[p]), 1, e) * free;
  const bob = Math.sin(amb * 1.1 + (e < .5 ? p : b) * 1.7) * lerp(1.1, .9, e) * free;
  return [Math.round(lerp(o[0] * open, 0, e) + px), Math.round(lerp(o[1] * open, -LIFT[b], e) + py + bob)];
}
const partOff = (p, t) => { if (!u[p]) return [0, 0]; const f = u[p].placed ? [0, 0] : floatOff(p, t); return [f[0] + Math.round(u[p].x), f[1] + Math.round(u[p].y)]; };

/* ── Hands on: any floating piece can be picked up and set home ── */
let amb = 0, byHand = false, hot = null, held = null, moved = -9, ripples = [], hop = -9;
const lean = { x: 0, y: 0 };
const asBlocks = () => t > T.blocks + 1.8;
const playable = () => t > T.parts + 4.6 && t < T.trips[3].start && !(t > T.blocks - .05 && !asBlocks());
const unitOf = p => asBlocks() ? PARTS.filter(q => PART_BLOCK[q] === PART_BLOCK[p]) : [p];
const free = p => u[p] && !u[p].placed && t < T.trips[PART_BLOCK[p]].start;
function setPlaced(p, v) { // keep the piece where it is on screen; the spring does the rest
  if (u[p].placed === v) return; const f = floatOff(p, t), s = v ? 1 : -1; u[p].placed = v; u[p].x += f[0] * s; u[p].y += f[1] * s; if (v) u[p].at = amb;
}
function resetPieces() { chunks.forEach(c => { c.gift = 0; }); gifts = []; PARTS.forEach(p => Object.assign(u[p], { x: 0, y: 0, vx: 0, vy: 0, placed: false, at: -9 })); byHand = false; held = hot = null; }
function pick(x, y) { // nearest floating piece within a few cells
  if (!playable()) return null; let best = null, bd = 5; x = Math.floor(x); y = Math.floor(y);
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = x + i, Y = y + j, d = Math.hypot(i, j); if (X < 0 || Y < 0 || X >= W || Y >= H || d >= bd) continue; const p = own[Y * W + X] - 1; if (p >= 0 && free(p)) { bd = d; best = p; } }
  return best === null ? null : unitOf(best);
}
function release() {
  const un = held.unit; un.forEach(p => { u[p].x = pointer.x - held.x; u[p].y = Math.min(pointer.y - held.y, 14); }); const o = partOff(un[0], t); held = null; moved = amb;
  if (Math.hypot(o[0], o[1]) < 13) {
    un.forEach(p => setPlaced(p, true));
    if (asBlocks()) PARTS.forEach(p => { if (PART_BLOCK[p] < PART_BLOCK[un[0]] && !u[p].placed) setPlaced(p, true); }); // what lies beneath settles too
    ripples.push([cx, amb]);
    if (PARTS.every(p => u[p].placed)) { byHand = true; t = T.done; }
  }
}
function step(dt) {
  const k = 1 - Math.exp(-dt * 4), on = pointer.on ? 1 : 0;
  lean.x = lerp(lean.x, on * clamp((pointer.x - cx) / 60, -1, 1), k); lean.y = lerp(lean.y, on * clamp((pointer.y - gy + 60) / 60, -1, 1), k);
  PARTS.forEach(p => { const q = u[p], h = held && held.unit.includes(p);
    if (h) { const g = 1 - Math.exp(-dt * 18), nx = pointer.x - held.x, ny = Math.min(pointer.y - held.y, 14); q.x = lerp(q.x, nx, g); q.y = lerp(q.y, ny, g); q.vx = q.vy = 0; }
    else for (let i = 0; i < 4; i++) { const s = dt / 4; q.vx += (-q.x * 90 - q.vx * 15) * s; q.vy += (-q.y * 90 - q.vy * 15) * s; q.x += q.vx * s; q.y += q.vy * s; } });
  ripples = ripples.filter(r => amb - r[1] < 2.4);
}
// pieces placed loose are handed over as whole blocks once the parts gather
function settle(before) {
  if (before < T.blocks && t >= T.blocks) { let ok = false; for (const b of [3, 2, 1]) { const ps = PARTS.filter(p => PART_BLOCK[p] === b); ok = ok || ps.every(p => u[p].placed); ps.forEach(p => setPlaced(p, ok)); } }
  for (const b of [1, 2, 3]) { const q = T.trips[b]; if (t >= q.start && t < q.end && u[b === 1 ? 5 : b === 2 ? 3 : 0].placed) t = q.end + .15; }
  if (t >= T.done && !byHand) PARTS.forEach(p => { u[p].placed = false; });
}

/* ── The market: data flows out, trade turns it into elements, elements rebuild the Merlion ── */
const CYCLE = 3.4, ROUNDS = 7;
let people = [], deals = [], gifts = [];
function market() {
  people = []; deals = []; T.open = T.trade + 3.2;
  const row = (y, xs) => { const first = people.length; xs.forEach((x, i) => { const k = people.length, side = x < 0 ? -1 : 1; people.push({ k, i, first, n: xs.length, y, h: x + Math.round((hash(k, 21) - .5) * 5), side, from: side * (W / 2 + 6 + hash(k, 22) * 14), look: Math.floor(hash(k, 23) * 5), coat: [47, 48, 49, 4, 5][Math.floor(hash(k, 24) * 5)] }); }); };
  const spread = (n, a, b) => Array.from({ length: n }, (_, i) => Math.round(lerp(a, b, i / (n - 1))));
  if (narrow) { row(15, spread(6, -50, 50)); row(31, spread(6, -46, 54)); }
  else { const e = Math.min(118, W / 2 - 8); row(0, spread(2, -e + 2, -e + 20)); row(0, spread(3, Math.min(76, e - 34), e)); row(13, spread(10, -e * .8, e * .8)); }
  for (let n = 0; n < ROUNDS; n++) for (const a of people) {
    if ((a.i & 1) !== (n & 1) || a.i + 1 >= a.n) continue; const b = people[a.k + 1];
    const d = hash(a.k, n + 31) * .12;
    deals.push({ n, a: a.k, d, x: (a.h + b.h) / 2, y: a.y - 13, born: T.open + (n + d + .5) * CYCLE, kind: Math.floor(hash(a.k, n + 41) * 5) });
  }
  deals.sort((p, q) => p.born - q.born);
  // which blocks give themselves to the water, and which deal brings each one back: from the tail upward
  const rank = { 6: 0, 5: 1, 3: 2, 2: 3, 0: 4 };
  chunks.forEach(c => { c.lost = c.back = 1e9; c.gift = 0; });
  const gone = chunks.filter(c => c.b && hash(c.i, 51) < .72).sort((p, q) => rank[p.p] - rank[q.p] || q.hy - p.hy || p.hx - q.hx);
  gone.forEach((c, i) => { const d = deals[Math.floor(i / gone.length * deals.length)]; c.lost = T.trade - 2.5 + hash(c.i, 52) * 5.5; c.back = d.born + 2.3; d.to = d.to || c; });
  T.full = deals[deals.length - 1].born + 2.6;
}
const inMarket = t => t > T.trade && t < T.dissolve + 1.4;
function person(p, t) { // where someone is, which way they face, and what they carry
  const come = clamp((t - T.trade - hash(p.k, 25) * .8) / 2.3);
  if (t < T.open || t >= T.open + ROUNDS * CYCLE) return { x: lerp(p.from, p.h, come), walk: come > 0 && come < 1, dir: come < 1 ? -p.side : -Math.sign(p.h) || 1, item: 0, joy: t > T.full };
  const n = Math.floor((t - T.open) / CYCLE), q = (t - T.open) / CYCLE - n, left = (p.i & 1) === (n & 1), j = left ? p.i + 1 : p.i - 1;
  if (j < 0 || j >= p.n) return { x: p.h, walk: false, dir: left ? -1 : 1, item: q > .3 ? 1 : 0, stoop: q > .12 && q < .3 };   // no partner this round: gather data from the water
  const a = left ? p : people[p.first + j], b = people[a.k + 1], d = hash(a.k, n + 31) * .12, meet = (a.h + b.h) / 2 + (left ? -4 : 4), giver = (hash(a.k, n + 61) < .5) === left;
  const go = clamp((q - d) / .28), home = clamp((q - d - .66) / .2), swap = clamp((q - d - .36) / .16), at = go < 1 ? lerp(p.h, meet, go) : lerp(meet, p.h, home);
  return { x: at, walk: (go > 0 && go < 1) || (home > 0 && home < 1), dir: (left ? 1 : -1) * (home > 0 ? -1 : 1), item: swap <= 0 ? (giver ? 1 : 2) : swap >= 1 ? (giver ? 2 : 1) : 0, swap: left && swap > 0 && swap < 1 ? swap : 0, giver, meet, nod: q - d > .54 && q - d < .62 };
}
// 0 whole · 1 leaving as data · 2 hollow · 3 just restored
function wear(c, t) {
  if (t < c.lost || t >= T.dissolve) return 0; if (t < c.lost + .8) return 1;
  if (c.gift) return amb < c.gift ? 2 : amb < c.gift + .7 ? 3 : 0;
  return t < c.back ? 2 : t < c.back + .7 ? 3 : 0;
}
function encourage(k) { // a tap on a trader closes an extra deal at once
  const p = people[k], s = person(p, t), open = chunks.filter(c => !c.gift && t > c.lost + .8 && t < c.back - .5).sort((a, b) => a.back - b.back).slice(0, 5);
  p.hop = amb; if (!open.length) return; open.forEach(c => { c.gift = amb + 1.9; });
  gifts.push({ x: s.x, y: p.y - 13, at: amb, to: open[0], kind: k % 5 });
}

/* ───────── Chinatown after dark: a baked street, palette-driven neon ───────── */
const HAN = {
  牛: '..#..#.....|..#..#.....|..########.|.#...#.....|#....#.....|.....#.....|###########|.....#.....|.....#.....|.....#.....|.....#.....',
  车: '.#########.|...#.......|...#..#....|..#...#....|.#########.|......#....|......#....|###########|......#....|......#....|......#....',
  水: '.....#.....|.....#..#..|####.#.#...|...#.##....|...#.##....|..#..#.#...|..#..#.#...|.#...#..#..|#....#...##|.....#.....|...##......',
  茶: '...#...#...|###########|...#.#.#...|....#.#....|..##...##..|##...#...##|..#######..|.....#.....|..#..#..#..|.#...#...#.|....##.....',
  金: '.....#.....|....#.#....|...#...#...|.##.....##.|#..#####..#|.....#.....|.#########.|.....#.....|..#..#..#..|...#.#.#...|###########',
  元: '..#######..|...........|...........|###########|...#..#....|...#..#....|...#..#....|..#...#....|..#...#...#|.#....#...#|#......####',
  当: '.....#.....|.#...#...#.|..#..#..#..|.....#.....|##########.|.........#.|.........#.|.#########.|.........#.|.........#.|##########.',
  交: '.....#.....|###########|...........|..#.....#..|.#.......#.|#.#.....#.#|...#...#...|....#.#....|.....#.....|...##.##...|###.....###',
  易: '..#######..|..#.....#..|..#######..|..#.....#..|..#######..|..#........|.##########|#..#..#...#|..#..#....#|.#..#....#.|...#...##..',
  数: '#.#.#..#...|.###...#...|#####..####|.###..#..#.|#.#.#.#..#.|..#..#.#.#.|#####..#.#.|.#..#..#.#.|.###....#..|..##...#.#.|##..#.#...#',
  据: '.#..#######|.#..#.....#|###.#######|.#..#..#...|.#..#######|.##.#..#...|##..#..#...|.#..#.#####|.#.#..#...#|.#.#..#...#|##.#..#####',
  福: '.#..#######|..#........|###..#####.|..#..#...#.|.#...#####.|.##........|#.#.#######|..#.#..#..#|..#.#######|..#.#..#..#|..#.#######',
};
// colour slots: 19 board · 20/21 walls · 22 trim · 23 warm light · 24 cool light · 25 roof · 26 tower · 27 tower window · 28 awning · 29 wire
// 30 red · 31 cyan · 32 magenta · 33 amber · 34 green · 35–39 their halos · 40/41/42 lantern · 43 rain · 44 ring · 45/46 rim light · 47–49 coats. +32 = wet reflection
let bg, strings = [], drops = [];
function city() {
  bg = new Uint8Array(W * H); strings = [];
  const B = (x, y, w, h, v) => { for (let j = Math.max(0, y); j < Math.min(gy, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) bg[j * W + i] = v; };
  const half = W / 2, inner = narrow ? 40 : 66;
  // distant towers, tallest at the edges so the figure keeps its clearing
  for (let x = -3, k = 0; x < W; k++) {
    const w = 8 + Math.floor(hash(k, 101) * 9), far = Math.abs(x + w / 2 - cx) / half, h = Math.round((18 + 92 * far * far) * (.72 + .4 * hash(k, 102)));
    B(x, gy - h, w, h, 26); if (hash(k, 103) > .55) B(x + (w >> 1), gy - h - 7, 1, 7, 26);
    for (let j = gy - h + 3; j < gy - 3; j += 4) for (let i = x + 2; i < x + w - 2; i += 3) if (hash(i, j) > .7) B(i, j, 1, 2, 27);
    x += w + (hash(k, 104) > .7 ? 2 : 0);
  }
  // shophouses: arcade, awning, louvred windows, tiled eaves with upturned tips
  const house = (x, w, k) => {
    const floors = 1 + Math.floor(hash(k, 111) * 2.4), fh = 17, top = gy - 18 - floors * fh, wall = 20 + (k & 1);
    B(x, top, w, gy - top, wall);
    B(x + 2, gy - 12, w - 4, 12, 23); B(x + 2, gy - 12, w - 4, 1, 22);                       // lit arcade
    for (let i = x + 3; i < x + w - 3; i += 2) if (hash(i, 7) > .45) B(i, gy - 11, 1, 2 + Math.floor(hash(i, 8) * 3), 28); // hanging wares
    B(x + 2, gy - 4, w - 4, 1, 22); B(x + 2, gy - 3, w - 4, 3, wall);                        // counter
    B(x, gy - 12, 2, 12, 22); B(x + w - 2, gy - 12, 2, 12, 22);
    for (let i = 0; i < w; i++) B(x + i, gy - 17, 1, 4 - (i & 3 ? 0 : 1), (i >> 1) & 1 ? 28 : 22);
    for (let f = 0; f < floors; f++) {
      const y = gy - 18 - (f + 1) * fh; B(x, y + fh - 1, w, 1, 22);
      const n = Math.max(1, Math.floor((w - 3) / 7)), gap = (w - n * 5) / (n + 1);
      for (let q = 0; q < n; q++) {
        const X = Math.round(x + gap + q * (5 + gap)), lit = hash(k * 9 + f, q + 121), v = lit > .62 ? 23 : lit > .48 ? 24 : 0;
        B(X, y + 4, 5, 10, 22); B(X, y + 3, 5, 1, wall); B(X + 1, y + 5, 3, 8, v || 19);
        if (v) B(X + 2, y + 5, 1, 8, 22); else for (let j = y + 6; j < y + 13; j += 2) B(X + 1, j, 3, 1, wall === 20 ? 21 : 20);
      }
    }
    B(x - 1, top - 1, w + 2, 1, 22); for (let j = 0; j < 4; j++) for (let i = -2 + j; i < w + 2 - j; i++) B(x + i, top - 2 - j, 1, 1, (i + j) & 1 ? 25 : 22);
    B(x - 3, top - 3, 2, 1, 22); B(x + w + 1, top - 3, 2, 1, 22); B(x - 3, top - 4, 1, 1, 22); B(x + w + 2, top - 4, 1, 1, 22);
    B(x + 3, top - 6, w - 6, 1, 22);
    return top;
  };
  const L = cx - inner, R = cx + inner;
  for (let x = L, k = 0; x > -4; k++) { const w = 20 + Math.floor(hash(k, 131) * 7); x -= w; house(x, w, k); }
  for (let x = R, k = 11; x < W + 4; k++) { const w = 20 + Math.floor(hash(k, 132) * 7); house(x, w, k); x += w; }
  // neon signs
  const sign = (x, y, text, c) => {
    const w = 15, h = text.length * 13 + 2;
    B(x - 2, y - 2, w + 4, h + 4, c + 5); B(x - 1, y - 1, w + 2, h + 2, 19); B(x, y, w, 1, c); B(x, y + h - 1, w, 1, c); B(x, y, 1, h, c); B(x + w - 1, y, 1, h, c);
    [...text].forEach((ch, n) => HAN[ch].split('|').forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') B(x + 2 + i, y + 2 + n * 13 + j, 1, 1, c); })));
  };
  const disc = (x, y, ch, c) => {
    for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); if (d < 11.4) B(x + i, y + j, 1, 1, d > 10.3 ? c + 5 : d > 9.2 ? c : 19); }
    HAN[ch].split('|').forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') B(x - 5 + i, y - 5 + j, 1, 1, c); }));
  };
  if (narrow) { sign(3, gy - 114, '牛车水', 30); sign(W - 19, gy - 114, '数据', 31); disc(11, gy - 42, '茶', 34); disc(W - 12, gy - 42, '金', 33); }
  else {
    sign(L - 17, gy - 74, '牛车水', 30); sign(R + 3, gy - 68, '数据', 31);
    if (L > 40) { disc(L - 31, gy - 82, '茶', 34); sign(L - 38, gy - 64, '当', 32); }
    if (W - R > 44) { sign(R + 27, gy - 82, '交易', 32); disc(R + 34, gy - 36, '金', 33); }
    if (L > 84) { sign(L - 62, gy - 78, '福', 33); disc(R + 64, gy - 64, '元', 33); }
  }
  const top = narrow ? Math.round(gy - 122) : 8;
  strings = narrow ? [[-4, top, W + 4, top - 4, 16]] : [[-4, top + 26, cx - 20, top - 10, 13], [cx - 20, top - 10, W + 4, top + 30, 15]];
  drops = Array.from({ length: Math.round(W * H / 700) }, (_, i) => [hash(i, 141), hash(i, 142), .8 + hash(i, 143) * .7]);
}
function drawLanterns(t) {
  for (const [x0, y0, x1, y1, sag] of strings) {
    const at = u0 => [lerp(x0, x1, u0), lerp(y0, y1, u0) + sag * 4 * u0 * (1 - u0)], n = Math.round((x1 - x0) / 15);
    for (let i = 0; i <= (x1 - x0) * 1.2; i++) { const [x, y] = at(i / ((x1 - x0) * 1.2)); set(Math.round(x), Math.round(y), 29); }
    for (let k = 1; k < n; k++) {
      const [x, y] = at((k + .15) / n), sway = Math.sin(amb * .9 + k * 1.3) * 1.3, X = Math.round(x), Y = Math.round(y) + 2, s = Math.round(sway);
      set(X, Y - 1, 29); rect(X - 1 + (s >> 1), Y, 3, 1, 42);
      rect(X - 2 + s, Y + 1, 5, 4, 40); rect(X - 3 + s, Y + 2, 7, 2, 40); rect(X + s, Y + 1, 1, 4, 41); rect(X - 2 + s, Y + 2, 1, 2, 41);
      rect(X - 1 + s, Y + 5, 3, 1, 42); rect(X + s, Y + 6, 1, 2, 40);
    }
  }
}
function drawRain() { for (const [a, b, v] of drops) { const y = Math.floor(((b + amb * v * .75) % 1) * (gy + 4)), x = Math.floor((a * W - y * .18 + W) % W); for (let k = 0; k < 3; k++) if (y - k >= 0 && !(frame[(y - k) * W + x] > 0 && frame[(y - k) * W + x] < 18)) set(x, y - k, 43); } }

/* ───────── 4. Drawing ───────── */
const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) frame[y * W + x] = v; };
const rect = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v); };
const pointer = { x: -999, y: -999, f: 0 };

function drawChunk(c, t, loopT, spin) {
  const ox = cx - 36, oy = gy - FH;
  const ringAt = tt => { const a = c.s.a + spin + tt; return [cx + Math.cos(a) * c.s.r - 2, ringY + Math.sin(a) * c.s.r - 2]; };
  let x, y, m = 1, dim = 0;
  const e0 = clamp((t - T.parts - c.i / chunks.length * 2.2 - c.r1 * .5) / 2.8);
  if (e0 <= 0) { [x, y] = ringAt(0); m = 0; dim = 1; }
  else {
    const o = partOff(c.p, t), fx = ox + c.hx + o[0], fy = oy + c.hy + o[1];
    x = fx; y = fy;
    if (e0 < 1) {
      const [rx, ry] = ringAt(0), e = ease(e0), s = Math.sin(Math.PI * e), dx = fx - rx, dy = fy - ry;
      x = lerp(rx, fx, e) - dy * .22 * s; y = lerp(ry, fy, e) + dx * .22 * s - 10 * s * c.r2;
      m = clamp((e0 - .62) / .38);
    }
    if (t > T.dissolve) {
      const d = clamp((t - T.dissolve - c.hy / FH * 1.5 - c.r1 * .4) / 2.4);
      if (d > 0) { const [rx, ry] = ringAt(0), e = ease(d), s = Math.sin(Math.PI * e), dx = rx - x, dy = ry - y; x = lerp(x, rx, e) - dy * .3 * s; y = lerp(y, ry, e) + dx * .3 * s; m = 1 - clamp(d / .35); dim = d; }
    }
  }
  // the pointer parts the blocks like a breath
  if (pointer.f > .01 && t < T.parts + 3) { const dx = x + 2 - pointer.x, dy = y + 2 - pointer.y, d = Math.hypot(dx, dy); if (d < 15) { const k = (1 - d / 15) ** 2 * 9 * pointer.f / (d || 1); x += dx * k; y += dy * k; } }
  x = Math.round(x); y = Math.round(y);
  if (m < 1) { // data face: a 3 × 3 tile of flickering bits
    if (loopT < 0 && c.s.u > 1 + loopT / 2.6) return;
    const tick = Math.floor(t * 1.6 + c.r2 * 9), edge = .5 + .5 * c.r1;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      if (hash(i * 3 + j, c.i) < m) continue;
      const bit = hash(c.i * 9 + j * 3 + i, tick) > .42; set(x + i, y + j, bit ? (c.r2 < .16 ? 45 : c.r2 > .82 ? 46 : 2 + Math.floor(edge * 3.4)) : 1);
    }
  }
  if (m > 0) {
    const act = held ? held.unit : hot, q = u[c.p], glow = q && amb - q.at < .35;
    const d = glow ? 1 : act && t < T.done ? (act.includes(c.p) ? 1 : -1) : 0;
    const w = c.lost < 1e9 ? wear(c, t) : 0;
    if (w) {
      const tick = Math.floor(t * 9);
      for (const [i, j, v, h] of c.cells) {
        const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const lamp = Math.hypot(X - pointer.x, Y - pointer.y) < 9 * pointer.f;
        const o = w === 1 ? (hash(i * 4 + j + c.i * 16, tick) < .5 ? 7 : 6) : w === 2 ? (v > 3 ? ((X + Y) & 1 ? 15 : lamp ? 3 : 16) : (X + Y) & 1 ? 17 : 0) : (h < .5 ? 12 : 14);
        if (o) frame[Y * W + X] = o;
      }
      return;
    }
    for (const [i, j, v, h] of c.cells) if (h <= m) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const lamp = t > T.done && t < T.dissolve && Math.hypot(X - pointer.x, Y - pointer.y) < (7 + bay(X, Y) * 7) * pointer.f ? 1 : 0; const edge = rim[(c.hy + j) * FW + c.hx + i]; frame[Y * W + X] = edge && d >= 0 ? edge : clamp(v + d + lamp, 1, 5); own[Y * W + X] = c.p + 1; }
  }

}

function drawRobot(t) {
  const jump = amb - hop < .5 ? Math.round(Math.sin((amb - hop) / .5 * Math.PI) * 6) : 0, gy_ = gy - jump;
  if (t < T.robot || t > T.dissolve + 1.6) return;
  const x = cx + Math.round(robotX(t)), dir = robotX(t + .05) - robotX(t - .05), walking = Math.abs(dir) > .2;
  const h = hands(t), sit = ease((t - T.seat - .3) / .6), fade = t > T.dissolve ? clamp((t - T.dissolve) / 1.4) : 0;
  const S = (i, j, w, hh, v) => { for (let b = 0; b < hh; b++) for (let a = 0; a < w; a++) if (bay(x+i+a, j+b) > fade) set(x + i + a, j + b, v); };
  const step = walking ? Math.floor(t * 7) & 3 : 0, bob = walking && (step & 1) ? 1 : 0;
  const grow = h > 19 ? Math.round(h - 19) : 0, drop = Math.round(sit * 2);
  const hip = gy_ - 4 + drop, neck = hip - 4 - grow - bob, top = neck - 6;
  if (fade === 0) { S(-5, top - 1, 11, 7, 0); S(-4, neck, 9, 5, 0); if (grow) S(-2, neck + 4, 5, hip - neck - 4, 0); S(-4, hip - 1, 9, gy_ - hip + 1, 0); }
  // legs
  if (sit > .5) { S(-3, gy_ - 2, 7, 2, 4); }
  else { const a = step === 1 ? 1 : 0, b = step === 3 ? 1 : 0; S(-3, gy_ - 4, 2, 4 - a, 4); S(2, gy_ - 4, 2, 4 - b, 4); }
  // telescoping torso
  if (grow) for (let j = neck + 4; j < hip; j++) S(-1, j, 3, 1, (j - hip) % 4 === 0 ? 1 : 3);
  S(-3, hip - 1 - bob, 7, 1, 3); S(-3, neck, 7, 4, 5); S(-1, neck + 1, 3, 1, 7);
  // head
  S(-4, top, 9, 5, 5); S(-3, top + 1, 7, 3, 1); S(-1, top + 5, 3, 1, 2);
  const eye = pointer.on && Math.abs(pointer.x - x) > 8 ? Math.sign(pointer.x - x) : 0;
  const look = !walking && pointer.on ? eye : sit > .5 || Math.abs(dir) < .01 ? (sit > .5 ? 1 : 0) : Math.sign(dir), blink = t % 3.7 < .13;
  if (!blink) { S(-2 + look, top + (sit > .5 ? 1 : 2), 1, 1, 7); S(2 + look, top + (sit > .5 ? 1 : 2), 1, 1, 7); }
  // arms
  if (h >= 0) { const hy = gy_ - Math.round(h), a = Math.min(hy, neck + 1), l = Math.max(1, Math.abs(neck + 1 - hy)); S(-7, a, 1, l + 1, 4); S(7, a, 1, l + 1, 4); S(-6, neck + 1, 3, 1, 4); S(4, neck + 1, 3, 1, 4); S(-9, hy, 5, 1, 5); S(5, hy, 5, 1, 5); }
  else { const sw = walking ? (step >> 1 ? 1 : -1) : 0; S(-5 , neck + 1, 1, 4 + (sw > 0 ? -1 : 0), 3); S(5, neck + 1, 1, 4 + (sw < 0 ? -1 : 0), 3); }
}

function drawRipples() {
  for (const [x0, at] of ripples) for (const lag of [0, .35]) { const f = (amb - at - lag) / 2; if (f <= 0 || f >= 1) continue;
    for (let a = 0; a < 260; a++) { const n = a / 260 * 6.2832, X = Math.round(x0 + Math.cos(n) * (6 + f * 52)), Y = Math.round(gy + 3 + Math.sin(n) * (1 + f * 10)); if (Y > gy && bay(X, Y) > f) set(X, Y, f < .45 ? 7 : 11); } }
}
// 3 × 5 pixel digits
function digit(x, y, one, v) { for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const on = one ? i === 1 || (j === 4) || (j === 1 && i === 0) : i !== 1 || j === 0 || j === 4; set(x + i, y + j, on ? v : 0); } }
const GLYPH = ['010111010', '111101111', '101010101', '010101010', '010111111'];
function element(x, y, kind, v) { for (let k = 0; k < 9; k++) if (GLYPH[kind][k] === '1') set(Math.round(x) - 1 + k % 3, Math.round(y) - 1 + Math.floor(k / 3), v); }
function fly(x, y, to, kind, a, dur) { // born, hovers, then arcs home
  if (a < 0 || a > dur) return; const X = cx + x, Y = gy + y;
  const pos = q => { const e = ease(clamp((q - .55) / (dur - .55))), tx = cx - 36 + to.hx + 2, ty = gy - FH + to.hy + 2, mx = X + (tx - X) * .35, my = Math.min(Y, ty) - 16, rise = Math.min(1, q / .4) * 4;
    return [(1-e)*(1-e)*X + 2*e*(1-e)*mx + e*e*tx, (1-e)*(1-e)*(Y - rise) + 2*e*(1-e)*my + e*e*ty]; };
  for (let k = 5; k > 0; k--) { const [px, py] = pos(Math.max(0, a - k * .045)); if (a > .6) set(Math.round(px), Math.round(py), k > 2 ? 13 : 14); }
  const [px, py] = pos(a); element(px, py, kind, 12);
  if (a < .35) { const r = 2 + Math.round(a * 12); [[r,0],[-r,0],[0,-r]].forEach(([i, j]) => set(Math.round(X + i), Math.round(Y + j), 13)); }
}
// bits that settle on the surface and drift outward to the traders
function drawCurrent(t) {
  const a = t - T.water - 1.4; if (a < 0) return; const x0 = cx + 18 + (narrow ? 26 : 38), end = clamp((t - T.dissolve) / 1.2);
  (narrow ? [15, 31] : [0, 13]).forEach((row, r) => { for (let i = 0; i < 26; i++) {
    const age = t * .055 + hash(i, 71 + r), s = age % 1, dir = i % 3 ? -1 : 1, d = 6 + s * W * .85; if (d / (W * .85) > a * .06 || hash(i, 75) < end) continue;
    const x = Math.round(x0 + dir * d), y = gy + row + 1 + (i % 3), v = s < .5 ? 7 : 11;
    if (row === 0 && x > cx - 34 && x < cx + 34) continue;
    if (i & 1) { set(x, y, v); set(x, y + 1, v); } else { set(x, y, v); set(x + 1, y, v); }
  } });
}
function drawPeople(t, front) {
  if (!inMarket(t)) return; const fade = clamp((t - T.dissolve) / 1.2);
  for (const p of people) {
    if ((p.y > 0) !== front) continue; const s = person(p, t), x = cx + Math.round(s.x), jump = p.hop && amb - p.hop < .45 ? Math.sin((amb - p.hop) / .45 * Math.PI) * 4 : s.joy ? Math.max(0, Math.sin(t * 5 + p.k * 1.3)) * 2 : 0;
    const y = gy + p.y - Math.round(jump), step = s.walk ? Math.floor(t * 8 + p.k) & 1 : 0, low = s.stoop || s.nod ? 1 : 0, coat = p.coat;
    const S = (i, j, w, h, v) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (bay(x + i + a, y + j + b) >= fade) set(x + i + a, y + j + b, v); };
    S(-2, -11 + low, 5, 11 - low, 0);                                      // quiet space around each figure
    S(-1, -3, 1, 3 - step, 2); S(1, -3, 1, 2 + step, 2);       // legs
    S(-1, -7 + low, 3, 4, coat); if (p.look === 1) { S(-1, -4, 3, 2, coat); S(-2, -3, 5, 1, coat); } // coat, robe
    S(-1, -10 + low, 3, 2, 5); S(s.dir > 0 ? 0 : -1, -9 + low, 2, 1, p.k & 1 ? 7 : 1); S(0, -8 + low, 1, 1, 4); // head, face, neck
    if (p.look === 4) { S(-1, -15, 3, 1, 31 + p.k % 3); S(-3, -14, 7, 1, 31 + p.k % 3); S(-4, -13, 9, 1, 31 + p.k % 3); S(s.dir > 0 ? -2 : 2, -12, 1, 7, 29); } // neon umbrella
    if (p.look === 2) { S(-2, -10 + low, 5, 1, 3); S(-1, -11 + low, 3, 1, 3); } // wide hat
    if (p.look === 3) { S(-1, -11 + low, 3, 1, 2); S(s.dir > 0 ? -1 : 1, -10 + low, 1, 2, 2); } // hair
    if (s.item) { const v = s.item === 1 ? 7 : 12; S(s.dir > 0 ? 2 : -3, -6 + low, 2, 2, v); }
    if (s.swap) { const u0 = ease(s.swap), arc = Math.round(Math.sin(Math.PI * u0) * 4), xa = cx + Math.round(s.meet) + 2, X = Math.round(u0 * 4); set(xa + (s.giver ? X : 4 - X), gy + p.y - 6 - arc, 7); set(xa + 1 + (s.giver ? X : 4 - X), gy + p.y - 6 - arc, 7); set(xa + (s.giver ? 4 - X : X), gy + p.y - 5 + (arc >> 2), 12); set(xa + 1 + (s.giver ? 4 - X : X), gy + p.y - 5 + (arc >> 2), 12); }
  }
}
function drawDeals(t) {
  if (t < T.dissolve) for (const d of deals) if (d.to && t >= d.born && t < d.born + 2.3) fly(d.x, d.y, d.to, d.kind, t - d.born, 2.3);
  gifts = gifts.filter(g => amb - g.at < 1.9); gifts.forEach(g => fly(g.x, g.y, g.to, g.kind, amb - g.at, 1.9));
}
function drawWater(t) {

  const a = t - T.water; if (a < 0) return;
  const cut = clamp((t - T.dissolve + .6) / 1.1), on = clamp(a / 1.3);
  const x0 = cx - 36 + 54, y0 = gy - FH + 31, reach = narrow ? 26 : 38, fall = gy - y0;
  const at = s => [x0 + reach * s, y0 - 7 * s + (fall + 7) * s * s];
  for (let i = 0; i < 200; i++) { // a thin film of light holds the digits together
    const s = i / 200; if (s > on || s < cut) continue; const [x, y] = at(s), w = 3 + s * 5;
    for (let k = 0; k < w; k++) if (hash(Math.floor(s * 60 - t * 15), k) < .3 - s * .12) set(Math.round(x + k - w / 2), Math.round(y), 6);
  }
  const lanes = [[9, 0, 0], [9, .5, .3], [9, .25, .58]];                               // the second lane joins as the fall widens
  for (const [n, shift, from] of lanes) for (let i = 0; i < n; i++) {
    const v = t * .42 + (i + shift) / n, s = v % 1, id = Math.floor(v) * n + i; if (s > on || s < cut || s < from) continue;
    const [x, y] = at(s), side = from > .5 ? .4 : from ? 3.4 : s > .3 ? -3 : 0, X = Math.round(x + side * Math.min(1, (s - .3) * 3) - 1), Y = Math.round(y - 2);
    digit(X, Y, hash(id, shift * 10 + 3) < .5, s < .9 ? 8 : 7);
  }
  if (on >= 1 && cut < 1) for (let i = 0; i < 16; i++) { // spray
    const life = (t * 1.25 + hash(i, 1)) % 1, k = Math.floor(t * 1.25 + hash(i, 1)), vx = (hash(i, k) - .5) * 22, vy = 8 + hash(i, k + 5) * 11;
    set(Math.round(x0 + reach + vx * life), Math.round(gy - 1 - vy * life * (1 - life) * 2.2), life < .5 ? 7 : 6);
  }
}

// the empty place a piece belongs to: a dotted outline
function drawHome(unit, t) {
  const o = partOff(unit[0], t), near = held && Math.hypot(o[0], o[1]) < 13;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    if (!unit.includes(part[y*FW+x])) continue;
    const edge = [[1,0],[-1,0],[0,1],[0,-1]].some(([i, j]) => x+i < 0 || x+i >= FW || y+j < 0 || y+j >= FH || !unit.includes(part[(y+j)*FW+x+i]));
    if (edge ? near || (x + y + Math.floor(amb * 4)) % 3 : near && bay(x, y) < .2) set(cx - 36 + x, gy - FH + y, edge ? 7 : 6);
  }
}
const order = [...chunks].sort((a, b) => (a.p !== 3) - (b.p !== 3));   // the chest sits behind the head
let ringY;
function render(t, loopT) {
  frame.set(bg); own.fill(0); power(t);
  ringY = Math.round(gy - 55);
  const fade = t > T.dissolve ? 1 - clamp((t - T.dissolve) / 2) : 1;
  drawRain(); drawLanterns(t);
  // the ensō returns as a halo behind the finished figure
  const halo = ease((t - T.done - .3) / 4) * fade;
  if (halo > 0) {
    const R = narrow ? 42 : 60, yc = gy - 55, lim = Math.ceil(R + 6);
    for (let j = -lim; j <= lim; j++) for (let i = -lim; i <= lim; i++) {
      const d = Math.hypot(i, j), a = (((Math.atan2(j, i) - 2.05) % 6.2832) + 6.2832) % 6.2832 / 6.0; if (a > 1 || a > halo || yc + j >= gy) continue;
      const w = 4.6 * Math.pow(Math.sin(Math.PI * Math.pow(a, .7)), .6); if (Math.abs(d - R) > w) continue;
      if (bay(cx + i, yc + j) < .62 - Math.abs(d - R) / 14 - a * .16) set(cx + i, yc + j, 44);
    }
  }
  const spin = -(t > T.dissolve ? t - T.end : t) * .05;
  const act = held ? held.unit : hot;
  if (act) drawHome(act, t);
  if (held) { order.forEach(c => { if (!held.unit.includes(c.p)) drawChunk(c, t, loopT, spin); }); order.forEach(c => { if (held.unit.includes(c.p)) drawChunk(c, t, loopT, spin); }); }
  else for (const c of order) drawChunk(c, t, loopT, spin);

  // a soft seam of light when a block settles
  for (const b of [1,2,3]) { const q = (t - T.trips[b].set) / .7; if (q > 0 && q < 1) { const y = gy - BLOCK_BOT[b], r = Math.round(ease(q) * 34); for (let i = -r; i <= r; i++) if (bay(i + 64, y) > q) set(cx + i, y, 7); } }
  // one slow sweep of light over the finished Merlion
  const sw = (t - (t > T.full ? T.full + .2 : T.done + .5)) / 1.8;
  if (sw > 0 && sw < 1) for (let y = gy - FH; y < gy; y++) for (let x = cx - 36; x < cx + 36; x++) { const i = y * W + x, d = (x - cx + 36) * .5 + (gy - y) - sw * 150; if (y >= 0 && Math.abs(d) < 5 && frame[i] > 0 && frame[i] < 5) frame[i]++; }
  if (t > T.done && t < T.dissolve) rect(cx - 36 + 50, gy - FH + 16, 2, 1, 7);   // an electric eye
  drawWater(t); drawPeople(t, false); drawRobot(t); drawRipples();
  // the still surface: mirror, then raked lines
  const depth = Math.min(H - gy, narrow ? 24 : 30), calm = 1;
  for (let k = 1; k < depth; k++) {
    const y = gy + k, sy = gy - 1 - Math.round(k * 1.5), sh = Math.round(Math.sin(k * .8 + t * 1.6) * (.4 + k * .06)), dens = (1 - k / depth) * .72 * calm; if (sy < 0) break;
    for (let x = 0; x < W; x++) { const X = x + sh; if (X < 0 || X >= W) continue; const v = frame[sy * W + X]; if (v && v !== 9 && bay(x, y) < (v > 17 ? dens * 1.35 : dens)) frame[y * W + x] = v > 17 ? v + 32 : v === 10 ? 9 : v > 14 ? 9 : v > 11 ? 13 : v > 5 ? 11 : v > 3 ? 10 : 9; }
  }
  const wide = Math.min(W * .47, narrow ? 60 : 112);
  if (calm > 0) [0, 3, 7, 12, 18].forEach((k, n) => {
    const half = wide * (1 - n * .13) * calm;
    for (let x = -Math.floor(half); x <= half; x++) { const e = 1 - Math.abs(x) / half; if (hash(Math.floor((x + t * (n & 1 ? 2 : -2) + 500) / 5), n) < .3 + e * .75 && bay(x + 256, 0) < e * 3) { const i = (gy + k) * W + cx + x; if (gy + k < H && (n === 0 || !frame[i])) frame[i] = n ? 9 : 10; } }
  });
  // ripples where the water lands
  const rp = t - T.water - 1.3;
  if (rp > 0 && t < T.dissolve + 1) { const x0 = cx + 18 + (narrow ? 26 : 38); for (let q = 0; q < 3; q++) { const u = (rp / 3 + q / 3); if (u < q / 3 + .01) continue; const f = u % 1, rx = 4 + f * 34, ry = 1 + f * 8; for (let a = 0; a < 200; a++) { const an = a / 200 * 6.2832, X = Math.round(x0 + Math.cos(an) * rx), Y = Math.round(gy + 2 + Math.sin(an) * ry); if (Y >= gy + 1 && bay(X, Y) > f) set(X, Y, f < .5 ? 11 : 9); } } }
  drawCurrent(t); drawPeople(t, true); drawDeals(t);
  for (let i = 0; i < frame.length; i++) { const v = frame[i]; buf[i] = pal[v]; gbuf[i] = LIT[v] ? pal[v] : 0; }
  ctx.putImageData(img, 0, 0); gctx.putImageData(gimg, 0, 0);
}

// two moods: neon night, and a riso-printed day market
const NIGHT = { paper: '#0b0716',
  1: '#2a1d4d', 2: '#54448a', 3: '#8c80b8', 4: '#c4bfe2', 5: '#f5f0ff', 6: '#0f5f86', 7: '#1fdcff', 8: '#d2fbff', 9: '#251a3d', 10: '#3c2a60', 11: '#17658a', 12: '#ffc545', 13: '#7a5320', 14: '#d8963a', 15: '#2b2150', 16: '#4d4180', 17: '#1e1638',
  19: '#120b22', 20: '#20143a', 21: '#1a1f42', 22: '#40295f', 23: '#c2602c', 24: '#1d7f94', 25: '#5a1f45', 26: '#150e29', 27: '#3a2a5c', 28: '#a3243f', 29: '#4a3768',
  30: '#ff3148', 31: '#22e6ff', 32: '#ff3fc4', 33: '#ffb52e', 34: '#3dffa8', 40: '#e8252f', 41: '#ff9a4a', 42: '#ffd05c', 43: '#2c3a6e', 44: '#c4205f', 45: '#ff5cae', 46: '#4fe3ff', 47: '#ff4f8b', 48: '#1fb5b0', 49: '#e8a33a' };
const DAY = { paper: '#f7ecdc',
  1: '#2c1840', 2: '#5a3a68', 3: '#947394', 4: '#b594a3', 5: '#dcc0ba', 6: '#8fc9cf', 7: '#0c8f9f', 8: '#07606f', 9: '#ead8c4', 10: '#d9bfab', 11: '#9fcfd0', 12: '#d07a12', 13: '#efd3a4', 14: '#e3a04a', 15: '#efdfd2', 16: '#e4cdc3', 17: '#bfa3ae',
  19: '#fff6e8', 20: '#eccbb2', 21: '#d9d3bd', 22: '#c79b86', 23: '#f5b566', 24: '#8cc7c4', 25: '#c4604e', 26: '#f0dfca', 27: '#e2c9b2', 28: '#d8463f', 29: '#b08a80',
  30: '#e0263a', 31: '#0a8f9e', 32: '#d1317f', 33: '#d9800f', 34: '#23875c', 40: '#dd2a2a', 41: '#f58a4a', 42: '#c98a1c', 43: '#cfd6d2', 44: '#e58a86', 45: '#d1417c', 46: '#1795a3', 47: '#d63d63', 48: '#1a8c88', 49: '#c98118' };
const LIT = new Uint8Array(96); [7, 8, 12, 14, 23, 24, 30, 31, 32, 33, 34, 40, 41, 42, 44].forEach(i => { LIT[i] = 1; });
let ink = {}, night = true;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const pack = c => (255 << 24 | Math.round(c[2]) << 16 | Math.round(c[1]) << 8 | Math.round(c[0])) >>> 0;
function palette() {
  night = document.documentElement.dataset.theme === 'night'; const src = night ? NIGHT : DAY; ink = { paper: rgb(src.paper) }; pal = new Uint32Array(96);
  for (const k in src) { ink[k] = rgb(src[k]); if (k !== 'paper') { pal[k] = pack(ink[k]); if (k > 17) pal[+k + 32] = pack(mix(ink[k], ink.paper, night ? .36 : .5)); } }
}
// the street wakes up sign by sign as the Merlion comes together
function power(t) {
  const off = clamp((t - T.dissolve - 1) / 2), on = [-9, T.parts + 2, T.blocks + .5, T.robot + 1.5, T.done + .2];
  [30, 34, 33, 32, 31].forEach((slot, k) => {
    const a = t - on[k]; let p = a > 0 ? (a < .7 ? (hash(Math.floor(a * 18), slot) > .45 ? 1 : .15) : 1) : .22; if (k) p = lerp(p, .22, off);
    if (hash(Math.floor(amb * 14), slot) > .985) p *= .45;                       // a tube that never quite settles
    const c = mix(ink[19], ink[slot], p); pal[slot] = pack(c); pal[slot + 32] = pack(mix(c, ink.paper, night ? .3 : .5));
    const h = mix(ink.paper, ink[slot], p * (night ? .3 : .22)); pal[slot + 5] = pack(h); pal[slot + 37] = pack(mix(h, ink.paper, .5));
  });
}

/* ───────── 5. Clock, controls ───────── */
let t = 0, intro = -2.6, last = 0, scene = -1, paused = false, visible = true, dirty = true;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const nav = [...document.querySelectorAll('#scenes button')];
const seek = v => { resetPieces(); const n = T.end; t = ((v % n) + n) % n; intro = 0; dirty = true; };
const toScene = i => seek(T.scenes[(i + 6) % 6] + (still.matches ? [0, 6, 2.5, 5, 4.5, 16][(i + 6) % 6] : 0));
function mark() { let s = 0; T.scenes.forEach((v, i) => { if (t >= v) s = i; }); if (s !== scene) { scene = s; nav.forEach((b, i) => b.setAttribute('aria-pressed', i === s)); } }
function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < 30) return;
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!visible) return;
  pointer.f = lerp(pointer.f, pointer.on ? 1 : 0, .12);
  if (!still.matches) amb += dt;
  if (!held) { const h = pointer.on && !drag ? pick(pointer.x, pointer.y) : null; if (h && !hot) moved = amb; hot = h; }
  step(dt); caption();
  // while a piece is being considered, time waits
  const wait = held || (playable() && amb - moved < (hot ? 2.5 : 1.2));
  const run = !paused && !still.matches && !drag && !wait, was = t;
  if (run) { if (intro < 0) intro = Math.min(0, intro + dt); else { t += dt; if (t >= T.end) { t -= T.end; resetPieces(); } else settle(was); } }
  mark(); render(t, intro);
}
const tip = $('#tip'), hint = $('#hint'); let tipText = '';
function caption() {
  const un = held ? held.unit : hot, s = un ? (asBlocks() ? BLOCK_NAMES[PART_BLOCK[un[0]]] : NAMES[un[0]]) : '';
  if (un) {
    if (s !== tipText) { tipText = s; tip.firstChild.textContent = s; tip.lastChild.textContent = chunks.filter(c => un.includes(c.p)).length + ' blocks'; }
    const right = un[0] === 0 || un[0] === 5 || un[0] === 3, xs = [], ys = []; chunks.forEach(c => { if (un.includes(c.p)) { xs.push(c.hx); ys.push(c.hy); } });
    const o = partOff(un[0], t), X = (cx - 36 + o[0] + (right ? Math.max(...xs) + 8 : Math.min(...xs) - 4)) * cell, Y = (gy - FH + o[1] + (Math.min(...ys) + Math.max(...ys)) / 2) * cell;
    tip.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px) translate(${right ? '0' : '-100%'},-50%)`;
  }
  tip.style.opacity = un && !narrow ? 1 : 0; const market = t > T.open && t < T.full - 2, say = market ? 'Tap a trader to close a deal' : 'Set a piece in place, or leave it to the robot';
  if ((market || playable()) && hint.textContent !== say) hint.textContent = say;
  hint.style.opacity = market || (playable() && t < T.robot + 1) ? 1 : 0;
  stage.dataset.grab = held ? 'held' : hot ? 'hot' : '';
}
const place = e => { const r = stage.getBoundingClientRect(); pointer.x = (e.clientX - r.left) / cell; pointer.y = (e.clientY - r.top) / cell; };
const grabAt = e => { place(e); const un = pick(pointer.x, pointer.y); if (un) held = { unit: un, x: pointer.x - u[un[0]].x, y: pointer.y - u[un[0]].y }; return un; };
stage.addEventListener('touchstart', e => { place(e.touches[0]); if (pick(pointer.x, pointer.y)) e.preventDefault(); }, { passive: false });
let drag = null;
stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); if (!grabAt(e)) drag = { x: e.clientX, t, moved: false }; });
stage.addEventListener('pointermove', e => {
  const r = stage.getBoundingClientRect(); place(e); pointer.on = e.pointerType === 'mouse'; moved = hot ? amb : moved;
  if (drag) { const d = e.clientX - drag.x; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) seek(drag.t + d / r.width * T.end * .6); }
});
stage.addEventListener('pointerup', e => {
  if (held) { place(e); return release(); }
  if (drag && !drag.moved) {
    let near = null, nd = 7; if (t > T.open - 1 && t < T.dissolve) people.forEach(p => { const d = Math.hypot(pointer.x - cx - person(p, t).x, pointer.y - gy - p.y + 5); if (d < nd) { nd = d; near = p.k; } });
    if (near !== null) encourage(near);
    else if (t > T.seat && t < T.dissolve && Math.abs(pointer.x - cx - T.seatX) < 9 && pointer.y > gy - 18 && pointer.y < gy + 2) hop = amb;   // say hello to the robot
    else if (pointer.y > gy + 1) ripples.push([Math.round(pointer.x), amb]);                                                  // touch the water
    else toScene(scene + 1);
  }
  drag = null;
});
stage.addEventListener('pointercancel', () => { drag = null; held = null; });
stage.addEventListener('pointerleave', () => { pointer.on = false; });
stage.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'Enter') toScene(scene + 1); else if (e.key === 'ArrowLeft') toScene(scene - 1); else if (e.key === ' ') paused = !paused; else return;
  e.preventDefault();
});
nav.forEach((b, i) => b.addEventListener('click', () => toScene(i)));
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(stage);

const sw = $('#theme'), html = document.documentElement;
const syncTheme = () => { const n = html.dataset.theme === 'night'; sw.setAttribute('aria-checked', n); sw.dataset.night = n; $('meta[name=theme-color]').content = n ? '#0b0716' : '#f7ecdc'; palette(); dirty = true; };
sw.addEventListener('click', () => { html.dataset.theme = html.dataset.theme === 'night' ? 'day' : 'night'; syncTheme(); });
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Singapore', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
const clock = () => { $('#clock').textContent = fmt.format(new Date()); }; clock(); setInterval(clock, 1000);
$('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText('hello@zenso.com'); $('#copied').textContent = 'Copied'; setTimeout(() => { $('#copied').textContent = ''; }, 1600); } catch (_) {} });
const bar = $('#progress'); addEventListener('scroll', () => { const m = html.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`; bar.style.opacity = scrollY > innerHeight * .5 ? 1 : 0; }, { passive: true });
let size = ''; new ResizeObserver(() => { const r = stage.getBoundingClientRect(), k = r.width + 'x' + r.height; if (k === size) return; const p = T ? t / T.end : 0; size = k; layout(); resetPieces(); t = p * T.end; render(t, intro); }).observe(stage);
layout(); syncTheme(); if (still.matches) toScene(4);
window.merlion = { seek, draw: v => render(v, 0), state: () => ({ t, byHand, hot, held: !!held, cell, cx, gy, hollow: chunks.filter(c => wear(c, t) === 2).length, gifts: gifts.length, crowd: people.map(p => [Math.round(person(p, t).x), p.y]), placed: PARTS.filter(p => u[p].placed), off: Object.fromEntries(PARTS.map(p => [p, partOff(p, t)])) }), at: () => t, times: () => T, pause: v => { paused = v; } };
requestAnimationFrame(tick);
})();
