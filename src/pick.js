import { PATTERNS } from './styles.js';

// Chooses a glyph for each cell. "ink" is how much to draw per sample, 0..1.

// Order in which an 8x8 block of pixels fills up, spread as evenly as possible.
export const BAYER = (() => {
  let m = [[0]];
  while (m.length < 8) {
    const n = m.length;
    m = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) =>
      4 * m[y % n][x % n] + [[0, 2], [3, 1]][Math.floor(y / n)][Math.floor(x / n)]));
  }
  return Float32Array.from(m.flat(), v => (v + 0.5) / 64);
})();
const bayer = (x, y) => BAYER[(y & 7) * 8 + (x & 7)];

// Repeatable "random" number per cell, so the same picture always gives the same result.
export function hash(x, y) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const fromRamp = size => ({ ink, glyph }) => {
  for (let i = 0; i < glyph.length; i++) glyph[i] = Math.min(size - 1, Math.floor(ink[i] * size));
};

// Uses each character's measured darkness (covers), then fades it to the exact tone.
// mix lets darker characters join in too, so flat areas don't repeat one character.
function shade({ ink, cols, rows, glyph, level, covers, look }) {
  const n = covers.length, top = Math.max(...covers), order = [];
  for (let k = 1; k < n; k++) if (covers[k] > 0) order.push(k);
  order.sort((a, b) => covers[a] - covers[b]);
  if (!order.length) return;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (ink[i] < 0.04) continue;
    const want = ink[i] * top;
    let from = order.findIndex(k => covers[k] >= want - 1e-6);
    if (from < 0) from = order.length - 1;
    let to = from;
    while (to < order.length - 1 && covers[order[to + 1]] <= want + look.mix * top) to++;
    // Near the top few characters are dark enough. Reach down a little for variety.
    if (look.mix) while (from > 0 && covers[order[from - 1]] >= want * (1 - look.mix * 0.5)) from--;
    glyph[i] = order[from + (hash(x, y) % (to - from + 1))];
    level[i] = Math.max(0.15, Math.min(1, want / covers[glyph[i]]));
  }
}

function repeat({ ink, cols, rows, glyph, level, look }) {
  const n = look.chars.length - 1;
  // Text runs on from line to line. If it would line up in columns, indent each line instead.
  const step = cols % n || (n > 2 ? Math.floor(n / 3) + 1 : 1);
  for (let i = 0; i < cols * rows; i++) {
    if (ink[i] < 0.05) continue;
    glyph[i] = 1 + (((i % cols) + Math.floor(i / cols) * step) % n);
    level[i] = 0.12 + 0.88 * Math.pow(ink[i], 1.1);
  }
}

function shape({ ink, w, cols, rows, glyph, match }) {
  const z = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    for (let k = 0; k < 6; k++) z[k] = ink[(y * 3 + (k >> 1)) * w + x * 2 + (k & 1)];
    glyph[y * cols + x] = match(z);
  }
}

// Picks a tile of the right darkness, varying between tiles that are equally dark.
function patterns({ ink, cols, rows, glyph }) {
  const last = PATTERNS.length - 1;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, v = ink[i];
    if (v < 0.03) { glyph[i] = 0; continue; }
    if (v > 0.97) { glyph[i] = last; continue; }
    let gap = Infinity;
    for (const p of PATTERNS) gap = Math.min(gap, Math.abs(p.cover - v));
    const good = [];
    PATTERNS.forEach((p, k) => { if (Math.abs(p.cover - v) <= gap + 0.035) good.push(k); });
    glyph[i] = good[hash(x, y) % good.length];
  }
}

// Draws one clean line along each edge: Sobel gradients, keeping only the strongest cell across it.
function outline({ ink, w, h, cols, rows, glyph, level }) {
  const at = (x, y) => ink[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const power = new Float32Array(cols * rows), angle = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let xx = 0, yy = 0, xy = 0;
    for (let k = 0; k < 6; k++) {
      const X = x * 2 + (k & 1), Y = y * 3 + (k >> 1);
      const a = at(X - 1, Y - 1), b = at(X + 1, Y - 1), c = at(X - 1, Y + 1), d = at(X + 1, Y + 1);
      const gx = b + 2 * at(X + 1, Y) + d - a - 2 * at(X - 1, Y) - c;
      const gy = c + 2 * at(X, Y + 1) + d - a - 2 * at(X, Y - 1) - b;
      xx += gx * gx; yy += gy * gy; xy += gx * gy;
    }
    power[y * cols + x] = Math.sqrt((xx + yy) / 6);
    angle[y * cols + x] = (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI; // across the edge, -90..90
  }
  const sorted = Float32Array.from(power).sort();
  const min = Math.max(0.35, sorted[Math.floor(sorted.length * 0.72)]);
  const p = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : power[y * cols + x]);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, s = power[i], a = angle[i];
    if (s < min) continue;
    const kind = Math.abs(a) < 22.5 ? 1 : Math.abs(a) > 67.5 ? 3 : a > 0 ? 2 : 4;
    const [dx, dy] = [, [1, 0], [1, 1], [0, 1], [1, -1]][kind];
    if (p(x + dx, y + dy) > s || p(x - dx, y - dy) >= s) continue;
    glyph[i] = kind;
    level[i] = Math.min(1, 0.45 + s * 0.3);
  }
}

export function pick(job) {
  const ramp = fromRamp(job.look.chars.length);
  ({ shape, outline, patterns, shade, repeat, ramp, size: ramp })[job.look.kind](job);
}

// ---- two-colour pictures: every sample is either ink or background ----
export function dither({ ink, w, h }) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    out[y * w + x] = ink[y * w + x] > 0.02 && ink[y * w + x] > bayer(x, y) ? 1 : 0;
  }
  return out;
}

// Atkinson dithering: rounds each sample and shares the error with its neighbours.
export function fineDither({ ink, w, h }) {
  const out = new Uint8Array(w * h), v = Float32Array.from(ink);
  for (let y = 0; y < h; y++) {
    const dir = y & 1 ? -1 : 1; // alternate direction, to avoid streaks
    for (let k = 0; k < w; k++) {
      const x = dir > 0 ? k : w - 1 - k, i = y * w + x;
      if (ink[i] === 0) continue; // keep cleared areas empty
      out[i] = v[i] > 0.5 ? 1 : 0;
      const e = (v[i] - out[i]) / 8;
      for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
        const X = x + dx * dir, Y = y + dy;
        if (X >= 0 && X < w && Y < h) v[Y * w + X] += e;
      }
    }
  }
  return out;
}

const BRAILLE_BITS = [0, 3, 1, 4, 2, 5, 6, 7]; // dot order in Unicode, row by row
export function brailleText(bits, w, h) {
  const lines = [];
  for (let y = 0; y < h; y += 4) {
    let line = '';
    for (let x = 0; x < w; x += 2) {
      let c = 0;
      for (let k = 0; k < 8; k++) {
        const X = x + (k & 1), Y = y + (k >> 1);
        if (X < w && Y < h && bits[Y * w + X]) c |= 1 << BRAILLE_BITS[k];
      }
      line += c ? String.fromCharCode(0x2800 + c) : ' ';
    }
    lines.push(line.trimEnd());
  }
  return lines.join('\n');
}
export { bayer };
