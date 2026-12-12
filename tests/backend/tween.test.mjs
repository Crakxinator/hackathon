import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {handleTween} from '../../backend/routes/tween.mjs';

const a = [{id: 'line', points: [[0, 0], [10, 10]]}];
const b = [{id: 'line', points: [[20, 0], [30, 10]]}];
const example = {a, b, count: 1, easing: 'linear'};
const output = {frames: [a, [{id: 'line', points: [[10, 0], [20, 10]]}], b]};
const calls = [];
const server = createServer((req, res) => handleTween(req, res, input => {
  calls.push(input);
  return output;
}));

before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
after(() => server.close());

async function post(body, status) {
  const previous = calls.length;
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/tween', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  const result = await response.json();
  if (status === 200) {
    assert.deepEqual(result, output);
    assert.equal(calls.length, previous + 1);
    return calls.at(-1);
  }
  assert.equal(calls.length, previous);
  assert.deepEqual(result, {error: {
    code: status === 413 ? 'TOO_LARGE' : 'INVALID_INPUT', message: result.error.message
  }});
  assert.match(result.error.message, /\S/);
}

test('S2 passes only contract fields to the generator and returns its frames', async () => {
  assert.deepEqual(await post({...example, extra: true, a: [{...a[0], color: 'red'}]}, 200), example);
  const strokes = Array.from({length: 64}, (_, i) => ({
    id: String(i).padStart(32, 'x'), points: Array(256).fill([640, 480])
  }));
  strokes[0].points[0] = [0.125, 1.75];
  for (const count of [24, 48]) {
    const input = {a: strokes, b: strokes, count, easing: 'smooth'};
    assert.deepEqual(await post(input, 200), input);
  }
});

test('S5 rejects malformed JSON, invalid options and mismatched poses', async () => {
  for (const body of ['{', '', null, '[]']) await post(body, 400);
  const other = {...a[0], id: 'other'};
  for (const patch of [
    {count: 0}, {count: 49}, {count: 1.5}, {count: '1'}, {easing: 'fast'},
    {a: null}, {b: [null]}, {a: [], b: []}, {a: [{id: 'line'}]},
    {b: [other]}, {b: [...b, other]}, {a: [...a, other], b: [other, ...b]},
    {a: [...a, ...a], b: [...b, ...b]},
    {b: [{id: 'line', points: [...b[0].points, [1, 2]]}]}
  ]) await post({...example, ...patch}, 400);
});

test('S5 rejects out-of-range values even when poses match', async () => {
  const reject = strokes => post({...example, a: strokes, b: strokes}, 400);
  await reject(Array.from({length: 65}, (_, i) => ({...a[0], id: String(i)})));
  for (const id of ['', 1, 'x'.repeat(33)]) await reject([{...a[0], id}]);
  for (const points of [[[0, 0]], Array(257).fill([1, 2])]) await reject([{id: 'x', points}]);
  for (const point of [null, [0], [1, 2, 3], ['1', 0], [0, null], [-1, 0], [641, 0], [0, -1], [0, 481]]) {
    await reject([{id: 'x', points: [[0, 0], point]}]);
  }
  await post(JSON.stringify(example).replace('[0,0]', '[1e999,0]'), 400);
});

test('S5 measures the inclusive 1 MiB limit in bytes', async () => {
  const json = JSON.stringify({...example, note: '\u00e9'});
  const full = json + ' '.repeat(1024 ** 2 - Buffer.byteLength(json));
  assert.deepEqual(await post(full, 200), example);
  await post(full + ' ', 413);
});
