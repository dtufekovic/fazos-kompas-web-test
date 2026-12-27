-- diplomski: Stručna praksa II-I (zimski) i II-II (ljetni); prijašnji naziv ostaje u course0
update app.docs set data = data || jsonb_build_object('course0', data->'course', 'course', case when data->>'term' ~* 'ljet' then 'STRUČNA PRAKSA (II-II)' else 'STRUČNA PRAKSA (II-I)' end), at = clock_timestamp()
  where col = 'praksa' and not gone and (data->>'program' like 'Diplomski%' or data->>'year' like '2.%') and coalesce(data->>'course', '') not like '%(II-%';
do $m$
declare s text := pg_get_functiondef('app.prk_link(text,text)'::regprocedure); t text;
begin
  t := replace(s, $a$then case when coalesce(x->>'term'$a$, $b$then case when x->>'course' like '%(II-II)%' then 1 when x->>'course' like '%(II-I)%' then 0 when coalesce(x->>'term'$b$);
  if t = s then raise exception 'prk_link: mjesto nije pronađeno'; end if; execute t;
end $m$;
