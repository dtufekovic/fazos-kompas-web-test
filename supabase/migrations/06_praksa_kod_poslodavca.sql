-- praksa kod poslodavca: termini, odabir studenata i dolasci
-- partner stručne prakse kojem pripada račun poslodavca; veze upisuje samo administrator
create function app.partner(e text) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select data->>'partner' from app.docs where col = 'employers' and id = e and not gone and coalesce((data->>'approved')::boolean, false)), '') $$;
create function app.pick_on() returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((app.doc('settings', 'praksa')->>'pick')::boolean, true) $$;
-- zauzeta mjesta u terminu, bez prijave skip
create function app.taken(t text, skip text) returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from app.docs where col = 'praksa' and not gone and id <> skip and (data->>'slot' = t or (coalesce(data->>'status', 'sent') = 'sent' and data ? 'dec' and exists (select 1 from jsonb_each(data->'dec') z where z.value->>'v' = 'yes' and z.value->>'slot' = t))) $$;
-- student vidi termin i broj prijavljenih, a ne tko je primljen
create function app.termin(i text, d jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select (d - 'by') || jsonb_build_object('_n', (select count(*) from app.docs where col = 'praksa' and not gone and data->'choices' @> jsonb_build_array(jsonb_build_object('slots', jsonb_build_array(i))))) $$;
-- što poslodavac vidi od prijave: bez JMBAG-a i adrese, a mobitel i mail tek kad je student raspoređen k njemu
create function app.prk_emp(par text, i text, d jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a text := coalesce(d->>'status', 'sent'); x jsonb; rk int; t text;
begin
  if par = '' then return null; end if;
  x := jsonb_build_object('first', d->'first', 'last', d->'last', 'program', d->'program', 'year', d->'year', 'mode', d->'mode', 'course', d->'course', 'term', d->'term', 'at', d->'at', 'status', a, 'msg', d->'msg');
  if a <> 'sent' then
    if d->>'place' is distinct from par then return null; end if;
    return jsonb_strip_nulls(x || jsonb_build_object('place', d->'place', 'loc', d->'loc', 'visits', d->'visits', 'start', d->'start', 'end', d->'end', 'days', d->'days', 'slot', d->'slot', 'phone', d->'phone', 'email', d->'email', 'contact', d->'contact', 'contactMail', d->'contactMail'));
  end if;
  if not app.pick_on() or jsonb_typeof(d->'choices') is distinct from 'array' then return null; end if;
  select min(z.n) into rk from jsonb_array_elements(d->'choices') with ordinality z(v, n) where z.v->>'e' = par; if rk is null then return null; end if;
  t := app.doc('settings', 'praksa')->>'term'; if t is not null and d->>'term' is distinct from t then return null; end if;
  if coalesce(d->>'src', '') = '' and not coalesce((app.doc('users', d->>'userId')->>'approved')::boolean, false) then return null; end if;
  -- ista osoba je već raspoređena drugom prijavom
  if coalesce(d->>'jmbag', '') <> '' and exists (select 1 from app.docs p where p.col = 'praksa' and not p.gone and p.id <> i and p.data->>'jmbag' = d->>'jmbag' and p.data->>'term' is not distinct from d->>'term' and p.data->>'status' in ('assigned', 'issued', 'done')) then return null; end if;
  return jsonb_strip_nulls(x || jsonb_build_object('rank', rk, 'choices', (select jsonb_agg(z.v order by z.n) from jsonb_array_elements(d->'choices') with ordinality z(v, n) where z.v->>'e' = par), 'dec', case when d->'dec' ? par then jsonb_build_object(par, d->'dec'->par) end));
end $$;
revoke all on function app.partner(text), app.pick_on(), app.taken(text, text), app.termin(text, jsonb), app.prk_emp(text, text, jsonb) from public, anon, authenticated;
do $mig$
declare f text;
begin
  f := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  if position($a$  if not ok then return case when c = 'employers' and i = e then d end; end if;$a$ in f) = 0 then raise exception 'nema: %', left($a$  if not ok then return case when c = 'employers' and i = e then d end; end if;$a$, 60); end if;
  f := replace(f, $a$  if not ok then return case when c = 'employers' and i = e then d end; end if;$a$, $b$  if not ok then
    if c = 'employers' and i = e then return d; end if;
    if r = 'student' and ((c = 'settings' and i = 'praksa') or c = 'termini') then return case when c = 'termini' then app.termin(i, d) else d end; end if;
    -- uvezenu prijavu student prije odobrenja vidi samo kao podatak da postoji
    if r = 'student' and c = 'praksa' and own then return case when d->>'src' = 'excel' then jsonb_build_object('userId', u, 'status', 'sent', 'term', d->'term', 'at', d->'at', 'hidden', true) else d - 'dec' end; end if;
    return null;
  end if;$b$);
  if position($a$  elsif c in ('views', 'gdpr', 'praksa') then return case when adm or own then d end;$a$ in f) = 0 then raise exception 'nema: %', left($a$  elsif c in ('views', 'gdpr', 'praksa') then return case when adm or own then d end;$a$, 60); end if;
  f := replace(f, $a$  elsif c in ('views', 'gdpr', 'praksa') then return case when adm or own then d end;$a$, $b$  elsif c = 'praksa' then return case when adm then d when own then d - 'dec' when r = 'employer' then app.prk_emp(app.partner(e), i, d) end;
  elsif c = 'termini' then return case when adm or (r = 'employer' and d->>'e' = app.partner(e)) then d when r = 'student' then app.termin(i, d) end;
  elsif c = 'dolasci' then x := case when adm then null else app.doc('praksa', i) end;
    return case when adm or x->>'userId' = u or (r = 'employer' and d->>'place' = app.partner(e) and x->>'place' = d->>'place') or (r = 'mentor' and exists (select 1 from app.docs where col = 'internships' and data->>'praksaId' = i and data->>'mentorId' = u and not gone)) then d end;
  elsif c in ('views', 'gdpr') then return case when adm or own then d end;$b$);
  execute f;
  f := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  if position($a$  if not ok then perform app.deny('Račun još nije odobren.'); end if;

  if c = 'audit'$a$ in f) = 0 then raise exception 'nema: %', left($a$  if not ok then perform app.deny('Račun još nije odobren.'); end if;

  if c = 'audit'$a$, 60); end if;
  f := replace(f, $a$  if not ok then perform app.deny('Račun još nije odobren.'); end if;

  if c = 'audit'$a$, $b$  if not ok and not (c = 'praksa' and r = 'student') then perform app.deny('Račun još nije odobren.'); end if;
  -- poslodavac (ili administrator) upisuje dolaske raspoređenih studenata
  if c = 'dolasci' and (adm or emp) then
    x := app.doc('praksa', i);
    if x is null or coalesce(x->>'place', '') = '' then perform app.deny('Student nije raspoređen.'); end if;
    if emp and (x->>'place' is distinct from app.partner(e) or x->>'status' not in ('assigned', 'issued')) then perform app.deny(no); end if;
    if emp and o->>'place' = x->>'place' and coalesce((o->>'ok')::boolean, false) then perform app.deny('Praksa je već potvrđena. Za izmjenu se javite administratoru.'); end if;
    if jsonb_typeof(n->'days') is distinct from 'object' or (select count(*) > 200 or bool_or(key !~ '^\d{4}-\d\d-\d\d$' or value not in ('0'::jsonb, '1'::jsonb)) from jsonb_each(n->'days')) then perform app.deny('Dolasci nisu ispravno upisani.'); end if;
    return jsonb_build_object('place', x->'place', 'days', n->'days', 'note', left(coalesce(n->>'note', ''), 600), 'ok', coalesce((n->>'ok')::boolean, false), 'by', u, 'at', app.ms());
  end if;

  if c = 'audit'$b$);
  if position($a$array['approved', 'sample', 'at'] then$a$ in f) = 0 then raise exception 'nema: %', left($a$array['approved', 'sample', 'at'] then$a$, 60); end if;
  f := replace(f, $a$array['approved', 'sample', 'at'] then$a$, $b$array['approved', 'sample', 'at', 'partner'] then$b$);
  if position($a$  elsif c = 'praksa' then
    if cand and own and coalesce(o->>'status', 'sent') = 'sent' then
      if o is null and exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'status' <> 'done' and not gone) then perform app.deny('Već imate poslanu prijavu za praksu.'); end if;
      return (n - 'place' - 'loc' - 'start' - 'days' - 'end' - 'visits' - 'contact' - 'contactMail' - 'mentorId' - 'issued' - 'src' - 'note') || jsonb_build_object('status', 'sent', 'userId', u) || case when o is null then jsonb_build_object('at', app.ms()) else jsonb_build_object('at', o->'at') end; end if;
$a$ in f) = 0 then raise exception 'nema: %', left($a$  elsif c = 'praksa' then
    if cand and own and coalesce(o->>'status', 'sent') = 'sent' then
      if o is null and exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'status' <> 'done' and not gone) then perform app.deny('Već imate poslanu prijavu za praksu.'); end if;
      return (n - 'place' - 'loc' - 'start' - 'days' - 'end' - 'visits' - 'contact' - 'contactMail' - 'mentorId' - 'issued' - 'src' - 'note') || jsonb_build_object('status', 'sent', 'userId', u) || case when o is null then jsonb_build_object('at', app.ms()) else jsonb_build_object('at', o->'at') end; end if;
$a$, 60); end if;
  f := replace(f, $a$  elsif c = 'praksa' then
    if cand and own and coalesce(o->>'status', 'sent') = 'sent' then
      if o is null and exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'status' <> 'done' and not gone) then perform app.deny('Već imate poslanu prijavu za praksu.'); end if;
      return (n - 'place' - 'loc' - 'start' - 'days' - 'end' - 'visits' - 'contact' - 'contactMail' - 'mentorId' - 'issued' - 'src' - 'note') || jsonb_build_object('status', 'sent', 'userId', u) || case when o is null then jsonb_build_object('at', app.ms()) else jsonb_build_object('at', o->'at') end; end if;
$a$, $b$  elsif c = 'praksa' then
    x := coalesce(app.doc('settings', 'praksa'), '{}'); k := app.partner(e);
    if emp and k <> '' and o is not null and coalesce(o->>'status', 'sent') = 'sent' and app.prk_emp(k, i, o) is not null then
      -- poslodavac odlučuje samo o svojem mjestu, i to dok raspored nije objavljen
      perform app.only(ch, array['dec']); if not app.diff(o->'dec', n->'dec') <@ array[k] then perform app.deny(no); end if;
      n := coalesce(n->'dec'->k, '{}');
      if coalesce(n->>'v', '') not in ('', 'yes', 'no') then perform app.deny(no); end if;
      if n->>'v' = 'yes' and coalesce(n->>'slot', '') <> '' then
        perform pg_advisory_xact_lock(hashtext('termin/' || (n->>'slot'))); x := app.doc('termini', n->>'slot');
        if x is null or x->>'e' <> k then perform app.deny('Termin više ne postoji.'); end if;
        if app.taken(n->>'slot', i) >= coalesce((x->>'cap')::int, 0) then perform app.deny('Termin je popunjen. Odaberite drugi ili povećajte broj mjesta.'); end if;
      end if;
      return o || jsonb_build_object('dec', coalesce(o->'dec', '{}') || jsonb_build_object(k, jsonb_build_object('v', coalesce(n->>'v', ''), 'slot', case when n->>'v' = 'yes' then coalesce(n->>'slot', '') else '' end, 'by', u, 'at', app.ms())));
    end if;
    if (cand or r = 'student') and own and coalesce(o->>'status', 'sent') = 'sent' and (ok or o is null or coalesce(o->>'src', '') <> 'excel') then
      if not coalesce((x->>'open')::boolean, true) or (coalesce(x->>'until', '') <> '' and x->>'until' < to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD')) then perform app.deny('Prijave za praksu su zatvorene.'); end if;
      if coalesce(x->>'from', '') > to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD') then perform app.deny('Prijave za praksu još nisu otvorene.'); end if;
      if o is null then n := n || jsonb_build_object('term', coalesce(x->'term', n->'term')); end if;
      if o is null and exists (select 1 from app.docs where col = c and data->>'userId' = u and data->>'status' <> 'done' and data->>'term' is not distinct from n->>'term' and not gone) then perform app.deny('Već imate poslanu prijavu za praksu.'); end if;
      if jsonb_typeof(n->'choices') is distinct from 'array' or jsonb_array_length(n->'choices') not between 1 and 2 then perform app.deny('Odaberite mjesto prakse.'); end if;
      n := (n - 'place' - 'loc' - 'start' - 'days' - 'end' - 'visits' - 'contact' - 'contactMail' - 'mentorId' - 'issued' - 'slot' - 'src' - 'note' - 'dec' - 'hidden') || jsonb_build_object('status', 'sent', 'userId', u, 'msg', left(coalesce(n->>'msg', ''), 600));
      if o is null then return n || jsonb_build_object('at', app.ms()); end if;
      -- promijeni li student odabir, dosadašnje odluke poslodavaca prestaju vrijediti
      return n || jsonb_build_object('at', o->'at', 'term', o->'term') || case when o ? 'src' then jsonb_build_object('src', o->'src') else '{}' end || case when o ? 'dec' and o->'choices' = n->'choices' then jsonb_build_object('dec', o->'dec') else '{}' end; end if;
  elsif c = 'termini' then
    k := app.partner(e);
    if emp and k <> '' and n->>'e' = k and (o is null or o->>'e' = k) and app.pick_on() then
      if coalesce(n->>'cap', '') !~ '^\d{1,3}$' then perform app.deny('Upišite broj mjesta.'); end if;
      return n || jsonb_build_object('term', coalesce(o->'term', app.doc('settings', 'praksa')->'term', n->'term'), 'at', coalesce(o->'at', to_jsonb(app.ms()))); end if;
$b$);
  if position($a$or (adv and c in ('events', 'bookings', 'interventions')) then return o; end if;$a$ in f) = 0 then raise exception 'nema: %', left($a$or (adv and c in ('events', 'bookings', 'interventions')) then return o; end if;$a$, 60); end if;
  f := replace(f, $a$or (adv and c in ('events', 'bookings', 'interventions')) then return o; end if;$a$, $b$or (adv and c in ('events', 'bookings', 'interventions')) or (emp and c = 'termini' and o->>'e' = app.partner(e) and app.pick_on() and app.taken(i, '') = 0) then return o; end if;$b$);
  if position($a$  if o is not null and ch = '{}' then return o; end if;$a$ in f) = 0 then raise exception 'nema: %', left($a$  if o is not null and ch = '{}' then return o; end if;$a$, 60); end if;
  f := replace(f, $a$  if o is not null and ch = '{}' then return o; end if;$a$, $b$  if o is not null and ch = '{}' then if app.see(me, c, i, o) is null then perform app.deny(no); end if; return o; end if;$b$);
  execute f;
  f := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  if position($a$returning id into k;
    if k is null then perform app.deny('Kod za registraciju$a$ in f) = 0 then raise exception 'nema: %', left($a$returning id into k;
    if k is null then perform app.deny('Kod za registraciju$a$, 60); end if;
  f := replace(f, $a$returning id into k;
    if k is null then perform app.deny('Kod za registraciju$a$, $b$returning id, coalesce(data->>'partner', '') into k, pn;
    if k is null then perform app.deny('Kod za registraciju$b$);
  if position($a$l boolean := false;$a$ in f) = 0 then raise exception 'nema: %', left($a$l boolean := false;$a$, 60); end if;
  f := replace(f, $a$l boolean := false;$a$, $b$l boolean := false; pn text;$b$);
  if position($a$(p->'company') || jsonb_build_object('approved', false, 'at', app.ms())$a$ in f) = 0 then raise exception 'nema: %', left($a$(p->'company') || jsonb_build_object('approved', false, 'at', app.ms())$a$, 60); end if;
  f := replace(f, $a$(p->'company') || jsonb_build_object('approved', false, 'at', app.ms())$a$, $b$(p->'company') || jsonb_build_object('approved', false, 'at', app.ms(), 'partner', pn)$b$);
  execute f;
  f := pg_get_functiondef('public.kompas_erase(text)'::regprocedure);
  if position($a$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$a$ in f) = 0 then raise exception 'nema: %', left($a$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$a$, 60); end if;
  f := replace(f, $a$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$a$, $b$  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'dolasci' and not gone and coalesce((t->>'approved')::boolean, false) and id in (select id from app.docs where col = 'praksa' and data->>'userId' = target);
  update app.docs set gone = true, data = '{}', at = clock_timestamp() where col = 'messages'$b$);
  execute f;
end $mig$;
