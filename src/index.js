import { STYLES } from './styles.js';
import { normalise } from './options.js';
import { convert, toText } from './convert.js';
import { getShapeMatcher } from './glyphs.js';
import { paint } from './paint.js';
import { loadPicture, PictureError } from './load.js';
import { PictureCounter, PLANS } from './plans.js';

export { STYLES, PLANS, PictureError, convert, toText, paint };
export { CONTROLS, DEFAULTS } from './options.js';

const PREVIEW_PIXELS = 90000;

// Everything a screen needs: open a picture, change settings, draw, preview, export.
export class PictureTool {
  constructor({ plan = 'free', storage = globalThis.localStorage } = {}) {
    if (!PLANS[plan]) throw new RangeError(`Unknown plan: ${plan}`);
    this.plan = PLANS[plan];
    this.counter = new PictureCounter(this.plan, storage);
    this.options = normalise();
    this.picture = null;
    this.result = null;
    this.saved = false;
    this.opening = 0;
  }

  // Returns false if a newer picture was opened before this one finished loading.
  async open(file) {
    const turn = ++this.opening, picture = await loadPicture(file);
    if (turn !== this.opening) return false;
    this.picture = picture; this.result = null; this.saved = false;
    return true;
  }

  set(changes) {
    this.options = normalise({ ...this.options, ...changes });
    this.result = null;
  }

  convert() {
    if (!this.picture) throw new PictureError('no-picture', 'Open a picture first.');
    return (this.result ||= this.run(this.options));
  }

  run(options) {
    return convert(this.picture.image, options, { matchShape: options.style === 'shape' ? getShapeMatcher() : undefined });
  }

  draw(canvas) { return paint(this.convert(), canvas, this.plan.maxPixels); }

  // Small versions of the open picture in every style, for choosing by eye.
  previews(cols = 48) {
    if (!this.picture) throw new PictureError('no-picture', 'Open a picture first.');
    return STYLES.map(({ id, name }) => ({
      id, name,
      canvas: paint(this.run({ ...this.options, style: id, cols }), document.createElement('canvas'), PREVIEW_PIXELS),
    }));
  }

  get picturesLeft() { return this.counter.left; }

  // A picture counts once, however many times or ways it is exported.
  checkLimit() {
    this.convert();
    if (!this.saved && this.counter.left === 0) {
      throw new PictureError('limit', `You've used all ${this.plan.pictures} pictures for this month.`);
    }
  }
  count() { if (!this.saved) { this.saved = true; this.counter.add(); } }

  fileName(ext) { return `${this.picture.name.replace(/\.[^.]+$/, '')}-${this.options.style}.${ext}`; }

  async exportPng() {
    this.checkLimit();
    const name = this.fileName('png'), canvas = this.draw(document.createElement('canvas'));
    const picture = this.picture;
    const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
    if (!blob) throw new PictureError('export', "The PNG couldn't be made. Try a lower detail setting.");
    if (picture === this.picture) this.count(); else this.counter.add();
    return { name, blob };
  }

  exportText() {
    this.checkLimit();
    const text = toText(this.convert());
    this.count();
    return { name: this.fileName('txt'), text, blob: new Blob([text], { type: 'text/plain;charset=utf-8' }) };
  }
}
