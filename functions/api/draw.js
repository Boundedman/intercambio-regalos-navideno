import { getSupabase, json } from '../_lib/supabase.js';

export async function onRequestGet({ env }) {
  try {
    const { data, error } = await getSupabase(env)
      .from('gift_exchange_draws')
      .select('participant_names, created_at')
      .eq('singleton', true)
      .maybeSingle();
    if (error) throw error;
    return json(data
      ? { exists: true, names: data.participant_names, createdAt: data.created_at }
      : { exists: false });
  } catch (error) {
    return json({ error: error.message || 'No se pudo conectar con el sorteo.' }, 503);
  }
}

function normalized(name) {
  return name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
}

function randomIndex(max) {
  const range = 0x100000000;
  const limit = range - (range % max);
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value); while (value[0] >= limit);
  return value[0] % max;
}

function shuffle(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeAssignments(names) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const recipients = shuffle(names);
    if (names.every((name, index) => name !== recipients[index])) {
      return Object.fromEntries(names.map((name, index) => [name, recipients[index]]));
    }
  }
  const rotated = shuffle(names);
  const offset = 1 + randomIndex(names.length - 1);
  return Object.fromEntries(rotated.map((name, index) => [name, rotated[(index + offset) % rotated.length]]));
}

function validAssignments(names, assignments) {
  const recipients = Object.values(assignments);
  return Object.keys(assignments).length === names.length
    && recipients.length === names.length
    && new Set(recipients).size === names.length
    && names.every(name => names.includes(assignments[name]) && assignments[name] !== name);
}

export async function onRequestPost({ request, env }) {
  if (!env.ORGANIZER_CODE) return json({ error: 'Falta configurar el secreto ORGANIZER_CODE en Cloudflare.' }, 503);
  const submittedCode = request.headers.get('x-organizer-code') || '';
  if (submittedCode !== env.ORGANIZER_CODE) return json({ error: 'El código de organización no es válido.' }, 403);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'La solicitud no contiene datos válidos.' }, 400); }
  const names = Array.isArray(body.names) ? body.names.map(name => typeof name === 'string' ? name.trim() : '') : [];
  if (names.length < 2 || names.some(name => !name)) return json({ error: 'Agrega al menos 2 nombres completos.' }, 400);
  if (new Set(names.map(normalized)).size !== names.length) return json({ error: 'Hay nombres duplicados. Añade un apellido o apodo para distinguirlos.' }, 400);

  const assignments = makeAssignments(names);
  if (!validAssignments(names, assignments)) return json({ error: 'No se pudo validar una asignación válida. Inténtalo de nuevo.' }, 500);

  try {
    const { error } = await getSupabase(env).rpc('create_gift_exchange_draw', {
      p_names: names,
      p_assignments: assignments,
    });
    if (error) {
      if (error.code === '23505' || /already exists|ya existe/i.test(error.message)) {
        return json({ error: 'El sorteo ya fue creado. Sus asignaciones permanecen fijas.' }, 409);
      }
      throw error;
    }
    return json({ created: true }, 201);
  } catch (error) {
    return json({ error: error.message || 'No se pudo guardar el sorteo. Inténtalo de nuevo.' }, 500);
  }
}
