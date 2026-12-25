import { SQUARES } from './styles.js';

// Colours for the picture: one RGBA pixel per cell, or two (top, bottom) for half blocks.
export function colours({ style, px, w, cols, rows, ink, curve, light, options, bg, inkRgb, glyph }) {
  const { id, sx } = style, half = id === 'half';
  const height = half ? rows * 2 : rows, sy = half ? 1 : style.sy;
  const data = new Uint8ClampedArray(cols * height * 4);
  const adjust = v => (options.invert ? 1 - curve(v / 255) : curve(v / 255)) * 255;

  for (let y = 0; y < height; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < sy; j++) for (let k = 0; k < sx; k++) {
      const p = ((y * sy + j) * w + x * sx + k) * 3;
      r += px[p]; g += px[p + 1]; b += px[p + 2];
    }
    r /= sx * sy; g /= sx * sy; b /= sx * sy;

    if (id === 'emoji') {
      glyph[i] = nearestSquare(adjust(r), adjust(g), adjust(b));
      [, r, g, b] = SQUARES[glyph[i]];
    } else if (options.colour === 'ink') {
      const t = half ? ink[i] : 1;
      r = bg[0] + (inkRgb[0] - bg[0]) * t; g = bg[1] + (inkRgb[1] - bg[1]) * t; b = bg[2] + (inkRgb[2] - bg[2]) * t;
    } else if (half) {
      r = adjust(r); g = adjust(g); b = adjust(b);
    } else {
      // Characters cover only part of a cell, so lift colours on dark and deepen them on light.
      const k = light ? 0.72 : Math.pow(255 / Math.max(r, g, b, 24), 0.6);
      r *= k; g *= k; b *= k;
    }
    data.set([r, g, b, 255], i * 4);
  }
  return { width: cols, height, data };
}

export function nearestSquare(r, g, b) {
  let best = 0, score = Infinity;
  SQUARES.forEach(([, R, G, B], i) => {
    const s = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11;
    if (s < score) { score = s; best = i; }
  });
  return best;
}
