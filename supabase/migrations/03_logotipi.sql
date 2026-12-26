create or replace function public.kompas_img(path text) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who();
begin
  if not coalesce((me->>'approved')::boolean, false) then return false; end if;
  if split_part(path, '/', 1) = me->>'id' or me->>'role' = 'admin' then return true; end if;
  if exists (select 1 from app.docs d where d.col = 'settings' and d.id = 'praksa' and not d.gone and d.data->'employers' @> jsonb_build_array(jsonb_build_object('logo', path))) then return true; end if;
  return exists (select 1 from app.docs d where d.col in ('users', 'employers', 'posts', 'messages', 'logs') and not d.gone and (d.data->>'photo' = path or d.data->>'logo' = path or d.data->>'img' = path or d.data->'photos' ? path) and app.see(me, d.col, d.id, d.data) is not null);
end $$;
