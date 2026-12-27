-- dobrodošlica koju poslužitelj šalje sam kad je student automatski odobren; poziva je samo poslužiteljska funkcija
create function public.kompas_welcome(uid uuid, done boolean default false) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare u jsonb := app.doc('users', uid::text); x jsonb;
begin
  if u is null or not coalesce((u->>'approved')::boolean, false) or u ? 'mailed' then return null; end if;
  if done then
    update app.docs set data = data || jsonb_build_object('mailed', app.ms()), at = clock_timestamp() where col = 'users' and id = uid::text;
    insert into app.docs (col, id, data) values ('audit', replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'who', '', 'name', 'Sustav', 'what', 'Poslana dobrodošlica: ' || coalesce(u->>'name', ''), 'status', 'Uspješno'));
    return 'true';
  end if;
  select data into x from app.docs where col = 'praksa' and not gone and data->>'userId' = uid::text and coalesce(data->>'place', '') <> '' and coalesce(data->>'status', 'sent') <> 'sent' limit 1;
  return jsonb_build_object('role', u->>'role', 'name', u->>'name', 'own', app.doc('settings', 'posta')->(u->>'role'), 'place', coalesce(x->>'place', ''), 'loc', coalesce(x->>'loc', ''), 'start', coalesce(x->>'start', ''));
end $$;
revoke all on function public.kompas_welcome(uuid, boolean) from public, anon, authenticated;
grant execute on function public.kompas_welcome(uuid, boolean) to service_role;
