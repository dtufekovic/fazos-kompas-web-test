-- 1) dnevnici uvezeni iz Worda prije registracije studenta: vlasnik je privremena oznaka 'p-' || prijava, a povezivanjem računa postaje student
create function app.prk_vlasnik() returns trigger language plpgsql security definer set search_path = '' as $$
declare a text := coalesce(old.data->>'userId', ''); b text := coalesce(new.data->>'userId', ''); g text := 'p-' || new.id;
begin
  if new.gone then
    if not old.gone then update app.docs set gone = true, data = '{}', at = clock_timestamp() where not gone and col in ('internships', 'logs') and data->>'userId' = g; end if;
  elsif a <> b and b <> '' then
    update app.docs set data = data || jsonb_build_object('userId', b), at = clock_timestamp() where not gone and col in ('internships', 'logs') and data->>'userId' = g;
  elsif a <> b then
    -- odspojen račun: uvezeni zapisi ostaju uz prijavu
    if exists (select 1 from app.docs l join app.docs i on i.col = 'internships' and i.id = l.data->>'internshipId' and not i.gone and i.data->>'praksaId' = new.id where l.col = 'logs' and not l.gone and l.data->>'src' = 'word' and l.data->>'userId' = a) then
      update app.docs l set data = l.data || jsonb_build_object('userId', g), at = clock_timestamp() where l.col = 'logs' and not l.gone and l.data->>'src' = 'word' and l.data->>'userId' = a and exists (select 1 from app.docs i where i.col = 'internships' and i.id = l.data->>'internshipId' and i.data->>'praksaId' = new.id);
      update app.docs set data = data || jsonb_build_object('userId', g), at = clock_timestamp() where col = 'internships' and not gone and data->>'praksaId' = new.id and data->>'userId' = a;
    end if;
  end if;
  return null;
end $$;
create trigger prk_vlasnik after update on app.docs for each row when (new.col = 'praksa' and (new.gone is distinct from old.gone or new.data->>'userId' is distinct from old.data->>'userId')) execute function app.prk_vlasnik();
-- fotografije iz uvezenih dnevnika stoje u mapi administratora: popis za brisanje zajedno s osobom
create function public.kompas_slike_osobe(target text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(distinct f), '[]'::jsonb) from app.docs d, jsonb_array_elements_text(case when jsonb_typeof(d.data->'photos') = 'array' then d.data->'photos' else '[]' end) f where d.col = 'logs' and not d.gone and d.data->>'userId' = target and split_part(f, '/', 1) <> target $$;
create function public.kompas_slike_slobodne(p jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(f), '[]'::jsonb) from jsonb_array_elements_text(p) f where not exists (select 1 from app.docs d where not d.gone and d.col in ('users', 'employers', 'posts', 'messages', 'logs', 'objave') and (d.data->>'photo' = f or d.data->>'logo' = f or d.data->>'img' = f or d.data->'photos' ? f)) $$;

-- 2) podsjetnici: jedna radnja za cijelu skupinu, uz zapis kad je tko zadnji put podsjećen (vidi samo administrator)
create function public.kompas_podsjeti(k text, ids jsonb, txt text, link text) returns int language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); n int;
begin
  if not public.kompas_admin() then perform app.deny('Samo administrator može slati podsjetnike.'); end if;
  if k !~ '^[a-z]{2,12}$' or jsonb_typeof(ids) <> 'array' or jsonb_array_length(ids) > 1000 or btrim(coalesce(txt, '')) = '' then perform app.deny('Podsjetnik nije ispravan.'); end if;
  with p as (select d.id from app.docs d where d.col = 'users' and not d.gone and ids ? d.id and coalesce((d.data->>'approved')::boolean, false) and not d.data ? 'stop' and d.id <> me->>'id'),
    a as (insert into app.docs (col, id, data) select 'notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', p.id, 'text', left(btrim(txt), 200), 'link', left(link, 30), 'by', me->>'id', 'at', app.ms(), 'read', false) from p returning 1),
    b as (insert into app.docs (col, id, data) select 'podsj', k || '_' || p.id, jsonb_build_object('k', k, 'uid', p.id, 'at', app.ms(), 'n', 1) from p on conflict (col, id) do update set data = excluded.data || jsonb_build_object('n', coalesce((app.docs.data->>'n')::int, 0) + 1), gone = false, at = clock_timestamp() returning 1)
  select count(*) into n from p; return n;
end $$;

-- 3) obavijesti na uređaju kad je aplikacija zatvorena
create table app.push (endpoint text primary key, uid text not null, p256dh text not null, auth text not null, ua text, at timestamptz not null default now());
alter table app.push enable row level security;
create index push_uid on app.push (uid);
create function public.kompas_push(op text, s jsonb default null) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); u text := me->>'id'; e text := s->>'endpoint';
begin
  if u is null then perform app.deny('Prijavite se.'); end if;
  if op = 'del' then delete from app.push where endpoint = e; return to_jsonb(found);
  elsif op = 'has' then return to_jsonb(exists (select 1 from app.push where endpoint = e and uid = u));
  elsif op = 'test' then
    if (select count(*) from app.docs where col = 'notifs' and data->>'to' = u and data->>'by' = 'proba' and at > now() - interval '1 hour') >= 6 then perform app.deny('Previše proba. Pokušajte za sat vremena.'); end if;
    insert into app.docs (col, id, data) values ('notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', u, 'by', 'proba', 'text', 'Obavijesti na ovom uređaju rade.', 'link', 'ploca', 'at', app.ms(), 'read', false)); return 'true';
  elsif op = 'add' then
    if not coalesce((me->>'approved')::boolean, false) then perform app.deny('Račun još nije odobren.'); end if;
    -- samo poslužitelji preglednika, da se poruke ne mogu preusmjeriti drugamo
    if coalesce(e, '') !~ '^https://((fcm|jmt17)\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|([a-z0-9.-]+\.)?push\.apple\.com)/[^\s]+$' or length(e) > 900 or coalesce(s->'keys'->>'p256dh', '') !~ '^[A-Za-z0-9_-]{80,100}$' or coalesce(s->'keys'->>'auth', '') !~ '^[A-Za-z0-9_-]{16,40}$' then perform app.deny('Ovaj preglednik ne podržava obavijesti.'); end if;
    insert into app.push (endpoint, uid, p256dh, auth, ua) values (e, u, s->'keys'->>'p256dh', s->'keys'->>'auth', left(s->>'ua', 120)) on conflict (endpoint) do update set uid = excluded.uid, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, at = now();
    delete from app.push where uid = u and endpoint not in (select endpoint from app.push where uid = u order by at desc limit 8); return 'true';
  end if;
  return 'false';
end $$;
-- nova obavijest pokreće slanje; pogreška pri slanju nikad ne smije zaustaviti spremanje
create function app.push_js() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb; u text; k text;
begin
  select jsonb_agg(n.id) into l from novi n where n.col = 'notifs' and exists (select 1 from app.push p where p.uid = n.data->>'to');
  if l is null then return null; end if;
  select v into u from app.setup where setup.k = 'push_url'; select v into k from app.setup where setup.k = 'push_k';
  if u is null or k is null then return null; end if;
  begin perform net.http_post(url := u, body := jsonb_build_object('action', 'push', 'k', k, 'ids', l), headers := '{"Content-Type": "application/json"}'::jsonb, timeout_milliseconds := 8000);
  exception when others then raise warning 'push: %', sqlerrm; end;
  return null;
end $$;
create trigger push_js after insert on app.docs referencing new table as novi for each statement execute function app.push_js();
create function public.kompas_push_uzmi(k text, ids jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(k, '') = '' or k is distinct from (select v from app.setup where setup.k = 'push_k') then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('e', p.endpoint, 'p', p.p256dh, 'a', p.auth, 'm', jsonb_build_object('t', n.data->>'text', 'l', n.data->>'link', 'o', n.data->>'oid', 'i', n.id))) from app.docs n join app.push p on p.uid = n.data->>'to' join app.docs x on x.col = 'users' and x.id = p.uid and not x.gone and coalesce((x.data->>'approved')::boolean, false) and not x.data ? 'stop'
    where n.col = 'notifs' and not n.gone and ids ? n.id and not coalesce((n.data->>'read')::boolean, false) and n.at > now() - interval '1 hour'), '[]'::jsonb);
end $$;
create function public.kompas_push_mrtvi(l jsonb) returns void language sql volatile security definer set search_path = '' as $$ delete from app.push where l ? endpoint $$;
create function public.kompas_vapid(v text default null) returns text language plpgsql volatile security definer set search_path = '' as $$
begin
  if v is not null then insert into app.setup (k, v) values ('vapid', kompas_vapid.v) on conflict do nothing; end if;
  return (select s.v from app.setup s where s.k = 'vapid');
end $$;

-- 4) dokumenti: datoteku vidi samo uloga kojoj je namijenjena
create function public.kompas_dok(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.kompas_admin() or exists (select 1 from app.docs d where d.col = 'dokumenti' and not d.gone and d.data->>'path' = p and app.see(app.who(), 'dokumenti', d.id, d.data) is not null) $$;

-- 5) vraćanje iz sigurnosne kopije: samo glavni administrator; podaci osobe koja više nema račun ne vraćaju se, a ovlasti se ne mijenjaju
create function public.kompas_vrati(l jsonb, sve boolean default false) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare p jsonb; c text; i text; d jsonb; o app.docs; a int := 0; b int := 0; s int := 0; ok boolean; priv text[] := array['role', 'approved', 'employerId', 'owner', 'verified', 'dean', 'lim', 'stop', 'tmp', 'email', 'sample', 'at', 'mailed'];
  sme text[] := array['settings', 'praksa', 'termini', 'dolasci', 'internships', 'logs', 'employers', 'jobs', 'applications', 'interviews', 'events', 'bookings', 'passport', 'recs', 'interventions', 'outcomes', 'mentorships', 'objave', 'dokumenti', 'evaluacije', 'anklink', 'posts', 'comments', 'groups', 'invites', 'odgovori', 'ankete', 'users'];
begin
  if not public.kompas_chief() then perform app.deny('Kopiju može vratiti samo glavni administrator.'); end if;
  if jsonb_typeof(l) <> 'array' or jsonb_array_length(l) > 500 then perform app.deny('Kopija nije ispravna.'); end if;
  for p in select * from jsonb_array_elements(l) loop
    c := p->>'c'; i := p->>'i'; d := (p->'d') - 'id' - '_s'; o := null;
    if not c = any(sme) or i !~ '^[A-Za-z0-9_.:-]{1,160}$' or jsonb_typeof(d) is distinct from 'object' or octet_length(d::text) > 250000 then s := s + 1; continue; end if;
    select not exists (select 1 from unnest(array['userId', 'from', 'to', 'by']) k where d->>k ~ '^[0-9a-f]{8}-[0-9a-f-]{27}$' and (k <> 'by' or c = 'recs') and app.doc('users', d->>k) is null) into ok;
    if not ok then s := s + 1; continue; end if;
    select * into o from app.docs x where x.col = c and x.id = i;
    if c = 'users' then
      if o.id is null or o.gone or not sve then s := s + 1; continue; end if;
      d := (d - priv) || coalesce((select jsonb_object_agg(k, o.data->k) from unnest(priv) k where o.data ? k), '{}'::jsonb);
      if d = o.data then s := s + 1; continue; end if; update app.docs set data = d, at = clock_timestamp() where col = c and id = i; b := b + 1;
    elsif o.id is null or o.gone then
      insert into app.docs (col, id, data) values (c, i, d) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp(); a := a + 1;
    elsif sve and c not in ('odgovori', 'ankete') and o.data <> d then update app.docs set data = d, at = clock_timestamp() where col = c and id = i; b := b + 1;
    else s := s + 1; end if;
  end loop;
  return jsonb_build_object('add', a, 'upd', b, 'skip', s);
end $$;

do $m$
declare s text; t text; p text[]; f text;
  prs text[][] := array[
  ['app.prk_link(text,text)', $a$if coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' then$a$, $b$if coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' and not exists (select 1 from app.docs where col = 'internships' and not gone and data->>'praksaId' = x->>'id') then$b$],
  ['app.see(jsonb,text,text,jsonb)', $a$  elsif c in ('audit', 'invites') then return case when adm then d end;$a$, $b$  elsif c in ('audit', 'invites', 'podsj') then return case when adm then d end;
  elsif c = 'dokumenti' then return case when adm then d when app.arr(d->'r') ? r then d - 'r' - 'by' end;$b$],
  -- suradnik smije uvesti dnevnike, ali ih ne ocjenjuje
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$  if lim and c in ('gdpr', 'logs') then perform app.deny(lno); end if;$a$, $b$  if lim and (c = 'gdpr' or (c = 'logs' and not (n->>'src' = 'word' and ((o is null and n->>'status' = 'sent') or not ch && array['status', 'scores', 'comment'])))) then perform app.deny(lno); end if;
  if adm and c = 'dokumenti' then
    if btrim(coalesce(n->>'title', '')) = '' then perform app.deny('Upišite naziv dokumenta.'); end if;
    if coalesce(n->>'link', '') !~ '^(https?://[^\s"<>]+)?$' or length(n->>'link') > 600 then perform app.deny('Poveznica mora početi s https://'); end if;
    if coalesce(n->>'link', '') = '' and coalesce(n->>'path', '') !~ '^[A-Za-z0-9_-]{6,60}/[^/\s]{1,120}$' then perform app.deny('Dodajte datoteku ili poveznicu.'); end if;
    return jsonb_build_object('title', left(btrim(n->>'title'), 140), 'desc', left(coalesce(n->>'desc', ''), 500), 'kat', left(coalesce(n->>'kat', ''), 20), 'link', coalesce(n->>'link', ''), 'path', coalesce(n->>'path', ''), 'name', left(coalesce(n->>'name', ''), 160), 'size', coalesce((n->>'size')::numeric, 0), 'r', app.arr(n->'r'), 'at', app.ms(), 'by', u);
  end if;$b$],
  ['public.kompas_erase(text)', $a$  delete from app.seen where uid = target;$a$, $b$  delete from app.seen where uid = target; delete from app.push where uid = target;
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'podsj' and data->>'uid' = target;$b$]];
begin
  foreach p slice 1 in array prs loop
    s := pg_get_functiondef(p[1]::regprocedure); t := replace(s, p[2], p[3]);
    if t = s then raise exception '%: nije pronađeno: %', p[1], left(p[2], 90); end if; execute t;
  end loop;
  foreach f in array array['app.prk_vlasnik()', 'app.push_js()', 'public.kompas_slike_osobe(text)', 'public.kompas_slike_slobodne(jsonb)', 'public.kompas_podsjeti(text,jsonb,text,text)', 'public.kompas_push(text,jsonb)', 'public.kompas_push_uzmi(text,jsonb)', 'public.kompas_push_mrtvi(jsonb)', 'public.kompas_vapid(text)', 'public.kompas_dok(text)', 'public.kompas_vrati(jsonb,boolean)'] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  foreach f in array array['public.kompas_podsjeti(text,jsonb,text,text)', 'public.kompas_push(text,jsonb)', 'public.kompas_dok(text)', 'public.kompas_vrati(jsonb,boolean)'] loop execute format('grant execute on function %s to authenticated', f); end loop;
  foreach f in array array['public.kompas_slike_osobe(text)', 'public.kompas_slike_slobodne(jsonb)', 'public.kompas_push_uzmi(text,jsonb)', 'public.kompas_push_mrtvi(jsonb)', 'public.kompas_vapid(text)'] loop execute format('grant execute on function %s to service_role', f); end loop;
end $m$;
revoke all on table app.push from public, anon, authenticated;
insert into app.setup (k, v) values ('push_k', encode(extensions.gen_random_bytes(24), 'hex')) on conflict do nothing;
