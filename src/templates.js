import { THEMES } from './options.js';

// Finished looks: a style, colours and settings that work well together.
// Use with tool.applyTemplate(id). Anything can still be changed afterwards.
export const TEMPLATE_GROUPS = ['Poster', 'Screen', 'Print', 'Letters', 'Playful'];

const t = (group, id, name, theme, options) => ({ id, name, group, options: { ...THEMES[theme].options, ...options } });

export const TEMPLATES = [
  t('Poster', 'open-sky', 'Open sky', 'sky', { style: 'poster', cols: 96, cutout: 0.35 }),
  t('Poster', 'newsprint', 'Newsprint', 'paper', { style: 'poster', cols: 110, contrast: 0.25 }),
  t('Poster', 'big-type', 'Big type', 'cream', { style: 'heavy', cols: 116, contrast: 0.45 }),
  t('Poster', 'red-alert', 'Red alert', 'red', { style: 'heavy', cols: 90, contrast: 0.4 }),
  t('Poster', 'night-poster', 'Night poster', 'night', { style: 'poster', cols: 130 }),
  t('Poster', 'constellation', 'Constellation', 'navy', { style: 'stars', cols: 130, contrast: 0.3 }),

  t('Screen', 'terminal', 'Terminal', 'terminal', { style: 'classic', cols: 150 }),
  t('Screen', 'matrix', 'Matrix', 'terminal', { style: 'matrix', cols: 150, contrast: 0.3, glow: 0.7 }),
  t('Screen', 'binary-glow', 'Binary glow', 'ice', { style: 'binary', cols: 170, contrast: 0.25, glow: 0.6 }),
  t('Screen', 'amber-monitor', 'Amber monitor', 'amber', { style: 'detailed', cols: 160 }),
  t('Screen', 'hacker', 'Hacker', 'terminal', { style: 'hex', cols: 160, contrast: 0.2 }),
  t('Screen', 'source-code', 'Source code', 'violet', { style: 'code', cols: 160 }),
  t('Screen', 'full-colour', 'Full colour', 'night', { style: 'shape', cols: 180, colour: 'original' }),

  t('Print', 'weave', 'Weave', 'paper', { style: 'dither', cols: 96, clarity: 0.3 }),
  t('Print', 'old-computer', 'Old computer', 'paper', { style: 'fine', cols: 110, contrast: 0.1 }),
  t('Print', 'tiles', 'Tiles', 'paper', { style: 'patterns', cols: 150, contrast: 0.2 }),
  t('Print', 'newspaper-dots', 'Newspaper dots', 'cream', { style: 'halftone', cols: 130 }),
  t('Print', 'lit-dots', 'Lit dots', 'night', { style: 'dots', cols: 130, contrast: 0.25 }),
  t('Print', 'engraving', 'Engraving', 'cream', { style: 'lines', cols: 200, clarity: 0.7 }),
  t('Print', 'ripple', 'Ripple', 'navy', { style: 'waves', cols: 160 }),

  t('Letters', 'typed-page', 'Typed page', 'paper', { style: 'typewriter', cols: 170, contrast: 0.25 }),
  t('Letters', 'by-numbers', 'By numbers', 'night', { style: 'numbers', cols: 170, contrast: 0.2 }),
  t('Letters', 'line-drawing', 'Line drawing', 'paper', { style: 'outline', cols: 140 }),
  t('Letters', 'kanji-ink', 'Kanji ink', 'cream', { style: 'kanji', cols: 140, contrast: 0.25 }),
  t('Letters', 'signature', 'Signature', 'night', { style: 'word', cols: 170, contrast: 0.2 }),

  t('Playful', 'emoji-mosaic', 'Emoji mosaic', 'night', { style: 'emoji', cols: 150 }),
  t('Playful', 'pixel-art', 'Pixel art', 'night', { style: 'pixels', cols: 90 }),
  t('Playful', 'love', 'Love', 'night', { style: 'hearts', cols: 130 }),
  t('Playful', 'fruit-salad', 'Fruit salad', 'paper', { style: 'fruit', cols: 130 }),
  t('Playful', 'moonlight', 'Moonlight', 'navy', { style: 'space', cols: 130 }),
];

export function getTemplate(id) {
  const found = TEMPLATES.find(x => x.id === id);
  if (!found) throw new RangeError(`Unknown template: ${id}`);
  return found;
}
