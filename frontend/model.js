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

// ---------- Move tool (S14) ----------
// Distance from point (x, y) to segment a-b.
function segDist(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)) : 0;
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

// Index of the stroke whose line passes nearest (x, y) within radius, or null (then the whole drawing moves).
export function strokeAt(pose, x, y, radius = HIT_RADIUS) {
  let best = null, bestD = radius;
  pose.forEach(({ points }, s) => {
    for (let i = 0; i < points.length - 1; i++) {
      const d = segDist(x, y, points[i], points[i + 1]);
      if (d <= bestD) { bestD = d; best = s; }
    }
  });
  return best;
}

// Shift every point of the pose (or only stroke `only`) by (dx, dy). The shift is limited so the
// moved points stay inside the 640x480 view (the API rejects anything outside). Returns a new pose.
export function shiftPose(pose, dx, dy, only = null) {
  const moved = (s) => only === null || s === only;
  const pts = pose.flatMap((stroke, s) => (moved(s) ? stroke.points : []));
  if (pts.length) {
    const xs = pts.map(([x]) => x), ys = pts.map(([, y]) => y);
    dx = Math.min(W - Math.max(...xs), Math.max(-Math.min(...xs), dx));
    dy = Math.min(H - Math.max(...ys), Math.max(-Math.min(...ys), dy));
  }
  return pose.map(({ id, points }, s) => ({ id, points: points.map(([x, y]) => (moved(s) ? [x + dx, y + dy] : [x, y])) }));
}

// Centre of the points that move (for the direction arrow).
export function centroid(pose, only = null) {
  const pts = pose.flatMap((stroke, s) => (only === null || s === only ? stroke.points : []));
  if (!pts.length) return [W / 2, H / 2];
  return [pts.reduce((a, [x]) => a + x, 0) / pts.length, pts.reduce((a, [, y]) => a + y, 0) / pts.length];
}

// ---------- Poses A-D ----------
export const KEYS = ['a', 'b', 'c', 'd'];
export const prevKey = (k) => KEYS[KEYS.indexOf(k) - 1] ?? null;
// Join per-pair frame lists (A->B, B->C, ...) into one sequence, dropping the duplicated joint poses.
export const joinSegments = (segs) => segs.flatMap((frames, i) => (i ? frames.slice(1) : frames));
