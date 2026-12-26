-- evaluacija prakse: ankete studenata, poslodavaca i nastavnika, linkovi bez prijave i zaključene evaluacije
-- odgovori: ocjene i komentari; ankete: oznaka da je student odgovorio (bez odgovora); anklink: tajni linkovi; evaluacije: zaključci po studiju i godini
create table app.tries (k text not null, at timestamptz not null default clock_timestamp());
alter table app.tries enable row level security;
create index tries_k on app.tries (k, at);

create function app.today(n int default 0) returns text language sql stable set search_path = '' as $$ select to_char((now() at time zone 'Europe/Zagreb')::date + n, 'YYYY-MM-DD') $$;
-- anketa se otvara dva dana prije kraja prakse ili čim poslodavac potvrdi praksu
create function app.ank_ready(i text, x jsonb) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(x->>'place', '') <> '' and coalesce(x->>'status', 'sent') <> 'sent' and (x->>'status' = 'done' or coalesce((app.doc('dolasci', i)->>'ok')::boolean, false) or (coalesce(x->>'end', '') <> '' and x->>'end' <= app.today(2))) $$;
-- samo poznata pitanja i dopuštene vrijednosti; 0 znači "ne mogu procijeniti"
create function app.ank_clean(kd text, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare a jsonb := '{}'; c jsonb := '{}'; m jsonb := '{}'; k text; v text; r jsonb;
  ks text[] := case kd when 'p' then array['etika', 'znanje', 'zadaci', 'interes', 'samost', 'komun', 'tim'] when 'o' then array['termin', 'info', 'priprema', 'upute']
    when 's' then array['upute', 'raspored', 'podrska', 'uvod', 'mentor', 'zadaci', 'uvjeti', 'novo', 'primjena', 'karijera', 'kompas'] when 'n' then array['ishodi', 'priprema', 'dnevnik', 'napredak', 'suradnja', 'raspored', 'mjesta', 'kompas'] end;
  cs text[] := case kd when 'p' then array['prep', 'posao'] when 'o' then array['traj', 'opet'] when 's' then array['traj', 'prep', 'posao', 'ponuda'] when 'n' then array['traj', 'prog'] end;
  ms text[] := case kd when 'p' then array['vrsta', 'komp'] when 's' then array['nauc', 'komp'] when 'n' then array['komp'] else '{}' end;
begin
  if ks is null or jsonb_typeof(b) is distinct from 'object' then raise exception 'Anketa nije ispravna.' using errcode = 'P0001'; end if;
  foreach k in array ks loop
    v := b->'a'->>k; if v is null or v !~ '^[0-5]$' then raise exception 'Ocijenite sve stavke. Ako nešto ne možete procijeniti, odaberite "Ne znam".' using errcode = 'P0001'; end if;
    a := a || jsonb_build_object(k, v::int);
  end loop;
  foreach k in array cs loop
    v := b->'c'->>k; if v is null or v !~ '^[a-z0-9]{1,12}$' then raise exception 'Odgovorite na sva obavezna pitanja.' using errcode = 'P0001'; end if;
    c := c || jsonb_build_object(k, v);
  end loop;
  foreach k in array ms loop
    select coalesce(jsonb_agg(distinct z.e), '[]') into r from jsonb_array_elements(case when jsonb_typeof(b->'m'->k) = 'array' then b->'m'->k else '[]' end) z(e) where jsonb_typeof(z.e) = 'string' and z.e #>> '{}' ~ '^[a-z0-9]{1,12}$';
    if jsonb_array_length(r) > 20 then raise exception 'Anketa nije ispravna.' using errcode = 'P0001'; end if;
    m := m || jsonb_build_object(k, r);
  end loop;
  return jsonb_build_object('a', a, 'c', c, 'm', m, 'txt', left(btrim(coalesce(b->>'txt', '')), 2000)) || case when kd = 'p' then jsonb_build_object('drugo', left(btrim(coalesce(b->>'drugo', '')), 200)) else '{}'::jsonb end;
end $$;
create function app.ank_new(i text, d jsonb) returns void language sql volatile security definer set search_path = '' as $$
  insert into app.docs (col, id, data) values ('odgovori', i, d) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp() $$;
create function app.has(c text, i text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from app.docs where col = c and id = i and not gone) $$;

-- student: odgovori se spremaju bez imena i bez veze s prijavom, a posebno se bilježi samo da je anketa ispunjena
create function app.ank_s(i text, b jsonb) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := app.doc('praksa', i); d jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('ankete/s_' || i));
  if app.has('ankete', 's_' || i) then perform app.deny('Ova anketa je već ispunjena. Hvala vam!'); end if;
  if not app.ank_ready(i, x) then perform app.deny('Anketa se otvara na kraju prakse.'); end if;
  d := app.ank_clean('s', b) || jsonb_build_object('kind', 's', 'term', x->'term', 'program', x->'program', 'place', x->'place');
  perform app.ank_new(replace(gen_random_uuid()::text, '-', ''), d);
  insert into app.docs (col, id, data) values ('ankete', 's_' || i, jsonb_build_object('kind', 's', 'pid', i, 'term', x->'term', 'program', x->'program', 'userId', coalesce(x->>'userId', ''), 'at', app.ms())) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
  return true;
end $$;
-- poslodavac o jednom studentu
create function app.ank_p(i text, b jsonb, who text, u text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := app.doc('praksa', i);
begin
  perform pg_advisory_xact_lock(hashtext('odgovori/p_' || i));
  if app.has('odgovori', 'p_' || i) then perform app.deny('Anketa za ovog studenta je već ispunjena.'); end if;
  if not app.ank_ready(i, x) then perform app.deny('Anketa se otvara na kraju prakse.'); end if;
  perform app.ank_new('p_' || i, app.ank_clean('p', b) || jsonb_build_object('kind', 'p', 'pid', i, 'term', x->'term', 'program', x->'program', 'place', x->'place', 'who', left(who, 100), 'by', u, 'at', app.ms()));
  return true;
end $$;
revoke all on table app.tries from public, anon, authenticated;
revoke all on function app.today(int), app.ank_ready(text, jsonb), app.ank_clean(text, jsonb), app.ank_new(text, jsonb), app.has(text, text), app.ank_s(text, jsonb), app.ank_p(text, jsonb, text, text) from public, anon, authenticated;

-- ankete unutar aplikacije
create function public.kompas_anketa(kd text, ref text, b jsonb) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); u text := me->>'id'; r text := me->>'role'; k text;
begin
  if me is null or not coalesce((me->>'approved')::boolean, false) then perform app.deny('Prijavite se.'); end if;
  if kd = 's' then
    if app.doc('praksa', ref)->>'userId' is distinct from u then perform app.deny('Ovo nije vaša praksa.'); end if; return app.ank_s(ref, b);
  elsif kd = 'p' then
    k := app.partner(me->>'employerId');
    if r <> 'admin' and not (r = 'employer' and k <> '' and app.doc('praksa', ref)->>'place' = k) then perform app.deny('Student nije na praksi kod vas.'); end if;
    return app.ank_p(ref, b, me->>'name', u);
  elsif kd = 'o' and r = 'employer' then
    k := app.partner(me->>'employerId');
    if k = '' or not exists (select 1 from app.docs where col = 'praksa' and not gone and data->>'place' = k and data->>'term' = ref and data->>'status' <> 'sent') then perform app.deny('U tom semestru niste imali studente.'); end if;
    perform app.ank_new('o_' || u || '_' || md5(ref), app.ank_clean('o', b) || jsonb_build_object('kind', 'o', 'term', ref, 'place', k, 'who', me->'name', 'by', u, 'at', app.ms())); return true;
  elsif kd = 'n' and r in ('mentor', 'advisor', 'admin') then
    k := left(btrim(coalesce(b->>'study', '')), 120); if k = '' or coalesce(ref, '') !~* 'semestar \d{4}' then perform app.deny('Odaberite studij.'); end if;
    perform app.ank_new('n_' || u || '_' || md5(ref || k), app.ank_clean('n', b) || jsonb_build_object('kind', 'n', 'term', left(ref, 60), 'study', k, 'who', me->'name', 'by', u, 'at', app.ms())); return true;
  end if;
  perform app.deny('Nemate dopuštenje za ovu anketu.'); return false;
end $$;

-- ankete preko linka, bez računa
create function app.ank_link(t text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare l jsonb;
begin
  if coalesce(t, '') !~ '^[a-z0-9]{20,60}$' then perform app.deny('Link za anketu nije ispravan.'); end if;
  l := app.doc('anklink', t);
  if l is null or coalesce((l->>'exp')::numeric, 0) < app.ms() then perform app.deny('Link za anketu je istekao ili više ne vrijedi. Zatražite novi od koordinatora prakse.'); end if;
  delete from app.tries where at < now() - interval '1 day';
  if (select count(*) from app.tries where k = t and at > now() - interval '1 hour') > 400 then perform app.deny('Previše pokušaja. Pokušajte ponovno za sat vremena.'); end if;
  insert into app.tries (k) values (t);
  return l;
end $$;
-- student se prepoznaje JMBAG-om ili e-mailom iz prijave
create function app.ank_find(tm text, w text) returns text language sql stable security definer set search_path = '' as $$
  select id from app.docs where col = 'praksa' and not gone and data->>'term' = tm and coalesce(data->>'place', '') <> '' and coalesce(data->>'status', 'sent') <> 'sent' and case
      when w ~ '@' then lower(btrim(w)) = any (regexp_split_to_array(lower(coalesce(data->>'email', '')), '[\s,;]+'))
      else length(ltrim(regexp_replace(w, '\D', '', 'g'), '0')) >= 6 and ltrim(regexp_replace(regexp_replace(coalesce(data->>'jmbag', ''), '\(.*?\)', '', 'g'), '\D', '', 'g'), '0') = ltrim(regexp_replace(w, '\D', '', 'g'), '0') end
    order by app.has('ankete', 's_' || id), data->>'end' desc nulls last limit 1 $$;
create function public.anketa_open(t text, w text default '') returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare l jsonb := app.ank_link(t); i text; x jsonb;
begin
  if l->>'kind' = 's' then
    if coalesce(w, '') = '' then return jsonb_build_object('kind', 's', 'term', l->'term'); end if;
    i := app.ank_find(l->>'term', left(w, 160)); if i is null then perform app.deny('Nismo pronašli raspoređenu praksu s tim podacima. Provjerite JMBAG ili upišite e-mail iz prijave za praksu.'); end if;
    x := app.doc('praksa', i); return jsonb_build_object('kind', 's', 'term', l->'term', 'found', true, 'done', app.has('ankete', 's_' || i), 'ready', app.ank_ready(i, x), 'end', x->'end');
  elsif l->>'kind' = 'p' then
    return jsonb_build_object('kind', 'p', 'term', l->'term', 'place', l->'place', 'contact', l->'contact', 'org', app.has('odgovori', 'o_' || t), 'students', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'first', data->'first', 'last', data->'last', 'program', data->'program', 'loc', data->'loc', 'start', data->'start', 'end', data->'end', 'ready', app.ank_ready(id, data), 'done', app.has('odgovori', 'p_' || id)) order by data->>'last', data->>'first')
      from app.docs where col = 'praksa' and not gone and coalesce(data->>'status', 'sent') <> 'sent' and data->>'term' = l->>'term' and data->>'place' = l->>'place' and lower(coalesce(data->>'contactMail', '')) = lower(coalesce(l->>'contactMail', ''))), '[]'));
  end if;
  return jsonb_build_object('kind', 'n', 'term', l->'term');
end $$;
create function public.anketa_send(t text, kd text, ref text, b jsonb) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare l jsonb := app.ank_link(t); i text; x jsonb; k text;
begin
  if octet_length(coalesce(b, '{}')::text) > 12000 then perform app.deny('Komentar je predugačak.'); end if;
  if l->>'kind' = 's' and kd = 's' then
    i := app.ank_find(l->>'term', left(ref, 160)); if i is null then perform app.deny('Nismo pronašli praksu s tim podacima.'); end if; return app.ank_s(i, b);
  elsif l->>'kind' = 'p' and kd = 'p' then
    x := app.doc('praksa', ref);
    if x is null or x->>'term' is distinct from l->>'term' or x->>'place' is distinct from l->>'place' or lower(coalesce(x->>'contactMail', '')) <> lower(coalesce(l->>'contactMail', '')) then perform app.deny('Student nije na ovom popisu.'); end if;
    return app.ank_p(ref, b, coalesce(nullif(btrim(b->>'who'), ''), l->>'contact', ''), '');
  elsif l->>'kind' = 'p' and kd = 'o' then
    if app.has('odgovori', 'o_' || t) then perform app.deny('Ovaj dio je već ispunjen. Hvala vam!'); end if;
    perform app.ank_new('o_' || t, app.ank_clean('o', b) || jsonb_build_object('kind', 'o', 'term', l->'term', 'place', l->'place', 'who', left(coalesce(nullif(btrim(b->>'who'), ''), l->>'contact', ''), 100), 'by', '', 'at', app.ms())); return true;
  elsif l->>'kind' = 'n' and kd = 'n' then
    k := left(btrim(coalesce(b->>'study', '')), 120); if k = '' then perform app.deny('Odaberite studij.'); end if;
    if length(btrim(coalesce(b->>'who', ''))) < 3 then perform app.deny('Upišite ime i prezime.'); end if;
    i := 'n_' || md5(t || k || lower(btrim(b->>'who'))); if app.has('odgovori', i) then perform app.deny('Za ovaj studij ste već ispunili anketu. Hvala vam!'); end if;
    if (select count(*) from app.docs where col = 'odgovori' and not gone and data->>'link' = t) >= 200 then perform app.deny('Ova anketa je zatvorena.'); end if;
    perform app.ank_new(i, app.ank_clean('n', b) || jsonb_build_object('kind', 'n', 'term', l->'term', 'study', k, 'who', left(btrim(b->>'who'), 100), 'by', '', 'link', t, 'at', app.ms())); return true;
  end if;
  perform app.deny('Link za anketu nije ispravan.'); return false;
end $$;
-- adresa za slanje ankete: čita je samo poslužiteljska funkcija
create function public.kompas_anketa_mail(kd text, ref text) returns text language sql stable security definer set search_path = '' as $$
  select (regexp_match(case kd when 's' then app.doc('praksa', ref)->>'email' when 'p' then app.doc('anklink', ref)->>'contactMail' end, '[^\s,;<>"]+@[^\s,;<>"]+\.[A-Za-z]{2,}'))[1] $$;

revoke all on function app.ank_link(text), app.ank_find(text, text), public.kompas_anketa(text, text, jsonb), public.anketa_open(text, text), public.anketa_send(text, text, text, jsonb), public.kompas_anketa_mail(text, text) from public, anon, authenticated;
grant execute on function public.kompas_anketa(text, text, jsonb) to authenticated;
grant execute on function public.anketa_open(text, text), public.anketa_send(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.kompas_anketa_mail(text, text) to service_role;

do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  t := replace(s, $a$  elsif c in ('views', 'gdpr') then return case when adm or own then d end;$a$, $b$  -- odgovor studenta: poslodavac se vidi tek kad su za njega odgovorila barem tri studenta
  elsif c = 'odgovori' then
    if adm then return case when d->>'kind' = 's' and (select count(*) from app.docs z where z.col = 'odgovori' and not z.gone and z.data->>'kind' = 's' and z.data->>'term' = d->>'term' and z.data->>'place' = d->>'place') < 3 then d - 'place' else d end; end if;
    return case when d->>'by' = u or (r = 'employer' and d->>'kind' in ('p', 'o') and app.partner(e) <> '' and d->>'place' = app.partner(e))
      or (r = 'mentor' and d->>'kind' = 'p' and exists (select 1 from app.docs where col = 'internships' and data->>'praksaId' = d->>'pid' and data->>'mentorId' = u and not gone)) then d end;
  elsif c = 'anklink' then return case when adm then d end;
  elsif c = 'evaluacije' then return case when adm or adv then d end;
  elsif c in ('views', 'gdpr', 'ankete') then return case when adm or own then d end;$b$);
  if t = s then raise exception 'see: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  -- odgovori se ne mogu mijenjati; administrator može poništiti samo anketu poslodavca ili nastavnika
  t := replace(s, $a$    if adm and c not in ('users') then return o; end if;$a$, $b$    if c = 'ankete' or (c = 'odgovori' and o->>'kind' = 's') then perform app.deny('Studentska anketa ne može se poništiti.'); end if;
    if adm and c not in ('users') then return o; end if;$b$);
  if t = s then raise exception 'allow (brisanje): mjesto nije pronađeno'; end if; s := t;
  t := replace(s, $a$  ch := app.diff(o, n);$a$, $b$  if c in ('odgovori', 'ankete') then perform app.deny('Odgovori iz anketa ne mogu se mijenjati.'); end if;
  ch := app.diff(o, n);$b$);
  if t = s then raise exception 'allow (upis): mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('public.kompas_erase(text)'::regprocedure);
  t := replace(s, $a$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$a$, $b$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'odgovori' and not gone and coalesce((t->>'approved')::boolean, false) and data->>'pid' in (select id from app.docs where col = 'praksa' and data->>'userId' = target);
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$b$);
  if t = s then raise exception 'erase: mjesto nije pronađeno'; end if; execute t;
end $m$;
