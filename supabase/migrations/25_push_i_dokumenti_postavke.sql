-- slanje obavijesti preko poslužiteljske funkcije i privatni spremnik za dokumente
create extension if not exists pg_net;
insert into app.setup (k, v) values ('push_url', 'https://dlvwxjpiktgpilwauapi.supabase.co/functions/v1/api') on conflict (k) do update set v = excluded.v;
insert into storage.buckets (id, name, public, file_size_limit) values ('dokumenti', 'dokumenti', false, 15728640) on conflict (id) do nothing;
create policy dok_citaj on storage.objects for select to authenticated using (bucket_id = 'dokumenti' and public.kompas_dok(name));
create policy dok_dodaj on storage.objects for insert to authenticated with check (bucket_id = 'dokumenti' and public.kompas_admin());
create policy dok_brisi on storage.objects for delete to authenticated using (bucket_id = 'dokumenti' and public.kompas_admin());
