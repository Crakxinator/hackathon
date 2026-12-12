import test from 'node:test';
import assert from 'node:assert/strict';
import { tween } from './tween.mjs';

const line = (x0, x1) => [{ id: 'line', points: [[x0, 0], [x1, 10]] }];
const xs = (frames) => frames.map((f) => f[0].points[0][0]);

test('contract example: endpoints and midpoint', () => {
  const out = tween({ a: line(0, 10), b: line(20, 30), count: 1, easing: 'linear' });
  assert.deepEqual(out, {
    frames: [
      [{ id: 'line', points: [[0, 0], [10, 10]] }],
      [{ id: 'line', points: [[10, 0], [20, 10]] }],
      [{ id: 'line', points: [[20, 0], [30, 10]] }],
    ],
  });
});

test('S3: x 0→64, count 3, quarter frame is 16 linear and 10 smooth', () => {
  const input = (easing) => ({ a: line(0, 0), b: line(64, 64), count: 3, easing });
  assert.deepEqual(xs(tween(input('linear')).frames), [0, 16, 32, 48, 64]);
  assert.deepEqual(xs(tween(input('smooth')).frames), [0, 10, 32, 54, 64]);
});

test('count limits 1, 24, 48 give count+2 frames with exact endpoints', () => {
  const a = [
    { id: 's1', points: [[0.1, 0.2], [639.7, 479.3]] },
    { id: 's2', points: [[1 / 3, 2 / 3], [5, 6], [7.5, 8.25]] },
  ];
  const b = [
    { id: 's1', points: [[640, 480], [0.3, 0.7]] },
    { id: 's2', points: [[2 / 3, 1 / 3], [6, 5], [0, 0]] },
  ];
  for (const easing of ['linear', 'smooth']) {
    for (const count of [1, 24, 48]) {
      const { frames } = tween({ a, b, count, easing });
      assert.equal(frames.length, count + 2);
      assert.deepEqual(frames[0], a);
      assert.deepEqual(frames.at(-1), b);
      for (const f of frames) assert.deepEqual(f.map((s) => s.id), ['s1', 's2']);
    }
  }
});

test('no rounding of fractional coordinates', () => {
  const { frames } = tween({ a: line(0, 0), b: line(1, 1), count: 2, easing: 'linear' });
  assert.equal(frames[1][0].points[0][0], 1 / 3);
});

test('inputs are not mutated and output shares no references', () => {
  const input = { a: line(0, 10), b: line(20, 30), count: 2, easing: 'smooth' };
  const snapshot = structuredClone(input);
  const { frames } = tween(input);
  frames[0][0].points[0][0] = 999;
  frames.at(-1)[0].points[0][0] = 999;
  frames[0][0].id = 'changed';
  assert.deepEqual(input, snapshot);
});

test('unrecognized stroke fields are not copied to frames', () => {
  const a = [{ id: 'line', points: [[0, 0], [1, 1]], extra: true }];
  const { frames } = tween({ a, b: line(2, 3), count: 1, easing: 'linear' });
  for (const f of frames) assert.deepEqual(Object.keys(f[0]), ['id', 'points']);
});
