import { EMOJI_COLOURS, resolveStyle } from './styles.js';
import { normalise, rgb } from './options.js';
import { grid, MAX_CELLS, sample } from './sample.js';
import { findBackground, luma, tone } from './tone.js';
import { bayer, brailleText, dither, fineDither, pick } from './pick.js';
import { colours, nearestEmoji } from './colour.js';

// What converting needs to know about fonts. glyphs.js measures the real thing in a browser.
const NO_FONTS = {
  matchShape: () => { throw new Error('The shape style needs a font'); },
  covers: look => look.chars.map((_, i) => i / (look.chars.length - 1)),
  emojiColours: chars => chars.map(c => EMOJI_COLOURS[c] || [200, 200, 200]),
};

// The heart of the tool: RGBA pixels in, characters and colours out. No browser needed.
//   maxPixels  lowers the detail so that characters stay readable at this picture size
//   forText    lays cells out for plain text, where lines are twice as tall as letters
export function convert(image, input, { fonts = NO_FONTS, maxPixels, forText = false } = {}) {
  const options = normalise(input);
  if (!(image.width > 0 && image.height > 0)) throw new RangeError('The picture is empty');
  let look = resolveStyle(options);
  const bitmap = look.kind === 'dither' || look.kind === 'fine';
  if (forText && bitmap) look = { ...look, ratio: 2, sx: 2, sy: 4 };
  else if (forText && look.ratio > 1) look = { ...look, ratio: 2 };

  const fits = maxPixels ? Math.floor(maxPixels / (look.min * Math.round(look.min * look.ratio))) : MAX_CELLS;
  const wanted = Math.max(1, Math.round(options.cols * look.scale));
  const { cols, rows } = grid(image.width, image.height, wanted, look.ratio, Math.min(fits, MAX_CELLS));
  const w = cols * look.sx, h = rows * look.sy;
  const bg = rgb(options.background), light = luma(...bg) > 128;
  const px = sample(image, w, h, bg);
  const grey = tone(px, w, h, options);
  const empty = findBackground(px, w, h, options.cutout);

  // On a dark background bright areas get ink; on a light one dark areas do.
  const flip = light !== options.invert;
  const ink = grey.map((v, i) => (empty[i] ? 0 : flip ? 1 - v : v));

  const result = {
    look, cols, rows, options, light,
    glyph: new Uint16Array(cols * rows),
    level: new Float32Array(cols * rows).fill(1),
    tint: colours({ style: look, px, w, cols, rows, light, options, inkRgb: rgb(options.ink) }),
  };
  const job = { ...result, ink, w, h, match: fonts.matchShape };
  if (bitmap) result.bits = { width: w, height: h, data: (look.kind === 'fine' ? fineDither : dither)(job) };
  else if (look.kind === 'emoji') chooseEmoji(result, px, grey, ink, empty, fonts.emojiColours(look.chars));
  else {
    if (look.kind === 'shade') job.covers = fonts.covers(look);
    pick(job);
  }
  return result;
}

// Emoji bring their own colours, so the ink colour doesn't apply to them.
function chooseEmoji({ look, glyph, level, tint, options }, px, grey, ink, empty, palette) {
  for (let i = 0; i < glyph.length; i++) {
    if (empty[i]) { level[i] = 0; continue; }
    const v = px.subarray(i * 3, i * 3 + 3), l = Math.max(1, luma(...v)) / 255;
    // Mosaics follow the adjusted brightness. Sized emoji show it by size, so match the hue at full brightness.
    const k = look.mosaic ? Math.min(3, (options.invert ? 1 - grey[i] : grey[i]) / l) : 235 / Math.max(...v, 1), c = [...v].map(n => Math.min(255, n * k));
    glyph[i] = look.order ? look.order[i % look.order.length] : nearestEmoji(palette, ...c);
    if (!look.mosaic) level[i] = ink[i];
    tint.data.set([...c, 255], i * 4);
  }
}

const HIDE = { shade: 0.7, repeat: 1 };

// Plain text version. Pass a result made with forText for the right proportions.
export function toText({ look, cols, rows, glyph, level, bits }) {
  if (bits) return brailleText(bits.data, bits.width, bits.height);
  const { kind, chars } = look, lines = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (kind === 'emoji') { // blanks as wide as an emoji
        line += level[i] > (look.mosaic ? 0 : 0.12 + bayer(x, y) * 0.5) ? chars[glyph[i]] : '\u3000';
        continue;
      }
      // Plain text has no opacity, so thin out faded areas instead.
      line += HIDE[kind] && level[i] < bayer(x, y) * HIDE[kind] ? ' ' : chars[glyph[i]];
      if (look.ratio === 1) line += ' '; // square cells: letters are half as wide as a line is tall
    }
    lines.push(line.trimEnd());
  }
  return lines.join('\n');
}
