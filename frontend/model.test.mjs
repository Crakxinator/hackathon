import test from 'node:test';
import assert from 'node:assert/strict';
import { addPoint, clamp, clone, history, matches, nearest, nextId, pingPong, MAX_POINTS } from './model.js';

test('S3: 26 frames ping-pong into a 50-frame cycle without repeated endpoints', () => {
  const frames = Array.from({ length: 26 }, (_, i) => i);
  const cycle = pingPong(frames);
  assert.equal(cycle.length, 50);
  assert.deepEqual(cycle.slice(0, 3), [0, 1, 2]);
  assert.deepEqual(cycle.slice(-3), [3, 2, 1]);
  assert.deepEqual(pingPong([0, 1, 2]), [0, 1, 2, 1]);
});

test('S1: points are clamped, spaced and capped', () => {
  assert.deepEqual(clamp(-5, 999), [0, 480]);
  const pts = [];
  assert.ok(addPoint(pts, 10, 10));
  assert.equal(addPoint(pts, 11, 11), false); // too close
  for (let i = 0; i < 400; i++) addPoint(pts, 10 + i * 5 % 600, 10 + i);
  assert.equal(pts.length, MAX_POINTS);
});

test('S1: unique ids, nearest vertex, matching check', () => {
  const a = [{ id: 's1', points: [[0, 0], [100, 100]] }, { id: 's3', points: [[50, 50], [60, 60]] }];
  assert.equal(nextId(a), 's4');
  assert.deepEqual(nearest(a, 98, 103), { s: 0, p: 1 });
  assert.equal(nearest(a, 300, 300), null);
  const b = clone(a);
  b[0].points[0][0] = 5;
  assert.equal(a[0].points[0][0], 0, 'clone is deep');
  assert.ok(matches(a, b));
  b[1].points.push([1, 1]);
  assert.equal(matches(a, b), false);
  assert.equal(matches(a, null), false);
});

test('S1: undo history restores snapshots, not live references', () => {
  const h = history();
  const pose = [{ id: 's1', points: [[1, 1], [2, 2]] }];
  h.push(pose);
  pose[0].points[0][0] = 9;
  assert.equal(h.pop()[0].points[0][0], 1);
  assert.equal(h.pop(), null);
});
