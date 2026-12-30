-- Prijavni obrazac po semestru: administrator upiše pravila (settings/praksa, polje obr), a studentu se nude samo počeci
-- koji im odgovaraju. Mjesto se provjerava i rezervira ovdje, u bazi, pa dvije istodobne prijave ne mogu zauzeti isto mjesto.
--   obr[semestar] = { s: najraniji početak, z: krajnji datum završetka, off: [[od, do], …] dani bez prakse, k: tj | blok | dan,
--                     n: najviše studenata istovremeno, e: { poslodavac: { x: ne prima, n, s, z, l: { lokacija: n } } } }
-- Oznaka izračunatog termina: a:2026-10-05:12345 (početak i dani u tjednu). Isti izračun u pregledniku: js/obrazac.js

create function app.praznik(d date) returns boolean language plpgsql immutable set search_path = '' as $$
declare y int := extract(year from d); a int := y % 19; b int := y / 100; c int := y % 100; e int; l int; m int; u date;
begin
  if to_char(d, 'MM-DD') in ('01-01', '01-06', '05-01', '05-30', '06-22', '08-05', '08-15', '11-01', '11-18', '12-25', '12-26') then return true; end if;
  e := (19 * a + b - b / 4 - (b - (b + 8) / 25 + 1) / 3 + 15) % 30; l := (32 + 2 * (b % 4) + 2 * (c / 4) - e - c % 4) % 7; m := (a + 11 * e + 22 * l) / 451;
  u := make_date(y, (e + l - 7 * m + 114) / 31, (e + l - 7 * m + 114) % 31 + 1);
  return d in (u, u + 1, u + 60);
end $$;

-- "Ponedjeljak – petak" -> {1,2,3,4,5}
create function app.dani_u(v text) returns int[] language sql immutable set search_path = '' as $$
  with x as (select translate(lower(coalesce(v, '')), 'čćžšđ', 'cczsd') t),
    f as (select k.i, strpos(case when k.i = 0 then replace(x.t, 'ponedjelj', '_') else x.t end, k.s) p from x, (values (0, 'nedjelj'), (1, 'ponedjelj'), (2, 'utor'), (3, 'srijed'), (4, 'cetvrt'), (5, 'pet'), (6, 'subot')) k(i, s)),
    g as (select array_agg(i order by p) a from f where p > 0)
  select case when a is null then '{1,2,3,4,5}'::int[] when cardinality(a) = 2 and v ~ '[–-]|\mdo\M' and a[1] < a[2] then array(select generate_series(a[1], a[2])) else a end from g $$;

create function app.dani_t(w int[]) returns text language plpgsql immutable set search_path = '' as $$
declare n int := cardinality(w); z text[] := array['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota']; a int[] := array(select k from unnest(w) k order by 1); t text;
begin
  if n = 0 then return ''; end if; t := z[a[1] + 1]; if n = 1 then return t; end if;
  if n > 2 and a[n] - a[1] = n - 1 then return t || ' – ' || lower(z[a[n] + 1]); end if;
  for i in 2 .. n - 1 loop t := t || ', ' || lower(z[a[i] + 1]); end loop; return t || ' i ' || lower(z[a[n] + 1]);
end $$;

-- ide li se toga dana na praksu
create function app.obr_ide(d date, w int[], o jsonb) returns boolean language sql immutable set search_path = '' as $$
  select extract(dow from d)::int = any (w) and not app.praznik(d) and not exists (select 1 from jsonb_array_elements(coalesce(o->'off', '[]')) q where to_char(d, 'YYYY-MM-DD') between q->>0 and q->>1) $$;

create function app.obr_prvi(d date, w int[], o jsonb) returns date language plpgsql immutable set search_path = '' as $$
begin for i in 0 .. 399 loop if app.obr_ide(d + i, w, o) then return d + i; end if; end loop; return null; end $$;

-- n dolazaka od zadanog dana
create function app.obr_dani(d date, n int, w int[], o jsonb) returns date[] language plpgsql immutable set search_path = '' as $$
declare r date[] := '{}';
begin for i in 0 .. 799 loop exit when cardinality(r) >= n; if app.obr_ide(d + i, w, o) then r := r || (d + i); end if; end loop; return r; end $$;

-- svi mogući počeci kod poslodavca za zadane dane u tjednu
create function app.obr_poceci(o jsonb, e text, w int[], n int) returns table (s date, z date) language plpgsql immutable set search_path = '' as $$
declare p jsonb := coalesce(o->'e'->e, '{}'); a date := greatest(nullif(o->>'s', '')::date, nullif(p->>'s', '')::date); b date := least(nullif(o->>'z', '')::date, nullif(p->>'z', '')::date); r date[];
begin
  if a is null or coalesce(o->>'z', '') = '' or coalesce(o->>'s', '') = '' or coalesce((p->>'x')::boolean, false) then return; end if;
  s := app.obr_prvi(a, w, o);
  for i in 1 .. 400 loop
    exit when s is null or s > b; r := app.obr_dani(s, n, w, o); exit when cardinality(r) < n; z := r[n]; exit when z > b; return next;
    s := app.obr_prvi(case o->>'k' when 'blok' then z + 1 when 'dan' then s + 1 else date_trunc('week', s)::date + 7 end, w, o);
  end loop;
end $$;

-- dani koje jedna prijava zauzima kod poslodavca: raspored, prihvaćeni termin ili rezervacija iz prijave
create function app.obr_red(x jsonb) returns table (e text, l text, s text, z text, w int[]) language plpgsql stable security definer set search_path = '' as $$
declare c jsonb; d jsonb; q jsonb;
begin
  if coalesce(x->>'status', 'sent') <> 'sent' then
    if coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' and coalesce(x->>'end', '') <> '' then e := x->>'place'; l := coalesce(x->>'loc', ''); s := x->>'start'; z := x->>'end'; w := app.dani_u(x->>'visits'); return next; end if; return;
  end if;
  if jsonb_typeof(x->'choices') is distinct from 'array' then return; end if;
  for c in select v from jsonb_array_elements(x->'choices') v loop
    d := coalesce(x->'dec'->(c->>'e'), '{}'); continue when d->>'v' = 'no'; q := c;
    if d->>'v' = 'yes' and coalesce(d->>'start', '') <> '' then q := d; elsif d->>'v' = 'yes' and coalesce(d->>'slot', '') <> '' then q := coalesce(app.doc('termini', d->>'slot'), '{}'); end if;
    if coalesce(q->>'start', '') <> '' and coalesce(q->>'end', '') <> '' then e := c->>'e'; l := coalesce(nullif(q->>'l', ''), c->>'l', ''); s := q->>'start'; z := q->>'end'; w := app.dani_u(q->>'visits'); return next; end if;
  end loop;
end $$;

-- najveći broj studenata koji je istoga dana kod poslodavca (ili na lokaciji)
create function app.obr_ima(p text, loc text, dd date[], skip text) returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(max(n), 0) from (select count(*) n from unnest(dd) d join (select r.* from app.docs a cross join lateral app.obr_red(a.data) r where a.col = 'praksa' and not a.gone and a.id <> skip) r
    on r.e = p and (loc is null or r.l = loc) and to_char(d, 'YYYY-MM-DD') between r.s and r.z and extract(dow from d)::int = any (r.w) group by d) q $$;

-- provjera termina prije spremanja. st: podaci studenta (tada vrijede i pravila za početak) ili null kad termin bira poslodavac
create function app.obr_uzmi(t text, p text, loc text, sl text, st jsonb, i text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := coalesce(app.doc('settings', 'praksa'), '{}'); o jsonb := x->'obr'->t; pe jsonb; emp jsonb; w int[]; r int[]; d date; n int := coalesce(nullif(x->>'days', '')::int, 12); dd date[]; ce int; cl int; no text := 'Taj termin više nije u ponudi. Odaberite drugi.';
begin
  if o is null or sl !~ '^a:\d{4}-\d\d-\d\d:[0-6]{1,7}$' then perform app.deny(no); end if;
  perform pg_advisory_xact_lock(hashtext('obrazac/' || p));
  begin d := substr(sl, 3, 10)::date; exception when others then perform app.deny(no); end; w := array(select distinct k::int from regexp_split_to_table(substr(sl, 14), '') k order by 1); pe := coalesce(o->'e'->p, '{}');
  if st is not null then
    select v into emp from jsonb_array_elements(coalesce(x->'employers', '[]')) v where v->>'n' = p;
    if emp is null or not (emp->'loc' ? loc) then perform app.deny('Odaberite mjesto prakse.'); end if;
    if coalesce((pe->>'x')::boolean, false) or pe->'l'->>loc = '0' then perform app.deny('Ovdje se u ovom semestru ne primaju studenti. Odaberite drugo mjesto.'); end if;
    if coalesce((emp->>'dip')::boolean, false) and st->>'year' ~ '^3\.' then perform app.deny(p || ' prima samo studente diplomskog studija.'); end if;
    select array(select k::int from jsonb_array_elements_text(v->'d') k order by 1) into r from jsonb_array_elements(coalesce(x->(case when t ~* 'ljet' then 'rulesL' else 'rules' end), '[]')) v where v->>'p' = case when st->>'mode' ~* '^izv' then 'IZVANREDNI STUDIJ' else st->>'program' end limit 1;
    if coalesce(cardinality(r), 0) = 0 then r := '{1,2,3,4,5}'; end if;
    if w <> r or d <= (now() at time zone 'Europe/Zagreb')::date or not exists (select 1 from app.obr_poceci(o, p, w, n) q where q.s = d) then perform app.deny(no); end if;
  end if;
  dd := app.obr_dani(d, n, w, o); if cardinality(dd) < n then perform app.deny(no); end if;
  ce := coalesce(nullif(pe->>'n', ''), nullif(o->>'n', ''))::int; cl := nullif(pe->'l'->>loc, '')::int;
  if app.obr_ima(p, null, dd, i) >= ce or app.obr_ima(p, loc, dd, i) >= cl then perform app.deny('Taj je termin popunjen. Odaberite drugi.'); end if;
  return jsonb_build_object('start', to_char(d, 'YYYY-MM-DD'), 'end', to_char(dd[n], 'YYYY-MM-DD'), 'visits', app.dani_t(w));
end $$;

-- u popunjenost ručno upisanog termina ulazi i rezervacija iz prijave
create or replace function app.taken(t text, skip text) returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from app.docs where col = 'praksa' and not gone and id <> skip and (data->>'slot' = t or (coalesce(data->>'status', 'sent') = 'sent' and (
    (data ? 'dec' and exists (select 1 from jsonb_each(data->'dec') z where z.value->>'v' = 'yes' and z.value->>'slot' = t))
    or (data->'choices'->0->'slots'->>0 = t and coalesce(data->'choices'->0->>'start', '') <> '' and coalesce(data->'dec'->(data->'choices'->0->>'e')->>'v', '') = '')))) $$;

-- prijava studenta: prvi odabir dobiva provjeren i rezerviran termin, a ostalo što je stranica poslala o datumima se briše
create function app.obr_prijava(n jsonb, o jsonb, i text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare t text := n->>'term'; c jsonb; b jsonb := o->'choices'->0; sl text; r jsonb; q jsonb; l jsonb := '[]'; k int := 0;
begin
  for c in select v from jsonb_array_elements(n->'choices') v loop
    k := k + 1; c := c - 'start' - 'end' - 'visits'; sl := c->'slots'->>0;
    if k = 1 and sl is not null and app.doc('settings', 'praksa')->'obr'->t is not null then
      if b->>'start' <> '' and b->>'e' = c->>'e' and b->>'l' = c->>'l' and b->'slots'->>0 = sl and o->>'program' is not distinct from n->>'program' and o->>'mode' is not distinct from n->>'mode' and o->>'year' is not distinct from n->>'year' then c := b;
      elsif sl like 'a:%' then r := app.obr_uzmi(t, c->>'e', c->>'l', sl, n, i); c := c || jsonb_build_object('slots', jsonb_build_array(sl)) || r;
      else
        perform pg_advisory_xact_lock(hashtext('termin/' || sl)); q := app.doc('termini', sl);
        if q is null or q->>'e' is distinct from c->>'e' or q->>'term' is distinct from t then perform app.deny('Taj termin više nije u ponudi. Odaberite drugi.'); end if;
        if app.taken(sl, i) >= coalesce((q->>'cap')::int, 0) then perform app.deny('Taj je termin popunjen. Odaberite drugi.'); end if;
        c := c || jsonb_build_object('slots', jsonb_build_array(sl), 'start', q->'start', 'end', q->'end', 'visits', q->'visits');
      end if;
    end if;
    l := l || jsonb_build_array(c);
  end loop;
  return n || jsonb_build_object('choices', l);
end $$;

-- termin koji bira poslodavac. Mjesto koje student već drži ne provjerava se ponovno. Prazan termin: poništeno odbijanje, pa se provjerava je li rezervirano mjesto još slobodno
create function app.obr_bira(k text, sl text, o jsonb, i text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare d jsonb := coalesce(o->'dec'->k, '{}'); y jsonb;
begin
  select v into y from jsonb_array_elements(o->'choices') v where v->>'e' = k limit 1; y := coalesce(y, '{}');
  if d->>'v' = 'no' and sl = '' then sl := y->'slots'->>0; if coalesce(y->>'start', '') = '' or sl not like 'a:%' then return null; end if;
  elsif d->>'v' = 'yes' then if d->>'slot' = sl and coalesce(d->>'start', '') <> '' then return d; end if;
  elsif d->>'v' is distinct from 'no' and y->'slots'->>0 = sl and coalesce(y->>'start', '') <> '' then return y; end if;
  return app.obr_uzmi(o->>'term', k, coalesce(y->>'l', ''), sl, null, i);
end $$;

-- zauzeti dani po poslodavcu i lokaciji, bez imena; student ne vidi vlastitu rezervaciju kao tuđu
create function public.kompas_zauzece() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who(); d text := to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD');
begin
  if me is null or me ? 'stop' then return '[]'; end if;
  return coalesce((select jsonb_agg(jsonb_build_array(q.e, q.l, q.s, q.z, q.w, q.n)) from (select r.e, r.l, r.s, r.z, r.w, count(*) n from app.docs a cross join lateral app.obr_red(a.data) r
    where a.col = 'praksa' and not a.gone and r.z >= d and not (me->>'role' = 'student' and a.data->>'userId' = me->>'id' and coalesce(a.data->>'status', 'sent') = 'sent') group by 1, 2, 3, 4, 5) q), '[]');
end $$;

do $m$
declare s text; t text; a text[]; l text[][] := array[
  -- poslodavac bira i izračunati termin; svoje već rezervirano mjesto student ne može izgubiti
  [$a$        perform pg_advisory_xact_lock(hashtext('termin/' || (n->>'slot'))); x := app.doc('termini', n->>'slot');$a$,
   $b$        if n->>'slot' like 'a:%' then x := app.obr_bira(k, n->>'slot', o, i);
          return o || jsonb_build_object('dec', coalesce(o->'dec', '{}') || jsonb_build_object(k, jsonb_build_object('v', 'yes', 'slot', n->'slot', 'start', x->'start', 'end', x->'end', 'visits', x->'visits', 'by', u, 'at', app.ms()))); end if;
        perform pg_advisory_xact_lock(hashtext('termin/' || (n->>'slot'))); x := app.doc('termini', n->>'slot');$b$],
  [$a$      return o || jsonb_build_object('dec', coalesce(o->'dec', '{}') || jsonb_build_object(k, jsonb_build_object('v', coalesce(n->>'v', ''), 'slot',$a$,
   $b$      if coalesce(n->>'v', '') = '' and o->'dec'->k->>'v' = 'no' then perform app.obr_bira(k, '', o, i); end if;
      return o || jsonb_build_object('dec', coalesce(o->'dec', '{}') || jsonb_build_object(k, jsonb_build_object('v', coalesce(n->>'v', ''), 'slot',$b$],
  [$a$      if o is null then return n || jsonb_build_object('at', app.ms()); end if;
      -- promijeni li$a$, $b$      if o is not null then n := n || jsonb_build_object('term', o->'term'); end if; n := app.obr_prijava(n, o, i);
      if o is null then return n || jsonb_build_object('at', app.ms()); end if;
      -- promijeni li$b$]];
begin
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  foreach a slice 1 in array l loop t := replace(s, a[1], a[2]); if t = s then raise exception 'allow: mjesto nije pronađeno: %', left(a[1], 80); end if; s := t; end loop;
  execute s;
end $m$;

do $m$
declare f text;
begin
  foreach f in array array['app.praznik(date)', 'app.dani_u(text)', 'app.dani_t(int[])', 'app.obr_ide(date,int[],jsonb)', 'app.obr_prvi(date,int[],jsonb)', 'app.obr_dani(date,int,int[],jsonb)', 'app.obr_poceci(jsonb,text,int[],int)', 'app.obr_red(jsonb)',
    'app.obr_ima(text,text,date[],text)', 'app.obr_uzmi(text,text,text,text,jsonb,text)', 'app.obr_prijava(jsonb,jsonb,text)', 'app.obr_bira(text,text,jsonb,text)', 'app.taken(text,text)', 'public.kompas_zauzece()'] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  grant execute on function public.kompas_zauzece() to authenticated;
end $m$;
