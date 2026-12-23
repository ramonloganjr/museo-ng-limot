/**
 * A plain static server for tests. It reads the same `_headers` file Cloudflare reads and
 * compresses the same file types: https://developers.cloudflare.com/speed/optimization/content/compression/. CSV is not one of them. Like Cloudflare's static files, it answers a request for part of a file with all of it. So budgets and security headers are measured, not assumed.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.zip': 'application/zip', '.csv': 'text/csv; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};
const COMPRESS = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml', '.webmanifest', '.wasm']);

type Rule = { test: RegExp; set: [string, string][]; drop: string[] };
export function parseHeaders(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ test: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace('*', '.*')}$`), set: [], drop: [] });
    else if (line.trim().startsWith('! ')) rules.at(-1)!.drop.push(line.trim().slice(2).toLowerCase());
    else { const i = line.indexOf(':'); rules.at(-1)!.set.push([line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim()]); }
  }
  return rules;
}

export function serve(dir: string, port = 0): Promise<{ url: string; server: Server; close: () => Promise<void> }> {
  const root = resolve(dir);
  const headerFile = join(root, '_headers');
  const rules = existsSync(headerFile) ? parseHeaders(readFileSync(headerFile, 'utf8')) : [];
  const cache = new Map<string, Buffer>();
  const server = createServer((req, res) => {
    let path = '';
    try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); } catch { /* A broken address, such as /%zz. */ }
    let file = normalize(join(root, path));
    if (!path || path.includes('\0') || !`${file}${sep}`.startsWith(root + sep)) { res.writeHead(400).end(); return; }
    let status = 200;
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith('/')) { res.writeHead(307, { location: `${path}/` }).end(); return; }
      file = join(file, 'index.html');
    }
    if (!existsSync(file) || path === '/_headers') { status = 404; file = join(root, '404.html'); }
    if (!existsSync(file)) { res.writeHead(404).end('Not found'); return; }
    const ext = extname(file);
    const headers: Record<string, string> = { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' };
    for (const r of rules) {
      if (!r.test.test(path)) continue;
      for (const d of r.drop) delete headers[d];
      for (const [k, v] of r.set) headers[k] = v;
    }
    const zip = COMPRESS.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding']));
    const key = `${file}|${zip}|${statSync(file).mtimeMs}`;
    if (!cache.has(key)) cache.set(key, zip ? gzipSync(readFileSync(file), { level: 6 }) : readFileSync(file));
    const body = cache.get(key)!;
    if (zip) { headers['content-encoding'] = 'gzip'; headers['vary'] = 'accept-encoding'; }
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.setHeader('content-length', body.length);
    res.writeHead(status).end(req.method === 'HEAD' ? undefined : body);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => {
    const a = server.address();
    ok({ url: `http://127.0.0.1:${typeof a === 'object' && a ? a.port : port}`, server, close: () => new Promise((d) => { server.closeAllConnections(); server.close(() => d()); }) });
  }));
}

if (process.argv[1]?.endsWith('serve.ts')) {
  const { url } = await serve(process.argv[2] ?? 'dist', Number(process.argv[3] ?? 4321));
  console.log(`Serving ${process.argv[2] ?? 'dist'} at ${url}`);
}
