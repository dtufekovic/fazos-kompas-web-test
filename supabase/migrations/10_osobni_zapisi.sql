-- osobni zapisi (motivacijska pisma, plan napretka): vidi ih i mijenja samo vlasnik
do $m$
declare s text; t text;
begin
  s := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure);
  t := replace(s, $a$c in ('aichats', 'aiinterviews', 'cvversions') then return$a$, $a$c in ('aichats', 'aiinterviews', 'cvversions', 'privatno') then return$a$);
  if t = s then raise exception 'see: mjesto nije pronađeno'; end if; execute t;
  s := pg_get_functiondef('app.allow(jsonb,text,text,text,jsonb,jsonb)'::regprocedure);
  t := replace(s, $a$c in ('cvversions', 'aiinterviews', 'aichats', 'bookings')$a$, $a$c in ('cvversions', 'aiinterviews', 'aichats', 'bookings', 'privatno')$a$);
  if t = s then raise exception 'allow (brisanje): mjesto nije pronađeno'; end if; s := t;
  t := replace(s, $a$c in ('aichats', 'aiinterviews', 'cvversions') then$a$, $a$c in ('aichats', 'aiinterviews', 'cvversions', 'privatno') then$a$);
  if t = s then raise exception 'allow (upis): mjesto nije pronađeno'; end if; execute t;
end $m$;
