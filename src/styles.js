// The 12 styles. sx, sy: samples per cell. ratio: cell height / width.
// usesInk: whether the "one colour" setting affects the style.
const style = (id, name, extra = {}) => ({ id, name, sx: 1, sy: 1, ratio: 2, usesInk: true, ...extra });

export const STYLES = [
  style('classic', 'Classic', { ramp: ' .:-=+*#%@' }),
  style('detailed', 'Detailed', { ramp: ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$' }),
  style('blocks', 'Blocks', { ramp: ' ░▒▓█' }),
  style('dots', 'Dots', { ratio: 1 }),
  style('outline', 'Outline', { sx: 2, sy: 4 }),
  style('shape', 'Shape match', { sx: 2, sy: 3 }),
  style('braille', 'Braille', { sx: 2, sy: 4 }),
  style('half', 'Half blocks', { sy: 2 }),
  style('binary', 'Binary'),
  style('matrix', 'Matrix'),
  style('word', 'Your own word'),
  style('emoji', 'Emoji', { ratio: 1, usesInk: false }),
];

const byId = new Map(STYLES.map(s => [s.id, s]));

export function getStyle(id) {
  const s = byId.get(id);
  if (!s) throw new RangeError(`Unknown style: ${id}`);
  return s;
}

export const DOT_SIZES = 16;

// Emoji squares and the colour each one stands for.
export const SQUARES = [
  ['⬛', 34, 34, 38], ['⬜', 236, 238, 242], ['🟥', 221, 46, 68], ['🟧', 244, 144, 12],
  ['🟨', 253, 203, 88], ['🟩', 120, 177, 89], ['🟦', 85, 172, 238], ['🟪', 170, 142, 214], ['🟫', 160, 90, 62],
];

const range = (n, from) => Array.from({ length: n }, (_, i) => String.fromCharCode(from + i));
const FIXED = {
  dots: Array.from({ length: DOT_SIZES }, (_, i) => (i < 2 ? ' ' : i < 6 ? '·' : i < 11 ? '•' : '●')),
  outline: [' ', '|', '/', '-', '\\'],
  shape: range(95, 32),
  braille: range(256, 0x2800),
  half: [' ', '▀', '▄', '█'],
  binary: [' ', '0', '1'],
  matrix: [' ', ...range(45, 0xff71)], // half-width katakana
  emoji: SQUARES.map(s => s[0]),
};

// Characters a style can use. Glyph numbers in a result index into this list.
export function charsFor(id, word) {
  if (id === 'word') return [' ', ...word];
  return FIXED[id] || [...getStyle(id).ramp];
}
