// Motion presets for image mode (S9): one click gives a hobbyist a living loop with no animation skill.
// applyMotion(rest, name) -> pose B (same ids and point counts as the rest grid, clamped to 640x480).
// The studio then POSTs {a: rest, b, ...} to /api/tween and plays the ping-pong loop as usual.
const W = 640, H = 480;
const clamp = (x, y) => [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];

// Each motion maps a point given its grid position: u = column 0..1 (left to right), v = row 0..1 (top to bottom),
// and the grid's centre (cx, cy) and size (w, h). Values are tuned for a grid that fills most of the 640x480 view.
export const MOTIONS = {
  // Gentle side-to-side lean, anchored at the bottom like a plant or a basket on a table.
  sway: { label: 'Sway', hint: 'Leans gently side to side', move: ({ x, y, v, w }) => [x + w * 0.07 * (1 - v) ** 1.5, y] },
  // Slow swell and settle around the centre, like breathing.
  breathe: { label: 'Breathe', hint: 'Swells and settles', move: ({ x, y, cx, cy }) => [cx + (x - cx) * 1.06, cy + (y - cy) * 1.06] },
  // A ripple travelling across, like fabric or yarn in a breeze.
  wave: { label: 'Wave', hint: 'Ripples like fabric', move: ({ x, y, u, h }) => [x, y + h * 0.05 * Math.sin(u * Math.PI * 2)] },
  // Sides fold in toward the middle and lift slightly, like wings or a fan.
  flutter: { label: 'Flutter', hint: 'Folds in like wings', move: ({ x, y, u, cx, h }) => [cx + (x - cx) * 0.55, y - h * 0.06 * Math.abs(2 * u - 1)] },
};

export function applyMotion(rest, name) {
  const m = MOTIONS[name];
  if (!m) throw new RangeError(`unknown motion "${name}": use ${Object.keys(MOTIONS).join(', ')}`);
  if (!Array.isArray(rest) || rest.length < 2 || rest.some((s) => s.points.length !== rest[0].points.length))
    throw new RangeError('rest must be a control grid (at least 2 rows of equal length)');
  const xs = rest.flatMap((s) => s.points.map(([x]) => x)), ys = rest.flatMap((s) => s.points.map(([, y]) => y));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0 || 1, h = y1 - y0 || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const rows = rest.length - 1, cols = rest[0].points.length - 1;
  return rest.map((s, r) => ({
    id: s.id,
    points: s.points.map(([x, y], c) => clamp(...m.move({ x, y, u: c / cols, v: r / rows, cx, cy, w, h }))),
  }));
}
