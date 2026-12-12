import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2'};
function error(res,status,code,message) {
  res.writeHead(status,{'Content-Type':'application/json'});
  res.end(JSON.stringify({error:{code,message}}));
}

export function makeServer() { return createServer(handleRequest); }
export async function handleRequest(req,res) {
    try {
      const path = req.url.split('?')[0];
      if (path === '/api/tween') {
        if (req.method !== 'POST') return error(res,405,'METHOD','Use POST');
        const core = new URL('../backend/core/tween.mjs',import.meta.url);
        const route = new URL('../backend/routes/tween.mjs',import.meta.url);
        if (!existsSync(core) || !existsSync(route)) return error(res,503,'UNAVAILABLE','Waiting for core and route modules');
        const {handleTween} = await import(route);
        const {tween} = await import(core);
        await handleTween(req,res,tween);
        return;
      }
      if (req.method !== 'GET') return error(res,405,'METHOD','Use GET');
      const file = path === '/' ? '/index.html' : path;
      const mime = types[extname(file)];
      if (!mime || !/^\/(?:[\w-]+\/)*[\w.-]+$/.test(file)) return error(res,404,'MISSING','Unknown asset');
      const root = file.startsWith('/seed/') ? '..' : '../frontend';
      const data = await readFile(new URL(root+file,import.meta.url));
      res.writeHead(200,{'Content-Type':mime});
      res.end(data);
    } catch (err) {
      if (res.headersSent) return res.destroy();
      if (err.code === 'ENOENT') return error(res,404,'MISSING','Asset unavailable');
      error(res,500,'INTERNAL','Request failed');
    }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 on a cloud host
  makeServer().listen(port,host,()=>console.log('FrameFlow http://'+host+':'+port));
}
