'use strict';
/* Uvoz prijava i rasporeda iz Excela: tablica se čita u pregledniku, a u bazu odlazi tek pregledan i potvrđen popis. */

/* ---------- čitanje datoteke: ćelija je { s: tekst, n: broj, d: datum } ---------- */
const NSQ = (n, t) => [...n.getElementsByTagNameNS('*', t)], NSC = (n, t) => [...n.children].filter(c => c.localName === t);
const colN = r => [...String(r).replace(/\d+/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
const serDay = (n, y04) => { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n + (y04 ? 1462 : 0)) * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
async function readXlsx(buf, o = {}) { /* o.clean: bez precrtanog teksta */
  const cut = r => o.clean && r && NSQ(r, 'strike').some(x => !/^(0|false)$/.test(x.getAttribute('val') || '1'));
  await loadScript('vendor/jszip.min.js'); let z; try { z = await JSZip.loadAsync(buf); } catch { fail('Datoteka se ne može otvoriti. Spremite je u Excelu kao .xlsx i pokušajte ponovno.'); }
  const xml = async p => { const f = z.file(p); return f ? parseX(await f.async('string')) : null; }, wb = await xml('xl/workbook.xml'); if (!wb) fail('Ovo nije Excel tablica (.xlsx).');
  const rel = Object.fromEntries(NSQ(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/')]));
  const ss = await xml('xl/sharedStrings.xml'), sst = ss ? NSQ(ss, 'si').map(si => NSQ(si, 't').filter(t => t.parentNode.localName !== 'rPh' && !(t.parentNode.localName === 'r' && cut(t.parentNode))).map(t => t.textContent).join('')) : [];
  const st = await xml('xl/styles.xml'), fm = st ? Object.fromEntries(NSQ(st, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')])) : {}, xf = st ? NSQ(st, 'cellXfs').flatMap(x => NSC(x, 'xf')) : [];
  const isD = xf.map(x => { const i = +x.getAttribute('numFmtId'), c = fm[i]; return c ? /[dy]/i.test(c.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) && !/general/i.test(c) : (i >= 14 && i <= 17) || i === 22 || (i >= 27 && i <= 36) || (i >= 50 && i <= 58); });
  const fnt = st && o.clean ? NSQ(st, 'fonts').flatMap(x => NSC(x, 'font')).map(cut) : [], isX = xf.map(x => !!fnt[+x.getAttribute('fontId')]);
  const y04 = /^(1|true)$/.test(NSQ(wb, 'workbookPr')[0]?.getAttribute('date1904') || ''), out = [];
  for (const s of NSQ(wb, 'sheet')) {
    if (/hidden/i.test(s.getAttribute('state') || '')) continue;
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId')?.value, x = await xml(rel[id]); if (!x) continue; const rows = [];
    for (const [k, r] of NSQ(x, 'row').entries()) {
      const ri = (+r.getAttribute('r') || k + 1) - 1; if (ri > 5000) break; const a = rows[ri] = [];
      NSC(r, 'c').forEach((c, j) => {
        const i = c.getAttribute('r') ? colN(c.getAttribute('r')) : j, t = c.getAttribute('t'), v = NSC(c, 'v')[0]?.textContent ?? ''; if (i > 200 || isX[+c.getAttribute('s') || 0]) return;
        if (t === 's') a[i] = { s: sst[+v] ?? '' }; else if (t === 'inlineStr') a[i] = { s: NSQ(c, 't').map(q => q.textContent).join('') };
        else if (t === 'str' || t === 'd') a[i] = { s: v }; else if (t === 'e' || v === '') return; else if (t === 'b') a[i] = { s: v === '1' ? 'da' : 'ne' };
        else { const n = Number(v); a[i] = isD[+c.getAttribute('s') || 0] && n > 0 ? { s: serDay(n, y04), d: 1 } : { s: Number.isInteger(n) ? n.toFixed(0) : String(n), n: 1 }; }
      });
    }
    /* okomito spojene ćelije vrijede za sve retke koje pokrivaju */
    for (const m of NSQ(x, 'mergeCell')) { const [a, b] = m.getAttribute('ref').split(':'); if (!b) continue; const r1 = parseInt(a.replace(/\D/g, '')) - 1, r2 = Math.min(5000, parseInt(b.replace(/\D/g, '')) - 1), c = colN(a), v = rows[r1]?.[c]; if (v && r2 > r1) for (let i = r1 + 1; i <= r2; i++) (rows[i] ||= [])[c] ||= v; }
    out.push({ n: s.getAttribute('name') || 'List', rows: Array.from(rows, r => r || []) });
  }
  return out;
}
function readCsv(buf) {
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1250').decode(buf); }
  t = t.replace(/^\ufeff/, ''); const l1 = t.split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, ''), sep = [';', '\t', ','].sort((a, b) => l1.split(b).length - l1.split(a).length)[0], rows = [[]]; let c = '', q = false;
  const end = () => { const s = c.trim(); rows[rows.length - 1].push(s ? { s, n: /^\d+$/.test(s) ? 1 : 0 } : undefined); c = ''; };
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += x; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === sep) end(); else if (x === '\n') { end(); if (rows.length > 5000) break; rows.push([]); } else c += x; }
  end(); return [{ n: 'CSV', rows }];
}

/* ---------- prepoznavanje stupaca ---------- */
const IF = { last: 'Prezime', first: 'Ime', full: 'Ime i prezime zajedno', jmbag: 'JMBAG', email: 'E-mail studenta', phone: 'Mobitel', stay: 'Adresa boravišta', home: 'Adresa prebivališta', course: 'Kolegij', year: 'Godina studija', mode: 'Način studiranja', program: 'Smjer studija', emp: 'Odabir kod poslodavca iz naslova', choice: 'Odabir studenta (tekst)', place: 'Mjesto prakse (poslodavac)', loc: 'Lokacija', contact: 'Kontakt osoba', contactMail: 'Mail kontakt osobe', visits: 'Dani dolaska', days: 'Broj dana', start: 'Početak', end: 'Završetak', range: 'Termin (od – do)', status: 'Status', at: 'Datum prijave' };
const MANY = ['emp', 'choice'], IDF = ['last', 'first', 'full', 'jmbag', 'email'];
/* OIB, JMBG, datum rođenja, osobna iskaznica i IBAN ne spremaju se */
const IBAN = /\boib\b|\bjmbg\b|roden|rodend|osobn\w* iskaz|putovnic|\biban\b/;
const IRX = [['contactMail', /(mail|e-?post).*(osob|mentor|poslodav|tvrtk)|(osob|mentor|poslodav|tvrtk).*(mail|e-?post)/], ['contact', /kontakt\w* osob|osoba za kontakt|mentor|kontakt (kod|poslodav)/], ['email', /mail|e-?post/], ['jmbag', /jmbag|maticni broj|iksic/], ['phone', /mobit|telefon|\bmob\b|\btel\b|\bgsm\b|kontakt broj|broj kontakt/], ['stay', /boravist/], ['home', /prebivalist|\badres/],
  ['place', /^((naziv |ime )?(poslodava?ca?|tvrtk[ae]|poduzec[ea]|firm[ae]|partnera?)|mjesto( strucne| obavljanja( strucne)?)? prakse|praksa kod)$/], ['full', /ime.{1,4}prezime|prezime.{1,4}\bime|^student(ic)?a?(\/ica)?$/], ['last', /prezime/], ['first', /^ime\b/], ['at', /vremenska oznaka|timestamp|prijavljeno|datum prijave/], ['choice', /odabir|zelj|\bizbor|prioritet/], ['days', /^broj (radnih )?dana|trajanje/], ['visits', /dani dolaska|dani prakse|dan\w* u tjednu|^dani$/], ['start', /^pocet|datum poc|^od$|datum od/], ['end', /^zavrset|^kraj|datum zavr|^do$|datum do/], ['range', /^termin|razdoblj|^period|datum prakse|^datum$/], ['loc', /lokacij|pogon|radna jedinica|podruznic/], ['year', /godina(?!.*akadem)/], ['mode', /nacin|status studenta/], ['course', /kolegij|predmet/], ['program', /smjer|studij|program/], ['status', /^status$/]];
const LEGAL = /\bd\.?\s?o\.?\s?o\b|\bd\.\s?d\b|\bopg\b|\bobrt\b|\bzadruga\b|\bplc\b/;
const noPar = s => String(s || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').replace(/[:*]+\s*$/, '').trim();
const empCol = t => partnerOf(t) || partnerOf(noPar(t));
function recog(hd) { const used = {}; return hd.map(c => { const t = String(c?.s || '').trim(), x = norm(t).replace(/\s+/g, ' ').replace(/[:*]+\s*$/, '').trim(); if (!x) return ''; if (IBAN.test(x)) return '-'; if (empCol(t)) return 'emp'; const f = IRX.find(([k, r]) => (r.test(x) || r.test(norm(noPar(t)))) && (MANY.includes(k) || !used[k]))?.[0] || (LEGAL.test(x) ? 'emp' : ''); used[f] = 1; return f; }); }
function headOf(rows) { let b = null; rows.slice(0, 25).forEach((r, i) => { const m = recog(Array.from(r)), n = new Set(m.filter(f => f && f !== '-')).size; if (n > 1 && m.some(f => IDF.includes(f)) && (!b || n > b.n)) b = { i, m, n }; }); return b; }

/* ---------- prepoznavanje vrijednosti ---------- */
const nl = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim(), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim(), has = (a, b) => ` ${nl(a)} `.includes(` ${nl(b)} `);
const PTRI = s => new Set(nl(s).replace(/prijediplomsk/g, 'preddiplomsk').split(' ').filter(w => w.length > 2 && !/^(preddiplomsk|diplomsk|sveucilisn|strucn|studij|smjer|poljoprivred|modul|godina)/.test(w)).map(w => w.slice(0, 7)));
function progOf(t, year) {
  const x = nl(t).replace(/prijediplomsk/g, 'preddiplomsk'); if (!x) return ''; const e = SMJEROVI.find(p => nl(p) === x); if (e) return e;
  const pre = /preddiplomsk/.test(x) || (!/diplomsk/.test(x) && /^3/.test(year)), dip = !pre && (/diplomsk/.test(x) || /^2/.test(year)), w = PTRI(t); if (!w.size) return '';
  const l = SMJEROVI.filter(p => !(pre || dip) || /^Diplomski/.test(p) === dip).map(p => { const a = PTRI(p), s = PTRI(splitProg(p)[1] || p), j = q => [...w].filter(k => q.has(k)).length / new Set([...w, ...q]).size; return [Math.max(j(a), j(s)), p]; }).sort((a, b) => b[0] - a[0]);
  return l[0][0] >= .5 && l[0][0] > (l[1]?.[0] || 0) ? l[0][1] : '';
}
const findEmp = t => { const p = empCol(t); if (p) return p.n; const k = pKey(noPar(t)); return k.length > 3 ? prk().employers.find(e => { const q = pKey(e.n); return q.length > 3 && (q.includes(k) || k.includes(q)); })?.n || '' : ''; };
function findLocs(e, t) {
  const l = prk().employers.find(p => p.n === e)?.loc || [], x = tidy(t); if (!x || /^(x|da|1|\+|✓)$/i.test(x)) return [l.length === 1 ? l[0] : ''];
  const q = l.find(o => nl(o) === nl(x)); if (q) return [q]; const a = l.filter(o => has(x, o)), b = a.filter(o => !a.some(p => p !== o && has(p, o))); if (b.length) return b;
  const c = l.filter(o => has(o, x)); return [c.length === 1 ? c[0] : x];
}
/* tekst poput "ŽITO d.d. – Kooperacija ĐAKOVO + VUPIK plus d.o.o. – …" */
function findChoices(t) {
  return String(t).split(/\s\+\s|;|\n/).map(tidy).filter(Boolean).flatMap(s => {
    const m = s.match(/^(.*?)\s[–-]\s(.*)$/), e = m && findEmp(m[1]); if (e) return findLocs(e, m[2]).map(l => ({ e, l })); const w = findEmp(s); if (w) return findLocs(w, '').map(l => ({ e: w, l }));
    const k = prk().employers.flatMap(p => p.loc.filter(o => nl(o) === nl(s) || has(s, o) || (nl(s).length > 5 && has(o, s))).map(l => ({ e: p.n, l }))); return k.length === 1 || k.some(c => nl(c.l) === nl(s)) ? [k.find(c => nl(c.l) === nl(s)) || k[0]] : m ? [{ e: tidy(m[1]), l: tidy(m[2]) }] : [{ e: tidy(s), l: '' }];
  });
}
const YOF = (m, t) => { const [a, b] = String(t).match(/\d{4}/g) || [new Date().getFullYear(), new Date().getFullYear() + 1]; return !isLj(t) && m >= 9 ? +a : +b; };
const daysIn = (s, t) => [...String(s || '').matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\s?[./-]\s?(\d{1,2})(?:\s?[./-]\s?(\d{4}|\d{2})(?!\d))?/g)].map(m => { const [y, o, d] = m[1] ? [+m[1], +m[2], +m[3]] : [m[6] ? +m[6] + (m[6].length < 3 ? 2000 : 0) : YOF(+m[5], t), +m[5], +m[4]], q = new Date(y, o - 1, d); return q.getMonth() === o - 1 && q.getDate() === d ? isoDay(q) : ''; });
const DAB = [[/^pon/, 'Ponedjeljak'], [/^uto/, 'Utorak'], [/^sri/, 'Srijeda'], [/^cet/, 'Četvrtak'], [/^pet/, 'Petak'], [/^sub/, 'Subota']];
const low = s => s[0] + s.slice(1).toLowerCase();
function visitsOf(t) { const s = tidy(t), x = norm(s); if (!x) return ''; const k = VISITS.find(v => nl(v) === nl(s)); if (k) return k; if (/svaki|svak[io]dnev|radn/.test(x)) return VISITS[0]; const d = x.split(/[^a-z]+/).map(w => DAB.find(q => q[0].test(w))?.[1]).filter(Boolean); if (!d.length) return ''; return d.length === 2 && /[–-]|\bdo\b/.test(x) ? low(d.join(' – ')) : d.length > 1 ? low(`${d.slice(0, -1).join(', ')} i ${d[d.length - 1]}`) : d[0]; }

/* ---------- plan uvoza ---------- */
const impT = () => S.ui.imp, mailsOf = s => String(s || '').toLowerCase().split(/[\s,;]+/).filter(e => /^\S+@\S+\.\S{2,}$/.test(e));
const impTerms = () => { const y = +termY(prk().term).slice(0, 4), l = [0, 1].flatMap(k => ['zimski', 'ljetni'].map(s => `${s} semestar ${y + k}./${y + k + 1}.`)); return [...new Set([prk().term, ...terms(), ...l])]; };
function impRow(cells, map, hd, i) {
  const m = impT(), g = {}, w = [], r = { row: i + 1, choices: [], w }; let pj = 0;
  map.forEach((f, c) => { const v = cells[c]; if (!f || f === '-' || !tidy(v?.s)) return; if (f === 'emp') { const e = empCol(hd[c].s)?.n || noPar(hd[c].s); r.choices.push(...findLocs(e, v.s).map(l => ({ e, l }))); } else if (f === 'choice') r.choices.push(...findChoices(v.s)); else g[f] = v; });
  const s = k => tidy(g[k]?.s); if (/^0{10}$/.test(jd(s('jmbag'))) || norm(s('last')) === 'primjer') return null; if (!IDF.some(s)) return null;
  if (s('full') && !s('last')) { const a = nmCase(s('full').replace(',', ' ')).split(' '), rev = /prezime.*\bime/.test(norm(hd[map.indexOf('full')]?.s)) || /,/.test(s('full')); r.full = 1; [r.first, r.last] = rev ? [a.pop(), a.join(' ')] : [a.shift(), a.join(' ')]; } else { r.first = nmCase(s('first')); r.last = nmCase(s('last')); }
  const j = jd(s('jmbag')); r.jmbag = j.length === 10 ? j : j.length === 9 && g.jmbag.n ? '0' + j : s('jmbag');
  const ph = s('phone'); r.phone = g.phone?.n && /^\d{8,9}$/.test(ph) ? '0' + ph : g.phone?.n && /^385\d{8,9}$/.test(ph) ? '+' + ph : ph;
  const ml = mailsOf(s('email')); r.badM = !!s('email') && ml.length !== s('email').split(/[\s,;]+/).filter(Boolean).length; r.email = r.badM ? s('email') : ml.join(', '); if (r.badM) w.push(`E-mail nije ispravan: ${s('email')}`);
  r.stay = s('stay'); r.home = s('home'); const c = norm(s('course')), cm = c.match(/\b(ii?)\s?-\s?(ii?)\b/);
  const y = norm(s('year')), pt = norm(s('program')); r.year = /3|pred|prije/.test(y) ? PGOD[0] : /2|dipl/.test(y) ? PGOD[1] : /pr(ed|ije)diplomsk/.test(pt) ? PGOD[0] : /diplomsk/.test(pt) ? PGOD[1] : '';
  const md = norm(s('mode')); r.mode = /izv/.test(md) ? PNACIN[1] : /red/.test(md) ? PNACIN[0] : ''; r.program = progOf(s('program'), r.year); if (s('program') && !r.program) { r.program = s('program'); w.push(`Smjer nije prepoznat: ${s('program')}`); }
  if (!r.year && r.program) r.year = /^Diplomski/.test(r.program) ? PGOD[1] : /^Preddipl/.test(r.program) ? PGOD[0] : '';
  /* na diplomskom stari nazivi I-I i I-II ne govore o semestru, pa kolegij slijedi iz semestra */
  const dp = isDip(r); r.course = !c ? '' : cm?.[1] === 'ii' ? KOLEGIJI[cm[2] === 'ii' ? 3 : 2] : dp ? '' : KOLEGIJI[cm ? +(cm[2] === 'ii') : +/\bii\b|\b2\b/.test(c)];
  if (s('place') || s('loc')) { const e = s('place') && (findEmp(s('place')) || (/\s[–-]\s/.test(s('place')) ? '' : tidy(s('place')))), p = e && s('loc') ? { e, l: findLocs(e, s('loc'))[0] } : e && !/\s[–-]\s/.test(s('place')) ? { e, l: findLocs(e, '')[0] } : findChoices(s('place') || s('loc'))[0]; if (p?.e) r.p = p; }
  r.contact = s('contact'); r.contactMail = mailsOf(s('contactMail')).join(', '); r.visits = visitsOf(s('visits')); if (s('visits') && !r.visits) w.push(`Dani dolaska nisu prepoznati: ${s('visits')}`);
  r.days = Number(s('days').match(/\d+/)?.[0]) || 0; const rg = daysIn(s('range'), m.term), d = k => { const v = daysIn(s(k), m.term); if (s(k) && !v[0]) w.push(`Datum nije ispravan: ${s(k)}`); return v[0] || ''; };
  r.start = d('start') || rg[0] || ''; r.end = d('end') || rg[1] || ''; if (r.start && r.end && r.end < r.start) { w.push('Završetak je prije početka'); r.end = ''; }
  const q = norm(s('status')); r.st = /zavrs/.test(q) ? 'done' : /uputnic|izdan/.test(q) ? 'issued' : ''; r.at = daysIn(s('at'), m.term)[0] || ''; r.choices = r.choices.filter((a, k, l) => l.findIndex(b => choiceT(b) === choiceT(a)) === k);
  return r;
}
const same = (a, b) => tidy(a).toLowerCase() === tidy(b).toLowerCase();
function impDiff(r, x) {
  const d = {}, set = (k, v, eq = same) => { if (v !== '' && v != null && !eq(v, x[k] ?? '')) d[k] = v; }, dg = (a, b) => a.replace(/\D/g, '').replace(/^(385|0)/, '') === String(b).replace(/\D/g, '').replace(/^(00385|385|0)/, '');
  for (const k of [...(r.full ? [] : ['first', 'last']), 'stay', 'home', 'course', 'year', 'mode', 'program']) set(k, r[k]);
  set('jmbag', r.jmbag, (a, b) => jm(a) === jm(b) && (jd(b).length === 10 || jd(a).length !== 10)); set('phone', r.phone, dg); set('email', r.email, (a, b) => mailsOf(a).every(e => mailsOf(b).includes(e)));
  if (r.choices.length && r.choices.map(c => nl(choiceT(c))).sort().join() !== (x.choices || []).map(c => nl(choiceT(c))).sort().join()) d.choices = r.choices.map(c => { const q = (x.choices || []).find(o => nl(choiceT(o)) === nl(choiceT(c))); return q?.slots ? { ...c, slots: clone(q.slots) } : c; });
  /* mjesto i termin: prazne ćelije zadržavaju ono što je već upisano */
  const p = r.p || (x.place ? { e: x.place, l: x.loc } : null); if (!p) return d;
  const mv = r.p && (nl(p.e) !== nl(x.place) || (p.l && nl(p.l) !== nl(x.loc))), y = { ...x, ...d }, nv = r.visits && !same(r.visits, x.visits), visits = r.visits || x.visits || ruleV(y) || VISITS[0], days = r.days || x.days || prk().days, start = !r.start || r.start === x.start ? x.start || '' : r.end ? r.start : nextVisit(r.start, visits, offOf(tOf(x)));
  if (mv) { d.place = p.e; d.loc = p.l || ''; d.slot = ''; const c = r.contact ? r : contactFor(p.e, p.l); d.contact = c.contact || ''; d.contactMail = c.contactMail || ''; } else if (r.p) { set('contact', r.contact); set('contactMail', r.contactMail); }
  if (!mv && !(r.start || r.end || nv || r.days)) return d;
  const o = { visits, days, start, end: r.end || (start !== (x.start || '') || Number(days) !== Number(x.days || days) || nv || !x.end ? endOf(start, days, visits, offOf(tOf(x))) : x.end) };
  for (const k in o) if (String(o[k]) !== String(x[k] ?? '')) d[k] = o[k];
  if (pomOf(x) && ['place', 'visits', 'start', 'end'].some(k => k in d)) { d.pom = ''; d.zah = ''; }
  if (mv && (x.status || 'sent') === 'sent') d.status = 'assigned'; return d;
}
/* ista osoba: JMBAG, zatim e-mail, a samo ime vrijedi kad u retku nema ni jednog ni drugog */
const DLAB = { first: 'ime', last: 'prezime', jmbag: 'JMBAG', phone: 'mobitel', email: 'e-mail', stay: 'boravište', home: 'prebivalište', course: 'kolegij', year: 'godina', mode: 'način', program: 'smjer', choices: 'odabir', place: 'mjesto prakse', loc: 'lokacija', contact: 'kontakt osoba', contactMail: 'mail kontakta', visits: 'dani dolaska', days: 'broj dana', start: 'početak', end: 'završetak' };
function impPlan() {
  const m = impT(), sh = m.sheets[m.si], key = [D.praksa, D.settings, m.v]; if (m._k && m._k.every((a, i) => a === key[i])) return m._p;
  const hd = Array.from(sh.rows[m.hi] || []), L = sh.rows.slice(m.hi + 1).map((c, i) => impRow(Array.from(c), m.map, hd, m.hi + 1 + i)).filter(Boolean), old = all('praksa', x => tOf(x) === m.term), taken = new Set();
  const rm = r => r.badM ? [] : mailsOf(r.email), idk = r => [jm(r.jmbag).length > 5 && 'j' + jm(r.jmbag), ...rm(r).map(e => 'm' + e)].filter(Boolean), nm = r => nl(`${r.first} ${r.last}`).split(' ').sort().join(' '), isP = (a, b) => !nl(a.first) || !nl(b.first) || nm(a) === nm(b) || nl(a.first).split(' ').some(w => nl(b.first).split(' ').includes(w)), nk = r => { const k = idk(r); return k.length ? k : ['n' + nm(r)]; };
  /* ista osoba dvaput u tablici: vrijedi zadnji redak */
  const seen = new Map(); for (let i = L.length - 1; i >= 0; i--) { const r = L[i], ks = nk(r).map(k => k + '|' + (r.course || '')), q = ks.map(k => seen.get(k)).find(o => o && isP(o, r)); if (q) { r.k = 'dup'; r.why = `Ponovljena prijava: vrijedi redak ${q.row}`; } else ks.forEach(k => seen.set(k, r)); }
  const byJ = new Map(), byM = new Map(), byN = new Map(), put1 = (M, k, x) => k && M.set(k, [...(M.get(k) || []), x]); for (const x of old) { if (jm(x.jmbag).length > 5) put1(byJ, jm(x.jmbag), x); mailsOf(x.email).forEach(e => put1(byM, e, x)); put1(byN, nm(x), x); }
  for (const pass of [1, 2]) for (const r of L) {
    if (r.k || r.x) continue; const free = a => (a || []).filter(x => !taken.has(x.id) && isP(x, r) && (pass > 1 || !r.course || same(x.course, r.course))), rank = a => a.sort((p, q) => (q.status !== 'sent') - (p.status !== 'sent') || (q.at || 0) - (p.at || 0))[0];
    let x = rank(free(byJ.get(jm(r.jmbag)))) || rank(free(rm(r).flatMap(e => byM.get(e) || [])));
    if (!x && !idk(r).length) { let a = free(byN.get(nm(r))); if (a.length > 1 && r.program) a = a.filter(y => y.program === r.program); if (a.length > 1) { r.k = 'err'; r.why = 'Više prijava s istim imenom. Upišite JMBAG ili e-mail.'; } else x = a[0]; }
    if (x) { taken.add(x.id); r.x = x; }
  }
  const nw = new Map();
  for (const r of L) {
    if (r.k) continue; const x = r.x, note = p => { if (!p?.e) return; const e = prk().employers.find(q => q.n === p.e); if (!e || (p.l && !e.loc.includes(p.l))) nw.set(p.e, new Set([...(nw.get(p.e) || []), ...(p.l ? [p.l] : [])])); };
    if (x) { if (x.status === 'done') { r.k = 'same'; r.why = 'Praksa je završena, ne mijenja se'; continue; } r.d = impDiff(r, x); r.k = Object.keys(r.d).length ? 'upd' : 'same'; if (r.k === 'upd' && !m.upd) { r.k = 'same'; r.why = 'Već postoji, ne mijenja se'; } }
    else if (!r.first || !r.last) { r.k = 'err'; r.why = 'Nedostaje ime ili prezime'; continue; }
    else {
      r.k = 'new'; const b = { first: r.first, last: r.last, jmbag: r.jmbag, phone: r.phone, email: r.email, stay: r.stay, home: r.home, course: r.course || kolOf({ ...r, term: m.term }), year: r.year, mode: r.mode || PNACIN[0], program: r.program, choices: r.choices, term: m.term, status: 'sent', src: 'excel', at: r.at ? +dayObj(r.at) : 0 };
      r.d = { ...b, ...impDiff(r, b) }; if (r.st && r.d.place) r.d.status = r.st;
      if (byJ.get(jm(r.jmbag))?.length) r.w.push('Isti JMBAG već ima druga prijava'); else if (idk(r).length && byN.get(nm(r))?.length) r.w.push('Isto ime već postoji s drugim JMBAG-om i mailom');
    }
    if (r.k === 'same') continue; const y = { ...(x || {}), ...r.d };
    if (jd(y.jmbag).length !== 10) r.w.push(y.jmbag ? 'JMBAG nema 10 znamenki' : 'Nema JMBAG-a'); if (!mailsOf(y.email).length && !r.badM) r.w.push('Nema e-maila'); if (!y.program) r.w.push('Nema smjera');
    if (!y.place && !y.choices?.length) r.w.push('Bez odabira poslodavca'); if (/^3\./.test(y.year) && [y.place, ...(y.choices || []).map(c => c.e)].some(e => prk().employers.find(q => q.n === e)?.dip)) r.w.push('Mjesto je samo za diplomski studij'); const dw = termWarn(y); if (dw) r.w.push(dw);
    if (r.d.place) note({ e: r.d.place, l: r.d.loc }); (r.d.choices || []).forEach(note);
  }
  m._k = key; return m._p = { L, nw, n: k => L.filter(r => r.k === k).length, w: L.filter(r => r.w.length && /new|upd/.test(r.k)).length };
}

/* ---------- prikaz ---------- */
const impTouch = o => { Object.assign(impT(), o); impT().v = (impT().v || 0) + 1; S.ui.impN = 0; draw(); };
const impPick = (t, c = 'pri') => h`<label class="btn ${c}">${ico('upload')}${t}<input type="file" accept=".xlsx,.xlsm,.csv,.tsv" data-change="impFile" hidden></label>`;
ACT.impGo = () => { S.ui.imp = { term: curT(), upd: true, add: true }; draw(); scrollTo(0, 0); };
ACT.impX = () => { S.ui.imp = null; draw(); scrollTo(0, 0); };
ACT.impOpen = () => { S.ui.imp = null; S.ui.pt = 'popis'; go('praksa'); scrollTo(0, 0); };
ACT.impFile = async (d, el) => {
  const f = el.files[0]; el.value = ''; if (!f) return; if (f.size > 6e6) fail('Datoteka je veća od 6 MB.'); if (/\.xls$/i.test(f.name)) fail('Ovo je stari oblik Excela (.xls). U Excelu odaberite Spremi kao, zatim .xlsx.');
  const buf = await f.arrayBuffer(), sheets = (/\.(csv|tsv|txt)$/i.test(f.name) ? readCsv(buf) : await readXlsx(buf)).map(s => ({ ...s, h: headOf(s.rows) })), ok = sheets.filter(s => s.h);
  if (!ok.length) fail('U tablici nisu prepoznati nazivi stupaca. Jedan redak mora sadržavati nazive kao što su Prezime, Ime, JMBAG i E-mail.');
  const cnt = s => s.rows.length - s.h.i, si = ok.indexOf([...ok].sort((a, b) => b.h.n - a.h.n || cnt(b) - cnt(a))[0]); S.ui.impF = ''; impTouch({ ...impT(), name: f.name, sheets: ok, si, hi: ok[si].h.i, map: ok[si].h.m, done: null }); scrollTo(0, 0);
};
ACT.impSheet = (d, el) => { const s = impT().sheets[+el.value]; impTouch({ si: +el.value, hi: s.h.i, map: s.h.m }); };
ACT.impTerm = (d, el) => impTouch({ term: el.value });
ACT.impUpd = (d, el) => impTouch({ upd: el.checked }); ACT.impAdd = (d, el) => { impT().add = el.checked; };
ACT.impMap = (d, el) => { const m = [...impT().map], v = el.value; if (v && v !== '-' && !MANY.includes(v)) m.forEach((f, i) => { if (f === v) m[i] = ''; }); m[+d.i] = v; impTouch({ map: m }); };
ACT.impF = d => { S.ui.impF = d.v; S.ui.impN = 0; draw(); }; ACT.impMore = () => { S.ui.impN = (S.ui.impN || 0) + 60; draw(); };
const IK = { new: ['Nova', 'ok'], upd: ['Ažurira se', ''], same: ['Bez promjene', ''], dup: ['Ne uvozi se', 'warn'], err: ['Ne uvozi se', 'warn'] };
function impView() {
  const m = impT(), top = h`<div class="acts">${btn('impX', S.route === 'uvoz' ? 'Natrag na uvoz' : 'Natrag na prijave', { icon: 'back' })}</div>`;
  if (m.done) return h`${top}${impDone(m.done)}`;
  if (!m.sheets) return h`${top}${card('Uvoz iz Excela', h`<div class="pad stack"><p>Unesite prijave i raspored prije nego što se studenti registriraju. Prepoznaju se tablica s odgovorima iz Google obrasca, vaša tablica s rasporedom i tablica izvezena iz ove aplikacije.</p><label class="drop">${ico('upload')}<span><b>Odaberite tablicu</b><small>Excel (.xlsx) ili CSV</small></span><input type="file" accept=".xlsx,.xlsm,.csv,.tsv" data-change="impFile" hidden></label><p class="muted">Prije spremanja vidite što je novo, što se mijenja i gdje nešto nedostaje. Tko već postoji neće se udvostručiti.</p><div class="acts">${btn('impTpl', 'Preuzmi praznu tablicu', { icon: 'download' })}</div></div>`)}`;
  const p = impPlan(), sh = m.sheets[m.si], hd = Array.from(sh.rows[m.hi] || []), cols = hd.map((c, i) => ({ i, t: tidy(c?.s), f: m.map[i] || '' })).filter(c => c.t), n1x = p.n('new'), n2 = p.n('upd'), bad = p.n('dup') + p.n('err'), F = S.ui.impF || '', l = p.L.filter(r => !F || (F === 'w' ? r.w.length > 0 && /new|upd/.test(r.k) : F === 'x' ? /dup|err/.test(r.k) : r.k === F)), lim = 60 + (S.ui.impN || 0), ban = cols.filter(c => c.f === '-'), un = cols.filter(c => !c.f);
  const eg = i => tidy(sh.rows.slice(m.hi + 1).find(r => tidy(r[i]?.s))?.[i]?.s).slice(0, 60), opts = c => [['', 'Ne uvozi'], ...(c.f === '-' ? [['-', 'Ne sprema se (osobni podatak)']] : Object.entries(IF))];
  return h`${top}<div class="stats">${stat('plus', 'Nove prijave', n1x, m.term)}${stat('edit', 'Ažuriraju se', n2, 'već su u bazi')}${stat('check', 'Bez promjene', p.n('same'), 'već su u bazi')}${stat('help', 'Ne uvozi se', bad, 'razlog je u popisu')}</div>
    ${card(m.name, h`<div class="grid2 pad">${field('impT', 'Semestar u koji se uvozi', m.term, { opts: impTerms(), change: 'impTerm' })}${m.sheets.length > 1 && field('impS', 'List u tablici', m.si, { opts: m.sheets.map((s, i) => [i, s.n]), change: 'impSheet' })}
      <div class="wide">${toggle('impU', 'Ažuriraj postojeće prijave', m.upd, { change: 'impUpd', hint: 'Prazne ćelije ne brišu ono što je već upisano.' })}${p.nw.size > 0 && toggle('impA', 'Dodaj nova mjesta na popis poslodavaca', m.add, { change: 'impAdd', hint: [...p.nw].map(([e, s]) => s.size ? `${e}: ${[...s].join(', ')}` : e).join(' · ') })}</div>
      ${ban.length > 0 && h`<p class="note ok wide"><span>Ne spremaju se osobni podaci koji za praksu nisu potrebni: ${ban.map(c => c.t).join(', ')}.</span></p>`}</div>
      <details class="grp" data-key="impcols"><summary><span><b>Prepoznati stupci: ${cols.length - un.length - ban.length} od ${cols.length}</b><small>${un.length ? `Ne uvoze se: ${un.map(c => c.t).join(', ').slice(0, 140)}` : 'Otvorite ako nešto treba ispraviti'}</small></span></summary><div class="grid2 pad">${cols.map(c => field('im' + c.i, c.t, c.f, { opts: opts(c), change: 'impMap', attr: `data-i="${c.i}"`, hint: eg(c.i) && `npr. ${eg(c.i)}` }))}</div></details>`, { side: impPick('Druga tablica', 'sm') })}
    ${S.ui.job && h`<p class="note">${S.ui.job}</p>`}
    <div class="acts impgo">${btn('impSave', n1x + n2 ? `Uvezi ${plural(n1x + n2, 'prijavu', 'prijave', 'prijava')}` : 'Nema ničega za uvoz', { cls: 'pri', icon: 'check', dis: !(n1x + n2) || !!S.ui.job })}</div>
    <div class="tabsx sm" role="group" aria-label="Prikaz">${[['', 'Sve', p.L.length], ['new', 'Nove', n1x], ['upd', 'Ažuriraju se', n2], ['w', 'S upozorenjem', p.w], ['x', 'Ne uvoze se', bad]].filter(x => !x[0] || x[2]).map(([v, t, n]) => h`<button type="button" data-act="impF" data-v="${v}" aria-pressed="${F === v ? 'true' : 'false'}" class="${F === v ? 'on' : ''}">${t} (${n})</button>`)}</div>
    ${card('', l.length ? h`<div class="rows">${l.slice(0, lim).map(r => { const y = { ...(r.x || {}), ...(r.d || {}) }, pl = y.place ? [choiceT({ e: y.place, l: y.loc }), term(y), y.visits].filter(Boolean).join(' · ') : (y.choices || r.choices || []).map(choiceT).join('; '), ch = r.k === 'upd' ? Object.keys(r.d).filter(k => DLAB[k]).map(k => DLAB[k]) : []; return h`<div class="row wrap" data-key="ir-${r.row}"><span><b>${pName(r) || pName(y) || r.jmbag || r.email}</b><small>${pl || splitProg(y.program).filter(Boolean).join(', ') || 'Bez odabira'}</small>${ch.length > 0 && h`<small>Mijenja se: ${ch.join(', ')}</small>`}${r.why && h`<small class="bad">${r.why}</small>`}${/new|upd/.test(r.k) && r.w.length > 0 && h`<small class="bad">${r.w.join(' · ')}</small>`}</span>${chip(IK[r.k][0], IK[r.k][1])}</div>`; })}</div>${l.length > lim && h`<div class="pad">${btn('impMore', `Prikaži još (${l.length - lim})`)}</div>`}` : h`<p class="pad muted">Nema prijava u ovom prikazu.</p>`)}`;
}

/* ---------- spremanje ---------- */
async function bulk(ops, label) { for (let i = 0; i < ops.length; i += 40) { S.ui.job = `${label}: ${Math.min(i + 40, ops.length)} od ${ops.length}`; changed(); try { await DB.bulk(ops.slice(i, i + 40)); } catch (e) { S.ui.job = ''; changed(); throw e; } } S.ui.job = ''; changed(); }
ACT.impSave = async () => {
  const m = impT(), p = impPlan(), a = p.L.filter(r => r.k === 'new' || r.k === 'upd'), id0 = rid('p'); if (!a.length || S.ui.job) return;
  const ops = [], undo = { add: [], upd: [] }; let emp0 = null;
  if (m.add && p.nw.size) { emp0 = clone(prk().employers); const l = clone(emp0); for (const [e, s] of p.nw) { let q = l.find(x => x.n === e); if (!q) l.push(q = { n: e, loc: [] }); for (const o of s) if (!q.loc.includes(o)) q.loc.push(o); } await prkSave({ employers: l }); }
  a.forEach((r, i) => { if (r.k === 'new') { const id = `${id0}${i.toString(36)}`; undo.add.push(id); ops.push({ op: 'set', c: 'praksa', i: id, d: { ...r.d, at: r.d.at || now() } }); } else { undo.upd.push([r.x.id, Object.fromEntries(Object.keys(r.d).map(k => [k, clone(r.x[k] ?? '')]))]); ops.push({ op: 'update', c: 'praksa', i: r.x.id, d: r.d }); } });
  await bulk(ops, 'Uvoz');
  /* studentima s računom javlja se novo mjesto i otvara dnevnik */
  for (const r of a) if (r.k === 'upd' && r.x.userId && (r.d.place || r.d.start)) { const y = one('praksa', r.x.id); notify(r.x.userId, `Raspored prakse: ${y.place}${y.start ? `, ${term(y)}` : ''}`, 'praksa'); await prkIntern(y); }
  const nw = undo.add.length, up = undo.upd.length; audit(`Uvoz iz Excela (${m.term}): novih ${nw}, ažuriranih ${up}`, 'Uspješno'); S.ui.pterm = m.term === prk().term ? '' : m.term; S.ui.ps = {};
  impTouch({ sheets: null, done: { nw, up, undo, emp0, term: m.term } }); scrollTo(0, 0); toast(`Uvezeno: ${nw + up}.`);
};
const impWait = t => all('praksa', x => tOf(x) === t && !x.userId && x.status !== 'done');
function impDone(d) {
  const w = impWait(d.term), ms = [...new Set(w.flatMap(x => mailsOf(x.email)))];
  return h`<div class="two w"><div class="stack">${card(d.off ? 'Uvoz je poništen' : 'Uvoz je gotov', h`<div class="pad stack">${d.off ? h`<p>${d.off}</p>` : h`<p>${[d.nw && plural(d.nw, 'nova prijava', 'nove prijave', 'novih prijava'), d.up && plural(d.up, 'ažurirana prijava', 'ažurirane prijave', 'ažuriranih prijava')].filter(Boolean).join(' i ')}, ${d.term}</p>`}<div class="acts">${btn('impOpen', 'Otvori prijave', { cls: 'pri', icon: 'list' })}${!d.off && uvO() && !DEMO && btn('uvPr', 'Dodaj ih i na kolegije', { icon: 'book' })}${!d.off && btn('impUndo', 'Poništi uvoz', { cls: 'redt' })}</div></div>`)}</div>
    <div class="stack">${card('Prije registracije studenata', h`<div class="pad stack"><p>${plural(w.length, 'student čeka', 'studenta čekaju', 'studenata čeka')} registraciju. Tko se prijavi Googleom, povezuje se sa svojom prijavom odmah. Tko koristi lozinku, povezuje se kad ga odobrite.</p>${toggle('impAuto', 'Automatski odobri studente s popisa', prk().auto, { change: 'impAuto', hint: 'Samo za prijavu Googleom, kad je potvrđeni mail isti kao u prijavi. Ostale odobravate vi.' })}<div class="acts">${btn('impMails', `Kopiraj mailove (${ms.length})`, { icon: 'copy', dis: !ms.length })}${btn('impInv', 'Kopiraj poziv', { icon: 'send' })}</div></div>`)}</div></div>`;
}
ACT.impAuto = async (d, el) => { const v = el.checked; await prkSave({ auto: v }); toast(v ? 'Studenti s popisa odobravaju se automatski.' : 'Studente odobravate vi.'); };
ACT.impMails = () => { const m = [...new Set(impWait(impT().done.term).flatMap(x => mailsOf(x.email)))]; return copy(m.join(', '), `Kopirano adresa: ${m.length}. Zalijepite ih u polje Bcc.`); };
ACT.impInv = () => copy(`Poštovani studenti,\n\notvoren je FAZOS KOMPAS, stranica na kojoj pratite svoju stručnu praksu: mjesto i termin, uputnicu, dolaske i dnevnik.\n\nStranica: ${location.origin}\n\nOdaberite Student i registrirajte se istom e-mail adresom koju ste upisali u prijavi za praksu. Najbrže je gumbom za prijavu Googleom. Vaša prijava već je u sustavu, ne trebate je slati ponovno.\n\nSrdačan pozdrav`, 'Poziv je kopiran.');
ACT.impUndo = () => confirmBox('Poništiti uvoz?', 'Nove prijave iz ove tablice bit će trajno obrisane, a ažuriranima se vraćaju prijašnji podaci.', 'Poništi uvoz', async () => {
  const m = impT(), { undo: u, emp0 } = m.done, keep = u.add.filter(i => one('praksa', i)?.userId), rm = u.add.filter(i => one('praksa', i) && !keep.includes(i));
  await bulk([...rm.map(i => ({ op: 'del', c: 'praksa', i })), ...u.upd.filter(([i]) => one('praksa', i)).map(([i, d]) => ({ op: 'update', c: 'praksa', i, d }))], 'Poništavanje'); if (emp0) await prkSave({ employers: emp0 });
  audit(`Poništen uvoz iz Excela: obrisano ${rm.length}, vraćeno ${u.upd.length}`, 'Uspješno'); impTouch({ done: { ...m.done, off: `Obrisano novih: ${rm.length}. Vraćeno na staro: ${u.upd.length}.${keep.length ? ` Zadržano jer se student već registrirao: ${keep.length}.` : ''}` } });
}, true);
/* prazna tablica: redak s primjerom preskače se pri uvozu */
ACT.impTpl = async () => { const e = prk().employers[0] || { n: 'Naziv tvrtke', loc: [''] }; saveFile('FAZOS KOMPAS tablica za uvoz.xlsx', await xlsx([['Prezime', 'Ime', 'JMBAG', 'E-mail', 'Mobitel', 'Adresa boravišta', 'Adresa prebivališta', 'Kolegij', 'Godina studija', 'Način studiranja', 'Smjer studija', 'Odabir studenta', 'Mjesto prakse', 'Lokacija', 'Kontakt osoba', 'Mail kontakt osobe', 'Dani dolaska', 'Broj dana', 'Početak', 'Završetak'], ['Primjer', 'Ovaj redak se ne uvozi', '0000000000', 'ime.prezime@gmail.com', '091 000 0000', 'Ulica 1, Osijek', 'Ulica 1, Osijek', KOLEGIJI[0], PGOD[0], PNACIN[0], SMJEROVI[0], `${e.n} – ${e.loc[0]}`, e.n, e.loc[0], 'Ime i prezime', 'kontakt@tvrtka.hr', VISITS[0], '12', `11.1.${YOF(1, prk().term)}.`, '']])); };
