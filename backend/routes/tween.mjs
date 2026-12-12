import { validateTween } from '../models/tween.mjs';

const limit = 1024 * 1024;

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {'Content-Type': 'application/json'});
  res.end(json);
}

export async function handleTween(req, res, generate) {
  const chunks = [];
  let bytes = 0;
  // Leave the socket open to send the 413, draining any remaining body.
  for await (const chunk of req.iterator({destroyOnReturn: false})) {
    bytes += chunk.length;
    if (bytes > limit) {
      req.resume();
      return send(res, 413, {error: {code: 'TOO_LARGE', message: 'Limit the body to 1 MiB.'}});
    }
    chunks.push(chunk);
  }

  let input;
  try {
    input = validateTween(JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks))));
  } catch (err) {
    const message = err instanceof RangeError ? err.message : 'Send valid UTF-8 JSON.';
    return send(res, 400, {error: {code: 'INVALID_INPUT', message}});
  }
  send(res, 200, generate(input));
}
