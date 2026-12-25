export const MAX_CELLS = 200000;

// How many characters fit a picture. If there would be too many, both sides shrink.
export function grid(width, height, cols, ratio, maxCells = MAX_CELLS) {
  const rowsFor = c => Math.max(1, Math.round((c * height) / width / ratio));
  const rows = rowsFor(cols);
  if (cols * rows <= maxCells) return { cols, rows };
  cols = Math.min(cols, Math.max(1, Math.floor(Math.sqrt((maxCells * width * ratio) / height))));
  return { cols, rows: Math.min(rowsFor(cols), Math.max(1, Math.floor(maxCells / cols))) };
}

// Shrinks (or enlarges) RGBA pixels to w x h by averaging the area under each sample.
// See-through areas show the background colour. Returns RGB floats, 0..255.
export function sample({ data, width, height }, w, h, bg) {
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * height) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * height) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * width) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * width) / w));
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = y0; j < y1; j++) for (let p = (j * width + x0) * 4, k = x0; k < x1; k++, p += 4) {
        const q = data[p + 3];
        r += data[p] * q; g += data[p + 1] * q; b += data[p + 2] * q; a += q;
      }
      const n = (y1 - y0) * (x1 - x0) * 255, o = (y * w + x) * 3;
      out[o] = (r + bg[0] * (n - a)) / n;
      out[o + 1] = (g + bg[1] * (n - a)) / n;
      out[o + 2] = (b + bg[2] * (n - a)) / n;
    }
  }
  return out;
}
