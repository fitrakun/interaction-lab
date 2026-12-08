import { randomBytes, randomUUID } from 'node:crypto';
import QRCode from 'qrcode';

const menus = new Set(['home', 'courses', 'documents', 'profile']);
const clip = (value, limit = 140) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const time = value => typeof value === 'number' && Number.isFinite(value)
  ? Math.round(Math.max(0, Math.min(90000, value))) : null;
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

class InvalidBody extends Error {}

function reply(status, value) {
  return Response.json(value, { status, headers });
}

async function readBody(req) {
  const maxBytes = 8192;
  const chunks = [];
  let size = 0;
  if (req.body) {
    for await (const chunk of req.body) {
      size += chunk.byteLength;
      if (size > maxBytes) throw new InvalidBody();
      chunks.push(chunk);
    }
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString() || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new InvalidBody();
    return data;
  } catch {
    throw new InvalidBody();
  }
}

export function classroomApi(query) {
  return async req => {
    try {
      const url = new URL(req.url);
      const method = req.method;
      if (method === 'POST' && url.pathname === '/api/rooms') {
        const presenter = randomBytes(24).toString('hex');
        for (let attempt = 0; attempt < 8; attempt++) {
          const code = randomBytes(3).toString('hex').toUpperCase();
          if ((await query('createRoom', code, presenter)).length) return reply(201, { code, presenter });
        }
        return reply(503, { error: 'Could not create a room. Try again.' });
      }

      const match = /^\/api\/rooms\/([A-F0-9]{6})(?:\/(join|attempt|impression|results|qr))?$/.exec(url.pathname);
      if (!match) return reply(404, { error: 'Page not found.' });
      const [, code, action] = match;
      const [room] = await query('room', code);
      if (!room) return reply(404, { error: 'Room not found. Check the class code.' });
      if (method === 'GET' && !action) return reply(200, { code });

      if (method === 'GET' && action === 'qr') {
        const target = url.searchParams.get('url') || '';
        if (target.length > 360 || !/^https?:\/\//.test(target)) return reply(400, { error: 'Invalid link.' });
        const png = await QRCode.toBuffer(target, { margin: 2, width: 260 });
        return new Response(png, { headers: { ...headers, 'Content-Type': 'image/png' } });
      }

      if (method === 'POST' && action === 'join') {
        const id = randomUUID();
        const [{ variant }] = await query('join', id, code, code);
        return reply(201, { id, variant });
      }

      if (method === 'POST' && action === 'attempt') {
        const data = await readBody(req);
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
        const matches = await query('saveAttempt', JSON.stringify(response), code, clip(data.id, 40));
        if (!matches.length) return reply(404, { error: 'Attempt not found.' });
        return reply(200, { saved: true });
      }

      if (method === 'POST' && action === 'impression') {
        const data = await readBody(req);
        const id = clip(data.id, 40);
        const response = { offer: clip(data.offer), next: clip(data.next) };
        const noticed = clip(data.noticed);
        if (noticed) response.noticed = noticed;
        if (data.stimulus === 'sweet-tape') response.stimulus = data.stimulus;
        if (!id || !response.offer || !response.next) return reply(400, { error: 'Answer both questions.' });
        await query('saveImpression', code, id, JSON.stringify(response));
        return reply(200, { saved: true });
      }

      if (method === 'GET' && action === 'results') {
        if (req.headers.get('authorization') !== `Bearer ${room.presenter}`) {
          return reply(403, { error: 'Presenter access is required.' });
        }
        const [attempts, impressions] = await Promise.all([query('attempts', code), query('impressions', code)]);
        return reply(200, {
          attempts: attempts.map(({ variant, response }) => ({ variant, ...JSON.parse(response) })),
          impressions: impressions.map(({ response }) => JSON.parse(response)),
        });
      }

      return reply(405, { error: 'Method not allowed.' });
    } catch (error) {
      if (error instanceof InvalidBody) return reply(400, { error: 'The submitted data was invalid.' });
      console.error(error instanceof Error ? error.message : error);
      return reply(500, { error: 'The lab server could not complete the request.' });
    }
  };
}
