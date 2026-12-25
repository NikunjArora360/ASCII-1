import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, charsFor } from '../src/styles.js';
import { normalise, DEFAULTS } from '../src/options.js';
import { grid, sample } from '../src/sample.js';
import { convert, toText } from '../src/convert.js';
import { buildShapeTable, shapeMatcher } from '../src/shape.js';
import { nearestSquare } from '../src/colour.js';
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
const run = (img, o) => convert(img, { contrast: 0, cols: 40, ...o }, { matchShape: () => 1 });

test('there are 12 styles and each converts a picture', () => {
  assert.equal(STYLES.length, 12);
  for (const s of STYLES) {
    const r = run(gradient, { style: s.id });
    assert.equal(r.cols, 40);
    assert.equal(r.rows, s.ratio === 1 ? 20 : 10, s.id);
    assert.ok(r.glyph.every(g => g < r.chars.length), s.id);
    assert.equal(toText(r).split('\n').length, r.rows);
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

test('braille and half blocks place ink where the picture is bright', () => {
  const left = picture(80, 80, x => (x % 4 < 2 ? 255 : 0));
  assert.match(toText(run(left, { style: 'braille', cols: 20 })), /^[⡇\n]+$/);
  const top = picture(40, 40, (x, y) => (y % 2 ? 0 : 255));
  assert.match(toText(run(top, { style: 'half' })), /^[▀\n]+$/);
});

test('emoji pick the closest colour', () => {
  assert.equal(charsFor('emoji')[nearestSquare(220, 40, 60)], '🟥');
  assert.equal(charsFor('emoji')[nearestSquare(90, 170, 240)], '🟦');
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
  assert.ok([...r.glyph].map(g => r.chars[g]).join('').startsWith('abcabcabc'));
});

test('see-through pixels show the background', () => {
  const px = sample(picture(4, 4, () => [255, 0, 0, 0]), 1, 1, [10, 20, 30]);
  assert.deepEqual([...px].map(Math.round), [10, 20, 30]);
});

test('odd sizes work: single pixel, very wide, very tall', () => {
  for (const [w, h] of [[1, 1], [3000, 2], [2, 3000]]) for (const s of STYLES) {
    const r = run(picture(w, h, () => 128), { style: s.id, cols: 300 });
    assert.ok(r.rows >= 1 && r.cols >= 1 && r.cols * r.rows <= 120000);
  }
  assert.ok(grid(1, 100000, 300, 1).cols >= 1);
});

test('options are checked', () => {
  assert.deepEqual(normalise(), { ...DEFAULTS });
  assert.equal(normalise({ cols: 9999 }).cols, 300);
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
