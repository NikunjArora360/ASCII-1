import { getStyle, PATTERNS, SIZES } from './styles.js';
import { buildShapeTable, shapeMatcher } from './shape.js';

// Glyph masks: one alpha tile per character. Letters come from the font; shapes are drawn here.
const CACHE_SIZE = 60;
const cache = new Map();
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Draws shapes from an inside/outside test, with smooth edges.
function draw(count, w, h, inside) {
  const N = 4;
  return Array.from({ length: count }, (_, i) => {
    const t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let hit = 0;
      for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) if (inside(i, x + (k + 0.5) / N, y + (j + 0.5) / N)) hit++;
      t[y * w + x] = (hit * 255) / (N * N);
    }
    return t;
  });
}

function fromFont(chars, w, h, { family, weight, size, fit }) {
  const c = canvasOf(w * chars.length, h), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `${weight} ${fit ? h : w * size}px ${family}`;
  // Centre capital letters in the cell.
  const cap = g.measureText('H').actualBoundingBoxAscent, base = Math.round((h + cap) / 2);
  const boxes = fit && chars.map(s => {
    const m = g.measureText(s);
    return { left: m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  });
  const k = fit && Math.min(...boxes.map(b => Math.min((w * 0.94) / Math.max(1, b.left + b.right), (h * 0.94) / Math.max(1, b.up + b.down))));
  chars.forEach((s, i) => {
    g.save(); g.beginPath(); g.rect(i * w, 0, w, h); g.clip();
    if (fit) {
      const b = boxes[i];
      g.translate((i + 0.5) * w, h / 2); g.scale(k, k);
      g.fillText(s, (b.left - b.right) / 2, (b.up - b.down) / 2);
    } else g.fillText(s, (i + 0.5) * w, base, w);
    g.restore();
  });
  const { data } = g.getImageData(0, 0, c.width, h);
  return chars.map((_, i) => {
    const t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = data[(y * c.width + i * w + x) * 4 + 3];
    return t;
  });
}

// Printed shapes that grow from nothing (t = 0) to full (t = 1). x, y: distance from the centre, -0.5..0.5.
const GROW = {
  dots: (t, x, y) => Math.hypot(x, y) < Math.sqrt(t) * 0.46,
  // Past half full, neighbouring shapes merge and leave holes, like real print.
  halftone: (t, x, y) => (t < 0.6 ? Math.hypot(x, y) < Math.sqrt(t / Math.PI)
    : Math.hypot(0.5 - Math.abs(x), 0.5 - Math.abs(y)) > Math.sqrt((1 - t) / Math.PI)),
  squares: (t, x, y) => Math.max(Math.abs(x), Math.abs(y)) < Math.sqrt(t) * 0.48,
  diamonds: (t, x, y) => Math.abs(x) + Math.abs(y) < (t < 0.5 ? Math.sqrt(t / 2) : 1 - Math.sqrt((1 - t) / 2)),
  crosses: (t, x, y) => Math.min(Math.abs(x), Math.abs(y)) < (1 - Math.sqrt(1 - t)) / 2 && Math.max(Math.abs(x), Math.abs(y)) < 0.25 + t * 0.25,
  rings: (t, x, y) => Math.hypot(x, y) < 0.47 && Math.hypot(x, y) > 0.47 * (1 - t),
  lines: (t, x, y) => Math.abs(y) < t * 0.48,
  waves: (t, x, y) => Math.abs(y - Math.sin(x * Math.PI * 2) * 0.16) < t * 0.34,
};
const grow = id => (w, h) => {
  const f = GROW[id], unit = id === 'dots' ? w : h; // dots stay round in tall cells
  return draw(SIZES, w, h, (i, x, y) => i > 0 && f(i / (SIZES - 1), x / w - 0.5, (y - h / 2) / unit));
};

const SHAPES = {
  ...Object.fromEntries(Object.keys(GROW).map(id => [id, grow(id)])),
  blocks(w, h) {
    const u = Math.max(1, Math.round(w / 5));
    return draw(5, w, h, (i, x, y) => {
      const a = Math.floor(Math.floor(x) / u) % 2, b = Math.floor(Math.floor(y) / u) % 2;
      return [false, a + b === 0, a === b, a + b !== 0, true][i];
    });
  },
  patterns: (w, h) => PATTERNS.map(({ bits }) => {
    const t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      t[y * w + x] = bits[Math.floor((y * 8) / h) * 8 + Math.floor((x * 8) / w)] * 255;
    }
    return t;
  }),
  // A joined-up line, an ordinary 3, then a 4 and a 0 with their holes filled in.
  heavy(w, h) {
    const line = Math.max(1, Math.round(h * 0.07)), top = h - Math.max(1, Math.round(h * 0.05)) - line;
    const [rule, , four, zero] = draw(4, w, h, (i, x, y) => {
      const u = x / w, v = y / h;
      if (i === 0) return y >= top && y < top + line;
      if (i === 2) return (u > 0.66 && u < 0.84 && v > 0.08 && v < 0.9) || (u > 0.02 && u < 0.98 && v > 0.6 && v < 0.72)
        || (u <= 0.66 && v <= 0.72 && v > 0.08 + (0.66 - u) * 0.9);
      return ((u - 0.5) / 0.49) ** 2 + ((v - 0.5) / 0.46) ** 2 < 1;
    });
    const [three] = fromFont(['3'], w, h, { ...getStyle('poster').font, fit: false, weight: 400, size: 1.5 });
    return [rule, three, four, zero];
  },
};

const MIXED = new Set(['word', 'custom']); // characters depend on what the user typed

export function tilesFor(look, w, h) {
  const { id, chars, font } = look;
  const key = `${id}|${w}|${h}|${MIXED.has(id) ? font.family + chars.join('') : ''}`;
  let tiles = cache.get(key);
  if (!tiles) {
    tiles = SHAPES[id] ? SHAPES[id](w, h) : fromFont(chars, w, h, font);
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value);
    cache.set(key, tiles);
  }
  return tiles;
}

// ---- emoji ----
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export function drawEmoji(g, char, x, y, size, colour = '#888') {
  g.fillStyle = colour; // only used by ordinary letters mixed in with emoji
  g.font = `${size * 0.92}px ${EMOJI_FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // Emoji fonts disagree about size and position, so centre what is really drawn.
  const m = g.measureText(char), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
  const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = Math.min(1, size / Math.max(1, wide, up + down));
  g.save();
  g.translate(x + size / 2, y + size / 2); g.scale(k, k);
  g.fillText(char, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (up - down) / 2);
  g.restore();
}

const measured = new Map();
function emojiColour(char) {
  let c = measured.get(char);
  if (!c) {
    const size = 32, g = canvasOf(size, size).getContext('2d', { willReadFrequently: true });
    drawEmoji(g, char, 0, 0, size);
    const { data } = g.getImageData(0, 0, size, size);
    let r = 0, gr = 0, b = 0, a = 1;
    for (let i = 0; i < data.length; i += 4) {
      const q = data[i + 3];
      r += data[i] * q; gr += data[i + 1] * q; b += data[i + 2] * q; a += q;
    }
    measured.set(char, (c = [r / a, gr / a, b / a]));
  }
  return c;
}

// ---- measurements for convert.js ----
const MEASURE = 24;
let matcher = null;
const coverCache = new Map();

export const fonts = {
  matchShape(zones) {
    if (!matcher) {
      const { set, font, ratio } = getStyle('shape'), h = Math.round(MEASURE * ratio);
      matcher = shapeMatcher(buildShapeTable(fromFont([...set], MEASURE, h, font), MEASURE, h));
    }
    return matcher(zones);
  },
  covers({ chars, font, ratio }) {
    const key = `${font.family}|${ratio}|${chars.join('')}`;
    if (!coverCache.has(key)) {
      if (coverCache.size > 100) coverCache.clear();
      const h = Math.round(MEASURE * ratio);
      coverCache.set(key, fromFont(chars, MEASURE, h, font).map(t => t.reduce((a, b) => a + b, 0) / (t.length * 255)));
    }
    return coverCache.get(key);
  },
  emojiColours: chars => chars.map(emojiColour),
};
