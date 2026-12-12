import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { makeServer } from '../../scripts/server.mjs';

const example = {
  a: [{id: 'line', points: [[0, 0], [10, 10]]}],
  b: [{id: 'line', points: [[20, 0], [30, 10]]}],
  count: 1,
  easing: 'linear'
};

test('FrameFlow HTTP contract', async t => {
  const server = makeServer().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const url = base + '/api/tween';

  async function post(input, status = 200) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: typeof input === 'string' ? input : JSON.stringify(input)
    });
    assert.equal(response.status, status);
    assert.match(response.headers.get('content-type'), /^application\/json\b/i);
    return response.json();
  }

  await t.test('S2 returns the exact line example', async () => {
    assert.deepEqual(await post(example), {
      frames: [example.a, [{id: 'line', points: [[10, 0], [20, 10]]}], example.b]
    });
  });

  for (const count of [1, 24, 48]) {
    await t.test('S2 includes both endpoints around ' + count + ' in-betweens', async () => {
      const {frames} = await post({...example, count});
      assert.equal(frames.length, count + 2);
      assert.deepEqual(frames[0], example.a);
      assert.deepEqual(frames.at(-1), example.b);
    });
  }

  for (const [easing, x] of [['linear', 16], ['smooth', 10]]) {
    await t.test('S3 quarter frame with ' + easing + ' easing', async () => {
      const b = [{id: 'line', points: [[64, 0], [74, 10]]}];
      const {frames} = await post({...example, b, count: 3, easing});
      assert.equal(frames[1][0].points[0][0], x);
    });
  }

  const invalid = {
    'malformed JSON': '{',
    'mismatched IDs': {...example, b: [{...example.b[0], id: 'other'}]},
    'missing points': {...example, a: [{id: 'line'}]},
    'zero count': {...example, count: 0},
    'excessive count': {...example, count: 49},
    'fractional count': {...example, count: 1.5},
    'unknown easing': {...example, easing: 'bounce'},
    'out-of-range x': {...example, a: [{id: 'line', points: [[641, 0], [10, 10]]}]},
    'out-of-range y': {...example, b: [{id: 'line', points: [[20, -1], [30, 10]]}]}
  };
  for (const [reason, input] of Object.entries(invalid)) {
    await t.test('S5 rejects ' + reason, async () => {
      const {error} = await post(input, 400);
      assert.equal(error.code, 'INVALID_INPUT');
      assert.match(error.message, /\S/);
    });
  }

  await t.test('S5 rejects valid JSON one byte over 1 MiB', async () => {
    const body = JSON.stringify(example).padEnd(1024 ** 2 + 1);
    const {error} = await post(body, 413);
    assert.equal(error.code, 'TOO_LARGE');
  });

  await t.test('S5 rejects GET on the tween endpoint', async () => {
    assert.equal((await fetch(url)).status, 405);
  });

  await t.test('S4 butterfly preset generates 26 frames', async () => {
    const response = await fetch(base + '/seed/butterfly.json');
    assert.equal(response.status, 200);
    const preset = await response.json();
    assert.equal(preset.count, 24);
    assert.equal(preset.easing, 'smooth');
    const {frames} = await post(preset);
    assert.equal(frames.length, 26);
    assert.deepEqual(frames[0], preset.a);
    assert.deepEqual(frames.at(-1), preset.b);
  });
});
