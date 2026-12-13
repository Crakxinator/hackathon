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

test('S14: shiftPose moves everything, or one stroke, and never leaves the view', async () => {
  const { shiftPose, strokeAt, centroid } = await import('./model.js');
  const pose = [{ id: 's1', points: [[100, 100], [200, 150]] }, { id: 's2', points: [[400, 300], [450, 320]] }];
  const all = shiftPose(pose, 50, -20);
  assert.deepEqual(all[0].points, [[150, 80], [250, 130]]);
  assert.deepEqual(all[1].points, [[450, 280], [500, 300]]);
  const one = shiftPose(pose, 30, 30, 1);
  assert.deepEqual(one[0].points, pose[0].points, 'other strokes stay put');
  assert.deepEqual(one[1].points, [[430, 330], [480, 350]]);
  const far = shiftPose(pose, 5000, -5000);
  for (const [x, y] of far.flatMap((s) => s.points)) assert.ok(x >= 0 && x <= 640 && y >= 0 && y <= 480);
  assert.equal(far[1].points[1][0], 640, 'clamped to the right edge');
  assert.equal(far[0].points[0][1], 0, 'clamped to the top edge');
  assert.deepEqual(pose[0].points[0], [100, 100], 'input not mutated');
  assert.deepEqual(far.map((s) => s.id), ['s1', 's2']);
  assert.equal(strokeAt(pose, 150, 128), 0, 'hit along the line, not only at points');
  assert.equal(strokeAt(pose, 430, 312), 1);
  assert.equal(strokeAt(pose, 600, 50), null, 'empty space -> null (move all)');
  assert.deepEqual(centroid(pose, 0), [150, 125]);
});

test('poses A-D: segments join without repeating the shared poses', async () => {
  const { joinSegments, prevKey } = await import('./model.js');
  assert.deepEqual(joinSegments([[0, 1, 2], [2, 3, 4], [4, 5, 6]]), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(joinSegments([[0, 1, 2]]), [0, 1, 2]);
  assert.deepEqual([prevKey('a'), prevKey('b'), prevKey('d')], [null, 'a', 'c']);
});
