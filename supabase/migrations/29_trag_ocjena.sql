-- Trag promjena vodi baza, a ne stranica: svaka ocjena, izostanak, odobrenje, zaključavanje i pravilo bodovanja
-- zapisuje se u istoj transakciji u kojoj se mijenja, pa ga nije moguće zaobići izravnim pozivom.
-- v u zapisu označava vrstu i postavlja ga samo baza: o = ocjena, d = dolazak, k = kolegij, p = pravila.
create function ocj.oz(x jsonb) returns text language sql immutable set search_path = '' as $$ select case when x is null or jsonb_typeof(x) = 'null' then null when x = '0' then 'N' else x #>> '{}' end $$;
create function ocj.sat(e jsonb) returns text language sql immutable set search_path = '' as $$
  select concat(case e->>'t' when 'p' then 'Predavanja' when 'v' then 'Vježbe' when 's' then 'Seminari' else 'Termin' end, ' ', case when e->>'d' ~ '^\d{4}-\d{2}-\d{2}$' then concat(substr(e->>'d', 9, 2), '.', substr(e->>'d', 6, 2), '.', substr(e->>'d', 1, 4), '.') end) $$;
create function ocj.pris(a jsonb, e jsonb) returns text language sql immutable set search_path = '' as $$
  select case when a is null or a = '0' then 'prisutan' when coalesce(e->>'h', '') !~ '^\d+(\.\d+)?$' or (a #>> '{}')::numeric >= (e->>'h')::numeric then 'izostanak' else concat('prisutan ', trim_scale((e->>'h')::numeric - (a #>> '{}')::numeric), ' od ', e->>'h', ' h') end $$;
create function ocj.rec(e jsonb) returns boolean language sql immutable set search_path = '' as $$ select coalesce(e->>'rec', '0') not in ('0', '', 'false') $$;

-- što se promijenilo na jednom upisu: jedan redak po ocjeni ili terminu
create function ocj.razlika(o jsonb, n jsonb, k jsonb) returns table (v text, t text) language sql stable set search_path = '' as $$
  with f(nr, kl, l) as (values (1, 'a', 'Aktivnost'), (2, 'v', 'Vježbe'), (3, 's', 'Seminar'), (6, 'd', 'Dopunski kolokvij'), (8, 'x', 'Aktivnost (0–90)'), (9, 'y', 'Kompetencije (0–10)')),
  jed as (
    select nr, l, case when kl in ('x', 'y') then o->>kl else ocj.oz(o->kl) end a, case when kl in ('x', 'y') then n->>kl else ocj.oz(n->kl) end b from f
    union all select 4, (i + 1) || '. kolokvij', ocj.oz(o->'p'->i), ocj.oz(n->'p'->i) from generate_series(0, 7) i
    union all select 5, (i + 1) || '. kolokvij, popravni', ocj.oz(o->'pp'->i), ocj.oz(n->'pp'->i) from generate_series(0, 7) i
    union all select 7, 'Završni ispit' || case when i > 0 then ', ' || (i + 1) || '. izlazak' else '' end, ocj.oz(o->'z'->i->'g'), ocj.oz(n->'z'->i->'g') from generate_series(0, 11) i)
  select 'o', concat(l, ': ', a || ' → ', coalesce(b, 'obrisano')) from jed where a is distinct from b
  union all select 'o', case when coalesce(n->>'just', '') <> '' then 'Odobren izostanak iz zdravstvenih razloga' else 'Povučeno odobrenje izostanka' end where (coalesce(o->>'just', '') <> '') <> (coalesce(n->>'just', '') <> '')
  union all select 'd', case when e is null then 'Izostanak uklonjen uz obrisan termin' else concat(ocj.sat(e), ': ', case when o->'ab' ? s and o->'ab'->s <> '0' then ocj.pris(o->'ab'->s, e) || ' → ' end, ocj.pris(n->'ab'->s, e)) end
    from (select jsonb_object_keys(coalesce(o->'ab', '{}') || coalesce(n->'ab', '{}')) s) q left join lateral (select x e from jsonb_array_elements(coalesce(k->'ses', '[]')) x where x->>'id' = q.s limit 1) z on true
    where coalesce(nullif(o->'ab'->s, 'null'), '0') is distinct from coalesce(nullif(n->'ab'->s, 'null'), '0') $$;

create function ocj.trag() returns trigger language plpgsql volatile security definer set search_path = '' as $$
declare o jsonb := '{}'; n jsonb := '{}'; k jsonb; u text; ki text := ''; ji text := ''; r record; e jsonb; f jsonb;
begin
  if current_setting('ocj.selidba', true) = '1' then return null; end if;
  if tg_op = 'UPDATE' then if not old.gone then o := old.data; end if; end if;
  if not new.gone then n := new.data; end if;
  -- goli upis na kolegij (uvoz popisa) nema ocjena ni dolazaka
  if new.col = 'upi' and o - 'k' - 'j' = n - 'k' - 'j' then return null; end if;
  u := coalesce(ocj.who()->>'id', '');
  if new.col = 'upi' then
    ki := split_part(new.id, '_', 1); ji := substr(new.id, length(ki) + 2); k := ocj.doc('kol', ki);
    if n = '{}' then
      if exists (select 1 from ocj.docs g join ocj.docs x on x.col = 'upi' and x.id = concat(g.id, '_', ji) and not x.gone where g.col = 'kol' and g.data->>'od' = ki and not g.gone and x.data - 'k' = o - 'k') then return null; end if;
      insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', u, 'k', ki, 'j', ji, 'v', 'o', 'what',
        left('Ispis s kolegija, obrisano: ' || coalesce((select string_agg(regexp_replace(q.t, ' → obrisano$', ''), '; ') from ocj.razlika(o - 'ab', '{}', k) q where q.t like '%→ obrisano'), 'dolasci'), 300))); return null;
    end if;
    if o = '{}' and k ? 'od' and exists (select 1 from ocj.docs x where x.col = 'upi' and x.id = concat(k->>'od', '_', ji) and x.data - 'k' = n - 'k') then
      insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', u, 'k', ki, 'j', ji, 'v', 'o', 'what', 'Student prelazi u grupu svojeg smjera s dosadašnjim dolascima i ocjenama')); return null;
    end if;
    for r in select * from ocj.razlika(o, n, k) loop
      insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', u, 'k', ki, 'j', ji, 'v', r.v, 'what', left(r.t, 300)));
    end loop;
  elsif new.col = 'kol' and o <> '{}' then
    for r in
      select 'k' v, case when jsonb_typeof(n->'lock') = 'object' then 'Kolegij je zaključan' else 'Kolegij je otključan' end t where n <> '{}' and (jsonb_typeof(o->'lock') = 'object') is distinct from (jsonb_typeof(n->'lock') = 'object') and (jsonb_typeof(o->'lock') = 'object' or jsonb_typeof(n->'lock') = 'object')
      union all select 'd', case when b.e is null then 'Obrisan termin s upisanim dolascima: ' || ocj.sat(a.e)
          when not ocj.rec(a.e) then 'Upisani dolasci: ' || ocj.sat(b.e) when not ocj.rec(b.e) then 'Poništen upis dolazaka: ' || ocj.sat(a.e)
          else concat('Promijenjen termin s upisanim dolascima: ', ocj.sat(a.e), ', ', a.e->>'h', ' h → ', ocj.sat(b.e), ', ', b.e->>'h', ' h') end
        from (select x->>'id' id, x e from jsonb_array_elements(coalesce(o->'ses', '[]')) x) a full join (select x->>'id' id, x e from jsonb_array_elements(coalesce(n->'ses', '[]')) x) b using (id)
        where o->'ses' is distinct from n->'ses' and (ocj.rec(a.e) and (b.e is null or not ocj.rec(b.e) or (a.e->>'d', a.e->>'t', a.e->>'h') is distinct from (b.e->>'d', b.e->>'t', b.e->>'h')) or not ocj.rec(a.e) and b.e is not null and ocj.rec(b.e))
    loop
      insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', u, 'k', new.id, 'j', '', 'v', r.v, 'what', left(r.t, 300)));
    end loop;
  elsif new.col = 'post' and new.id = 'pravila' then
    insert into ocj.docs (col, id, data) select 'log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', u, 'k', '', 'j', '', 'v', 'p', 'what', 'Promijenjena pravila bodovanja: ' || case s when 'P' then 'Prijediplomski' when 'D' then 'Diplomski' else s end || ' studij')
      from jsonb_object_keys(o || n) s where o->s is distinct from n->s;
  end if;
  return null;
end $$;
create trigger trag after insert or update on ocj.docs for each row when (new.col in ('upi', 'kol', 'post')) execute function ocj.trag();
-- zapis se ne može mijenjati ni brisati, osim kad se ispravlja JMBAG studenta
create function ocj.trag_cuvaj() returns trigger language plpgsql volatile security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then if current_setting('ocj.selidba', true) = '1' then return old; end if; elsif current_setting('ocj.selidba', true) = '1' and new.data - 'j' = old.data - 'j' and new.gone = old.gone then return new; end if;
  raise exception 'Trag promjena ocjena ne može se mijenjati ni brisati.';
end $$;
create trigger trag_cuvaj before update or delete on ocj.docs for each row when (old.col = 'log') execute function ocj.trag_cuvaj();

-- ispravak JMBAG-a seli sve zapise studenta, a trag o tome ostavlja jedan redak
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('ocj.premjesti(text,text)'::regprocedure);
  t := regexp_replace(s, '\nbegin\n', E'\nbegin\n  perform set_config(''ocj.selidba'', ''1'', true);\n'); if t = s then raise exception 'premjesti: početak nije pronađen'; end if; s := t;
  t := regexp_replace(s, '\nend \$function\$', E'\n  perform set_config(''ocj.selidba'', '''', true);\nend $function$'); if t = s then raise exception 'premjesti: kraj nije pronađen'; end if; execute t;
end $m$;

revoke all on all functions in schema ocj from public, anon, authenticated;
