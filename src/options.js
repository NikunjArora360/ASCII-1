import { getStyle } from './styles.js';

// Every setting, with the limits a control for it should use.
export const CONTROLS = {
  style: { type: 'style', default: 'shape' },
  cols: { type: 'number', min: 20, max: 300, step: 2, default: 140 }, // characters per line
  contrast: { type: 'number', min: -1, max: 1, step: 0.05, default: 0.1 },
  brightness: { type: 'number', min: -1, max: 1, step: 0.05, default: 0 },
  colour: { type: 'choice', values: ['original', 'ink'], default: 'original' },
  ink: { type: 'colour', default: '#ffffff' },
  background: { type: 'colour', default: '#000000' },
  invert: { type: 'boolean', default: false },
  word: { type: 'text', maxLength: 60, default: 'ASCII ' },
};

export const DEFAULTS = Object.freeze(Object.fromEntries(Object.entries(CONTROLS).map(([k, c]) => [k, c.default])));

// Returns a complete, valid set of options. Throws on values that make no sense.
export function normalise(input = {}) {
  const out = {};
  for (const key of Object.keys(input)) if (!CONTROLS[key]) throw new RangeError(`Unknown option: ${key}`);
  for (const [key, c] of Object.entries(CONTROLS)) {
    const v = input[key] === undefined ? c.default : input[key];
    if (c.type === 'style') out[key] = getStyle(v).id;
    else if (c.type === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${key} must be a number`);
      const n = Math.min(c.max, Math.max(c.min, v));
      out[key] = key === 'cols' ? Math.round(n) : n;
    } else if (c.type === 'choice') {
      if (!c.values.includes(v)) throw new RangeError(`${key} must be one of: ${c.values.join(', ')}`);
      out[key] = v;
    } else if (c.type === 'colour') {
      if (!/^#[0-9a-f]{6}$/i.test(v)) throw new RangeError(`${key} must look like #rrggbb`);
      out[key] = v.toLowerCase();
    } else if (c.type === 'boolean') out[key] = Boolean(v);
    else {
      const clean = [...String(v).replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')].slice(0, c.maxLength).join('');
      out[key] = clean.trim() ? clean : c.default;
    }
  }
  return out;
}

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
