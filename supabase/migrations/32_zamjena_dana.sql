-- Zamjena dana prakse: student javi da ne može doći, poslodavac ili administrator odobri, a završetak se računa sam.
--   praksa.zah = { at, out: [dani], in: [zamjenski dani], t: razlog, st: wait | ok | no, by, byn, why }  (zadnji zahtjev)
--   praksa.pom = { z0: završetak prije zamjena, out: [svi izostavljeni], in: [svi zamjenski] }; praksa.end je uvijek zadnji dan dolaska

-- dani dolaska jednog studenta, isto kao datesOf u pregledniku
create function app.prk_dani(x jsonb) returns date[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(d order by d), '{}') from (
    select g::date d from generate_series((x->>'start')::date, least(coalesce(nullif(x #>> '{pom,z0}', ''), x->>'end')::date, (x->>'start')::date + 400), interval '1 day') g
      where app.obr_ide(g::date, app.dani_u(x->>'visits'), coalesce(app.doc('settings', 'praksa')->'obr'->(coalesce(x->>'term', '')), '{}')) and not coalesce(x #> '{pom,out}', '[]') ? to_char(g, 'YYYY-MM-DD')
    union select v::date from jsonb_array_elements_text(coalesce(x #> '{pom,in}', '[]')) v) q $$;

create function app.dan_t(d jsonb) returns text language sql immutable set search_path = '' as $$ select string_agg(to_char(v::date, 'DD.MM.'), ', ' order by v) from jsonb_array_elements_text(d) v $$;

create function app.javi(u text, t text) returns void language sql security definer set search_path = '' as $$
  insert into app.docs (col, id, data) values ('notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', u, 'text', left(t, 200), 'link', 'praksa', 'at', app.ms(), 'read', false)) $$;

create function public.kompas_zamjena(i text, op text, d jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare me jsonb := app.who(); u text := me->>'id'; x jsonb; z jsonb; o jsonb; pe jsonb; dol jsonb; adm boolean; emp boolean; own boolean; t date := (now() at time zone 'Europe/Zagreb')::date; no text := 'Nemate dopuštenje za ovu promjenu.'; nm text;
  dd date[]; ou date[]; inn date[]; g date; b date; ce int; cl int; po jsonb; o1 date[]; i1 date[]; r record; k int := 0;
begin
  if me is null or me ? 'stop' or not coalesce((me->>'approved')::boolean, false) then perform app.deny(no); end if;
  select data into x from app.docs where col = 'praksa' and id = i and not gone for update;
  adm := me->>'role' = 'admin'; emp := me->>'role' = 'employer' and app.partner(me->>'employerId') <> '' and x->>'place' = app.partner(me->>'employerId'); own := me->>'role' in ('student', 'alumni') and x->>'userId' = u;
  if x is null or not coalesce(adm or emp or own, false) then perform app.deny(no); end if;
  if coalesce(x->>'status', 'sent') not in ('assigned', 'issued') or coalesce(x->>'start', '') = '' or coalesce(x->>'end', '') = '' then perform app.deny('Zamjena dana moguća je samo za raspoređenu praksu koja još nije završena.'); end if;
  dol := app.doc('dolasci', i); if dol->>'place' is distinct from x->>'place' then dol := null; end if;
  if coalesce((dol->>'ok')::boolean, false) then perform app.deny('Praksa je već potvrđena.'); end if;
  z := case when jsonb_typeof(x->'zah') = 'object' then x->'zah' end; nm := concat(x->>'last', ' ', x->>'first');
  if op = 'drop' then
    if not own or z->>'st' is distinct from 'wait' then perform app.deny('Zahtjev je već riješen.'); end if;
    update app.docs set data = data - 'zah', at = clock_timestamp() where col = 'praksa' and id = i; return;
  elsif op = 'no' then
    if own then perform app.deny(no); end if; if z->>'st' is distinct from 'wait' then perform app.deny('Zahtjev je već riješen.'); end if;
    update app.docs set data = data || jsonb_build_object('zah', z || jsonb_build_object('st', 'no', 'by', u, 'byn', me->'name', 'why', left(btrim(coalesce(d->>'why', '')), 300), 'rat', app.ms())), at = clock_timestamp() where col = 'praksa' and id = i;
    if x ? 'userId' then perform app.javi(x->>'userId', 'Zamjena dana prakse nije odobrena (' || app.dan_t(z->'out') || '). ' || coalesce(nullif(left(btrim(d->>'why'), 120), ''), 'Javite se poslodavcu ili koordinatoru.')); end if; return;
  elsif not (op = 'ask' and own or op = 'ok' and not own) then perform app.deny(no); end if;

  if op = 'ok' and not d ? 'out' then if z->>'st' is distinct from 'wait' then perform app.deny('Zahtjev je već riješen.'); end if; d := jsonb_build_object('out', z->'out', 'in', coalesce(d->'in', z->'in')); end if;
  if jsonb_typeof(d->'out') is distinct from 'array' or jsonb_typeof(coalesce(d->'in', '[]')) <> 'array' or exists (select 1 from (select v from jsonb_array_elements_text(d->'out') v union all select v from jsonb_array_elements_text(coalesce(d->'in', '[]')) v) q where v !~ '^\d{4}-\d\d-\d\d$') then perform app.deny('Odaberite dane.'); end if;
  begin ou := array(select distinct v::date from jsonb_array_elements_text(d->'out') v order by 1); inn := array(select distinct v::date from jsonb_array_elements_text(coalesce(d->'in', '[]')) v order by 1); exception when others then perform app.deny('Odaberite dane.'); end;
  if cardinality(ou) not between 1 and 20 or cardinality(inn) > cardinality(ou) then perform app.deny('Odaberite dane na koje student ne može doći i najviše toliko zamjenskih.'); end if;
  o := app.doc('settings', 'praksa')->'obr'->(coalesce(x->>'term', '')); pe := coalesce(o->'e'->(x->>'place'), '{}'); dd := app.prk_dani(x); b := coalesce(nullif(o->>'z', '')::date, (x->>'end')::date + 60);
  foreach g in array ou loop
    if not g = any (dd) then perform app.deny(to_char(g, 'DD.MM.') || ' nije dan prakse ovog studenta.'); end if;
    if dol->'days'->>to_char(g, 'YYYY-MM-DD') = '1' then perform app.deny(to_char(g, 'DD.MM.') || ' je već upisan kao odrađen.'); end if;
    if own and g < t - 7 then perform app.deny('Za dane starije od tjedan dana javite se poslodavcu ili koordinatoru.'); end if;
  end loop;
  perform pg_advisory_xact_lock(hashtext('obrazac/' || (x->>'place')));
  ce := coalesce(nullif(pe->>'n', ''), nullif(o->>'n', ''))::int; cl := nullif(pe->'l'->>(x->>'loc'), '')::int;
  foreach g in array inn loop
    if g = any (dd) and not g = any (ou) or g = any (ou) then perform app.deny(to_char(g, 'DD.MM.') || ' ne može biti zamjenski dan jer je već dan prakse.'); end if;
    if extract(dow from g) = 0 or app.praznik(g) or not app.obr_ide(g, array[0, 1, 2, 3, 4, 5, 6], coalesce(o, '{}')) then perform app.deny(to_char(g, 'DD.MM.') || ' je neradni dan ili dan bez prakse. Odaberite drugi.'); end if;
    if own and g <= t then perform app.deny('Zamjenski dan mora biti u budućnosti.'); end if;
    if g < (x->>'start')::date then perform app.deny('Zamjenski dan ne može biti prije početka prakse.'); end if;
    if not adm and g > b then perform app.deny('Zamjenski dan je nakon krajnjeg datuma za praksu (' || to_char(b, 'DD.MM.YYYY.') || ').'); end if;
    if not adm and (app.obr_ima(x->>'place', null, array[g], i) >= ce or app.obr_ima(x->>'place', x->>'loc', array[g], i) >= cl) then perform app.deny(to_char(g, 'DD.MM.') || ' kod poslodavca nema mjesta. Odaberite drugi dan.'); end if;
  end loop;

  if op = 'ask' then
    if (select count(*) from app.docs where col = 'notifs' and data->>'by' = u and at > now() - interval '1 hour') >= 12 then perform app.deny('Previše zahtjeva odjednom. Pokušajte kasnije.'); end if;
    update app.docs set data = data || jsonb_build_object('zah', jsonb_build_object('at', app.ms(), 'st', 'wait', 'out', to_jsonb(ou), 'in', to_jsonb(inn), 't', left(btrim(coalesce(d->>'t', '')), 300))), at = clock_timestamp() where col = 'praksa' and id = i;
    for r in select id from app.docs where col = 'users' and not gone and coalesce((data->>'approved')::boolean, false) and not data ? 'stop' and data->>'role' = 'employer' and app.partner(data->>'employerId') = x->>'place' loop
      insert into app.docs (col, id, data) values ('notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', r.id, 'text', left('Zahtjev za zamjenu dana prakse: ' || nm || ', ' || app.dan_t(to_jsonb(ou)), 200), 'link', 'praksa', 'by', u, 'at', app.ms(), 'read', false)); k := k + 1; end loop;
    -- poslodavac bez računa: odlučuje administrator
    if k = 0 then insert into app.docs (col, id, data) select 'notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', a.id, 'text', left('Zahtjev za zamjenu dana prakse: ' || nm || ', ' || app.dan_t(to_jsonb(ou)), 200), 'link', 'praksa', 'by', u, 'at', app.ms(), 'read', false)
      from app.docs a where a.col = 'users' and not a.gone and a.data->>'role' = 'admin' and coalesce((a.data->>'approved')::boolean, false); end if;
    return;
  end if;

  po := case when jsonb_typeof(x->'pom') = 'object' then x->'pom' else '{}' end;
  o1 := array(select v::date from jsonb_array_elements_text(coalesce(po->'out', '[]')) v); i1 := array(select v::date from jsonb_array_elements_text(coalesce(po->'in', '[]')) v);
  po := jsonb_build_object('z0', coalesce(nullif(po->>'z0', ''), x->>'end'),
    'out', to_jsonb(array(select q from (select unnest(o1) q union select unnest(ou) except select unnest(i1)) w where not q = any (inn) order by 1)),
    'in', to_jsonb(array(select q from (select unnest(i1) q except select unnest(ou) union select unnest(inn) except select unnest(o1)) w order by 1)));
  x := x || jsonb_build_object('pom', po); dd := app.prk_dani(x); if cardinality(dd) = 0 then perform app.deny('Student mora imati barem jedan dan prakse.'); end if;
  x := x || jsonb_build_object('end', to_char(dd[cardinality(dd)], 'YYYY-MM-DD'), 'zah', coalesce(case when z->>'st' = 'wait' then z end, jsonb_build_object('at', app.ms(), 't', '')) || jsonb_build_object('st', 'ok', 'out', to_jsonb(ou), 'in', to_jsonb(inn), 'by', u, 'byn', me->'name', 'rat', app.ms()));
  update app.docs set data = x, at = clock_timestamp() where col = 'praksa' and id = i;
  insert into app.docs (col, id, data) values ('audit', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'who', u, 'name', me->'name', 'what', left('Zamjena dana prakse: ' || nm || ', ' || app.dan_t(to_jsonb(ou)) || ' → ' || coalesce(app.dan_t(to_jsonb(inn)), 'bez zamjene'), 200), 'status', 'Uspješno'));
  if x ? 'userId' then perform app.javi(x->>'userId', 'Zamjena dana prakse je odobrena: ' || app.dan_t(to_jsonb(ou)) || ' → ' || coalesce(app.dan_t(to_jsonb(inn)), 'bez zamjene.') || ' Praksa završava ' || to_char(dd[cardinality(dd)], 'DD.MM.YYYY.')); end if;
end $$;

-- zauzetost: raspored bez izostavljenih dana i sa zamjenskima
create or replace function app.obr_red(x jsonb) returns table (e text, l text, s text, z text, w int[]) language plpgsql stable security definer set search_path = '' as $$
declare c jsonb; d jsonb; q jsonb; v text; kr text;
begin
  if coalesce(x->>'status', 'sent') <> 'sent' then
    if coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' and coalesce(x->>'end', '') <> '' then
      e := x->>'place'; l := coalesce(x->>'loc', ''); s := x->>'start'; w := app.dani_u(x->>'visits'); kr := coalesce(nullif(x #>> '{pom,z0}', ''), x->>'end');
      for v in select t from jsonb_array_elements_text(coalesce(x #> '{pom,out}', '[]')) t where t between x->>'start' and kr order by 1 loop z := to_char(v::date - 1, 'YYYY-MM-DD'); if s <= z then return next; end if; s := to_char(v::date + 1, 'YYYY-MM-DD'); end loop;
      z := kr; if s <= z then return next; end if;
      for v in select t from jsonb_array_elements_text(coalesce(x #> '{pom,in}', '[]')) t loop s := v; z := v; w := array[extract(dow from v::date)::int]; return next; end loop;
    end if; return;
  end if;
  if jsonb_typeof(x->'choices') is distinct from 'array' then return; end if;
  for c in select t from jsonb_array_elements(x->'choices') t loop
    d := coalesce(x->'dec'->(c->>'e'), '{}'); continue when d->>'v' = 'no'; q := c;
    if d->>'v' = 'yes' and coalesce(d->>'start', '') <> '' then q := d; elsif d->>'v' = 'yes' and coalesce(d->>'slot', '') <> '' then q := coalesce(app.doc('termini', d->>'slot'), '{}'); end if;
    if coalesce(q->>'start', '') <> '' and coalesce(q->>'end', '') <> '' then e := c->>'e'; l := coalesce(nullif(q->>'l', ''), c->>'l', ''); s := q->>'start'; z := q->>'end'; w := app.dani_u(q->>'visits'); return next; end if;
  end loop;
end $$;

-- poslodavac vidi zahtjev i zamjene svojih studenata, mentor i prodekan samo datume; student ta polja ne može sam upisati
do $m$
declare s text; t text; a text[]; f regprocedure; l text[][] := array[
  ['app.prk_emp(text,text,jsonb)', $a$'slot', d->'slot', 'phone'$a$, $b$'slot', d->'slot', 'pom', d->'pom', 'zah', d->'zah', 'phone'$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$'visits', 'start', 'end', 'days', 'mentorId'$a$, $b$'visits', 'start', 'end', 'pom', 'days', 'mentorId'$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$ - 'dec' - 'hidden') || jsonb_build_object('status', 'sent'$a$, $b$ - 'dec' - 'hidden' - 'pom' - 'zah') || jsonb_build_object('status', 'sent'$b$]];
begin
  foreach a slice 1 in array l loop f := a[1]::regprocedure; s := pg_get_functiondef(f); t := replace(s, a[2], a[3]); if t = s then raise exception '%: mjesto nije pronađeno', a[1]; end if; execute t; end loop;
end $m$;

do $m$
declare f text;
begin
  foreach f in array array['app.prk_dani(jsonb)', 'app.dan_t(jsonb)', 'app.javi(text,text)', 'app.obr_red(jsonb)', 'public.kompas_zamjena(text,text,jsonb)'] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  grant execute on function public.kompas_zamjena(text, text, jsonb) to authenticated;
end $m$;
