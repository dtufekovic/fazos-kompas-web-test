'use strict';
/* Životopis na engleskom i njemačkom. Naslovi, datumi, jezici, države i stručni pojmovi prevode se iz provjerenog rječnika.
   Slobodan tekst prevodi AI ili preglednik kao prijedlog, a preuzimanje je moguće tek kad je svaki prijedlog potvrđen. */

const LNG = { hr: 'Hrvatski', en: 'English', de: 'Deutsch' }, LNGN = { en: 'engleski', de: 'njemački' }, LNGL = { en: 'engleskom', de: 'njemačkom' };
/* stalni dijelovi životopisa po jezicima */
const CVL = {
  hr: { code: 'hr-HR', cv: 'životopis', mon: MJG, day: (d, m) => `${d}. ${m}`, my: (m, y) => `${m} ${y}.`, now: 'Trenutačno', home: 'Kućna adresa:', city: 'Mjesto:', mail: 'E-adresa:', tel: 'Telefonski broj:', sex: 'Spol', birth: 'Datum rođenja', nation: 'Državljanstvo', nat: 'Materinski jezik/jezici:', oth: 'Drugi jezici:', cef: ['SLUŠANJE', 'ČITANJE', 'PISANJE', 'GOVORNA PRODUKCIJA', 'GOVORNA INTERAKCIJA'], kv: x => x, veh: x => x, sec: s => s.l, low: true },
  en: {
    code: 'en-GB', cv: 'curriculum vitae', mon: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], day: (d, m) => `${d} ${m}`, my: (m, y) => `${m} ${y}`, now: 'Present', home: 'Home address:', city: 'Location:', mail: 'Email:', tel: 'Phone:', sex: 'Gender', birth: 'Date of birth', nation: 'Nationality', nat: 'Mother tongue(s):', oth: 'Other language(s):', cef: ['LISTENING', 'READING', 'WRITING', 'SPOKEN PRODUCTION', 'SPOKEN INTERACTION'],
    k: { Mjesto: 'City', Zemlja: 'Country', Adresa: 'Address', Studij: 'Field of study', Razina: 'Level', 'Prosjek ocjena': 'Grade point average', 'Tema završnog rada': 'Thesis', Uloga: 'Role', Poveznica: 'Link', 'Broj certifikata': 'Certificate number', Kategorije: 'Categories' }, v: { Motocikli: 'Motorcycles', Automobili: 'Cars', Kamioni: 'Lorries', Autobusi: 'Buses', 'Traktori i radni strojevi': 'Tractors and self-propelled machinery', Tramvaji: 'Trams' },
    s: { about: 'About me', work: 'Work experience', edu: 'Education and training', lang: 'Language skills', digital: 'Digital skills', soft: 'Organisational and communication skills', pro: 'Professional skills', projects: 'Projects', pubs: 'Publications', conf: 'Conferences and seminars', certs: 'Certificates and licences', vol: 'Volunteering', awards: 'Honours and awards', member: 'Memberships', hobby: 'Hobbies and interests', licence: 'Driving licence' },
    sx: { Muško: 'Male', Žensko: 'Female', Drugo: 'Other' }, lv: { Osnovna: 'basic', Srednja: 'intermediate', Napredna: 'advanced', Stručna: 'expert' }, gpa: v => `${v.replace(/(\d),(\d)/g, '$1.$2')} (Croatian scale 1–5, 5 is the highest)`
  },
  de: {
    code: 'de-DE', cv: 'Lebenslauf', mon: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], day: (d, m) => `${d}. ${m}`, my: (m, y) => `${m} ${y}`, now: 'heute', home: 'Adresse:', city: 'Ort:', mail: 'E-Mail:', tel: 'Telefon:', sex: 'Geschlecht', birth: 'Geburtsdatum', nation: 'Staatsangehörigkeit', nat: 'Muttersprache(n):', oth: 'Weitere Sprache(n):', cef: ['HÖREN', 'LESEN', 'SCHREIBEN', 'ZUSAMMENHÄNGENDES SPRECHEN', 'AN GESPRÄCHEN TEILNEHMEN'],
    k: { Mjesto: 'Ort', Zemlja: 'Land', Adresa: 'Adresse', Studij: 'Studienrichtung', Razina: 'Niveau', 'Prosjek ocjena': 'Notendurchschnitt', 'Tema završnog rada': 'Thema der Abschlussarbeit', Uloga: 'Funktion', Poveznica: 'Link', 'Broj certifikata': 'Zertifikatsnummer', Kategorije: 'Klassen' }, v: { Motocikli: 'Motorräder', Automobili: 'Pkw', Kamioni: 'Lkw', Autobusi: 'Busse', 'Traktori i radni strojevi': 'Traktoren und selbstfahrende Arbeitsmaschinen', Tramvaji: 'Straßenbahnen' },
    s: { about: 'Über mich', work: 'Berufserfahrung', edu: 'Ausbildung', lang: 'Sprachkenntnisse', digital: 'Digitale Kompetenzen', soft: 'Organisatorische und kommunikative Fähigkeiten', pro: 'Fachliche Kompetenzen', projects: 'Projekte', pubs: 'Publikationen', conf: 'Konferenzen und Tagungen', certs: 'Zertifikate und Lizenzen', vol: 'Ehrenamtliche Tätigkeiten', awards: 'Auszeich\u00adnungen', member: 'Mitglied\u00adschaften', hobby: 'Interessen und Hobbys', licence: 'Führerschein' },
    sx: { Muško: 'männlich', Žensko: 'weiblich', Drugo: 'divers' }, lv: { Osnovna: 'Grundkenntnisse', Srednja: 'gute Kenntnisse', Napredna: 'sehr gute Kenntnisse', Stručna: 'Expertenkenntnisse' }, gpa: v => `${v} (kroatische Skala 1–5, 5 ist die beste Note)`
  }
};
for (const l of ['en', 'de']) { const L = CVL[l]; L.kv = x => L.k[x] || x; L.veh = x => L.v[x] || L.k[x] || x; L.sec = s => L.s[s.k].replace(/\u00ad/g, ''); }

/* ---------- rječnik ---------- */
const kN = t => norm(t).replace(/[„“”"']/g, '').replace(/\s*[-–]\s*/g, ' - ').replace(/\.(?=\s*[a-z])/g, '. ').replace(/\s+/g, ' ').replace(/[\s.;:!]+$/, '').trim();
const kPick = (s, i) => s.replace(/([^\s/]+)\/([^\s/]+)/g, (_, a, b) => i ? b : a);
function kMap(src) { const m = new Map(); for (const r of src.trim().split('\n')) { const [hr, en, de] = r.split('|').map(x => x.trim()); if (hr) for (const i of hr.includes('/') ? [0, 1] : [0]) m.set(kN(kPick(hr, i)), { en: en === '-' ? '' : kPick(en, i), de: de === '-' ? '' : kPick(de, i) }); } return m; }
let kD; const kDict = () => kD ||= { t: kMap(RJ), n: kMap(RJN), l: kMap(RJJ), g: kMap(RJG), c: RJD.trim().split('\n').map(r => r.split('|').map(x => x.trim())) };
const up1 = (s, src) => /^\s*["„]?\p{Lu}/u.test(src) && s ? s[0].toUpperCase() + s.slice(1) : s;
/* programi i oznake koji su isti u svim jezicima */
const SAME = new Set('microsoft ms office excel word powerpoint power point outlook access teams onenote windows linux android ios bi google docs sheets drive skype zoom teamviewer team viewer autocad qgis arcgis gis python java javascript html css c sql r spss sas statistica stata matlab photoshop illustrator indesign canva coreldraw figma wordpress facebook instagram linkedin tiktok sap erp crm jupiter software navision dynamics pantheon chatgpt ai haccp ecdl iso global gap globalgap isobus gps gnss rtk dron adobe premiere capcut latex jira trello notion slack libreoffice pdf it seo b2b'.split(' '));
const isSame = t => { const w = norm(t).split(/[\s,;|/()&+\-–]+/).filter(Boolean); return w.length > 0 && w.every(x => SAME.has(x) || /^[\d.]+$/.test(x)); };
const kFind = (t, l, mid) => { const D = kDict(), x = D.t.get(kN(t)) || D.n.get(kN(t)); return x?.[l] ? mid ? x[l] : up1(x[l], t) : isSame(t) ? t.trim() : ''; };
function kText(t, l) {
  const w = kFind(t, l); if (w) return w;
  const sm = t.match(/^(?:smjer:?)\s+(.+)$/i); if (sm) { const x = kFind(sm[1], l); return x && (l === 'en' ? `major in ${x}` : `Studienrichtung ${x}`); }
  /* nabrajanje: vrijedi samo ako je svaki dio poznat */
  const p = t.split(/(\s*[,;|]\s*|\s+[-–]\s+|\s+(?:i|te)\s+|\s*\(\s*|\s*\)\s*)/); if (p.length < 3 || p.length > 17) return '';
  const out = p.map((x, i) => i % 2 ? /^\s+(i|te)\s+$/.test(x) ? { en: ' and ', de: ' und ' }[l] : x.replace(/\s*\(\s*/, ' (').replace(/\s*\)\s*/, ') ').replace(/\s*([,;])\s*/, '$1 ') : x.trim() ? kFind(x, l, i > 0) || null : ''); return out.includes(null) ? '' : out.join('').replace(/\s+([,;)])/g, '$1').trim();
}
const kCountry = (t, l) => { const r = kDict().c.find(r => kN(r[0]) === kN(t)); return r ? r[l === 'en' ? 1 : 2] : ''; };
const kNation = (t, l) => { const n = kN(t), r = kDict().c.find(r => new RegExp(`^${kN(r[5])}(o|i|a|e|og)?( drzavljan(stvo|in|ka))?$`).test(n) || kN(r[0]) === n || r[0] === 'Hrvatska' && /^(rh|hrvat|hrvatica|republika hrvatska)$/.test(n)); return r ? r[l === 'en' ? 3 : 4] : ''; };
const MNOM = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'].map(norm);
/* razdoblja upisana slobodno: "od 2021.", "2020. – 2022.", "ljeto 2023." */
function kPeriod(t, l) {
  const L = CVL[l], y = '((?:19|20)\\d\\d)\\.?', s = norm(t).replace(/\s+/g, ' ').replace(/ ?godine?\b\.?/g, '').trim(); let m;
  const mon = w => { let i = MNOM.indexOf(w); if (i < 0) i = MJG.findIndex(x => norm(x) === w); return i < 0 ? '' : L.mon[i]; }, one = x => { const a = x.match(new RegExp(`^(?:([a-z]+) )?${y}$`)); if (!a) return /^(danas|sada|trenutno|trenutacno)$/.test(x) ? L.now : ''; if (!a[1]) return a[2]; const w = mon(a[1]); return w && `${w} ${a[2]}`; };
  if (m = s.match(/^od (.+?)(?: (?:do) (.+))?$/)) { const a = one(m[1]), b = m[2] && one(m[2]); return !a || m[2] && !b ? '' : b ? `${a} – ${b}` : `${{ en: 'since', de: 'seit' }[l]} ${a}`; }
  if (m = s.match(new RegExp(`^(ljeto|zima|proljece|jesen) ${y}$`))) return `${{ ljeto: { en: 'summer', de: 'Sommer' }, zima: { en: 'winter', de: 'Winter' }, proljece: { en: 'spring', de: 'Frühjahr' }, jesen: { en: 'autumn', de: 'Herbst' } }[m[1]][l]} ${m[2]}`;
  if (m = s.match(new RegExp(`^(?:akademska|ak\\.?) ?${y} ?/ ?(\\d{2,4})\\.?$`))) return `${{ en: 'academic year', de: 'akademisches Jahr' }[l]} ${m[1]}/${m[2]}`;
  if (m = s.match(/^(.+?)\s*[–—-]\s*(.+)$/)) { const a = one(m[1].trim()), b = one(m[2].trim()); return a && b ? `${a} – ${b}` : ''; } return one(s);
}

/* ---------- svi tekstovi životopisa: vrsta polja određuje kako se prevodi ---------- */
/* t slobodan tekst · n naziv (ostaje u izvorniku) · c država · g mjesto · l jezik · p razdoblje · a adresa */
const TRK = {
  personal: { nation: 'nat', country: 'c', city: 'g' }, about: { summary: 'm', goal: 'm' }, work: { title: 't', org: 'n', place: 'g', country: 'c', desc: 'm', wins: 'm' }, edu: { title: 't', degree: 't', org: 'n', addr: 'a', level: 't', thesis: 't', desc: 'm' }, lang: { title: 'l' }, digital: { title: 't' }, soft: { title: 't', desc: 'm', proof: 'm' }, pro: { title: 't', desc: 'm' }, projects: { title: 't', org: 'n', role: 't', desc: 'm', wins: 'm' },
  pubs: { title: 'n', org: 'n' }, conf: { title: 't', org: 'n', role: 't' }, certs: { title: 't', org: 'n' }, vol: { title: 'n', role: 't', period: 'p', desc: 'm' }, awards: { title: 't', org: 'n', desc: 'm' }, member: { title: 'n', role: 't', period: 'p' }, hobby: { title: 't', desc: 'm' }
};
function trWalk(cv, fn) {
  const out = clone(cv), f1 = (s, f, v) => { const k = TRK[s.k]?.[f.k]; if (!k || !String(v || '').trim()) return v; return k === 'm' ? bul(v).map(x => fn('t', s, f, x)).join('\n') : fn(k, s, f, String(v).trim()); };
  for (const s of CV) { const v = out[s.k]; if (!v) continue; const o = x => { for (const f of s.f) if (x[f.k]) x[f.k] = f1(s, f, x[f.k]); }; Array.isArray(v) ? v.forEach(o) : o(v); } return out;
}
const trKey = t => { let a = 5381, b = 52711; for (const c of t) { const n = c.codePointAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 + n) >>> 0; } return 'k' + a.toString(36) + b.toString(36); };
/* prijevod jednog teksta: ručno potvrđen > rječnik > prijedlog koji čeka potvrdu */
function trOne(kind, t, l, st) {
  const u = st?.[trId(kind, t)], own = u?.s === t && u.t ? u : null; if (own?.ok) return { v: own.t, st: 'ok' };
  let d = ''; if (kind === 't') d = kText(t, l); else if (kind === 'n') { const o = t.match(/^OPG\s+(.+)$/); d = kDict().n.get(kN(t))?.[l] || (o ? `OPG ${o[1]} (${{ en: 'family farm', de: 'landwirtschaftlicher Familienbetrieb' }[l]})` : t); } else if (kind === 'c') d = kCountry(t, l); else if (kind === 'nat') d = kNation(t, l); else if (kind === 'l') d = kDict().l.get(kN(t))?.[l] || ''; else if (kind === 'p') d = kPeriod(t, l); else if (kind === 'g') { d = kDict().g.get(kN(t))?.[l] || t; } else if (kind === 'a') { const p = t.split(/,\s*/), c = kCountry(p.at(-1), l); d = c ? [...p.slice(0, -1), c].join(', ') : t; }
  if (own) return { v: own.t, st: 'sug', by: own.by }; return d ? { v: d, st: 'dict' } : { v: '', st: 'none' };
}
const trId = (k, t) => (k === 'n' ? 'n' : '') + trKey(t);
const trStore = (u, l) => u.cvTr?.[l] || {};
function trUnits(u, l) { const seen = new Map(), st = trStore(u, l); trWalk(cvOf(u), (k, s, f, t) => { const id = trId(k, t); if (!seen.has(id)) seen.set(id, { id, k, t, sec: CVL.hr.sec(s), f: f.l, ...trOne(k, t, l, st) }); return t; }); return [...seen.values()]; }
/* životopis na traženom jeziku; neprevedeno ostaje označeno pa se ne može neprimjetno preuzeti */
const cvIn = (u, l) => l === 'hr' ? cvOf(u) : trWalk({ ...cvOf(u), lang: (cvOf(u).lang || []).map(x => isNat(x) ? { ...x, native: 'Da' } : x) }, (k, s, f, t) => trOne(k, t, l, trStore(u, l)).v || t);
const COG = new Set('marketing internet poster film sport online student agent plan problem test program web blog video podcast design trend audit monitoring controlling management workshop hobby team transport import export region sektor projekt termin tim menadžment model sustav server hardware software start startup slam festival forum centar status original material'.split(' ').filter(x => !/tim|sustav|menadžment|centar/.test(x)));
/* automatske provjere: brojevi, preostali hrvatski, preslikan izvornik */
function trIssues(t, v, l) {
  const o = [], nums = x => (x.replace(/(\d)[.,](?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g) || []).sort().join(' '); if (nums(t) !== nums(v)) o.push('Brojevi se ne slažu s izvornikom.');
  const names = new Set(t.split(/[^\p{L}]+/u).filter(x => /^\p{Lu}/u.test(x))), w = v.split(/[^\p{L}]+/u).filter(Boolean); if (w.some(x => /[čćđšž]/i.test(x) && !names.has(x)) || w.filter(x => /^(sam|od|za|koji|koja|koje|kod|uz|ili|iz|po|prema|na|te|kao|voditelj|rad)$/.test(x)).length > 0) o.push('Dio teksta je još na hrvatskom.');
  /* ista riječ u oba teksta, osim međunarodnih */
  const low = new Set(t.split(/[^\p{L}]+/u).filter(x => x.length > 3 && /^\p{Ll}/u.test(x) && !SAME.has(norm(x)) && !COG.has(x))), kept = w.find(x => low.has(x)); if (kept && !o.some(x => /hrvatskom/.test(x))) o.push(`Riječ „${kept}” ostala je kao u izvorniku.`);
  if (kN(t) === kN(v) && !isSame(t) && !kText(t, l)) o.push('Prijevod je jednak izvorniku.'); if (/\[[^\]]*\]/.test(v)) o.push('Ostala su prazna mjesta u zagradama.'); if (v.length > 12 && (v.match(/\(/g) || []).length !== (v.match(/\)/g) || []).length) o.push('Zagrada nije zatvorena.'); return o;
}
const cvLang = () => S.ui.cvLang || 'hr';
const trLeft = (u, l) => l === 'hr' ? 0 : trUnits(u, l).filter(x => x.st === 'none' || x.st === 'sug').length;

/* ---------- spremanje ---------- */
async function trSave(l, a) {
  const u = me(), cur = trStore(u, l), now1 = Object.fromEntries(a.map(x => [x.id, { s: x.t, t: x.v, ok: !!x.ok, ...(x.by && { by: x.by }) }]));
  if (Object.keys(cur).length < 220) return patch('users', u.id, { cvTr: { [l]: now1 } });
  const keep = new Set(trUnits(u, l).map(x => x.id)), n = clone(u); n.cvTr = { ...n.cvTr, [l]: { ...Object.fromEntries(Object.entries(cur).filter(([k]) => keep.has(k))), ...now1 } }; return put('users', u.id, n);
}
ACT.cvLang = async d => { S.ui.cvLang = d.v; draw(); };
ACT.trSet = async (d, el) => { const l = cvLang(), x = trUnits(me(), l).find(x => x.id === d.id), v = el.value.trim().replace(/\s*\n\s*/g, ' '); if (!x || v === x.v && x.st !== 'sug') return; el._dirty = false; const bad = v && trIssues(x.t, v, l); await trSave(l, [{ ...x, v, ok: !!v && !bad.length, by: 'me' }]); changed(); };
ACT.trOk = async d => { const l = cvLang(), x = trUnits(me(), l).find(x => x.id === d.id), v = $('#tr-' + d.id)?.value.trim() || x.v; if (!v) fail('Prvo upišite prijevod.'); if (/\[[^\]]*\]/.test(v)) fail('Dopunite prazna mjesta u zagradama.'); await trSave(l, [{ ...x, v, ok: true, by: x.by }]); };
ACT.trAll = () => { const l = cvLang(), a = trUnits(me(), l).filter(x => x.st === 'sug'), good = a.filter(x => !trIssues(x.t, x.v, l).length); if (!good.length) fail('Nema prijedloga koji se mogu potvrditi odjednom. Pregledajte označene.'); confirmBox('Potvrditi prijevode?', `Potvrđujete da ste pročitali ${plural(good.length, 'prijedlog', 'prijedloga', 'prijedloga')} i da su točni.${a.length > good.length ? ` Preostalih ${a.length - good.length} ima upozorenje i ostaje za ručni pregled.` : ''}`, 'Potvrđujem', async () => { await trSave(l, good.map(x => ({ ...x, ok: true }))); toast('Prijevodi su potvrđeni.'); }); };
const hasBrowserTr = () => 'Translator' in self;
/* prevoditelj preglednika: prvi put preuzima jezični paket; ako se preuzimanje ne miče, odustajemo umjesto beskonačnog čekanja */
const TRW = { ms: 45000 };
async function trMake(l, on) {
  const o = { sourceLanguage: 'hr', targetLanguage: l }, late = ms => new Promise((_, no) => { const t = { h: 0 }; t.go = () => { clearTimeout(t.h); t.h = setTimeout(() => no({ code: 'user', message: 'Jezični paket preglednika nije se preuzeo. Pokušajte poslije ili upišite prijevod ručno.' }), ms); }; t.go(); late.t = t; });
  const lim = late(TRW.ms), tm = late.t;
  try {
    const st = await Promise.race([Translator.availability(o), lim]); if (st === 'unavailable') fail('Preglednik ne podržava ovaj prijevod. Upišite ga ručno.'); if (st !== 'available') on?.(0);
    return await Promise.race([Translator.create({ ...o, monitor: m => m.addEventListener('downloadprogress', e => { tm.go(); on?.(e.loaded); }) }), lim]);
  } finally { clearTimeout(tm.h); }
}
const canTr = () => aiUse() || hasBrowserTr();
/* je li tekst na hrvatskom: naša slova ili barem dvije česte hrvatske riječi */
const isHr = t => /[čćđšž]/i.test(t) || new Set((norm(t).match(/\b(je|sam|se|na|za|i|da|kod|vas|vase|vasa|rad|koji|koja|koje|sto|jer|zelim|smo|su|iz|od|uz|te|mi|moj|moja|imam)\b/g) || [])).size > 1;
/* prijevod kratkih tekstova redom; isti prevoditelj kao za životopis */
async function trTexts(a, l, what = 'motivacijskog pisma') {
  if (!a.length) return { v: [], by: '' };
  if (aiUse()) {
    const L = { en: 'britanski engleski', de: 'standardni njemački (Njemačka)' }[l], rule = `Prevodiš dijelove ${what} s hrvatskog na ${L}. Prenesi točno isto značenje, ništa ne dodaj i ne izostavi; brojeve, datume i nazive tvrtki ostavi iste; piši prirodno i jezično besprijekorno${l === 'de' ? ', s ispravnim članovima, padežima i velikim slovom imenica' : ''}.`, src = a.map((hr, n) => ({ n, hr })), g = q => Array.isArray(q) ? q : [];
    const o = await aiJson(`${RULES}\n${rule}\n<podaci>${JSON.stringify(src)}</podaci>\nVrati samo JSON polje: [{"n": broj, "t": "prijevod"}] s točno ${a.length} članova.`), p = src.map(x => ({ ...x, t: String(g(o).find(y => y.n === x.n)?.t || '') }));
    const c = await aiJson(`${RULES}\nTi si lektor za ${L}. ${rule}\nProvjeri svaki par: značenje, gramatiku, pravopis. Ispravi pogreške, a ispravne prijevode vrati nepromijenjene.\n<podaci>${JSON.stringify(p)}</podaci>\nVrati samo JSON polje: [{"n": broj, "t": "konačan prijevod"}] s točno ${a.length} članova.`).catch(() => null);
    return { v: p.map(x => String(g(c).find(y => y.n === x.n)?.t || x.t).trim()), by: 'ai' };
  }
  if (!hasBrowserTr()) fail('Na ovom uređaju nema automatskog prijevoda.');
  let told = 0; const tr = await trMake(l, () => { if (!told++) toast('Preuzimam jezični paket. Samo prvi put, može trajati do minute.'); }), v = []; for (const t of a) v.push(up1((await tr.translate(t)).trim(), t)); tr.destroy?.(); return { v, by: 'web' };
}
/* prijedlozi: AI prevodi pa zasebno provjerava; inače ugrađeni prevoditelj preglednika, koji tekst ne šalje van uređaja */
ACT.trAuto = async () => {
  const l = cvLang(), a = trUnits(me(), l).filter(x => x.st === 'none'); if (!a.length || S.ui.trBusy) return; S.ui.trBusy = 'Pripremam prijevod…'; changed();
  try {
    if (aiUse()) {
      const L = { en: 'britanski engleski', de: 'standardni njemački (Njemačka)' }[l], parts = [[]]; let n = 0; for (const x of a) { if (n > 2600 || parts.at(-1).length >= 30) { parts.push([]); n = 0; } parts.at(-1).push(x); n += x.t.length; }
      const rule = `Prevodiš dijelove životopisa s hrvatskog na ${L}. Pravila: prenesi točno isto značenje, ništa ne dodaj i ne izostavi; brojeve, datume, nazive tvrtki, marki i programa ostavi iste; piši kako se piše u životopisu (natuknice bez zamjenice „ja”), stručno i jezično besprijekorno, s ispravnim velikim slovima${l === 'de' ? ' (sve imenice velikim slovom), članovima i padežima' : ''}. Rod zanimanja uskladi s hrvatskim oblikom (voditelj = muški, voditeljica = ženski). Kad se dio već nalazi u rječniku struke, drži se uobičajenog stručnog naziva.`;
      for (const [i, p] of parts.entries()) {
        S.ui.trBusy = `Prevodim ${i + 1} / ${parts.length}…`; changed(); const src = p.map((x, k) => ({ n: k, polje: `${x.sec}: ${x.f}`, hr: x.t }));
        let o = await aiJson(`${RULES}\n${rule}\n<podaci>${JSON.stringify(src)}</podaci>\nVrati samo JSON polje: [{"n": broj, "t": "prijevod"}] s točno ${p.length} članova.`);
        const g = q => Array.isArray(q) ? q : []; S.ui.trBusy = `Provjeravam ${i + 1} / ${parts.length}…`; changed();
        const pairs = src.map(x => ({ ...x, t: String(g(o).find(y => y.n === x.n)?.t || '') })), chk = await aiJson(`${RULES}\nTi si lektor za ${L}. ${rule}\nProvjeri svaki par: značenje, gramatiku, pravopis, stručne nazive. Ispravi pogreške, a ispravne prijevode vrati nepromijenjene.\n<podaci>${JSON.stringify(pairs)}</podaci>\nVrati samo JSON polje: [{"n": broj, "t": "konačan prijevod"}] s točno ${p.length} članova.`).catch(() => null);
        await trSave(l, pairs.map((x, k) => ({ ...p[k], v: String(g(chk).find(y => y.n === x.n)?.t || x.t).trim(), by: 'ai' })).filter(x => x.v));
      }
    } else if (hasBrowserTr()) {
      const tr = await trMake(l, p => { S.ui.trBusy = `Preuzimam jezik ${Math.round(p * 100)}%…`; changed(); }), done = []; for (const [i, x] of a.entries()) { S.ui.trBusy = `Prevodim ${i + 1} / ${a.length}…`; changed(); const v = (await tr.translate(x.t)).trim(); if (v) done.push({ ...x, v: up1(v, x.t), by: 'web' }); } tr.destroy?.(); await trSave(l, done);
    } else fail('Automatski prijedlog ovdje nije dostupan. Upišite prijevod ručno.');
    toast('Prijedlozi su spremni. Pregledajte ih i potvrdite.');
  } finally { S.ui.trBusy = ''; changed(); }
};

/* ---------- prikaz ---------- */
const langBar = () => h`<div class="lng" role="group" aria-label="Jezik životopisa">${Object.entries(LNG).map(([k, n]) => h`<button type="button" data-act="cvLang" data-v="${k}" aria-pressed="${cvLang() === k ? 'true' : 'false'}">${n}</button>`)}</div>`;
function trCard(u) {
  const l = cvLang(); if (l === 'hr') return ''; const a = trUnits(u, l), todo = a.filter(x => x.st === 'none' || x.st === 'sug'), sug = todo.filter(x => x.st === 'sug'), none = todo.length - sug.length, done = a.filter(x => x.st === 'ok'), dict = a.filter(x => x.st === 'dict'), busy = S.ui.trBusy, can = aiUse() || hasBrowserTr();
  const row = x => { const w = x.v && x.st !== 'dict' ? trIssues(x.t, x.v, l) : []; return h`<div class="trr" data-key="tr-${l}-${x.id}"><small>${x.sec}: ${x.f}</small><p>${x.t}</p><textarea id="tr-${x.id}" lang="${l}" spellcheck="true" rows="${Math.min(6, Math.ceil(Math.max(x.t.length, x.v.length) / 42) || 1)}" aria-label="Prijevod na ${LNGN[l]}: ${x.t.slice(0, 60)}" placeholder="Prijevod na ${LNGN[l]}" data-change="trSet" data-id="${x.id}">${x.v}</textarea>${w.map(m => h`<p class="trw">${m}</p>`)}${x.st === 'sug' && h`<div class="acts">${chip(x.by === 'ai' ? 'AI prijedlog' : x.by === 'web' ? 'Strojni prijedlog' : 'Provjerite', 'warn')}${btn('trOk', w.length ? 'Ipak je točno' : 'Točno je', { cls: 'sm pri', icon: 'check', data: { id: x.id } })}</div>`}</div>`; };
  return card(`Prijevod na ${LNGN[l]}`, h`<div class="pad stack">${todo.length ? h`<p><b>Spremno ${a.length - todo.length} od ${a.length}.</b> ${none > 0 && `Bez prijevoda: ${none}. `}${sug.length > 0 && `Čeka vašu potvrdu: ${sug.length}.`}</p>${bar((a.length - todo.length) / a.length * 100)}<p class="muted">Životopis se može preuzeti kad je svaki dio preveden i potvrđen, da poslodavcu ne ode pogrešan ili miješan tekst.</p>${busy ? h`<p class="busy2">${busy}</p>` : h`<div class="acts">${none > 0 && can && btn('trAuto', aiUse() ? 'Prevedi s AI' : 'Predloži prijevod', { cls: 'pri', icon: 'spark' })}${sug.length > 1 && btn('trAll', 'Potvrdi pregledane', { icon: 'check' })}</div>${none > 0 && !can && h`<p class="note">Na ovom uređaju nema automatskog prijedloga. Upišite prijevod ispod, ili otvorite aplikaciju u Chromeu na računalu.</p>`}${none > 0 && !aiUse() && can && h`<p class="note">Prijedlog radi prevoditelj ugrađen u vaš preglednik. Tekst ne napušta uređaj, ali svaku rečenicu provjerite.</p>`}`}<div class="trl">${todo.map(row)}</div>` : h`<p class="note ok">Životopis je u cijelosti preveden i potvrđen. Možete ga preuzeti.</p>`}
    ${done.length > 0 && h`<details class="trd"><summary>Potvrđeni prijevodi (${done.length})</summary><div class="trl">${done.map(row)}</div></details>`}${dict.length > 0 && h`<details class="trd"><summary>Iz provjerenog rječnika i nazivi (${dict.length})</summary><p class="muted">Nazivi tvrtki, naslovi radova i mjesta ostaju u izvorniku. Sve možete promijeniti.</p><div class="trl">${dict.map(row)}</div></details>`}</div>`);
}
