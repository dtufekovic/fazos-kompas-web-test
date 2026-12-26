-- jednokratni kod: mala slova, razmaci, crtice i izostavljen početak FAZOS ne smetaju
create function app.code_norm(c text) returns text language sql immutable set search_path = '' as $$ select regexp_replace(regexp_replace(upper(coalesce(c, '')), '[^A-Z0-9]', '', 'g'), '^FAZOS', '') $$;
revoke all on function app.code_norm(text) from public, anon, authenticated;
do $m$
declare s text := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure); t text;
begin
  t := replace(s, $a$extensions.digest(coalesce(p->>'code', ''), 'sha256')$a$, $a$extensions.digest(app.code_norm(p->>'code'), 'sha256')$a$);
  if t = s then raise exception 'mjesto nije pronađeno'; end if;
  execute t;
end $m$;
