import { onRequestGet as getDraw, onRequestPost as createDraw } from '../functions/api/draw.js';
import { onRequestPost as lookup } from '../functions/api/lookup.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/draw') {
      if (request.method === 'GET') return getDraw({ request, env });
      if (request.method === 'POST') return createDraw({ request, env });
      return new Response('Método no permitido', { status: 405, headers: { Allow: 'GET, POST' } });
    }
    if (url.pathname === '/api/lookup') {
      if (request.method === 'POST') return lookup({ request, env });
      return new Response('Método no permitido', { status: 405, headers: { Allow: 'POST' } });
    }
    return new Response('No encontrado', { status: 404 });
  },
};
