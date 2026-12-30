'use strict';
/* Ocjenjivanje: veza sa stvarnom bazom. Ekrani mijenjaju podatke odmah, a ovdje se šalju samo promijenjeni dijelovi zapisa, pa se istodobni upisi dvoje nastavnika ne pregaze. */

const OB = {}, OX = { since: null, dt: 0, tm: 0, chain: Promise.resolve(), sv: '', full: 0, tries: 0 };
const OVC = ['reg', 'rac'], oRpc = (f, body = {}) => http('/rest/v1/rpc/' + f, { body }), oSrv = () => now() + OX.dt, oSame = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const oSer = f => { const p = OX.chain.then(f); OX.chain = p.catch(() => { }); return p; };

/* razlika dvaju zapisa po poljima; izostanci po terminu, a satnica po terminima */
function oDiff(a, b) {
  const p = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === 'id' || oSame(a[k], b[k])) continue; const x = a[k], y = b[k];
    if (y === undefined) p.push({ k }); else if (k === 'ab') { for (const s of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) if (!oSame(x?.[s], y?.[s])) p.push(y?.[s] === undefined ? { k, s } : { k, s, v: y[s] }); }
    else if (k === 'ses' && Array.isArray(x) && Array.isArray(y)) { const X = new Map(x.map(e => [e.id, e])), Y = new Map(y.map(e => [e.id, e])); for (const [e, v] of Y) if (!oSame(X.get(e), v)) p.push({ k, e, v }); for (const e of X.keys()) if (!Y.has(e)) p.push({ k, e }); }
    else p.push({ k, v: y });
  } return p;
}
function oPatchJs(o, p) {
  const r = { ...o }; for (const x of p) {
    if ('e' in x) { const a = r[x.k] || [], i = a.findIndex(e => e.id === x.e); r[x.k] = !('v' in x) ? a.filter(e => e.id !== x.e) : i < 0 ? [...a, x.v] : a.map((e, n) => n === i ? x.v : e); }
    else if ('s' in x) { const m = { ...r[x.k] }; if ('v' in x) m[x.s] = x.v; else delete m[x.s]; r[x.k] = m; } else if ('v' in x) r[x.k] = x.v; else delete r[x.k];
  } return r;
}
const oDirty = () => OC.some(c => c !== 'qr' && c !== 'reg' && (OD[c].size !== OB[c].size || [...OD[c]].some(([i, d]) => OB[c].get(i) !== d)));
/* zapis koji je već u bazi: ne šalje se ponovno */
const oTake = (c, d) => { OD[c].set(d.id, d); OB[c].set(d.id, d); oIx = oKx = null; };

globalThis.oPersist = () => { if (!OD) return; clearTimeout(OX.tm); OX.tm = setTimeout(() => oSer(oPush), 250); };
/* redoslijed: prvo novi studenti, osobe i kolegiji, zatim upisi, na kraju brisanja */
const ORD = ['stu', 'oso', 'post', 'kol', 'upi', 'opo', 'log'];
async function oPush() {
  if (!OD) return; const A = [], P2 = [], X = []; for (const c of ORD) { for (const [i, d] of OD[c]) { const b = OB[c].get(i); if (b === d) continue; if (!b) { const { id, ...v } = d; A.push([{ op: 'set', c, i, d: v }, d]); } else { const p = oDiff(b, d); if (p.length) P2.push([{ op: 'patch', c, i, p }, d]); else OB[c].set(i, d); } } }
  for (const c of ['upi', 'kol', 'stu', 'oso']) for (const i of OB[c].keys()) if (!OD[c].has(i)) X.push([{ op: 'del', c, i }, null]);
  const all1 = [...A, ...P2, ...X]; if (!all1.length) return oState(''); oState('wait');
  for (let k = 0; k < all1.length; k += 400) {
    const part = all1.slice(k, k + 400);
    try { await oRpc('ocj_write', { ops: part.map(x => x[0]) }); OX.tries = 0; for (const [o, d] of part) d ? OB[o.c].set(o.i, d) : OB[o.c].delete(o.i); }
    catch (e) {
      if (e.code === 'net' || !/^[A-Z0-9]{5}$|user/.test(String(e.code))) { oState('err'); OX.tries++; OX.tm = setTimeout(() => oSer(oPush), Math.min(30000, 3000 * OX.tries)); return; }
      /* baza je odbila: vrati te zapise na stanje iz baze i reci zašto */
      for (const [o] of part) { const b = OB[o.c].get(o.i); b ? OD[o.c].set(o.i, b) : OD[o.c].delete(o.i); } oIx = oKx = null; OS.ui.dan = null; oState(''); toast(e.message || 'Promjena nije spremljena.', 'err'); draw(); return;
    }
  }
  oState(''); if (oDirty()) oPersist(); /* trag promjena nastaje u bazi, pa se odmah preuzima */ else if (all1.some(([o]) => ['upi', 'kol', 'post'].includes(o.c))) setTimeout(() => oSer(() => oPull()).catch(() => { }), 200);
}
function oState(s) { if (OX.sv === s) return; OX.sv = s; draw(); }
globalThis.oSvView = () => OX.sv && h`<span class="osvs ${OX.sv}" role="status">${OX.sv === 'err' ? 'Nije spremljeno, čekam vezu' : 'Spremam…'}</span>`;
addEventListener('beforeunload', e => { if (OD && (OX.sv || oDirty())) e.preventDefault(); });

async function oPull(full) {
  if (!SES || !OD) return; full ||= !OX.since || role() === 'nastavnik' && now() - OX.full > 6e5; const r = await oRpc('ocj_pull', full ? {} : { since: OX.since }); if (!SES) return;
  if (!r.me) { const o = OS.on; OD = null; OS.on = false; S.ocj = null; if (o) { document.body.classList.remove('ocj'); toast('Više nemate pristup ocjenjivanju.', 'err'); if (role() === 'nastavnik') await DB.pull(true); draw(); } return; }
  OX.since = r.now; OX.dt = r.ms - now(); OS.who = r.me.id; let ch = full, again = false;
  if (full) { OX.full = now(); for (const c of [...OC, ...OVC]) { const seen = new Set(r.docs.filter(d => d[0] === c).map(d => d[1])); for (const i of [...(OB[c]?.keys() || [])]) if (!seen.has(i)) { if (OD[c].get(i) === OB[c].get(i)) OD[c].delete(i); OB[c].delete(i); } } }
  for (const [c, i, v] of r.docs) {
    if (!OD[c]) continue; const b = OB[c].get(i), d = OD[c].get(i); if (!v) { if (b || d) { OB[c].delete(i); OD[c].delete(i); ch = true; } continue; } if (!full && c === 'kol' && !b && role() !== 'admin' && !me()?.dean) again = true;
    const n = { ...v, id: i }; if (b && oSame(b, n)) continue; ch = true; OB[c].set(i, n); OD[c].set(i, d && d !== b ? oPatchJs(n, oDiff(b || {}, d)) : n);
  }
  if (ch) { oIx = oKx = null; if (OS.on || S.route === 'uvoz') draw(); } if (again) return oPull(true);
}
async function oTick() { if (OS.on && SES && (document.visibilityState === 'visible' || now() - OX.last > 6e4)) { OX.last = now(); await oSer(() => oPull()).catch(() => { }); } OX.loop = setTimeout(oTick, OS.rt === 'qr' && OQ ? 2500 : 8000); }
addEventListener('focus', () => OS.on && oSer(() => oPull()).catch(() => { }));

/* podaci bez ulaska u područje: koristi ih i zajednički uvoz (uvozi.js) */
async function ocjData() {
  if (!OD) { OD = {}; for (const c of [...OC, ...OVC]) { OD[c] = new Map(); OB[c] = new Map(); } OX.since = null; try { await oSer(() => oPull(true)); } catch (e) { OD = null; throw e; } if (!OD) return; } else oSer(() => oPull()).catch(() => { });
  if (!oMe()) { OD = null; throw { message: 'Pristup još nije spreman. Pokušajte ponovno.' }; }
}
async function ocjStart() {
  await ocjData(); if (!OD) return;
  OS.on = true; OS.ui = {}; OX.last = now(); clearTimeout(OX.loop); OX.loop = setTimeout(oTick, 8000); if (!oRead()) { history.replaceState(null, '', location.pathname + '#ocj/pocetna'); oRead(); } if (OS.rt === 'registracija') OS.rt = 'pocetna'; draw(); scrollTo(0, 0);
  for (const x of all('notifs', x => x.to === S.uid && !x.read && inArea(x, 1))) patch('notifs', x.id, { read: true }).catch(() => { });
}
/* odjava ili drugi račun: podaci ne ostaju u memoriji */
globalThis.oWipe = () => { oQStop(); OD = null; OX.since = null; OX.sv = ''; clearTimeout(OX.loop); clearTimeout(OX.tm); OS.on = false; OS.who = ''; OS.ui = {}; document.body.classList.remove('ocj'); };

/* ---------- registracije i računi ---------- */
const ORM = { s: 'Pristup ocjenjivanju i vrednovanju je odobren', t: r => `Poštovani,\n\nregistracija na ime ${r.name} je odobrena. Prijavite se službenim e-mailom i lozinkom koju ste odabrali. Otvaraju se kolegiji na kojima predajete: dolasci, kolokviji, bodovi i ocjene.\n\nAko neki kolegij nedostaje, javite se administratoru.` };
async function oRegOk(r, u) { await oRpc('ocj_odobri', { racun: r.id, oso: u.o === '+' ? null : u.o, rola: u.r }); await oSer(() => oPull(true)); api('mail', { proj: false, target: r.id, subject: ORM.s, title: 'Vaš račun je odobren', text: ORM.t(r) }).catch(() => { }); }
/* bez uključenog slanja: gotova poruka u pošti administratora */
const oRegMail = r => openModal(() => ({ title: 'Pristup je odobren', body: h`<p class="lead">Javite osobi ${r.name} da se može prijaviti. Gumb otvara vašu poštu s gotovom porukom.</p>`, foot: h`${btn('close', 'Ne treba')}<a class="btn pri" data-act="ocMailed" href="mailto:${encodeURIComponent(r.mail)}?subject=${encodeURIComponent(ORM.s)}&body=${encodeURIComponent(`${ORM.t(r)}\n\n${location.origin}`.replace(/\n/g, '\r\n'))}">${ico('send')}Otvori e-mail</a>` }));
ACT.ocMailed = () => setTimeout(closeModal, 600);
async function oRegNo(r) { await api('erase', { target: r.id }); await oSer(() => oPull(true)); }

/* studenti iz prijava za stručnu praksu dobivaju obvezne kolegije; ponavljanje dodaje samo ono što nedostaje */
ACT.ocPr = async () => {
  toast('Dodjeljujem…'); await oSer(oPush); const r = await oRpc('ocj_iz_prakse'); await oSer(() => oPull(true));
  const list = (t, l, no) => l.length > 0 && h`<details class="card grp"><summary>${ico('help')}<span><b>${t}: ${l.length}</b><small>${no}</small></span></summary><div class="rows">${l.map(([a, b]) => OD.stu.has(a) ? h`<button type="button" class="row" data-act="ocGo" data-to="student/${a}"><span><b>${b}</b>${!oNoJ({ id: a }) && h`<small>${a}</small>`}</span>${ico('arrow')}</button>` : h`<div class="row"><span><b>${a}</b><small>${b}</small></span></div>`)}</div></details>`;
  openModal(() => ({ title: 'Studenti iz stručne prakse', body: h`<div class="stack"><p class="lead">${plural(r.stu, 'student', 'studenta', 'studenata')} na ${plural(r.kol, 'kolegiju', 'kolegija', 'kolegija')}. Novih studenata ${r.nov}, novih upisa ${r.upi}.</p>${list('Bez ispravnog JMBAG-a', r.bez, 'otvorite studenta i upišite broj')}${list('Provjerite JMBAG', r.prov, 'nedostajale su vodeće nule')}${list('Bez kolegija', r.nema, 'smjer ili godina nisu prepoznati')}<p class="muted">Izborni kolegiji nisu u prijavi za praksu. Dodajte ih iz tablice ili na stranici studenta.</p></div>`, foot: btn('close', 'U redu', { cls: 'pri' }) }), { wide: true });
};
