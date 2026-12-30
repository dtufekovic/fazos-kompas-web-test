'use strict';
/* Stalni popisi: uloge, izbornici, statusi, cjeline životopisa. */

const ROLES = {
  student: { l: 'Student', i: 'cap', d: 'Izgradi profil, pronađi praksu i pripremi se za prvi posao.' },
  employer: { l: 'Poslodavac', i: 'building', d: 'Pronađi talente, upravljaj oglasima i vodi kandidatov put.' },
  mentor: { l: 'Mentor', i: 'book', d: 'Prati stručnu praksu, odobravaj zapise i usmjeravaj studente.' },
  nastavnik: { l: 'Nastavnik', i: 'chart', o: 1, d: '' },
  alumni: { l: 'Alumni', i: 'people', d: 'Razvijaj karijeru, traži posao i podrži nove generacije.' },
  admin: { l: 'Administrator', i: 'gear', d: 'Upravljaj sustavom, privolama i analitikom fakulteta.' },
  advisor: { l: 'Karijerni savjetnik', i: 'target', d: 'Prepoznaj studente kojima treba podrška i predloži intervencije.' }
};
/* prodekan je mentor kojem administrator uključi uvid u sve studente (polje dean) */
const DEAN = 'Prodekan za nastavu', LIM = 'Suradnik administratora', roleL = u => u?.dean ? DEAN : u?.lim && u.role === 'admin' ? LIM : ROLES[u?.role]?.l || '';
const URED = 'Ured za transfer tehnologija i razvoj karijera';
/* pogled: [naziv, ikona] */
const VIEWS = {
  ploca: ['Nadzorna ploča', 'compass'], profil: ['Moj profil', 'user'], cv: ['Moj CV', 'file'], poslovi: ['Preporučeni poslovi', 'briefcase'],
  prijave: ['Moje prijave', 'list'], poslodavci: ['Poslodavci', 'building'], praksa: ['Stručna praksa', 'cap'], dnevnik: ['Dnevnik prakse', 'book'], plan: ['Kako biti konkurentniji', 'target'], pisma: ['Motivacijsko pismo', 'edit'], ai: ['Interview Room', 'robot'],
  razgovori: ['Video razgovor', 'video'], passport: ['Career Passport', 'badge'], dogadaji: ['Speed Dating', 'calendar'], poruke: ['Poruke', 'chat'],
  zajednica: ['Alumni Connect', 'people'], privatnost: ['Privatnost i GDPR', 'lock'], radar: ['FAZOS Talent Radar', 'radar'], pipeline: ['Talent Pipeline', 'target'],
  oglasi: ['Oglasi', 'briefcase'], tvrtka: ['Profil tvrtke', 'building'], analitika: ['Analitika', 'chart'], dnevnici: ['Dnevnici studenata', 'book'], studenti: ['Studenti na praksi', 'people'],
  mentorstva: ['Prakse i mentorstva', 'people'], sustav: ['Upravljanje sustavom', 'gear'], intervencije: ['Intervencije', 'target'], objave: ['Obavijesti', 'bell'], dokumenti: ['Dokumenti', 'file'], arhiva: ['Arhiva dnevnika', 'folder'], uvoz: ['Uvoz podataka', 'upload']
};
const NAV = {
  nastavnik: ['ploca'],
  student: ['ploca', 'praksa', 'poslovi', 'poruke', 'objave', 'dnevnik', 'plan', 'cv', 'pisma', 'prijave', 'profil', 'poslodavci', 'ai', 'razgovori', 'passport', 'mentorstva', 'dogadaji', 'zajednica', 'dokumenti', 'privatnost'],
  alumni: ['ploca', 'poslovi', 'cv', 'poruke', 'objave', 'plan', 'pisma', 'prijave', 'profil', 'poslodavci', 'ai', 'razgovori', 'passport', 'mentorstva', 'dogadaji', 'zajednica', 'dokumenti', 'privatnost'],
  employer: ['ploca', 'praksa', 'radar', 'pipeline', 'poruke', 'objave', 'oglasi', 'razgovori', 'dogadaji', 'tvrtka', 'dokumenti', 'analitika', 'privatnost'],
  mentor: ['ploca', 'studenti', 'dnevnici', 'poruke', 'arhiva', 'objave', 'dokumenti', 'mentorstva', 'zajednica', 'privatnost'],
  admin: ['ploca', 'sustav', 'praksa', 'poruke', 'uvoz', 'objave', 'dnevnici', 'arhiva', 'dokumenti', 'analitika', 'oglasi', 'dogadaji', 'zajednica', 'privatnost'],
  advisor: ['ploca', 'intervencije', 'analitika', 'poruke', 'objave', 'dogadaji', 'dokumenti', 'privatnost']
};
const APP = ['Prijavljen', 'Pregledan', 'U užem izboru', 'Pozvan na intervju', 'Intervju odrađen', 'Ponuda poslana', 'Zaposlen', 'Odbijen'];
const APP_STUDENT = ['Prijava poslana', 'Pregledana', 'U užem izboru', 'Pozvan na intervju', 'Intervju odrađen', 'Ponuda', 'Prihvaćeno', 'Odbijeno'];
const PROGRAMS = ['Agroekonomika', 'Bilinogojstvo', 'Biljna proizvodnja', 'Ishrana bilja i tloznanstvo', 'Zaštita bilja', 'Oplemenjivanje bilja i sjemenarstvo', 'Ekološka poljoprivreda', 'Hortikultura', 'Povrćarstvo i cvjećarstvo', 'Voćarstvo', 'Vinogradarstvo i vinarstvo', 'Mehanizacija', 'Zootehnika', 'Specijalna zootehnika', 'Hranidba domaćih životinja', 'Lovstvo i pčelarstvo', 'Drugi smjer'];
const YEARS = ['1. godina preddiplomskog', '2. godina preddiplomskog', '3. godina preddiplomskog', '1. godina diplomskog', '2. godina diplomskog'];
/* generacije diplomiranja, od tekuće godine do 1990. */
const GENS = Array.from({ length: new Date().getFullYear() - 1989 }, (_, i) => `Alumni ${new Date().getFullYear() - i}.`);
const COUNTIES = ['Osječko-baranjska', 'Vukovarsko-srijemska', 'Brodsko-posavska', 'Požeško-slavonska', 'Virovitičko-podravska', 'Koprivničko-križevačka', 'Bjelovarsko-bilogorska', 'Grad Zagreb', 'Zagrebačka', 'Ostalo'];
const JOBTYPES = ['Posao', 'Praksa', 'Studentski posao', 'Pripravništvo', 'Stipendija', 'Projektni zadatak'];
/* završeno obrazovanje kandidata i najmanje traženo u oglasu */
const DEGL = { bacc: 'Završen preddiplomski (3 godine)', mag: 'Završen diplomski (5 godina)' }, DEGS = { bacc: 'Završen preddiplomski', mag: 'Završen diplomski' }, DEGN = { bacc: 1, mag: 2 };
const JLEVL = { sve: 'Nije uvjet, mogu i studenti', bacc: 'Završen preddiplomski (3 godine)', mag: 'Završen diplomski (5 godina)' }, JLEVS = { sve: 'Mogu i studenti', bacc: 'Dovoljan je preddiplomski', mag: 'Traži se diplomski' };
const SEEK = ['Stalni posao', 'Pripravništvo', 'Studentski posao', 'Praksa'], LOAD = ['Puno radno vrijeme', 'Skraćeno radno vrijeme', 'Uz studij'];
const MODES = ['Na lokaciji', 'Hibridno', 'Na daljinu'];
const FARM = ['Ratarstvo', 'Povrćarstvo', 'Voćarstvo', 'Vinogradarstvo', 'Svinjogojstvo', 'Perad', 'Govedarstvo', 'Mljekarstvo'];
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const LEVELS = ['Osnovna', 'Srednja', 'Napredna', 'Stručna'];
const CONSENTS = [
  ['employers', 'Prikaz profila poslodavcima', 'Bez nje vas Talent Radar ne prikazuje.'],
  ['ai', 'AI analiza', 'Bez nje umjetna inteligencija ne obrađuje vaše podatke. Vježbe i generatori i dalje rade po pravilima.'],
  ['mentor', 'Mentorstvo', 'Mentori vas mogu pronaći i preporučiti.'],
  ['alumni', 'Alumni mreža', 'Objave i komentari u zajednici.'],
  ['events', 'Career Breakpoint događaji', 'Prijave na događaje i speed dating.'],
  ['gps', 'Lokacija pri prijavi dolaska', 'Bilježi se samo pri dolasku i odlasku.'],
  ['photos', 'Fotografije dnevnika prakse', 'Fotografije vide mentor, koordinator prakse, prodekan za nastavu i vi.'],
  ['farm', 'Podaci o OPG-u u Talent Radaru', 'Koriste se samo za filtriranje kandidata.']
];
const CRITERIA = [['exp', 'Stručnost i primjena znanja'], ['ini', 'Inicijativa i samostalnost'], ['res', 'Odgovornost i točnost'], ['com', 'Profesionalna komunikacija'], ['team', 'Timski rad']];

/* Životopis: cjelina -> polja. type: text | area | month | sel */
const T = (k, l, t = 'text', opts) => ({ k, l, t, opts });
const CV = [
  { k: 'personal', l: 'Osobni podaci', one: true, f: [T('first', 'Ime'), T('last', 'Prezime'), T('email', 'E-mail', 'email'), T('phone', 'Telefon', 'tel'), T('address', 'Adresa'), T('city', 'Grad'), T('zip', 'Poštanski broj'), T('country', 'Država'), T('sex', 'Spol (neobavezno)', 'sel', ['Muško', 'Žensko', 'Drugo']), T('birth', 'Datum rođenja', 'date'), T('nation', 'Državljanstvo'), T('linkedin', 'LinkedIn', 'url'), T('web', 'Web stranica', 'url')] },
  { k: 'about', l: 'O meni', one: true, f: [T('summary', 'Profesionalni sažetak', 'area'), T('goal', 'Profesionalni cilj', 'area')] },
  { k: 'work', l: 'Radno iskustvo', f: [T('title', 'Radno mjesto'), T('org', 'Poslodavac'), T('place', 'Mjesto'), T('country', 'Zemlja'), T('from', 'Početak', 'date'), T('to', 'Završetak', 'date'), T('desc', 'Odgovornosti', 'area'), T('wins', 'Ključna postignuća', 'area')] },
  { k: 'edu', l: 'Obrazovanje i osposobljavanje', f: [T('title', 'Studij / program'), T('org', 'Ustanova'), T('addr', 'Adresa ustanove'), T('level', 'Razina'), T('degree', 'Stečeni naziv'), T('from', 'Početak', 'date'), T('to', 'Završetak', 'date'), T('gpa', 'Prosjek ocjena'), T('thesis', 'Tema završnog rada'), T('desc', 'Dodatno', 'area')] },
  { k: 'lang', l: 'Jezične vještine', f: [T('title', 'Jezik'), T('native', 'Materinski jezik', 'sel', ['Da']), T('listen', 'Slušanje', 'sel', CEFR), T('read', 'Čitanje', 'sel', CEFR), T('talk', 'Govorna interakcija', 'sel', CEFR), T('speak', 'Govorna produkcija', 'sel', CEFR), T('write', 'Pisanje', 'sel', CEFR)] },
  { k: 'digital', l: 'Digitalne vještine', skill: true, f: [T('title', 'Vještina'), T('level', 'Razina', 'sel', LEVELS)] },
  { k: 'soft', l: 'Organizacijske i komunikacijske vještine', skill: true, f: [T('title', 'Vještina'), T('desc', 'Opis', 'area'), T('proof', 'Primjer primjene', 'area')] },
  { k: 'pro', l: 'Stručne kompetencije', skill: true, f: [T('title', 'Kompetencija'), T('level', 'Razina', 'sel', LEVELS), T('desc', 'Opis', 'area')] },
  { k: 'projects', l: 'Projekti', f: [T('title', 'Naziv projekta'), T('org', 'Organizacija'), T('role', 'Uloga'), T('from', 'Početak', 'date'), T('to', 'Završetak', 'date'), T('desc', 'Opis', 'area'), T('wins', 'Ključni rezultati', 'area')] },
  { k: 'pubs', l: 'Publikacije i znanstveni radovi', f: [T('title', 'Naslov'), T('org', 'Časopis / izdavač'), T('year', 'Godina'), T('link', 'Poveznica', 'url')] },
  { k: 'conf', l: 'Konferencije i stručni skupovi', f: [T('title', 'Događaj'), T('org', 'Organizator'), T('year', 'Godina'), T('role', 'Uloga')] },
  { k: 'certs', l: 'Certifikati i licence', f: [T('title', 'Certifikat'), T('org', 'Institucija'), T('from', 'Datum izdavanja', 'date'), T('num', 'Broj certifikata')] },
  { k: 'vol', l: 'Volontersko iskustvo', f: [T('title', 'Organizacija'), T('role', 'Uloga'), T('period', 'Razdoblje'), T('desc', 'Aktivnosti', 'area')] },
  { k: 'awards', l: 'Nagrade i priznanja', f: [T('title', 'Nagrada'), T('org', 'Dodijelio'), T('year', 'Godina'), T('desc', 'Opis', 'area')] },
  { k: 'member', l: 'Članstva', f: [T('title', 'Organizacija'), T('role', 'Funkcija'), T('period', 'Razdoblje')] },
  { k: 'hobby', l: 'Interesi i hobiji', f: [T('title', 'Interes'), T('desc', 'Opis', 'area')] },
  { k: 'licence', l: 'Vozačka dozvola', one: true, f: [T('cats', 'Kategorije, npr. B, F, G')] }
];
const CVMAP = Object.fromEntries(CV.map(s => [s.k, s]));
