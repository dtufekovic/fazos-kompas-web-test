-- 1) blokiran račun: podaci ostaju, a osoba vidi samo obavijest o blokadi (polje stop u korisniku)
-- 2) suradnik: administrator bez brisanja računa, promjene uloga i lozinki (polje lim)
-- 3) zadnja posjeta (vidi je samo administrator), privremena lozinka (polje tmp)
-- 4) obavijesti fakulteta i mentora (objave), 5) izdana uputnica za mentora i poslodavca
create or replace function app.who() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when x.d ? 'stop' then x.d || '{"approved": false}'::jsonb else x.d end from (select app.doc('users', (select auth.uid())::text) d) x $$;
create function app.lim(me jsonb) returns boolean language sql immutable set search_path = '' as $$ select coalesce(me->>'role' = 'admin' and (me->>'lim')::boolean, false) $$;
create function public.kompas_chief() returns boolean language sql stable security definer set search_path = '' as $$ select public.kompas_admin() and not app.lim(app.who()) $$;
create function app.arr(j jsonb) returns jsonb language sql immutable set search_path = '' as $$ select case when jsonb_typeof(j) = 'array' and jsonb_array_length(j) <= 300 then j else '[]'::jsonb end $$;

-- izdana uputnica vrijedi dok se ne promijene podaci koji na njoj pišu
create function app.up_k(d jsonb) returns text language sql immutable set search_path = '' as $$
  select concat(d->>'first', '|', d->>'last', '|', d->>'program', '|', d->>'place', '|', d->>'loc', '|', d->>'start', '|', d->>'days') $$;
create function app.up_j(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when d->>'status' in ('issued', 'done') and d->'up'->>'k' = app.up_k(d) then '{"up": true}'::jsonb else '{}'::jsonb end $$;
create function public.kompas_uputnica(i text) returns text language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who(); d jsonb := app.doc('praksa', i); u text := me->>'id'; r text := me->>'role'; e text;
begin
  if not coalesce((me->>'approved')::boolean, false) or d is null or app.up_j(d) = '{}'::jsonb then return null; end if;
  e := app.partner(me->>'employerId');
  if r = 'admin' or (r = 'employer' and coalesce(e, '') <> '' and d->>'place' = e)
    or (r = 'mentor' and (coalesce((me->>'dean')::boolean, false) or app.prk_men(u, d) or exists (select 1 from app.docs where col = 'internships' and data->>'praksaId' = i and u in (data->>'mentorId', data->>'holderId') and not gone)))
  then return trim(concat(d->>'last', ' ', d->>'first')); end if;
  return null;
end $$;
create function public.kompas_uputnica_set(i text, day text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  update app.docs set data = data || jsonb_build_object('up', jsonb_build_object('at', app.ms(), 'day', left(day, 10), 'k', app.up_k(data))), at = clock_timestamp() where col = 'praksa' and id = i and not gone;
  return found;
end $$;
-- koje od navedenih prijava još postoje (za brisanje uputnica obrisanih prijava)
create function public.kompas_zivi(ids jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(id), '[]'::jsonb) from app.docs where col = 'praksa' and not gone and ids ? id $$;

-- zadnja posjeta
create table app.seen (uid text primary key, at timestamptz not null default now());
alter table app.seen enable row level security;
create function public.kompas_tu() returns void language plpgsql volatile security definer set search_path = '' as $$
declare u text := (select auth.uid())::text;
begin
  if app.doc('users', u) is null then return; end if;
  insert into app.seen as s (uid) values (u) on conflict (uid) do update set at = now() where s.at < now() - interval '10 minutes';
end $$;
create function public.kompas_zadnje() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.kompas_admin() then return '{}'::jsonb; end if;
  return coalesce((select jsonb_object_agg(d.id, floor(extract(epoch from greatest(s.at, a.last_sign_in_at)) * 1000)) from app.docs d left join app.seen s on s.uid = d.id left join auth.users a on a.id::text = d.id where d.col = 'users' and not d.gone and coalesce(s.at, a.last_sign_in_at) is not null), '{}'::jsonb);
end $$;
create function public.kompas_tmp(uid text, v boolean) returns void language sql volatile security definer set search_path = '' as $$
  update app.docs set data = case when v then data || '{"tmp": true}'::jsonb else data - 'tmp' end, at = clock_timestamp() where col = 'users' and id = uid and not gone $$;

-- obavijesti: kome je namijenjena
create function app.obj_za(x jsonb, d jsonb) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare t jsonb := coalesce(d->'to', '{}'); r text := x->>'role'; u text := x->>'id'; f text := d->>'from'; p jsonb := app.arr(t->'p');
begin
  if u is null or not coalesce((x->>'approved')::boolean, false) or x ? 'stop' then return false; end if;
  if coalesce((t->>'m')::boolean, false) then
    if r <> 'student' or (app.arr(t->'u') <> '[]' and not t->'u' ? u) then return false; end if;
    return exists (select 1 from app.docs q where q.col = 'praksa' and not q.gone and q.data->>'userId' = u and (d->>'term' is null or coalesce(q.data->>'term', d->>'term') = d->>'term') and (p = '[]' or p ? (q.data->>'program'))
        and (coalesce((t->>'a')::boolean, false) or app.prk_men(f, q.data) or exists (select 1 from app.docs i where i.col = 'internships' and not i.gone and i.data->>'praksaId' = q.id and f in (i.data->>'mentorId', i.data->>'holderId'))))
      or (p = '[]' and exists (select 1 from app.docs i where i.col = 'internships' and not i.gone and i.data->>'userId' = u and coalesce(i.data->>'praksaId', '') = '' and coalesce(i.data->>'status', 'active') = 'active' and f in (i.data->>'mentorId', i.data->>'holderId')));
  end if;
  if not app.arr(t->'r') ? r then return false; end if;
  if r in ('student', 'alumni') and p <> '[]' and not p ? coalesce(x->>'program', '') then return false; end if;
  if r = 'student' and coalesce((t->>'k')::boolean, false) then
    return exists (select 1 from app.docs q where q.col = 'praksa' and not q.gone and q.data->>'userId' = u and (d->>'term' is null or coalesce(q.data->>'term', d->>'term') = d->>'term') and coalesce(q.data->>'place', '') <> '' and coalesce(q.data->>'status', 'sent') <> 'sent'); end if;
  return true;
end $$;
create function public.kompas_objavi(i text, again boolean default false) returns int language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); d jsonb := app.doc('objave', i); u text := me->>'id'; k int;
begin
  if not coalesce((me->>'approved')::boolean, false) or d is null or not (me->>'role' = 'admin' or (me->>'role' = 'mentor' and d->>'from' = u)) then perform app.deny('Nemate dopuštenje za ovu promjenu.'); end if;
  insert into app.docs (col, id, data) select 'notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', x.id, 'text', left(case when again then 'Izmjena: ' when coalesce((d->'to'->>'m')::boolean, false) then coalesce(d->>'name', 'Mentor') || ': ' else 'Obavijest: ' end || (d->>'title'), 200), 'link', 'objave', 'oid', i, 'by', u, 'at', app.ms(), 'read', false)
    from app.docs x where x.col = 'users' and not x.gone and x.id <> u and app.obj_za(x.data || jsonb_build_object('id', x.id), d)
      and (again or not exists (select 1 from app.docs n where n.col = 'notifs' and not n.gone and n.data->>'oid' = i and n.data->>'to' = x.id));
  get diagnostics k = row_count; return k;
end $$;
create function public.kompas_objave_stat() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who();
begin
  if not coalesce((me->>'approved')::boolean, false) or me->>'role' not in ('admin', 'mentor') then return '{}'::jsonb; end if;
  return coalesce((select jsonb_object_agg(q.o, jsonb_build_array(q.n, q.r)) from (select z.o, count(*) n, count(*) filter (where z.rd) r from (select n.data->>'oid' o, n.data->>'to' t, bool_or((n.data->>'read')::boolean) rd from app.docs n join app.docs d on d.col = 'objave' and d.id = n.data->>'oid' and not d.gone
    where n.col = 'notifs' and not n.gone and n.data ? 'oid' and (me->>'role' = 'admin' or d.data->>'from' = me->>'id') group by 1, 2) z group by 1) q), '{}'::jsonb);
end $$;
create function public.kompas_objava_makni(i text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); d jsonb := app.doc('objave', i);
begin
  if d is null then return false; end if;
  if not coalesce((me->>'approved')::boolean, false) or not (me->>'role' = 'admin' or (me->>'role' = 'mentor' and d->>'from' = me->>'id')) then perform app.deny('Nemate dopuštenje za ovu promjenu.'); end if;
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where not gone and ((col = 'objave' and id = i) or (col = 'notifs' and data->>'oid' = i));
  return true;
end $$;
create function public.kompas_objavljuje() returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((app.who()->>'approved')::boolean and app.who()->>'role' in ('admin', 'mentor'), false) $$;
-- putanja PDF-a, samo onome tko vidi obavijest
create function public.kompas_prilog(i text) returns text language sql stable security definer set search_path = '' as $$ select nullif(app.see(app.who(), 'objave', i, app.doc('objave', i))->>'pdf', '') where app.doc('objave', i) is not null $$;
create function public.kompas_prilog_ima(p text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from app.docs where col = 'objave' and not gone and data->>'pdf' = p) $$;

do $m$
declare s text; t text; p text[]; f text;
  prs text[][] := array[
  -- vidljivost
  ['app.see(jsonb,text,text,jsonb)', $a$begin
  if c = 'users' then$a$, $b$begin
  if me ? 'stop' and not (c = 'users' and i = u) then return null; end if;
  if c = 'users' then$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$if adv then return ((d - 'blocked' - 'owner'$a$, $b$if adv then return ((d - 'blocked' - 'stop' - 'tmp' - 'owner'$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$x := ((d - 'blocked' - 'shield'$a$, $b$x := ((d - 'blocked' - 'stop' - 'tmp' - 'shield'$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$'email', 'contact', 'contactMail'))
$a$, $b$'email', 'contact', 'contactMail')) || app.up_j(d)
$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$'userId', 'at', 'jmbag')) end;$a$, $b$'userId', 'at', 'jmbag')) || app.up_j(d) end;$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$  elsif c in ('events', 'settings') then return d;$a$, $b$  elsif c in ('events', 'settings') then return d;
  elsif c = 'objave' then return case when adm or d->>'from' = u then d when app.obj_za(me, d) then d - 'to' end;$b$],
  ['app.prk_emp(text,text,jsonb)', $a$'contactMail', d->'contactMail'));
  end if;$a$, $b$'contactMail', d->'contactMail')) || app.up_j(d);
  end if;$b$],
  ['app.open_to(jsonb,text)', $a$and d->>'role' in ('student', 'alumni') and$a$, $b$and not d ? 'stop' and d->>'role' in ('student', 'alumni') and$b$],
  ['public.kompas_img(text)', $a$'messages', 'logs')$a$, $b$'messages', 'logs', 'objave')$b$],
  -- upis
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$emp boolean := ok and r = 'employer';$a$, $b$emp boolean := ok and r = 'employer'; lim boolean := ok and app.lim(me); lno text := 'Ovo može samo glavni administrator.';$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$begin
  if op = 'del' then
    if o is null then return null; end if;$a$, $b$begin
  if me ? 'stop' then perform app.deny('Vaš račun je blokiran.'); end if;
  if op = 'del' then
    if o is null then return null; end if;
    if lim and c in ('employers', 'audit', 'gdpr', 'settings') then perform app.deny(lno); end if;
    if c = 'objave' and not adm then perform app.deny(no); end if;$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$    if adm then return n; end if;
    if i <> u then perform app.deny(no); end if;
    if ch && array['role', 'approved', 'employerId', 'sample', 'at', 'owner', 'verified', 'dean']$a$, $b$    if ch && array['tmp'] then perform app.deny(no); end if;
    if adm then
      if i = u and ch && array['role', 'approved', 'employerId', 'owner', 'verified', 'dean', 'lim', 'stop'] then perform app.deny('Vlastite ovlasti ne možete mijenjati.'); end if;
      if n ? 'stop' and jsonb_typeof(n->'stop') = 'null' then n := n - 'stop'; end if;
      if lim and i <> u and (o->>'role' = 'admin' or ch && array['role', 'employerId', 'owner', 'verified', 'dean', 'lim', 'stop', 'email'] or (coalesce((o->>'approved')::boolean, false) and 'approved' = any(ch))) then perform app.deny(lno); end if;
      return n;
    end if;
    if i <> u then perform app.deny(no); end if;
    if ch && array['role', 'approved', 'employerId', 'sample', 'at', 'owner', 'verified', 'dean', 'lim', 'stop']$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$if adm and o is not null then return n; elsif$a$, $b$if adm and not lim and o is not null then return n; elsif$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$then perform app.deny('Kandidat još nije dopustio provjeru.'); end if;
  if adm then return n; end if;$a$, $b$then perform app.deny('Kandidat još nije dopustio provjeru.'); end if;
  if c = 'objave' then
    if not (adm or (ok and r = 'mentor')) or (not adm and o is not null and o->>'from' is distinct from u) then perform app.deny(no); end if;
    if btrim(coalesce(n->>'title', '')) = '' then perform app.deny('Upišite naslov obavijesti.'); end if;
    if coalesce(n->>'link', '') !~ '^(https?://[^\s"<>]+)?$' or length(n->>'link') > 400 then perform app.deny('Poveznica mora početi s https://'); end if;
    if exists (select 1 from unnest(array['day', 'until']) q where coalesce(n->>q, '') !~ '^(\d{4}-\d\d-\d\d)?$') or exists (select 1 from unnest(array['time', 'end']) q where coalesce(n->>q, '') !~ '^(\d\d:\d\d)?$') then perform app.deny('Datum ili vrijeme nije ispravno.'); end if;
    if exists (select 1 from unnest(array['img', 'pdf']) q where coalesce(n->>q, '') <> '' and n->>q is distinct from o->>q and split_part(n->>q, '/', 1) <> u) then perform app.deny(no); end if;
    if o is null and (select count(*) from app.docs where col = 'objave' and data->>'from' = u and at > now() - interval '1 day') >= 20 then perform app.deny('Previše obavijesti u jednom danu.'); end if;
    x := coalesce(o, '{}');
    return jsonb_strip_nulls(jsonb_build_object('title', left(btrim(n->>'title'), 120), 'text', left(coalesce(n->>'text', ''), 4000), 'kind', left(coalesce(n->>'kind', ''), 20), 'day', coalesce(n->>'day', ''), 'time', coalesce(n->>'time', ''), 'end', coalesce(n->>'end', ''), 'place', left(coalesce(n->>'place', ''), 160),
      'link', coalesce(n->>'link', ''), 'img', coalesce(n->>'img', ''), 'pdf', coalesce(n->>'pdf', ''), 'pdfn', left(coalesce(n->>'pdfn', ''), 120), 'ev', left(coalesce(n->>'ev', ''), 60), 'until', coalesce(n->>'until', ''), 'pin', adm and coalesce((n->>'pin')::boolean, false),
      'to', case when adm and coalesce(x->>'from', u) = u or adm and not coalesce((x->'to'->>'m')::boolean, false) then jsonb_build_object('r', app.arr(n->'to'->'r'), 'p', app.arr(n->'to'->'p'), 'k', coalesce((n->'to'->>'k')::boolean, false)) when adm then x->'to'
        else jsonb_build_object('m', true, 'p', app.arr(n->'to'->'p'), 'u', app.arr(n->'to'->'u'), 'a', coalesce((me->>'dean')::boolean and (n->'to'->>'a')::boolean, false)) end,
      'term', coalesce(x->'term', app.doc('settings', 'praksa')->'term'), 'from', coalesce(x->>'from', u), 'name', coalesce(x->>'name', me->>'name'), 'at', coalesce(x->'at', to_jsonb(app.ms())), 'edit', case when o is not null then app.ms() end));
  end if;
  if lim and c in ('gdpr', 'logs') then perform app.deny(lno); end if;
  if adm and c = 'logs' and o is not null and ch && array['status', 'scores', 'comment'] then
    if o->>'status' = 'draft' or n->>'status' = 'draft' then perform app.deny(no); end if;
    return n || jsonb_build_object('sub', jsonb_build_object('id', u, 'name', me->'name', 'at', app.ms())); end if;
  if adm then return n; end if;$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$      return n || jsonb_build_object('mentorId', coalesce(x->'mentorId', '""')$a$, $b$      return (n - 'sub') || jsonb_build_object('mentorId', coalesce(x->'mentorId', '""')$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$array['status', 'comment', 'scores', 'gradedAt']); if n->>'status' = 'draft' then perform app.deny(no); end if; return n; end if;$a$, $b$array['status', 'comment', 'scores', 'gradedAt']); if n->>'status' = 'draft' then perform app.deny(no); end if; return n - 'sub'; end if;$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$if x is null or not coalesce((x->>'approved')::boolean, false) or (emp and x->>'role'$a$, $b$if x is null or not coalesce((x->>'approved')::boolean, false) or x ? 'stop' or (emp and x->>'role'$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$n := (n - 'place' - 'loc'$a$, $b$n := (n - 'up' - 'place' - 'loc'$b$],
  -- brisanje
  ['public.kompas_erase(text)', $a$  if t is null then return false; end if;$a$, $b$  if t is null then return false; end if;
  if me ? 'stop' then perform app.deny('Vaš račun je blokiran.'); end if;
  if app.lim(me) and (coalesce((t->>'approved')::boolean, false) or t->>'role' = 'admin') then perform app.deny('Ovo može samo glavni administrator.'); end if;$b$],
  ['public.kompas_erase(text)', $a$  return true;
end$a$, $b$  delete from app.seen where uid = target;
  return true;
end$b$]];
begin
  foreach p slice 1 in array prs loop
    s := pg_get_functiondef(p[1]::regprocedure); t := replace(s, p[2], p[3]);
    if t = s then raise exception '%: nije pronađeno: %', p[1], left(p[2], 90); end if; execute t;
  end loop;
  -- ništa od ovoga nije dostupno bez prijave
  foreach f in array array['app.lim(jsonb)', 'app.arr(jsonb)', 'app.up_k(jsonb)', 'app.up_j(jsonb)', 'app.obj_za(jsonb,jsonb)', 'public.kompas_chief()', 'public.kompas_uputnica(text)', 'public.kompas_uputnica_set(text,text)', 'public.kompas_zivi(jsonb)', 'public.kompas_tu()', 'public.kompas_zadnje()', 'public.kompas_tmp(text,boolean)',
    'public.kompas_objavi(text,boolean)', 'public.kompas_objave_stat()', 'public.kompas_objava_makni(text)', 'public.kompas_objavljuje()', 'public.kompas_prilog(text)', 'public.kompas_prilog_ima(text)'] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  foreach f in array array['public.kompas_chief()', 'public.kompas_uputnica(text)', 'public.kompas_tu()', 'public.kompas_zadnje()', 'public.kompas_objavi(text,boolean)', 'public.kompas_objave_stat()', 'public.kompas_objava_makni(text)', 'public.kompas_objavljuje()', 'public.kompas_prilog(text)'] loop execute format('grant execute on function %s to authenticated', f); end loop;
  foreach f in array array['public.kompas_uputnica_set(text,text)', 'public.kompas_zivi(jsonb)', 'public.kompas_tmp(text,boolean)', 'public.kompas_prilog_ima(text)'] loop execute format('grant execute on function %s to service_role', f); end loop;
end $m$;
revoke all on table app.seen from public, anon, authenticated;
create index docs_oid on app.docs ((data->>'oid')) where col = 'notifs' and data ? 'oid';
