import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const projectRoot = fileURLToPath(new URL('../..', import.meta.url));
const sampleUrl = new URL('../../seed/sample.svg', import.meta.url);
const baseUrl = process.env.FRAMEFLOW_BASE_URL ?? 'http://127.0.0.1:3000';
const markup = await readFile(sampleUrl, 'utf8');

function assertWellFormedSvg(markup) {
  const withoutComments = markup.replace(/<!--[\s\S]*?-->/g, '');
  const tags = withoutComments.match(/<\/?[A-Za-z][^>]*>/g) ?? [];
  const stack = [];

  for (const tag of tags) {
    const name = tag.match(/^<\/?([A-Za-z][\w:-]*)/)?.[1];
    assert.ok(name, `invalid XML tag: ${tag}`);
    if (tag.startsWith('</')) {
      assert.equal(stack.pop(), name, `unbalanced closing tag ${tag}`);
    } else if (!tag.endsWith('/>')) {
      stack.push(name);
    }
  }

  assert.deepEqual(stack, [], 'all SVG elements must be closed');
  assert.match(markup, /^\s*<svg\b/);
  assert.match(markup, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(markup, /viewBox="0 0 400 300"/);
  assert.match(markup, /<path\b/);
  assert.match(markup, /<\/svg>\s*$/);
  assert.doesNotMatch(markup, /<script\b/i);
  assert.doesNotMatch(markup, /\bhref="https?:\/\//i);
}

test('S8 sample is a valid filled butterfly SVG', () => {
  assert.ok(Buffer.byteLength(markup, 'utf8') < 50 * 1024, 'sample must be under 50 KB');
  assertWellFormedSvg(markup);
  assert.equal((markup.match(/fill="url\(#(?:upper|lower)(?:Left|Right)\)"/g) ?? []).length, 4, 'all four wings must be filled');
});

test('S8 sample is served at /seed/sample.svg', async (t) => {
  const sampleEndpoint = `${baseUrl.replace(/\/$/, '')}/seed/sample.svg`;
  const fetchSample = async () => {
    try {
      return await fetch(sampleEndpoint, { signal: AbortSignal.timeout(500) });
    } catch {
      return null;
    }
  };

  let response = await fetchSample();
  let server;
  if (!response && !process.env.FRAMEFLOW_BASE_URL) {
    server = spawn(process.execPath, ['scripts/server.mjs'], {
      cwd: projectRoot,
      stdio: 'ignore',
      windowsHide: true,
    });
    t.after(() => server.kill());

    for (let attempt = 0; attempt < 50 && !response; attempt += 1) {
      await delay(100);
      response = await fetchSample();
    }
  }

  assert.ok(response, 'app server did not respond at the configured base URL');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /image\/svg\+xml/i);
  assert.equal(await response.text(), markup);
});
