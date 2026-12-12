// FrameFlow studio: draw pose A, duplicate to B, drag B's points, generate inbetweens, play a ping-pong loop.
const W = 640, H = 480, FPS = 12;
const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d');
const s = { a: [], b: null, pose: 'a', tool: 'draw', undo: { a: [], b: [] }, frames: null, cycle: [], at: 0,
  viewing: false, timer: null, req: 0, busy: false, msg: '', retry: null, nextId: 1, drag: null, sel: 0 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pose = () => s[s.pose] || [];
const setMsg = (msg, retry = null) => { s.msg = msg; s.retry = retry; };

function point(e) {
  const r = canvas.getBoundingClientRect();
  const round = v => Math.round(v * 10) / 10;
  return [round(clamp((e.clientX - r.left) * W / r.width, 0, W)), round(clamp((e.clientY - r.top) * H / r.height, 0, H))];
}

function nearest([x, y]) {
  let best = null, dist = 14 * W / canvas.getBoundingClientRect().width;
  for (const { points } of pose()) points.forEach(([px, py], i) => {
    const d = Math.hypot(px - x, py - y);
    if (d < dist) { dist = d; best = { pts: points, i }; }
  });
  return best;
}

function stop() { clearInterval(s.timer); s.timer = null; }

// Any edit makes generated frames stale; bumping req drops responses that are still in flight.
function invalidate() {
  if (s.frames) setMsg('Pose changed: Generate again.');
  stop();
  Object.assign(s, { frames: null, cycle: [], at: 0, viewing: false, busy: false, req: s.req + 1 });
}

function edit() { stop(); s.viewing = false; }

canvas.addEventListener('pointerdown', e => {
  if (s.timer) return; // playing; a paused frame view drops back to editing on click
  s.viewing = false;
  const p = point(e);
  if (s.tool === 'draw') {
    if (s.pose !== 'a' || s.b || s.a.length >= 64) return;
    s.undo.a.push(JSON.stringify(s.a));
    s.a.push({ id: 's' + s.nextId++, points: [p] });
    s.drag = { stroke: s.a.at(-1) };
  } else {
    const hit = nearest(p);
    if (!hit) return;
    s.undo[s.pose].push(JSON.stringify(pose()));
    s.drag = hit;
  }
  canvas.setPointerCapture(e.pointerId);
  setMsg(''); invalidate(); update();
});

canvas.addEventListener('pointermove', e => {
  if (!s.drag) return;
  const p = point(e);
  if (s.drag.stroke) {
    const pts = s.drag.stroke.points, [lx, ly] = pts.at(-1);
    if (pts.length < 256 && Math.hypot(p[0] - lx, p[1] - ly) >= 4) pts.push(p);
  } else s.drag.pts[s.drag.i] = p;
  render();
});

function endDrag() {
  if (s.drag?.stroke && s.drag.stroke.points.length < 2) { s.a.pop(); s.undo.a.pop(); } // a click is not a stroke
  s.drag = null; update();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// Keyboard alternative to dragging (WCAG 2.2 dragging movements): [ ] pick a vertex, arrows move it.
const vertices = () => pose().flatMap(({ points }) => points.map((_, i) => ({ pts: points, i })));
canvas.addEventListener('keydown', e => {
  const all = vertices();
  if (s.timer || s.tool !== 'drag' || !all.length) return;
  s.sel %= all.length;
  if (e.key === '[' || e.key === ']') { s.viewing = false; s.sel = (s.sel + (e.key === ']' ? 1 : all.length - 1)) % all.length; e.preventDefault(); return update(); }
  const n = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
  if (!d) return;
  e.preventDefault();
  s.undo[s.pose].push(JSON.stringify(pose()));
  setMsg(''); invalidate();
  const { pts, i } = vertices()[s.sel];
  pts[i] = [clamp(pts[i][0] + d[0], 0, W), clamp(pts[i][1] + d[1], 0, H)];
  update();
});
canvas.addEventListener('focus', () => render());
canvas.addEventListener('blur', () => render());

$('poseA').onclick = () => { edit(); s.pose = 'a'; update(); };
$('poseB').onclick = () => { edit(); s.pose = 'b'; update(); };
$('draw').onclick = () => { edit(); s.tool = 'draw'; update(); };
$('drag').onclick = () => { edit(); s.tool = 'drag'; update(); };
$('undo').onclick = () => {
  const prev = s.undo[s.pose].pop();
  if (prev === undefined) return;
  setMsg(''); invalidate(); s[s.pose] = JSON.parse(prev); update();
};
$('dup').onclick = () => {
  if (s.b && !confirm('Replace pose B with a fresh copy of A?')) return;
  invalidate();
  // A's earlier undo steps could remove strokes and break the A/B match, so history restarts here.
  Object.assign(s, { b: structuredClone(s.a), undo: { a: [], b: [] }, pose: 'b', tool: 'drag' });
  setMsg(''); update();
};
$('count').oninput = () => { $('countOut').value = $('count').value; invalidate(); update(); };
$('easing').onchange = () => { invalidate(); update(); };
$('preset').onclick = loadPreset;
$('generate').onclick = generate;
$('retry').onclick = () => s.retry?.();
$('play').onclick = () => { if (s.timer) { stop(); update(); } else play(); };
$('scrub').oninput = () => { stop(); s.viewing = true; s.at = +$('scrub').value; update(); };

async function loadPreset() {
  if ((s.a.length || s.b) && !confirm('Replace your drawing with the butterfly?')) return;
  invalidate(); setMsg('Loading butterfly…'); update();
  try {
    const res = await fetch('/seed/butterfly.json');
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    if (!Array.isArray(d.a) || !Array.isArray(d.b)) throw new Error('bad preset');
    Object.assign(s, { a: d.a, b: d.b, pose: 'b', tool: 'drag', undo: { a: [], b: [] } });
    if (d.count) $('count').value = $('countOut').value = d.count;
    if (d.easing) $('easing').value = d.easing;
    setMsg('');
  } catch {
    setMsg("Couldn't load the butterfly. Your drawing is unchanged.", loadPreset);
  }
  update();
}

async function generate() {
  invalidate();
  const id = s.req, input = { a: s.a, b: s.b, count: +$('count').value, easing: $('easing').value };
  s.busy = true; setMsg('Generating…'); update();
  let frames = null, msg = '';
  try {
    const res = await fetch('/api/tween', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 503) frames = mockTween(structuredClone(input)).frames; // MOCK
    else if (res.ok && Array.isArray(data.frames)) frames = data.frames;
    else if (res.status >= 500) msg = "Couldn't reach the server. Your drawings are safe.";
    else msg = data.error?.message || `Request failed (${res.status}).`;
  } catch {
    msg = "Couldn't reach the server. Your drawings are safe.";
  }
  if (id !== s.req) return; // the pose changed while waiting, so this answer is obsolete
  s.busy = false;
  if (frames) {
    const keys = [...frames.keys()];
    Object.assign(s, { frames, cycle: [...keys, ...keys.slice(1, -1).reverse()], at: 0, viewing: true }); // ping-pong, no repeated endpoints
    setMsg('');
  } else setMsg(msg, generate);
  update();
}

// MOCK: local copy of the contract's interpolation while the server answers 503 (until #4 and #5 merge). Remove in the integration issue.
function mockTween({ a, b, count, easing }) {
  const frames = [];
  for (let i = 0; i <= count + 1; i++) {
    const t = i / (count + 1), u = easing === 'smooth' ? t * t * (3 - 2 * t) : t;
    frames.push(a.map((st, k) => ({ id: st.id, points: st.points.map(([x, y], j) => [x + (b[k].points[j][0] - x) * u, y + (b[k].points[j][1] - y) * u]) })));
  }
  frames[0] = a; frames[count + 1] = b;
  return { frames };
}

function play() {
  if (!s.frames) return;
  stop(); s.viewing = true;
  s.timer = setInterval(() => { s.at = (s.at + 1) % s.cycle.length; update(); }, 1000 / FPS);
  update();
}

function hint() {
  if (s.frames) return `${s.frames.length} frames, ${s.cycle.length} per loop at ${FPS} fps. Press Play or scrub.`;
  if (!s.a.length) return 'Draw a pose, or press Load butterfly.';
  if (!s.b) return 'Duplicate A → B, then drag points in B.';
  return 'Drag points in B, then press Generate.';
}

function update() {
  const canDraw = s.pose === 'a' && !s.b;
  if (!canDraw && s.tool === 'draw') s.tool = 'drag';
  const press = (id, on) => $(id).setAttribute('aria-pressed', on);
  press('poseA', s.pose === 'a'); press('poseB', s.pose === 'b');
  press('draw', s.tool === 'draw'); press('drag', s.tool === 'drag');
  $('poseB').disabled = !s.b;
  $('draw').disabled = !canDraw;
  $('undo').disabled = !s.undo[s.pose].length;
  $('dup').disabled = !s.a.length;
  $('generate').disabled = !s.b || !s.a.length || s.busy;
  $('generate').textContent = s.busy ? 'Generating…' : 'Generate';
  $('play').disabled = $('scrub').disabled = !s.frames;
  $('play').textContent = s.timer ? 'Pause' : 'Play';
  $('scrub').max = Math.max(0, s.cycle.length - 1);
  $('scrub').value = s.at;
  $('frame').textContent = s.frames ? `frame ${s.at + 1}/${s.cycle.length}` : 'no frames';
  $('status').textContent = s.msg || hint();
  $('retry').hidden = !s.retry;
  render();
}

function render() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  const shown = s.viewing && s.frames ? s.frames[s.cycle[s.at]] : pose();
  ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round';
  for (const { points } of shown) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  }
  canvas.className = s.viewing ? 'viewing' : s.tool;
  if (s.viewing || s.tool !== 'drag') return;
  ctx.fillStyle = '#b4532a';
  for (const { points } of shown) for (const [x, y] of points) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  const all = vertices();
  if (canvas.matches(':focus-visible') && all.length) {
    const { pts, i } = all[s.sel % all.length];
    ctx.strokeStyle = '#b4532a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 8, 0, 7); ctx.stroke();
  }
}

update();
