-- Lista čekanja u prijavnom obrascu: student se upiše na popunjen početak, a kad se mjesto oslobodi, dobije obavijest.
-- Mjesto se ne rezervira automatski: dobiva ga tko prvi pošalje ili promijeni prijavu.
--   cekanje: { userId, e, l, slot, start, end, visits, term, at, n: zadnja obavijest }

create function app.prk_otvoreno(x jsonb) returns boolean language sql stable set search_path = '' as $$
  select coalesce((x->>'open')::boolean, true) and coalesce(x->>'from', '') <= to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD') and (coalesce(x->>'until', '') = '' or x->>'until' >= to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD')) $$;

create function app.cek_provjeri(es text[]) returns void language plpgsql volatile security definer set search_path = '' as $$
declare x jsonb := app.doc('settings', 'praksa'); o jsonb := x->'obr'->(x->>'term'); r record; pe jsonb; dd date[]; ce int; cl int; ja text; n int := coalesce(nullif(x->>'days', '')::int, 12);
begin
  if o is null or not app.prk_otvoreno(x) then return; end if;
  for r in select id, data d from app.docs where col = 'cekanje' and not gone and data->>'term' = x->>'term' and data->>'start' > to_char(now() at time zone 'Europe/Zagreb', 'YYYY-MM-DD') and (es is null or data->>'e' = any (es)) and coalesce((data->>'n')::bigint, 0) < app.ms() - 3600000 order by data->>'at' loop
    pe := coalesce(o->'e'->(r.d->>'e'), '{}'); continue when coalesce((pe->>'x')::boolean, false);
    dd := app.obr_dani((r.d->>'start')::date, n, app.dani_u(r.d->>'visits'), o); ce := coalesce(nullif(pe->>'n', ''), nullif(o->>'n', ''))::int; cl := nullif(pe->'l'->>(r.d->>'l'), '')::int;
    continue when cardinality(dd) < n or to_char(dd[n], 'YYYY-MM-DD') > least(o->>'z', coalesce(nullif(pe->>'z', ''), o->>'z'));
    select id into ja from app.docs where col = 'praksa' and not gone and data->>'userId' = r.d->>'userId' and data->>'term' = r.d->>'term' and coalesce(data->>'status', 'sent') = 'sent' limit 1;
    continue when app.obr_ima(r.d->>'e', null, dd, coalesce(ja, '')) >= ce or app.obr_ima(r.d->>'e', r.d->>'l', dd, coalesce(ja, '')) >= cl;
    update app.docs set data = data || jsonb_build_object('n', app.ms()), at = clock_timestamp() where col = 'cekanje' and id = r.id;
    perform app.javi(r.d->>'userId', 'Oslobodilo se mjesto: ' || (r.d->>'e') || ', ' || (r.d->>'l') || ', početak ' || to_char((r.d->>'start')::date, 'DD.MM.YYYY.') || ' Dobiva ga tko se prvi prijavi.');
  end loop;
end $$;

create function app.cek_trag() returns trigger language plpgsql security definer set search_path = '' as $$
declare es text[]; u text := new.data->>'userId';
begin
  if new.col = 'settings' then
    if tg_op = 'UPDATE' and (new.data->'obr' is distinct from old.data->'obr' or new.data->'open' is distinct from old.data->'open') and exists (select 1 from app.docs where col = 'cekanje' and not gone) then perform app.cek_provjeri(null); end if; return null;
  end if;
  -- tko je dobio termin koji čeka, ili je raspoređen, više nije na listi
  if u is not null and not new.gone then
    update app.docs set gone = true, at = clock_timestamp() where col = 'cekanje' and not gone and data->>'userId' = u and data->>'term' = new.data->>'term' and (coalesce(new.data->>'status', 'sent') <> 'sent'
      or data->>'slot' = new.data #>> '{choices,0,slots,0}' and data->>'e' = new.data #>> '{choices,0,e}' and data->>'l' = new.data #>> '{choices,0,l}');
  end if;
  if tg_op = 'INSERT' or not exists (select 1 from app.docs where col = 'cekanje' and not gone) then return null; end if;
  -- oslobođeni dani: ono što je prijava prije zauzimala, a sada više ne
  select array_agg(distinct q.e) into es from (select * from app.obr_red(case when old.gone then '{}'::jsonb else old.data end) except select * from app.obr_red(case when new.gone then '{"status":"x"}'::jsonb else new.data end)) q;
  if es is not null then perform app.cek_provjeri(es); end if; return null;
end $$;
create trigger cek_trag after insert or update on app.docs for each row when (new.col = 'praksa' or new.col = 'settings' and new.id = 'praksa') execute function app.cek_trag();

create function public.kompas_cekaj(op text, d jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare me jsonb := app.who(); u text := me->>'id'; x jsonb := app.doc('settings', 'praksa'); t text := x->>'term'; i text; ja text; r jsonb; m text; sl text := d->>'slot';
begin
  if me is null or me ? 'stop' or me->>'role' not in ('student', 'alumni') then perform app.deny('Nemate dopuštenje za ovu promjenu.'); end if;
  i := 'c-' || md5(concat_ws('|', u, t, d->>'e', d->>'l', sl));
  if op = 'del' then update app.docs set gone = true, at = clock_timestamp() where col = 'cekanje' and data->>'userId' = u and id = coalesce(d->>'id', i); return; end if;
  if op <> 'add' or x->'obr'->t is null or not app.prk_otvoreno(x) then perform app.deny('Prijave za praksu su zatvorene.'); end if;
  if coalesce(sl, '') !~ '^a:(\d{4}-\d\d-\d\d):([0-6]+)$' then perform app.deny('Taj termin više nije u ponudi. Odaberite drugi.'); end if;
  if (select count(*) from app.docs where col = 'cekanje' and not gone and data->>'userId' = u and data->>'term' = t and id <> i) >= 5 then perform app.deny('Na čekanju možete imati najviše pet termina.'); end if;
  if exists (select 1 from app.docs where col = 'praksa' and not gone and data->>'userId' = u and data->>'term' = t and coalesce(data->>'status', 'sent') <> 'sent') then perform app.deny('Već ste raspoređeni na praksu.'); end if;
  select id into ja from app.docs where col = 'praksa' and not gone and data->>'userId' = u and data->>'term' = t limit 1;
  -- ista provjera kao pri prijavi: na čekanje se može samo za termin koji postoji, a popunjen je
  begin r := app.obr_uzmi(t, d->>'e', d->>'l', sl, jsonb_build_object('program', d->'program', 'mode', d->'mode', 'year', d->'year'), coalesce(ja, ''));
  exception when others then get stacked diagnostics m = message_text; if m not like 'Taj je termin popunjen%' then raise; end if; end;
  if r is not null then perform app.deny('Ovaj termin ima slobodno mjesto. Odaberite ga u obrascu.'); end if;
  insert into app.docs (col, id, data) values ('cekanje', i, jsonb_build_object('userId', u, 'e', d->'e', 'l', d->'l', 'slot', sl, 'start', substr(sl, 3, 10), 'visits', app.dani_t(array(select k::int from regexp_split_to_table(substr(sl, 14), '') k)), 'term', t, 'at', app.ms()))
    on conflict (col, id) do update set data = excluded.data, gone = false, at = clock_timestamp();
end $$;

do $m$
declare s text := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure); t text;
begin
  t := replace(s, $a$    -- uvezenu prijavu student prije odobrenja vidi$a$, $b$    if c = 'cekanje' and own then return d; end if;
    -- uvezenu prijavu student prije odobrenja vidi$b$); if t = s then raise exception 'see: mjesto nije pronađeno (1)'; end if; s := t;
  t := replace(s, $a$  elsif c = 'interventions' then$a$, $b$  elsif c = 'cekanje' then return case when adm or own then d end;
  elsif c = 'interventions' then$b$); if t = s then raise exception 'see: mjesto nije pronađeno (2)'; end if;
  execute t;
end $m$;

do $m$
declare f text;
begin
  foreach f in array array['app.prk_otvoreno(jsonb)', 'app.cek_provjeri(text[])', 'app.cek_trag()', 'public.kompas_cekaj(text,jsonb)'] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  grant execute on function public.kompas_cekaj(text, jsonb) to authenticated;
end $m$;
