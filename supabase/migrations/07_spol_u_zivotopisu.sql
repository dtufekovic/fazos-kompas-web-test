-- spol iz životopisa vidi samo vlasnik i administrator (ne poslodavac ni savjetnik)
do $m$
declare s text := pg_get_functiondef('app.see(jsonb,text,text,jsonb)'::regprocedure); t text;
begin
  t := replace(s, $a$#- '{cv,personal,nation}')$a$, $a$#- '{cv,personal,nation}' #- '{cv,personal,sex}')$a$);
  if t = s then raise exception 'prvi dio nije pronađen'; end if; s := t;
  t := replace(s, $a$((d - 'blocked' - 'owner') #- '{cv,personal,address}' #- '{cv,personal,birth}' #- '{cv,personal,zip}')$a$, $a$((d - 'blocked' - 'owner') #- '{cv,personal,address}' #- '{cv,personal,birth}' #- '{cv,personal,zip}' #- '{cv,personal,sex}')$a$);
  if t = s then raise exception 'drugi dio nije pronađen'; end if;
  execute t;
end $m$;
