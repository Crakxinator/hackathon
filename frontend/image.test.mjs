// S8 image mode: file checks and the SVG size fallback (pure parts of image.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageSize, rejectFile, MAX_BYTES } from './image.js';

test('imageSize keeps real sizes', () => {
  assert.deepEqual(imageSize(1200, 800), [1200, 800]);
});

test('imageSize falls back as a pair when either side is missing (no stretched SVG)', () => {
  assert.deepEqual(imageSize(0, 0), [400, 300]);
  assert.deepEqual(imageSize(1000, 0), [400, 300]);
  assert.deepEqual(imageSize(0, 50), [400, 300]);
});

test('rejectFile accepts PNG, JPG and SVG within the size limit', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/svg+xml']) assert.equal(rejectFile({ type, size: 1000 }), '');
});

test('rejectFile explains other types and oversized files', () => {
  assert.match(rejectFile({ type: 'image/gif', size: 10 }), /PNG, JPG or SVG/);
  assert.match(rejectFile({ type: 'image/heic', size: 10 }), /PNG, JPG or SVG/);
  assert.match(rejectFile({ type: 'image/png', size: MAX_BYTES + 1 }), /20 MB/);
});
