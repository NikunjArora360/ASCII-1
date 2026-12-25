import { GROUPS, STYLES } from './styles.js';
import { normalise } from './options.js';
import { convert, toText } from './convert.js';
import { fonts } from './glyphs.js';
import { paint } from './paint.js';
import { getTemplate, TEMPLATE_GROUPS, TEMPLATES } from './templates.js';
import { loadPicture, PictureError } from './load.js';
import { PictureCounter, PLANS } from './plans.js';

export { STYLES, GROUPS, TEMPLATES, TEMPLATE_GROUPS, PLANS, PictureError, convert, toText, paint };
export { CONTROLS, DEFAULTS, THEMES } from './options.js';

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

  // Starts from a finished look. Keeps the words the user has typed.
  applyTemplate(id) {
    const { word, custom, customMode } = this.options;
    this.options = normalise({ word, custom, customMode, ...getTemplate(id).options });
    this.result = null;
  }

  run(options, maxPixels = this.plan.maxPixels) {
    return convert(this.picture.image, options, { fonts, maxPixels });
  }

  draw(canvas) { return paint(this.convert(), canvas, this.plan.maxPixels); }

  // Small versions of the open picture, for choosing by eye. Pass a group to draw fewer at once.
  previews(group, cols = 48) {
    return STYLES.filter(s => !group || s.group === group)
      .map(({ id, name }) => ({ id, name, canvas: this.preview({ ...this.options, style: id, cols }) }));
  }
  templatePreviews(group, cols = 64) {
    return TEMPLATES.filter(t => !group || t.group === group)
      .map(({ id, name, options }) => ({ id, name, canvas: this.preview({ word: this.options.word, ...options, cols }) }));
  }
  preview(options) {
    if (!this.picture) throw new PictureError('no-picture', 'Open a picture first.');
    return paint(this.run(options, PREVIEW_PIXELS), document.createElement('canvas'), PREVIEW_PIXELS);
  }

  // Everyone can try the custom style. Saving it needs Pro or Studio.
  get canExport() { return this.options.style !== 'custom' || this.plan.custom; }

  get picturesLeft() { return this.counter.left; }

  // A picture counts once, however many times or ways it is exported.
  checkLimit() {
    this.convert();
    if (!this.canExport) throw new PictureError('upgrade', 'Saving your own custom style is part of Pro.');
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
    const text = toText(convert(this.picture.image, this.options, { fonts, forText: true }));
    this.count();
    return { name: this.fileName('txt'), text, blob: new Blob([text], { type: 'text/plain;charset=utf-8' }) };
  }
}
