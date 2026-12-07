create table if not exists public.gift_exchange_draws (
  singleton boolean primary key default true check (singleton),
  participant_names text[] not null,
  assignments jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.gift_exchange_draws enable row level security;
revoke all on table public.gift_exchange_draws from public, anon, authenticated;
grant select, insert on table public.gift_exchange_draws to service_role;

create or replace function public.create_gift_exchange_draw(p_names text[], p_assignments jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient_count integer;
  assignment_count integer;
  valid_recipient_count integer;
  participant text;
begin
  if p_names is null or cardinality(p_names) < 2 then
    raise exception 'El sorteo requiere al menos dos participantes.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_names) as n where n is null or btrim(n) = '') then
    raise exception 'Los nombres no pueden estar vacíos.' using errcode = '22023';
  end if;
  if (select count(distinct lower(btrim(n))) from unnest(p_names) as n) <> cardinality(p_names) then
    raise exception 'Hay participantes duplicados.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_assignments) <> 'object' then
    raise exception 'Las asignaciones no tienen un formato válido.' using errcode = '22023';
  end if;

  select count(*), count(distinct value), count(*) filter (where value = any(p_names))
    into assignment_count, recipient_count, valid_recipient_count
    from jsonb_each_text(p_assignments);
  if assignment_count <> cardinality(p_names)
    or recipient_count <> cardinality(p_names)
    or valid_recipient_count <> cardinality(p_names) then
    raise exception 'Las asignaciones deben incluir a cada persona exactamente una vez.' using errcode = '22023';
  end if;
  foreach participant in array p_names loop
    if p_assignments ->> participant = participant then
      raise exception 'Nadie puede regalarse a sí mismo.' using errcode = '22023';
    end if;
  end loop;

  insert into public.gift_exchange_draws (singleton, participant_names, assignments)
    values (true, p_names, p_assignments);
end;
$$;

create or replace function public.lookup_gift_exchange_recipient(p_name text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.assignments ->> matched.name
  from public.gift_exchange_draws as d
  cross join lateral unnest(d.participant_names) as matched(name)
  where d.singleton = true
    and lower(translate(btrim(matched.name), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))
        = lower(translate(btrim(p_name), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))
  limit 1;
$$;

revoke all on function public.create_gift_exchange_draw(text[], jsonb) from public, anon, authenticated;
grant execute on function public.create_gift_exchange_draw(text[], jsonb) to service_role;
revoke all on function public.lookup_gift_exchange_recipient(text) from public, anon, authenticated;
grant execute on function public.lookup_gift_exchange_recipient(text) to service_role;
