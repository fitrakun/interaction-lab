import { classroomApi } from '../../lib/classroom-api.mjs';

async function query(operation, ...values) {
  const url = Netlify.env.get('CLASSROOM_STORAGE_URL');
  const key = Netlify.env.get('CLASSROOM_GATEWAY_SECRET');
  if (!url || !key) throw new Error('Classroom storage is not configured.');

  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation, values }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Classroom storage returned ${response.status} for ${operation}.`);
  return response.json();
}

export default classroomApi(query);
export const config = { path: '/api/*' };
