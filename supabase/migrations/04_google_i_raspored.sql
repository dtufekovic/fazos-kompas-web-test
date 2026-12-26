-- raspored prakse: nova polja; prijava Googleom i povezivanje s prijavom za praksu
create or replace function app.allow(me jsonb, op text, c text, i text, o jsonb, n jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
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
    if ch && array['role', 'approved', 'employerId', 'sample', 'at', 'owner', 'verified'] then perform app.deny(no); end if;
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
      return (n - 'place' - 'loc' - 'start' - 'days' - 'end' - 'visits' - 'contact' - 'contactMail' - 'mentorId' - 'issued' - 'src' - 'note') || jsonb_build_object('status', 'sent', 'userId', u) || case when o is null then jsonb_build_object('at', app.ms()) else jsonb_build_object('at', o->'at') end; end if;
  end if;
  perform app.deny(no);
end $$;
-- prijava za praksu koja pripada potvrđenoj e-mail adresi (raspoređena ima prednost, zatim novija)
create function app.prk_mail(m text) returns jsonb language sql stable security definer set search_path = '' as $$
  select data || jsonb_build_object('id', id) from app.docs where col = 'praksa' and not gone and coalesce(data->>'userId', '') = '' and coalesce(data->>'status', 'sent') <> 'done'
    and lower(trim(m)) = any (regexp_split_to_array(lower(trim(data->>'email')), '[\s,;]+')) order by (data->>'status' <> 'sent') desc, id desc limit 1 $$;
-- povezuje je sa studentom i otvara dnevnik ako su poznati mentor i početak
create function app.prk_link(uid text, m text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := app.prk_mail(m); mid text; tot numeric;
begin
  if x is null or exists (select 1 from app.docs where col = 'praksa' and data->>'userId' = uid and data->>'status' <> 'done' and not gone) then return false; end if;
  update app.docs set data = data || jsonb_build_object('userId', uid), at = clock_timestamp() where col = 'praksa' and id = x->>'id';
  mid := coalesce(nullif(x->>'mentorId', ''), app.doc('settings', 'praksa')->>'mentorId', '');
  if mid <> '' and coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' then
    tot := coalesce((x->>'days')::numeric, 12) * 8;
    insert into app.docs (col, id, data) values ('internships', 'n' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('place', x->'place', 'city', coalesce(x->>'loc', ''), 'mentorId', mid, 'start', x->'start', 'total', tot, 'userId', uid, 'praksaId', x->'id', 'status', 'active', 'at', app.ms(),
      'employerId', coalesce((select id from app.docs where col = 'employers' and not gone and lower(data->>'name') = lower(x->>'place') limit 1), '')));
  end if;
  return true;
end $$;
-- prijava Googleom: poznat račun ili podaci za dovršetak registracije
create function public.kompas_google(uid uuid, mail text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u jsonb := app.doc('users', uid::text); x jsonb;
begin
  if u is null then
    x := app.prk_mail(mail);
    return jsonb_build_object('known', false) || case when x is null then '{}'::jsonb else jsonb_build_object('prk', jsonb_build_object('first', x->'first', 'last', x->'last', 'jmbag', x->'jmbag', 'program', x->'program', 'year', x->'year')) end;
  end if;
  if u->>'verified' is distinct from lower(mail) then
    update app.docs set data = data || jsonb_build_object('verified', lower(mail)), at = clock_timestamp() where col = 'users' and id = uid::text;
    if u->>'role' = 'student' then perform app.prk_link(uid::text, mail); end if;
  end if;
  return '{"known": true}';
end $$;
create or replace function public.kompas_register(uid uuid, p jsonb) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r text := p->>'role'; d jsonb; e text; a boolean := false; k text; l boolean := false;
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
  if r = 'student' and coalesce(p->>'verified', '') <> '' then
    l := app.prk_link(uid::text, p->>'verified');
    if l and coalesce((app.doc('settings', 'praksa')->>'auto')::boolean, false) then a := true; update app.docs set data = data || '{"approved": true}' where col = 'users' and id = uid::text; end if;
  end if;
  if r <> 'admin' then insert into app.docs (col, id, data) select 'notifs', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('to', id, 'text', case when a then 'Automatski odobren student s popisa: ' else 'Nova registracija čeka odobrenje: ' end || left(p->>'name', 80), 'link', 'sustav', 'at', app.ms(), 'read', false) from app.docs where col = 'users' and data->>'role' = 'admin' and not gone; end if;
  return jsonb_build_object('approved', a, 'linked', l);
end $$;
create or replace function public.kompas_erase(target text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me jsonb := app.who(); t jsonb := app.doc('users', target); nm text := t->>'name'; e text := t->>'employerId';
begin
  if t is null then return false; end if;
  if not ((me->>'role' = 'admin' and (me->>'approved')::boolean and target <> me->>'id') or (target = me->>'id' and not (me->>'approved')::boolean)) then perform app.deny('Nemate dopuštenje za brisanje.'); end if;
  -- odustane li neodobren student, uvezena prijava za praksu ostaje fakultetu
  if not coalesce((t->>'approved')::boolean, false) then update app.docs set data = data - 'userId', at = clock_timestamp() where col = 'praksa' and data->>'userId' = target and data->>'src' = 'excel' and not gone;
    update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'internships' and data->>'userId' = target; end if;
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages' and data->>'convo' in (select id from app.docs where col = 'convos' and data->'members' ? target);
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where not gone and col not in ('audit', 'gdpr') and (data->>'userId' = target or data->>'from' = target or data->>'to' = target or data->>'by' = target and col = 'notifs' or (col = 'convos' and data->'members' ? target) or (col in ('users', 'aichats') and id = target) or (col = 'notifs' and position(nm in data->>'text') > 0));
  update app.docs set data = data || jsonb_build_object('userId', '', 'name', 'Obrisani korisnik', 'status', 'done', 'done', app.ms()), at = clock_timestamp() where col = 'gdpr' and data->>'userId' = target;
  update app.docs set data = data || jsonb_build_object('what', replace(data->>'what', nm, 'obrisani korisnik')) || case when data->>'who' = target then '{"who":"","name":"Obrisani korisnik"}'::jsonb else '{}'::jsonb end, at = clock_timestamp() where col = 'audit' and (data->>'who' = target or position(nm in data->>'what') > 0);
  if e is not null and not exists (select 1 from app.docs where col = 'users' and data->>'employerId' = e and not gone) and not app.emp_ok(e) then update app.docs set gone = true, data = '{}', at = clock_timestamp() where (col = 'employers' and id = e) or (col = 'jobs' and data->>'employerId' = e); end if;
  return true;
end $$;
revoke all on function app.prk_mail(text), app.prk_link(text, text) from public, anon, authenticated;
revoke all on function public.kompas_google(uuid, text), public.kompas_register(uuid, jsonb), public.kompas_erase(text) from public, anon, authenticated;
grant execute on function public.kompas_google(uuid, text), public.kompas_register(uuid, jsonb) to service_role;
grant execute on function public.kompas_erase(text) to authenticated;
