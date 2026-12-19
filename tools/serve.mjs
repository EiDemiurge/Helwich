// Dev server, no packages: every request of the page builds it again from src/, so edit + reload is enough.
//   node tools/serve.mjs [port]      http://localhost:8080/
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build, FILMS, ROOT } from './build.mjs';

const port = +(process.argv[2] ?? process.env.PORT ?? 8080);
http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    if (url === '/' || url === '/helwich.html' || url === '/index.html') {
      const html = build();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(html);
    }
    const film = FILMS.find((f) => url === '/' + f);
    if (film) {
      // videos want byte ranges
      const file = path.join(ROOT, 'films', film), size = fs.statSync(file).size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
      const a = m && m[1] ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1;
      res.writeHead(m ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m ? { 'content-range': `bytes ${a}-${b}/${size}` } : {}) });
      return fs.createReadStream(file, { start: a, end: b }).pipe(res);
    }
    res.writeHead(404).end('not found');
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(e.stack ?? e));
  }
}).listen(port, () => console.log(`Helwich: http://localhost:${port}/  (rebuilt from src/ on every load)`));
