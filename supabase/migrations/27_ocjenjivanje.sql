-- Ocjenjivanje i vrednovanje: kolegiji, dolasci, ocjene i pravila u zasebnoj, nedostupnoj shemi "ocj".
-- Studenti ovdje nemaju pristup. Nastavnik vidi i upisuje samo svoje kolegije, prodekan vidi sve i šalje opomene, administrator uređuje podatke i pravila, a ocjene ne upisuje.
create schema if not exists ocj;
revoke all on schema ocj from public;
create table ocj.docs (col text not null, id text not null, data jsonb not null default '{}', at timestamptz not null default clock_timestamp(), gone boolean not null default false, primary key (col, id));
alter table ocj.docs enable row level security;
create index ocj_at on ocj.docs (at);
create index ocj_k on ocj.docs (col, (data->>'k'));
create index ocj_ch on ocj.docs ((data->>'ch')) where col = 'qr';
create index ocj_uid on ocj.docs ((data->>'uid')) where col = 'oso';
-- kod za potvrdu službene adrese (samo otisak) i neuspjele potvrde dolaska
create table ocj.kod (uid text primary key, h text not null, exp timestamptz not null, n int not null default 0, slano int not null default 1);
alter table ocj.kod enable row level security;
create table ocj.pokusaj (ch text not null, v text not null, at timestamptz not null default clock_timestamp());
alter table ocj.pokusaj enable row level security;
create index ocj_pok on ocj.pokusaj (ch, at);

create function ocj.doc(c text, i text) returns jsonb language sql stable security definer set search_path = '' as $$ select data || jsonb_build_object('id', id) from ocj.docs where col = c and id = i and not gone $$;
create function ocj.domene() returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce((select array_agg(x) from jsonb_array_elements_text(ocj.doc('post', 'opce')->'dom') x), array['fazos.hr']) $$;
create function ocj.danas() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Zagreb')::date $$;
create function ocj.slucajno(n int) returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + get_byte(b, i) % 31, 1), '') from (select extensions.gen_random_bytes(n) b) x, generate_series(0, n - 1) i $$;
create function ocj.ime(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(t, '')), 'čćžšđáàâäãåéèêëíìîïóòôöõøúùûüñçýęąłńśźż', 'cczsdaaaaaaeeeeiiiioooooouuuuncyeaalnszz'), '[^a-z]', '', 'g') $$;

-- tko sam u ovom modulu; nastavnik ulazi samo lozinkom, ne i Googleom
create function ocj.who() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u jsonb := app.who(); p jsonb; r text;
begin
  if u is null or not coalesce((u->>'approved')::boolean, false) or u ? 'stop' then return null; end if;
  select data || jsonb_build_object('id', id) into p from ocj.docs where col = 'oso' and data->>'uid' = u->>'id' and not gone limit 1;
  r := case when u->>'role' = 'admin' and not app.lim(u) then 'admin' when u->>'role' = 'mentor' and coalesce((u->>'dean')::boolean, false) then 'dekan' else p->>'role' end;
  if r is null then return null; end if;
  if r not in ('admin', 'dekan') and coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb->'amr' @> '[{"method": "oauth"}]' then return null; end if;
  return jsonb_build_object('id', coalesce(p->>'id', 'u-' || (u->>'id')), 'uid', u->>'id', 'role', r, 'name', coalesce(p->>'name', u->>'name'), 'nova', p is null);
end $$;
create function ocj.moj(p text, d jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(d->>'nos' = p, false) or exists (select 1 from jsonb_array_elements(coalesce(d->'staff', '[]')) s where s->>'o' = p) $$;
create function ocj.javi(u text, t text) returns void language sql volatile security definer set search_path = '' as $$
  insert into app.docs (col, id, data) values ('notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', u, 'text', left(t, 200), 'link', 'ocj', 'area', 'o', 'at', app.ms(), 'read', false)) $$;
create function ocj.javi_adm(t text) returns void language sql volatile security definer set search_path = '' as $$
  select ocj.javi(x.id, t) from (select id from app.docs where col = 'users' and data->>'role' = 'admin' and coalesce((data->>'approved')::boolean, false) and not coalesce((data->>'lim')::boolean, false) and not gone
    union select data->>'uid' from ocj.docs where col = 'oso' and data->>'role' = 'admin' and data ? 'uid' and not gone) x $$;
create function ocj.zapis(p text, k text, t text) returns void language sql volatile security definer set search_path = '' as $$
  insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', p, 'k', coalesce(k, ''), 'j', '', 'what', left(t, 300))) $$;

-- što korisnik vidi
create function public.ocj_pull(since timestamptz default null) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); u text; t timestamptz := clock_timestamp() - interval '5 seconds'; sve boolean; ks text[] := '{}'; js text[] := '{}'; r jsonb;
begin
  if me is null then return jsonb_build_object('now', t, 'ms', app.ms(), 'me', null, 'docs', '[]'::jsonb); end if;
  u := me->>'id'; sve := me->>'role' in ('admin', 'dekan');
  if (me->>'nova')::boolean then insert into ocj.docs (col, id, data) values ('oso', u, jsonb_build_object('name', me->'name', 'role', me->'role', 'uid', me->'uid', 'acc', app.ms())) on conflict (col, id) do nothing; end if;
  if not sve then
    select coalesce(array_agg(id), '{}') into ks from ocj.docs where col = 'kol' and not gone and ocj.moj(u, data);
    select coalesce(array_agg(distinct data->>'j'), '{}') into js from ocj.docs where col = 'upi' and not gone and data->>'k' = any(ks);
  end if;
  select coalesce(jsonb_agg(jsonb_build_array(col, id, v)), '[]') into r from (
    select col, id, gone, data, case when gone then null when sve then data
      when col = 'kol' then case when id = any(ks) then data end
      when col in ('upi', 'log') then case when data->>'k' = any(ks) then data end
      when col = 'stu' then case when id = any(js) then data end
      when col = 'oso' then case when id = u then data else jsonb_build_object('name', data->'name', 'role', data->'role') end
      when col = 'post' then data
      when col = 'opo' then case when data->>'to' = u then data end
      when col = 'qr' then case when data->>'by' = u then data end end v
    from ocj.docs where (since is null and not gone and (col <> 'log' or at > now() - interval '400 days')) or at >= since) q
  -- brisanje se javlja bez otkrivanja tuđih zapisa (oznaka upisa sadrži JMBAG)
  where v is not null or since is not null and (sve or col = 'kol' or col = 'upi' and gone and data->>'k' = any(ks));
  if me->>'role' = 'admin' then
    r := r || coalesce((select jsonb_agg(jsonb_build_array('reg', x.id, case when x.gone then null else jsonb_build_object('name', x.data->'name', 'mail', x.data->'email', 'phone', x.data->'phone', 'at', x.data->'at',
        'ver', coalesce(x.data->>'verified' = lower(x.data->>'email'), false), 'st', case when coalesce((x.data->>'approved')::boolean, false) then 'ok' else 'ceka' end, 'oso', (select o.id from ocj.docs o where o.col = 'oso' and o.data->>'uid' = x.id and not o.gone limit 1)) end))
      from app.docs x where x.col = 'users' and (x.data->>'role' = 'nastavnik' or x.gone) and (since is null and not x.gone or x.at >= since)), '[]');
    if since is null then r := r || coalesce((select jsonb_agg(jsonb_build_array('rac', x.id, jsonb_build_object('name', x.data->'name', 'mail', x.data->'email'))) from app.docs x where x.col = 'users' and not x.gone and x.data->>'role' = 'mentor'
      and coalesce((x.data->>'approved')::boolean, false) and lower(split_part(x.data->>'email', '@', 2)) = any(ocj.domene()) and not exists (select 1 from ocj.docs o where o.col = 'oso' and o.data->>'uid' = x.id and not o.gone)), '[]'); end if;
  end if;
  return jsonb_build_object('now', t, 'ms', app.ms(), 'me', me - 'nova', 'docs', r);
end $$;

-- izmjena po dijelovima, da se istodobni upisi dvoje nastavnika ne pregaze: {k: polje, s: podpolje ili e: oznaka člana popisa, v: vrijednost}; bez v znači brisanje
create function ocj.patch(o jsonb, p jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare x jsonb; r jsonb := coalesce(o, '{}'); k text; a jsonb;
begin
  for x in select * from jsonb_array_elements(p) loop
    k := x->>'k';
    if x ? 'e' then
      a := case when jsonb_typeof(r->k) = 'array' then r->k else '[]' end;
      if not x ? 'v' then a := coalesce((select jsonb_agg(e order by n) from jsonb_array_elements(a) with ordinality z(e, n) where e->>'id' is distinct from x->>'e'), '[]');
      elsif exists (select 1 from jsonb_array_elements(a) e where e->>'id' = x->>'e') then a := (select jsonb_agg(case when e->>'id' = x->>'e' then x->'v' else e end order by n) from jsonb_array_elements(a) with ordinality z(e, n));
      else a := a || jsonb_build_array(x->'v'); end if;
      r := r || jsonb_build_object(k, a);
    elsif x ? 's' then
      a := case when jsonb_typeof(r->k) = 'object' then r->k else '{}' end;
      r := r || jsonb_build_object(k, case when x ? 'v' then a || jsonb_build_object(x->>'s', x->'v') else a - (x->>'s') end);
    elsif x ? 'v' then r := r || jsonb_build_object(k, x->'v'); else r := r - k; end if;
  end loop; return r;
end $$;

create function ocj.ocjena(v jsonb, lo int, hi int) returns boolean language sql immutable set search_path = '' as $$
  select v is null or jsonb_typeof(v) = 'null' or (jsonb_typeof(v) = 'number' and v::text ~ '^\d{1,3}$' and v::text::int between lo and hi) $$;
create function ocj.tipovi(u text, k jsonb) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct t), '{}') from jsonb_array_elements(coalesce(k->'staff', '[]')) s, jsonb_array_elements_text(s->'p') t where s->>'o' = u $$;

-- provjera svakog upisa; vraća zapis koji se smije spremiti
create function ocj.allow(me jsonb, op text, c text, i text, o jsonb, n jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u text := me->>'id'; r text := me->>'role'; adm boolean := r = 'admin'; ch text[] := app.diff(o, n); k jsonb; nos boolean; tip text[]; x jsonb; y jsonb; f text; no text := 'Nemate dopuštenje za ovu promjenu.'; zk text := 'Kolegij je zaključan.';
begin
  if c in ('oso', 'post', 'stu') then
    if not adm then perform app.deny(no); end if;
    if c = 'oso' then
      if op = 'del' then if o ? 'uid' or exists (select 1 from ocj.docs where col = 'kol' and not gone and ocj.moj(i, data)) then perform app.deny('Osoba ima kolegije ili račun.'); end if; return o; end if;
      if o is null then n := n - 'uid' - 'acc' - 'mail'; elsif ch && array['uid', 'acc', 'mail'] then perform app.deny(no); end if;
      if i = u and 'role' = any(ch) then perform app.deny('Vlastitu ovlast ne možete promijeniti.'); end if;
      if coalesce(n->>'role', '') not in ('nast', 'admin', 'dekan') or length(trim(coalesce(n->>'name', ''))) < 3 then perform app.deny('Upišite ime i ovlast.'); end if;
    end if;
    if c = 'stu' and op <> 'del' and (i !~ '^\d{10}$' and o is null or coalesce(n->>'last', '') = '') then perform app.deny('Student nema ispravan JMBAG ili prezime.'); end if;
    if op = 'del' and c <> 'stu' then perform app.deny(no); end if;
    if op = 'del' and exists (select 1 from ocj.docs where col = 'upi' and not gone and data->>'j' = i) then perform app.deny('Student je upisan na kolegije.'); end if;
    return case when op = 'del' then o else n end;
  elsif c = 'log' then
    if o is not null or op = 'del' then perform app.deny(no); end if;
    return jsonb_build_object('at', app.ms(), 'by', u, 'k', left(coalesce(n->>'k', ''), 60), 'j', left(coalesce(n->>'j', ''), 12), 'what', left(n->>'what', 300));
  elsif c = 'opo' then
    if o is null and op <> 'del' and r = 'dekan' then
      x := ocj.doc('oso', n->>'to'); if x is null or length(trim(coalesce(n->>'txt', ''))) < 5 then perform app.deny('Opomena nije ispravna.'); end if;
      if x ? 'uid' then perform ocj.javi(x->>'uid', 'Opomena prodekana: nedostaje upis dolazaka ili ocjena.'); end if;
      return jsonb_build_object('to', n->'to', 'by', u, 'at', app.ms(), 'txt', left(n->>'txt', 4000), 'l', coalesce(n->'l', '[]'), 'read', 0);
    elsif op <> 'del' and o->>'to' = u and ch <@ array['read'] then return o || jsonb_build_object('read', app.ms()); end if;
    perform app.deny(no);
  elsif c = 'kol' then
    if op = 'del' then if not adm or exists (select 1 from ocj.docs where col = 'upi' and not gone and data->>'k' = i) then perform app.deny('Kolegij ima upisane studente.'); end if; return o; end if;
    if o is null then if not adm then perform app.deny(no); end if; return n - 'lock'; end if;
    if jsonb_typeof(o->'lock') = 'object' then
      if adm and jsonb_typeof(n->'lock') is distinct from 'object' and ch <@ array['lock'] then return n - 'lock'; end if; perform app.deny(zk);
    end if;
    if o->>'nos' = u then
      if not adm then perform app.only(ch, array['pn', 'h', 'ses', 'staff', 'slots', 'lock', 'man']); end if;
      if jsonb_typeof(n->'lock') = 'object' then n := n || jsonb_build_object('lock', (n->'lock') || jsonb_build_object('at', app.ms(), 'by', u)); end if; return n;
    end if;
    if adm then if jsonb_typeof(n->'lock') = 'object' then perform app.deny('Kolegij zaključuje nositelj.'); end if; return n; end if;
    -- suradnik: samo upisani dolasci i tema za svoju vrstu nastave
    tip := ocj.tipovi(u, o); if tip = '{}' then perform app.deny(no); end if; perform app.only(ch, array['ses']);
    if exists (select 1 from (select e->>'id' id, e from jsonb_array_elements(coalesce(o->'ses', '[]')) e) a full join (select e->>'id' id, e from jsonb_array_elements(coalesce(n->'ses', '[]')) e) b using (id)
      where a.e is distinct from b.e and (a.e is null or b.e is null or not (a.e->>'t' = any(tip)) or not app.diff(a.e, b.e) <@ array['rec', 'by', 'tema'])) then perform app.deny(no); end if;
    return n;
  elsif c = 'upi' then
    k := ocj.doc('kol', coalesce(n, o)->>'k'); if k is null or i <> concat(coalesce(n, o)->>'k', '_', coalesce(n, o)->>'j') then perform app.deny(no); end if;
    if jsonb_typeof(k->'lock') = 'object' then perform app.deny(zk); end if;
    if op = 'del' then if not adm then perform app.deny(no); end if; return jsonb_build_object('k', o->'k'); end if;
    if o is null then
      if not adm or ocj.doc('stu', n->>'j') is null then perform app.deny(no); end if;
      -- kad smjer dobije svoju grupu, dolasci i ocjene prelaze nepromijenjeni
      if k ? 'od' then select data into y from ocj.docs where col = 'upi' and id = concat(k->>'od', '_', n->>'j') and not gone; if y is not null and y - 'k' = n - 'k' then return n; end if; end if;
      return jsonb_build_object('k', n->'k', 'j', n->'j');
    end if;
    nos := k->>'nos' = u; tip := case when nos then array['p', 'v', 's'] else ocj.tipovi(u, k) end; if tip = '{}' then perform app.deny(no); end if;
    perform app.only(ch, case when nos then array['ab', 'a', 'v', 's', 'p', 'pp', 'd', 'z', 'just', 'x', 'y'] else array['ab'] || array_remove(tip, 'p') end);
    for f in select unnest(app.diff(o->'ab', n->'ab')) loop
      select e into x from jsonb_array_elements(coalesce(k->'ses', '[]')) e where e->>'id' = f;
      if x is null and not n->'ab' ? f then continue; end if;
      if x is null or not (x->>'t' = any(tip)) or not ocj.ocjena(n->'ab'->f, 0, 24) then perform app.deny('Izostanak nije ispravan.'); end if;
    end loop;
    foreach f in array array['a', 'v', 's', 'd'] loop if not ocj.ocjena(n->f, 0, 5) then perform app.deny('Ocjena mora biti od 1 do 5.'); end if; end loop;
    if not ocj.ocjena(n->'x', 0, 100) or not ocj.ocjena(n->'y', 0, 100) then perform app.deny('Bodovi nisu ispravni.'); end if;
    foreach f in array array['p', 'pp'] loop if jsonb_typeof(n->f) = 'array' and (jsonb_array_length(n->f) > 8 or exists (select 1 from jsonb_array_elements(n->f) e where not ocj.ocjena(e, 0, 5))) then perform app.deny('Ocjena mora biti od 1 do 5.'); end if; end loop;
    if jsonb_typeof(n->'z') = 'array' and (jsonb_array_length(n->'z') > 12 or exists (select 1 from jsonb_array_elements(n->'z') e where not ocj.ocjena(e->'g', 0, 5))) then perform app.deny('Ocjena mora biti od 1 do 5.'); end if;
    return n;
  end if;
  perform app.deny(no); return null;
end $$;

create function public.ocj_write(ops jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); p jsonb; c text; i text; op text; o jsonb; n jsonb; m int := 0;
begin
  if me is null then perform app.deny('Nemate pristup ocjenjivanju.'); end if;
  if jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops) > 600 then perform app.deny('Previše promjena odjednom.'); end if;
  for p in select * from jsonb_array_elements(ops) loop
    c := p->>'c'; i := p->>'i'; op := p->>'op';
    if c not in ('kol', 'upi', 'stu', 'oso', 'post', 'log', 'opo') or i !~ '^[A-Za-z0-9_.:|-]{1,160}$' or op not in ('set', 'patch', 'del') then perform app.deny('Neispravan zapis.'); end if;
    perform pg_advisory_xact_lock(hashtext('ocj/' || c || '/' || i));
    o := null; select data into o from ocj.docs where col = c and id = i and not gone;
    if op = 'patch' and o is null then perform app.deny('Zapis više ne postoji. Osvježite stranicu.'); end if;
    if op = 'del' and o is null then continue; end if;
    n := case op when 'patch' then ocj.patch(o, p->'p') when 'set' then coalesce(p->'d', '{}') end - 'id';
    if op <> 'del' and (jsonb_typeof(n) <> 'object' or octet_length(n::text) > 200000) then perform app.deny('Zapis je prevelik.'); end if;
    n := ocj.allow(me, op, c, i, o, n);
    insert into ocj.docs (col, id, data, gone) values (c, i, n, op = 'del') on conflict (col, id) do update set data = case when op = 'del' and c <> 'upi' then '{}'::jsonb else excluded.data end, gone = excluded.gone, at = clock_timestamp();
    m := m + 1;
  end loop;
  return to_jsonb(m);
end $$;

-- administrator odobrava registraciju ili povezuje postojeći račun s osobom iz izvedbenog plana
create function public.ocj_odobri(racun text, oso text default null, rola text default 'nast') returns text language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); t jsonb := app.doc('users', racun); p text := nullif(oso, ''); x jsonb;
begin
  if me->>'role' is distinct from 'admin' then perform app.deny('Registracije nastavnika odobrava administrator.'); end if;
  if t is null or t->>'role' not in ('nastavnik', 'mentor') then perform app.deny('Račun ne postoji.'); end if;
  if not lower(split_part(t->>'email', '@', 2)) = any(ocj.domene()) then perform app.deny('Račun nema službenu adresu.'); end if;
  if rola not in ('nast', 'admin', 'dekan') then perform app.deny('Nepoznata ovlast.'); end if;
  if exists (select 1 from ocj.docs where col = 'oso' and data->>'uid' = racun and not gone) then perform app.deny('Račun je već povezan.'); end if;
  if p is null then p := 'n' || ocj.slucajno(10); x := jsonb_build_object('name', t->'name'); else x := ocj.doc('oso', p) - 'id'; if x is null then perform app.deny('Osoba ne postoji.'); end if; if x ? 'uid' then perform app.deny('Osoba već ima račun.'); end if; end if;
  insert into ocj.docs (col, id, data) values ('oso', p, x || jsonb_build_object('role', rola, 'uid', racun, 'mail', t->'email', 'acc', app.ms())) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
  if t->>'role' = 'nastavnik' then update app.docs set data = data || jsonb_build_object('approved', true, 'okAt', app.ms()), at = clock_timestamp() where col = 'users' and id = racun; end if;
  perform ocj.javi(racun, 'Imate pristup ocjenjivanju i vrednovanju.'); perform ocj.zapis(me->>'id', '', 'Odobren pristup: ' || (t->>'name') || ' (' || (t->>'email') || ')');
  return p;
end $$;
create function public.ocj_ukloni(oso text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); x jsonb := ocj.doc('oso', oso); t jsonb;
begin
  if me->>'role' is distinct from 'admin' or x is null or oso = me->>'id' then perform app.deny('Nemate dopuštenje za ovu promjenu.'); end if;
  t := app.doc('users', x->>'uid'); if t->>'role' = 'admin' or coalesce((t->>'dean')::boolean, false) then perform app.deny('Pristup administratora i prodekana mijenja se u Upravljanju sustavom.'); end if;
  update ocj.docs set data = data - 'uid' - 'mail' - 'acc' || '{"role": "nast"}', at = clock_timestamp() where col = 'oso' and id = oso;
  update app.docs set data = data || '{"approved": false}', at = clock_timestamp() where col = 'users' and id = x->>'uid' and data->>'role' = 'nastavnik';
  perform ocj.zapis(me->>'id', '', 'Uklonjen pristup: ' || (x->>'name')); return true;
end $$;

-- potvrda službene adrese kodom iz e-maila; poziva je samo poslužiteljska funkcija
create function public.ocj_kod(u uuid, otisak text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare t jsonb := app.doc('users', u::text); z ocj.kod;
begin
  if t->>'role' is distinct from 'nastavnik' or t->>'verified' = lower(t->>'email') then return null; end if;
  select * into z from ocj.kod where uid = u::text; if z.slano >= 6 and z.exp > now() - interval '12 hours' then perform app.deny('Previše poslanih kodova. Pokušajte sutra ili se javite administratoru.'); end if;
  insert into ocj.kod (uid, h, exp) values (u::text, otisak, now() + interval '30 minutes') on conflict (uid) do update set h = excluded.h, exp = excluded.exp, n = 0, slano = case when z.exp < now() - interval '12 hours' then 1 else ocj.kod.slano + 1 end;
  return t->>'email';
end $$;
create function public.ocj_kod_potvrdi(u uuid, otisak text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare z ocj.kod; t jsonb := app.doc('users', u::text);
begin
  select * into z from ocj.kod where uid = u::text for update; if z.uid is null then return false; end if;
  if z.exp < now() or z.n >= 8 then perform app.deny('Kod je istekao. Zatražite novi.'); end if;
  if z.h <> otisak then update ocj.kod set n = n + 1 where uid = z.uid; return false; end if;
  delete from ocj.kod where uid = z.uid; update app.docs set data = data || jsonb_build_object('verified', lower(data->>'email')), at = clock_timestamp() where col = 'users' and id = u::text;
  perform ocj.javi_adm('Nova registracija nastavnika: ' || left(t->>'name', 80)); return true;
end $$;
create function public.ocj_bez_koda(u uuid) returns void language sql volatile security definer set search_path = '' as $$
  select ocj.javi_adm('Nova registracija nastavnika, adresa nije potvrđena kodom: ' || left(app.doc('users', u::text)->>'name', 60)) $$;

create function public.ocj_nastavnik(u uuid) returns boolean language sql stable security definer set search_path = '' as $$ select coalesce(app.doc('users', u::text)->>'role' = 'nastavnik', false) $$;

-- QR prijava dolaska: kod za jedan termin, otvara ga nastavnik i samo na dan nastave
create function ocj.qr_kod(sec text, korak bigint) returns text language sql immutable set search_path = '' as $$ select left(encode(extensions.digest(sec || '|' || korak, 'sha256'), 'hex'), 6) $$;
create function public.ocj_qr(kol text, dan text, op text default 'get', minuta int default 5, mijenja boolean default true, student text default null) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); u text := me->>'id'; k jsonb := ocj.doc('kol', kol); tip text[]; t text; i text; q jsonb;
begin
  if k is null or me is null then perform app.deny('Nemate pravo na ovaj termin.'); end if;
  if jsonb_typeof(k->'lock') = 'object' then perform app.deny('Kolegij je zaključan.'); end if;
  tip := case when k->>'nos' = u then array['p', 'v', 's'] else ocj.tipovi(u, k) end;
  select string_agg(distinct e->>'t', '' order by e->>'t') into t from jsonb_array_elements(coalesce(k->'ses', '[]')) e where e->>'d' = dan and e->>'t' = any(tip); if t is null then perform app.deny('Nemate pravo na ovaj termin.'); end if;
  i := kol || '|' || dan || '|' || t; perform pg_advisory_xact_lock(hashtext('ocjqr/' || i)); select data into q from ocj.docs where col = 'qr' and id = i and not gone;
  q := coalesce(q, jsonb_build_object('k', kol, 'd', dan, 'by', u, 'ch', ocj.slucajno(12), 'c', ocj.slucajno(6), 'sec', ocj.slucajno(32), 'till', 0, 'rot', true, 'got', '{}'::jsonb)) || jsonb_build_object('by', u);
  if op = 'open' then
    if dan <> ocj.danas()::text then perform app.deny('Prijava se može otvoriti samo na dan nastave.'); end if;
    q := q || jsonb_build_object('till', app.ms() + least(60, greatest(1, minuta)) * 60000, 'rot', mijenja); delete from ocj.pokusaj where ch = q->>'ch' or at < now() - interval '2 days';
  elsif op = 'add' then if (q->>'till')::numeric > app.ms() then q := q || jsonb_build_object('till', (q->>'till')::numeric + 300000); end if;
  elsif op = 'end' then q := q || '{"till": 0}';
  elsif op = 'del' then q := jsonb_set(q, '{got}', (q->'got') - coalesce(student, '')); end if;
  insert into ocj.docs (col, id, data) values ('qr', i, q) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
  return q || jsonb_build_object('id', i);
end $$;
-- student bez računa: "hi" provjerava skenirani kod i daje propusnicu, "me" potvrđuje dolazak
create function public.ocj_dolazak(ch text, op text, c text default '', tk text default '', ime text default '', prezime text default '', jmbag text default '', v text default '') returns jsonb language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_variable
declare z ocj.docs; q jsonb; k jsonb; s jsonb; sad numeric := app.ms(); kor bigint := floor(sad / 30000); r text; m int;
begin
  if ch !~ '^[a-z0-9]{12}$' then return '{"t": "no", "why": "old"}'; end if;
  select * into z from ocj.docs d where d.col = 'qr' and d.data->>'ch' = ch and not d.gone for update; if z.id is null then return '{"t": "no", "why": "old"}'; end if;
  q := z.data; if (q->>'till')::numeric <= sad then return jsonb_build_object('t', 'off'); end if;
  k := ocj.doc('kol', q->>'k'); if k is null or jsonb_typeof(k->'lock') = 'object' then return '{"t": "no", "why": "end"}'; end if;
  if op = 'hi' then
    if c <> q->>'c' and not (coalesce((q->>'rot')::boolean, false) and c in (ocj.qr_kod(q->>'sec', kor + 1), ocj.qr_kod(q->>'sec', kor), ocj.qr_kod(q->>'sec', kor - 1), ocj.qr_kod(q->>'sec', kor - 2))) then return '{"t": "no", "why": "old"}'; end if;
    r := ocj.slucajno(10);
    return jsonb_build_object('t', 'ok', 'n', k->'name', 'd', q->'d', 'tm', (select e->>'tm' from jsonb_array_elements(k->'ses') e where e->>'d' = q->>'d' limit 1), 'o', ocj.doc('oso', q->>'by')->'name', 'ms', (q->>'till')::numeric - sad,
      'tk', r || left(encode(extensions.hmac(r || '|' || split_part(z.id, '|', 1), q->>'sec', 'sha256'), 'hex'), 24));
  end if;
  if length(tk) <> 34 or substr(tk, 11) <> left(encode(extensions.hmac(left(tk, 10) || '|' || split_part(z.id, '|', 1), q->>'sec', 'sha256'), 'hex'), 24) then return '{"t": "no", "why": "old"}'; end if;
  select count(*) into m from ocj.pokusaj p where p.ch = ch; if m > 300 or (select count(*) from ocj.pokusaj p where p.ch = ch and p.v = left(v, 40)) > 7 then return '{"t": "no", "why": "puno"}'; end if;
  s := ocj.doc('stu', jmbag);
  if s is null or not exists (select 1 from ocj.docs e where e.col = 'upi' and e.id = concat(q->>'k', '_', jmbag) and not e.gone) or ocj.ime(s->>'last') <> ocj.ime(prezime) or ocj.ime(s->>'first') <> ocj.ime(ime) then
    insert into ocj.pokusaj (ch, v) values (ch, left(v, 40)); return '{"t": "no", "why": "list"}'; end if;
  if q->'got' ? jmbag then return case when q->'got'->jmbag->>'v' = left(v, 40) then '{"t": "yes"}'::jsonb else '{"t": "no", "why": "dup"}'::jsonb end; end if;
  if v <> '' and exists (select 1 from jsonb_each(q->'got') g where g.value->>'v' = left(v, 40)) then return '{"t": "no", "why": "dev"}'; end if;
  update ocj.docs d set data = jsonb_set(d.data, array['got', jmbag], jsonb_build_object('at', sad, 'v', left(v, 40))), at = clock_timestamp() where d.col = 'qr' and d.id = z.id;
  return '{"t": "yes"}';
end $$;

-- prodekanu jednom dnevno javi tko kasni s dolascima, i kad je aplikacija zatvorena
create function ocj.kasni() returns table (o text, n bigint, d text) language sql stable security definer set search_path = '' as $$
  with p as (select coalesce(ocj.doc('post', 'opce'), '{}') x), r as (select coalesce((x->'rok'->>'d')::int, 3) rok, coalesce(nullif(x->>'od', ''), '2000-01-01') od, x->>'ay' ay, x->>'term' term from p)
  select coalesce((select s->>'o' from jsonb_array_elements(coalesce(k.data->'staff', '[]')) s where s->'p' ? (e->>'t') limit 1), k.data->>'nos'), count(distinct (k.id, e->>'d')), min(e->>'d')
  from ocj.docs k, r, jsonb_array_elements(coalesce(k.data->'ses', '[]')) e
  where k.col = 'kol' and not k.gone and k.data->>'ay' = r.ay and k.data->>'term' = r.term and jsonb_typeof(k.data->'lock') is distinct from 'object' and coalesce(e->>'rec', '0') in ('0', '', 'false') and e->>'d' >= r.od and (e->>'d')::date < ocj.danas() - r.rok
    and exists (select 1 from ocj.docs u where u.col = 'upi' and u.data->>'k' = k.id and not u.gone) group by 1 $$;
create function ocj.kasni_javi() returns int language plpgsql volatile security definer set search_path = '' as $$
declare m int; g text; s text; d0 text;
begin
  select count(*), md5(string_agg(x.o || x.n || x.d, ',' order by x.o)), min(x.d) into m, g, d0 from ocj.kasni() x where ocj.doc('oso', x.o) ? 'uid'; -- samo nastavnici koji već imaju račun
  if m = 0 then return 0; end if; select v into s from app.setup where setup.k = 'ocj_kasni'; if s = g then return 0; end if;
  insert into app.setup (k, v) values ('ocj_kasni', g) on conflict (k) do update set v = excluded.v;
  perform ocj.javi(x.id, 'Kasne s upisom dolazaka: ' || m || '. Najstariji termin: ' || to_char(d0::date, 'DD.MM.YYYY.')) from app.docs x where x.col = 'users' and coalesce((x.data->>'dean')::boolean, false) and coalesce((x.data->>'approved')::boolean, false) and not x.gone;
  return m;
end $$;

-- JMBAG iz slobodnog upisa: 10 znamenki, izgubljene vodeće nule se vraćaju, ostalo nije ispravno
create function ocj.jmbag(t text) returns text language sql immutable set search_path = '' as $$
  select case when length(x) between 8 and 10 then lpad(x, 10, '0') end from (select regexp_replace(regexp_replace(coalesce(t, ''), '\(.*\)', '', 'g'), '\D', '', 'g') x) z $$;
-- student dobiva ispravan JMBAG, a upisi, dolasci i ocjene prelaze s njim
create function ocj.premjesti(stari text, novi text) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if novi !~ '^\d{10}$' then perform app.deny('JMBAG ima 10 znamenki.'); end if;
  if ocj.doc('stu', stari) is null then perform app.deny('Student ne postoji.'); end if;
  if ocj.doc('stu', novi) is not null then perform app.deny('Student s tim JMBAG-om već postoji.'); end if;
  insert into ocj.docs (col, id, data) select 'stu', novi, data from ocj.docs where col = 'stu' and id = stari on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
  insert into ocj.docs (col, id, data) select 'upi', concat(data->>'k', '_', novi), data || jsonb_build_object('j', novi) from ocj.docs where col = 'upi' and data->>'j' = stari and not gone on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
  update ocj.docs set gone = true, data = jsonb_build_object('k', data->'k'), at = clock_timestamp() where col = 'upi' and data->>'j' = stari and not gone;
  update ocj.docs set data = jsonb_set(data, '{got}', (data->'got') - stari || jsonb_build_object(novi, data->'got'->stari)), at = clock_timestamp() where col = 'qr' and data->'got' ? stari and not gone;
  update ocj.docs set data = data || jsonb_build_object('j', novi), at = clock_timestamp() where col = 'log' and data->>'j' = stari;
  update ocj.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'stu' and id = stari;
end $$;
create function public.ocj_jmbag(stari text, novi text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who();
begin
  if me->>'role' is distinct from 'admin' then perform app.deny('JMBAG ispravlja administrator.'); end if;
  perform pg_advisory_xact_lock(hashtext('ocj/stu')); perform ocj.premjesti(stari, novi);
  perform ocj.zapis(me->>'id', '', 'Ispravljen JMBAG: ' || stari || ' → ' || novi); return true;
end $$;
-- studenti prijavljeni na stručnu praksu u istoj akademskoj godini dobivaju obvezne kolegije svoje razine, smjera, godine i načina studiranja
-- ponovno pokretanje samo dodaje ono što nedostaje: dolasci, ocjene i ručni ispisi ostaju
create function ocj.iz_prakse() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare p jsonb := ocj.doc('post', 'opce'); x record; j text; sid text; lv text; y int; md text; pr text; q text; n int; svi int := 0; novi int := 0; upisa int := 0; bez jsonb := '[]'; prov jsonb := '[]'; nema jsonb := '[]'; kol text[] := '{}'; k record; im text;
begin
  perform pg_advisory_xact_lock(hashtext('ocj/stu'));
  for x in select distinct on (coalesce(ocj.jmbag(data->>'jmbag'), id)) id, data from app.docs where col = 'praksa' and not gone and position(p->>'ay' in coalesce(data->>'term', '')) > 0 order by coalesce(ocj.jmbag(data->>'jmbag'), id), at desc loop
    j := ocj.jmbag(x.data->>'jmbag'); im := trim(concat(x.data->>'last', ' ', x.data->>'first'));
    lv := case when x.data->>'program' ~* '^\s*(pred|prijed)' then 'P' when x.data->>'program' ~* '^\s*dipl' then 'D' end; y := substring(x.data->>'year' from '\d')::int; md := case when x.data->>'mode' ilike 'izvan%' then 'I' else 'R' end;
    pr := trim(regexp_replace(x.data->>'program', '^.*(smjer|studij)[\s,:–-]*', '', 'i'));
    select m into q from ocj.docs d, jsonb_array_elements_text(coalesce(d.data->'mods', '[]')) m where d.col = 'kol' and not d.gone and d.data->>'lv' = lv and lower(m) = lower(pr) limit 1;
    if q is null or y is null or lv is null then nema := nema || jsonb_build_array(jsonb_build_array(im, coalesce(nullif(pr, ''), 'nema smjera'))); continue; end if;
    sid := null; select id into sid from ocj.docs where col = 'stu' and not gone and data->>'pr' = x.id; if sid is null and j is not null and ocj.doc('stu', j) is not null then sid := j; end if;
    if sid like 'BEZ-%' and j is not null and ocj.doc('stu', j) is null then perform ocj.premjesti(sid, j); sid := j; end if;
    svi := svi + 1;
    if sid is null then
      sid := j; if sid is null then select 'BEZ-' || lpad((coalesce(max(substr(id, 5)::int), 0) + 1)::text, 3, '0') into sid from ocj.docs where col = 'stu' and id ~ '^BEZ-\d+$'; end if;
      insert into ocj.docs (col, id, data) values ('stu', sid, jsonb_build_object('last', trim(x.data->>'last'), 'first', trim(x.data->>'first'), 'lv', lv, 'prog', q, 'year', y, 'mode', md, 'pr', x.id)) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp(); novi := novi + 1;
    end if;
    if sid like 'BEZ-%' then bez := bez || jsonb_build_array(jsonb_build_array(sid, im)); elsif length(regexp_replace(regexp_replace(x.data->>'jmbag', '\(.*\)', '', 'g'), '\D', '', 'g')) < 10 and sid = j then prov := prov || jsonb_build_array(jsonb_build_array(sid, im)); end if;
    for k in select d.id from ocj.docs d where d.col = 'kol' and not d.gone and d.data->>'ay' = p->>'ay' and d.data->>'term' = p->>'term' and not coalesce((d.data->>'izb')::boolean, false) and jsonb_typeof(d.data->'lock') is distinct from 'object' and d.data->>'lv' = lv and coalesce(nullif(d.data->>'mode', ''), 'R') = md
        and (d.data->>'sem')::int = (y - 1) * 2 + case when p->>'term' = 'Z' then 1 else 2 end and (jsonb_array_length(coalesce(d.data->'mods', '[]')) = 0 or d.data->'mods' ? q or q = 'Biljna proizvodnja' and d.data->'mods' ? 'Bilinogojstvo' or q = 'Specijalna zootehnika' and d.data->'mods' ? 'Zootehnika') loop
      kol := kol || k.id; insert into ocj.docs (col, id, data) values ('upi', concat(k.id, '_', sid), jsonb_build_object('k', k.id, 'j', sid)) on conflict (col, id) do nothing; get diagnostics n = row_count; upisa := upisa + n;
    end loop;
  end loop;
  return jsonb_build_object('stu', svi, 'nov', novi, 'upi', upisa, 'kol', (select count(distinct a) from unnest(kol) a), 'bez', bez, 'prov', prov, 'nema', nema);
end $$;
create function public.ocj_iz_prakse() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := ocj.who(); r jsonb;
begin
  if me->>'role' is distinct from 'admin' then perform app.deny('Studente dodjeljuje administrator.'); end if;
  if not exists (select 1 from ocj.docs where col = 'kol' and not gone) then perform app.deny('Najprije učitajte izvedbeni plan.'); end if;
  r := ocj.iz_prakse(); perform ocj.zapis(me->>'id', '', 'Studenti iz stručne prakse: ' || (r->>'stu') || ', novih upisa ' || (r->>'upi')); return r;
end $$;

-- nova uloga "nastavnik": samo službena adresa, a u ostatku aplikacije ne vidi ništa i nitko ga ne vidi
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  t := replace(s, '  if c = ''users'' then
    cand :=', '  if r = ''nastavnik'' then return case when c = ''users'' and i = u or c = ''notifs'' and d->>''to'' = u then d end; end if;
  if c = ''users'' and d->>''role'' = ''nastavnik'' and i <> u then return null; end if;
  if c = ''users'' then
    cand :='); if t = s then raise exception 'see: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  t := replace(s, '  if op = ''del'' then
    if o is null then return null; end if;', '  if r = ''nastavnik'' and (op = ''del'' or c not in (''users'', ''notifs'', ''audit'') or c = ''notifs'' and o is null) then perform app.deny(no); end if;
  if op = ''del'' then
    if o is null then return null; end if;'); if t = s then raise exception 'allow: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  t := replace(s, '''mentor'', ''advisor'', ''admin'')', '''mentor'', ''advisor'', ''admin'', ''nastavnik'')'); if t = s then raise exception 'register: uloge'; end if; s := t;
  t := replace(s, '  if r = ''admin'' then
    delete', '  if r = ''nastavnik'' and (not lower(split_part(p->>''email'', ''@'', 2)) = any(ocj.domene()) or coalesce(p->>''verified'', '''') <> '''') then perform app.deny(''Nastavnici se registriraju službenom adresom fakulteta ('' || array_to_string(ocj.domene(), '', '') || '') i lozinkom.''); end if;
  if r = ''admin'' then
    delete'); if t = s then raise exception 'register: adresa'; end if; s := t;
  t := replace(s, '  if r <> ''admin'' then insert into app.docs', '  if r not in (''admin'', ''nastavnik'') then insert into app.docs'); if t = s then raise exception 'register: obavijest'; end if; execute t;
  s := pg_get_functiondef('public.kompas_pull(timestamptz)'::regprocedure);
  t := replace(s, 'return jsonb_build_object(''now'', t, ''me'', me->''id'', ''docs''', 'return jsonb_build_object(''now'', t, ''me'', me->''id'', ''ocj'', ocj.who()->''role'', ''docs'''); if t = s then raise exception 'pull: mjesto nije pronađeno'; end if; execute t;
end $m$;

revoke all on all functions in schema ocj from public, anon, authenticated;
revoke all on all tables in schema ocj from public, anon, authenticated;
revoke all on function public.ocj_pull(timestamptz), public.ocj_write(jsonb), public.ocj_odobri(text, text, text), public.ocj_ukloni(text), public.ocj_jmbag(text, text), public.ocj_iz_prakse(), public.ocj_qr(text, text, text, int, boolean, text), public.ocj_dolazak(text, text, text, text, text, text, text, text), public.ocj_kod(uuid, text), public.ocj_kod_potvrdi(uuid, text), public.ocj_bez_koda(uuid), public.ocj_nastavnik(uuid) from public, anon, authenticated;
grant execute on function public.ocj_pull(timestamptz), public.ocj_write(jsonb), public.ocj_odobri(text, text, text), public.ocj_ukloni(text), public.ocj_jmbag(text, text), public.ocj_iz_prakse(), public.ocj_qr(text, text, text, int, boolean, text) to authenticated;
grant execute on function public.ocj_dolazak(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.ocj_kod(uuid, text), public.ocj_kod_potvrdi(uuid, text), public.ocj_bez_koda(uuid), public.ocj_nastavnik(uuid) to service_role;

-- radnim danom ujutro, ako je na poslužitelju dostupan raspoređivač
do $c$ begin
  create extension if not exists pg_cron; perform cron.schedule('ocj-kasni', '30 6 * * 1-5', 'select ocj.kasni_javi()');
exception when others then raise notice 'raspoređivač nije dostupan: %', sqlerrm; end $c$;
