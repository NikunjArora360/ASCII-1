export const luma = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);

// Average of the (2r+1)-wide box around every sample.
export function blur(src, w, h, r) {
  const pass = (from, to, n, lines, step, jump) => {
    for (let l = 0; l < lines; l++) {
      const o = l * jump, at = i => from[o + Math.min(n - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) {
        to[o + i * step] = sum / (2 * r + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
  };
  const a = new Float32Array(src.length), b = new Float32Array(src.length);
  pass(src, a, w, h, 1, w);
  pass(a, b, h, w, w, 1);
  return b;
}

const smooth = (src, w, h, r) => blur(blur(src, w, h, r), w, h, r);

// Turns colours into brightness, 0..1, prepared for drawing with characters:
// auto levels, balanced midtones, local contrast, sharpening, then the user's settings.
export function tone(px, w, h, { contrast, brightness, clarity, sharpness }) {
  const n = w * h, hist = new Uint32Array(256);
  let grey = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 3) {
    const v = luma(px[p], px[p + 1], px[p + 2]);
    grey[i] = v / 255;
    hist[Math.min(255, Math.floor(v))]++;
  }
  // Ignore the darkest and brightest 1%, so a few stray pixels don't flatten the picture.
  const cut = n * 0.01;
  let lo = 0, hi = 255, mid = 0, sum = hist[0];
  while (lo < 255 && sum <= cut) sum += hist[++lo];
  sum = hist[255];
  while (hi > 0 && sum <= cut) sum += hist[--hi];
  sum = hist[0];
  while (mid < 255 && sum <= n / 2) sum += hist[++mid];
  lo /= 255; hi /= 255; mid /= 255;
  if (hi - lo < 0.3) { // nearly flat picture: don't stretch noise into detail
    lo = Math.min(0.7, Math.max(0, (hi + lo) / 2 - 0.15));
    hi = lo + 0.3;
  }
  // Very dark or very bright pictures: move the midtones part of the way to the centre.
  const m = Math.min(0.95, Math.max(0.05, (mid - lo) / (hi - lo)));
  const gamma = Math.min(1.4, Math.max(0.6, Math.sqrt(Math.log(0.5) / Math.log(m))));
  for (let i = 0; i < n; i++) grey[i] = Math.pow(clamp01((grey[i] - lo) / (hi - lo)), gamma);

  const add = (r, amount) => {
    const soft = smooth(grey, w, h, r);
    grey = grey.map((v, i) => v + (v - soft[i]) * amount);
  };
  if (clarity > 0) add(Math.max(2, Math.round(Math.min(w, h) / 14)), clarity * 0.9);
  if (sharpness > 0) add(1, sharpness * 1.2);

  const gain = Math.pow(3, contrast);
  for (let i = 0; i < n; i++) grey[i] = clamp01((grey[i] - 0.5) * gain + 0.5 + brightness * 0.5);
  return grey;
}

// Finds a plain background by spreading in from the edges over similar colours.
// Returns 1 for background samples. It can't separate a busy background.
export function findBackground(px, w, h, amount) {
  const mask = new Uint8Array(w * h);
  if (!(amount > 0)) return mask;
  const near = (amount * 60) ** 2, far = (30 + amount * 190) ** 2;
  const gap = (a, b) => (px[a * 3] - px[b * 3]) ** 2 + (px[a * 3 + 1] - px[b * 3 + 1]) ** 2 + (px[a * 3 + 2] - px[b * 3 + 2]) ** 2;
  // Start only from edge samples close to the most typical edge colour.
  const edge = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
  const middle = c => edge.map(i => px[i * 3 + c]).sort((a, b) => a - b)[edge.length >> 1];
  const typical = [middle(0), middle(1), middle(2)];
  const away = i => (px[i * 3] - typical[0]) ** 2 + (px[i * 3 + 1] - typical[1]) ** 2 + (px[i * 3 + 2] - typical[2]) ** 2;
  const queue = edge.filter(i => away(i) < far && !mask[i] && (mask[i] = 1));
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % w;
    const visit = j => { if (!mask[j] && gap(i, j) < near && away(j) < far) { mask[j] = 1; queue.push(j); } };
    if (x > 0) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  if (queue.length) dropSpecks(mask, w, h, Math.max(4, w * h * 0.004));
  return mask;
}

// Clears small leftovers that aren't part of the subject.
function dropSpecks(mask, w, h, smallest) {
  const seen = Uint8Array.from(mask);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    const part = [start];
    seen[start] = 1;
    for (let q = 0; q < part.length; q++) {
      const x = part[q] % w, y = (part[q] - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, j = Y * w + X;
        if (X >= 0 && X < w && Y >= 0 && Y < h && !seen[j]) { seen[j] = 1; part.push(j); }
      }
    }
    if (part.length < smallest) for (const i of part) mask[i] = 1;
  }
}
