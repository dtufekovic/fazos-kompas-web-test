'use strict';
/* Uvoz dnevnika prakse iz Worda. Obrazac fakulteta čita se u pregledniku, bez AI-ja i bez slanja dokumenata bilo kamo.
   U bazu odlazi tek pregledan i potvrđen popis. Student ne mora imati račun: zapisi stoje uz njegovu prijavu (vlasnik p-<prijava>)
   i postaju njegovi čim se račun poveže. */

/* osoba s računom ili student iz prijave koji se još nije registrirao */
const ghost = id => /^p-/.test(id || ''), gPrk = id => ghost(id) ? one('praksa', id.slice(2)) : null;
const osoba = id => one('users', id) || (x => x && { id, ghost: true, role: 'student', name: `${x.first} ${x.last}`, program: x.program || '', year: x.year || '', jmbag: x.jmbag || '' })(gPrk(id));

/* ---------- čitanje dokumenta: tekst s oznakama slika i kvačica ---------- */
const DW = { im: '\uE000', ch: '\uE002' }, DWP = /(?:click or tap here to enter text|click here to enter text|kliknite ili dodirnite ovdje[^.\n]{0,40}(?:tekst\w*)?|kliknite ovdje da biste unijeli tekst|dodirnite[^.\n]{0,20}za unos teksta)\.?/gi;
function dwText(doc) {
  const out = [], ln = n => n.localName, kid = (n, t) => [...n.children].find(c => ln(c) === t), blip = n => [...n.getElementsByTagName('*')].filter(b => ln(b) === 'blip' || ln(b) === 'imagedata').map(b => [...b.attributes].find(a => /^(embed|id)$/.test(a.localName) && /relationships/.test(a.namespaceURI || ''))?.value).filter(Boolean);
  const walk = (n, ph) => { for (const c of n.children) {
    const t = ln(c);
    if (/^(del|moveFrom|pPr|rPr|sectPr|tblPr|tcPr|trPr|instrText|Fallback)$/.test(t)) { if (t === 'pPr' && kid(c, 'numPr')) out.push('• '); continue; }
    if (t === 'sdt') { const p = kid(c, 'sdtPr'), q = p && kid(p, 'showingPlcHdr'), k = p && [...p.children].find(x => ln(x) === 'checkbox'); if (k) { const v = kid(k, 'checked'); out.push(DW.ch + (v && /^(1|true|on)$/.test([...v.attributes].find(a => a.localName === 'val')?.value || '1') ? '1' : '0')); continue; } const b = kid(c, 'sdtContent'); if (b) walk(b, ph || !!q); continue; }
    if (t === 'p') { walk(c, ph); out.push('\n'); continue; }
    if (t === 't') { out.push(c.textContent); continue; } if (t === 'tab') { out.push('\t'); continue; } if (t === 'br' || t === 'cr') { out.push('\n'); continue; } if (t === 'noBreakHyphen') { out.push('-'); continue; }
    if (t === 'drawing' || t === 'pict' || t === 'object') { if (!ph) for (const r of blip(c)) out.push(DW.im + r + DW.im); for (const x of [...c.getElementsByTagName('*')].filter(e => ln(e) === 'txbxContent')) walk(x, ph); continue; }
    walk(c, ph);
  } };
  walk([...doc.getElementsByTagName('*')].find(e => ln(e) === 'body') || doc.documentElement, false); return out.join('').replace(/\u00a0/g, ' ').replace(DWP, '').replace(/\r/g, '');
}
/* PDF istog obrasca: samo tekst, bez fotografija */
async function dwPdf(buf) { const { text } = await dwPdfText(buf, 80); if (text.replace(/\s/g, '').length < 200) fail('PDF nema teksta (skenirani ili slikani dokument).'); return text.replace(/([^\s.:;!?])[ \t]*\n[ \t]*(?=[a-zčćžšđ(])(?!na\s+radno|smjer)/g, '$1 '); }

/* ---------- prepoznavanje polja ---------- */
const DM = ['sijec', 'velja', 'ozuj', 'travn', 'svib', 'lipn', 'srpn', 'kolov', 'rujn', 'listop', 'stude', 'prosin'];
/* godina se dopunjava iz akademske godine prakse kad je student nije upisao */
function dwDate(s, tm) {
  const y = String(tm || '').match(/(\d{4})\.?\s*\/\s*(\d{4})/), t = norm(s).replace(/\s+/g, ' '); let m, d, mo, g;
  if (m = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)) [, g, mo, d] = m; else if (m = t.match(/(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]?\s*(\d{4}|\d{2}(?!\d))?/)) [, d, mo, g] = m;
  else if (m = t.match(/(\d{1,2})\s*\.?\s*([a-z]{4,12})\.?\s*(\d{4})?/)) { d = m[1]; mo = DM.findIndex(q => m[2].startsWith(q.slice(0, 5)) || q.startsWith(m[2].slice(0, 5))) + 1; g = m[3]; }
  d = +d; mo = +mo; if (!d || !mo || mo > 12 || d > 31) return ''; g = g ? +(g.length === 2 ? '20' + g : g) : y ? +(mo >= 9 ? y[1] : y[2]) : new Date().getFullYear();
  const o = new Date(g, mo - 1, d); return o.getDate() === d && o.getMonth() === mo - 1 ? isoDay(o) : '';
}
const dwClean = s => s.replace(new RegExp(`${DW.im}[^${DW.im}]*${DW.im}|${DW.ch}[01]?`, 'g'), '').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^•\s*$/gm, '').trim();
const dwIm = s => [...s.matchAll(new RegExp(`${DW.im}([^${DW.im}]+)${DW.im}`, 'g'))].map(m => m[1]);
function dwParse(t) {
  t = t.replace(DWP, '');
  const PL = /na\s+radnom?\s*mjestu\s*(?:\([^)]*\))?\s*:?/i, TX = /opis\s+(?:provedenih\s+|obavljenih\s+|izvr[sš]enih\s+)?poslova\s*(?:\([^)]*\))?\s*:?/i, FO = /fotodokumentacija\s*(?:[-–—]?[^:]{0,40}:[^:]{0,80}?sheme\s*\)?\s*:?|[^:\n]*:?)/i;
  const ds = [...t.matchAll(/^[ \t•*]*(\d{1,2})[ \t]*\.?[ \t]*radni[ \t]+dan[ \t]*[-–:.,]?[ \t]*(?:datum)?[ \t]*:?/gim)], e = t.search(/vrednovanje\s+postignu[cć]a|ostvareni\s+ishodi/i), end = e < 0 ? t.length : e, head = t.slice(0, ds[0]?.index ?? end), one1 = r => { const m = head.match(r); return m ? dwClean(m[1]).replace(/\n+/g, ' ').trim() : ''; };
  const days = ds.filter(m => m.index < end).map((m, i, a) => {
    const s = t.slice(m.index + m[0].length, a[i + 1]?.index ?? end), p = s.match(PL), x = s.match(TX), f = s.match(FO), pi = p ? p.index : -1, xi = x ? x.index : -1, fi = f ? f.index : s.length;
    const raw1 = dwClean(s.slice(0, Math.min(...[pi, xi, fi].filter(v => v >= 0)))), place = p ? dwClean(s.slice(pi + p[0].length, xi > pi ? xi : fi)) : '', body = dwClean(x ? s.slice(xi + x[0].length, fi > xi ? fi : s.length) : p ? '' : s.slice(0, fi)), cap = f ? dwClean(s.slice(fi + f[0].length)) : '';
    return { n: +m[1], raw: raw1.split('\n')[0].slice(0, 80), extra: raw1.split('\n').slice(1).join('\n').trim(), place: place.replace(/\n+/g, ', ').slice(0, 200), text: [body, cap && `Uz fotografije: ${cap}`].filter(Boolean).join('\n\n'), im: dwIm(s) };
  }).map(d => ({ ...d, text: [d.extra, d.text].filter(Boolean).join('\n') }));
  const tail = e < 0 ? '' : t.slice(e), boxes = [...tail.matchAll(new RegExp(`${DW.ch}([01])|([☐☒☑✓✔])`, 'g'))].map(m => m[1] ? m[1] === '1' : m[2] !== '☐');
  const full = head.match(/(?:sveu[cč]ili[sš]ni\s+)?(prijediplomski|preddiplomski|diplomski)[^\n]*/i)?.[0] || '';
  return { name: one1(/ime\s+i\s+prezime[^:\n]*:([\s\S]*?)(?=\n[^\n]*(?:sveu[cč]ili[sš]ni|smjer|studij|podaci\s+o)|$)/i).slice(0, 90), study: `${full} ${head.match(/smjer\s*:?\s*([^,\n]+)/i)?.[0] || ''}`.trim(), term: (m => m ? `${m[1].toLowerCase()} semestar` : '')(head.match(/semestar\s*:?\s*(zimski|ljetni)/i)), emp: one1(/naziv\s+ili\s+ime\s+poslodavca\s*:?([\s\S]*?)(?=adresa\s*\(|$)/i).slice(0, 160), addr: one1(/adresa\s*\(sjedi[sš]te\)\s*poslodavca\s*:?([\s\S]*?)(?=stru[cč]na\s+praksa\s+je|$)/i).slice(0, 200), per: one1(/obavljana\s+od[^:]*:?([\s\S]*?)(?=napomena|$)/i).slice(0, 80), days, ish: boxes.map((v, i) => v ? i : -1).filter(i => i >= 0), form: ds.length > 0 };
}

/* ---------- čiji je dnevnik ---------- */
const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
const dwNm = s => nl(String(s).replace(/\d+/g, ' ')).split(' ').filter(w => w.length > 1).sort();
function dwMatch(r, l) {
  const j = `${r.f} ${r.name}`.match(/(?<!\d)\d{10}(?!\d)/)?.[0], byJ = j ? l.filter(x => jm(x.jmbag) === jm(j)) : []; if (byJ.length === 1) return [byJ[0], 'ok'];
  const pr = progOf(r.study, ''), pick = a => { if (a.length > 1 && pr) { const b = a.filter(x => x.program === pr); if (b.length) a = b; } return a.length === 1 ? a[0] : null; };
  for (const [src, sure] of [[r.name, true], [r.f.replace(/\.[a-z]+$/i, '').split('/').pop(), false]]) {
    const w = dwNm(src); if (!w.length) continue; const k = w.join(' '), P = l.map(x => [x, dwNm(`${x.first} ${x.last}`)]).filter(([, p]) => p.length > 1);
    let x = pick(P.filter(([, p]) => p.join(' ') === k).map(q => q[0])); if (x) return [x, sure ? 'ok' : 'warn'];
    x = pick(P.filter(([, p]) => p.every(v => w.includes(v)) || (w.length > 1 && w.every(v => p.includes(v)))).map(q => q[0])); if (x) return [x, 'warn'];
    if (sure && w.length > 1) { x = pick(P.filter(([, p]) => lev(p.join(' '), k) <= 2).map(q => q[0])); if (x) return [x, 'warn']; }
  }
  return [null, 'bad'];
}
const dw = () => S.ui.dw, dwPool = () => all('praksa', x => tOf(x) === dw().term && x.place && x.status !== 'sent');
const dwInt = x => x && (all('internships', i => i.praksaId === x.id)[0] || (x.userId && all('internships', i => i.userId === x.userId && !i.praksaId)[0]) || null);
/* što treba pogledati prije spremanja */
function dwCheck(r) {
  const x = one('praksa', r.pid), it = dwInt(x), seen = {}; r.w = []; let n = 0;
  for (const d of r.days) {
    d.w = []; d.dup = false; if (!d.date) d.w.push(d.raw ? `Datum nije čitljiv: „${d.raw}”` : 'Nema datuma'); if (!d.text) d.w.push('Nema opisa');
    if (d.date) { if (seen[d.date]) d.w.push('Isti datum kao drugi dan'); seen[d.date] = 1; if (d.date > isoDay()) d.w.push('Datum je u budućnosti'); if (x?.start && (d.date < x.start || x.end && d.date > x.end)) d.w.push('Izvan razdoblja prakse'); if ([0, 6].includes(dayObj(d.date).getDay())) d.w.push('Vikend'); if (it && one('logs', `${it.id}_${d.date}`)) d.dup = true; }
    d.ok = !!d.date && !!d.text && !d.dup && d.date <= isoDay() && !d.w.some(w => /^Isti/.test(w)); if (d.off) d.ok = false; if (d.ok) n++;
  }
  r.n = n; const m = Number(x?.days) || 12, dup = r.days.filter(d => d.dup).length, bad = r.days.filter(d => !d.ok && !d.dup && !d.off && (d.text || d.raw)).length;
  if (r.err) return; if (!x) r.w.push(r.name ? `Nema prijave za: ${r.name}` : 'U dokumentu nema imena'); else if (r.conf === 'warn') r.w.push(`Provjerite osobu: u dokumentu piše „${r.name || 'bez imena'}”`);
  if (x) { const p = progOf(r.study, x.year); if (p && x.program && p !== x.program) r.w.push(`Drugi smjer: ${shortP(p)}`); if (r.emp && !dwSame(r.emp, x)) r.w.push(`Drugi poslodavac: ${r.emp}`); if (n + dup < m) r.w.push(`Ispunjeno ${n + dup} od ${m} dana`); if (r.two) r.w.push('Dva dokumenta za istu osobu'); }
  if (bad) r.w.push(plural(bad, 'dan se ne uvozi', 'dana se ne uvoze', 'dana se ne uvozi')); if (dup) r.w.push(`Već u aplikaciji: ${plural(dup, 'dan', 'dana', 'dana')}`);
}
const dwSame = (e, x) => { const a = findEmp(e); if (a) return a === x.place; const p = pKey(x.place), q = pKey(e); return !q || p.includes(q) || q.includes(p) || nl(e).split(' ').some(w => w.length > 3 && nl(x.place).split(' ').includes(w)); };
function dwAll() { const by = new Map(); dw().l.forEach(r => { r.two = false; if (r.pid) by.set(r.pid, [...(by.get(r.pid) || []), r]); dwCheck(r); }); for (const a of by.values()) if (a.length > 1) { const b = [...a].sort((p, q) => q.n - p.n)[0]; a.forEach(r => { r.two = true; if (r.on === undefined) r.on = r === b; dwCheck(r); }); } dw().l.forEach(r => { if (r.on === undefined) r.on = !r.err && !!r.pid && r.n > 0 && r.conf === 'ok'; }); }
const dwK = r => r.err || !r.pid || !r.n ? 'bad' : r.w.length ? 'warn' : 'ok';

/* ---------- odabir datoteka ---------- */
ACT.dwGo = () => { S.ui.dw = { term: curT(), l: null, foto: true, st: 'sent' }; go('dnevnici'); scrollTo(0, 0); };
ACT.dwX = () => { S.ui.dw = null; draw(); scrollTo(0, 0); };
ACT.dwFile = async (d, el) => {
  const fs = [...el.files]; el.value = ''; if (!fs.length) return; if (fs.some(f => f.size > 7e8)) fail('Datoteka je veća od 700 MB. Podijelite dnevnike u više ZIP-ova ili odaberite Word dokumente izravno.');
  await loadScript('vendor/jszip.min.js'); const src = [], skip = /(^|\/)(__MACOSX|\.|~\$)/;
  const zipIn = async (buf, pre, lvl) => { let z; try { z = await JSZip.loadAsync(buf); } catch { fail(`${pre || 'ZIP'} se ne može otvoriti. Napravite ga ponovno.`); } for (const f of Object.values(z.files)) { if (f.dir || skip.test(f.name)) continue; if (/\.zip$/i.test(f.name) && lvl < 2) await zipIn(await f.async('arraybuffer'), f.name, lvl + 1); else src.push({ f: f.name, get: () => f.async('arraybuffer') }); } };
  for (const f of fs) if (/\.zip$/i.test(f.name)) await zipIn(await f.arrayBuffer(), f.name, 0); else src.push({ f: f.name, get: () => f.arrayBuffer() });
  if (!src.length) fail('U odabranoj datoteci nema dokumenata.'); if (src.length > 600) fail('Odjednom se može učitati najviše 600 dokumenata.');
  const o = dw(), l = []; o.job = 'Čitam dokumente…'; draw();
  for (const [i, s] of src.entries()) {
    o.job = `Čitam dokumente: ${i + 1} od ${src.length}`; if (i % 4 === 0) { changed(); await new Promise(r => setTimeout(r)); } const r = { ...s, days: [], ish: [], w: [], name: '', study: '', emp: '', conf: 'bad', n: 0 };
    try { const x = /\.docx$/i.test(s.f) ? await dwDocx(await s.get()) : /\.pdf$/i.test(s.f) ? await dwPdf(await s.get()) : fail(/\.doc$/i.test(s.f) ? 'Stari oblik Worda (.doc). Otvorite ga u Wordu i spremite kao .docx.' : 'Nije Word dokument (.docx).'); Object.assign(r, dwParse(x)); if (!r.form) fail('Nije prepoznat obrazac dnevnika: nema oznaka „1. radni dan”.'); r.pdf = /\.pdf$/i.test(s.f); r.days = r.days.map(d => ({ ...d, date: dwDate(d.raw, o.term) })).filter(d => d.text || d.raw || d.place || d.im.length); if (!r.days.length) fail('Obrazac je prazan.'); }
    catch (e) { r.err = e?.code === 'user' ? e.message : 'Dokument se ne može pročitati.'; }
    l.push(r);
  }
  const P = dwPool(); l.forEach(r => { if (r.err) return; const [x, c] = dwMatch(r, P); r.pid = x?.id || ''; r.conf = c; }); o.l = [...(o.l || []), ...l]; o.job = ''; o.v = ''; dwAll(); draw(); scrollTo(0, 0);
};
async function dwDocx(buf) { const z = await JSZip.loadAsync(buf), f = z.file('word/document.xml'); if (!f) fail('Nije Word dokument (.docx).'); return dwText(parseX(await f.async('string'))); }
ACT.dwT = (d, el) => { dw()[d.k] = el.type === 'checkbox' ? el.checked : el.value; if (d.k === 'term') { const P = dwPool(); (dw().l || []).forEach(r => { if (!r.err) { const [x, c] = dwMatch(r, P); r.pid = x?.id || ''; r.conf = c; r.on = undefined; r.days.forEach(q => { q.date = dwDate(q.raw, dw().term); }); } }); if (dw().l) dwAll(); } draw(); };
ACT.dwV = d => { dw().v = d.v; draw(); };
ACT.dwOn = (d, el) => { const r = dw().l[+d.i]; r.on = el.checked; if (el.checked && r.two) dw().l.forEach(q => { if (q !== r && q.pid === r.pid) q.on = false; }); draw(); };

/* ---------- pregled ---------- */
const DWK = { ok: ['Spremno', ''], warn: ['Provjerite', 'warn'], bad: ['Ne uvozi se', 'miss'] };
const imps = () => { const m = new Map(); for (const l of all('logs', l => l.src === 'word' && l.imp)) { const o = m.get(l.imp) || { id: l.imp, at: l.at, n: 0, u: new Set() }; o.n++; o.u.add(l.internshipId); m.set(l.imp, o); } return [...m.values()].sort((a, b) => b.at - a.at); };
function dwView() {
  const o = dw(), top = h`<div class="acts">${btn('dwX', S.route === 'uvoz' ? 'Natrag na uvoz' : 'Natrag na dnevnike', { icon: 'back' })}</div>`, pick = (t, c) => h`<label class="${c}">${ico('upload')}${t}<input type="file" accept=".zip,.docx,.pdf" multiple data-change="dwFile" hidden></label>`, im = imps();
  if (o.job) return h`${top}${card('Uvoz dnevnika iz Worda', h`<div class="pad"><p class="note ok"><span><b>${o.job}</b><br>Ne zatvarajte stranicu.</span></p></div>`)}`;
  if (!o.l) return h`${top}<div class="two w"><div class="stack">${card('Uvoz dnevnika iz Worda', h`<div class="pad stack"><p>Učitajte dnevnike koje su studenti ispunili na obrascu fakulteta. Aplikacija prepoznaje studenta i svaki od 12 radnih dana: datum, radno mjesto, opis poslova i fotografije.</p>${pick(h`<span><b>Odaberite dnevnike</b><small>ZIP ili više Word dokumenata odjednom</small></span>`, 'drop')}${field('dwTe', 'Semestar', o.term, { opts: terms(), change: 'dwT', attr: 'data-k="term"' })}<p class="muted">Dokumenti se čitaju na vašem uređaju i nikamo se ne šalju. Prije spremanja vidite tko je prepoznat i što nedostaje.</p></div>`)}</div>
    <div class="stack">${card('Za sigurno prepoznavanje', h`<div class="pad stack"><ul class="tips"><li>Student mora biti raspoređen u odabranom semestru. Račun mu ne treba, dnevnik ga čeka.</li><li>Ime u dokumentu treba biti kao u prijavi. Pomaže i JMBAG u nazivu datoteke.</li><li>Datumi mogu biti upisani na bilo koji način, npr. 9.11.2026. ili 9. studenoga.</li><li>PDF se čita bez fotografija, a skenirani i rukom pisani dnevnici ne mogu se pročitati.</li></ul></div>`)}${im.length > 0 && card('Prijašnji uvozi', h`<div class="rows">${im.map(q => h`<div class="row wrap" data-key="${q.id}"><span><b>${plural(q.u.size, 'dnevnik', 'dnevnika', 'dnevnika')}</b><small>${fmtDay(q.at)} ${fmtTime(q.at)} · ${plural(q.n, 'zapis', 'zapisa', 'zapisa')}</small></span>${btn('dwUndo', 'Poništi', { cls: 'sm redt', data: { id: q.id } })}</div>`)}</div>`)}</div></div>`;
  const l = o.l.map((r, i) => ({ r, i, k: dwK(r) })), c = k => l.filter(q => q.k === k).length, on = l.filter(q => q.r.on && q.k !== 'bad'), dn = sum(on.map(q => q.r.n)), ph = o.foto ? sum(on.map(q => sum(q.r.days.filter(d => d.ok).map(d => d.im.length)))) : 0, v = o.v || '', F = l.filter(q => !v || q.k === v).sort((a, b) => 'warn ok bad'.indexOf(a.k) - 'warn ok bad'.indexOf(b.k)), miss = dwPool().filter(x => !o.l.some(r => r.pid === x.id) && !logsOf(dwInt(x)).length);
  return h`${top}<div class="stats">${stat('check', 'Spremno', c('ok'), 'prepoznato bez primjedbi')}${stat('help', 'Provjerite', c('warn'), 'nešto odudara')}${stat('x', 'Ne uvozi se', c('bad'), 'razlog je u popisu')}${stat('people', 'Još nema dnevnika', miss.length, `od ${dwPool().length} raspoređenih`)}</div>
    ${card('Što se sprema', h`<div class="grid2 pad">${field('dwTe', 'Semestar', o.term, { opts: terms(), change: 'dwT', attr: 'data-k="term"' })}${field('dwSt', 'Nakon uvoza', o.st, { opts: [['sent', 'Mentor ih treba pregledati'], ['approved', 'Mentor ih je već pregledao, spremi kao odobrene']], change: 'dwT', attr: 'data-k="st"', hint: isLim() ? 'Kao suradnik možete spremiti samo za pregled.' : '' })}<div class="wide">${toggle('dwFo', 'Uvezi i fotografije', o.foto, { change: 'dwT', data: { k: 'foto' }, hint: ph ? `${plural(ph, 'fotografija', 'fotografije', 'fotografija')}, oko ${Math.max(1, Math.round(ph * .14))} MB prostora${ph * .14 > 400 ? '. Besplatni paket ima ukupno 1 GB, pa uvezite dio bez fotografija ili pričekajte Pro paket' : ''}` : 'U odabranim dnevnicima nema fotografija.' })}${toggle('dwDo', 'Upiši i dolaske na praksu', !!o.dol, { change: 'dwT', data: { k: 'dol' }, hint: 'Za poslodavce koji nemaju račun. Dani koje je poslodavac već upisao ne mijenjaju se.' })}</div><p class="muted wide">U obrascu nema sati, pa se svaki dan vodi kao 8 sati (08:00 – 16:00). Uz zapis piše da je iz Worda.</p></div>`, { side: h`<label class="btn sm">${ico('plus')}Dodaj još<input type="file" accept=".zip,.docx,.pdf" multiple data-change="dwFile" hidden></label>` })}
    <div class="acts impgo">${btn('dwSave', on.length ? `Uvezi ${plural(on.length, 'dnevnik', 'dnevnika', 'dnevnika')} (${plural(dn, 'dan', 'dana', 'dana')})` : 'Odaberite dnevnike za uvoz', { cls: 'pri', icon: 'check', dis: !on.length })}</div>
    <div class="tabsx sm" role="group" aria-label="Prikaz">${[['', 'Svi', l.length], ['ok', 'Spremno', c('ok')], ['warn', 'Provjerite', c('warn')], ['bad', 'Ne uvozi se', c('bad')]].filter(x => !x[0] || x[2]).map(([k, t, n]) => h`<button type="button" data-act="dwV" data-v="${k}" aria-pressed="${v === k ? 'true' : 'false'}" class="${v === k ? 'on' : ''}">${t} (${n})</button>`)}</div>
    ${card('', h`<div class="rows">${F.map(({ r, i, k }) => { const x = one('praksa', r.pid); return h`<div class="row wrap" data-key="dw-${i}">${k !== 'bad' && h`<input type="checkbox" class="pck" id="dw-${i}" aria-label="Uvezi: ${x ? pName(x) : r.f}" ${raw(r.on ? 'checked' : '')} data-change="dwOn" data-i="${i}">`}<button type="button" class="lnk" data-act="dwOpen" data-i="${i}"><b>${x ? pName(x) : r.name || r.f.split('/').pop()}</b><small>${[x && x.place, !r.err && `${plural(r.n, 'dan', 'dana', 'dana')} za uvoz`, r.f.split('/').pop()].filter(Boolean).join(' · ')}</small>${(r.err || r.w.length > 0) && h`<small class="bad">${r.err || r.w.join(' · ')}</small>`}</button>${chip(DWK[k][0], DWK[k][1])}</div>`; })}</div>`)}
    ${miss.length > 0 && h`<details class="card grp"><summary><span><b>Još nema dnevnika: ${miss.length}</b><small>raspoređeni studenti bez dokumenta i bez zapisa u aplikaciji</small></span></summary><div class="rows">${miss.sort((a, b) => pName(a).localeCompare(pName(b), 'hr')).map(x => h`<div class="row"><span><b>${pName(x)}</b><small>${x.place}</small></span></div>`)}</div></details>`}`;
}
ACT.dwOpen = d => openModal(() => {
  const r = dw()?.l?.[+d.i]; if (!r) return null; const P = dwPool().sort((a, b) => pName(a).localeCompare(pName(b), 'hr')), x = one('praksa', r.pid);
  return { title: r.name || r.f.split('/').pop(), body: h`${r.err ? h`<p class="note bad"><span><b>${r.err}</b><br>${r.f}</span></p>` : h`${field('dwP', 'Student u prijavama', r.pid, { opts: [['', 'Odaberite studenta'], ...P.map(p => [p.id, `${pName(p)} · ${shortP(p.program || '')} · ${p.place}`])], change: 'dwPick', attr: `data-i="${d.i}"` })}
    <div class="rows flat">${[['U dokumentu', [r.name, r.study].filter(Boolean).join(', ')], ['Poslodavac u dokumentu', [r.emp, r.addr].filter(Boolean).join(', ')], ['Razdoblje u dokumentu', r.per], ['Ishodi koje je nastavnik označio', r.ish.map(k => k + 1).join(', ')], ['Datoteka', r.f]].map(([l, t]) => t && h`<div class="row"><span><small>${l}</small><b>${t}</b></span></div>`)}</div>${r.w.length > 0 && h`<p class="note"><span>${r.w.map((w, k) => h`${k > 0 && h`<br>`}${w}`)}</span></p>`}
    <h4>Dani</h4><div class="stack">${r.days.map((q, k) => h`<div class="dwd ${q.ok ? '' : 'off'}" data-key="dwd-${k}"><div class="inl">${field(`dwD${k}`, `${q.n}. radni dan`, q.date, { type: 'date', change: 'dwDay', attr: `data-i="${d.i}" data-k="${k}" max="${isoDay()}"` })}${!q.dup && btn('dwOff', q.off ? 'Uključi' : 'Izostavi', { cls: 'sm', data: { i: d.i, k } })}</div>${(q.w.length > 0 || q.dup) && h`<small class="bad">${[...q.w, q.dup && 'Već je u aplikaciji, ne mijenja se'].filter(Boolean).join(' · ')}</small>`}${q.place && h`<p class="muted">${ico('pin')} ${q.place}</p>`}<details><summary>${q.text ? `${q.text.slice(0, 110)}${q.text.length > 110 ? '…' : ''}` : 'Bez opisa'}</summary>${para(q.text)}</details>${q.im.length > 0 && !r.pdf && h`<small>${plural(q.im.length, 'fotografija', 'fotografije', 'fotografija')}</small>`}</div>`)}</div>`}`,
    foot: btn('close', 'Gotovo', { cls: 'pri' }) };
}, { wide: true });
ACT.dwPick = (d, el) => { const r = dw().l[+d.i]; r.pid = el.value; r.conf = el.value ? 'ok' : 'bad'; r.on = !!el.value; dwAll(); draw(); };
ACT.dwDay = (d, el) => { const r = dw().l[+d.i]; r.days[+d.k].date = el.value; dwAll(); draw(); };
ACT.dwOff = d => { const q = dw().l[+d.i].days[+d.k]; q.off = !q.off; dwAll(); draw(); };

/* ---------- spremanje ---------- */
async function dwPhotos(r) {
  const z = await JSZip.loadAsync(await r.get()), rf = z.file('word/_rels/document.xml.rels'), rel = rf ? Object.fromEntries([...parseX(await rf.async('string')).getElementsByTagName('*')].filter(e => e.localName === 'Relationship').map(e => [e.getAttribute('Id'), e.getAttribute('Target')])) : {}, M = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', gif: 'gif', bmp: 'bmp', webp: 'webp' }; let bad = 0;
  return { bad: () => bad, get: async id => { const t = rel[id], f = t && z.file(t.startsWith('/') ? t.slice(1) : `word/${t}`), m = M[t?.split('.').pop().toLowerCase()]; if (!f) return ''; if (!m) { bad++; return ''; } const b = await f.async('blob'); if (b.size < 2500) return ''; try { return (await putImage(await shrink(new File([b], 'f', { type: 'image/' + m }), 1200))).id; } catch { bad++; return ''; } } };
}
ACT.dwSave = async () => {
  const o = dw(), l = o.l.filter(r => r.on && dwK(r) !== 'bad'), imp = rid('w'), st = isLim() ? 'sent' : o.st, men = new Map(); let n = 0, ph = 0, bad = 0; if (!l.length || o.job) return;
  try {
    for (const [i, r] of l.entries()) {
      o.job = `Spremam dnevnike: ${i + 1} od ${l.length}`; changed(); const x = one('praksa', r.pid), uid = x.userId || 'p-' + x.id, { mid, hid } = menOf(x), old = dwInt(x), iid = old?.id || rid('n'), ops = [], pics = o.foto && !r.pdf && r.days.some(d => d.ok && d.im.length) ? await dwPhotos(r) : null;
      if (!old) ops.push({ op: 'set', c: 'internships', i: iid, d: { place: x.place, city: x.loc || '', mentorId: mid, holderId: hid, prog: x.program || '', kx: kIx(x), start: x.start || r.days.find(d => d.ok).date, total: (x.days || 12) * 8, userId: uid, praksaId: x.id, employerId: all('employers', e => norm(e.name) === norm(x.place))[0]?.id || '', status: 'active', imp, at: now(), ...(r.ish.length && { ishW: r.ish }) } });
      else if (r.ish.length) ops.push({ op: 'update', c: 'internships', i: iid, d: { ishW: r.ish } });
      for (const d of r.days.filter(q => q.ok)) { const photos = []; if (pics) for (const im of d.im.slice(0, 10)) { const p = await pics.get(im); if (p) photos.push(p); } ph += photos.length; n++; ops.push({ op: 'set', c: 'logs', i: `${iid}_${d.date}`, d: { internshipId: iid, userId: old?.userId || uid, mentorId: old ? old.mentorId || '' : mid, holderId: old ? old.holderId || '' : hid, date: d.date, in: '08:00', out: '16:00', where: d.place, text: d.text.slice(0, 12000), tools: '', learned: '', photos, status: st, src: 'word', imp, at: now() } }); }
      if (o.dol) { const a = dolOf(x), days = { ...a.days }; for (const d of r.days.filter(q => q.ok)) if (days[d.date] === undefined) days[d.date] = 1; if (!a.ok) ops.push({ op: 'set', c: 'dolasci', i: x.id, d: { place: x.place, days, note: a.note || '', ok: false } }); }
      for (let k = 0; k < ops.length; k += 40) await DB.bulk(ops.slice(k, k + 40)); bad += pics?.bad() || 0; if (st === 'sent') for (const m of new Set([mid, hid].filter(Boolean))) men.set(m, (men.get(m) || 0) + 1); if (x.userId) notify(x.userId, 'Vaš dnevnik prakse iz Worda unesen je u KOMPAS. Pogledajte zapise.', 'dnevnik'); r.done = true; r.on = false;
    }
  } finally { o.job = ''; if (l.some(r => r.done)) { o.l = o.l.filter(r => !r.done); dwAll(); } changed(); }
  for (const [m, k] of men) notify(m, `Za pregled su stigli dnevnici iz Worda: ${k}`, 'dnevnici'); audit(`Uvezeno dnevnika iz Worda: ${l.length}, zapisa ${n}`, 'Uspješno'); await DB.pull(true);
  if (!o.l.length) S.ui.dw = null; draw(); scrollTo(0, 0); toast(`Uvezeno: ${plural(l.length, 'dnevnik', 'dnevnika', 'dnevnika')}, ${plural(n, 'dan', 'dana', 'dana')}${ph ? `, ${plural(ph, 'fotografija', 'fotografije', 'fotografija')}` : ''}.${bad ? ` Fotografija koje se ne mogu otvoriti: ${bad}.` : ''}`);
};
ACT.dwUndo = d => { const a = all('logs', l => l.imp === d.id), del1 = a.filter(l => l.status === 'sent' || !l.scores && !l.gradedAt), keep = a.length - del1.length; confirmBox('Poništiti uvoz?', `Trajno se briše ${plural(del1.length, 'zapis', 'zapisa', 'zapisa')} iz Worda, s fotografijama.${keep ? ` Ostaje ${plural(keep, 'zapis koji je', 'zapisa koje je', 'zapisa koje je')} mentor već pregledao.` : ''} Word dokumenti ostaju kod vas i možete ih ponovno uvesti.`, 'Poništi uvoz', async () => {
  const left = new Set(all('logs', l => !del1.includes(l)).map(l => l.internshipId)), ops = [...del1.map(l => ({ op: 'del', c: 'logs', i: l.id })), ...all('internships', i => i.imp === d.id && !left.has(i.id)).map(i => ({ op: 'del', c: 'internships', i: i.id }))], ph = del1.flatMap(l => l.photos || []); await bulk(ops, 'Brišem');
  for (let i = 0; i < ph.length; i += 500) await api('slike', { paths: ph.slice(i, i + 500) }).catch(() => { }); audit(`Poništen uvoz dnevnika: ${del1.length} zapisa`, 'Uspješno'); await DB.pull(true); toast('Uvoz je poništen.'); }, true); };
/* kartica u dnevnicima administratora */
const dwCard = () => role() === 'admin' && card('Dnevnici iz Worda', h`<div class="pad stack"><p>Imate dnevnike na obrascu fakulteta? Učitajte ih sve odjednom, a aplikacija ih rasporedi po studentima i danima.</p><div class="acts">${btn('dwGo', 'Uvezi iz Worda', { icon: 'upload', cls: 'pri' })}</div></div>`);
