-- mentor (nositelj ili izvođač kolegija) vidi sve studente svojih smjerova i njihov raspored, i prije nego što se registriraju
create function app.prk_men(u text, d jsonb) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare st jsonb; i jsonb; pr text := coalesce(d->>'program', ''); c text := coalesce(d->>'course', ''); kx int;
begin
  if d is null or coalesce(u, '') = '' then return false; end if;
  if d->>'mentorId' = u then return true; end if;
  -- isto pravilo kao u aplikaciji: diplomski II-I / II-II (ili prema semestru), preddiplomski I-I / I-II
  if pr like 'Diplomski%' or d->>'year' like '2.%' then
    if c ~ '\(II-II?\)' then kx := case when c like '%(II-II)%' then 1 else 0 end;
    else kx := case when coalesce(d->>'term', app.doc('settings', 'praksa')->>'term', '') ~* 'ljet' then 1 else 0 end; end if;
  else kx := case when c like '%(I-II)%' then 1 else 0 end; end if;
  select data->'s'->pr->kx into i from app.docs where col = 'settings' and id = 'ishodi' and not gone;
  if u in (i->>'hid', i->>'lid') then return true; end if;
  return coalesce(i->>'hid', '') = '' and coalesce(i->>'lid', '') = '' and coalesce(app.doc('settings', 'praksa')->>'mentorId', '') = u;
end $$;
revoke all on function app.prk_men(text, jsonb) from public, anon, authenticated;
do $m$
declare s text; t text; p text[]; prs text[][] := array[
  ['when dek then (select jsonb_object_agg(k.key, k.value) from jsonb_each(d) k where', 'when r = ''mentor'' and app.prk_men(u, d) then (select jsonb_object_agg(k.key, k.value) from jsonb_each(d) k where k.key in (''first'', ''last'', ''program'', ''year'', ''mode'', ''course'', ''term'', ''status'', ''place'', ''loc'', ''visits'', ''start'', ''end'', ''days'', ''mentorId'', ''userId'', ''at'', ''email'', ''contact'', ''contactMail''))
    when dek then (select jsonb_object_agg(k.key, k.value) from jsonb_each(d) k where'],
  ['x->>''place'' = d->>''place'') or (r = ''mentor'' and exists (', 'x->>''place'' = d->>''place'') or (r = ''mentor'' and app.prk_men(u, x)) or (r = ''mentor'' and exists ('],
  ['or (r = ''mentor'' and d->>''kind'' = ''p'' and exists (', 'or (r = ''mentor'' and d->>''kind'' = ''p'' and app.prk_men(u, app.doc(''praksa'', d->>''pid''))) or (r = ''mentor'' and d->>''kind'' = ''p'' and exists (']];
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  foreach p slice 1 in array prs loop t := replace(s, p[1], p[2]); if t = s then raise exception 'see: % nije pronađeno', left(p[1], 80); end if; s := t; end loop; execute s;
end $m$;
