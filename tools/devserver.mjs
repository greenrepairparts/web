// Lokální vývojový server: statický web + /api funkce jako na Vercelu.
// node tools/devserver.mjs [port]   (databáze PGlite a fotky ve složce .dev/)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.argv[2] || 8790;
process.env.GP_HESLO ??= 'test';
process.env.GP_DEV_BLOB_DIR ??= path.join(ROOT, '.dev/blob');
process.env.GP_DEV_DB ??= path.join(ROOT, '.dev/db');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const REWRITES = [[/^\/(de\/|en\/)?pas\/[^/]+$/, (m) => `/${m[1] || ''}pas/index.html`]];

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice(5).replace(/\/$/, '');
      if (!/^[a-z]+$/.test(name)) { res.writeHead(404).end(); return; }
      const mod = await import(pathToFileURL(path.join(ROOT, 'api', name + '.js')).href);
      const fn = mod[req.method];
      if (!fn) { res.writeHead(405).end(); return; }
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
      const r = await fn(new Request(url, { method: req.method, headers: req.headers, body }));
      const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
      res.writeHead(r.status, h).end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.startsWith('/.dev/blob/')) p = path.join(process.env.GP_DEV_BLOB_DIR, p.slice(11));
    else {
      for (const [re, to] of REWRITES) { const m = p.match(re); if (m) p = to(m); }
      if (p.endsWith('/')) p += 'index.html';
      p = path.join(ROOT, p);
    }
    if (!fs.existsSync(p)) { res.writeHead(404).end('404'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }).end(fs.readFileSync(p));
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'content-type': 'application/json' }).end(JSON.stringify({ error: String(e.message || e) }));
  }
}).listen(PORT, () => console.log('dev http://localhost:' + PORT));
