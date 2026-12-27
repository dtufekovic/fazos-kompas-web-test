-- nositelj kolegija vidi dnevnike uz mentora koji ih odobrava; dnevnik se otvara čim su poznati mjesto i početak
do $m$
declare s text; t text; k text;
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure); t := s;
  foreach k in array array['data', 'd'] loop t := replace(t, k || '->>''mentorId'' = u', 'u in (' || k || '->>''mentorId'', ' || k || '->>''holderId'')'); end loop;
  if t ~ '''mentorId'' = u' or t = s then raise exception 'see: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure); t := s;
  foreach k in array array['data', 'o'] loop t := replace(t, k || '->>''mentorId'' = u', 'u in (' || k || '->>''mentorId'', ' || k || '->>''holderId'')'); end loop;
  if t ~ '''mentorId'' = u' or t = s then raise exception 'allow: mjesto nije pronađeno'; end if; s := t;
  t := replace(s, $a$return n || jsonb_build_object('mentorId', x->'mentorId', 'userId', u);$a$, $b$if n ? 'ish' and (jsonb_typeof(n->'ish') <> 'array' or jsonb_array_length(n->'ish') > 12) then perform app.deny(no); end if;
      return n || jsonb_build_object('mentorId', coalesce(x->'mentorId', '""'), 'holderId', coalesce(x->'holderId', '""'), 'userId', u);$b$);
  if t = s then raise exception 'allow (dnevnik): mjesto nije pronađeno'; end if; s := t;
  t := replace(s, $a$array['in', 'out', 'text', 'tools', 'learned', 'photos', 'where', 'geo', 'status']$a$, $b$array['in', 'out', 'text', 'tools', 'learned', 'ish', 'photos', 'where', 'geo', 'status', 'mentorId', 'holderId']$b$);
  if t = s then raise exception 'allow (polja): mjesto nije pronađeno'; end if; execute t;
end $m$;
-- odobreni račun ili ništa
create function app.acc(i text) returns text language sql stable security definer set search_path = '' as $$
  select id from app.docs where col = 'users' and id = i and not gone and coalesce((data->>'approved')::boolean, false) $$;
revoke all on function app.acc(text) from public, anon, authenticated;
create or replace function app.prk_link(uid text, m text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := app.prk_mail(m); st jsonb := coalesce(app.doc('settings', 'praksa'), '{}'); pr text; kx int; i jsonb; hid text; mid text;
begin
  if x is null or exists (select 1 from app.docs where col = 'praksa' and data->>'userId' = uid and data->>'status' <> 'done' and not gone) then return false; end if;
  update app.docs set data = data || jsonb_build_object('userId', uid), at = clock_timestamp() where col = 'praksa' and id = x->>'id';
  if coalesce(x->>'place', '') <> '' and coalesce(x->>'start', '') <> '' then
    pr := coalesce(x->>'program', '');
    kx := case when pr like 'Diplomski%' or x->>'year' like '2.%' then case when coalesce(x->>'term', st->>'term', '') ~* 'ljet' then 1 else 0 end when x->>'course' like '%(I-II)%' then 1 else 0 end;
    i := app.doc('settings', 'ishodi')->'s'->pr->kx; hid := app.acc(i->>'hid');
    mid := coalesce(app.acc(x->>'mentorId'), app.acc(i->>'lid'), hid, app.acc(st->>'mentorId'), '');
    insert into app.docs (col, id, data) values ('internships', 'n' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('place', x->'place', 'city', coalesce(x->>'loc', ''), 'mentorId', mid, 'holderId', case when hid <> mid then hid else '' end, 'prog', pr, 'kx', kx,
      'start', x->'start', 'total', coalesce((x->>'days')::numeric, 12) * 8, 'userId', uid, 'praksaId', x->'id', 'status', 'active', 'at', app.ms(),
      'employerId', coalesce((select id from app.docs where col = 'employers' and not gone and lower(data->>'name') = lower(x->>'place') limit 1), '')));
  end if;
  return true;
end $$;
