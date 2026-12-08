import { randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import QRCode from 'qrcode';

const directory = process.env.LAB_DATA_DIR || fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(join(directory, 'lab.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, presenter TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY, room TEXT NOT NULL, variant TEXT NOT NULL, response TEXT
  );
  CREATE TABLE IF NOT EXISTS impressions (
    room TEXT NOT NULL, id TEXT NOT NULL, response TEXT NOT NULL, PRIMARY KEY(room, id)
  );
`);

const roomByCode = db.prepare('SELECT * FROM rooms WHERE code = ?');
const findAttempt = db.prepare('SELECT * FROM attempts WHERE room = ? AND id = ?');
const countAttempts = db.prepare('SELECT count(*) AS count FROM attempts WHERE room = ?');
const getAttempts = db.prepare('SELECT variant, response FROM attempts WHERE room = ? AND response IS NOT NULL');
const getImpressions = db.prepare('SELECT response FROM impressions WHERE room = ?');
const menus = new Set(['home', 'courses', 'documents', 'profile']);
const clip = (value, limit = 140) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const time = value => typeof value === 'number' && Number.isFinite(value)
  ? Math.round(Math.max(0, Math.min(90000, value))) : null;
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

function reply(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function body(req) {
  let payload = '';
  for await (const chunk of req) {
    payload += chunk;
    if (Buffer.byteLength(payload) > 8192) throw new Error('Payload too large');
  }
  const data = JSON.parse(payload || '{}');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid body');
  return data;
}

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
  if (method === 'POST' && url.pathname === '/api/rooms') {
    let code;
    do { code = randomBytes(3).toString('hex').toUpperCase(); } while (roomByCode.get(code));
    const presenter = randomBytes(24).toString('hex');
    db.prepare('INSERT INTO rooms VALUES (?, ?)').run(code, presenter);
    return reply(res, 201, { code, presenter });
  }

  const match = /^\/api\/rooms\/([A-F0-9]{6})(?:\/(join|attempt|impression|results|qr))?$/.exec(url.pathname);
  if (!match) return reply(res, 404, { error: 'Page not found.' });
  const [, code, action] = match;
  const room = roomByCode.get(code);
  if (!room) return reply(res, 404, { error: 'Room not found. Check the class code.' });
  if (method === 'GET' && !action) return reply(res, 200, { code });

  if (method === 'GET' && action === 'qr') {
    const target = url.searchParams.get('url') || '';
    if (target.length > 360 || !/^https?:\/\//.test(target)) return reply(res, 400, { error: 'Invalid link.' });
    const buffer = await QRCode.toBuffer(target, { margin: 2, width: 260 });
    res.setHeader('Content-Type', 'image/png');
    return res.end(buffer);
  }

  if (method === 'POST' && action === 'join') {
    const id = randomUUID();
    const variant = countAttempts.get(code).count % 2 === 0 ? 'A' : 'B';
    db.prepare('INSERT INTO attempts (id, room, variant) VALUES (?, ?, ?)').run(id, code, variant);
    return reply(res, 201, { id, variant });
  }

  if (method === 'POST' && action === 'attempt') {
    const data = await body(req);
    const attempt = findAttempt.get(code, clip(data.id, 40));
    if (!attempt) return reply(res, 404, { error: 'Attempt not found.' });
    if (attempt.response) return reply(res, 200, { saved: true });
    const path = Array.isArray(data.path) ? data.path.filter(item => menus.has(item)).slice(0, 30) : [];
    const completed = data.completed === true && path.includes('documents');
    const response = {
      path,
      predicted: menus.has(data.predicted) ? data.predicted : '',
      first: path[0] ?? '',
      completed,
      firstMs: path.length ? time(data.firstMs) : null,
      elapsedMs: completed ? time(data.elapsedMs) : null,
      ease: [1, 2, 3, 4, 5].includes(data.ease) ? data.ease : null,
      quote: clip(data.quote),
    };
    db.prepare('UPDATE attempts SET response = ? WHERE id = ?').run(JSON.stringify(response), attempt.id);
    return reply(res, 200, { saved: true });
  }

  if (method === 'POST' && action === 'impression') {
    const data = await body(req);
    const id = clip(data.id, 40);
    const response = { offer: clip(data.offer), next: clip(data.next) };
    const noticed = clip(data.noticed);
    if (noticed) response.noticed = noticed;
    if (data.stimulus === 'sweet-tape') response.stimulus = data.stimulus;
    if (!id || !response.offer || !response.next) return reply(res, 400, { error: 'Answer both questions.' });
    db.prepare('INSERT OR IGNORE INTO impressions VALUES (?, ?, ?)').run(code, id, JSON.stringify(response));
    return reply(res, 200, { saved: true });
  }

  if (method === 'GET' && action === 'results') {
    if (req.headers.authorization !== `Bearer ${room.presenter}`) return reply(res, 403, { error: 'Presenter access is required.' });
    return reply(res, 200, {
      attempts: getAttempts.all(code).map(({ variant, response }) => ({ variant, ...JSON.parse(response) })),
      impressions: getImpressions.all(code).map(({ response }) => JSON.parse(response)),
    });
  }

  return reply(res, 405, { error: 'Method not allowed.' });
}

const server = createServer((req, res) => handle(req, res).catch(error => {
  if (error instanceof SyntaxError || ['Payload too large', 'Invalid body'].includes(error.message)) {
    return reply(res, 400, { error: 'The submitted data was invalid.' });
  }
  console.error(error);
  return reply(res, 500, { error: 'The lab server could not complete the request.' });
}));
server.listen(Number(process.env.PORT || 4173), process.env.HOST || '0.0.0.0', () => {
  console.log(`Interaction Lab listening on port ${server.address().port}`);
});
