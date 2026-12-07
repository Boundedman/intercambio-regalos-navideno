import { getSupabase, json } from '../_lib/supabase.js';

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Escribe tu nombre para continuar.' }, 400); }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return json({ error: 'Escribe tu nombre para continuar.' }, 400);

  try {
    const { data, error } = await getSupabase(env).rpc('lookup_gift_exchange_recipient', { p_name: name });
    if (error) throw error;
    if (!data) return json({ found: false });
    return json({ found: true, recipient: data });
  } catch (error) {
    return json({ error: error.message || 'No se pudo consultar el resultado.' }, 503);
  }
}
