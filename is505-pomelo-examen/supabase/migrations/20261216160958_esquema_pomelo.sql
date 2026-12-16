-- Aplicación pomelo. Las tablas de trabajo no están expuestas por la API REST.
begin;
create schema pomelo;
revoke all on schema pomelo from public, anon, authenticated;
grant usage on schema pomelo to anon;
create function pomelo.space_id() returns text
language sql stable security invoker set search_path = '' as $$
  select case when k ~ '^[0-9a-f]{64}$' then
    encode(sha256(convert_to(k, 'UTF8')), 'hex') end
  from (select nullif(current_setting('request.headers',true),'')::jsonb ->> 'x-workspace' as k) as req;
$$;
revoke all on function pomelo.space_id() from public, authenticated;
grant execute on function pomelo.space_id() to anon;
create table pomelo.spaces (
  space text primary key,
  revision integer not null default 0,
  updated_at timestamptz not null default now()
);
create table pomelo.projects (
  space text not null references pomelo.spaces(space) on delete cascade,
  position integer not null,
  "id" text not null check(length(id) between 1 and 128),
  "name" text not null check(length(trim(name)) between 1 and 128),
  "budget" numeric not null check(budget between 0.5 and 10000),
  "color" text not null check(color ~ '^#[a-fA-F0-9]{6}$'),
  primary key(space,id)
);
create table pomelo.sessions (
  space text not null references pomelo.spaces(space) on delete cascade,
  position integer not null,
  "id" text not null check(length(id) between 1 and 128),
  "projectId" text not null,
  "minutes" integer not null check(minutes between 1 and 1440),
  "note" text not null,
  "date" date not null,
  primary key(space,id),
  foreign key(space,"projectId") references pomelo.projects(space,id) on delete cascade
);
create index sessions_ref_idx on pomelo.sessions(space,"projectId");
alter table pomelo.spaces enable row level security;
revoke all on pomelo.spaces from public, authenticated, anon;
grant select,insert,update,delete on pomelo.spaces to anon;
create policy isolated on pomelo.spaces for all to anon
  using (space=(select pomelo.space_id())) with check (space=(select pomelo.space_id()));
alter table pomelo.projects enable row level security;
revoke all on pomelo.projects from public, authenticated, anon;
grant select,insert,update,delete on pomelo.projects to anon;
create policy isolated on pomelo.projects for all to anon
  using (space=(select pomelo.space_id())) with check (space=(select pomelo.space_id()));
alter table pomelo.sessions enable row level security;
revoke all on pomelo.sessions from public, authenticated, anon;
grant select,insert,update,delete on pomelo.sessions to anon;
create policy isolated on pomelo.sessions for all to anon
  using (space=(select pomelo.space_id())) with check (space=(select pomelo.space_id()));

-- Cada llamada es una transacción. El número de revisión evita sobrescribir otra sesión.
create function public.is505_pomelo(expected integer default null, payload jsonb default null)
returns jsonb language plpgsql security invoker set search_path = '' as $body$
declare
  wid text := pomelo.space_id();
  ver integer;
  result jsonb;
begin
  if wid is null then raise exception 'Falta la sesión' using errcode='42501'; end if;
  if payload is not null then
    if octet_length(payload::text)>360000 or jsonb_typeof(payload->'projects') is distinct from 'array'
      or jsonb_typeof(payload->'sessions') is distinct from 'array' then
      raise exception 'Datos incorrectos' using errcode='22023';
    end if;
    if jsonb_array_length(payload->'projects')>1000 or jsonb_array_length(payload->'sessions')>1000 then
      raise exception 'Demasiados registros' using errcode='22023';
    end if;
    insert into pomelo.spaces(space) values(wid) on conflict do nothing;
    select revision into ver from pomelo.spaces where space=wid for update;
    if ver is distinct from expected then return jsonb_build_object('conflict',true); end if;
    delete from pomelo.sessions where space=wid;
    delete from pomelo.projects where space=wid;
    insert into pomelo.projects
    select wid,i::int,(r->>'id')::text,(r->>'name')::text,(r->>'budget')::numeric,(r->>'color')::text
    from jsonb_array_elements(payload->'projects') with ordinality as records(r,i);
    insert into pomelo.sessions
    select wid,i::int,(r->>'id')::text,(r->>'projectId')::text,(r->>'minutes')::integer,(r->>'note')::text,(r->>'date')::date
    from jsonb_array_elements(payload->'sessions') with ordinality as records(r,i);

    update pomelo.spaces set revision=revision+1,updated_at=now() where space=wid;
  end if;
  select jsonb_build_object('revision',revision,'data',case when revision=0 then null else
    jsonb_build_object('projects', (select coalesce(jsonb_agg((to_jsonb(q)-'space'-'position') order by q.position),'[]'::jsonb) from pomelo.projects q where space=wid),'sessions', (select coalesce(jsonb_agg((to_jsonb(q)-'space'-'position') order by q.position),'[]'::jsonb) from pomelo.sessions q where space=wid)) end)
    into result from pomelo.spaces where space=wid;
  return coalesce(result,jsonb_build_object('revision',0,'data',null));
end
$body$;
revoke all on function public.is505_pomelo(integer,jsonb) from public, anon, authenticated;
grant execute on function public.is505_pomelo(integer,jsonb) to anon;
notify pgrst, 'reload schema';
commit;
