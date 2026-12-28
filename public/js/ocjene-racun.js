'use strict';
/* Ocjenjivanje i vrednovanje: izračun po Pravilniku, bez ekrana i bez baze.
   k = kolegij { lv, h:{p,v,s}, ses:[{id,t,d,h,rec}], pn, op }, e = upis studenta { ab:{termin:sati}, a, v, s, p:[], pp:[], d, z:[{d,g}], just } */

const OTYPES = ['p', 'v', 's'], OT = { p: ['Predavanja', 'predavanja', 'P'], v: ['Vježbe', 'vježbe', 'V'], s: ['Seminari', 'seminari', 'S'] };
/* polazna pravila: prijedlog Pravilnika 2026./2027.; administrator ih mijenja u postavkama */
const OSK = (a, d) => [['A', 'izvrstan', 5, 'Prva klasa'], ['B', 'vrlo dobar', 4, 'Druga donja klasa'], ['C', 'dobar', 3, 'Druga gornja klasa'], ['D', 'zadovoljavajući', 2, 'Treća klasa'], ['E', 'dovoljan', 2, 'Položio'], ['FX', 'nedovoljan', 1, '–'], ['F', 'neuspješan', 1, '–']].map((x, i) => [i === 6 ? 0 : a - i * d, ...x]);
const ORULE0 = lv => ({ izost: 30, dol: [[70, 2], [67, 1.6], [62, 1.2], [58, .8], [53, .4]], akt: [0, .5, 1, 1.5, 2], vj: [0, .75, 1.5, 2.25, 3], sem: [0, .75, 1.5, 2.25, 3], par: [0, 18, 27, 36, 45], zav: [0, 15, 24, 35, 45], prag: 40, dop: 30, prolaz: lv === 'D' ? 50 : 40, prazno: 'nula', skala: OSK(lv === 'D' ? 90 : 80, 10) });

const oR2 = v => Math.round((v + 1e-9) * 100) / 100, oSum = a => a.reduce((x, y) => x + y, 0);
const oN = (v, d = 2) => v == null ? '–' : Number(v).toLocaleString('hr-HR', { maximumFractionDigits: d });
const oGr = v => Number.isInteger(v) && v >= 1 && v <= 5;
const oHas = (k, t) => (k.h?.[t] || 0) > 0 || (k.ses || []).some(x => x.t === t);
const oHours = k => Math.max(oSum(OTYPES.map(t => k.h?.[t] || 0)), oSum((k.ses || []).map(x => x.h)));

/* dolasci: postotak od evidentiranih sati, a granica izostanaka od svih sati kolegija */
function oAtt(k, e, R) {
  const tot = oHours(k), by = {}; let rec = 0, ab = 0;
  for (const x of k.ses || []) { if (!x.rec) continue; const a = Math.min(e.ab?.[x.id] || 0, x.h), b = by[x.t] ||= { rec: 0, ab: 0 }; rec += x.h; ab += a; b.rec += x.h; b.ab += a; }
  const pc = o => o?.rec ? (o.rec - o.ab) / o.rec * 100 : null, lim = tot * R.izost / 100;
  return { tot, rec, ab, pct: pc({ rec, ab }), by: Object.fromEntries(OTYPES.map(t => [t, pc(by[t])])), lim, left: lim - ab, over: ab > lim + 1e-9, used: lim ? ab / lim : 0 };
}
const oPar = (e, i) => e.pp?.[i] ?? e.p?.[i];

function oCalc(k, e, R) {
  const A = oAtt(k, e, R), items = [], miss = [], today = oCalc.today || new Date().toISOString().slice(0, 10);
  const mx = { dol: R.dol[0][1], akt: R.akt[4], vj: R.vj[4], sem: R.sem[4], par: R.par[4], zav: R.zav[4] }, late = (k.ses || []).filter(x => !x.rec && x.d <= today).length, next = (k.ses || []).filter(x => !x.rec && x.d > today).length;
  if (late) miss.push(`dolasci za ${late} ${late === 1 ? 'termin' : 'termina'}`);
  const potpis = !A.over || !!e.just, out = { A, items, miss, next, mx, potpis };
  /* kolegij s opisnom ocjenom (članak 8.): aktivnost 90 + kompetencije 10, bez završnog ispita */
  if (k.op) {
    for (const [f, l, m] of [['x', 'Aktivnost', 90], ['y', 'Kompetencije', 10]]) { const v = e[f]; if (v == null) miss.push(l.toLowerCase()); items.push({ k: f, l, v: v ?? null, max: m, why: v == null ? 'nije upisano' : 'upisao nastavnik' }); }
    const tot = oSum(items.map(i => i.v || 0)), full = !items.some(i => i.v == null), ok = full && potpis && tot >= R.prolaz;
    return { ...out, tn: tot, mt: 100, tp: tot, tot: full ? tot : null, right: '', num: full ? ok ? 'zadovoljio' : 'nije zadovoljio' : '', ects: '', st: !potpis ? ['bad', 'Nema pravo na potpis'] : !full ? ['wait', 'U tijeku'] : ok ? ['pass', 'Zadovoljio'] : ['bad', 'Nije zadovoljio'] };
  }
  const item = (key, l, v, max, why, o = {}) => { items.push({ k: key, l, v, max, why, ...o }); return v || 0; };
  const step = A.pct == null ? null : R.dol.find(([p]) => A.pct >= p - 1e-9)?.[1] ?? 0;
  let nast = item('dol', 'Dolasci', step, mx.dol, A.pct == null ? 'još nema upisanih dolazaka' : `${oN(A.pct, 1)} % sati (${oN(A.rec - A.ab)} od ${oN(A.rec)})`);
  const mark = (key, l, g, T, on, noun) => { if (!on) return item(key, l, 0, T[4], R.prazno === 'dijeli' ? `kolegij nema ${noun}, bodovi su raspodijeljeni` : `kolegij nema ${noun}`, { off: true }); if (!oGr(g)) { miss.push(l.toLowerCase()); return item(key, l, null, T[4], 'ocjena nije upisana'); } return item(key, l, T[g - 1], T[4], `ocjena ${g}`); };
  const hv = oHas(k, 'v'), hs = oHas(k, 's');
  nast += mark('akt', 'Aktivnost', e.a, R.akt, true) + mark('vj', 'Vježbe', e.v, R.vj, hv, 'vježbi') + mark('sem', 'Seminar', e.s, R.sem, hs, 'seminara');
  const full10 = mx.dol + mx.akt + mx.vj + mx.sem, av = full10 - (hv ? 0 : mx.vj) - (hs ? 0 : mx.sem);
  if (R.prazno === 'dijeli' && av < full10) nast = nast * full10 / av;
  nast = oR2(nast);
  /* parcijalni: ocjena se pretvara u bodove, zatim prosjek upisanih */
  const n = k.pn ?? 2, gs = Array.from({ length: n }, (_, i) => oPar(e, i)), has = gs.filter(g => g != null), pt = has.map(g => g > 0 ? R.par[g - 1] : 0);
  gs.forEach((g, i) => g == null && miss.push(`${i + 1}. kolokvij`));
  const par = n ? oR2(has.length ? oSum(pt) / has.length : 0) : 0; if (n) items.push({ k: 'par', l: 'Kolokviji', v: has.length ? par : null, max: mx.par, why: has.length ? `${has.map((g, i) => `${g > 0 ? g : 'nije pristupio'} = ${oN(pt[i])}`).join(', ')}${has.length > 1 ? '; prosjek' : ''}` : 'nema upisanih ocjena' });
  const mt = full10 + (n ? mx.par : 0), tn = oR2(nast + par), tp = mt ? oR2(tn / mt * 100) : 0, wait = miss.length > 0 || next > 0;
  /* pravo na završni ispit */
  const z = e.z?.at(-1), dop = e.d; let right = !potpis ? 'potpis' : tp >= R.prag ? 'da' : tp >= R.dop ? oGr(dop) && dop > 1 ? 'da' : 'dop' : 'ne'; if (wait && potpis && !z) right = 'ceka';
  Object.assign(out, { nast, mn: full10, par, tn, mt, tp, right, dopOk: tp < R.prag && right === 'da', z });
  const f = R.skala.at(-1), sc = t => R.skala.find(x => t >= x[0]) || f, set = x => ({ ects: x[1], desc: x[2], num: x[3], cls: x[4] });
  if (!potpis) return { ...out, tot: null, ...set(f), st: ['bad', 'Nema pravo na potpis'] };
  if (z) {
    const zp = z.g > 0 ? R.zav[z.g - 1] : 0, tot = oR2(tn + zp), s = sc(tot), ok = z.g > 1 && tot >= R.prolaz; items.push({ k: 'zav', l: 'Završni ispit', v: zp, max: mx.zav, why: z.g > 0 ? `ocjena ${z.g}` : 'nije pristupio' });
    if (ok) return { ...out, zp, tot, ...set(s), st: ['pass', `Položio, ${s[3]}`] };
    return { ...out, zp, tot, ...set(R.skala.at(-2)), st: ['bad', z.g > 1 ? `Premalo bodova (${oN(tot)} od ${R.prolaz})` : 'Završni nije položen'] };
  }
  const st = { ceka: ['wait', 'U tijeku'], da: ['ok', 'Može na završni'], dop: ['warn', dop === 1 ? 'Dopunski kolokvij nije položen' : 'Prvo dopunski kolokvij'], ne: ['bad', 'Ponovno upisuje kolegij'] }[right];
  return { ...out, tot: null, ...(right === 'ne' ? set(f) : { ects: right === 'dop' ? 'FX' : '', num: '', desc: '', cls: '' }), st };
}
/* što bi donijela svaka ocjena završnog ispita */
const oIf = (k, e, R) => [1, 2, 3, 4, 5].map(g => { const c = oCalc(k, { ...e, z: [{ g }] }, R); return { g, tot: c.tot, ects: c.ects, num: c.num, ok: c.st[0] === 'pass' }; });

/* ---------- kalendar ---------- */
const oD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }, oIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, oPlus = (s, n) => { const d = oD(s); d.setDate(d.getDate() + n); return oIso(d); };
const oEaster = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`; };
/* državni blagdani koji padaju u nastavnu godinu */
function oHol(from, to) {
  const out = []; for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) { const u = oEaster(y); out.push([`${y}-01-01`, 'Nova godina'], [`${y}-01-06`, 'Sveta tri kralja'], [oPlus(u, 1), 'Uskrsni ponedjeljak'], [`${y}-05-01`, 'Praznik rada'], [`${y}-05-30`, 'Dan državnosti'], [oPlus(u, 60), 'Tijelovo'], [`${y}-06-22`, 'Dan antifašističke borbe'], [`${y}-08-05`, 'Dan pobjede'], [`${y}-08-15`, 'Velika Gospa'], [`${y}-11-01`, 'Svi sveti'], [`${y}-11-18`, 'Dan sjećanja'], [`${y}-12-25`, 'Božić'], [`${y}-12-26`, 'Sveti Stjepan']); }
  return out.filter(x => x[0] >= from && x[0] <= to).sort((a, b) => a[0] < b[0] ? -1 : 1);
}
/* nastavni dani jednog dana u tjednu; per = [[od, do], …], off = neradni dani */
function oDates(dow, per, off = []) { const o = new Set(off), out = []; for (const [a, b] of per) for (let d = a; d <= b; d = oPlus(d, 1)) if (oD(d).getDay() === dow && !o.has(d)) out.push(d); return out; }
/* ukupni sati iz plana raspoređuju se po nastavnim danima */
const oSpread = (H, n) => { if (!n || !H) return []; if (H >= n) { const b = Math.floor(H / n), r = H - b * n; return Array.from({ length: n }, (_, i) => b + (i >= n - r ? 1 : 0)); } return Array.from({ length: n }, (_, i) => Math.floor((i + 1) * H / n) - Math.floor(i * H / n)); };
/* termini kolegija iz rasporeda (slots: [{dow, from, hall, t:[vrste]}]) i sati iz plana */
function oGen(k, per, off, slots = k.slots || []) {
  const out = [], note = [];
  for (const t of OTYPES) {
    const H = k.h?.[t] || 0; if (!H) continue; const sl = slots.filter(s => s.t.includes(t)); if (!sl.length) { note.push(`${OT[t][1]}: nema termina u rasporedu`); continue; }
    if (sl.length > 1) note.push(`${OT[t][1]}: ${sl.length} termina tjedno, uzet je prvi`); const s = sl.find(x => x.t.length === 1) || sl[0], ds = oDates(s.dow, per, off);
    oSpread(H, ds.length).forEach((x, i) => x && out.push({ id: `${t}${ds[i].slice(2).replace(/-/g, '')}`, t, d: ds[i], h: x, tm: s.from || '', dv: s.hall || '', rec: 0 }));
  }
  return { ses: out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : OTYPES.indexOf(a.t) - OTYPES.indexOf(b.t)), note };
}
if (typeof module === 'object') module.exports = { ORULE0, oCalc, oIf, oHol, oDates, oSpread, oGen, oAtt, oEaster };
