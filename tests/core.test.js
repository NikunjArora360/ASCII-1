import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, PATTERNS, GROUPS, EMOJI_COLOURS } from '../src/styles.js';
import { TEMPLATES, TEMPLATE_GROUPS } from '../src/templates.js';
import { normalise, DEFAULTS } from '../src/options.js';
import { grid, sample } from '../src/sample.js';
import { convert, toText } from '../src/convert.js';
import { buildShapeTable, shapeMatcher } from '../src/shape.js';
import { nearestEmoji } from '../src/colour.js';
import { findBackground } from '../src/tone.js';
import { PictureCounter, PLANS } from '../src/plans.js';

function picture(width, height, colour) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const c = colour(x, y);
    data.set(typeof c === 'number' ? [c, c, c, 255] : c, (y * width + x) * 4);
  }
  return { width, height, data };
}
const gradient = picture(200, 100, x => (x / 199) * 255);
const fonts = {
  matchShape: () => 1,
  covers: l => l.chars.map((_, i) => i / (l.chars.length - 1)),
  emojiColours: c => c.map(x => EMOJI_COLOURS[x] || [200, 200, 200]),
};
const run = (img, o) => convert(img, { contrast: 0, clarity: 0, sharpness: 0, cols: 40, ...o }, { fonts });

test('every style converts a picture', () => {
  assert.equal(new Set(STYLES.map(s => s.id)).size, STYLES.length);
  for (const s of STYLES) {
    const r = run(gradient, { style: s.id }), cols = Math.round(40 * s.scale);
    assert.equal(r.cols, cols);
    assert.equal(r.rows, Math.round(cols / 2 / s.ratio), s.id);
    if (!r.bits) assert.ok(r.glyph.every(g => g < r.look.chars.length), s.id);
    const text = toText(convert(gradient, { style: s.id, cols: 40 }, { fonts, forText: true }));
    if (s.id !== 'outline') assert.ok(text.trim().length > 20, s.id); // a gradient has no edges
    assert.ok(GROUPS[s.group]);
    if (s.group === 'ascii') assert.match(text, /^[\x20-\x7e\n]*$/, `${s.id} is true ASCII`);
  }
});

test('brighter areas get denser characters, and light backgrounds or invert flip that', () => {
  const ends = o => { const { glyph } = run(gradient, { style: 'classic', ...o }); return [glyph[0], glyph[39]]; };
  assert.deepEqual(ends({}), [0, 9]);
  assert.deepEqual(ends({ background: '#ffffff' }), [9, 0]);
  assert.deepEqual(ends({ invert: true }), [9, 0]);
  assert.deepEqual(ends({ background: '#ffffff', invert: true }), [0, 9]);
});

test('outline follows edge direction', () => {
  const main = f => {
    const n = {};
    for (const c of toText(run(picture(160, 160, f), { style: 'outline' })).replace(/\s/g, '')) n[c] = (n[c] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  };
  assert.equal(main(x => (x < 80 ? 0 : 255)), '|');
  assert.equal(main((x, y) => (y < 80 ? 0 : 255)), '-');
  assert.equal(main((x, y) => (x + y < 160 ? 0 : 255)), '/');
  assert.equal(main((x, y) => (x < y ? 0 : 255)), '\\');
});

test('dithering keeps the overall brightness', () => {
  for (const style of ['dither', 'fine']) {
    const { bits } = run(gradient, { style });
    const share = from => {
      let n = 0, all = 0;
      for (let i = 0; i < bits.data.length; i++) if (Math.floor(((i % bits.width) / bits.width) * 4) === from) { n += bits.data[i]; all++; }
      return n / all;
    };
    const q = [0, 1, 2, 3].map(share);
    assert.ok(q[0] < 0.2 && q[3] > 0.8 && q[0] < q[1] && q[1] < q[2] && q[2] < q[3], `${style}: ${q}`);
  }
});

test('patterns run from empty to solid', () => {
  assert.equal(PATTERNS[0].cover, 0);
  assert.equal(PATTERNS.at(-1).cover, 1);
  const r = run(gradient, { style: 'patterns' });
  assert.equal(r.glyph[0], 0);
  assert.equal(r.glyph[r.cols - 1], PATTERNS.length - 1);
});

test('cutout clears a plain background but keeps the subject', () => {
  const box = picture(60, 60, (x, y) => (x > 20 && x < 40 && y > 20 && y < 40 ? [200, 60, 40, 255] : [230, 232, 235, 255]));
  const r = run(box, { style: 'classic', background: '#0b0b0d', cutout: 0.4, cols: 60 });
  assert.equal(r.glyph[0], 0);
  assert.notEqual(run(box, { style: 'classic', cols: 60 }).glyph[0], 0);
  const mask = findBackground(Float32Array.from([...box.data].filter((_, i) => i % 4 < 3)), 60, 60, 0.4);
  assert.equal(mask[30 * 60 + 30], 0);
  const speck = picture(60, 60, (x, y) => (x === 5 && y === 5 ? 0 : 230));
  assert.ok(findBackground(Float32Array.from([...speck.data].filter((_, i) => i % 4 < 3)), 60, 60, 0.4).every(v => v === 1));
});

test('emoji pick the closest colour', () => {
  const keys = Object.keys(EMOJI_COLOURS), palette = Object.values(EMOJI_COLOURS);
  assert.equal(keys[nearestEmoji(palette, 220, 40, 60)], '🟥');
  assert.equal(keys[nearestEmoji(palette, 90, 170, 240)], '🟦');
});

test('shape match prefers a glyph with ink in the same place', () => {
  // Three 2x3 glyphs: empty, top half, bottom half.
  const match = shapeMatcher(buildShapeTable([[0, 0, 0, 0, 0, 0], [9, 9, 0, 0, 0, 0], [0, 0, 0, 0, 9, 9]], 2, 3));
  assert.equal(match([0, 0, 0, 0, 0, 0]), 0);
  assert.equal(match([1, 1, 0, 0, 0, 0]), 1);
  assert.equal(match([0, 0, 0.1, 0, 1, 0.9]), 2);
});

test('word style repeats the word in order', () => {
  const r = run(picture(40, 4, () => 255), { style: 'word', word: 'abc', brightness: 1 });
  assert.ok([...r.glyph].map(g => r.look.chars[g]).join('').startsWith('abcabcabc'));
});

test('see-through pixels show the background', () => {
  const px = sample(picture(4, 4, () => [255, 0, 0, 0]), 1, 1, [10, 20, 30]);
  assert.deepEqual([...px].map(Math.round), [10, 20, 30]);
});

test('odd sizes work: single pixel, very wide, very tall', () => {
  for (const [w, h] of [[1, 1], [3000, 2], [2, 3000]]) for (const s of STYLES) {
    const r = run(picture(w, h, () => 128), { style: s.id, cols: 400 });
    assert.ok(r.rows >= 1 && r.cols >= 1 && r.cols * r.rows <= 200000);
  }
  assert.ok(grid(1, 100000, 300, 1).cols >= 1);
});

test('options are checked', () => {
  assert.deepEqual(normalise(), { ...DEFAULTS });
  assert.equal(normalise({ cols: 9999 }).cols, 400);
  assert.equal(normalise({ word: ' \n ' }).word, DEFAULTS.word);
  assert.equal(normalise({ word: 'a\nb' }).word, 'a b');
  assert.throws(() => normalise({ style: 'nope' }), /Unknown style/);
  assert.throws(() => normalise({ ink: 'red' }), /#rrggbb/);
  assert.throws(() => normalise({ cols: NaN }), /number/);
  assert.throws(() => normalise({ colr: 1 }), /Unknown option/);
});

test('free plan counts 20 pictures and resets each month', () => {
  const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  let now = new Date(2026, 0, 15);
  const c = new PictureCounter(PLANS.free, storage, () => now);
  for (let i = 0; i < 20; i++) c.add();
  assert.equal(c.left, 0);
  now = new Date(2026, 1, 1);
  assert.equal(c.left, 20);
  assert.equal(new PictureCounter(PLANS.pro, storage, () => now).left, Infinity);
});

test('custom style takes letters, words and emoji', () => {
  const custom = (text, customMode = 'shade') => run(gradient, { style: 'custom', custom: text, customMode });
  assert.deepEqual(custom('abca').look.chars, [' ', 'a', 'b', 'c']);
  assert.equal(custom('hey', 'repeat').look.kind, 'repeat');
  const one = custom('A'); // a single letter still shows the picture, by fading
  assert.ok(one.level[8] < one.level[35]);
  const e = custom('👩‍🚀❤️🇮🇳');
  assert.equal(e.look.kind, 'emoji');
  assert.deepEqual(e.look.chars, ['👩‍🚀', '❤️', '🇮🇳']);
  const r = custom('🔥💧', 'repeat');
  assert.deepEqual([...r.glyph.slice(0, 4)], [0, 1, 0, 1]);
  assert.equal(custom('漢字').look.ratio, 1);
});

test('templates are valid and grouped', () => {
  assert.equal(new Set(TEMPLATES.map(t => t.id)).size, TEMPLATES.length);
  for (const t of TEMPLATES) {
    assert.ok(TEMPLATE_GROUPS.includes(t.group), t.id);
    assert.equal(normalise(t.options).cols, t.options.cols, t.id);
  }
});
