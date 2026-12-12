import test from 'node:test';
import assert from 'node:assert/strict';
import { MOTIONS, applyMotion } from './motions.mjs';
import { fitBox, makeGrid } from './warp.mjs';
import { validateTween } from '../../backend/models/tween.mjs';
import { tween } from '../../backend/core/tween.mjs';

const grids = [makeGrid(...fitBox(400, 300)), makeGrid(...fitBox(640, 480)), makeGrid(...fitBox(300, 600)), makeGrid(0, 0, 640, 480)];

test('S9: four named presets with labels and hints', () => {
  assert.deepEqual(Object.keys(MOTIONS), ['sway', 'breathe', 'wave', 'flutter']);
  for (const m of Object.values(MOTIONS)) assert.ok(m.label && m.hint && m.hint.length <= 40);
});

test('S9: every preset keeps grid shape and bounds, passes the API validator and tweens', () => {
  for (const rest of grids) {
    for (const name of Object.keys(MOTIONS)) {
      const b = applyMotion(rest, name);
      assert.deepEqual(b.map((s) => s.id), rest.map((s) => s.id));
      b.forEach((s, i) => assert.equal(s.points.length, rest[i].points.length));
      for (const [x, y] of b.flatMap((s) => s.points)) assert.ok(x >= 0 && x <= 640 && y >= 0 && y <= 480, `${name}: ${x},${y}`);
      const input = { a: rest, b, count: 24, easing: 'smooth' };
      assert.doesNotThrow(() => validateTween(input), name);
      assert.equal(tween(input).frames.length, 26);
    }
  }
});

test('S9: each preset visibly moves the image (at least 10 px somewhere) and does not mutate the rest grid', () => {
  const rest = grids[0];
  const before = JSON.stringify(rest);
  for (const name of Object.keys(MOTIONS)) {
    const b = applyMotion(rest, name);
    const maxMove = Math.max(...b.flatMap((s, i) => s.points.map(([x, y], j) => Math.hypot(x - rest[i].points[j][0], y - rest[i].points[j][1]))));
    assert.ok(maxMove >= 10, `${name} moves only ${maxMove.toFixed(1)} px`);
  }
  assert.equal(JSON.stringify(rest), before);
});

test('S9: presets have their intended character', () => {
  const rest = grids[0], top = 0, bottom = rest.length - 1, mid = Math.floor(rest[0].points.length / 2);
  const dx = (b, r, c) => b[r].points[c][0] - rest[r].points[c][0];
  const sway = applyMotion(rest, 'sway');
  assert.ok(dx(sway, top, mid) > 10 && Math.abs(dx(sway, bottom, mid)) < 1e-9, 'sway: top leans, bottom anchored');
  const flutter = applyMotion(rest, 'flutter');
  assert.ok(dx(flutter, 3, 0) > 30 && dx(flutter, 3, rest[0].points.length - 1) < -30, 'flutter: sides fold inward');
  const breathe = applyMotion(rest, 'breathe');
  assert.ok(dx(breathe, 3, 0) < 0 && dx(breathe, 3, rest[0].points.length - 1) > 0, 'breathe: grows outward');
});

test('rejects unknown motions and non-grids', () => {
  assert.throws(() => applyMotion(grids[0], 'spin'), /unknown motion/);
  assert.throws(() => applyMotion([{ id: 'r0', points: [[0, 0], [1, 1]] }], 'sway'), RangeError);
});
