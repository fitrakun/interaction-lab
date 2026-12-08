import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('classroom submissions reach only the correct presenter, once', { timeout: 10000 }, async t => {
  const storage = await mkdtemp(join(tmpdir(), 'interaction-test-'));
  const server = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', LAB_DATA_DIR: storage },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(async () => {
    server.kill();
    await once(server, 'exit');
    await rm(storage, { recursive: true, force: true });
  });
  const [message] = await once(server.stdout, 'data');
  const port = /port (\d+)/.exec(String(message))[1];
  const base = `http://127.0.0.1:${port}`;
  const get = (url, token) => fetch(base + url, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
  const post = (url, data) => fetch(base + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });

  const { code, presenter } = await (await post('/api/rooms', {})).json();
  const other = await (await post('/api/rooms', {})).json();
  const room = '/api/rooms/' + code;
  assert.equal((await get(room)).status, 200);
  assert.equal((await get(room + '/results')).status, 403);
  assert.equal((await get(room + '/results', other.presenter)).status, 403);
  assert.equal((await get(room + '/qr?url=' + encodeURIComponent(base + '/?room=' + code + '#lab03'))).headers.get('content-type'), 'image/png');
  const certificate = await get('/sample-certificate.txt');
  assert.match(certificate.headers.get('content-disposition'), /^attachment;/);
  assert.match(await certificate.text(), /fictional document/);
  const pdf = await get('/sample-certificate.pdf');
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.match(pdf.headers.get('content-disposition'), /attachment;.*\.pdf/);
  assert.match(await pdf.text(), /^%PDF-1\.4/);
  const screenshot = await get('/sweet-tape-study.webp');
  assert.equal(screenshot.headers.get('content-type'), 'image/webp');

  const a = await (await post(room + '/join', {})).json();
  const b = await (await post(room + '/join', {})).json();
  assert.deepEqual([a.variant, b.variant], ['A', 'B']);
  const response = { id: a.id, path: ['profile', 'documents'], predicted: 'documents',
    completed: true, elapsedMs: 6300, firstMs: 1350, ease: 3, quote: 'I expected student details.' };
  assert.equal((await post(room + '/attempt', response)).status, 200);
  assert.equal((await post(room + '/attempt', { ...response, completed: false })).status, 200);
  assert.equal((await post(room + '/attempt', { id: b.id, completed: false })).status, 200);
  const impression = { id: 'impression1', offer: 'Poster workshop', next: 'Check dates' };
  assert.equal((await post(room + '/impression', impression)).status, 200);
  assert.equal((await post(room + '/impression', impression)).status, 200);
  const currentImpression = { id: 'impression2', noticed: 'Yellow roll', offer: 'Craft supplies', next: 'Explore', stimulus: 'sweet-tape' };
  assert.equal((await post(room + '/impression', currentImpression)).status, 200);
  const results = await (await get(room + '/results', presenter)).json();
  assert.equal(results.impressions.length, 2);
  assert.ok(results.impressions.some(item => item.noticed === 'Yellow roll' && item.stimulus === 'sweet-tape'));
  assert.ok(results.impressions.some(item => item.offer === impression.offer && !item.stimulus));
  assert.equal(results.attempts.length, 2);
  assert.equal(results.attempts[0].first, 'profile');
  assert.equal(results.attempts[0].completed, true);
  assert.equal(results.attempts[0].elapsedMs, 6300);
  assert.equal(results.attempts[1].firstMs, null);
  assert.deepEqual(await (await get('/api/rooms/' + other.code + '/results', other.presenter)).json(),
    { attempts: [], impressions: [] });
});
