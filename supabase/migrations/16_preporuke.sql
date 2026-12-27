-- preporuke: koordinator piše svoju, poslodavac i student je mogu zatražiti, student svaku može sakriti
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  t := regexp_replace(s, 'elsif c = ''recs'' then .*?(?=\n\s*elsif c = ''interventions'')', $r$elsif c = 'recs' then return case when adm or d->>'from' = u or (d->>'by' = u and d->>'status' <> 'approved') or (adv and d->>'status' = 'approved')
    or (d->>'to' = u and d->>'status' in ('approved', 'asked')) or (r = 'employer' and d ? 'by' and d->>'employerId' = e and d->>'status' in ('asked', 'rejected'))
    or (r = 'employer' and d->>'status' = 'approved' and not coalesce((d->>'hide')::boolean, false) and coalesce(d->>'employerId', '') in ('', e) and app.open_to(app.doc('users', d->>'to'), e)) then d end;$r$);
  if t = s then raise exception 'see (preporuke): mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  t := regexp_replace(s, 'elsif c = ''recs'' then .*?(?=\n\s*elsif c = ''interventions'')', $r$elsif c = 'recs' then
    x := app.doc('users', n->>'to');
    if x is null or x->>'role' not in ('student', 'alumni') or not coalesce((x->>'approved')::boolean, false) then perform app.deny('Osoba nije pronađena.'); end if;
    if n->>'status' = 'asked' then
      if (o is null or o->>'status' = 'rejected') and i = concat('ask_', (case when emp then e else '' end), '_', n->>'to') and ((emp and app.emp_ok(e) and app.open_to(x, e)) or (cand and n->>'to' = u)) then
        return jsonb_build_object('to', n->'to', 'by', u, 'employerId', case when emp then e else '' end, 'q', case when emp then left(coalesce(n->>'q', ''), 500) else '' end, 'status', 'asked', 'at', app.ms()); end if;
    elsif o is null and n->>'from' = u and n->>'to' <> u and r in ('mentor', 'alumni') then
      return jsonb_build_object('from', u, 'to', n->'to', 'name', me->'name', 'title', case when r = 'alumni' then 'alumni FAZOS-a' when exists (select 1 from app.docs where col = 'internships' and data->>'userId' = n->>'to' and u in (data->>'mentorId', data->>'holderId') and not gone) then 'mentor stručne prakse' else 'mentor' end,
        'position', left(coalesce(n->>'position', ''), 120), 'employerId', coalesce(n->>'employerId', ''), 'text', left(coalesce(n->>'text', ''), 3000), 'status', 'pending', 'at', app.ms());
    elsif o is not null and cand and o->>'to' = u and o->>'status' = 'approved' then perform app.only(ch, array['hide']); return n; end if;$r$);
  if t = s then raise exception 'allow (preporuke): mjesto nije pronađeno'; end if; execute t;
end $m$;
