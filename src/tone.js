export const luma = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

// Works out brightness per sample (0..1) after auto levels, contrast and brightness.
// Also returns the curve, so colours can be adjusted the same way.
export function tone(px, { contrast, brightness }) {
  const n = px.length / 3, grey = new Float32Array(n), hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 3) {
    const v = luma(px[p], px[p + 1], px[p + 2]);
    grey[i] = v / 255;
    hist[Math.min(255, Math.floor(v))]++;
  }
  // Ignore the darkest and brightest 2%, so a few stray pixels don't flatten the picture.
  const cut = n * 0.02;
  let lo = 0, hi = 255, sum = hist[0];
  while (lo < 255 && sum <= cut) sum += hist[++lo];
  sum = hist[255];
  while (hi > 0 && sum <= cut) sum += hist[--hi];
  lo /= 255; hi /= 255;
  if (hi - lo < 0.3) { // nearly flat picture: don't stretch noise into detail
    lo = Math.min(0.7, Math.max(0, (hi + lo) / 2 - 0.15));
    hi = lo + 0.3;
  }
  const gain = Math.pow(3, contrast) / (hi - lo), mid = (lo + hi) / 2;
  const curve = v => clamp01((v - mid) * gain + 0.5 + brightness * 0.5);
  for (let i = 0; i < n; i++) grey[i] = curve(grey[i]);
  return { grey, curve };
}
