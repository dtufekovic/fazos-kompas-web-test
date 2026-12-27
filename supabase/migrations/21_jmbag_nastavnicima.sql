-- JMBAG je identifikacijski broj studenta na fakultetu: vide ga mentor (za svoje studente) i prodekan
do $m$
declare s text; t text; p text[]; prs text[][] := array[
  ['''userId'', ''at'', ''email'', ''contact'', ''contactMail'')', '''userId'', ''at'', ''jmbag'', ''email'', ''contact'', ''contactMail'')'],
  ['''userId'', ''at'')) end;', '''userId'', ''at'', ''jmbag'')) end;'],
  ['jsonb_build_object(''email'', d->''email'', ''year'', d->''year''));', 'jsonb_build_object(''email'', d->''email'', ''year'', d->''year'', ''jmbag'', d->''jmbag''));']];
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  foreach p slice 1 in array prs loop t := replace(s, p[1], p[2]); if t = s then raise exception 'see: % nije pronađeno', left(p[1], 80); end if; s := t; end loop; execute s;
end $m$;
