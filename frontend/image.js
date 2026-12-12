// Image mode (S8): open an image in the browser only (it is never uploaded), fit it to the view, build its rest grid.
import { fitBox, makeGrid } from './lib/warp.mjs';

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
export const MAX_BYTES = 20 * 1024 * 1024;

// Why a file can't be used, or '' when it can (checked before decoding anything).
export function rejectFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a PNG, JPG or SVG image.';
  if (file.size > MAX_BYTES) return 'That image is over 20 MB. Try a smaller one.';
  return '';
}

// An SVG with only a viewBox can report a zero width and/or height. Fall back to the sample's 400×300
// as a pair, so one known side is never combined with a made-up other side (that would stretch it).
export const imageSize = (w, h) => (w > 0 && h > 0 ? [w, h] : [400, 300]);

// src: an object URL or same-origin path. Resolves to { img, box, rest } ready for drawWarped.
export async function loadImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const box = fitBox(...imageSize(img.naturalWidth, img.naturalHeight));
  // Flatten onto white once: drawWarped overlaps triangles by 1 px, so semi-transparent pixels drawn twice
  // would show faint grid lines. Drawn at its on-screen size, so SVGs stay sharp and big photos stay small.
  const flat = Object.assign(document.createElement('canvas'), { width: Math.ceil(box[2]), height: Math.ceil(box[3]) });
  const c = flat.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, flat.width, flat.height);
  c.drawImage(img, 0, 0, flat.width, flat.height);
  return { img: flat, box, rest: makeGrid(...box) };
}
