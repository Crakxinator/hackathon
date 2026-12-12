// Learn panel (S12): three mini lessons. Each builds poses A and B from an image's rest grid, then the studio
// generates and plays them. Copy: plain words for a hobby artist, at most 2 sentences (posted on #57).
import { applyMotion } from './lib/motions.mjs';

const W = 640, H = 480;
const clamp = (x, y) => [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];
const mapGrid = (g, f) => g.map((s) => ({ id: s.id, points: s.points.map(([x, y]) => clamp(...f(x, y))) }));
const bounds = (g) => {
  const xs = g.flatMap((s) => s.points.map(([x]) => x)), ys = g.flatMap((s) => s.points.map(([, y]) => y));
  return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, bottom: Math.max(...ys) };
};

// Uniform scale about the grid centre.
export function scale(g, k) {
  const { cx, cy } = bounds(g);
  return mapGrid(g, (x, y) => [cx + (x - cx) * k, cy + (y - cy) * k]);
}

// Turn about the grid centre. Straight-line inbetweens shrink it mid-turn by cos(deg/2): the point of lesson 2.
export function turn(g, deg) {
  const { cx, cy } = bounds(g), a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return mapGrid(g, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

// Wider and shorter by k, standing on its bottom edge, so the area stays the same.
export function squash(g, k) {
  const { cx, bottom } = bounds(g);
  return mapGrid(g, (x, y) => [cx + (x - cx) * k, bottom - (bottom - y) / k]);
}

export const LESSONS = [
  {
    id: 'slow', title: 'Slow in, slow out', craft: 'basket',
    text: 'Real things speed up and slow down gently; nothing starts or stops dead. Press Linear to see the same sway feel stiff, then Smooth to bring it back.',
    poses: (rest) => ({ a: rest, b: applyMotion(rest, 'sway') }),
  },
  {
    id: 'arcs', title: 'Arcs', craft: 'watercolour',
    text: 'Watch the middle of the turn: your piece shrinks a little, because each point takes the straight shortcut instead of swinging round in a curve. Real turns follow arcs, so keep turns small and they will look natural.',
    poses: (rest) => { const a = scale(rest, 0.6); return { a, b: turn(a, 60) }; }, // 60% so a 60° turn never leaves the view
  },
  {
    id: 'squash', title: 'Squash and stretch', craft: 'pot',
    text: 'When something soft is pressed down it spreads out, and when it springs up it gets taller and thinner. Keep the amount of "stuff" the same, wider when shorter, and even a pot or a ball of yarn feels alive.',
    poses: (rest) => ({ a: rest, b: squash(rest, 1.15) }),
  },
];
