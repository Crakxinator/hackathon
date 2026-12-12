import test from 'node:test';
import assert from 'node:assert/strict';
import { affine, drawWarped, expand, fitBox, makeGrid, triangles, COLS, ROWS } from './warp.mjs';
import { tween } from '../../backend/core/tween.mjs';
import { validateTween } from '../../backend/models/tween.mjs';

const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const close = (p, q) => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9, `${p} vs ${q}`);

test('S8: default grid is 7 strokes x 9 points with ids r0..r6, inside the view', () => {
  const g = makeGrid(...fitBox(400, 300));
  assert.equal(g.length, ROWS + 1);
  assert.deepEqual(g.map((s) => s.id), ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6']);
  for (const s of g) {
    assert.equal(s.points.length, COLS + 1);
    for (const [x, y] of s.points) assert.ok(x >= 0 && x <= 640 && y >= 0 && y <= 480);
  }
});

test('S8: fitBox keeps aspect ratio, centres, and fits with margin', () => {
  for (const [w, h] of [[400, 300], [3000, 1000], [100, 2000], [8, 8]]) {
    const [x, y, bw, bh] = fitBox(w, h);
    assert.ok(Math.abs(bw / bh - w / h) < 1e-9);
    assert.ok(x >= 40 - 1e-9 && y >= 40 - 1e-9 && x + bw <= 600 + 1e-9 && y + bh <= 440 + 1e-9);
    assert.ok(Math.abs(x - (640 - x - bw)) < 1e-9 && Math.abs(y - (480 - y - bh)) < 1e-9);
  }
  assert.throws(() => fitBox(0, 10), RangeError);
});

test('S8: a grid pose passes the real API validator and tweens with exact endpoints', () => {
  const a = makeGrid(...fitBox(400, 300));
  const b = a.map((s) => ({ id: s.id, points: s.points.map(([x, y]) => [x, Math.max(0, y - 30)]) }));
  const input = { a, b, count: 24, easing: 'smooth' };
  assert.doesNotThrow(() => validateTween(input), 'validator accepts the grid');
  const { frames } = tween(input);
  assert.equal(frames.length, 26);
  assert.deepEqual(frames[0], a);
  assert.deepEqual(frames.at(-1), b);
});

test('affine maps each source corner exactly onto its destination corner', () => {
  const s = [[10, 20], [200, 35], [60, 300]];
  const d = [[400, 10], [610, 90], [380, 470]];
  const m = affine(s, d);
  s.forEach((p, i) => close(apply(m, p), d[i]));
  assert.equal(affine([[0, 0], [1, 1], [2, 2]], d), null, 'degenerate source');
  const id = affine(s, s);
  [[1, 0, 0, 1, 0, 0]].forEach((exp) => id.forEach((v, i) => assert.ok(Math.abs(v - exp[i]) < 1e-9)));
});

test('triangles cover every cell twice, and drawWarped draws one clipped image per triangle', () => {
  const rest = makeGrid(100, 100, 400, 300, 3, 2);
  assert.equal(triangles(rest).length, 3 * 2 * 2);
  const calls = { save: 0, restore: 0, clip: 0, drawImage: 0, transforms: [] };
  const ctx = {
    save: () => calls.save++, restore: () => calls.restore++, clip: () => calls.clip++,
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    transform: (...m) => calls.transforms.push(m), drawImage: () => calls.drawImage++,
  };
  drawWarped(ctx, {}, [100, 100, 400, 300], rest, rest);
  assert.equal(calls.drawImage, 12);
  assert.equal(calls.save, calls.restore);
  for (const m of calls.transforms) [1, 0, 0, 1, 0, 0].forEach((v, i) => assert.ok(Math.abs(m[i] - v) < 1e-9, 'rest onto rest is identity'));
  assert.throws(() => drawWarped(ctx, {}, [0, 0, 1, 1], rest, rest.slice(1)), RangeError);
});

test('makeGrid rejects bad sizes and stays within contract limits', () => {
  assert.throws(() => makeGrid(0, 0, 0, 10), RangeError);
  assert.throws(() => makeGrid(0, 0, 10, 10, 256, 2), RangeError);
  assert.throws(() => makeGrid(0, 0, 10, 10, 2, 64), RangeError);
  const big = makeGrid(0, 0, 640, 480, 255, 63);
  assert.equal(big.length, 64);
  assert.equal(big[0].points.length, 256);
});

test('#42: expand moves every edge outward by exactly d (seam overlap), with a capped miter', () => {
  const lineDist = ([px, py], [ax, ay], [bx, by]) => Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / Math.hypot(bx - ax, by - ay);
  for (const t of [[[0, 0], [100, 0], [0, 80]], [[10, 10], [300, 40], [20, 60]], [[5, 5], [5, 200], [400, 6]]]) {
    for (const order of [t, [t[0], t[2], t[1]]]) { // both windings
      const e = expand(order, 1, 1e9);
      for (let i = 0; i < 3; i++) {
        const p = order[i], q = order[(i + 1) % 3];
        // both expanded endpoints of edge i lie on the line parallel to it at distance 1
        assert.ok(Math.abs(lineDist(e[i], p, q) - 1) < 1e-9 && Math.abs(lineDist(e[(i + 1) % 3], p, q) - 1) < 1e-9);
      }
    }
  }
  const sharp = [[0, 0], [1000, 1], [1000, -1]]; // very acute corner at the origin
  const e = expand(sharp, 1, 4);
  assert.ok(Math.hypot(e[0][0], e[0][1]) <= 4 + 1e-9, 'miter capped at 4 px');
});
