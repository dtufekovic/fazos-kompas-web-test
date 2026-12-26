-- privatni spremnik za potpis koordinatora i vlastiti predložak uputnice; bez pravila pristupa, čita ga samo poslužiteljska funkcija za administratore
insert into storage.buckets (id, name, public, file_size_limit) values ('predlosci', 'predlosci', false, 3500000) on conflict (id) do nothing;
