# FAZOS KOMPAS

Karijerna platforma i stručna praksa Fakulteta agrobiotehničkih znanosti Osijek.

- `public/` je cijela stranica: čisti HTML, CSS i JavaScript, bez izgradnje.
- `supabase/migrations/` su tablica, pravila pristupa i funkcije baze. Baza sama odlučuje što tko vidi i mijenja.
- `supabase/functions/api/` je poslužiteljska funkcija: registracija, brisanje računa, nova lozinka i AI.

## Prvi administrator

U tablicu `app.setup` upišite red `admin_code` sa SHA-256 sažetkom jednokratnog koda. Kod vrijedi za jednu registraciju u ulozi Administrator. Sljedeće administratore postavlja prvi administrator u Upravljanje sustavom, Korisnici.

## AI

AI alati rade kad se u Supabase, Edge Functions, Secrets doda `ANTHROPIC_API_KEY`. Neobavezna varijabla `AI_MODEL` mijenja model.

## Osobni podaci

U ovaj repozitorij ne stavljajte prijave studenata, potpisane uputnice ni ključeve.
