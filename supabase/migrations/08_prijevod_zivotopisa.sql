-- radni prijevodi životopisa ostaju samo vlasniku i administratoru
do $m$
declare s text := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure); t text;
begin
  t := replace(s, $a$return ((d - 'blocked' - 'owner') #-$a$, $a$return ((d - 'blocked' - 'owner' - 'cvTr') #-$a$);
  if t = s then raise exception 'prvi dio nije pronađen'; end if; s := t;
  t := replace(s, $a$x := ((d - 'blocked' - 'shield' - 'owner' - 'cvAnalysis' - 'jmbag') #-$a$, $a$x := ((d - 'blocked' - 'shield' - 'owner' - 'cvAnalysis' - 'cvTr' - 'jmbag') #-$a$);
  if t = s then raise exception 'drugi dio nije pronađen'; end if;
  execute t;
end $m$;
