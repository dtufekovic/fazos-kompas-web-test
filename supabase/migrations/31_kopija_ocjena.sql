-- Vraćanje kolegija, studenata, dolazaka i ocjena iz sigurnosne kopije: samo zapisi kojih više nema.
-- Postojeće ocjene nikad se ne prepisuju, a svaki vraćeni upis ostavlja trag da je došao iz kopije.
create function public.ocj_vrati(l jsonb, dan text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare me jsonb := ocj.who(); p jsonb; c text; i text; d jsonb; k jsonb; x text; f text; ok boolean; a int := 0; s int := 0; red text[] := array['post', 'oso', 'stu', 'kol', 'upi'];
begin
  if me->>'role' is distinct from 'admin' or not public.kompas_chief() then perform app.deny('Kopiju može vratiti samo glavni administrator.'); end if;
  if jsonb_typeof(l) is distinct from 'array' or jsonb_array_length(l) > 500 then perform app.deny('Kopija nije ispravna.'); end if;
  perform set_config('ocj.selidba', '1', true);
  for p in select v from jsonb_array_elements(l) v order by array_position(red, v->>'c') loop
    c := p->>'c'; i := p->>'i'; d := p->'d'; ok := coalesce(c = any (red), false) and coalesce(i, '') ~ '^[A-Za-z0-9_.:-]{1,160}$' and jsonb_typeof(d) = 'object' and octet_length(d::text) <= 250000 and ocj.doc(c, i) is null;
    if ok then
      d := d - 'id'; k := null;
      if c = 'oso' then
        ok := coalesce(d->>'role', '') in ('nast', 'admin', 'dekan') and length(btrim(coalesce(d->>'name', ''))) >= 3;
        if app.doc('users', d->>'uid') is null or exists (select 1 from ocj.docs o where o.col = 'oso' and not o.gone and o.data->>'uid' = d->>'uid') then d := d - 'uid' - 'acc'; end if;
      elsif c = 'stu' then ok := coalesce(d->>'last', '') <> '';
      elsif c = 'kol' then ok := d ? 'ses' is false or jsonb_typeof(d->'ses') = 'array';
      elsif c = 'upi' then
        k := ocj.doc('kol', d->>'k'); ok := k is not null and ocj.doc('stu', d->>'j') is not null and i = concat(d->>'k', '_', d->>'j');
        foreach f in array array['a', 'v', 's', 'd'] loop ok := ok and ocj.ocjena(d->f, 0, 5); end loop;
        foreach f in array array['x', 'y'] loop ok := ok and ocj.ocjena(d->f, 0, 100); end loop;
        foreach f in array array['p', 'pp'] loop if jsonb_typeof(d->f) = 'array' then ok := ok and not exists (select 1 from jsonb_array_elements(d->f) e where not ocj.ocjena(e, 0, 5)); end if; end loop;
        if jsonb_typeof(d->'z') = 'array' then ok := ok and not exists (select 1 from jsonb_array_elements(d->'z') e where not ocj.ocjena(e->'g', 0, 5)); end if;
      end if;
    end if;
    if not coalesce(ok, false) then s := s + 1; continue; end if;
    insert into ocj.docs (col, id, data) values (c, i, d) on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp(); a := a + 1;
    if c = 'upi' and d - 'k' - 'j' <> '{}' then
      select string_agg(q.t, '; ') into x from ocj.razlika('{}', d, k) q where q.v = 'o';
      insert into ocj.docs (col, id, data) values ('log', 'l' || replace(gen_random_uuid()::text, '-', ''), jsonb_build_object('at', app.ms(), 'by', me->'id', 'k', d->'k', 'j', d->'j', 'v', 'o',
        'what', left('Vraćeno iz sigurnosne kopije' || case when dan ~ '^\d{4}-\d\d-\d\d$' then ' od ' || to_char(dan::date, 'DD.MM.YYYY.') else '' end || ': ' || coalesce(x, 'dolasci'), 300)));
    end if;
  end loop;
  perform set_config('ocj.selidba', '', true);
  return jsonb_build_object('add', a, 'upd', 0, 'skip', s);
end $$;
revoke all on function public.ocj_vrati(jsonb, text) from public, anon;
grant execute on function public.ocj_vrati(jsonb, text) to authenticated;
