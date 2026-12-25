import { getStyle, split } from './styles.js';

// Every setting, with the limits a control for it should use.
export const CONTROLS = {
  style: { type: 'style', default: 'poster' },
  cols: { type: 'number', min: 20, max: 400, step: 2, default: 140 }, // detail: characters per line
  contrast: { type: 'number', min: -1, max: 1, step: 0.05, default: 0.15 },
  brightness: { type: 'number', min: -1, max: 1, step: 0.05, default: 0 },
  clarity: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 }, // brings out form in flat areas
  sharpness: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 }, // crisper edges
  cutout: { type: 'number', min: 0, max: 1, step: 0.05, default: 0 }, // clears a plain background
  glow: { type: 'number', min: 0, max: 1, step: 0.05, default: 0 }, // dark backgrounds only
  colour: { type: 'choice', values: ['ink', 'original'], default: 'ink' },
  ink: { type: 'colour', default: '#f5f5f2' },
  background: { type: 'colour', default: '#0b0b0d' },
  invert: { type: 'boolean', default: false },
  word: { type: 'text', maxLength: 60, default: 'ASCII ' },
  custom: { type: 'text', maxLength: 60, default: '.oO@' }, // text or emoji for the custom style
  customMode: { type: 'choice', values: ['shade', 'repeat'], default: 'shade' }, // light to heavy, or as typed
};

// Ready-made colour pairs. Use with tool.set(THEMES.sky.options).
const theme = (name, background, ink, extra) => ({ name, options: { colour: 'ink', background, ink, glow: 0, ...extra } });
export const THEMES = {
  night: theme('Night', '#0b0b0d', '#f5f5f2'),
  paper: theme('Paper', '#f3f3f1', '#1c1c1c'),
  sky: theme('Sky', '#3a80d2', '#ffffff'),
  cream: theme('Cream', '#fbf6e9', '#050505'),
  red: theme('Red', '#d92b1c', '#fff3e6'),
  navy: theme('Navy', '#0d1440', '#e6ebff'),
  ice: theme('Ice', '#050b14', '#8fd8ff', { glow: 0.5 }),
  violet: theme('Violet', '#0e0820', '#c6a8ff', { glow: 0.4 }),
  terminal: theme('Terminal', '#03110a', '#4dff9a', { glow: 0.5 }),
  amber: theme('Amber', '#140a02', '#ffb547', { glow: 0.5 }),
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
      const clean = split(String(v).replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')).slice(0, c.maxLength).join('');
      out[key] = clean.trim() ? clean : c.default;
    }
  }
  return out;
}

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
