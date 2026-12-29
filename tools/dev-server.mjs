// Local run: the site on http://localhost:8080 with the real server code behind /exec, kept in memory.
// Sign-in codes are printed here instead of being emailed.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = fileURLToPath(new URL('../', import.meta.url)), port = Number(process.env.PORT || 8080);
const ctx = vm.createContext({ console, crypto, btoa, atob, TextEncoder, Intl }); ctx.globalThis = ctx;
for (const f of ['docs/demo/shim.js', 'server/Code.gs']) vm.runInContext(readFileSync(join(root, f), 'utf8'), ctx);
ctx.setup();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
createServer((q, r) => {
  if (q.method === 'POST') {
    let b = ''; q.on('data', d => b += d).on('end', () => {
      const n = ctx.GasShim.state.mails.length, out = ctx.doPost({ postData: { contents: b } }).text;
      ctx.GasShim.state.mails.slice(n).forEach(m => console.log(`mail to ${m.to}: ${m.subject}`));
      r.writeHead(200, { 'Content-Type': 'application/json' }).end(out);
    }); return;
  }
  const p = new URL(q.url, 'http://x').pathname;
  if (p === '/config.js') return r.writeHead(200, { 'Content-Type': 'text/javascript' }).end("window.CONFIG={API_URL:'/exec'};");
  const f = normalize(join(root, 'docs', p === '/' ? 'index.html' : decodeURIComponent(p)));
  try { if (!f.startsWith(join(root, 'docs'))) throw 0; const d = readFileSync(f); r.writeHead(200, { 'Content-Type': (types[extname(f)] || 'application/octet-stream') + '; charset=utf-8' }).end(d); } catch { r.writeHead(404).end(); }
}).listen(port, () => console.log(`http://localhost:${port}  (administrator: admin@example.com)`));
