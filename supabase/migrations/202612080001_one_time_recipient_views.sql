alter table public.gift_exchange_draws
  add column if not exists viewed_participants text[] not null default '{}'::text[];

create or replace function public.lookup_gift_exchange_recipient_once(p_name text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_names text[];
  v_assignments jsonb;
  v_viewed_participants text[];
  v_matched_name text;
begin
  -- Lock the single draw row so simultaneous requests cannot reveal it twice.
  select d.participant_names, d.assignments, d.viewed_participants
    into v_names, v_assignments, v_viewed_participants
    from public.gift_exchange_draws as d
    where d.singleton = true
    for update;

  if not found then
    return null;
  end if;

  select participant.name
    into v_matched_name
    from unnest(v_names) as participant(name)
    where lower(btrim(participant.name)) = lower(btrim(p_name))
    limit 1;

  if v_matched_name is null then
    return null;
  end if;

  if v_matched_name = any(v_viewed_participants) then
    raise exception 'Esta asignación ya fue consultada. Cada participante puede verla una sola vez.'
      using errcode = 'P0001';
  end if;

  update public.gift_exchange_draws
    set viewed_participants = array_append(v_viewed_participants, v_matched_name)
    where singleton = true;

  return v_assignments ->> v_matched_name;
end;
$$;

-- Keep the original RPC safe for an older Worker during deployment.
create or replace function public.lookup_gift_exchange_recipient(p_name text)
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select public.lookup_gift_exchange_recipient_once(p_name);
$$;

revoke all on function public.lookup_gift_exchange_recipient_once(text) from public, anon, authenticated;
grant execute on function public.lookup_gift_exchange_recipient_once(text) to service_role;

-- Remove the existing draw and its viewed state so the organizer can create a fresh draw.
delete from public.gift_exchange_draws;
