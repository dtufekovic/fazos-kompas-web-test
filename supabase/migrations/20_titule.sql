-- nastavniku se titula dodaje sama pri registraciji, prema popisu nositelja i izvođača ili pripremljenom profilu
create function app.bare(n text) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(w order by w), '{}') from regexp_split_to_table(translate(lower(trim(split_part(coalesce(n, ''), ',', 1))), 'čćžšđČĆŽŠĐ', 'cczsdcczsd'), '\s+') w where w <> '' and right(w, 1) <> '.' $$;
create function app.titled(n text) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select t.x from (
    select v.x, 1 o from app.docs d, jsonb_each(d.data->'s') k, jsonb_array_elements(k.value) c, lateral (values (c->>'h'), (c->>'l')) v(x) where d.col = 'settings' and d.id = 'ishodi' and not d.gone
    union all select i.data->>'name', 2 from app.docs i where i.col = 'invites' and not i.gone and i.data->>'kind' = 'profil') t
    where cardinality(app.bare(n)) > 1 and app.bare(t.x) = app.bare(n) order by t.o limit 1), n) $$;
revoke all on function app.bare(text), app.titled(text) from public, anon, authenticated;
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  t := replace(s, '''open'', true));
  end if;
  insert into app.docs (col, id, data) values (''users'', uid::text, d);', '''open'', true));
    d := d || jsonb_build_object(''name'', app.titled(d->>''name''));
  end if;
  insert into app.docs (col, id, data) values (''users'', uid::text, d);');
  if t = s then raise exception 'register: mjesto nije pronađeno'; end if; execute t;
end $m$;
