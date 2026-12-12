import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodeGif, quantize, paletteColor } from './gif.mjs';

// Minimal independent GIF parser + LZW decoder, so the encoder is checked by round trip.
function parseGif(bytes) {
  const u16 = (i) => bytes[i] | (bytes[i + 1] << 8);
  const header = String.fromCharCode(...bytes.slice(0, 6));
  const width = u16(6), height = u16(8), packed = bytes[10];
  let i = 13 + (packed & 0x80 ? 3 * (1 << ((packed & 7) + 1)) : 0);
  const palette = bytes.slice(13, i);
  const frames = [], delays = [];
  let loop = false;
  for (;;) {
    const b = bytes[i++];
    if (b === 0x3B) break;
    if (b === 0x21) {
      const label = bytes[i++];
      const start = i;
      if (label === 0xF9) delays.push(u16(start + 2));
      if (label === 0xFF && String.fromCharCode(...bytes.slice(start + 1, start + 12)) === 'NETSCAPE2.0') loop = true;
      while (bytes[i]) i += bytes[i] + 1;
      i++;
    } else if (b === 0x2C) {
      const w = u16(i + 4), h = u16(i + 6);
      i += 9;
      const min = bytes[i++];
      const data = [];
      while (bytes[i]) { data.push(...bytes.slice(i + 1, i + 1 + bytes[i])); i += bytes[i] + 1; }
      i++;
      frames.push(decode(data, min, w * h));
    } else throw new Error('bad block 0x' + b.toString(16) + ' at ' + (i - 1));
  }
  return { palette, header, width, height, frames, delays, loop, trailer: bytes.at(-1) };
}
function decode(data, min, n) {
  const CLEAR = 1 << min, EOI = CLEAR + 1;
  let size = min + 1, table = [], pos = 0, prev = null;
  const out = [];
  const reset = () => { table = Array.from({ length: CLEAR + 2 }, (_, i) => [i]); size = min + 1; prev = null; };
  reset();
  for (;;) {
    let code = 0;
    for (let k = 0; k < size; k++, pos++) code |= ((data[pos >> 3] >> (pos & 7)) & 1) << k;
    if (code === CLEAR) { reset(); continue; }
    if (code === EOI) break;
    let entry;
    if (code < table.length) entry = table[code];
    else if (code === table.length && prev) entry = prev.concat(prev[0]);
    else throw new Error('bad code ' + code);
    out.push(...entry);
    if (prev) table.push(prev.concat(entry[0]));
    if (table.length === 1 << size && size < 12) size++;
    prev = entry;
  }
  assert.equal(out.length, n, 'decoded pixel count');
  return Uint8Array.from(out);
}

const W = 640, H = 480;
function frame(draw) {
  const f = new Uint8ClampedArray(W * H * 4).fill(255);
  draw((x, y, [r, g, b]) => { const i = (y * W + x) * 4; f[i] = r; f[i + 1] = g; f[i + 2] = b; });
  return f;
}
// A dark diagonal "stroke" that moves, with a grey antialiased edge, plus noise rows to force table clears.
const frames = [0, 1].map((t) => frame((set) => {
  for (let x = 0; x < W; x++) {
    const y = Math.min(H - 1, Math.floor(x * 0.6) + t * 40);
    set(x, y, [28, 27, 34]);
    if (y + 1 < H) set(x, y + 1, [140, 140, 150]);
  }
  // Stay within the palette budget so every decoded RGB byte can be compared.
  let seed = t + 1;
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    set(x, y, [(seed >>> 16) % 240, 80, 120]);
  }
}));

test('S6: valid looping 640x480 GIF89a whose pixels round-trip', () => {
  const t0 = performance.now();
  const gif = encodeGif(frames, { width: W, height: H, delayCs: 8, loop: true });
  const ms = performance.now() - t0;
  assert.ok(ms < 1000, `2-frame encode took ${ms.toFixed(0)} ms`);
  const g = parseGif(gif);
  assert.equal(g.header, 'GIF89a');
  assert.deepEqual([g.width, g.height], [W, H]);
  assert.equal(g.frames.length, 2);
  assert.deepEqual(g.delays, [8, 8]);
  assert.ok(g.loop, 'NETSCAPE2.0 loop extension');
  assert.equal(g.trailer, 0x3B);
  frames.forEach((f, i) => {
    const pixels = new Uint8ClampedArray(f.length).fill(255);
    g.frames[i].forEach((index, p) => {
      pixels.set(g.palette.subarray(index * 3, index * 3 + 3), p * 4);
    });
    assert.deepEqual(pixels, f, `frame ${i} pixels`);
  });
  const file = join(tmpdir(), 'frameflow-sample.gif');
  writeFileSync(file, gif);
  console.log(`sample ${file}: ${gif.length} bytes, ${ms.toFixed(0)} ms`);
});

test('S6: white stays white, the stroke colour stays dark, no loop when disabled', () => {
  const white = quantize(new Uint8Array([255, 255, 255, 255, 28, 27, 34, 255, 0, 0, 0, 0]), 3);
  assert.deepEqual(paletteColor(white[0]), [255, 255, 255]);
  assert.ok(paletteColor(white[1]).every((c) => c < 60), 'stroke stays dark');
  assert.deepEqual(paletteColor(white[2]), [255, 255, 255], 'transparent composited on white');
  const g = parseGif(encodeGif([frames[0]], { width: W, height: H, loop: false }));
  assert.equal(g.loop, false);
  assert.equal(g.frames.length, 1);
});

test('rejects bad input', () => {
  assert.throws(() => encodeGif([], { width: W, height: H }), RangeError);
  assert.throws(() => encodeGif([new Uint8Array(10)], { width: W, height: H }), RangeError);
  assert.throws(() => encodeGif([frames[0]], { width: 0, height: H }), RangeError);
});

test('a full 50-frame default cycle encodes in reasonable time', () => {
  const cycle = Array.from({ length: 50 }, (_, i) => frames[i % 2]);
  const t0 = performance.now();
  const gif = encodeGif(cycle, { width: W, height: H });
  const ms = performance.now() - t0;
  assert.ok(ms < 8000, `50 frames took ${ms.toFixed(0)} ms`);
  assert.equal(parseGif(gif).frames.length, 50);
});

function decodedRgb(gif, frame, pixel) {
  const offset = gif.frames[frame][pixel] * 3;
  return Array.from(gif.palette.subarray(offset, offset + 3));
}

test('S11: exact colours across frames, including transparency and a white-only loop', () => {
  const first = Uint8Array.of(121, 82, 37, 255, 255, 255, 255, 255, 0, 0, 0, 0);
  const second = Uint8Array.of(120, 82, 37, 255, 121, 82, 37, 255, 0, 0, 0, 128);
  const gif = parseGif(encodeGif([first, second], {width: 3, height: 1}));
  assert.deepEqual(decodedRgb(gif, 0, 0), [121, 82, 37]);
  assert.deepEqual(decodedRgb(gif, 1, 0), [120, 82, 37]);
  assert.equal(gif.frames[0][0], gif.frames[1][1]);
  assert.deepEqual(decodedRgb(gif, 1, 2), [127, 127, 127]);
  for (const pixel of [1, 2]) assert.deepEqual(decodedRgb(gif, 0, pixel), [255, 255, 255]);
  const blank = parseGif(encodeGif([Uint8Array.of(255, 255, 255, 255)], {width: 1, height: 1}));
  assert.deepEqual(decodedRgb(blank, 0, 0), [255, 255, 255]);
});

test('S11: smooth washes retain more shades and lower error than 3-3-2', () => {
  const washes = [60, 140, 220].map(red => {
    const rgba = new Uint8Array(256 * 4);
    for (let x = 0; x < 256; x++) rgba.set([red, 160, x, 255], x * 4);
    return rgba;
  });
  const gif = parseGif(encodeGif(washes, {width: 256, height: 1}));
  washes.forEach((rgba, i) => {
    const fixed = quantize(rgba, 256);
    let oldError = 0, error = 0;
    for (let x = 0; x < 256; x++) {
      const rgb = decodedRgb(gif, i, x);
      const old = paletteColor(fixed[x]);
      for (let c = 0; c < 3; c++) {
        oldError += Math.abs(old[c] - rgba[x * 4 + c]);
        error += Math.abs(rgb[c] - rgba[x * 4 + c]);
      }
    }
    assert.ok(new Set(gif.frames[i]).size >= 60);
    assert.ok(error < oldError / 10);
  });
});

test('S11: high-colour image survives histogram reduction with exact white', () => {
  const rgba = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < 65536; i++) rgba.set([i >> 8, i & 255, 180, 255], i * 4);
  rgba.fill(255, rgba.length - 4);
  const gif = parseGif(encodeGif([rgba, rgba], {width: 256, height: 256}));
  assert.deepEqual(gif.frames[0], gif.frames[1], 'static areas stay stable across frames');
  assert.deepEqual(decodedRgb(gif, 0, 65535), [255, 255, 255]);
  for (const i of [0, 32768, 65534]) {
    const rgb = decodedRgb(gif, 0, i);
    assert.ok(rgb.every((v, c) => Math.abs(v - rgba[i * 4 + c]) < 20));
  }
});
