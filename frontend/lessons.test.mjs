import test from 'node:test';
import assert from 'node:assert/strict';
import { fitBox, makeGrid } from './lib/warp.mjs';
import { LESSONS, scale, turn, squash } from './lessons.mjs';

const rest = makeGrid(...fitBox(400, 300)); // every craft sample is 400x300
const pts = (g) => g.flatMap((s) => s.points);
const inView = (g) => pts(g).every(([x, y]) => x >= 0 && x <= 640 && y >= 0 && y <= 480);
const sameShape = (a, b) => a.length === b.length && a.every((s, i) => s.id === b[i].id && s.points.length === b[i].points.length);

test('S12 every lesson gives matching poses inside the view, at most 2 sentences', () => {
  assert.equal(LESSONS.length, 3);
  for (const l of LESSONS) {
    const { a, b } = l.poses(rest);
    assert.ok(sameShape(a, rest) && sameShape(b, rest), l.id);
    assert.ok(inView(a) && inView(b), l.id);
    assert.notDeepEqual(a, b, l.id);
    assert.ok((l.text.match(/[.!?](\s|$)/g) ?? []).length <= 2, `${l.id} is over 2 sentences`);
  }
});

test('S12 the arcs lesson turns 60° without clipping, so the mid-turn shrink is real (cos 30°)', () => {
  const a = scale(rest, 0.6), b = turn(a, 60);
  const corner = (g) => g[0].points[0], c = [320, 240];
  const r = (p) => Math.hypot(p[0] - c[0], p[1] - c[1]);
  assert.ok(Math.abs(r(corner(b)) - r(corner(a))) < 1e-6); // no clamp moved the corner
  const mid = corner(a).map((v, i) => (v + corner(b)[i]) / 2); // straight-line inbetween at t = 0.5
  assert.ok(Math.abs(r(mid) / r(corner(a)) - Math.cos(Math.PI / 6)) < 1e-6);
});

test('S12 squash keeps the bottom edge and the area', () => {
  const g = scale(rest, 0.5), s = squash(g, 1.25);
  const box = (x) => { const p = pts(x), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), bottom: Math.max(...ys) }; };
  const A = box(g), B = box(s);
  assert.equal(B.bottom, A.bottom);
  assert.ok(Math.abs(B.w * B.h - A.w * A.h) < 1e-6);
});
