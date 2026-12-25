import { tilesFor } from './glyphs.js';

const MIN_CELL = 4, MAX_CELL = 40;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Largest character size that keeps the picture within maxPixels.
export function cellWidth({ cols, rows, ratio }, maxPixels) {
  const w = Math.floor(Math.sqrt(maxPixels / (cols * rows * ratio)));
  return Math.min(MAX_CELL, Math.max(MIN_CELL, w));
}

// Draws a converted picture onto a canvas, resizing the canvas to fit.
export function paint(result, canvas, maxPixels) {
  const { style, cols, rows, ratio, chars, glyph, level, tint, options } = result;
  const cw = cellWidth(result, maxPixels), ch = cw * ratio, W = cols * cw, H = rows * ch;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;

  const colour = canvasOf(tint.width, tint.height);
  colour.getContext('2d').putImageData(new ImageData(tint.data, tint.width, tint.height), 0, 0);
  if (style === 'half') { c.drawImage(colour, 0, 0, W, H); return canvas; }

  // Stamp every character as a white mask, tint it, then lay it on the background.
  const tiles = tilesFor(style, chars, cw, ch);
  const mask = canvasOf(W, H), m = mask.getContext('2d');
  const image = m.createImageData(W, H), out = image.data;
  out.fill(255);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, tile = tiles[glyph[i]], a = level[i];
    for (let j = 0, p = 0; j < ch; j++) {
      let q = ((y * ch + j) * W + x * cw) * 4 + 3;
      for (let k = 0; k < cw; k++, q += 4) out[q] = tile[p++] * a;
    }
  }
  m.putImageData(image, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.imageSmoothingEnabled = false;
  m.drawImage(colour, 0, 0, W, H);
  c.fillStyle = options.background;
  c.fillRect(0, 0, W, H);
  c.drawImage(mask, 0, 0);
  return canvas;
}
