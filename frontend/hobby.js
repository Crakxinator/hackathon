// Hobby studio (S9 S10 S12): craft picker, one-click motions and the Learn panel, wired onto the editor.
// The editor passes in its state and actions; everything still goes through the same /api/tween (no API change).
import { MOTIONS, applyMotion } from './lib/motions.mjs';
import { LESSONS } from './lessons.mjs';

const $ = (id) => document.getElementById(id);
const CRAFTS = { basket: 'woven basket', knit: 'knitted scarf', watercolour: 'watercolour', pot: 'clay pot' };

export function initHobby({ state, useImage, generate, invalidate, setEasing }) {
  // S10: a craft opens like any image, so it can be bent by hand or with a motion.
  const openCraft = (name) => useImage(`/seed/crafts/${name}.svg`, CRAFTS[name], () => openCraft(name));
  $('craft').onchange = (e) => { const name = e.target.value; e.target.value = ''; if (CRAFTS[name]) openCraft(name); };

  // New poses from a motion or a lesson. Undo in B brings back the previous B; it is not the user's own work,
  // so it doesn't count as unsaved (switching craft then asks no question).
  function animate(a, b) {
    const dirty = state.dirty;
    state.hist.b.push(state.b);
    Object.assign(state, { a, b, c: null, d: null, pose: 'b', tool: 'drag' }); // a motion is a fresh A-B pair
    invalidate();
    state.dirty = dirty;
    generate();
  }

  // S9: one button per motion, shown in image mode only (the editor's sync toggles #motion).
  for (const [name, m] of Object.entries(MOTIONS)) {
    const btn = Object.assign(document.createElement('button'), { textContent: m.label, title: m.hint });
    btn.onclick = () => state.image && animate(structuredClone(state.image.rest), applyMotion(state.image.rest, name));
    $('motionButtons').append(btn);
  }

  // S12: each lesson works on the open image, or opens its own craft first.
  for (const l of LESSONS) {
    const item = document.createElement('article');
    const show = Object.assign(document.createElement('button'), { textContent: 'Show me' });
    item.append(Object.assign(document.createElement('h3'), { textContent: l.title }),
      Object.assign(document.createElement('p'), { textContent: l.text }), show);
    show.onclick = async () => {
      if (!state.image) await openCraft(l.craft);
      if (!state.image) return; // cancelled or failed: useImage already said why
      setEasing('smooth');
      const { a, b } = l.poses(state.image.rest);
      animate(a, b);
      $('canvas').scrollIntoView({ block: 'nearest' }); // phones: the canvas sits above the lessons
    };
    $('lessons').append(item);
  }
  $('learn').onclick = () => {
    const open = $('learnPanel').hidden;
    $('learnPanel').hidden = !open;
    $('learn').setAttribute('aria-expanded', open);
    if (open) { $('learnPanel').focus({ preventScroll: true }); $('learnPanel').scrollIntoView({ block: 'nearest' }); }
  };
}
