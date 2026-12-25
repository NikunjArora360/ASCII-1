// Plan rules for pictures, from docs/PLAN.md. custom: may export the custom style.
export const PLANS = {
  free: { pictures: 20, maxPixels: 1280 * 720, custom: false },
  pro: { pictures: Infinity, maxPixels: 1920 * 1080, custom: true },
  studio: { pictures: Infinity, maxPixels: 3840 * 2160, custom: true },
};

const KEY = 'ascii-pictures';
const monthOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

// Counts pictures saved this month. It lives on the user's device, so it can be bypassed.
export class PictureCounter {
  constructor(plan, storage, now = () => new Date()) {
    this.limit = plan.pictures; this.storage = storage; this.now = now;
  }
  get used() {
    try {
      const { month, count } = JSON.parse(this.storage.getItem(KEY));
      return month === monthOf(this.now()) && count > 0 ? count : 0;
    } catch { return 0; }
  }
  get left() { return Math.max(0, this.limit - this.used); }
  add() {
    try { this.storage.setItem(KEY, JSON.stringify({ month: monthOf(this.now()), count: this.used + 1 })); }
    catch { /* storage is full or blocked: don't stop the user from saving */ }
  }
}
