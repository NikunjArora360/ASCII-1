// One RGBA pixel per cell: the colour its character is drawn in.
export function colours({ style, px, w, cols, rows, light, options, inkRgb }) {
  const { sx, sy } = style, data = new Uint8ClampedArray(cols * rows * 4);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let [r, g, b] = inkRgb;
    if (options.colour === 'original') {
      r = g = b = 0;
      for (let j = 0; j < sy; j++) for (let k = 0; k < sx; k++) {
        const p = ((y * sy + j) * w + x * sx + k) * 3;
        r += px[p]; g += px[p + 1]; b += px[p + 2];
      }
      // Characters cover only part of a cell, so lift colours on dark and deepen them on light.
      const n = sx * sy, k = light ? 0.72 : Math.pow(255 / Math.max(r / n, g / n, b / n, 24), 0.6);
      r *= k / n; g *= k / n; b *= k / n;
    }
    data.set([r, g, b, 255], (y * cols + x) * 4);
  }
  return { width: cols, height: rows, data };
}

// Closest emoji by colour. Differences in brightness matter a little more than in hue.
// palette: one [r, g, b] per emoji.
export function nearestEmoji(palette, r, g, b) {
  let best = 0, score = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i], dr = r - p[0], dg = g - p[1], db = b - p[2];
    const s = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 + 0.4 * (dr * 0.3 + dg * 0.59 + db * 0.11) ** 2;
    if (s < score) { score = s; best = i; }
  }
  return best;
}
