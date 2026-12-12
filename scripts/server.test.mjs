import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { handleRequest, makeServer } from './server.mjs';

test('reject private paths and incorrect tween methods', async () => {
  for (const url of ['/.env','/../package.json','/%2e%2e%2fpackage.json','/scripts/server.mjs','/api/tween']) {
    let status, body;
    await handleRequest({url,method:'GET'},{
      writeHead(code) { status=code; },
      end(data) { body=JSON.parse(data); }
    });
    assert.equal(status,url==='/api/tween'?405:404);
    assert.ok(body.error.message);
  }
});

test('live HTTP routing', {skip: !process.env.CI && !process.env.LIVE_HTTP}, async t => {
  const server = makeServer().listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const url = 'http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(url+'/api/tween')).status,405);
  assert.equal((await fetch(url+'/.env')).status,404);
});
