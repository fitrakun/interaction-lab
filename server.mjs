import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { classroomApi } from './lib/classroom-api.mjs';
import { queries } from './lib/classroom-queries.mjs';

const directory = process.env.LAB_DATA_DIR || fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(join(directory, 'lab.sqlite'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec(await readFile(new URL('./cloudflare/schema.sql', import.meta.url), 'utf8'));
const statements = Object.fromEntries(Object.entries(queries).map(([name, sql]) => [name, db.prepare(sql)]));
const api = classroomApi((name, ...values) => statements[name].all(...values));
const files = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['public/app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['public/style.css', 'text/css; charset=utf-8']],
  ['/nihon-buyo.webp', ['public/nihon-buyo.webp', 'image/webp']],
  ['/sweet-tape-study.webp', ['public/sweet-tape-study.webp', 'image/webp']],
  ['/fonts/plex.woff2', ['node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2', 'font/woff2']],
  ['/fonts/poppins.woff2', ['node_modules/@fontsource/poppins/files/poppins-latin-400-normal.woff2', 'font/woff2']],
  ['/fonts/poppins-bold.woff2', ['node_modules/@fontsource/poppins/files/poppins-latin-600-normal.woff2', 'font/woff2']],
  ['/sample-certificate.txt', ['public/sample-certificate.txt', 'text/plain; charset=utf-8']],
  ['/sample-certificate.pdf', ['public/sample-certificate.pdf', 'application/pdf']],
]);

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const method = req.method;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'");
  if (method === 'GET' && files.has(url.pathname)) {
    const [file, type] = files.get(url.pathname);
    const bytes = await readFile(new URL(file, import.meta.url));
    res.setHeader('Content-Type', type);
    if (url.pathname === '/sample-certificate.txt') res.setHeader('Content-Disposition', 'attachment; filename="sample-certificate.txt"');
    if (url.pathname === '/sample-certificate.pdf') res.setHeader('Content-Disposition', 'attachment; filename="sample-certificate.pdf"');
    if (type === 'font/woff2' || type === 'image/webp') res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.end(bytes);
  }
  const init = { method, headers: req.headers };
  if (method !== 'GET' && method !== 'HEAD') {
    init.body = Readable.toWeb(req);
    init.duplex = 'half';
  }
  const response = await api(new Request(url, init));
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.writeHead(response.status);
  res.end(Buffer.from(await response.arrayBuffer()));
}

const server = createServer((req, res) => handle(req, res).catch(error => {
  console.error(error);
  res.writeHead(500);
  res.end('The lab server could not complete the request.');
}));
server.listen(Number(process.env.PORT || 4173), process.env.HOST || '0.0.0.0', () => {
  console.log(`Interaction Lab listening on port ${server.address().port}`);
});
