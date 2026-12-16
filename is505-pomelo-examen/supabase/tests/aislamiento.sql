-- Prueba transaccional con dos sesiones ficticias.
begin;
set local role anon;
set local request.headers = '{"x-workspace":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}';
do $$
declare
  fixture jsonb := '{
  "projects": [
    {
      "id": "p1",
      "name": "Biblioteca",
      "budget": 10,
      "color": "#17658a"
    }
  ],
  "sessions": [
    {
      "id": "s1",
      "projectId": "p1",
      "minutes": 30,
      "note": "Diseño",
      "date": "2026-12-16"
    }
  ]
}';
  saved jsonb;
begin
  saved := public.is505_pomelo(0,fixture);
  if saved->'data' is distinct from fixture or public.is505_pomelo(null,null) is distinct from saved then
    raise exception 'Lectura o escritura incorrecta';
  end if;
  if public.is505_pomelo(0,fixture)->>'conflict' is distinct from 'true' then
    raise exception 'Se esperaba un conflicto';
  end if;
  perform set_config('request.headers','{"x-workspace":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}',true);
  if public.is505_pomelo(null,null)->>'revision' is distinct from '0' then
    raise exception 'Un espacio pudo leer datos ajenos';
  end if;
end;
$$;
rollback;
