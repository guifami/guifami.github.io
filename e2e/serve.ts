// node e2e/serve.ts [port]: serves dist/ the way GitHub Pages does, with its own 404 page and no special headers.
// One difference: the browser asks every time if there is something newer, because here a new version may come every minute.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('../dist/plugado/browser/', import.meta.url));
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const port = Number(process.argv[2] ?? 4300);
createServer((request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url!, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(ROOT, path);
  let status = 200;
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) return void response.writeHead(301, { location: `${path}/` }).end();
    file = join(file, 'index.html');
  }
  if (!existsSync(file)) [status, file] = [404, existsSync(join(ROOT, '404.html')) ? join(ROOT, '404.html') : join(ROOT, '404/index.html')];
  if (!existsSync(file)) return void response.writeHead(404).end('not built');
  // GitHub Pages sends text compressed.
  const zip = /\.(html|js|css|json|svg|txt|xml)$/.test(file) && /gzip/.test(String(request.headers['accept-encoding']));
  const body = readFileSync(file);
  const etag = `"${createHash('sha256').update(body).digest('hex').slice(0, 16)}"`;
  if (status === 200 && request.headers['if-none-match'] === etag) return void response.writeHead(304, { etag, 'cache-control': 'no-cache' }).end();
  response.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': status === 200 ? 'no-cache' : 'no-store', etag, ...(zip ? { 'content-encoding': 'gzip' } : {}) }).end(zip ? gzipSync(body) : body);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
