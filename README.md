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

1. Administrator za zimski ili ljetni semestar upiše pravila i pusti prijavni obrazac (Stručna praksa, Prijavni obrazac): rok prijava, najraniji početak, krajnji datum, dani bez prakse, najviše studenata po poslodavcu i lokaciji, dani po smjeru.
2. Studenti se prijavljuju preko linka `/praksa` ili `/praksa/<poslodavac>`. Obrazac nudi samo početke koji stanu do krajnjeg datuma i imaju slobodno mjesto.
3. Poslodavac odabire studente u svoje termine. Umjesto njega to može i administrator.
4. Administrator objavi raspored. Tek tada studenti vide mjesto, a poslodavci njihov mobitel i mail.
5. Poslodavac upisuje dolaske i potvrđuje odrađenu praksu.

## Prijavni obrazac

Pravila stoje u `settings/praksa`, polje `obr`, zasebno za svaki semestar. Moguće početke računa `public/js/obrazac.js`, a isti izračun ponavlja baza (migracija 30: `app.obr_poceci`, `app.obr_uzmi`) kad student pošalje prijavu. Ograničenje se broji po danima: ni jednog dana kod poslodavca (ili na lokaciji) ne može biti više studenata od dopuštenog, a broje se raspored, prihvaćeni termini i rezervacije iz prijava. Provjera i rezervacija idu pod istim zaključavanjem, pa istodobne prijave ne mogu zauzeti isto mjesto. Studenti dobivaju samo zbroj po terminima, bez imena (`kompas_zauzece`). Ručno upisani termini (Termini i link) i dalje rade, kao posebni termini izvan pravila ili u semestru bez pravila.

Lista čekanja (migracija 33, zbirka `cekanje`, `kompas_cekaj`): student se na popunjen početak može staviti na čekanje, najviše pet po semestru. Kad se mjesto oslobodi ili administrator poveća ograničenje, okidač `cek_trag` šalje obavijest svima koji čekaju. Mjesto se ne čuva, dobiva ga tko se prvi prijavi. Zapis nestaje sam kad student dobije to mjesto ili bude raspoređen. Administrator uz poslodavca vidi koliko ih čeka.

## Videorazgovori

Poveznicu za online razgovor izradi poslodavac na Google Meetu i zalijepi je pri pozivu ili kasnije u Video razgovoru (`callLink` u `public/js/views-cand.js`). Prihvaća se i druga https poveznica, npr. Teams ili Zoom. Aplikacija sama ne izrađuje sobe.

## Zamjena dana prakse

`public/js/zamjene.js` i migracija 32 (`kompas_zamjena`). Student prijavi dane na koje ne može doći, aplikacija predloži zamjenske dane do krajnjeg datuma semestra (bez pravila semestra: najviše 60 dana nakon završetka), a odlučuje poslodavac ili administrator. Oni zamjenu mogu i sami upisati. U prijavi stoji `zah` (zahtjev i odluka) i `pom` (`z0` prvotni završetak, `out` izostavljeni, `in` zamjenski dani), a `end` je uvijek zadnji dan prakse. Dani s potvrđenim dolaskom ne mogu se maknuti. Dane jednako računaju `datesOf` u pregledniku i `app.prk_dani` u bazi. Kod nove raspodjele stare se zamjene brišu. U poruku se ne upisuju zdravstveni podaci.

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
- `public/js/kopija.js`: vraćanje iz sigurnosne kopije (`kompas_vrati`), samo glavni administrator. Kopija glavnog administratora sadrži i kolegije, termine, dolaske i ocjene, a vraća ih `ocj_vrati` (migracija 31): dodaje samo zapise kojih više nema, postojeće ocjene ne mijenja i svako vraćanje upisuje u trag. Ako je zadnja kopija starija od 7 dana, na početnoj stranici stoji podsjetnik.
- `public/js/uvozi.js`: Uvoz podataka, jedno mjesto za sve uvoze iz oba područja. Datoteka se prepoznaje po sadržaju u pregledniku (`uvKind`), a čitanje, pregled i spremanje rade postojeći moduli (`uvoz.js`, `dnevnici.js`, `kopija.js`, `ocjene-uvoz.js`).
- `public/js/push.js` i `public/sw.js`: obavijesti na uređaju kad je aplikacija zatvorena. Baza nakon svake nove obavijesti zove funkciju `api` (`pg_net`), a ona šalje šifriranu poruku (`push.ts`). Ključ poslužitelja nastaje sam pri prvoj upotrebi i ostaje u tablici `app.setup`.
- `public/js/push.js` sadrži i broj mobitela: obavezan je pri registraciji, a brojeve i e-mailove svih korisnika vidi samo administrator.

## Ocjenjivanje i vrednovanje

Modul za nastavnike ima zaseban ulaz na dnu početne stranice i zasebno područje na profilu administratora i prodekana. Studenti u njega nemaju pristup. Podaci stoje u nedostupnoj shemi `ocj` (migracija 27), a do njih se dolazi samo preko funkcija `ocj_*` koje provjeravaju svaki upis.

Trag promjena (migracija 29): ocjene, izostanke, odobrenja, zaključavanje, termine s upisanim dolascima i pravila bodovanja zapisuje okidač `ocj.trag` u istoj transakciji, pa zapis nastaje i kod izravnog poziva. Zapisi se ne mogu mijenjati ni brisati (`ocj.trag_cuvaj`). Ostale radnje (uvozi, nastavnici, registracije) i dalje bilježi stranica.

- **Nastavnik** se registrira službenom adresom i lozinkom, bez Googlea. Pristup odobrava administrator i povezuje ga s osobom iz izvedbenog plana, a nastavnik tada dobiva potvrdu e-mailom (dok slanje nije uključeno, administrator je šalje iz svoje pošte gotovom porukom). Potvrda adrese kodom postoji, ali je zasad isključena (`kod` u zapisu `post/opce`). Vidi i upisuje samo svoje kolegije; suradnik samo svoju vrstu nastave.
- **Administrator** uvozi plan, kalendar, rasporede i studente, mijenja nastavnike, pravila i rokove. Ocjene ne upisuje.
- **Prodekan za nastavu** vidi sve i šalje opomene. Radnim danom ujutro dobiva obavijest tko od registriranih nastavnika kasni s dolascima (`pg_cron`, `ocj-kasni`).
- **Studenti iz stručne prakse** dobivaju obvezne kolegije prema razini, smjeru, godini i načinu studiranja (`ocj_iz_prakse`). Ponavljanje dodaje samo ono što nedostaje. Neispravan JMBAG dobiva privremenu oznaku `BEZ-…` dok ga administrator ne ispravi (`ocj_jmbag`), a dolasci i ocjene ostaju.
- **QR prijava dolaska** otvara se samo na dan nastave. Student nema račun: skenira kod i upisuje ime, prezime i JMBAG, a podudaranje provjerava baza.

Datoteke: `public/js/ocjene-racun.js` (bodovanje po Pravilniku), `ocjene.js`, `ocjene-bodovi.js`, `ocjene-izvj.js` (ekrani i izvještaji), `ocjene-uvoz.js` (čitanje plana, rasporeda, kalendara i popisa), `ocjene-osoblje.js` (nastavnici, kašnjenja, opomene), `ocjene-prijava.js` (registracije), `ocjene-qr.js` i `dolazak.js` (QR), `ocjene-baza.js` (veza s bazom), `podrucja.js` (dva područja rada).

Isti modul postoji i u demu s izmišljenim podacima (`ocjene-demo.js`), iza šifre. U kodu je samo njezin sažetak. Šifra odvaja modul od ostatka dema, ali nije zaštita podataka, pa se u demo ne učitavaju stvarni popisi. Istom šifrom u demu su zaštićene uloge administratora i prodekana.
