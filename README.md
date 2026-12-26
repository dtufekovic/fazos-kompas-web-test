# FAZOS KOMPAS

Karijerna platforma i stručna praksa Fakulteta agrobiotehničkih znanosti Osijek.

- `public/` je cijela stranica: čisti HTML, CSS i JavaScript, bez izgradnje.
- `supabase/migrations/` su tablica, pravila pristupa i funkcije baze. Baza sama odlučuje što tko vidi i mijenja.
- `supabase/functions/api/` je poslužiteljska funkcija: registracija, prijava Googleom, brisanje računa, nova lozinka i AI.
- `api/logo.js` na Vercelu dohvaća znak tvrtke prema njezinoj web adresi.

## Prvi administrator

U tablicu `app.setup` upišite red `admin_code` sa SHA-256 sažetkom jednokratnog koda. Kod vrijedi za jednu registraciju u ulozi Administrator. Sljedeće administratore postavlja prvi administrator u Upravljanje sustavom, Korisnici.

## Poslodavci

Poslodavac se može registrirati samo jednokratnim kodom. Izdaje ga administrator u Upravljanje sustavom, Poslodavci. Kod provjerava baza.

## Prijava Googleom

Gumb se pojavi sam kad se u Supabase, Authentication, Providers uključi Google (Client ID i Client Secret iz Google Cloud konzole). U Authentication, URL Configuration upišite adresu stranice. Ključ se ne sprema u ovaj repozitorij.

## AI

AI alati rade kad se u Supabase, Edge Functions, Secrets doda `ANTHROPIC_API_KEY`. Neobavezna varijabla `AI_MODEL` mijenja model.

## Osobni podaci

U ovaj repozitorij ne stavljajte prijave studenata, potpisane uputnice ni ključeve.
