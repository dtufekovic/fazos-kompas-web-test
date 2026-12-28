-- Arhiva dnevnika: praksa označena kao završena zaključava ono što je već odobreno. Zapis koji čeka pregled ili dopunu i dalje se može dovršiti.
create function app.arhiva(i jsonb) returns boolean language sql stable security definer set search_path = '' as $$ select coalesce(app.doc('praksa', i->>'praksaId')->>'status' = 'done', false) $$;
revoke all on function app.arhiva(jsonb) from public, anon, authenticated;
-- veza dnevnika i prijave traži se često, a s godinama ih je sve više
create index if not exists docs_int_praksa on app.docs ((data->>'praksaId')) where col = 'internships';
do $m$
declare s text; t text; p text[];
  prs text[][] := array[
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$if x->>'status' = 'done' then perform app.deny('Praksa je završena.'); end if;$a$, $b$if x->>'status' = 'done' then perform app.deny('Praksa je završena.'); end if;
      if coalesce(o->>'status', '') <> 'revision' and app.arhiva(x) then perform app.deny('Praksa je završena, a dnevnik je u arhivi.'); end if;$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$and o->>'status' <> 'draft' then perform app.only(ch, array['status', 'comment', 'scores', 'gradedAt']);$a$, $b$and o->>'status' <> 'draft' then if o->>'status' = 'approved' and app.arhiva(x) then perform app.deny('Dnevnik je u arhivi. Za ispravak se javite administratoru.'); end if; perform app.only(ch, array['status', 'comment', 'scores', 'gradedAt']);$b$],
  ['app.allow(jsonb,text,text,text,jsonb,jsonb)', $a$then perform app.only(ch, array['status', 'end', 'final', 'rec']); return n; end if;$a$, $b$then if jsonb_typeof(o->'final') = 'object' and ch && array['final', 'rec'] and app.arhiva(o) then perform app.deny('Dnevnik je u arhivi. Za ispravak se javite administratoru.'); end if; perform app.only(ch, array['status', 'end', 'final', 'rec']); return n; end if;$b$],
  -- mentor zadržava uvid u prijave svojih bivših studenata i kad smjer preuzme netko drugi
  ['app.see(jsonb,text,text,jsonb)', $a$when r = 'mentor' and app.prk_men(u, d) then (select$a$, $b$when r = 'mentor' and (app.prk_men(u, d) or exists (select 1 from app.docs where col = 'internships' and data->>'praksaId' = i and u in (data->>'mentorId', data->>'holderId') and not gone)) then (select$b$]];
begin
  foreach p slice 1 in array prs loop
    s := pg_get_functiondef(p[1]::regprocedure); t := replace(s, p[2], p[3]);
    if t = s then raise exception '%: nije pronađeno: %', p[1], left(p[2], 90); end if; execute t;
  end loop;
end $m$;
