import { charsFor, DOT_SIZES } from './styles.js';
import { buildShapeTable, shapeMatcher } from './shape.js';

// Glyph masks: one alpha tile per character. Letters come from the font. Blocks, dots,
// braille and squares are drawn here, so they look the same on every computer.
export const FONT = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const CACHE_SIZE = 60;
const cache = new Map();
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

function draw(count, w, h, alpha) {
  return Array.from({ length: count }, (_, i) => {
    const t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = clamp01(alpha(i, x + 0.5, y + 0.5)) * 255;
    return t;
  });
}

const SHAPES = {
  blocks(w, h) {
    const u = Math.max(1, Math.round(w / 5));
    return draw(5, w, h, (i, x, y) => {
      const a = Math.floor(x / u) % 2, b = Math.floor(y / u) % 2;
      return Number([false, a + b === 0, a === b, a + b !== 0, true][i]);
    });
  },
  dots: (w, h) => draw(DOT_SIZES, w, h, (i, x, y) =>
    i ? Math.sqrt(i / (DOT_SIZES - 1)) * w * 0.52 - Math.hypot(x - w / 2, y - h / 2) + 0.5 : 0),
  braille(w, h) {
    const bit = [[0, 3], [1, 4], [2, 5], [6, 7]], r = Math.max(0.75, w * 0.19);
    return draw(256, w, h, (i, x, y) => {
      const cx = x < w / 2 ? 0 : 1, cy = Math.floor((y / h) * 4);
      if (!((i >> bit[cy][cx]) & 1)) return 0;
      return r - Math.hypot(x - ((cx + 0.5) * w) / 2, y - ((cy + 0.5) * h) / 4) + 0.5;
    });
  },
  emoji(w, h, n) {
    const r = w * 0.18, inner = w / 2 - Math.max(0.5, w * 0.06) - r;
    const [square] = draw(1, w, h, (_, x, y) =>
      r - Math.hypot(Math.max(0, Math.abs(x - w / 2) - inner), Math.max(0, Math.abs(y - h / 2) - inner)) + 0.5);
    return Array(n).fill(square); // colour alone tells squares apart
  },
};

function fromFont(chars, w, h) {
  const c = document.createElement('canvas');
  c.width = w * chars.length; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `600 ${w / 0.6}px ${FONT}`;
  chars.forEach((s, i) => {
    g.save(); g.beginPath(); g.rect(i * w, 0, w, h); g.clip();
    g.fillText(s, (i + 0.5) * w, h * 0.53, w);
    g.restore();
  });
  const { data } = g.getImageData(0, 0, c.width, h);
  return chars.map((_, i) => {
    const t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = data[(y * c.width + i * w + x) * 4 + 3];
    return t;
  });
}

export function tilesFor(style, chars, w, h) {
  const key = `${style}|${w}|${h}|${style === 'word' ? chars.join('') : ''}`;
  let tiles = cache.get(key);
  if (!tiles) {
    tiles = SHAPES[style] ? SHAPES[style](w, h, chars.length) : fromFont(chars, w, h);
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value);
    cache.set(key, tiles);
  }
  return tiles;
}

let matcher = null;
export function getShapeMatcher() {
  return (matcher ||= shapeMatcher(buildShapeTable(fromFont(charsFor('shape'), 24, 48), 24, 48)));
}
