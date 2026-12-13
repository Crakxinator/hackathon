// FrameFlow studio: canvas editor, timeline and playback. Layout and states: docs/wireframes.md
import { encodeGif } from './lib/gif.mjs';
import { W, H, MAX_STROKES, addPoint, centroid, clamp, clone, history, matches, nearest, nextId, pingPong, shiftPose, strokeAt, KEYS, prevKey, joinSegments } from './model.js';
import { drawGrid, drawWarped } from './lib/warp.mjs';
import { loadImage, rejectFile } from './image.js';
import { initHobby } from './hobby.js';
import { initGallery } from './gallery.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const FPS = 12;

const state = {
  a: [], b: null, c: null, d: null, pose: 'a', tool: 'draw',
  hist: { a: history(), b: history(), c: history(), d: history() },
  count: 24, easing: 'smooth',
  frames: null, cycle: [], frame: 0, timer: null,
  req: 0, loading: false, dirty: false, ghost: true,
  stroke: null, drag: null, lastAction: null, sel: 0, image: null, edits: 0, load: 0,
};
const pose = () => state[state.pose];
const poses = () => KEYS.map((k) => state[k]).filter(Boolean); // A, B, C, D in order
const ready = () => !!state.b && poses().every((p) => matches(state.a, p));
const moveKey = () => (state.pose === 'a' ? 'b' : state.pose); // Move edits the shown pose, or B from A

// ---------- rendering ----------
function strokePath(pose, color, alpha = 1, c = ctx, width = 3) {
  c.save();
  c.globalAlpha = alpha;
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const { points } of pose) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.restore();
}

// A pose as it looks in playback and in the GIF: the warped image in image mode (S8), otherwise strokes.
function drawFrame(frame, c = ctx) {
  const im = state.image;
  if (im) drawWarped(c, im.img, im.box, im.rest, frame);
  else strokePath(frame, '#1c1b22', 1, c);
}

function render() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  if (state.cycle.length && (state.timer || state.scrubbing)) {
    drawFrame(state.cycle[state.frame]);
    return;
  }
  const prev = state[prevKey(state.pose)];
  // Onion skin: the previous pose as a wide orange halo under the current one, visible even where they overlap. Editor only.
  if (state.ghost && prev && !state.image) strokePath(prev, '#f29e4c', 0.55, ctx, 10);
  drawFrame(pose());
  if (state.image) drawGrid(ctx, pose()); // editor only, never in frames
  if (state.stroke) strokePath([{ points: state.stroke }], '#d9622b');
  if (state.tool === 'move' && state[moveKey()]) drawMoveGuide();
  if (state.tool === 'drag') { // vertex handles (drawGrid already draws them in image mode)
    ctx.fillStyle = '#d9622b';
    if (!state.image) for (const { points } of pose()) for (const [x, y] of points) ctx.fillRect(x - 2, y - 2, 4, 4);
    const v = vertices();
    if (v.length && canvas.matches(':focus-visible')) { // keyboard-selected point
      const { s, p } = v[state.sel % v.length], [x, y] = pose()[s].points[p];
      ctx.strokeStyle = '#2f6f6a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke();
    }
  }
}

// S14: where the drawing started (faint) and an arrow to where it will move. Editor only, never in frames.
function drawMoveGuide() {
  const only = state.move ? state.move.only : null, k = moveKey(), from = state[prevKey(k)], to = state[k];
  if (!state.image && from.length) strokePath(only === null ? from : [from[only]], '#4c737e', 0.3);
  const [x0, y0] = centroid(from, only), [x1, y1] = centroid(to, only);
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 6) return;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = '#c9452f'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * 10, y1 - uy * 10); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * 16 - uy * 9, y1 - uy * 16 + ux * 9); ctx.lineTo(x1 - ux * 16 + uy * 9, y1 - uy * 16 - ux * 9);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x0, y0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- UI state ----------
function setStatus(text, kind = '') {
  $('status').textContent = text;
  $('status').className = kind;
  $('retry').hidden = kind !== 'error';
}

function sync() {
  const hasB = !!state.b, playing = !!state.timer;
  $('poseB').disabled = !hasB;
  $('poseC').disabled = !state.b; // pressing C (or D) the first time adds it as a copy of the pose before
  $('poseD').disabled = !state.c;
  for (const [id, p] of [['poseA', 'a'], ['poseB', 'b'], ['poseC', 'c'], ['poseD', 'd']]) {
    $(id).classList.toggle('on', state.pose === p);
    $(id).setAttribute('aria-checked', state.pose === p);
  }
  for (const [id, t] of [['toolDraw', 'draw'], ['toolDrag', 'drag'], ['toolMove', 'move']]) {
    $(id).classList.toggle('on', state.tool === t);
    $(id).setAttribute('aria-checked', state.tool === t);
  }
  // Drawing only in A before B exists: B must keep A's strokes and point counts (contract).
  $('toolDraw').disabled = playing || state.pose !== 'a' || hasB || !!state.image;
  $('toolDrag').disabled = playing;
  $('toolMove').disabled = state.a.length === 0; // stays usable while playing: pressing the canvas pauses (S14)
  $('undo').disabled = playing || state.hist[state.pose].size === 0;
  const dupTo = state.pose === 'a' ? 'b' : state.pose, dupFrom = prevKey(dupTo);
  $('dup').disabled = playing || state.a.length === 0;
  $('dup').textContent = `Copy ${dupFrom.toUpperCase()} → ${dupTo.toUpperCase()}`;
  $('generate').disabled = state.loading || !ready() || state.a.length === 0;
  $('generate').textContent = state.loading ? 'Generating…' : 'Generate';
  const n = state.cycle.length;
  $('play').disabled = !n;
  $('play').textContent = playing ? '⏸' : '▶';
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('scrub').disabled = !n;
  $('scrub').max = Math.max(0, n - 1);
  $('scrub').value = state.frame;
  $('frameOut').textContent = `frame ${n ? state.frame + 1 : 0}/${n}`;
  $('download').disabled = !n || state.exporting;
  $('motion').hidden = !state.image; // S9 motions bend an image grid only
  canvas.className = state.tool === 'move' && state.a.length ? 'move' : playing ? 'playing' : state.tool === 'drag' ? 'drag' : '';
  $('hint').textContent = state.a.length === 0 ? 'Try a craft, upload a photo of your work, or draw a pose'
    : state.tool === 'move' && !state.move ? (playing || state.frames ? '' : state.image ? 'Drag the picture to where it should go' : 'Drag the drawing, or one stroke, to where it should go')
    : !hasB ? 'Copy A → B, then drag points in B'
    : (state.pose === 'b' && !state.frames && !state.loading) ? (state.image ? 'Drag grid points in B to bend the image, then Generate' : 'Drag points in B, then Generate') : '';
  render();
}

// Swap only the '· playing' / '· paused' tail, so error messages stay untouched (S3).
const playLabel = (on) => { $('status').textContent = $('status').textContent.replace(/· (playing|paused)$/, `· ${on ? 'playing' : 'paused'}`); };
function stop() { clearInterval(state.timer); state.timer = null; playLabel(false); }

// Any edit after generating: clear frames, stop playback, ignore in-flight responses.
function invalidate() {
  state.dirty = true;
  state.edits++; // lets a slow image load see that the user kept working meanwhile
  const hadResult = state.loading || state.frames;
  if (state.loading) { state.req++; state.loading = false; }
  if (state.frames) { stop(); state.frames = null; state.cycle = []; state.frame = 0; }
  if (hadResult) setStatus('Pose changed: Generate again');
}

// ---------- pointer editing ----------
function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
}

canvas.addEventListener('pointerdown', (e) => {
  // S14: Move works straight from the loop; playback only stops once a real drag starts (see pointermove).
  if (state.timer && state.tool !== 'move') return;
  if (state.scrubbing && state.tool !== 'move') { state.scrubbing = false; }
  const [x, y] = toCanvas(e);
  if (state.tool === 'move') {
    if (!state.a.length) return;
    const k = moveKey(), from = state[k] ?? state[prevKey(k)]; // a new pose starts as a copy of the one before
    const only = state.image ? null : strokeAt(from, x, y); // a stroke, or the whole drawing / picture
    state.move = { x0: x, y0: y, only, k, orig: clone(from), hadB: !!state[k], moved: false };
  } else if (state.tool === 'draw') {
    if (state.pose !== 'a' || state.b) return;
    if (state.a.length >= MAX_STROKES) return setStatus(`Max ${MAX_STROKES} strokes`, 'error');
    state.stroke = [];
    addPoint(state.stroke, x, y);
  } else {
    const hit = nearest(pose(), x, y);
    if (!hit) return;
    state.hist[state.pose].push(pose());
    state.drag = hit;
  }
  canvas.setPointerCapture(e.pointerId);
  render();
});

canvas.addEventListener('pointermove', (e) => {
  const [x, y] = toCanvas(e);
  if (state.move) {
    const m = state.move;
    if (!m.moved) {
      if (Math.hypot(x - m.x0, y - m.y0) <= 3) return; // still a click: change nothing yet
      m.moved = true;
      stop(); state.scrubbing = false; // a real drag: now pause and show the poses
      $('hint').textContent = ''; // the arrow says it all while dragging
      if (m.hadB) state.hist[m.k].push(m.orig); // undo brings back the previous version of this pose
      else if (m.k === 'b') state.hist.a.clear(); // B is born now; undoing strokes in A would break the A/B match
      state.pose = m.k;
      invalidate();
    }
    state[m.k] = shiftPose(m.orig, x - m.x0, y - m.y0, m.only);
    render();
  } else if (state.stroke) { if (addPoint(state.stroke, x, y)) render(); }
  else if (state.drag) {
    const pt = pose()[state.drag.s].points[state.drag.p];
    [pt[0], pt[1]] = [Math.min(W, Math.max(0, x)), Math.min(H, Math.max(0, y))];
    invalidate();
    render();
  }
});

function endPointer() {
  if (state.move) { // S14: let go and it animates from where it was to where you dropped it
    const { moved } = state.move;
    state.move = null;
    if (!moved) { sync(); return; } // a click, not a drag: nothing changed
    sync();
    generate();
    return;
  }
  if (state.stroke) {
    if (state.stroke.length >= 2) {
      state.hist.a.push(state.a);
      state.a.push({ id: nextId(state.a), points: state.stroke });
      invalidate();
    }
    state.stroke = null;
  }
  state.drag = null;
  sync();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

// Keyboard alternative to dragging (WCAG 2.2 2.5.7): [ ] pick a vertex, arrows move it.
function vertices() { return pose().flatMap((stroke, s) => stroke.points.map((_, p) => ({ s, p }))); }
canvas.addEventListener('keydown', (e) => {
  const v = vertices();
  if (state.timer || state.tool !== 'drag' || !v.length) return;
  state.sel %= v.length;
  if (e.key === '[' || e.key === ']') {
    e.preventDefault();
    state.scrubbing = false;
    state.sel = (state.sel + (e.key === ']' ? 1 : v.length - 1)) % v.length;
    return sync();
  }
  const n = e.shiftKey ? 10 : 1;
  const d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
  if (!d) return;
  e.preventDefault();
  state.scrubbing = false;
  state.hist[state.pose].push(pose());
  const { s, p } = v[state.sel], pt = pose()[s].points[p];
  [pt[0], pt[1]] = clamp(pt[0] + d[0], pt[1] + d[1]);
  invalidate();
  sync();
});
canvas.addEventListener('focus', render);
canvas.addEventListener('blur', render);

// ---------- controls ----------
const edit = () => { stop(); state.scrubbing = false; };
$('poseA').onclick = () => { edit(); state.pose = 'a'; state.tool = state.b ? 'drag' : state.tool; sync(); };
$('poseB').onclick = () => { edit(); state.pose = 'b'; state.tool = 'drag'; sync(); };
for (const k of ['c', 'd']) {
  $('pose' + k.toUpperCase()).onclick = () => {
    edit();
    if (!state[k]) { state[k] = clone(state[prevKey(k)]); invalidate(); setStatus(`Pose ${k.toUpperCase()} added: bend or move it, then Generate`); }
    state.pose = k; state.tool = state.tool === 'move' ? 'move' : 'drag';
    sync();
  };
}
// Back to draw mode: clear the image, all poses and frames, and start a fresh drawing.
$('newDrawing').onclick = () => {
  if (state.dirty && state.a.length && !confirm('Start a new drawing? Your current poses will be cleared.')) return;
  stop();
  state.req++; state.load++; // ignore any reply or image still on its way
  if (state.image?.url) URL.revokeObjectURL(state.image.url);
  Object.assign(state, { image: null, a: [], b: null, c: null, d: null, pose: 'a', tool: 'draw', frames: null, cycle: [], frame: 0, loading: false, dirty: false, scrubbing: false, sel: 0 });
  KEYS.forEach((k) => state.hist[k].clear());
  setStatus('New drawing: draw your first pose');
  sync();
};
$('toolDraw').onclick = () => { edit(); state.tool = 'draw'; sync(); };
$('toolDrag').onclick = () => { edit(); state.tool = 'drag'; sync(); };
// Move always edits pose B (when it exists), so a press hits the drawing that is on screen.
$('toolMove').onclick = () => { edit(); state.tool = 'move'; if (state.b && state.pose === 'a') state.pose = 'b'; sync(); };
$('ghost').onchange = (e) => { state.ghost = e.target.checked; render(); };

$('undo').onclick = () => {
  const prev = state.hist[state.pose].pop();
  if (!prev) return;
  state[state.pose] = prev;
  invalidate();
  sync();
};

// Copy the pose before into the selected pose (A → B from A, B → C on C, C → D on D).
$('dup').onclick = () => {
  const to = state.pose === 'a' ? 'b' : state.pose, from = prevKey(to), T = to.toUpperCase();
  if (state[to] && !confirm(`Replace pose ${T} with a fresh copy of ${from.toUpperCase()}?`)) return;
  if (state[to]) state.hist[to].push(state[to]);
  state[to] = clone(state[from]);
  if (to === 'b') state.hist.a.clear(); // undoing strokes in A now would break the A/B match the contract needs
  state.pose = to; state.tool = 'drag';
  invalidate();
  setStatus(`Drag points in ${T} to make the next pose`);
  sync();
};

$('count').oninput = (e) => {
  state.count = Number(e.target.value);
  $('countOut').textContent = state.count;
  invalidate(); sync();
};
function setEasing(e) {
  state.easing = e;
  for (const r of document.querySelectorAll('input[name=easing]')) r.checked = r.value === e;
}
for (const r of document.querySelectorAll('input[name=easing]')) {
  r.onchange = (e) => { state.easing = e.target.value; invalidate(); sync(); };
}

// ---------- generate (S2, S5) ----------
async function generate() {
  if (!ready()) return;
  const id = ++state.req;
  const list = poses();
  state.loading = true;
  setStatus('Generating…', 'busy');
  sync();
  try {
    // One request per neighbouring pair (A->B, B->C, C->D); the API itself is unchanged.
    const replies = await Promise.all(list.slice(1).map(async (b, i) => {
      const res = await fetch('/api/tween', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: list[i], b, count: state.count, easing: state.easing }),
      });
      return { res, body: await res.json().catch(() => null) };
    }));
    if (id !== state.req) return; // pose changed while waiting: ignore stale response
    const bad = replies.find((r) => !r.res.ok);
    if (bad) {
      const msg = bad.res.status < 500 && bad.body?.error?.message ? bad.body.error.message : "Couldn't reach the server. Your work is safe.";
      return fail(msg);
    }
    const frames = joinSegments(replies.map((r) => r.body.frames));
    state.frames = frames;
    state.cycle = pingPong(frames);
    state.frame = 0;
    state.loading = false; // dirty stays: generating is not saving (preset still asks first)
    setStatus(`${list.length > 2 ? `${list.length} poses · ` : ''}${state.count} in-betweens · ${state.easing} · playing`);
    play();
  } catch {
    if (id === state.req) fail("Couldn't reach the server. Your work is safe.");
  }
}
function fail(msg) { state.loading = false; setStatus(msg, 'error'); sync(); }
$('generate').onclick = generate;
$('retry').onclick = () => (state.retry ?? generate)();

// ---------- playback (S3) ----------
function play() {
  stop();
  state.scrubbing = false;
  state.timer = setInterval(() => {
    state.frame = (state.frame + 1) % state.cycle.length;
    $('scrub').value = state.frame;
    $('frameOut').textContent = `frame ${state.frame + 1}/${state.cycle.length}`;
    render();
  }, 1000 / FPS);
  playLabel(true);
  sync();
}
$('play').onclick = () => {
  if (state.timer) { stop(); state.scrubbing = true; sync(); } else play();
};
$('scrub').oninput = (e) => {
  stop();
  state.scrubbing = true;
  state.frame = Number(e.target.value);
  sync();
};

// ---------- preset (S4) ----------
async function loadPreset() {
  if (state.dirty && state.a.length && !confirm('Replace your work with the butterfly?')) return;
  state.retry = loadPreset;
  setStatus('Loading butterfly…', 'busy');
  try {
    const res = await fetch('/seed/butterfly.json');
    if (!res.ok) throw new Error();
    const p = await res.json();
    if (!Array.isArray(p.a) || !matches(p.a, p.b)) throw new Error();
    stop();
    state.req++;
    if (state.image?.url) URL.revokeObjectURL(state.image.url);
    state.load++; // an image still decoding must not replace the butterfly
    Object.assign(state, {
      image: null, a: clone(p.a), b: clone(p.b), c: null, d: null, pose: 'b', tool: 'drag', frames: null, cycle: [], frame: 0,
      loading: false, dirty: false, scrubbing: false,
      count: p.count ?? 24, easing: p.easing ?? 'smooth',
    });
    KEYS.forEach((k) => state.hist[k].clear());
    $('count').value = state.count; $('countOut').textContent = state.count;
    setEasing(state.easing);
    state.retry = null;
    setStatus('Butterfly loaded: press Generate');
    sync();
  } catch {
    setStatus("Couldn't load the butterfly", 'error');
  }
}
$('preset').onclick = loadPreset;

// ---------- image mode (S8) ----------
// A = the image's rest grid, B = a copy to drag. Frames come from the same /api/tween; only the image stays local.
async function useImage(src, label, retry = null) {
  if (state.dirty && state.a.length && !confirm('Replace your work with this image?')) return;
  state.retry = retry;
  setStatus(`Opening ${label}…`, 'busy');
  const load = ++state.load, edits = state.edits;
  const blob = src.startsWith('blob:');
  try {
    const image = await loadImage(src);
    // Decoding is async: a newer image/preset choice or edits made meanwhile win over this load.
    if (load !== state.load || edits !== state.edits) {
      if (blob) URL.revokeObjectURL(src);
      if (load === state.load) setStatus(`${label[0].toUpperCase() + label.slice(1)} not applied: you kept editing while it opened`);
      return;
    }
    stop();
    state.req++;
    if (state.image?.url) URL.revokeObjectURL(state.image.url);
    image.url = blob ? src : null;
    image.label = label;
    Object.assign(state, {
      image, a: clone(image.rest), b: clone(image.rest), c: null, d: null, pose: 'b', tool: 'drag', frames: null, cycle: [], frame: 0,
      loading: false, dirty: false, scrubbing: false, sel: 0,
    });
    KEYS.forEach((k) => state.hist[k].clear());
    state.retry = null;
    setStatus('Image ready: drag grid points in B, then Generate');
    sync();
  } catch {
    if (blob) URL.revokeObjectURL(src);
    if (load === state.load) setStatus(`Couldn't open the ${label}. Use a PNG, JPG or SVG.`, retry ? 'error' : '');
  }
}
const sample = () => useImage('/seed/sample.svg', 'sample image', sample);
$('sample').onclick = sample;
$('upload').onclick = () => $('file').click();
$('file').onchange = (e) => {
  const file = e.target.files[0];
  e.target.value = ''; // picking the same file again still fires change
  if (!file) return;
  const why = rejectFile(file);
  if (why) return setStatus(why);
  useImage(URL.createObjectURL(file), 'image');
};
$('generate').addEventListener('click', () => { state.retry = null; });

// ---------- GIF export (S6) ----------
// Same ping-pong cycle as playback, drawn fresh on white: the S7 ghost and edit handles never appear.
// shortcut: holds every RGBA frame in memory (about 60 MB for 50 frames, 120 MB at 48 inbetweens); stream frames into the encoder if low-memory devices matter.
async function exportGif() {
  if (!state.cycle.length || state.exporting) return;
  state.exporting = true;
  $('download').textContent = 'Encoding…';
  setStatus('Encoding GIF…', 'busy');
  sync();
  await new Promise(requestAnimationFrame); // let "Encoding…" paint before the encode blocks the page
  try {
    const off = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const c = off.getContext('2d', { willReadFrequently: true });
    const frames = state.cycle.map((frame) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      drawFrame(frame, c);
      return c.getImageData(0, 0, W, H).data;
    });
    const gif = encodeGif(frames, { width: W, height: H, delayCs: Math.round(100 / FPS) });
    const url = URL.createObjectURL(new Blob([gif], { type: 'image/gif' }));
    Object.assign(document.createElement('a'), { href: url, download: 'frameflow.gif' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    state.retry = null;
    setStatus(`GIF saved: ${frames.length} frames, ${W}×${H}, loops forever`);
    // S13: the gallery keeps a private copy in this browser.
    const title = state.image ? state.image.label[0].toUpperCase() + state.image.label.slice(1) : 'Drawing';
    document.dispatchEvent(new CustomEvent('frameflow:export', { detail: { gif, title } }));
  } catch {
    state.retry = exportGif;
    setStatus("Couldn't make the GIF. Your animation is safe.", 'error');
  }
  state.exporting = false;
  $('download').textContent = 'Download GIF';
  sync();
}
$('download').onclick = exportGif;

initHobby({ state, useImage, generate, invalidate, setEasing });
initGallery();
sync();
