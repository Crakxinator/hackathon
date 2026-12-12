// Pure editor logic (no DOM) so it can be unit-tested in Node. Contract: docs/contracts/frameflow.md
export const W = 640, H = 480;
export const MAX_STROKES = 64, MAX_POINTS = 256, MIN_STEP = 4, HIT_RADIUS = 18;

export const clamp = (x, y) => [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];
export const clone = (pose) => pose.map(({ id, points }) => ({ id, points: points.map(([x, y]) => [x, y]) }));

// Next unused id of the form s1, s2, ... (ids must be unique, max 32 chars).
export function nextId(pose) {
  const used = new Set(pose.map((s) => s.id));
  let n = pose.length + 1;
  while (used.has('s' + n)) n++;
  return 's' + n;
}

// Append a point only if it moved far enough and the stroke has room.
export function addPoint(points, x, y) {
  const p = clamp(x, y);
  const last = points.at(-1);
  if (points.length >= MAX_POINTS) return false;
  if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < MIN_STEP) return false;
  points.push(p);
  return true;
}

// Nearest vertex within radius: {s, p} indexes, or null.
export function nearest(pose, x, y, radius = HIT_RADIUS) {
  let best = null, bestD = radius;
  pose.forEach((stroke, s) => stroke.points.forEach(([px, py], p) => {
    const d = Math.hypot(px - x, py - y);
    if (d <= bestD) { bestD = d; best = { s, p }; }
  }));
  return best;
}

// Ping-pong: forward through all frames, then back without repeating either endpoint.
// 26 frames (24 inbetweens) -> 50 displayed frames.
export const pingPong = (frames) => frames.length < 2 ? frames.slice() : frames.concat(frames.slice(1, -1).reverse());

// True when B still matches A's stroke ids, order and point counts (contract requirement).
export const matches = (a, b) => !!b && a.length === b.length &&
  a.every((s, i) => s.id === b[i].id && s.points.length === b[i].points.length);

// Undo history: snapshot before each change, per pose.
export function history() {
  const stack = [];
  return {
    push: (pose) => { stack.push(clone(pose)); if (stack.length > 100) stack.shift(); },
    pop: () => stack.pop() ?? null,
    clear: () => { stack.length = 0; },
    get size() { return stack.length; },
  };
}
