import { charsFor, getStyle } from './styles.js';
import { normalise, rgb } from './options.js';
import { grid, sample } from './sample.js';
import { luma, tone } from './tone.js';
import { BAYER, pick } from './pick.js';
import { colours } from './colour.js';

// The heart of the tool: RGBA pixels in, characters and colours out. No browser needed.
// matchShape is only needed for the "shape" style (see glyphs.js).
export function convert(image, input, { matchShape } = {}) {
  const options = normalise(input), style = getStyle(options.style);
  if (!(image.width > 0 && image.height > 0)) throw new RangeError('The picture is empty');
  if (style.id === 'shape' && !matchShape) throw new Error('The shape style needs matchShape');

  const { cols, rows } = grid(image.width, image.height, options.cols, style.ratio);
  const w = cols * style.sx, h = rows * style.sy;
  const bg = rgb(options.background), light = luma(...bg) > 128;
  const px = sample(image, w, h, bg);
  const { grey, curve } = tone(px, options);

  // On a dark background bright areas get ink; on a light one dark areas do.
  const ink = light !== options.invert ? grey.map(v => 1 - v) : grey;

  const chars = charsFor(style.id, options.word);
  const glyph = new Uint16Array(cols * rows), level = new Float32Array(cols * rows).fill(1);
  if (style.id !== 'emoji') pick(style, chars, { ink, w, h, cols, rows, glyph, level, match: matchShape });
  const tint = colours({ style, px, w, cols, rows, ink, curve, light, options, bg, inkRgb: rgb(options.ink), glyph });

  return { style: style.id, cols, rows, ratio: style.ratio, chars, glyph, level, tint, options };
}

const THEMED = new Set(['binary', 'matrix', 'word']);

export function toText({ style, cols, rows, chars, glyph, level }) {
  const lines = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      // Plain text has no opacity, so themed styles thin out dark areas instead.
      const hide = THEMED.has(style) && level[i] < 0.1 + 0.9 * BAYER[(y & 3) * 4 + (x & 3)];
      line += hide ? ' ' : chars[glyph[i]];
      if (style === 'dots') line += ' '; // dots use square cells, text cells are tall
    }
    lines.push(line.replace(/ +$/, ''));
  }
  return lines.join('\n');
}
