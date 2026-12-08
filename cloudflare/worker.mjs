import { queries } from './classroom-queries.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/' || request.method !== 'POST') return new Response(null, { status: 404 });
    if (!env.CLASSROOM_KEY || request.headers.get('authorization') !== `Bearer ${env.CLASSROOM_KEY}`) {
      return new Response(null, { status: 403 });
    }

    const { operation, values } = await request.json();
    if (!Object.hasOwn(queries, operation) || !Array.isArray(values) ||
        !values.every(value => typeof value === 'string' && value.length <= 4096)) {
      return new Response(null, { status: 400 });
    }

    const { results } = await env.CLASSROOM.prepare(queries[operation]).bind(...values).all();
    return Response.json(results, { headers: { 'Cache-Control': 'no-store' } });
  },
};
