-- Nastavnik se zasad registrira bez koda iz e-maila: osobu potvrđuje administrator.
-- Kod se može uključiti kasnije (postavka "kod" u zapisu post/opce), tada se šalje na službenu adresu.
create or replace function public.ocj_kod(u uuid, otisak text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare t jsonb := app.doc('users', u::text); z ocj.kod;
begin
  if t->>'role' is distinct from 'nastavnik' or t->>'verified' = lower(t->>'email') then return null; end if;
  if not coalesce((ocj.doc('post', 'opce')->>'kod')::boolean, false) then
    insert into ocj.kod (uid, h, exp) values (u::text, '', now()) on conflict (uid) do nothing;
    if found then perform ocj.javi_adm('Nova registracija nastavnika: ' || left(t->>'name', 80)); end if; return null;
  end if;
  select * into z from ocj.kod where uid = u::text; if z.slano >= 6 and z.exp > now() - interval '12 hours' then perform app.deny('Previše poslanih kodova. Pokušajte sutra ili se javite administratoru.'); end if;
  insert into ocj.kod (uid, h, exp) values (u::text, otisak, now() + interval '30 minutes') on conflict (uid) do update set h = excluded.h, exp = excluded.exp, n = 0, slano = case when z.exp < now() - interval '12 hours' then 1 else ocj.kod.slano + 1 end;
  update app.docs set data = data || '{"kod": true}', at = clock_timestamp() where col = 'users' and id = u::text;
  return t->>'email';
end $$;
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('public.ocj_pull(timestamptz)'::regprocedure);
  t := replace(s, '''at'', x.data->''at'',', '''at'', x.data->''at'', ''kod'', x.data->''kod'','); if t = s then raise exception 'pull: mjesto nije pronađeno'; end if; execute t;
end $m$;
