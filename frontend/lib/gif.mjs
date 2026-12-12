// Dependency-free GIF89a encoder for the browser and Node (S6).
// encodeGif(frames, {width, height, delayCs, loop}) -> Uint8Array
// frames: RGBA buffers (Uint8ClampedArray / Uint8Array) of length width*height*4, like ImageData.data.

// Standalone quantize and paletteColor retain their original index format.
// Fixed 3-3-2 palette: 8 levels of red and green, 4 of blue. White maps to index 255 exactly.
const PALETTE = new Uint8Array(768);
for (let i = 0; i < 256; i++) {
  PALETTE[i * 3] = Math.round(((i >> 5) & 7) * 255 / 7);
  PALETTE[i * 3 + 1] = Math.round(((i >> 2) & 7) * 255 / 7);
  PALETTE[i * 3 + 2] = Math.round((i & 3) * 255 / 3);
}
export const paletteColor = (i) => [PALETTE[i * 3], PALETTE[i * 3 + 1], PALETTE[i * 3 + 2]];

// Nearest level per channel (rounding, not truncation), composited over white for transparent pixels.
export function quantize(rgba, n) {
  const out = new Uint8Array(n);
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    const a = rgba[i + 3] / 255, w = 255 * (1 - a);
    const r = rgba[i] * a + w, g = rgba[i + 1] * a + w, b = rgba[i + 2] * a + w;
    out[p] = (Math.round(r * 7 / 255) << 5) | (Math.round(g * 7 / 255) << 2) | Math.round(b * 3 / 255);
  }
  return out;
}

// One global palette keeps a colour stable as it moves between frames.
// Keep full RGB precision for artwork and gradients. For photos with many
// distinct colours, cap the histogram at 32K bins and retain their mean RGB.
function rgbAt(data, i) {
  const alpha = data[i + 3];
  if (alpha === 255) return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  const white = 255 - alpha;
  return (Math.round(data[i] * alpha / 255 + white) << 16) |
    (Math.round(data[i + 1] * alpha / 255 + white) << 8) |
    Math.round(data[i + 2] * alpha / 255 + white);
}

function histogram(frames) {
  let bins = new Map(), mask = 0xffffff;
  function add(rgb, count) {
    const key = rgb & mask;
    let bin = bins.get(key);
    if (!bin) {
      bin = {rgb: [0, 0, 0], count: 0};
      bins.set(key, bin);
    }
    bin.count += count;
    bin.rgb[0] += (rgb >> 16) * count;
    bin.rgb[1] += ((rgb >> 8) & 255) * count;
    bin.rgb[2] += (rgb & 255) * count;
  }
  for (const frame of frames) {
    for (let i = 0; i < frame.length; i += 4) {
      const rgb = rgbAt(frame, i);
      if (rgb === 0xffffff) continue;
      add(rgb, 1);
      if (bins.size > 32768) {
        const exact = bins;
        bins = new Map();
        mask = 0xf8f8f8;
        for (const [colour, bin] of exact) add(colour, bin.count);
      }
    }
  }
  for (const bin of bins.values()) {
    bin.rgb = bin.rgb.map(sum => sum / bin.count);
  }
  return {bins, mask};
}

function colourBox(colours) {
  const low = [255, 255, 255], high = [0, 0, 0], sum = [0, 0, 0];
  let count = 0;
  for (const bin of colours) {
    count += bin.count;
    for (let c = 0; c < 3; c++) {
      low[c] = Math.min(low[c], bin.rgb[c]);
      high[c] = Math.max(high[c], bin.rgb[c]);
      sum[c] += bin.rgb[c] * bin.count;
    }
  }
  const ranges = high.map((v, c) => v - low[c]);
  const span = Math.max(...ranges);
  return {colours, count, axis: ranges.indexOf(span), score: count * span * span,
    mean: sum.map(v => Math.round(v / count))};
}

function adaptivePalette(frames) {
  const {bins, mask} = histogram(frames);
  const boxes = bins.size ? [colourBox([...bins.values()])] : [];
  // Weighted median cut: split the widest, most populated regions first.
  while (boxes.length && boxes.length < 255) {
    const box = boxes.reduce((a, b) => a.score >= b.score ? a : b);
    if (!box.score) break;
    const {colours, axis, count} = box;
    colours.sort((a, b) => a.rgb[axis] - b.rgb[axis]);
    let left = 0, cut = 0;
    while (cut < colours.length - 1 && left < count / 2) left += colours[cut++].count;
    boxes.splice(boxes.indexOf(box), 1, colourBox(colours.slice(0, cut)), colourBox(colours.slice(cut)));
  }
  const table = new Uint8Array(768).fill(255);
  boxes.forEach((box, i) => table.set(box.mean, 3 * i));

  // Cache nearest palette entries once per bin, outside the frame loop.
  for (const bin of bins.values()) {
    const [r, g, b] = bin.rgb;
    let best = Infinity, second = Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const j = i * 3;
      const distance = (r - table[j]) ** 2 + (g - table[j + 1]) ** 2 + (b - table[j + 2]) ** 2;
      if (distance < best) {
        second = best;
        bin.alt = bin.index;
        best = distance;
        bin.index = i;
      } else if (distance < second) {
        second = distance;
        bin.alt = i;
      }
    }
    // Project onto the nearest pair. Exact colours never need dithering.
    bin.mix = 0;
    if (best && bin.alt !== undefined) {
      const a = boxes[bin.index].mean, b = boxes[bin.alt].mean;
      const span = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (span) bin.mix = Math.round(8 * (1 + (best - second) / span));
    }
  }
  return {table, bins, mask};
}

// Anchor the Bayer pattern to the canvas so static areas never flicker.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

class Bytes {
  constructor(size = 1 << 16) { this.buf = new Uint8Array(size); this.len = 0; }
  grow(n) {
    if (this.len + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.len + n) size *= 2;
    const next = new Uint8Array(size); next.set(this.buf.subarray(0, this.len)); this.buf = next;
  }
  byte(b) { this.grow(1); this.buf[this.len++] = b; }
  u16(v) { this.byte(v & 255); this.byte((v >> 8) & 255); }
  bytes(arr) { this.grow(arr.length); this.buf.set(arr, this.len); this.len += arr.length; }
  ascii(s) { for (const c of s) this.byte(c.charCodeAt(0)); }
  done() { return this.buf.slice(0, this.len); }
}

// GIF LZW (min code size 8), written straight into 255-byte sub-blocks.
const dict = new Int16Array(4096 * 256);
function lzw(out, indices) {
  const MIN = 8, CLEAR = 256, EOI = 257;
  let size = MIN + 1, next = EOI + 1;
  let acc = 0, bits = 0;
  const block = new Uint8Array(255);
  let blen = 0;
  const flushBlock = () => { if (blen) { out.byte(blen); out.bytes(block.subarray(0, blen)); blen = 0; } };
  const emit = (code) => {
    acc |= code << bits; bits += size;
    while (bits >= 8) {
      block[blen++] = acc & 255; acc >>>= 8; bits -= 8;
      if (blen === 255) flushBlock();
    }
  };
  dict.fill(-1);
  out.byte(MIN);
  emit(CLEAR);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i], key = prefix * 256 + k, code = dict[key];
    if (code !== -1) { prefix = code; continue; }
    emit(prefix);
    if (next === 4096) { // table full: clear and start over
      emit(CLEAR);
      dict.fill(-1);
      next = EOI + 1; size = MIN + 1;
    } else {
      if (next >= 1 << size) size++;
      dict[key] = next++;
    }
    prefix = k;
  }
  emit(prefix);
  emit(EOI);
  if (bits > 0) { block[blen++] = acc & 255; if (blen === 255) flushBlock(); }
  flushBlock();
  out.byte(0); // block terminator
}

export function encodeGif(frames, { width, height, delayCs = 8, loop = true } = {}) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 65535 || height > 65535)
    throw new RangeError('width and height must be integers from 1 to 65535');
  if (!frames?.length) throw new RangeError('at least one frame is required');
  const n = width * height;
  for (const f of frames) if (!f || f.length !== n * 4) throw new RangeError('each frame must have width*height*4 RGBA bytes');

  const out = new Bytes();
  out.ascii('GIF89a');
  out.u16(width); out.u16(height);
  out.byte(0xF7); // global colour table, 8-bit colour resolution, 256 entries
  out.byte(255);  // background = white
  out.byte(0);
  const {table, bins, mask} = adaptivePalette(frames);
  out.bytes(table);
  if (loop) { // NETSCAPE2.0: repeat forever
    out.byte(0x21); out.byte(0xFF); out.byte(11); out.ascii('NETSCAPE2.0');
    out.byte(3); out.byte(1); out.u16(0); out.byte(0);
  }
  for (const f of frames) {
    out.byte(0x21); out.byte(0xF9); out.byte(4); out.byte(0x04); // graphic control: dispose = do not dispose
    out.u16(delayCs); out.byte(0); out.byte(0);
    out.byte(0x2C); out.u16(0); out.u16(0); out.u16(width); out.u16(height); out.byte(0);
    const indices = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      const rgb = rgbAt(f, p * 4);
      if (rgb === 0xffffff) {
        indices[p] = 255;
        continue;
      }
      const bin = bins.get(rgb & mask);
      const threshold = bayer[((p / width) & 3) * 4 + ((p % width) & 3)];
      indices[p] = bin.mix > threshold ? bin.alt : bin.index;
    }
    lzw(out, indices);
  }
  out.byte(0x3B);
  return out.done();
}
