-- fotografija koju je administrator pripremio postavlja se čim se nastavnik registrira pod tim imenom
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('public.kompas_register(uuid,jsonb)'::regprocedure);
  t := replace(s, '  insert into app.docs (col, id, data) values (''users'', uid::text, d);', '  if r = ''mentor'' then
    select d || jsonb_build_object(''photo'', v.data->''photo'') into d from (select (select i.data from app.docs i where i.col = ''invites'' and not i.gone and i.data->>''kind'' = ''profil'' and coalesce(i.data->>''photo'', '''') <> ''''
      and regexp_split_to_array(i.data->>''b'', ''\s+'') <@ regexp_split_to_array(translate(lower(trim(p->>''name'')), ''čćžšđ'', ''cczsd''), ''\s+'') order by i.id limit 1) as data) v where v.data is not null;
    d := coalesce(d, (p - ''code'' - ''company'' - ''password'' - ''dean'') || jsonb_build_object(''approved'', a, ''at'', app.ms(), ''open'', true));
  end if;
  insert into app.docs (col, id, data) values (''users'', uid::text, d);');
  if t = s then raise exception 'register: mjesto nije pronađeno'; end if; execute t;
end $m$;
