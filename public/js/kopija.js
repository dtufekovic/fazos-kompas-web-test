'use strict';
/* Vraćanje iz sigurnosne kopije: najprije pregled razlika, zatim samo ono što je administrator potvrdio. Prije upisa preuzima se današnja kopija. */

const RVC = { praksa: 'Prijave za praksu', termini: 'Termini', dolasci: 'Dolasci', internships: 'Prakse s dnevnikom', logs: 'Zapisi u dnevnicima', settings: 'Postavke', employers: 'Tvrtke', jobs: 'Oglasi', applications: 'Prijave na oglase', interviews: 'Razgovori za posao', events: 'Događaji', bookings: 'Rezervacije', passport: 'Career Passport', recs: 'Preporuke', interventions: 'Intervencije', outcomes: 'Zaposlenja', mentorships: 'Mentorstva', objave: 'Obavijesti', dokumenti: 'Dokumenti', evaluacije: 'Evaluacije', anklink: 'Linkovi za ankete', posts: 'Objave u zajednici', comments: 'Komentari', groups: 'Grupe', invites: 'Pozivi', odgovori: 'Odgovori u anketama', ankete: 'Ispunjene ankete', users: 'Podaci u računima' };
const RVO = { post: 'Postavke ocjenjivanja', oso: 'Nastavnici', stu: 'Studenti na kolegijima', kol: 'Kolegiji i termini', upi: 'Dolasci i ocjene' };
const stab = v => Array.isArray(v) ? v.map(stab) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => k !== 'id' && k !== '_s').map(k => [k, stab(v[k])])) : v, isto = (a, b) => JSON.stringify(stab(a)) === JSON.stringify(stab(b));
ACT.rvFile = async (d, el) => {
  const f = el.files[0]; el.value = ''; if (!f) return; let j; try { j = JSON.parse(await f.text()); } catch { fail('Ovo nije kopija iz KOMPAS-a. Odaberite datoteku kompas-kopija-….json.'); }
  if (!j || typeof j !== 'object' || !j.users || !j.praksa || !j.settings) fail('Ovo nije kopija iz KOMPAS-a. Odaberite datoteku kompas-kopija-….json.'); await DB.pull(true); const rows = [];
  for (const [c, t] of Object.entries(RVC)) { const a = Object.entries(j[c] || {}), miss = a.filter(([i]) => !D[c].has(i)), diff = ['odgovori', 'ankete'].includes(c) ? [] : a.filter(([i, v]) => D[c].has(i) && !isto(v, D[c].get(i))); if (miss.length || diff.length) rows.push({ c, t, miss: c === 'users' ? [] : miss, gone: c === 'users' ? miss.length : 0, diff }); }
  if (j.ocj && uvO()) { await uvData(); for (const [c, t] of Object.entries(RVO)) { const a = Object.entries(j.ocj[c] || {}), miss = a.filter(([i]) => !OD[c].has(i)), diff = a.filter(([i, v]) => OD[c].has(i) && !isto(v, OD[c].get(i))); if (miss.length || diff.length) rows.push({ c, t, o: true, k: `o-${c}`, miss, gone: 0, diff }); } }
  S.ui.rv = { name: f.name, noO: !j.ocj && uvO(), day: (f.name.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || '', rows, on: Object.fromEntries(rows.map(r => [r.k ||= r.c, r.miss.length > 0])), all: false }; draw();
};
ACT.rvX = () => { S.ui.rv = null; draw(); };
ACT.rvOn = (d, el) => { S.ui.rv.on[d.k] = el.checked; draw(); };
ACT.rvAll = (d, el) => { const r = S.ui.rv; r.all = el.checked; r.rows.forEach(q => { r.on[q.k] = q.miss.length > 0; }); draw(); };
const rvN = () => { const r = S.ui.rv; return r.rows.filter(q => r.on[q.k]).reduce((n, q) => n + q.miss.length + (r.all && !q.o ? q.diff.length : 0), 0); };
function rvCard() {
  const r = S.ui.rv, pick = h`<label class="btn">${ico('upload')}Odaberi kopiju<input type="file" accept=".json,application/json" data-change="rvFile" hidden></label>`;
  if (!r) return card('Vraćanje iz kopije', h`<div class="pad stack"><p>Ako se nešto greškom obriše, vratite to iz ranije preuzete kopije. Prvo vidite što nedostaje, pa birate što se vraća.</p><div class="acts">${pick}</div><p class="muted">Obrisani računi se ne vraćaju, osoba se registrira ponovno. Kopija ne sadrži fotografije, uputnice, priloge ni privatne poruke.</p></div>`);
  if (!r.rows.length) return card('Vraćanje iz kopije', h`<div class="pad stack"><p class="note ok"><span><b>Ništa ne nedostaje.</b><br>Sve iz datoteke ${r.name} već je u bazi.</span></p><div class="acts">${btn('rvX', 'Zatvori')}${pick}</div></div>`);
  const n = rvN(), gone = sum(r.rows.map(q => q.gone));
  return card(`Kopija${r.day ? ` od ${fmtDay(r.day)}` : `: ${r.name}`}`, h`<div class="rows">${r.rows.filter(q => q.miss.length || r.all && q.diff.length || q.diff.length).map(q => h`<div class="row" data-key="rv-${q.k}"><input type="checkbox" class="pck" id="rv-${q.k}" aria-label="Vrati: ${q.t}" ${raw(r.on[q.k] ? 'checked' : '')} ${raw(q.miss.length || r.all && !q.o ? '' : 'disabled')} data-change="rvOn" data-k="${q.k}"><span><b>${q.t}</b><small>${[q.miss.length && `nedostaje ${q.miss.length}`, q.diff.length && `mijenjano nakon kopije: ${q.diff.length}${q.o ? ', ostaje današnje' : ''}`].filter(Boolean).join(' · ')}</small></span></div>`)}</div>
    <div class="pad stack">${toggle('rvA', 'Vrati i stare vrijednosti izmijenjenih zapisa', r.all, { change: 'rvAll', hint: 'Prepisuje ono što je mijenjano nakon kopije. Uključite samo ako znate da je današnje stanje pogrešno, i ostavite kvačicu samo uz ono što vraćate.' })}${r.rows.some(q => q.o) && h`<p class="muted">Kod ocjenjivanja se vraća samo ono čega više nema. Upisane ocjene nikad se ne prepisuju, a vraćeni zapisi ostaju zabilježeni u Promjenama.</p>`}${r.noO && h`<p class="muted">Ova kopija ne sadrži kolegije ni ocjene jer je napravljena prije nego što su dodani.</p>`}${gone > 0 && h`<p class="muted">${plural(gone, 'račun iz kopije više ne postoji i ne vraća se', 'računa iz kopije više ne postoje i ne vraćaju se', 'računa iz kopije više ne postoji i ne vraća se')}. Preskaču se i zapisi koji pripadaju tim osobama.</p>`}${S.ui.job && h`<p class="note ok"><span>${S.ui.job}</span></p>`}<div class="acts">${btn('rvGo', n ? `Vrati ${plural(n, 'zapis', 'zapisa', 'zapisa')}` : 'Ništa nije odabrano', { cls: 'pri', icon: 'check', dis: !n })}${btn('rvX', 'Odustani')}</div></div>`);
}
ACT.rvGo = () => { const r = S.ui.rv, n = rvN(); confirmBox('Vratiti podatke iz kopije?', `${plural(n, 'zapis se upisuje', 'zapisa se upisuju', 'zapisa se upisuje')} u bazu.${r.all ? ' Dio današnjih podataka bit će prepisan starima.' : ' Postojeći podaci se ne mijenjaju.'} Prije toga preuzima se kopija današnjeg stanja, pa se možete vratiti.`, 'Vrati', async () => {
  await ACT.dbExport(); const l = r.rows.filter(q => r.on[q.k] && !q.o).flatMap(q => [...q.miss, ...(r.all ? q.diff : [])].map(([i, d]) => ({ c: q.c, i, d }))), lo = r.rows.filter(q => r.on[q.k] && q.o).flatMap(q => q.miss.map(([i, d]) => ({ c: q.c, i, d }))), N = l.length + lo.length, T = { add: 0, upd: 0, skip: 0 };
  try { for (let i = 0, k; i < l.length; i = k) { let sz = 0; for (k = i; k < l.length && k - i < 200 && sz < 9e5; k++) sz += JSON.stringify(l[k].d).length; S.ui.job = `Vraćam: ${k} od ${N}`; changed(); const z = await http('/rest/v1/rpc/kompas_vrati', { body: { l: l.slice(i, k), sve: r.all } }); for (const q in T) T[q] += z[q] || 0; }
    for (let i = 0; i < lo.length; i += 200) { S.ui.job = `Vraćam: ${Math.min(N, l.length + i + 200)} od ${N}`; changed(); const z = await ocjVrati(lo.slice(i, i + 200), r.day); for (const q in T) T[q] += z[q] || 0; } if (lo.length) await uvData(); } finally { S.ui.job = ''; await DB.pull(true); }
  S.ui.rv = null; audit(`Vraćeno iz kopije: ${T.add} dodano, ${T.upd} izmijenjeno`, 'Uspješno'); draw(); toast(`Vraćeno: ${T.add + T.upd}.${T.skip ? ` Preskočeno: ${T.skip}.` : ''}`);
}, true); };

/* ---------- kolegiji, dolasci i ocjene u kopiji ---------- */
/* svi zapisi modula osim privremenih QR kodova i registracija; čita ih samo glavni administrator */
async function ocjKopija() {
  if (!uvO()) return null; const o = {}; if (DEMO) { if (!uvOd()) return null; for (const c of [...Object.keys(RVO), 'opo', 'log']) o[c] = Object.fromEntries([...(OD[c] || [])].map(([i, d]) => [i, less(d, 'id')])); return o; }
  const r = await http('/rest/v1/rpc/ocj_pull', { body: {} }); if (!r?.me) throw { message: 'Nema pristupa ocjenjivanju.' }; for (const [c, i, d] of r.docs) if (d && !['reg', 'rac', 'qr'].includes(c)) (o[c] ||= {})[i] = d; return o;
}
async function ocjVrati(l, dan) {
  if (!DEMO) return http('/rest/v1/rpc/ocj_vrati', { body: { l, dan: dan || '' } }); let add = 0; for (const { c, i, d } of l) if (!OD[c].has(i) && (c !== 'upi' || OD.kol.has(d.k) && OD.stu.has(d.j))) { OD[c].set(i, { ...d, id: i }); add++; } oIx = oKx = null; globalThis.oPersist?.(); return { add, upd: 0, skip: l.length - add };
}
/* podsjetnik: besplatni plan baze nema automatske kopije */
const kopAt = () => one('settings', 'kopija')?.at || 0, kopDays = () => Math.floor((now() - kopAt()) / 864e5), kopT = () => { const n = kopDays(); return !kopAt() ? 'još nije preuzeta' : n < 1 ? `preuzeta danas u ${fmtTime(kopAt())}` : n < 2 ? 'preuzeta jučer' : `stara ${plural(n, 'dan', 'dana', 'dana')}`; };
const kopLine = () => chief() && h`<p>Zadnja kopija: <b>${kopT()}</b>.</p>`;
const kopCard = () => chief() && (!kopAt() || kopDays() >= 7) && h`<p class="note" data-key="kop"><span><b>Sigurnosna kopija ${kopT()}.</b><br>Preuzmite je jednom tjedno i spremite na sigurno mjesto.</span>${btn('dbExport', 'Preuzmi', { cls: 'sm pri', icon: 'download' })}</p>`;
