// Keep going (S13): a private gallery of your last 12 GIFs (IndexedDB, this browser only, never uploaded)
// and a daily prompt with a hobby-friendly idea. The editor fires 'frameflow:export' after each GIF export.
export const MAX_ITEMS = 12;

export const PROMPTS = [
  'Photograph your latest knit and make it wave.',
  'Make a basket, bowl or pot sway like it is dancing.',
  'Bring a sketchbook doodle to life with Flutter.',
  'Make a watercolour sky breathe.',
  'Animate something you made years ago.',
  'Pick a craft sample and try every motion. Which feels most alive?',
  'Upload a photo of a friend’s handmade gift and send them the GIF.',
  'Draw a bird in two poses and make it flap.',
  'Make your quilt or blanket ripple with Wave.',
  'Try Linear, then Smooth, on the same motion. Feel the difference.',
  'Bend the grid by hand: give your pottery a little wobble.',
  'Make a flower painting lean towards the sun.',
  'Animate the first thing you ever made.',
  'Take the Learn lesson on squash and stretch, then use it on your own photo.',
];

// Same prompt for everyone on a given (local) day, a different one tomorrow.
export function dailyPrompt(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return PROMPTS[((day % PROMPTS.length) + PROMPTS.length) % PROMPTS.length];
}

// Newest first; anything past `max` is dropped (oldest go first).
export const keepNewest = (items, max = MAX_ITEMS) => [...items].sort((a, b) => b.created - a.created).slice(0, max);

// ---------- IndexedDB (browser only) ----------
const open = () => new Promise((ok, fail) => {
  const req = indexedDB.open('frameflow', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('gifs', { keyPath: 'id', autoIncrement: true });
  req.onsuccess = () => ok(req.result);
  req.onerror = () => fail(req.error);
});
async function tx(mode, run) {
  const db = await open();
  return new Promise((ok, fail) => {
    const t = db.transaction('gifs', mode), store = t.objectStore('gifs');
    const out = run(store);
    t.oncomplete = () => { db.close(); ok(out?.result ?? out); };
    t.onerror = () => { db.close(); fail(t.error); };
  });
}
export const listGifs = () => tx('readonly', (s) => s.getAll()).then((all) => keepNewest(all, Infinity));
export const deleteGif = (id) => tx('readwrite', (s) => s.delete(id));
export async function addGif(entry) {
  await tx('readwrite', (s) => s.add(entry));
  const all = await listGifs();
  await Promise.all(all.slice(MAX_ITEMS).map((e) => deleteGif(e.id)));
}

// ---------- UI ----------
export function initGallery() {
  const $ = (id) => document.getElementById(id);
  $('dailyPrompt').textContent = `Today’s idea: ${dailyPrompt()}`;
  const urls = [];

  async function render() {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    let items = [];
    try { items = await listGifs(); } catch { $('galleryList').textContent = 'Your browser blocked local storage, so the gallery is off.'; return; }
    $('galleryCount').textContent = items.length ? `${items.length} of ${MAX_ITEMS}` : '';
    $('galleryList').replaceChildren(...(items.length ? items.map((it) => {
      const url = URL.createObjectURL(it.gif); urls.push(url);
      const fig = document.createElement('figure');
      const img = Object.assign(document.createElement('img'), { src: url, alt: `${it.title}, saved ${new Date(it.created).toLocaleString()}`, loading: 'lazy' });
      const cap = Object.assign(document.createElement('figcaption'), { textContent: `${it.title} · ${new Date(it.created).toLocaleDateString()}` });
      const dl = Object.assign(document.createElement('a'), { href: url, download: `frameflow-${it.id}.gif`, textContent: 'Download' });
      const del = Object.assign(document.createElement('button'), { textContent: 'Delete', title: 'Delete from this browser' });
      del.onclick = async () => { await deleteGif(it.id); render(); };
      fig.append(img, cap, dl, del);
      return fig;
    }) : [Object.assign(document.createElement('p'), { className: 'meta', textContent: 'GIFs you download appear here. They stay on this computer.' })]));
  }

  document.addEventListener('frameflow:export', async (e) => {
    try { await addGif({ created: Date.now(), title: e.detail.title, gif: new Blob([e.detail.gif], { type: 'image/gif' }) }); } catch { return; }
    if (!$('galleryPanel').hidden) render();
  });
  $('galleryBtn').onclick = () => {
    const open = $('galleryPanel').hidden;
    $('galleryPanel').hidden = !open;
    $('galleryBtn').setAttribute('aria-expanded', open);
    if (open) { render(); $('galleryPanel').focus({ preventScroll: true }); $('galleryPanel').scrollIntoView({ block: 'nearest' }); }
  };
}
