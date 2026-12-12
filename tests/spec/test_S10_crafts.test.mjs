// S10: four craft samples, each a safe, small, well-formed SVG served by the app.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import test from 'node:test';
import { makeServer } from '../../scripts/server.mjs';

const CRAFTS = ['basket', 'knit', 'watercolour', 'pot'];
const read = (name) => readFile(new URL(`../../seed/crafts/${name}.svg`, import.meta.url), 'utf8');

function assertWellFormed(markup, name) {
  const tags = markup.replace(/<!--[\s\S]*?-->/g, '').match(/<\/?[A-Za-z][^>]*>/g) ?? [];
  const stack = [];
  for (const tag of tags) {
    const tagName = tag.match(/^<\/?([A-Za-z][\w:-]*)/)[1];
    if (tag.startsWith('</')) assert.equal(stack.pop(), tagName, `${name}: unbalanced ${tag}`);
    else if (!tag.endsWith('/>')) stack.push(tagName);
  }
  assert.deepEqual(stack, [], `${name}: unclosed elements`);
}

test('S10: four craft SVGs are small, safe, well-formed and titled', async () => {
  for (const name of CRAFTS) {
    const svg = await read(name);
    assert.ok(Buffer.byteLength(svg) < 50 * 1024, `${name} must be under 50 KB`);
    assert.match(svg, /^\s*<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${name}: svg root`);
    assert.match(svg, /viewBox="0 0 400 300"/, `${name}: 400x300 viewBox`);
    assert.match(svg, /<title\b[^>]*>[^<]+<\/title>/, `${name}: accessible title`);
    assert.doesNotMatch(svg, /<script\b|<foreignObject\b|\son[a-z]+=/i, `${name}: no scripts or handlers`);
    assert.doesNotMatch(svg, /(?:href|src)="(?!#)/i, `${name}: only internal #references`);
    assert.doesNotMatch(svg, /url\((?!#)/i, `${name}: no external url()`);
    assertWellFormed(svg, name);
  }
});

test('S10: the server serves each craft as image/svg+xml', async (t) => {
  const server = makeServer().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const name of CRAFTS) {
    const res = await fetch(`${base}/seed/crafts/${name}.svg`);
    assert.equal(res.status, 200, name);
    assert.match(res.headers.get('content-type'), /^image\/svg\+xml/);
    assert.equal(await res.text(), await read(name));
  }
});
