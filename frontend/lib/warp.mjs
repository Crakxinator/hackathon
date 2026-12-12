// Image-mode warp (S8). Contract: docs/contracts/frameflow.md "Image mode".
// A pose is a control grid: rows+1 strokes (ids r0..rN), each with cols+1 points, so /api/tween can interpolate it.
// drawWarped maps the image from the rest grid onto any frame grid, one affine transform per triangle.
export const VIEW_W = 640, VIEW_H = 480, COLS = 8, ROWS = 6;

// Largest box with the image aspect ratio that fits the view with a margin, centred (small images are scaled up).
export function fitBox(imgW, imgH, margin = 40) {
  if (!(imgW > 0 && imgH > 0)) throw new RangeError('image size must be positive');
  const s = Math.min((VIEW_W - 2 * margin) / imgW, (VIEW_H - 2 * margin) / imgH);
  const w = imgW * s, h = imgH * s;
  return [(VIEW_W - w) / 2, (VIEW_H - h) / 2, w, h];
}

export function makeGrid(x, y, w, h, cols = COLS, rows = ROWS) {
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) throw new RangeError('box must be finite with positive size');
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || cols > 255 || rows > 63)
    throw new RangeError('cols 1-255 and rows 1-63 (contract: up to 64 strokes of 256 points)');
  const cx = (v) => Math.min(VIEW_W, Math.max(0, v)), cy = (v) => Math.min(VIEW_H, Math.max(0, v));
  return Array.from({ length: rows + 1 }, (_, r) => ({
    id: 'r' + r,
    points: Array.from({ length: cols + 1 }, (_, c) => [cx(x + (w * c) / cols), cy(y + (h * r) / rows)]),
  }));
}

// Affine transform [a,b,c,d,e,f] (ctx.setTransform order) mapping source triangle s onto destination triangle d.
// Returns null when the source triangle is degenerate.
export function affine(s, d) {
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d;
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(det) < 1e-9) return null;
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
  const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
  const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det;
  const dd = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
  return [a, b, c, dd, u0 - a * x0 - c * y0, v0 - b * x0 - dd * y0];
}

// Offset every edge of the triangle outward by d pixels (perpendicular), so neighbouring triangles overlap
// by at least d along every shared edge. Antialiased clip edges then sit over image, not background, and no
// hairline seams show (Chrome's software canvas, used for GIF export, needs about 1 px; #42).
// Corners are the intersections of the offset edges (a miter), capped at `limit` × d for very sharp angles.
export function expand(t, d = 1, limit = 4) {
  const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
  const normals = t.map((p, i) => {
    const q = t[(i + 1) % 3], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey) || 1;
    let nx = ey / l, ny = -ex / l;
    if (nx * (cx - (p[0] + q[0]) / 2) + ny * (cy - (p[1] + q[1]) / 2) > 0) { nx = -nx; ny = -ny; } // point away from the centroid
    return [nx, ny];
  });
  return t.map(([x, y], i) => {
    const [ax, ay] = normals[(i + 2) % 3], [bx, by] = normals[i]; // the two edges meeting at vertex i
    const k = d / Math.max(1 + ax * bx + ay * by, 1e-9);
    let ox = (ax + bx) * k, oy = (ay + by) * k;
    const len = Math.hypot(ox, oy), max = limit * d;
    if (len > max) { ox *= max / len; oy *= max / len; }
    return [x + ox, y + oy];
  });
}

// Triangles of the grid as index triples into the flattened quad corners, in a fixed order.
export function triangles(grid) {
  const out = [];
  for (let r = 0; r + 1 < grid.length; r++) {
    for (let c = 0; c + 1 < grid[r].points.length; c++) {
      const q = [[r, c], [r, c + 1], [r + 1, c + 1], [r + 1, c]];
      out.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
  }
  return out;
}

// Draw `image` (which sits undistorted in `box` = [x,y,w,h] at the `rest` grid) warped onto `grid`.
// Works with any CanvasRenderingContext2D (on-screen, offscreen, or for GIF frames). Restores ctx state.
export function drawWarped(ctx, image, box, rest, grid) {
  if (rest.length !== grid.length || rest.some((s, i) => s.points.length !== grid[i].points.length))
    throw new RangeError('rest and grid must have the same shape');
  const [ix, iy, iw, ih] = box;
  const at = (g, [r, c]) => g[r].points[c];
  for (const tri of triangles(rest)) {
    const S = tri.map((rc) => at(rest, rc)), D = tri.map((rc) => at(grid, rc));
    const m = affine(S, D);
    if (!m) continue;
    const clip = expand(D);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(clip[0][0], clip[0][1]); ctx.lineTo(clip[1][0], clip[1][1]); ctx.lineTo(clip[2][0], clip[2][1]);
    ctx.closePath();
    ctx.clip();
    ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); // compose with the caller transform (HiDPI, scaled canvases)
    ctx.drawImage(image, ix, iy, iw, ih);
    ctx.restore();
  }
}

// Draw the control grid (for editing in pose B). Lines + handles; never used for exported frames.
export function drawGrid(ctx, grid, { color = '#d9622b', handle = 3 } = {}) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1; ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (const { points } of grid) points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (let c = 0; c < grid[0].points.length; c++) grid.forEach(({ points }, r) => (r ? ctx.lineTo(...points[c]) : ctx.moveTo(...points[c])));
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (const { points } of grid) for (const [x, y] of points) { ctx.beginPath(); ctx.arc(x, y, handle, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
