'use strict';
/* Prijavni obrazac za zimski i ljetni semestar: pravila administratora, mogući počeci prakse i slobodna mjesta.
   Isti izračun radi i baza pri spremanju prijave (migracija 30), pa dvije istodobne prijave ne mogu zauzeti isto mjesto. */

/* ---------- pravila semestra: settings/praksa, obr[semestar] ---------- */
const FR0 = { from: '', until: '', s: '', z: '', off: [], k: 'tj', n: '', e: {}, txt: '' };
const FRK = { tj: 'Svaki tjedan', blok: 'U blokovima, idući počinje kad prethodni završi', dan: 'Svaki dan dolaska' };
const FRT = 'Prije prijave proučite poslodavce i lokacije, a zatim odaberite gdje i kada želite odraditi praksu. Obrazac ispunjavaju svi studenti kolegija Stručna praksa, redoviti i izvanredni. Studente koji se ne prijave raspoređuje koordinator.';
/* u pregledu obrasca vrijede i još nespremljena pravila */
const frT = () => S.ui.frPv || prk().term, frR = (t = prk().term) => (S.ui.frPv === t && S.ui.frD?.t === t ? S.ui.frD.o : prk().obr?.[t]) || null;
const frOn = t => { const o = frR(t); return !!(o?.s && o.z); }, offOf = t => frR(t)?.off || [], isOff = (k, off) => off.some(([a, b]) => a && b && a <= k && k <= b);

/* ---------- mogući počeci ---------- */
const frGo = (d, w, off) => w.includes(d.getDay()) && !holiday(d) && !isOff(isoDay(d), off);
const frNext = (s, w, off, plus = 0) => { const d = dayObj(s); if (!d) return ''; d.setDate(d.getDate() + plus); for (let i = 0; i < 400; i++) { if (frGo(d, w, off)) return isoDay(d); d.setDate(d.getDate() + 1); } return ''; };
/* n dolazaka od zadanog dana */
function frDays(s, n, w, off) { const d = dayObj(s), o = []; for (let i = 0; d && i < 800 && o.length < n; i++) { if (frGo(d, w, off)) o.push(isoDay(d)); d.setDate(d.getDate() + 1); } return o; }
const FRM = new Map();
/* svi počeci koji stanu do krajnjeg datuma; w su dani u tjednu, npr. [1, 2, 3, 4, 5] */
function frStarts(o, e, w, n) {
  const p = o?.e?.[e] || {}; if (!o?.s || !o.z || p.x) return []; const a = p.s && p.s > o.s ? p.s : o.s, b = p.z && p.z < o.z ? p.z : o.z, off = o.off || [], key = [a, b, w.join(''), o.k, n, off.join('|')].join('#'); if (FRM.has(key)) return FRM.get(key);
  const r = []; let s = frNext(a, w, off);
  for (let i = 0; i < 400 && s && s <= b; i++) {
    const d = frDays(s, n, w, off), z = d.at(-1); if (d.length < n || z > b) break; r.push({ s, z, d });
    s = o.k === 'blok' ? frNext(z, w, off, 1) : o.k === 'dan' ? frNext(s, w, off, 1) : frNext(s, w, off, 7 - (dayObj(s).getDay() + 6) % 7);
  }
  if (FRM.size > 400) FRM.clear(); FRM.set(key, r); return r;
}
const frN = () => Number(prk().days) || 12, frW = x => { const d = ruleOf(x)?.d || []; return d.length ? [...d].sort() : [1, 2, 3, 4, 5]; };
const frSlot = (q, w, e, l, t) => ({ id: `a:${q.s}:${w.join('')}`, e, l: l || '', visits: visitsT(w), start: q.s, end: q.z, d: q.d, days: q.d.length, term: t, auto: 1 });
/* počeci za studenta kod poslodavca i na lokaciji; prošli se ne nude */
const frSlots = (x, e, l) => { const t = tOf(x), o = frR(t); if (!frOn(t) || l && o.e?.[e]?.l?.[l] === 0) return []; const w = frW(x), d = isoDay(); return frStarts(o, e, w, frN()).filter(q => q.s > d).map(q => frSlot(q, w, e, l, t)); };
/* termin po oznaci: ručno upisan ili izračunat */
function slotOf(id, c = {}, t = prk().term) { if (!id) return undefined; if (!/^a:/.test(id)) return one('termini', id); const [, s, k] = id.split(':'), w = [...(k || '')].map(Number), d = frDays(s, frN(), w, offOf(t)); return d.length ? frSlot({ s, z: d.at(-1), d }, w, c.e, c.l, t) : undefined; }

/* ---------- zauzetost ---------- */
/* dani koje prijava zauzima kod poslodavca: raspored, prihvaćeni termin ili rezervacija iz prijave */
function occRas(x) {
  if (!x.place || !x.start || !x.end) return []; const p = pomOf(x) || {}, o = [], w = visitDays(x.visits), kr = p.z0 || x.end, add = (s, z, w) => s <= z && o.push({ e: x.place, l: x.loc || '', s, z, w, i: x.id, n: 1 }), po = (k, n) => { const d = dayObj(k); d.setDate(d.getDate() + n); return isoDay(d); }; let s = x.start;
  for (const k of [...(p.out || [])].sort()) if (k >= x.start && k <= kr) { add(s, po(k, -1), w); s = po(k, 1); }
  add(s, kr, w); for (const k of p.in || []) add(k, k, [dayObj(k).getDay()]); return o;
}
const occOf = x => (x.status || 'sent') !== 'sent' ? occRas(x)
  : (x.choices || []).flatMap(c => { const d = x.dec?.[c.e] || {}; if (d.v === 'no') return []; const q = d.v === 'yes' && d.start ? d : d.v === 'yes' && d.slot ? one('termini', d.slot) : c; return q?.start && q.end ? [{ e: c.e, l: q !== d && q !== c && q.l || c.l || '', s: q.start, z: q.end, w: visitDays(q.visits), i: x.id, n: 1 }] : []; });
/* administrator vidi sve prijave, a ostali od baze dobiju samo zbroj po danima, bez imena */
const occ = () => role() === 'admin' ? all('praksa').flatMap(occOf) : S.ui.occ?.l || null;
function occGet() {
  if (role() === 'admin' || S.ui.occP || S.ui.occ && now() - S.ui.occ.at < 20000) return; const ui = S.ui; ui.occP = true;
  http('/rest/v1/rpc/kompas_zauzece', { body: {} }).then(l => { ui.occ = { at: now(), l: (l || []).map(([e, k, s, z, w, n]) => ({ e, l: k, s, z, w, n })) }; }, () => { ui.occ = { at: now(), l: ui.occ?.l || [] }; }).finally(() => { ui.occP = false; if (S.ui === ui) draw(); });
}
const frCap = (o, e, l) => { const p = o?.e?.[e] || {}, N = v => v === '' || v == null ? Infinity : Number(v); return [N(p.n === '' || p.n == null ? o?.n : p.n), N(p.l?.[l])]; };
/* koliko još studenata stane u termin, uz to da ih ni jednog dana ne bude previše; x je student čije se mjesto ne broji */
function frFree(t, x, rows) {
  const [E, L] = frCap(frR(t.term), t.e, t.l), hit = q => q.e === t.e && q.s <= t.end && q.z >= t.start, r = rows.filter(hit), own = x ? occOf(x).filter(hit) : []; let f = Infinity;
  for (const k of t.d) { const wd = dayObj(k).getDay(); let a = 0, b = 0; for (const [l, m] of [[r, 1], [own, -1]]) for (const q of l) if (q.s <= k && k <= q.z && q.w.includes(wd)) { a += m * q.n; if (q.l === t.l) b += m * q.n; } f = Math.min(f, E - a, L - b); }
  return Math.max(0, f);
}
/* premještanje studenta na drugi termin tijekom prijedloga odabira */
function occMove(tm, x, e, t) {
  const o = occOf(x).find(q => q.e === e), same1 = q => q.e === o.e && q.l === o.l && q.s === o.s && q.z === o.z; if (o) { const k = tm.occ.findIndex(q => q.i ? q.i === x.id && q.e === e : same1(q)); if (k >= 0) tm.occ.splice(k, 1, ...(tm.occ[k].n > 1 ? [{ ...tm.occ[k], n: tm.occ[k].n - 1 }] : [])); }
  tm.occ.push({ e, l: t.l || chOf(x, e).l || '', s: t.start, z: t.end, w: visitDays(t.visits), n: 1 });
}
const chTx = c => [choiceT(c), c.start && `od ${fmtDay(c.start)}`].filter(Boolean).join(', ');
const zWarn = x => { const z = frR(tOf(x))?.z; return z && x.end && x.end > z ? `Završava nakon krajnjeg datuma ${fmtDay(z)}` : ''; };

/* poslodavci i lokacije koji u semestru obrasca ne primaju */
const frNoE = e => !!S.ui.frAu && !!frR(S.ui.frAu)?.e?.[e]?.x, frNoL = (e, l) => !!S.ui.frAu && frR(S.ui.frAu)?.e?.[e]?.l?.[l] === 0;

/* ---------- student: početak prakse ---------- */
const frInfo = (o, t) => h`<div class="rows flat frf">${[['Prijave', o.until && `do ${fmtDay(o.until)}`], ['Trajanje', `${plural(frN(), 'radni dan', 'radna dana', 'radnih dana')}`], ['Praksa mora završiti', `do ${fmtDay(o.z)}`]].map(([l, v]) => v && h`<div class="row"><span><small>${l}</small><b>${v}</b></span></div>`)}</div>${(o.txt ?? '') !== '' && h`<p class="frx">${o.txt}</p>`}`;
function frPick(x) {
  const t = frT(), o = frR(t), e = S.ui.prE ?? x.choices?.[0]?.e, p = prk().employers.find(q => q.n === e); if (!p) return '';
  const lo = p.loc.filter(k => o.e?.[e]?.l?.[k] !== 0), l = S.ui.prL ?? (lo.length === 1 ? lo[0] : x.choices?.[0]?.e === e ? x.choices[0].l : ''), q = { program: S.ui.prP ?? x.program, mode: S.ui.prN ?? x.mode ?? PNACIN[0], year: S.ui.prY ?? x.year ?? PGOD[0], term: t, choices: x.choices }, say = (m, c = '') => h`<p class="note wide ${c}" data-key="tp"><span>${m}</span></p>`;
  if (o.e?.[e]?.x) return say(h`<b>${e}</b> u ovom semestru ne prima studente. Odaberite drugog poslodavca.`); if (!q.program && !isIzv(q)) return say('Odaberite smjer studija da vidite moguće početke prakse.', 'ok');
  if (dipOnly(e, q)) return say(`${e} prima samo studente diplomskog studija.`); if (!l) return say('Odaberite lokaciju da vidite moguće početke prakse.', 'ok'); if (o.e?.[e]?.l?.[l] === 0) return say('Ova lokacija u ovom semestru ne prima studente. Odaberite drugu.');
  occGet(); const rows = occ(), r = ruleOf(q), v = ruleV(q), on = S.ui.prS ?? x.choices?.[0]?.slots?.[0], L = slotsFor(q, e, l).map(k => k.t).sort((a, b) => a.start.localeCompare(b.start)), own = x.id && x.choices?.[0]?.e === e ? x.choices[0].slots?.[0] : '';
  const F = L.map(s => s.id === own ? Infinity : s.auto ? frFree(s, null, rows || []) : Math.max(0, s.cap - (s._n || 0)));
  return h`<div class="wide stack" data-key="tp">${v && h`<p class="note ok"><span>Studenti vašeg smjera na praksu idu: <b>${v.toLowerCase()}</b>.${r?.note && ` ${r.note}`}</span></p>`}${!L.length ? h`<p class="note"><span><b>Za dane vašeg smjera ovdje nema početka</b> uz koji bi ${plural(frN(), 'dan', 'dana', 'dana')} prakse završilo do ${fmtDay(o.z)} Prijavu ipak možete poslati, a termin ćete dogovoriti s koordinatorom.</span></p>`
    : !rows ? h`<p class="muted">Učitavam slobodne termine…</p>` : h`<fieldset><legend>Kada želite početi? <b>*</b></legend>${!F.some(Boolean) && h`<p class="note"><span><b>Ovdje su svi termini popunjeni.</b> Odaberite drugu lokaciju ili drugog poslodavca.</span></p>`}<div class="tps two2">${L.map((s, i) => h`<label class="tp ${F[i] ? '' : 'full'}" for="fs-${s.start}-${i}" data-key="fs-${s.id}"><input type="radio" id="fs-${s.start}-${i}" name="tS" value="${s.id}" data-change="prSl" ${raw(on === s.id && F[i] ? 'checked' : '')} ${raw(F[i] ? '' : 'disabled')}><span><b>${WDN[dayObj(s.start).getDay()]}, ${fmtDay(s.start)}</b><small>${[`završetak ${fmtDay(s.end)}`, s.visits !== v && s.visits].filter(Boolean).join(' · ')}</small></span><em>${s.id === own ? 'vaš termin' : F[i] ? (F[i] === Infinity ? 'slobodno' : `slobodno ${F[i]}`) : 'popunjeno'}</em>${!F[i] && s.auto && !S.ui.frPv && (c => c ? h`<button type="button" class="btn sm" data-act="cekX" data-id="${c.id}">${ico('check')}Na čekanju</button>` : h`<button type="button" class="btn sm" data-act="cek" data-s="${s.id}" data-e="${s.e}" data-l="${s.l}">Čekaj mjesto</button>`)(cekHas(s))}</label>`)}</div>${F.some(k => !k) && !S.ui.frPv && h`<small class="muted">Popunjen termin: dodirnite Čekaj mjesto i javit ćemo vam ako se oslobodi. Dok čekate, pošaljite prijavu s drugim početkom. Kasnije je možete promijeniti.</small>`}<small class="muted">Slanjem prijave termin je rezerviran za vas dok fakultet ne objavi raspored.</small></fieldset>`}</div>`;
}
ACT.prSl = (d, el) => { S.ui.prS = el.value; };
/* odabrani termin u prijavi; bez njega se šalje samo kad za smjer nema nijednog mogućeg */
function frTake(c, x, id) {
  const o = frR(tOf(x)); if (o.e?.[c.e]?.x || o.e?.[c.e]?.l?.[c.l] === 0) fail('Ovdje se u ovom semestru ne primaju studenti. Odaberite drugo mjesto.');
  const L = slotsFor(x, c.e, c.l).map(k => k.t), s = L.find(k => k.id === id); if (!s && L.length) fail(id ? 'Taj termin više nije u ponudi. Odaberite drugi.' : 'Odaberite početak prakse.'); if (s) Object.assign(c, { slots: [s.id], start: s.start, end: s.end, visits: s.visits });
}

/* ---------- administrator ---------- */
const frKey = () => S.ui.frT || prk().term, frSem = t => isLj(t) ? 'ljetni' : 'zimski';
/* nacrt: spremljena pravila ili, za novi semestar, ograničenja iz zadnjeg istog semestra bez starih datuma */
function frD() {
  const t = frKey(), src = one('settings', 'praksa'), d = S.ui.frD; if (d?.t === t && (d.ch || d.src === src)) return d;
  const p = prk(), o = p.obr?.[t], pv = !o && Object.entries(p.obr || {}).filter(([k]) => isLj(k) === isLj(t)).sort((a, b) => termY(b[0]).localeCompare(termY(a[0])))[0]?.[1], b = clone({ ...FR0, txt: FRT, ...(o || (pv ? { k: pv.k, n: pv.n, txt: pv.txt, e: Object.fromEntries(Object.entries(pv.e || {}).map(([k, { s, z, ...q }]) => [k, q])) } : {})) });
  if (t === p.term) { b.from = p.from || ''; b.until = p.until || ''; } return S.ui.frD = { t, o: b, dn: p.days, src, ch: false, off: [...b.off] };
}
const frCh = (k, v) => { const d = frD(); d.o[k] = v; d.ch = true; draw(); };
ACT.frS = d => { const p = prk(), y = +termY(p.term).slice(0, 4), g = d.k === frSem(p.term) || d.k === 'ljetni' ? y : y + 1; if (S.ui.frD?.ch) fail('Najprije spremite promjene.'); S.ui.frT = `${d.k} semestar ${g}./${g + 1}.`; S.ui.frD = null; draw(); };
ACT.frG = (d, el) => { if (S.ui.frD?.ch) { el.value = termY(frKey()); fail('Najprije spremite promjene.'); } S.ui.frT = `${frSem(frKey())} semestar ${el.value}`; S.ui.frD = null; draw(); };
ACT.frF = (d, el) => { if (d.k === 'dn') { frD().dn = el.value; frD().ch = true; return draw(); } frCh(d.k, el.value.trim()); };
ACT.frO = (d, el) => { const l = frD().off; l[d.i] = [...(l[d.i] || ['', ''])]; l[d.i][d.j] = el.value; frCh('off', l.filter(([a, b]) => a && b)); };
ACT.frOn = () => { frD().off.push(['', '']); draw(); };
ACT.frOx = d => { const l = frD().off; l.splice(+d.i, 1); $$('.frof input').forEach(e => { e._dirty = false; }); frCh('off', l.filter(([a, b]) => a && b)); };
ACT.frUn = () => { S.ui.frD = null; $$('#frForm input,#frForm select,#frForm textarea').forEach(e => { e._dirty = false; }); draw(); };
/* najraniji početak, zadnji dan nastave i stanke između dijelova semestra */
ACT.frCal = async () => {
  const t = frKey(), k = `${termY(t)}|${isLj(t) ? 'L' : 'Z'}`; await ocjLoad(); let c = null; try { if (!DEMO && uvO()) await uvData(); c = oSet().kal?.[k]; } catch { } c ||= OCAL0[k]; const per = (c?.per || []).filter(([a, b]) => a && b);
  if (!per.length) fail(`Nastavni kalendar za ${termY(t)} još nije upisan. Učitajte ga u kartici Uvoz podataka ili upišite datume ručno.`); const add1 = (s, n) => { const d = dayObj(s); d.setDate(d.getDate() + n); return isoDay(d); };
  const d = frD(), off = per.slice(1).map(([a], i) => [add1(per[i][1], 1), add1(a, -1)]).filter(([a, b]) => a <= b); Object.assign(d.o, { s: per[0][0], z: per.at(-1)[1], off }); d.off = [...off]; d.ch = true; $$('#frForm input').forEach(e => { e._dirty = false; }); draw(); toast(`Preuzeto iz nastavnog kalendara: nastava od ${fmtDay(per[0][0])} do ${fmtDay(per.at(-1)[1])}`);
};
const frBad = (d = frD()) => { const o = d.o; return [!o.s && 'Upišite najraniji početak prakse.', !o.z && 'Upišite datum do kojeg praksa mora završiti.', o.s && o.z && o.z <= o.s && 'Krajnji datum mora biti nakon najranijeg početka.', o.from && o.until && o.until < o.from && 'Kraj prijava je prije početka prijava.', d.off.some(([a, b]) => !a !== !b || a > b) && 'Provjerite razdoblja bez prakse.', !(Number(d.dn) > 0) && 'Upišite trajanje prakse.', o.n !== '' && !/^\d{1,3}$/.test(String(o.n)) && 'Najveći broj studenata mora biti broj.'].filter(Boolean); };
async function frSave(more = {}) {
  const d = frD(), p = prk(), o = { ...d.o, off: d.off.filter(([a, b]) => a && b).sort(), n: o1(d.o.n) }; await prkSave({ obr: { ...(p.obr || {}), [d.t]: o }, days: Number(d.dn) || 12, ...(d.t === p.term || more.term ? { from: o.from, until: o.until } : {}), ...more }); S.ui.frD = null; $$('#frForm input,#frForm select,#frForm textarea').forEach(e => { e._dirty = false; });
}
const o1 = v => v === '' || v == null ? '' : Number(v);
FORM.fr = async () => { const b = frBad().filter(m => !/^Upišite (najraniji|datum)/.test(m)); if (b.length) fail(b[0]); await frSave(); toast('Pravila su spremljena.'); };
/* skupine smjerova s istim danima */
const frPat = t => { const m = new Map(); for (const r of rulesFor(t)) { const w = r.d.length ? [...r.d].sort() : [1, 2, 3, 4, 5], k = w.join(''); m.has(k) ? m.get(k).rs.push(r) : m.set(k, { w, rs: [r] }); } return [...m.values()]; };
const frWho = rs => { const g = re => rs.filter(r => re.test(r.p)).length, T = re => SMJEROVI.filter(p => re.test(p)).length, P = /^Preddipl/, X = /^Diplomski/, l = [g(P) === T(P) && 'svi preddiplomski', g(X) === T(X) && 'svi diplomski', ...rs.filter(r => r.p !== IZV && !(P.test(r.p) && g(P) === T(P)) && !(X.test(r.p) && g(X) === T(X))).map(r => shortP(r.p)), rs.some(r => r.p === IZV) && 'izvanredni'].filter(Boolean); return l.length > 4 ? `${l.slice(0, 3).join('; ')} i još ${l.length - 3}` : l.join('; '); };
const frState = t => { const p = prk(), d = isoDay(); return t !== p.term ? ['Nije pušten', 'soft'] : !p.open ? ['Zatvoren', 'soft'] : p.from > d ? ['Zakazan', 'warn'] : p.until && d > p.until ? ['Rok je prošao', 'warn'] : ['Otvoren', '']; };
const frLim = (o, e) => { const p = o.e?.[e] || {}, [n] = frCap(o, e), k = Object.values(p.l || {}).filter(v => v !== '' && v != null).length; return p.x ? 'ne prima u ovom semestru' : [n === Infinity ? 'bez ograničenja' : `najviše ${n} istovremeno`, k && `ograničeno po lokaciji: ${k}`, p.s && `od ${fmtDay(p.s)}`, p.z && `do ${fmtDay(p.z)}`].filter(Boolean).join(' · '); };
function frAdmin() {
  const d = frD(), { t, o } = d, p = prk(), [st, sc] = frState(t), cur = t === p.term, live = cur && p.open && !(p.until && isoDay() > p.until), bad = frBad(d), n = Number(d.dn) || 12, A = all('praksa', x => tOf(x) === t), rz = A.filter(x => x.choices?.[0]?.start).length, y = +termY(t).slice(0, 4), pat = frPat(t).map(q => ({ ...q, l: frStarts(o, '', q.w, n) })), F = (id, l, k, x = {}) => field(id, l, k === 'dn' ? d.dn : o[k], { change: 'frF', attr: `data-k="${k}" ${x.a || ''}`, ...x });
  S.ui.rs = frSem(t);
  return h`<div class="frs"><div class="seg">${['zimski', 'ljetni'].map(k => h`<button type="button" data-act="frS" data-k="${k}" aria-pressed="${frSem(t) === k ? 'true' : 'false'}">${k === 'zimski' ? 'Zimski' : 'Ljetni'}</button>`)}</div></div>
    <div class="two w"><div class="stack">
    ${card(`${t[0].toUpperCase()}${t.slice(1)}`, h`<div class="pad stack"><p>${cur ? h`<b>${prWhen()}</b>${A.length ? ` Zaprimljeno: ${plural(A.length, 'prijava', 'prijave', 'prijava')}${rz ? `, s odabranim početkom ${rz}` : ''}.` : ' Još nema prijava.'}` : h`Obrazac za ovaj semestar još nije pušten.${A.length ? ` Spremljeno: ${plural(A.length, 'prijava', 'prijave', 'prijava')}.` : ''}`}</p>${live && !frOn(t) && h`<p class="note"><span>Studenti sada ne biraju početak prakse jer pravila još nisu spremljena.</span></p>`}${d.ch && h`<p class="note" data-key="frch"><span>Imate nespremljene promjene.</span></p>`}
      <div class="acts">${live ? h`${plBtns('', 'pri')}${btn('frMsg', 'Obavijesti studente', { icon: 'send' })}${btn('frX', 'Zatvori prijave', { icon: 'x' })}` : btn('frGo', 'Pusti obrazac', { cls: 'pri', icon: 'send' })}${btn('frPv', 'Pogledaj obrazac', { icon: 'eye', dis: !(o.s && o.z) })}</div></div>`, { side: chip(st, sc) })}
    ${card('Pravila', h`<form data-form="fr" id="frForm" class="grid2 pad">${field('frY', 'Akademska godina', termY(t), { opts: [...new Set([termY(t), termY(p.term), ...[-1, 0, 1].map(k => `${y + k}./${y + k + 1}.`)])].sort(), change: 'frG' })}${F('frN', 'Trajanje (radnih dana)', 'dn', { type: 'number', a: 'min="1" max="200"' })}
      <div class="wide">${btn('frCal', 'Preuzmi datume iz nastavnog kalendara', { icon: 'calendar' })}</div>
      ${F('frA', 'Najraniji početak prakse', 's', { type: 'date', req: 1 })}${F('frZ', 'Praksa mora završiti do', 'z', { type: 'date', req: 1, hint: 'Prema kalendaru akademske godine.' })}
      ${F('frFr', 'Prijave od', 'from', { type: 'date' })}${F('frU', 'Prijave do', 'until', { type: 'date', hint: 'Taj dan uključen, zatim se obrazac zatvara sam.' })}
      ${F('frC', 'Najviše studenata istovremeno', 'n', { type: 'number', a: 'min="0" max="500" inputmode="numeric"', hint: 'Kod jednog poslodavca u istom danu. Prazno: bez ograničenja. Iznimke upišite uz poslodavca.' })}${F('frK', 'Praksa može početi', 'k', { opts: Object.entries(FRK) })}
      <fieldset class="wide frof"><legend>Dani bez prakse</legend>${d.off.map(([a, b], i) => h`<div class="frr" data-key="fro-${i}">${field(`frO${i}a`, 'Od', a, { type: 'date', change: 'frO', attr: `data-i="${i}" data-j="0"` })}${field(`frO${i}b`, 'Do', b, { type: 'date', change: 'frO', attr: `data-i="${i}" data-j="1"` })}${btn('frOx', '', { icon: 'trash', cls: 'sq', label: 'Ukloni razdoblje', data: { i } })}</div>`)}${btn('frOn', 'Dodaj razdoblje', { cls: 'sm', icon: 'plus' })}<small class="muted">Npr. božićna stanka. Blagdani se preskaču sami.</small></fieldset>
      ${F('frX1', 'Tekst na vrhu obrasca', 'txt', { area: 5, wide: 1, a: 'maxlength="1500"' })}<div class="wide acts">${btn('', 'Spremi pravila', { cls: d.ch ? 'pri' : '', type: 'submit' })}${d.ch && btn('frUn', 'Odustani')}</div></form>`)}</div>
    <div class="stack">${card('Počeci koje će studenti vidjeti', !(o.s && o.z) || bad.length ? h`<p class="pad muted">${o.s && o.z ? bad[0] : 'Upišite najraniji početak i krajnji datum pa će se ovdje odmah izračunati svi mogući počeci.'}</p>` : h`<div class="rows">${pat.map(q => h`<div class="row wrap" data-key="fp-${q.w.join('')}"><span><b>${visitsT(q.w)}</b><small>${frWho(q.rs)}</small>${q.l.length ? h`<small class="frd">${q.l.slice(0, 24).map(k => h`<i>${fmtDay(k.s).slice(0, 6)}</i>`)}${q.l.length > 24 && ` i još ${q.l.length - 24}`}</small><small>zadnji početak završava ${fmtDay(q.l.at(-1).z)}</small>` : h`<small class="bad">Nema mogućeg početka: ${plural(n, 'dan', 'dana', 'dana')} prakse ne stane između ${fmtDay(o.s)} i ${fmtDay(o.z)}</small>`}</span>${chip(q.l.length ? plural(q.l.length, 'početak', 'početka', 'početaka') : 'nema', q.l.length ? 'soft' : 'miss')}</div>`)}</div>`)}
      ${card('Poslodavci', h`<p class="pad muted">Koliko studenata tko prima i od kada do kada.</p><div class="rows">${p.employers.map((e, i) => { const k = A.filter(x => x.choices?.[0]?.e === e.n).length, ck = cekOf(t).filter(c => c.e === e.n && c.start > isoDay()).length; return h`<button type="button" class="row" data-key="fe-${e.n}" data-act="frE" data-i="${i}">${logoN(e.n, 'sm')}<span><b>${e.n}</b><small class="${o.e?.[e.n]?.x ? 'bad' : ''}">${frLim(o, e.n)}</small>${k + ck > 0 && h`<small>${[k && plural(k, 'prijava', 'prijave', 'prijava'), ck && h`<b class="wt">čeka mjesto: ${ck}</b>`].filter(Boolean).map((q, j) => h`${j > 0 && ' · '}${q}`)}</small>`}</span>${ico('edit')}</button>`; })}</div>`)}</div></div>
    ${rulesCard(true)}`;
}
/* ograničenja jednog poslodavca i pregled zauzetosti */
ACT.frE = d => openModal(() => {
  const e = prk().employers[+d.i], { t, o } = frD(); if (!e) return null; const p = o.e?.[e.n] || {}, m = new Map(); for (const x of all('praksa', q => tOf(q) === t)) for (const s of (x.status || 'sent') !== 'sent' ? (x.place === e.n && x.start ? [x.start] : []) : occOf(x).filter(q => q.e === e.n).map(q => q.s)) m.set(s, (m.get(s) || 0) + 1);
  return { title: e.n, body: h`<form data-form="frE" id="frEf" class="grid2"><input type="hidden" name="n0" value="${e.n}"><div class="wide">${toggle('feX', 'Prima studente u ovom semestru', !p.x)}</div>${field('feN', 'Najviše studenata istovremeno', p.n, { name: 'n', type: 'number', wide: 1, attr: 'min="1" max="500" inputmode="numeric"', ph: o.n === '' ? 'bez ograničenja' : `opće pravilo: ${o.n}`, hint: 'Ukupno na svim lokacijama, u istom danu.' })}${field('feS', 'Prima od', p.s, { name: 's', type: 'date' })}${field('feZ', 'Prima do', p.z, { name: 'z', type: 'date', hint: 'Prazno: vrijedi razdoblje semestra.' })}
    ${e.loc.length > 1 && h`<fieldset class="wide"><legend>Po lokaciji, ako je potrebno</legend><div class="rows flat frl">${e.loc.map((l, i) => h`<label class="row" for="feL${i}"><span><b>${l}</b></span><input id="feL${i}" name="l${i}" type="number" min="0" max="500" inputmode="numeric" value="${p.l?.[l] ?? ''}" placeholder="–"></label>`)}</div><small class="muted">Prazno: bez posebnog ograničenja. 0: lokacija ovaj semestar ne prima.</small></fieldset>`}</form>${(c => c.length > 0 && h`<h4>Čekaju mjesto</h4><div class="chips">${[...c.reduce((q, y) => { const k = `${fmtDay(y.start)}, ${y.l}`; return q.set(k, (q.get(k) || 0) + 1); }, new Map())].map(([k, n]) => chip(`${k}: ${n}`, 'warn'))}</div><p class="muted">Povećate li broj mjesta, dobit će obavijest da se mjesto oslobodilo.</p>`)(cekOf(t).filter(c => c.e === e.n && c.start > isoDay()).sort(by('start')))}${m.size > 0 && h`<h4>Zauzeto po početku</h4><div class="chips">${[...m].sort().map(([s, n]) => chip(`${fmtDay(s)}: ${n}`, 'soft'))}</div>`}`, foot: h`<button type="submit" form="frEf" class="btn pri">Spremi</button>` };
}, { wide: true });
FORM.frE = async v => {
  if (v.s && v.z && v.z <= v.s) fail('Datum „Prima do” mora biti nakon datuma „Prima od”.'); const d = frD(), e = prk().employers.find(q => q.n === v.n0), l = Object.fromEntries(e.loc.map((k, i) => [k, v['l' + i]]).filter(([, x]) => x !== '' && x !== undefined).map(([k, x]) => [k, Number(x)])), q = { ...(!$('#feX').checked ? { x: true } : {}), ...(v.n !== '' ? { n: Number(v.n) } : {}), ...(v.s ? { s: v.s } : {}), ...(v.z ? { z: v.z } : {}), ...(Object.keys(l).length ? { l } : {}) };
  const { [v.n0]: _, ...r } = d.o.e || {}; d.o.e = Object.keys(q).length ? { ...r, [v.n0]: q } : r; await frSave(); closeModal(); toast('Ograničenja su spremljena.');
};
/* pregled obrasca kako ga vidi student, bez slanja */
ACT.frPv = () => { const t = frKey(); frD(); for (const k of ['prE', 'prL', 'prP', 'prN', 'prS', 'prY']) S.ui[k] = undefined; S.ui.frPv = t; openModal(() => ({ title: `Prijava za stručnu praksu, ${t}`, body: h`<p class="note ok"><span>Ovako obrazac vidi student. Odaberite smjer, poslodavca i lokaciju da vidite ponuđene početke.</span></p>${prkForm({})}` }), { wide: true, onclose: () => { S.ui.frPv = ''; for (const k of ['prE', 'prL', 'prP', 'prN', 'prS', 'prY']) S.ui[k] = undefined; } }); };
FORM.frNo = () => toast('Ovo je samo pregled, prijava se ne šalje.');
/* puštanje obrasca: semestar postaje aktivan, a prijave se otvaraju u zadanom roku */
ACT.frGo = () => {
  const b = frBad(); if (b.length) fail(b[0]); const d = frD(); if (d.o.until && d.o.until < isoDay()) fail('Rok za prijave je prošao. Upišite novi datum.');
  openModal(() => { const { t, o, dn } = frD(), p = prk(), nw = t !== p.term, none = frPat(t).filter(q => !frStarts(o, '', q.w, Number(dn)).length), on = nw ? all('praksa', x => tOf(x) === p.term && x.status !== 'sent' && x.status !== 'done').length : 0, lt = o.from && o.from > isoDay();
    return { title: 'Pustiti prijavni obrazac?', body: h`<div class="rows flat">${[['Semestar', t], ['Prijave', `${lt ? `od ${fmtDay(o.from)}` : 'odmah'}${o.until ? ` do ${fmtDay(o.until)}` : ', bez roka'}`], ['Praksa', `počinje najranije ${fmtDay(o.s)}, završava do ${fmtDay(o.z)}`], ['Ograničenje', o.n === '' ? 'bez općeg ograničenja' : `najviše ${o.n} studenata istovremeno kod poslodavca`]].map(([l, v]) => h`<div class="row"><span><small>${l}</small><b>${v}</b></span></div>`)}</div>
      ${none.length > 0 && h`<p class="note"><span><b>Bez ponuđenog početka ostaju:</b> ${none.map(q => `${visitsT(q.w).toLowerCase()} (${frWho(q.rs)})`).join('; ')}. Mogu se prijaviti, ali bez datuma.</span></p>`}${o.until && o.until >= o.s && h`<p class="note"><span>Prijave traju i nakon najranijeg početka. Prošli datumi neće se nuditi.</span></p>`}
      ${nw && h`<p class="note ok"><span><b>Aktivni semestar postaje ${t.replace(/\.$/, '')}.</b> Prijave i raspored za ${p.term} ostaju spremljeni${on ? `, a ${plural(on, 'praksa koja traje nastavlja', 'prakse koje traju nastavljaju', 'praksi koje traju nastavlja')} se kao i do sada` : ''}.</span></p>`}`, foot: h`${btn('close', 'Odustani')}${btn('frGo1', 'Pusti obrazac', { cls: 'pri', icon: 'send' })}` }; }, { wide: true });
};
ACT.frGo1 = async () => { const { t, o } = frD(), nw = t !== prk().term; await frSave({ term: t, open: true, from: o.from, until: o.until, ...(nw ? { pub: '' } : {}) }); closeModal(); S.ui.pterm = ''; S.ui.frT = t; audit(`Pušten prijavni obrazac za praksu: ${t}`, 'Uspješno'); draw(); scrollTo(0, 0); toast(o.from > isoDay() ? `Obrazac se otvara ${fmtDay(o.from)}` : 'Obrazac je otvoren. Kopirajte link i pošaljite ga studentima.'); };
ACT.frX = () => confirmBox('Zatvoriti prijave?', 'Studenti više neće moći poslati ni mijenjati prijavu. Zaprimljene prijave ostaju, a obrazac možete ponovno pustiti.', 'Zatvori prijave', async () => { await prkSave({ open: false }); audit(`Zatvorene prijave za praksu: ${prk().term}`, 'Uspješno'); toast('Prijave su zatvorene.'); });
/* pripremljena obavijest; šalje je tek administrator u uređivaču obavijesti */
ACT.frMsg = () => { const p = prk(), o = frR(p.term) || {}; ACT.obEdit({}); setF('obK', 'praksa'); setF('obT', `Otvorene su prijave za stručnu praksu`); setF('obX', `Prijave za stručnu praksu, ${p.term}${p.until ? `, traju do ${fmtDay(p.until)}` : ''}\n\nU obrascu odaberite poslodavca, lokaciju i početak prakse.${o.z ? ` Praksa traje ${plural(frN(), 'radni dan', 'radna dana', 'radnih dana')} i mora završiti do ${fmtDay(o.z)}` : ''}`); if (!DEMO) setF('obL', plUrl('')); if (p.until) setF('obU', p.until); };
/* sve rezervirane termine o kojima poslodavac još nije odlučio administrator može prihvatiti odjednom */
const pkRes = () => all('praksa', x => x.status === 'sent' && tOf(x) === prk().term && x.choices?.[0]?.start && !dupOf(x) && !Object.values(x.dec || {}).some(v => v?.v));
ACT.pkRes = () => { const l = pkRes(); confirmBox('Prihvatiti sve rezervirane termine?', `${plural(l.length, 'student dobiva', 'studenta dobivaju', 'studenata dobiva')} mjesto i početak koje su odabrali u prijavi. Svaku odluku do objave možete promijeniti.`, 'Prihvati', async () => { await batch(l, x => decide(x, x.choices[0].e, 'yes', x.choices[0].slots[0]), 'Prihvaćanje termina'); audit(`Prihvaćeni termini iz prijava: ${l.length}`, 'Uspješno'); toast(`Prihvaćeno: ${l.length}.`); }); };
