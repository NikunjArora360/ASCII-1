// Opens a picture file and shrinks it to a working size. Files never leave the device.
const WORK_SIDE = 1600;

export class PictureError extends Error {
  constructor(code, message) { super(message); this.name = 'PictureError'; this.code = code; }
}

export async function loadPicture(file) {
  const name = file.name || 'picture';
  if (file.type && !file.type.startsWith('image/')) throw new PictureError('not-a-picture', `${name} isn't a picture.`);
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch {
      throw new PictureError('unreadable', `This browser can't open ${name}. Save it as a JPG or PNG and try again.`);
    }
    // Some SVGs have no size of their own. Phone photos are already turned the right way up.
    return { name, ...toPixels(img, img.naturalWidth || 800, img.naturalHeight || 600, WORK_SIDE) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function toPixels(source, width, height, maxSide) {
  const k = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k));
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, w, h);
  return { image: g.getImageData(0, 0, w, h), originalWidth: width, originalHeight: height };
}
