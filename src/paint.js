import { drawEmoji, tilesFor } from './glyphs.js';

const MAX_CELL = 96;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Largest cell that keeps the picture within maxPixels, in whole pixels so edges stay crisp.
export function cellSize({ look, cols, rows }, maxPixels) {
  const { min, step, ratio } = look;
  let w = Math.floor(Math.sqrt(maxPixels / (cols * rows * ratio)) / step) * step;
  w = Math.min(MAX_CELL, Math.max(min, w));
  // Rounding the height up can go slightly over the limit.
  while (w - step >= min && cols * w * rows * Math.round(w * ratio) > maxPixels) w -= step;
  return { w, h: Math.round(w * ratio) };
}

// Draws a converted picture onto a canvas, resizing the canvas to fit.
export function paint(result, canvas, maxPixels) {
  const { look, cols, rows, tint, bits, options, light } = result;
  const { w: cw, h: ch } = cellSize(result, maxPixels), W = cols * cw, H = rows * ch;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = options.background;
  c.fillRect(0, 0, W, H);

  if (look.kind === 'emoji') emoji(c, result, cw);
  else {
    // Make a white mask of all the ink, tint it, then lay it on the background.
    const mask = canvasOf(W, H), m = mask.getContext('2d');
    m.imageSmoothingEnabled = false;
    if (bits) m.drawImage(bitmap(bits), 0, 0, W, H);
    else m.putImageData(stamp(result, m.createImageData(W, H), cw, ch), 0, 0);
    m.globalCompositeOperation = 'source-in';
    const colour = canvasOf(tint.width, tint.height);
    colour.getContext('2d').putImageData(new ImageData(tint.data, tint.width, tint.height), 0, 0);
    m.drawImage(colour, 0, 0, W, H);
    c.drawImage(mask, 0, 0);
    if (options.glow > 0 && !light) glow(c, mask, W, H, options.glow, cw);
  }
  return canvas;
}

function bitmap({ width, height, data }) {
  const c = canvasOf(width, height), g = c.getContext('2d'), image = g.createImageData(width, height);
  image.data.fill(255);
  for (let i = 0; i < data.length; i++) image.data[i * 4 + 3] = data[i] * 255;
  g.putImageData(image, 0, 0);
  return c;
}

function stamp({ look, cols, rows, glyph, level }, image, cw, ch) {
  const tiles = tilesFor(look, cw, ch), out = image.data, W = cols * cw;
  out.fill(255);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, tile = tiles[glyph[i]], a = level[i];
    for (let j = 0, p = 0; j < ch; j++) {
      let q = ((y * ch + j) * W + x * cw) * 4 + 3;
      for (let k = 0; k < cw; k++, q += 4) out[q] = tile[p++] * a;
    }
  }
  return image;
}

// Soft light around bright characters: shrink the ink, then stretch it back over the picture.
function glow(c, mask, W, H, amount, cw) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingQuality = 'high';
  for (const spread of [cw * 0.8, cw * 3]) {
    const s = canvasOf(Math.max(1, Math.round(W / spread)), Math.max(1, Math.round(H / spread)));
    const g = s.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(mask, 0, 0, s.width, s.height);
    c.globalAlpha = amount * 0.6;
    c.drawImage(s, 0, 0, W, H);
  }
  c.restore();
}

const STEPS = 12; // sizes a sized emoji can have

function emoji(c, { look, cols, rows, glyph, level, tint, options }, cw) {
  const used = new Map();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, size = look.mosaic ? (level[i] ? STEPS : 0) : Math.round(level[i] * STEPS);
    if (!size) continue;
    const key = glyph[i] * 100 + size;
    let tile = used.get(key);
    if (!tile) {
      tile = canvasOf(cw, cw);
      const s = look.mosaic ? cw : cw * (0.2 + 0.8 * Math.sqrt(size / STEPS));
      drawEmoji(tile.getContext('2d'), look.chars[glyph[i]], (cw - s) / 2, (cw - s) / 2, s, options.ink);
      used.set(key, tile);
    }
    if (look.mosaic) { // fill the gaps with a deeper shade of the picture's own colour
      c.fillStyle = `rgb(${[0, 1, 2].map(k => Math.round(tint.data[i * 4 + k] * 0.7)).join(',')})`;
      c.fillRect(x * cw, y * cw, cw, cw);
    }
    c.drawImage(tile, x * cw, y * cw);
  }
}
