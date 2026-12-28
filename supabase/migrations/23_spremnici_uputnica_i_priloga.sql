-- privatni spremnici bez pravila pristupa: izdane uputnice i PDF prilozi obavijesti; čita ih samo poslužiteljska funkcija nakon provjere prava
insert into storage.buckets (id, name, public, file_size_limit) values ('uputnice', 'uputnice', false, 3500000), ('prilozi', 'prilozi', false, 4500000) on conflict (id) do nothing;
