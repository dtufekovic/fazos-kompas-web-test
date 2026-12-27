-- prodekan za nastavu (mentor s poljem dean koje uključuje administrator): čita sve studente na praksi, dolaske, dnevnike i ocjene, bez adrese, mobitela i JMBAG-a
-- provjera Ureda: poslodavac traži, kandidat dopušta, Ured odgovara samo tom poslodavcu
do $m$
declare s text; t text; p text[]; prs text[][] := array[
  ['adv boolean := ok and r = ''advisor''; own', 'adv boolean := ok and r = ''advisor''; dek boolean := ok and r = ''mentor'' and coalesce((me->>''dean'')::boolean, false); own'],
  ['''_s'', app.facts(i)));
    end if;
    return x;', '''_s'', app.facts(i)));
    end if;
    if dek and d->>''role'' = ''student'' then return x || jsonb_strip_nulls(jsonb_build_object(''email'', d->''email'', ''year'', d->''year'')); end if;
    return x;'],
  ['jsonb_build_object(''name'', d->''name'', ''role'', d->''role'', ''photo''', 'jsonb_build_object(''name'', d->''name'', ''role'', d->''role'', ''dean'', d->''dean'', ''photo'''],
  ['elsif c = ''internships'' then return case when adm or adv or own', 'elsif c = ''internships'' then return case when adm or adv or dek or own'],
  ['((adm or adv or u in (d->>''mentorId''', '((adm or adv or dek or u in (d->>''mentorId'''],
  ['when r = ''employer'' then app.prk_emp(app.partner(e), i, d) end;', 'when r = ''employer'' then app.prk_emp(app.partner(e), i, d)
    when dek then (select jsonb_object_agg(k.key, k.value) from jsonb_each(d) k where k.key in (''first'', ''last'', ''program'', ''year'', ''mode'', ''course'', ''term'', ''status'', ''place'', ''loc'', ''visits'', ''start'', ''end'', ''days'', ''mentorId'', ''userId'', ''at'')) end;'],
  ['return case when adm or x->>''userId'' = u or (r = ''employer'' and d->>''place'' = app.partner(e)', 'return case when adm or dek or x->>''userId'' = u or (r = ''employer'' and d->>''place'' = app.partner(e)'],
  ['return case when d->>''by'' = u or (r = ''employer'' and d->>''kind'' in (''p'', ''o'')', 'return case when d->>''by'' = u or (dek and d->>''kind'' = ''p'') or (r = ''employer'' and d->>''kind'' in (''p'', ''o'')'],
  ['or (adv and d->>''status'' = ''approved'')', 'or (adv and d->>''status'' = ''approved'' and d->>''kind'' is distinct from ''u'')'],
  ['elsif c = ''recs'' then return case when adm', 'elsif c = ''recs'' then return case when r = ''employer'' and d->>''employerId'' = e and d->>''status'' = ''rejected'' then d - ''ok'' - ''okAt'' when adm']];
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  foreach p slice 1 in array prs loop t := replace(s, p[1], p[2]); if t = s then raise exception 'see: % nije pronađeno', left(p[1], 80); end if; s := t; end loop; execute s;
  s := pg_get_functiondef('app.facts(text)'::regprocedure);
  t := replace(s, 'data->>''status'' = ''approved'' and not gone),
    ''int''', 'data->>''status'' = ''approved'' and data->>''kind'' is distinct from ''u'' and not gone),
    ''int'''); if t = s then raise exception 'facts: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  t := replace(s, '  if adm then return n; end if;

  if c = ''employers''', '  -- Ured odgovara poslodavcu tek kad je kandidat dopustio provjeru
  if adm and c = ''recs'' and n->>''status'' = ''approved'' and (n->>''kind'' = ''u'' or coalesce(o->>''employerId'', '''') <> '''' and o->>''status'' = ''asked'') and (coalesce((o->>''ok'')::boolean, false) = false or n->>''employerId'' is distinct from o->>''employerId'' or n->>''to'' is distinct from o->>''to'') then perform app.deny(''Kandidat još nije dopustio provjeru.''); end if;
  if adm then return n; end if;

  if c = ''employers'''); if t = s then raise exception 'allow (Ured): mjesto nije pronađeno'; end if; s := t;
  t := replace(s, '''sample'', ''at'', ''owner'', ''verified'']', '''sample'', ''at'', ''owner'', ''verified'', ''dean'']'); if t = s then raise exception 'allow (korisnici): mjesto nije pronađeno'; end if; s := t;
  t := regexp_replace(s, 'if n->>''status'' = ''asked'' then\s+?if \(o is null or o->>''status'' = ''rejected''\).*?''at'', app\.ms\(\)\); end if;\n\s*elsif', $r$if n->>'status' = 'asked' and (o is null or o->>'status' = 'rejected') then
      if i = concat('ask_', (case when emp then e else '' end), '_', n->>'to') and ((emp and app.emp_ok(e) and app.open_to(x, e) and (o is null or (o->>'at')::numeric < app.ms() - 2592000000)) or (cand and n->>'to' = u)) then
        return jsonb_build_object('to', n->'to', 'by', u, 'employerId', case when emp then e else '' end, 'q', case when emp then left(coalesce(n->>'q', ''), 500) else '' end,
          'want', case when emp then (select coalesce(jsonb_agg(w), '[]') from unnest(array['status', 'praksa', 'misljenje']) w where n->'want' ? w) else '[]'::jsonb end, 'status', 'asked', 'at', app.ms()); end if;
    elsif o is not null and cand and o->>'to' = u and o->>'status' = 'asked' and coalesce(o->>'employerId', '') <> '' then
      perform app.only(ch, array['ok', 'status']); return o || jsonb_build_object('ok', coalesce((n->>'ok')::boolean, false), 'okAt', app.ms()) || (case when coalesce((n->>'ok')::boolean, false) then '{}' else '{"status":"rejected"}' end)::jsonb;
    elsif$r$); if t = s then raise exception 'allow (zahtjev): mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  t := replace(s, 'p - ''code'' - ''company'' - ''password''', 'p - ''code'' - ''company'' - ''password'' - ''dean'''); if t = s then raise exception 'register: mjesto nije pronađeno'; end if; execute t;
end $m$;
