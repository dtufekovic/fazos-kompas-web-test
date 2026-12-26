-- FAZOS KOMPAS: svi podaci su u nedostupnoj shemi "app"; aplikacija smije samo kompas_pull i kompas_write.
create schema if not exists app;
revoke all on schema app from public;

create table app.docs (
  col text not null, id text not null, data jsonb not null default '{}', at timestamptz not null default clock_timestamp(),
  gone boolean not null default false, primary key (col, id));
alter table app.docs enable row level security;
create index docs_at on app.docs (at);
create index docs_user on app.docs (col, (data->>'userId'));
create index docs_to on app.docs (col, (data->>'to'));
create index docs_emp on app.docs (col, (data->>'employerId'));
create table app.setup (k text primary key, v text not null);
alter table app.setup enable row level security;

create function app.ms() returns bigint language sql volatile set search_path = '' as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
create function app.doc(c text, i text) returns jsonb language sql stable security definer set search_path = '' as $$
  select data || jsonb_build_object('id', id) from app.docs where col = c and id = i and not gone $$;
create function app.merge(a jsonb, b jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare k text; v jsonb; o jsonb := coalesce(a, '{}');
begin
  for k, v in select * from jsonb_each(b) loop
    if jsonb_typeof(v) = 'object' and jsonb_typeof(o->k) = 'object' then o := jsonb_set(o, array[k], app.merge(o->k, v)); else o := o || jsonb_build_object(k, v); end if;
  end loop; return o;
end $$;
create function app.diff(a jsonb, b jsonb) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(k), '{}') from (select jsonb_object_keys(coalesce(a, '{}') || coalesce(b, '{}')) k) x where (a->k) is distinct from (b->k) $$;

-- činjenice za izračun spremnosti, bez otkrivanja izvornih zapisa
create function app.facts(u text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'iv', coalesce((select max((data->'result'->>'score')::numeric) from app.docs where col = 'aiinterviews' and data->>'userId' = u and not gone), 0),
    'pass', (select count(*) from app.docs where col = 'passport' and data->>'userId' = u and (data->>'ok')::boolean and not gone),
    'apps', (select count(*) from app.docs where col = 'applications' and data->>'userId' = u and not gone),
    'rec', (select count(*) from app.docs where col = 'recs' and data->>'to' = u and data->>'status' = 'approved' and not gone),
    'int', (select jsonb_build_object('place', i.data->>'place', 'total', i.data->'total', 'ok', (select coalesce(round(sum(extract(epoch from ((l.data->>'out')::time - (l.data->>'in')::time)) / 3600)), 0) from app.docs l where l.col = 'logs' and l.data->>'userId' = u and l.data->>'internshipId' = i.id and l.data->>'status' = 'approved' and l.data->>'in' ~ '^\d\d:\d\d$' and l.data->>'out' ~ '^\d\d:\d\d$' and not l.gone))
            from app.docs i where i.col = 'internships' and i.data->>'userId' = u and not i.gone order by (i.data->>'at')::numeric desc limit 1)) $$;

create function app.applied(u text, e text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app.docs where col = 'applications' and data->>'userId' = u and data->>'employerId' = e and coalesce((data->>'withdrawn')::boolean, false) = false and not gone) $$;
create function app.shared(u text, e text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select (data->>'on')::boolean from app.docs where col = 'shares' and id = u || '_' || e and not gone), false) $$;
-- smije li poslodavac e vidjeti kandidata u
create function app.open_to(d jsonb, e text) returns boolean language sql stable security definer set search_path = '' as $$
  select e is not null and coalesce((d->>'approved')::boolean, false) and d->>'role' in ('student', 'alumni') and (app.applied(d->>'id', e)
    or (coalesce((d->'consents'->>'employers')::boolean, false) and not coalesce((d->>'shield')::boolean, false) and not coalesce((d->'blocked'->>e)::boolean, false) and coalesce((d->>'open')::boolean, true))) $$;
create function app.emp_ok(e text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select (data->>'approved')::boolean from app.docs where col = 'employers' and id = e and not gone), false) $$;

-- što korisnik me vidi od zapisa (null = ništa)
create function app.see(me jsonb, c text, i text, d jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u text := me->>'id'; r text := me->>'role'; ok boolean := coalesce((me->>'approved')::boolean, false); e text := me->>'employerId';
  adm boolean := ok and r = 'admin'; adv boolean := ok and r = 'advisor'; own boolean := d->>'userId' = u; cand boolean; x jsonb;
begin
  if c = 'users' then
    cand := d->>'role' in ('student', 'alumni');
    if i = u then return d; end if;
    if not ok then return null; end if;
    if adm then return case when cand then d || jsonb_build_object('_s', app.facts(i)) else d end; end if;
    if not coalesce((d->>'approved')::boolean, false) then return null; end if;
    x := jsonb_strip_nulls(jsonb_build_object('name', d->'name', 'role', d->'role', 'photo', d->'photo', 'headline', d->'headline', 'program', d->'program', 'mentor', d->'mentor', 'employerId', d->'employerId', 'approved', true,
      'skills', d->'skills', 'consents', jsonb_build_object('mentor', d->'consents'->'mentor', 'ai', false)));
    if not cand then return x; end if;
    if adv then return ((d - 'blocked' - 'owner') #- '{cv,personal,address}' #- '{cv,personal,birth}' #- '{cv,personal,zip}') || jsonb_build_object('_s', app.facts(i)); end if;
    if r = 'employer' then
      if app.open_to(d || jsonb_build_object('id', i), e) then
        x := ((d - 'blocked' - 'shield' - 'owner' - 'cvAnalysis' - 'jmbag') #- '{cv,personal,address}' #- '{cv,personal,birth}' #- '{cv,personal,zip}' #- '{cv,personal,nation}') || jsonb_build_object('_s', app.facts(i));
        if not coalesce((d->'consents'->>'farm')::boolean, false) then x := x - 'opg'; end if;
        if not app.applied(i, e) then x := (x - 'phone' - 'email') #- '{cv,personal,phone}' #- '{cv,personal,email}'; end if;
        return x;
      end if;
      if exists (select 1 from app.docs where col = 'convos' and data->'members' ? u and data->'members' ? i and not gone) then return jsonb_build_object('name', d->'name', 'role', d->'role', 'approved', true, 'open', false, 'consents', jsonb_build_object('employers', false, 'ai', false)); end if;
      return null;
    end if;
    if r = 'mentor' and (coalesce((d->'consents'->>'mentor')::boolean, false) or exists (select 1 from app.docs where col = 'internships' and data->>'userId' = i and data->>'mentorId' = u and not gone)) then
      return x || jsonb_strip_nulls(jsonb_build_object('email', d->'email', 'year', d->'year', 'city', d->'city', 'interests', d->'interests', 'summary', d->'summary', 'cv', jsonb_strip_nulls(jsonb_build_object('pro', d->'cv'->'pro', 'digital', d->'cv'->'digital', 'soft', d->'cv'->'soft')), '_s', app.facts(i)));
    end if;
    return x;
  end if;
  if not ok then return case when c = 'employers' and i = e then d end; end if;
  if c = 'employers' then return case when adm or i = e or coalesce((d->>'approved')::boolean, false) then d end;
  elsif c = 'jobs' then return case when adm or d->>'employerId' = e or (d->>'status' = 'active' and app.emp_ok(d->>'employerId')) or (d->>'status' <> 'pending' and app.applied(u, d->>'employerId')) then d end;
  elsif c = 'jobviews' then return case when adm or own or d->>'employerId' = e then d end;
  elsif c = 'applications' then return case when adm or adv or d->>'employerId' = e then d when own then d - 'notes' - 'tags' - 'rating' end;
  elsif c = 'interviews' then return case when adm or d->>'employerId' = e then d when own then d - 'notes' end;
  elsif c = 'internships' then return case when adm or adv or own or d->>'mentorId' = u or (r = 'employer' and d->>'employerId' = e and app.shared(d->>'userId', e)) then d end;
  elsif c = 'logs' then return case when own or ((adm or adv or d->>'mentorId' = u) and d->>'status' <> 'draft') then d end;
  elsif c = 'convos' then return case when d->'members' ? u then d end;
  elsif c = 'messages' then return case when exists (select 1 from app.docs where col = 'convos' and id = d->>'convo' and data->'members' ? u and not gone) then d end;
  elsif c in ('posts', 'comments', 'groups') then return case when r <> 'employer' then d end;
  elsif c in ('events', 'settings') then return d;
  elsif c = 'bookings' then return case when adm or adv or own or d->>'employerId' = e then d else d - 'userId' end;
  elsif c = 'mentorships' then return case when adm or adv or d->>'from' = u or d->>'to' = u then d end;
  elsif c = 'recs' then return case when adm or d->>'from' = u or (d->>'to' = u and d->>'status' = 'approved') or (r = 'employer' and d->>'status' = 'approved' and coalesce(d->>'employerId', '') in ('', e) and app.open_to(app.doc('users', d->>'to'), e)) then d end;
  elsif c = 'interventions' then return case when adm or adv or own then d end;
  elsif c in ('views', 'gdpr', 'praksa') then return case when adm or own then d end;
  elsif c = 'audit' then return case when adm then d end;
  elsif c = 'notifs' then return case when d->>'to' = u then d end;
  elsif c = 'saved' then return case when d->>'employerId' = e then d end;
  elsif c = 'shares' then return case when adm or own or d->>'employerId' = e then d end;
  elsif c = 'passport' then return case when adm or adv or own or (r = 'employer' and (d->>'ok')::boolean and app.shared(d->>'userId', e)) then d end;
  elsif c in ('aichats', 'aiinterviews', 'cvversions') then return case when own then d end;
  elsif c = 'outcomes' then return case when adm or adv or own then d end;
  end if;
  return null;
end $$;

create function app.deny(m text) returns void language plpgsql set search_path = '' as $$ begin raise exception '%', m using errcode = 'P0001'; end $$;
create function app.only(ch text[], allowed text[]) returns void language plpgsql immutable set search_path = '' as $$
begin if not ch <@ allowed then raise exception 'Nemate dopuštenje za ovu promjenu.' using errcode = 'P0001'; end if; end $$;

-- provjera i čišćenje upisa; vraća zapis koji se smije spremiti
create function app.allow(me jsonb, op text, c text, i text, o jsonb, n jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u text := me->>'id'; r text := me->>'role'; ok boolean := coalesce((me->>'approved')::boolean, false); e text := me->>'employerId';
  adm boolean := ok and r = 'admin'; adv boolean := ok and r = 'advisor'; cand boolean := ok and r in ('student', 'alumni'); emp boolean := ok and r = 'employer';
  own boolean := coalesce(o, n)->>'userId' = u; ch text[]; x jsonb; k text; no text := 'Nemate dopuštenje za ovu promjenu.';
begin
  if op = 'del' then
    if o is null then return null; end if;
    if adm and c not in ('users') then return o; end if;
    if (c in ('posts', 'comments') and o->>'from' = u) or (own and c in ('cvversions', 'aiinterviews', 'aichats', 'bookings')) or (own and c = 'passport' and not coalesce((o->>'ok')::boolean, false))
      or (own and c = 'gdpr' and o->>'status' = 'open') or (c = 'saved' and emp and o->>'employerId' = e) or (c = 'jobs' and emp and o->>'employerId' = e) or (adv and c in ('events', 'bookings', 'interventions')) then return o; end if;
    perform app.deny(no);
  end if;
  ch := app.diff(o, n);
  if o is not null and ch = '{}' then return o; end if;

  if c = 'users' then
    if o is null then perform app.deny('Račun se izrađuje registracijom.'); end if;
    if adm then return n; end if;
    if i <> u then perform app.deny(no); end if;
    if ch && array['role', 'approved', 'employerId', 'sample', 'at', 'owner'] then perform app.deny(no); end if;
    return n;
  end if;
  if not ok then perform app.deny('Račun još nije odobren.'); end if;

  if c = 'audit' then if adm and o is not null then return n; elsif o is not null then perform app.deny(no); end if;
    return jsonb_build_object('at', app.ms(), 'who', u, 'name', me->'name', 'what', left(n->>'what', 200), 'status', left(n->>'status', 40)); end if;
  if c = 'notifs' then
    if o is not null then if o->>'to' <> u then perform app.deny(no); end if; perform app.only(ch, array['read']); return n; end if;
    if app.doc('users', n->>'to') is null then perform app.deny('Primatelj ne postoji.'); end if;
    if (select count(*) from app.docs where col = 'notifs' and data->>'by' = u and at > now() - interval '1 hour') > 300 then perform app.deny('Previše obavijesti odjednom. Pokušajte kasnije.'); end if;
    return jsonb_build_object('to', n->'to', 'text', left(n->>'text', 200), 'link', left(n->>'link', 30), 'by', u, 'at', app.ms(), 'read', false);
  end if;
  if c in ('aichats', 'aiinterviews', 'cvversions') then
    if c = 'aichats' then if i <> u then perform app.deny(no); end if; return n || jsonb_build_object('userId', u); end if;
    if not own or n->>'userId' <> u then perform app.deny(no); end if; return n;
  end if;
  if adm then return n; end if;

  if c = 'employers' then
    if o is null or i <> e then perform app.deny(no); end if; if ch && array['approved', 'sample', 'at'] then perform app.deny(no); end if; return n;
  elsif c = 'jobs' then
    if not emp or n->>'employerId' <> e or (o is not null and o->>'employerId' <> e) then perform app.deny(no); end if;
    if not app.emp_ok(e) and n->>'status' = 'active' then n := n || '{"status":"pending"}'; end if;
    if o->>'status' = 'pending' and n->>'status' = 'active' and not app.emp_ok(e) then perform app.deny('Oglas prvo treba odobriti administrator.'); end if; return n - 'sample';
  elsif c = 'jobviews' then
    if o is not null then return o; end if; if not cand or not own or i <> (n->>'jobId') || '_' || u then perform app.deny(no); end if; return jsonb_build_object('jobId', n->'jobId', 'userId', u, 'employerId', app.doc('jobs', n->>'jobId')->'employerId', 'at', app.ms());
  elsif c = 'applications' then
    if o is null then
      x := app.doc('jobs', n->>'jobId');
      if not cand or not own then perform app.deny(no); end if;
      if x is null or x->>'status' <> 'active' or not app.emp_ok(x->>'employerId') then perform app.deny('Ovaj oglas više nije aktivan.'); end if;
      if exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'jobId' = n->>'jobId' and not coalesce((data->>'withdrawn')::boolean, false) and not gone) then perform app.deny('Već ste se prijavili na ovu priliku.'); end if;
      return jsonb_build_object('jobId', n->'jobId', 'employerId', x->'employerId', 'userId', u, 'letter', left(n->>'letter', 6000), 'status', 0, 'history', jsonb_build_array(jsonb_build_object('s', 0, 'at', app.ms())), 'rating', 0, 'tags', '', 'notes', '', 'at', app.ms(), 'fit', n->'fit');
    elsif own and cand then
      perform app.only(ch, array['withdrawn', 'status', 'history']);
      if 'status' = any(ch) and not ((o->>'status')::int = 5 and (n->>'status')::int in (6, 7)) then perform app.deny(no); end if; return n;
    elsif emp and o->>'employerId' = e then perform app.only(ch, array['status', 'history', 'rating', 'tags', 'notes', 'offer']); return n; end if;
  elsif c = 'interviews' then
    if emp and n->>'employerId' = e and (o is null or o->>'employerId' = e) then
      if o is null and not app.applied(n->>'userId', e) then perform app.deny(no); end if; if o is not null and ch && array['userId', 'appId', 'employerId'] then perform app.deny(no); end if; return n;
    elsif own and o is not null then perform app.only(ch, array['status']); if n->>'status' not in ('ok', 'cancel') then perform app.deny(no); end if; return n; end if;
  elsif c = 'internships' then
    if o is null then
      if (own and cand) or (emp and n->>'employerId' = e and exists (select 1 from app.docs where col = 'applications' and data->>'userId' = n->>'userId' and data->>'employerId' = e and data->>'status' = '6' and not gone)) then return (n - 'final' - 'rec' - 'sample') || '{"status":"active"}'; end if;
    elsif r = 'mentor' and o->>'mentorId' = u then perform app.only(ch, array['status', 'end', 'final', 'rec']); return n; end if;
  elsif c = 'logs' then
    x := app.doc('internships', coalesce(o, n)->>'internshipId');
    if own and cand and x->>'userId' = u then
      if x->>'status' = 'done' then perform app.deny('Praksa je završena.'); end if;
      if coalesce(o->>'status', 'draft') = 'approved' or n->>'status' not in ('draft', 'sent') then perform app.deny('Odobreni zapis više se ne može mijenjati.'); end if;
      if o is null then n := n - 'scores' - 'comment' - 'gradedAt'; else perform app.only(ch, array['in', 'out', 'text', 'tools', 'learned', 'photos', 'where', 'geo', 'status']); end if;
      return n || jsonb_build_object('mentorId', x->'mentorId', 'userId', u);
    elsif r = 'mentor' and o->>'mentorId' = u and o->>'status' <> 'draft' then perform app.only(ch, array['status', 'comment', 'scores', 'gradedAt']); if n->>'status' = 'draft' then perform app.deny(no); end if; return n; end if;
  elsif c = 'convos' then
    if o is null then
      if jsonb_array_length(n->'members') <> 2 or not n->'members' ? u or i <> 'c-' || (select string_agg(m, '_' order by m collate "C") from jsonb_array_elements_text(n->'members') m) then perform app.deny(no); end if;
      select m into k from jsonb_array_elements_text(n->'members') m where m <> u; x := app.doc('users', k);
      if x is null or not coalesce((x->>'approved')::boolean, false) or (emp and x->>'role' in ('student', 'alumni') and not app.open_to(x, e)) then perform app.deny('Ovoj osobi ne možete pisati.'); end if; return n;
    end if;
    if not o->'members' ? u then perform app.deny(no); end if; perform app.only(ch, array['last', 'at', 'read']);
    if not app.diff(o->'read', n->'read') <@ array[u] then perform app.deny(no); end if; return n;
  elsif c = 'messages' then
    if o is not null or n->>'from' <> u or not coalesce(app.doc('convos', n->>'convo')->'members' ? u, false) then perform app.deny(no); end if;
    return n || jsonb_build_object('at', app.ms(), 'text', left(coalesce(n->>'text', ''), 5000));
  elsif c = 'posts' then
    if r = 'employer' then perform app.deny(no); end if;
    if o is null then if n->>'from' <> u then perform app.deny(no); end if; return (n - 'sample') || jsonb_build_object('at', app.ms(), 'likes', '{}'::jsonb); end if;
    if o->>'from' <> u or ch <> array['likes'] then perform app.only(ch, array['likes']); end if; if not app.diff(o->'likes', n->'likes') <@ array[u] then perform app.deny(no); end if; return n;
  elsif c = 'comments' then if o is null and n->>'from' = u and r <> 'employer' then return n || jsonb_build_object('at', app.ms(), 'text', left(n->>'text', 2000)); end if;
  elsif c = 'groups' then
    if r = 'employer' then perform app.deny(no); end if; if o is null then return jsonb_build_object('name', left(n->>'name', 80), 'members', jsonb_build_object(u, true), 'at', app.ms()); end if;
    perform app.only(ch, array['members']); if not app.diff(o->'members', n->'members') <@ array[u] then perform app.deny(no); end if; return n;
  elsif c = 'events' then if adv then return n; end if;
  elsif c = 'bookings' then
    if o is null and own and r <> 'employer' then
      x := app.doc('events', n->>'event'); if x is null then perform app.deny('Događaj ne postoji.'); end if;
      if n->>'kind' = 'event' then if i <> (n->>'event') || '_ev_' || u then perform app.deny(no); end if; return jsonb_build_object('event', n->'event', 'kind', 'event', 'userId', u, 'at', app.ms()); end if;
      select s into x from jsonb_array_elements(x->'slots') s where s->>'id' = n->>'slot'; if not cand or x is null or i <> (n->>'event') || '_' || (n->>'slot') then perform app.deny(no); end if;
      return jsonb_build_object('event', n->'event', 'kind', 'slot', 'slot', n->'slot', 'time', x->'time', 'employerId', x->'employerId', 'userId', u, 'at', app.ms());
    end if;
  elsif c = 'mentorships' then
    if o is null then if n->>'from' = u and cand then return n || '{"status":"open"}'; end if; elsif o->>'to' = u then perform app.only(ch, array['status']); return n; end if;
  elsif c = 'recs' then if o is null and n->>'from' = u and r in ('mentor', 'alumni') then return (n - 'sample') || '{"status":"pending"}'; end if;
  elsif c = 'interventions' then if adv then return n || jsonb_build_object('by', u); end if;
  elsif c = 'views' then if o is null and emp then return n || jsonb_build_object('org', app.doc('employers', e)->'name', 'by', u, 'at', app.ms()); end if;
  elsif c = 'gdpr' then if o is null and own then return n || jsonb_build_object('status', 'open', 'name', me->'name', 'at', app.ms()); end if;
  elsif c = 'saved' then if emp and n->>'employerId' = e and i = e || '_' || (n->>'userId') then return n; end if;
  elsif c = 'shares' then if cand and own and i = u || '_' || (n->>'employerId') then return n; end if;
  elsif c = 'passport' then
    if o is null and own then return n || '{"ok":false}'; end if;
    if o is null and r = 'mentor' and exists (select 1 from app.docs where col = 'internships' and data->>'userId' = n->>'userId' and data->>'mentorId' = u and not gone) then return n || jsonb_build_object('ok', true, 'by', me->'name'); end if;
    if o is null and adv then return n; end if;
  elsif c = 'outcomes' then
    x := app.doc('applications', n->>'appId');
    if o is null and x->>'status' = '6' and x->>'userId' = n->>'userId' and (own or x->>'employerId' = e) then return n; end if;
  elsif c = 'praksa' then
    if cand and own and coalesce(o->>'status', 'sent') = 'sent' then
      if o is null and exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'status' <> 'done' and not gone) then perform app.deny('Već imate poslanu prijavu za praksu.'); end if;
      return (n - 'place' - 'loc' - 'start' - 'days' - 'mentorId' - 'issued' - 'src' - 'note') || jsonb_build_object('status', 'sent', 'userId', u) || case when o is null then jsonb_build_object('at', app.ms()) else jsonb_build_object('at', o->'at') end; end if;
  end if;
  perform app.deny(no);
end $$;

create function app.who() returns jsonb language sql stable security definer set search_path = '' as $$ select app.doc('users', (select auth.uid())::text) $$;

create function public.kompas_pull(since timestamptz default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who(); t timestamptz := clock_timestamp() - interval '5 seconds';
begin
  if me is null then return jsonb_build_object('now', t, 'me', null, 'docs', '[]'::jsonb); end if;
  return jsonb_build_object('now', t, 'me', me->'id', 'docs', coalesce((select jsonb_agg(jsonb_build_array(col, id, v)) from (
    select d.col, d.id, case when d.gone then null else app.see(me, d.col, d.id, d.data) end v from app.docs d
    where (since is null and not d.gone and (d.col <> 'audit' or d.at > now() - interval '60 days')) or d.at >= since) q where v is not null or since is not null), '[]'::jsonb));
end $$;

create function public.kompas_write(ops jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); p jsonb; c text; i text; op text; o jsonb; n jsonb; r jsonb := '[]';
begin
  if me is null then perform app.deny('Prijavite se.'); end if;
  if jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops) > 60 then perform app.deny('Previše promjena odjednom.'); end if;
  for p in select * from jsonb_array_elements(ops) loop
    c := p->>'c'; i := p->>'i'; op := p->>'op';
    if c !~ '^[a-z]{3,20}$' or i !~ '^[A-Za-z0-9_.:-]{1,160}$' or op not in ('set', 'update', 'del', 'claim') then perform app.deny('Neispravan zapis.'); end if;
    perform pg_advisory_xact_lock(hashtext(c || '/' || i));
    select data into o from app.docs where col = c and id = i and not gone;
    if op = 'claim' and o is not null then r := r || jsonb_build_array(false); continue; end if;
    if op = 'update' and o is null then perform app.deny('Zapis više ne postoji.'); end if;
    n := case when op = 'update' then app.merge(o, (p->'d') - 'id' - '_s') else coalesce(p->'d', '{}') - 'id' - '_s' end;
    if op <> 'del' and (jsonb_typeof(n) <> 'object' or octet_length(n::text) > 250000) then perform app.deny('Zapis je prevelik.'); end if;
    n := app.allow(me, op, c, i, o, n);
    if op = 'del' then update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = c and id = i;
    else insert into app.docs (col, id, data) values (c, i, n) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp(); end if;
    r := r || jsonb_build_array(true); o := null;
  end loop;
  return r;
end $$;

-- registracija: poziva je samo poslužiteljska funkcija nakon izrade prijave
create function public.kompas_register(uid uuid, p jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r text := p->>'role'; d jsonb; e text; a boolean := false; k text;
begin
  if r not in ('student', 'alumni', 'employer', 'mentor', 'advisor', 'admin') then perform app.deny('Nepoznata uloga.'); end if;
  if r = 'admin' then
    delete from app.setup where setup.k = 'admin_code' and v = encode(extensions.digest(coalesce(p->>'code', ''), 'sha256'), 'hex') returning setup.k into k;
    if k is null then perform app.deny('Kod za administratora nije ispravan ili je već iskorišten.'); end if; a := true;
  end if;
  d := (p - 'code' - 'company' - 'password') || jsonb_build_object('approved', a, 'at', app.ms(), 'open', true);
  if r = 'employer' then
    e := 'e' || replace(gen_random_uuid()::text, '-', '');
    insert into app.docs (col, id, data) values ('employers', e, (p->'company') || jsonb_build_object('approved', false, 'at', app.ms())); d := d || jsonb_build_object('employerId', e);
  end if;
  insert into app.docs (col, id, data) values ('users', uid::text, d);
  if not a then insert into app.docs (col, id, data) select 'notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', id, 'text', 'Nova registracija čeka odobrenje: ' || left(p->>'name', 80), 'link', 'sustav', 'at', app.ms(), 'read', false) from app.docs where col = 'users' and data->>'role' = 'admin' and not gone; end if;
  return jsonb_build_object('approved', a);
end $$;

-- brisanje osobe i svih njezinih podataka (administrator ili sama osoba dok nije odobrena)
create function public.kompas_erase(target text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); t jsonb := app.doc('users', target); nm text := t->>'name'; e text := t->>'employerId';
begin
  if t is null then return false; end if;
  if not ((me->>'role' = 'admin' and (me->>'approved')::boolean and target <> me->>'id') or (target = me->>'id' and not (me->>'approved')::boolean)) then perform app.deny('Nemate dopuštenje za brisanje.'); end if;
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages' and data->>'convo' in (select id from app.docs where col = 'convos' and data->'members' ? target);
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where not gone and col not in ('audit', 'gdpr') and (data->>'userId' = target or data->>'from' = target or data->>'to' = target or data->>'by' = target and col = 'notifs' or (col = 'convos' and data->'members' ? target) or (col in ('users', 'aichats') and id = target) or (col = 'notifs' and position(nm in data->>'text') > 0));
  update app.docs set data = data || jsonb_build_object('userId', '', 'name', 'Obrisani korisnik', 'status', 'done', 'done', app.ms()), at = clock_timestamp() where col = 'gdpr' and data->>'userId' = target;
  update app.docs set data = data || jsonb_build_object('what', replace(data->>'what', nm, 'obrisani korisnik')) || case when data->>'who' = target then '{"who":"","name":"Obrisani korisnik"}'::jsonb else '{}'::jsonb end, at = clock_timestamp() where col = 'audit' and (data->>'who' = target or position(nm in data->>'what') > 0);
  if e is not null and not exists (select 1 from app.docs where col = 'users' and data->>'employerId' = e and not gone) and not app.emp_ok(e) then update app.docs set gone = true, data = '{}', at = clock_timestamp() where (col = 'employers' and id = e) or (col = 'jobs' and data->>'employerId' = e); end if;
  return true;
end $$;
create function public.kompas_ok() returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((app.who()->>'approved')::boolean, false) $$;

revoke all on all functions in schema app from public, anon, authenticated;
revoke all on all tables in schema app from public, anon, authenticated;
revoke all on function public.kompas_pull(timestamptz), public.kompas_write(jsonb), public.kompas_erase(text), public.kompas_ok(), public.kompas_register(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.kompas_pull(timestamptz), public.kompas_write(jsonb), public.kompas_erase(text), public.kompas_ok() to authenticated;
grant execute on function public.kompas_register(uuid, jsonb) to service_role;
