-- poslodavci se registriraju samo kodom koji izda administrator
do $mig$
declare f text;
begin
  f := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  if position('elsif c = ''audit'' then return case when adm then d end;' in f) = 0 then raise exception 'app.see'; end if;
  execute replace(f, 'elsif c = ''audit'' then return case when adm then d end;', 'elsif c in (''audit'', ''invites'') then return case when adm then d end;');
  f := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  if position('  if r = ''employer'' then
    e := ''e''' in f) = 0 then raise exception 'public.kompas_register'; end if;
  execute replace(f, '  if r = ''employer'' then
    e := ''e''', '  if r = ''employer'' then
    -- samo s važećim, neiskorištenim kodom koji je izdao administrator
    update app.docs set data = (data - ''email'') || jsonb_build_object(''userId'', uid::text, ''used'', app.ms()), at = clock_timestamp() where col = ''invites'' and not gone and coalesce(data->>''userId'', '''') = '''' and length(regexp_replace(coalesce(p->>''code'', ''''), ''[^A-Za-z0-9]'', '''', ''g'')) >= 12
      and regexp_replace(upper(data->>''code''), ''[^A-Z0-9]'', '''', ''g'') = regexp_replace(upper(p->>''code''), ''[^A-Z0-9]'', '''', ''g'') and case when col = ''invites'' then (data->>''exp'')::numeric > app.ms() else false end returning id into k;
    if k is null then perform app.deny(''Kod za registraciju nije ispravan, istekao je ili je već iskorišten. Zatražite novi od administratora.''); end if;
    e := ''e''');
end $mig$;
