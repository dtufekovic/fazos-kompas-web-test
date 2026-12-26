-- slike: privatni spremnik; sliku vidi samo tko vidi zapis u kojem je
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('slike', 'slike', false, 5242880, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create table app.ai_use (uid uuid not null, day date not null default current_date, n int not null default 0, primary key (uid, day));
alter table app.ai_use enable row level security;
create function public.kompas_ai() returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare k int;
begin
  if not public.kompas_ok() then return false; end if;
  insert into app.ai_use as a (uid, n) values ((select auth.uid()), 1) on conflict (uid, day) do update set n = a.n + 1 returning a.n into k;
  return k <= 60;
end $$;
create function public.kompas_admin() returns boolean language sql stable security definer set search_path = '' as $$ select coalesce((app.who()->>'approved')::boolean and app.who()->>'role' = 'admin', false) $$;
create function public.kompas_can_register() returns boolean language sql stable security definer set search_path = '' as $$
  select (select count(*) from app.docs where col = 'users' and not gone and not coalesce((data->>'approved')::boolean, false)) < 500 and (select count(*) from app.docs where col = 'users' and at > now() - interval '10 minutes') < 120 $$;
create function public.kompas_img(path text) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare me jsonb := app.who();
begin
  if not coalesce((me->>'approved')::boolean, false) then return false; end if;
  if split_part(path, '/', 1) = me->>'id' or me->>'role' = 'admin' then return true; end if;
  return exists (select 1 from app.docs d where d.col in ('users', 'posts', 'messages', 'logs') and not d.gone and (d.data->>'photo' = path or d.data->>'img' = path or d.data->'photos' ? path) and app.see(me, d.col, d.id, d.data) is not null);
end $$;
revoke all on table app.ai_use from public, anon, authenticated;
revoke all on function public.kompas_img(text), public.kompas_ai(), public.kompas_admin(), public.kompas_can_register() from public, anon, authenticated;
grant execute on function public.kompas_img(text), public.kompas_ai(), public.kompas_admin() to authenticated;
grant execute on function public.kompas_can_register() to service_role;
create policy slike_citaj on storage.objects for select to authenticated using (bucket_id = 'slike' and public.kompas_img(name));
create policy slike_dodaj on storage.objects for insert to authenticated with check (bucket_id = 'slike' and public.kompas_ok() and split_part(name, '/', 1) = (select auth.uid())::text);
create policy slike_brisi on storage.objects for delete to authenticated using (bucket_id = 'slike' and split_part(name, '/', 1) = (select auth.uid())::text);
