# FAZOS KOMPAS

Karijerna platforma i stručna praksa Fakulteta agrobiotehničkih znanosti Osijek.

- `public/` je cijela stranica: čisti HTML, CSS i JavaScript, bez izgradnje.
- `supabase/migrations/` su tablica, pravila pristupa i funkcije baze. Baza sama odlučuje što tko vidi i mijenja.
- `supabase/functions/api/` je poslužiteljska funkcija: registracija, prijava Googleom, brisanje računa, nova lozinka i AI.
- `api/logo.js` na Vercelu dohvaća znak tvrtke prema njezinoj web adresi.

## Prvi administrator

U tablicu `app.setup` upišite red `admin_code` sa SHA-256 sažetkom jednokratnog koda (velika slova, bez crtica i razmaka, bez početka FAZOS). Kod vrijedi za jednu registraciju u ulozi Administrator. Sljedeće administratore postavlja prvi administrator u Upravljanje sustavom, Korisnici.

## Poslodavci

Poslodavac se može registrirati samo jednokratnim kodom. Izdaje ga administrator u Upravljanje sustavom, Poslodavci. Kod provjerava baza.

## Stručna praksa

1. Administrator zada semestar, rok prijava i dane po smjeru (zasebno za zimski i ljetni semestar), zatim generira termine (Stručna praksa, Termini i link).
2. Studenti se prijavljuju preko linka `/praksa` ili `/praksa/<poslodavac>`.
3. Poslodavac odabire studente u svoje termine. Umjesto njega to može i administrator.
4. Administrator objavi raspored. Tek tada studenti vide mjesto, a poslodavci njihov mobitel i mail.
5. Poslodavac upisuje dolaske i potvrđuje odrađenu praksu.

## Prijava Googleom

Gumb se pojavi sam kad se u Supabase, Authentication, Providers uključi Google (Client ID i Client Secret iz Google Cloud konzole). U Authentication, URL Configuration upišite adresu stranice. Ključ se ne sprema u ovaj repozitorij.

## AI

Bez ključa simulatori i generatori rade po pravilima (`public/js/vjezba.js`): banka pitanja po smjeru, ocjena iz odgovora, tekstovi iz životopisa. AI ih preuzima kad se u Supabase, Edge Functions, Secrets doda `ANTHROPIC_API_KEY` i kad korisnik da privolu. Neobavezna varijabla `AI_MODEL` mijenja model.

## Osobni podaci

U ovaj repozitorij ne stavljajte prijave studenata, potpisane uputnice ni ključeve.

## Životopis na engleskom i njemačkom

Stalni dijelovi i stručni pojmovi prevode se iz `public/js/rjecnik.js` (hrvatski | engleski | njemački, oblik `a/b` za muški i ženski rod). Slobodan tekst je prijedlog (AI ili prevoditelj u pregledniku) koji korisnik mora potvrditi prije preuzimanja (`public/js/prijevod.js`).

## Ovlasti i obavijesti

- `public/js/ovlasti.js`: upravljanje računom (podaci, e-mail za prijavu, blokada), privremena lozinka koju osoba mora zamijeniti, suradnik administratora, zamjena mentora i preuzimanje uputnica.
- `public/js/objave.js`: obavijesti fakulteta (administrator, odabrana skupina) i mentora (samo njegovi studenti), s plakatom, PDF-om i brojem pročitanih.
- Izdane uputnice i PDF prilozi stoje u privatnim spremnicima `uputnice` i `prilozi`. Preuzimaju se samo preko funkcije `api`, nakon provjere prava u bazi.


## Dnevnici iz Worda, podsjetnici i zaključivanje

- `public/js/dnevnici.js`: uvoz ispunjenih obrazaca dnevnika (ZIP, .docx ili PDF s tekstom). Dokumenti se čitaju u pregledniku administratora. Student bez računa vodi se pod oznakom `p-<prijava>`, a dnevnik postaje njegov čim se prijava poveže s računom (okidač `prk_vlasnik`).
- `public/js/podsjetnici.js`: tko kasni i podsjetnici jednim dodirom (`kompas_podsjeti`), zatim uvjeti za završetak, popis za evidenciju i novi semestar.
- `public/js/arhiva.js`: arhiva dnevnika po akademskoj godini i semestru za mentora (svoji studenti), prodekana i administratora (svi). Dnevnik ulazi u arhivu kad je praksa završena ili kad se otvori novi semestar, a nijedan zapis ne čeka pregled. Odobrene zapise završene prakse baza zaključava (`app.arhiva`), a samo ih administrator može vratiti na ispravak. Za semestar se preuzima ZIP s PDF-ovima i popis u Excelu.
- `public/js/dokumenti.js`: pravilnici, upute i obrasci u privatnom spremniku `dokumenti`. Vidi ih samo uloga kojoj su namijenjeni.
- `public/js/kopija.js`: vraćanje iz sigurnosne kopije (`kompas_vrati`), samo glavni administrator.
- `public/js/push.js` i `public/sw.js`: obavijesti na uređaju kad je aplikacija zatvorena. Baza nakon svake nove obavijesti zove funkciju `api` (`pg_net`), a ona šalje šifriranu poruku (`push.ts`). Ključ poslužitelja nastaje sam pri prvoj upotrebi i ostaje u tablici `app.setup`.
- `public/js/push.js` sadrži i broj mobitela: obavezan je pri registraciji, a brojeve i e-mailove svih korisnika vidi samo administrator.

## Ocjenjivanje i vrednovanje (samo u demu)

Prijedlog modula za nastavnike nalazi se na `/demo` i radi samo s izmišljenim podacima. Ulaz traži šifru; u kodu je samo njezin sažetak, a datoteke `public/js/ocjene*.js` učitavaju se tek nakon ispravne šifre. Šifra odvaja modul od ostatka dema, ali nije zaštita podataka jer je kod javan, pa se u demo ne smiju učitavati stvarni popisi studenata. Uneseno ostaje u kartici preglednika i ne šalje se na poslužitelj.

- `public/js/ocjene-racun.js`: bodovanje po prijedlogu Pravilnika, kalendar i raspodjela sati, bez ovisnosti o zaslonu
- `public/js/ocjene.js`, `ocjene-bodovi.js`, `ocjene-izvj.js`: kolegiji, dolasci, bodovi, izvještaji, pravila
- `public/js/ocjene-uvoz.js`: čitanje izvedbenog plana, rasporeda, nastavnog kalendara i popisa studenata
- `public/js/ocjene-osoblje.js`: nastavnici po smjerovima, tko kasni s upisom i opomene prodekana
- `public/js/ocjene-prijava.js`: registracija nastavnika službenim e-mailom i odobravanje
- `public/js/ocjene-qr.js`, `public/js/dolazak.js`: QR prijava dolaska. Kod vrijedi za jedan termin i samo dok je prijava otvorena. U demu poruke idu izravno između mobitela i zaslona nastavnika (Supabase Realtime, bez spremanja), a mobitel šalje samo sažetak imena i JMBAG-a.
- `public/js/ocjene-demo.js`: izmišljeni nastavnici, studenti i kolegiji

Istom šifrom u demu su zaštićene uloge administratora i prodekana. Administrator, prodekan i mentor imaju dva odvojena područja rada, Praksa i karijere te Ocjenjivanje i vrednovanje, a prebacuju se preko profila.

Prava aplikacija te datoteke ne učitava i modul nema tablica u bazi.
