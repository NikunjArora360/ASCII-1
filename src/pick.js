import { DOT_SIZES } from './styles.js';

// Chooses a glyph for each cell. "ink" is how much to draw per sample, 0..1.
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const BRAILLE_BITS = [0, 3, 1, 4, 2, 5, 6, 7]; // dot order in Unicode, row by row
const OUTLINE_MIN = 0.28;

// Repeatable "random" number per cell, so the same picture always gives the same result.
export function hash(x, y) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const fromRamp = size => ({ ink, cols, rows, glyph }) => {
  for (let i = 0; i < cols * rows; i++) glyph[i] = Math.min(size - 1, Math.floor(ink[i] * size));
};

// Characters carry no brightness here, so "level" (opacity) does.
const themed = choose => ({ ink, cols, rows, glyph, level }) => {
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (ink[i] < 0.08) continue;
    glyph[i] = 1 + choose(x, y, i);
    level[i] = 0.1 + 0.9 * ink[i];
  }
};

function shape({ ink, w, cols, rows, glyph, match }) {
  const z = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    for (let k = 0; k < 6; k++) z[k] = ink[(y * 3 + (k >> 1)) * w + x * 2 + (k & 1)];
    glyph[y * cols + x] = match(z);
  }
}

function braille({ ink, w, cols, rows, glyph }) {
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let bits = 0;
    for (let k = 0; k < 8; k++) {
      const X = x * 2 + (k & 1), Y = y * 4 + (k >> 1);
      if (ink[Y * w + X] > 0.12 + 0.76 * BAYER[(Y & 3) * 4 + (X & 3)]) bits |= 1 << BRAILLE_BITS[k];
    }
    glyph[y * cols + x] = bits;
  }
}

function half({ ink, cols, rows, glyph }) {
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    glyph[y * cols + x] = (ink[y * 2 * cols + x] > 0.5 ? 1 : 0) + (ink[(y * 2 + 1) * cols + x] > 0.5 ? 2 : 0);
  }
}

// Finds the strongest edge direction in each cell (Sobel gradients, averaged as a tensor).
function outline({ ink, w, h, cols, rows, glyph, level }) {
  const at = (x, y) => ink[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let xx = 0, yy = 0, xy = 0;
    for (let k = 0; k < 8; k++) {
      const X = x * 2 + (k & 1), Y = y * 4 + (k >> 1);
      const a = at(X - 1, Y - 1), b = at(X + 1, Y - 1), c = at(X - 1, Y + 1), d = at(X + 1, Y + 1);
      const gx = b + 2 * at(X + 1, Y) + d - a - 2 * at(X - 1, Y) - c;
      const gy = c + 2 * at(X, Y + 1) + d - a - 2 * at(X, Y - 1) - b;
      xx += gx * gx; yy += gy * gy; xy += gx * gy;
    }
    const strength = Math.sqrt((xx + yy) / 8);
    if (strength < OUTLINE_MIN) continue;
    const i = y * cols + x;
    const angle = (Math.atan2(2 * xy, xx - yy) * 90) / Math.PI; // across the edge, -90..90
    glyph[i] = Math.abs(angle) < 22.5 ? 1 : Math.abs(angle) > 67.5 ? 3 : angle > 0 ? 2 : 4;
    level[i] = Math.min(1, 0.35 + strength * 0.6);
  }
}

export function pick(style, chars, job) {
  const n = chars.length - 1;
  const run = {
    shape, braille, half, outline,
    dots: fromRamp(DOT_SIZES),
    binary: themed((x, y) => hash(x, y) & 1),
    matrix: themed((x, y) => hash(x, y) % n),
    word: themed((x, y, i) => i % n),
  }[style.id] || fromRamp(chars.length);
  run(job);
}
