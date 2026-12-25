// Every style, in groups. A style's "kind" says how cells are filled:
//   ramp      characters from light to heavy, in equal steps
//   shade     characters measured by darkness, then faded to the exact tone
//   repeat    text repeated in reading order, faded to the exact tone
//   size      a printed shape that grows with the tone
//   emoji     emoji matched by colour. mosaic fills the picture; otherwise size shows the tone
//   shape, outline, patterns, dither, fine: see pick.js
// Layout: sx, sy = samples per cell. ratio = cell height / width. scale = cells across
// compared with the "cols" setting. min = smallest readable cell in pixels, step = cell size step.
const SANS = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif';
const MONO = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace';
const mono = { family: MONO, weight: 700, size: 1.667 };
const sans = { family: SANS, weight: 700, size: 1.02 };
// fit: enlarge and centre the characters so that they fill the cell.
const fitted = { family: `${SANS}, "Segoe UI Symbol", "Apple Symbols", "DejaVu Sans"`, weight: 700, fit: true };
const wide = { family: `${SANS}, "Segoe UI Symbol", "Apple Symbols", "DejaVu Sans"`, weight: 700, size: 1.05 };

export const GROUPS = {
  ascii: { name: 'ASCII', note: 'Keyboard characters only' },
  symbols: { name: 'Symbols', note: 'Letters and signs from around the world' },
  print: { name: 'Print', note: 'Dots, lines and dither, like a printed poster' },
  emoji: { name: 'Emoji', note: 'Pictures made of emoji' },
  custom: { name: 'Custom', note: 'Your own text or emoji' },
};

const make = (group, id, name, kind, extra) => ({
  id, name, group, kind, sx: 1, sy: 1, ratio: 1.6, scale: 1, min: 5, step: 1, font: mono, ...extra,
});
const ascii = (...a) => make('ascii', ...a);
const symbols = (id, name, set, extra) => make('symbols', id, name, 'shade', { set, ratio: 1, scale: 0.8, min: 7, font: wide, mix: 0.3, ...extra });
const print = (...a) => make('print', ...a);
const emoji = (id, name, list, extra) => make('emoji', id, name, 'emoji', { list: [...new Intl.Segmenter().segment(list)].map(s => s.segment), ratio: 1, scale: 0.55, min: 9, ...extra });

const range = (n, from) => Array.from({ length: n }, (_, i) => String.fromCharCode(from + i)).join('');
const SQUARE_EMOJI = '⬛⬜🟥🟧🟨🟩🟦🟪🟫';

export const STYLES = [
  ascii('poster', 'Poster', 'ramp', { ratio: 1, font: sans, set: ' .:+?S%#@' }),
  ascii('heavy', 'Heavy', 'ramp', { ratio: 1.4, set: '_340' }),
  ascii('classic', 'Classic', 'ramp', { set: ' .:-=+*#%@' }),
  ascii('detailed', 'Detailed', 'shade', { mix: 0, set: '.\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$' }),
  ascii('shape', 'Shape match', 'shape', { sx: 2, sy: 3, ratio: 1.7, set: range(95, 32) }),
  ascii('outline', 'Outline', 'outline', { sx: 2, sy: 3, set: ' |/-\\' }),
  ascii('minimal', 'Minimal', 'ramp', { ratio: 1, font: fitted, set: ' .:+' }),
  ascii('stars', 'Stars', 'ramp', { ratio: 1, scale: 0.8, font: fitted, set: ' .+*' }),
  ascii('dashes', 'Dashes', 'ramp', { ratio: 1.4, set: ' .-~=#' }),
  ascii('slashes', 'Slashes', 'ramp', { ratio: 1.4, set: ' ./|X#' }),
  ascii('numbers', 'Numbers', 'shade', { set: '0123456789' }),
  ascii('binary', 'Binary', 'shade', { set: '01', mix: 1 }),
  ascii('hex', 'Hex', 'shade', { set: '0123456789ABCDEF', mix: 0.4 }),
  ascii('letters', 'Letters', 'shade', { set: range(26, 65), mix: 0.35 }),
  ascii('typewriter', 'Typewriter', 'shade', { set: range(26, 97), mix: 0.3, font: { ...mono, family: '"Courier New", Courier, "Liberation Mono", monospace' } }),
  ascii('code', 'Code', 'shade', { set: '.;:=/<>(){}[]$%&#@', mix: 0.12 }),
  ascii('brackets', 'Brackets', 'shade', { set: '(){}[]<>', mix: 0.5 }),
  ascii('money', 'Money', 'shade', { set: '$%.', mix: 0 }),
  ascii('dna', 'DNA', 'shade', { set: 'ACGT', mix: 1 }),
  ascii('word', 'Your own word', 'repeat', {}),

  symbols('matrix', 'Matrix', range(45, 0xff71), { ratio: 1.6, scale: 1, min: 5, font: mono, mix: 0.6 }),
  symbols('kanji', 'Kanji', '一二三人大小山川日月火水木金土空雨花風夢龍', { font: fitted }),
  symbols('greek', 'Greek', 'ΓΔΘΛΞΠΣΦΨΩαβγδεζηθλμξπσφψω', { ratio: 1.4, font: { ...wide, size: 1.4 } }),
  symbols('cyrillic', 'Cyrillic', 'БГДЖЗИЛПФЦЧШЩЭЮЯ', { ratio: 1.2, font: { ...wide, size: 1.2 } }),
  symbols('cards', 'Cards', '♠♥♦♣', { font: fitted, mix: 1 }),
  symbols('chess', 'Chess', '♔♕♖♗♘♙♚♛♜♝♞♟', { font: fitted, mix: 0.3 }),
  make('symbols', 'blocks', 'Blocks', 'ramp', { set: ' ░▒▓█' }),

  print('dither', 'Dither', 'dither', { sx: 2, sy: 2, ratio: 1, min: 2, step: 2 }),
  print('fine', 'Fine dither', 'fine', { sx: 4, sy: 4, ratio: 1, min: 4, step: 4 }),
  print('patterns', 'Patterns', 'patterns', { ratio: 1, scale: 0.5, min: 8, step: 8 }),
  print('dots', 'Dots', 'size', { ratio: 1.4 }),
  print('halftone', 'Halftone', 'size', { ratio: 1 }),
  print('squares', 'Squares', 'size', { ratio: 1 }),
  print('diamonds', 'Diamonds', 'size', { ratio: 1 }),
  print('crosses', 'Crosses', 'size', { ratio: 1, min: 6 }),
  print('rings', 'Rings', 'size', { ratio: 1, scale: 0.7, min: 8 }),
  print('lines', 'Lines', 'size', { ratio: 1.6 }),
  print('waves', 'Waves', 'size', { ratio: 1, scale: 0.7, min: 7 }),

  emoji('emoji', 'All emoji', SQUARE_EMOJI + '🔴🟠🟡🟢🔵🟣🟤⚫⚪🍎🍊🍋🍏🍇🍓🍒🍑🍌🍉🥝🥥🥑🍆🥔🥕🌽🌹🌸🌻🌲🌳🌿🍀🍁🍂🍄🌍🌑🌕🌊🔥💧💙💚💛🧡💜🖤🤍🤎💗🐷🐸🐻🐼🐨🦊🦁🐯🐵🐘🐳🐙🦀🦋🐞🍞🧀🥩🍫🍪🍩🎃👽💀👻🤖🎱🏀⚾🎾🌋🗿📘📗📕📙📓💎🌌🌃🐚', { mosaic: true }),
  emoji('pixels', 'Pixels', SQUARE_EMOJI, { mosaic: true, scale: 0.8, min: 6 }),
  emoji('hearts', 'Hearts', '🧡💛💚💙💜🖤🤍🤎💗'),
  emoji('fruit', 'Fruit', '🍎🍊🍋🍏🍇🍓🍑🍌🍉🥝🥥🍒'),
  emoji('animals', 'Animals', '🐷🐸🐻🐼🐨🦊🦁🐯🐵🐘🐳🐙🐤🐰'),
  emoji('nature', 'Nature', '🌹🌸🌻🌲🌿🍁🍂🌊🔥🌕🌑🌍🍄'),
  emoji('space', 'Space', '🌑🌒🌓🌔🌕🌍🌟🪐🚀☄️'),
  emoji('faces', 'Faces', '😀😍😎🥶🥵🤢😈👽💀👻🤖🤡'),

  make('custom', 'custom', 'Custom', 'shade', { mix: 0, ratio: 1.4 }),
];

const byId = new Map(STYLES.map(s => [s.id, s]));

export function getStyle(id) {
  const s = byId.get(id);
  if (!s) throw new RangeError(`Unknown style: ${id}`);
  return s;
}

const segmenter = new Intl.Segmenter();
export const split = text => [...segmenter.segment(text)].map(s => s.segment);
const isEmoji = s => /\p{Emoji_Presentation}|\p{Regional_Indicator}|\ufe0f|\u20e3/u.test(s);

// Fills in what a style needs for these options. Custom text turns into characters,
// repeated text, or emoji, depending on what was typed and the customMode option.
export function resolveStyle({ style, word, custom, customMode }) {
  const s = getStyle(style);
  if (s.kind === 'repeat') return { ...s, chars: [' ', ...split(word)] };
  if (s.kind === 'emoji') return { ...s, chars: s.list };
  if (s.kind === 'size') return { ...s, chars: SIZE_CHARS };
  if (s.kind === 'patterns') return { ...s, chars: PATTERN_CHARS };
  if (style !== 'custom') return { ...s, chars: s.kind === 'shade' ? [' ', ...split(s.set)] : split(s.set || '') };

  const typed = split(custom), unique = [...new Set(typed.filter(c => c.trim()))];
  if (unique.some(isEmoji)) return { ...getStyle('hearts'), id: 'custom', chars: unique, order: customMode === 'repeat' ? typed.filter(c => c.trim()).map(c => unique.indexOf(c)) : null };
  // Letters wider than keyboard characters (kanji, symbols) need square cells.
  const square = unique.some(c => c.codePointAt(0) > 0x24f);
  const look = { ...s, ...(square ? { ratio: 1, scale: 0.8, min: 7, font: fitted } : {}) };
  return customMode === 'repeat' ? { ...look, kind: 'repeat', chars: [' ', ...typed] } : { ...look, chars: [' ', ...unique] };
}

export const SIZES = 24;
const SIZE_CHARS = Array.from({ length: SIZES }, (_, i) => (i < 2 ? ' ' : i < 9 ? '·' : i < 17 ? '•' : '●'));

// ---- Patterns: 8x8 tiles, sorted from empty to solid ----
const far = (x, y) => Math.abs(x - 3.5) + Math.abs(y - 3.5);
const MOTIFS = [
  () => false,
  (x, y) => x === 0 && y === 0,
  (x, y) => x % 4 === 0 && y % 4 === 0,
  (x, y) => (x === 3 && y > 0 && y < 6) || (y === 3 && x > 0 && x < 6),
  (x, y) => (x % 4 === 0 && y % 4 === 0) || (x % 4 === 2 && y % 4 === 2),
  (x, y) => x === y || x + y === 7,
  (x, y) => x % 2 === 0 && y % 2 === 0,
  (x, y) => far(x, y) === 4 || far(x, y) === 1,
  (x, y) => (x + y) % 4 === 0 || (x - y + 8) % 4 === 0,
  (x, y) => x === 0 || y === 0 || (x > 2 && x < 6 && y > 2 && y < 6),
  (x, y) => far(x, y) % 4 < 2,
  (x, y) => (x + y) % 2 === 0,
  (x, y) => (x % 4 < 2) !== (y % 4 < 2),
];
export const PATTERNS = MOTIFS.flatMap(f => [f, (x, y) => !f(x, y)])
  .map(f => {
    const bits = Array.from({ length: 64 }, (_, i) => (f(i % 8, i >> 3) ? 1 : 0));
    return { bits, cover: bits.reduce((a, b) => a + b) / 64 };
  })
  .sort((a, b) => a.cover - b.cover);
const PATTERN_CHARS = PATTERNS.map(p => ' ░▒▓█'[Math.round(p.cover * 4)]);

// Stand-in colours for when no emoji font can be measured.
export const EMOJI_COLOURS = {
  '⬛': [34, 34, 38], '⬜': [236, 238, 242], '🟥': [221, 46, 68], '🟧': [244, 144, 12], '🟨': [253, 203, 88],
  '🟩': [120, 177, 89], '🟦': [85, 172, 238], '🟪': [170, 142, 214], '🟫': [160, 90, 62],
};
