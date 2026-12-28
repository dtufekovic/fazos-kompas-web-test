'use strict';
/* QR prijava dolaska: kod vrijedi za jedan termin i samo dok ga nastavnik drži otvorenim. Ručni upis ostaje. */
P.qr = '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM18 14h2M14 18v2M7 7v.01M17 7v.01M7 17v.01"/>';

const OQM = [3, 5, 10, 15]; let OQ = null;
const oQL = (k, d) => (k?.ses || []).filter(x => x.d === d && oCanT(k, x.t)), oQId = (k, d) => `${k.id}|${d}|${oQL(k, d).map(x => x.t).sort().join('')}`;
/* zapis termina: kanal i ispisani kod nastaju jednom, pa ispisani QR ostaje isti samo za taj termin */
const oQr = (k, d) => { const i = oQId(k, d); return oOne('qr', i) || !DEMO && { id: i, k: k.id, d, got: {}, till: 0 } || oPut('qr', i, { k: k.id, d, ch: dRnd(12), c: dRnd(6), got: {}, till: 0 }); }, oQHas = (k, d) => { const q = oOne('qr', oQId(k, d)); return q && Object.keys(q.got).length ? q : null; };
/* u pravoj aplikaciji kodove i potvrde vodi baza (ocj_qr) */
const oQTime = () => DEMO ? now() : oSrv(), oQRpc = async (k, d, op, o = {}) => { const q = await oRpc('ocj_qr', { kol: k.id, dan: d, op, ...o }); oTake('qr', q); return q; }, oQCode = async q => (await dHex(`${q.sec}|${Math.floor(oSrv() / 3e4)}`)).slice(0, 6);
const dHex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const oQUrl = (q, c) => `${location.origin}${DEMO ? '/demo' : '/'}#d=${q.ch}${c}`, oQCnt = q => { const l = oUpi(q.k); return [l.filter(e => q.got[e.j]).length, l.length]; }, oQOn = q => OQ?.id === q.id && q.till > oQTime();
const oQLeft = q => { const s = Math.max(0, Math.round((q.till - oQTime()) / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

async function oQStart(q) {
  oQStop(); if (!DEMO) { const o = OQ = { id: q.id, cur: await oQCode(q), up: true }; o.tm = setInterval(oQTick, 1000); return draw(); } const k = oOne('kol', q.k), o = OQ = { id: q.id, tk: new Set(), A: new Map(), B: new Map(), cur: dRnd(6), old: '', at: now(), up: false };
  o.ch = dolCh(q.ch, oQGot, up => { o.up = up; if (OQ === o) draw(); }); o.tm = setInterval(oQTick, 1000); draw();
  for (const e of oUpi(k.id)) { const s = oStu(e.j); o.A.set(await dKeyJ(q.ch, e.j), e.j); o.B.set(e.j, await dKeyN(q.ch, e.j, s.last, s.first)); }
}
function oQStop() { if (!OQ) return; const o = OQ; OQ = null; clearInterval(o.tm); if (!DEMO) return; o.ch.send({ t: 'end' }); setTimeout(() => o.ch.close(), 400); }
function oQTick() {
  const q = oOne('qr', OQ.id); if (!q) return oQStop(); if (!DEMO && q.rot) oQCode(q).then(c => { if (OQ && c !== OQ.cur) { OQ.cur = c; draw(); } }); if (q.till <= oQTime()) { const [n, m] = oQCnt(q); oQStop(); toast(`QR prijava je završena: potvrdilo ${n} od ${m}.`); return draw(); }
  if (DEMO && q.rot && now() - OQ.at > 3e4) { OQ.old = OQ.cur; OQ.cur = dRnd(6); OQ.at = now(); return draw(); } const e = $('#ocQt'); if (e) e.textContent = oQLeft(q);
}
function oQGot(m) {
  const q = OQ && oOne('qr', OQ.id); if (!q || !m.s || !['hi', 'me'].includes(m.t)) return; const k = oOne('kol', q.k), R = (t, o) => OQ.ch.send({ t, s: m.s, ...o }), no = why => R('no', { why });
  if (q.till <= now()) return no('end');
  if (m.t === 'hi') { if (m.c !== q.c && m.c !== OQ.cur && m.c !== OQ.old) return no('old'); OQ.tk.add(m.s); return R('ok', { n: k.name, d: q.d, tm: oQL(k, q.d)[0]?.tm || '', o: oMe().name, till: q.till }); }
  if (!OQ.tk.has(m.s)) return no('old'); const j = OQ.A.get(m.a); if (!j || OQ.B.get(j) !== m.b) return no('list');
  if (q.got[j]) return q.got[j].v === m.v ? R('yes') : no('dup'); if (Object.values(q.got).some(x => x.v === m.v)) return no('dev');
  oUpd('qr', q.id, { got: { ...q.got, [j]: { at: now(), v: m.v } } }); R('yes'); draw();
}

/* ---------- zaslon nastavnika ---------- */
OV.qr = () => {
  const k = oOne('kol', OS.p[0]), d = OS.p[1], L = k ? oQL(k, d) : []; if (!L.length) return empty('qr', 'QR prijava nije dostupna', k?.lock ? 'Kolegij je zaključan.' : 'Otvara je nastavnik koji drži taj termin.', btn('ocGo', 'Kolegiji', { data: { to: 'kolegiji' } }));
  const q = oQr(k, d), on = oQOn(q), [n, m] = oQCnt(q), u = OS.ui.qr ||= { min: 5, rot: true }, tip = oUpi(k.id).find(e => !q.got[e.j]), ts = tip && oStu(tip.j), url = oQUrl(q, on && q.rot ? OQ.cur : q.c), days = oDays(k), rec = L.every(x => x.rec), can = DEMO || d === oDay();
  const who = n > 0 && h`<details class="card grp" data-key="qwho"><summary>${ico('people')}<span><b>Tko je potvrdio</b><small>${n} od ${m}</small></span></summary><div class="rows">${oUpi(k.id).filter(e => q.got[e.j]).sort((a, b) => q.got[b.j].at - q.got[a.j].at).map(e => h`<div class="row" data-key="g-${e.j}"><span><b>${oNm(oStu(e.j))}</b><small>${fmtTime(q.got[e.j].at)}</small></span>${btn('ocQdel', 'Ukloni', { cls: 'sm', data: { j: e.j } })}</div>`)}</div></details>`;
  return h`${oBack(`dan/${k.id}/${d}`, 'Dolasci')}
    <section class="card oqs" id="ocQs"><header><div><h2>${k.name}</h2><small>${oCap(oDw(d))} ${fmtDay(d)} · ${[L[0].tm, L[0].dv, oDayL({ l: L })].filter(Boolean).join(' · ')}</small></div>${on && chip(OQ.up ? 'Povezano' : 'Povezujem…', OQ.up ? 'chok' : 'soft')}</header>
    ${on ? h`<div class="oqb"><div class="oqc" data-key="qr-${url}">${qrSvg(url, 420)}</div><div class="oqi"><p><b id="ocQt" class="oqt">${oQLeft(q)}</b><small>do zatvaranja</small></p><p><b class="oqt">${n}<i>/${m}</i></b><small>potvrdilo dolazak</small></p><p class="muted">Skenirajte kod kamerom mobitela i upišite ime, prezime i JMBAG.${q.rot ? ' Kod se mijenja svakih 30 sekundi.' : ''}</p></div></div>
      <footer>${btn('ocQfin', 'Završi i pregledaj', { cls: 'pri', icon: 'check' })}${btn('ocQadd', 'Još 5 minuta', { icon: 'clock' })}${document.fullscreenEnabled && btn('ocQfs', 'Cijeli zaslon', { icon: 'eye' })}</footer>`
      : h`<div class="pad stack"><p>Studenti skeniraju kod i potvrde dolazak imenom, prezimenom i JMBAG-om. Kod vrijedi samo za ovaj termin i samo dok je prijava otvorena.</p><div><b>Koliko dugo je otvorena</b><div class="osg" role="group" aria-label="Trajanje">${OQM.map(x => h`<button type="button" class="${u.min === x ? 'on' : ''}" data-act="ocQm" data-v="${x}" aria-pressed="${u.min === x ? 'true' : 'false'}">${x} min</button>`)}</div></div>${toggle('ocQr', 'Kod na zaslonu mijenja se svakih 30 sekundi', u.rot, { change: 'ocQr', hint: 'Fotografija koda poslana kolegi brzo prestane vrijediti. Ispisani kod vrijedi cijelu prijavu.' })}</div>
      <footer>${btn('ocQgo', n ? 'Otvori ponovno' : 'Otvori prijavu', { cls: 'pri', icon: 'qr', dis: !can })}${btn('ocQpdf', 'Ispiši kod', { icon: 'download' })}${n > 0 && btn('ocQfin', `Upiši dolaske: ${n} od ${m}`, { icon: 'check' })}</footer>`}</section>
    ${rec && h`<div class="note">${ico('help')}<span>Dolasci za ovaj termin već su upisani. QR prijava ih mijenja tek kad je pregledate i spremite.</span></div>`}
    ${DEMO && ts && h`<div class="note ok">${ico('eye')}<span>Za probu u demu upišite: <b>${ts.first} ${ts.last}</b>, JMBAG <b>${ts.id}</b>. ${on && h`<a class="lnk" href="${url}" target="_blank" rel="noopener">Otvori kao student</a>`}</span></div>`}
    ${d !== oDay() && h`<p class="muted">${DEMO ? 'U pravoj aplikaciji prijava se otvara samo na dan nastave. U demu je možete isprobati za svaki termin.' : `Prijava se otvara samo na dan nastave, ${fmtDay(d)} Kod možete ispisati i ranije.`}</p>`}
    ${who}`;
};
const oQNow = () => { const k = oOne('kol', OS.p[0]); return [k, OS.p[1], oQr(k, OS.p[1])]; };
ACT.ocQm = d => { OS.ui.qr.min = +d.v; draw(); }; ACT.ocQr = (d, el) => { OS.ui.qr.rot = el.checked; draw(); };
ACT.ocQgo = async () => { const [k, d, q] = oQNow(), u = OS.ui.qr; if (!oQL(k, d).length) fail('Nemate pravo na ovaj termin.'); if (!DEMO) { await oQStart(await oQRpc(k, d, 'open', { minuta: u.min, mijenja: u.rot })); oLog(k, '', `Otvorena QR prijava za ${fmtDay(d)}, ${u.min} min`); return scrollTo(0, 0); } await oQStart(oUpd('qr', q.id, { till: now() + u.min * 6e4, rot: u.rot, by: OS.who })); oLog(k, '', `Otvorena QR prijava za ${fmtDay(d)}, ${u.min} min`); scrollTo(0, 0); };
ACT.ocQadd = async () => { const [k, d, q] = oQNow(); if (!DEMO) { await oQRpc(k, d, 'add'); return draw(); } oUpd('qr', q.id, { till: q.till + 3e5 }); draw(); };
ACT.ocQdel = async d => { const [k, dd, q] = oQNow(), g = { ...q.got }; delete g[d.j]; if (DEMO) oUpd('qr', q.id, { got: g }); else await oQRpc(k, dd, 'del', { student: d.j }); oLog(k, d.j, `QR potvrda uklonjena za ${fmtDay(dd)}`); draw(); };
ACT.ocQfs = () => document.fullscreenElement ? document.exitFullscreen() : $('#ocQs').requestFullscreen();
/* rezultat ide u ručni pregled: tko nije potvrdio označen je kao odsutan, a sprema tek nastavnik */
ACT.ocQfin = async () => { const [k, d] = oQNow(), L = oQL(k, d); if (document.fullscreenElement) document.exitFullscreen(); if (OQ?.id === oQId(k, d)) { oQStop(); if (DEMO) oUpd('qr', oQId(k, d), { till: 0 }); else await oQRpc(k, d, 'end'); } const q = oQr(k, d), [n, m] = oQCnt(q); OS.ui.dan = null; const D = oDraft(k, d); for (const e of oUpi(k.id)) { const a = D.ab[e.j] ||= {}; for (const x of L) if (!q.got[e.j]) a[x.id] = x.h; else if (a[x.id] >= x.h) delete a[x.id]; } D.qr = [n, m]; oGo('dan', k.id, d); };

/* ispis: jedna stranica po terminu */
async function oQPdf(k, days) {
  if (!DEMO) for (let i = 0; i < days.length; i += 6) await Promise.all(days.slice(i, i + 6).filter(d => !oQr(k, d).ch).map(d => oQRpc(k, d, 'get')));
  const p = await PDF(); days.forEach((d, i) => { if (i) p.page(); const L = oQL(k, d), q = oQr(k, d), g = qr(oQUrl(q, q.c)), N = g.length, S = 330, u = S / N, x0 = (595 - S) / 2, y0 = 190; p.band(k.name, `${oCap(oDw(d))} ${fmtDay(d)} · ${[L[0].tm, L[0].dv, oDayL({ l: L })].filter(Boolean).join(' · ')}`);
    p.text('Potvrdite dolazak na nastavu', { s: 20, b: true, c: [6, 60, 37], gap: 2 }); p.text('Skenirajte kod kamerom mobitela, zatim upišite ime, prezime i JMBAG.', { s: 12 });
    g.forEach((r, y) => { for (let x = 0; x < N; x++) if (r[x]) { let e = x; while (r[e + 1]) e++; p.rect(x0 + x * u, y0 + y * u, (e - x + 1) * u + .1, u + .1, [6, 60, 37]); x = e; } });
    [['Kod vrijedi samo za ovaj termin i samo dok ga nastavnik drži otvorenim.', 12], ['Svaki student potvrđuje dolazak sa svojeg mobitela i samo za sebe.', 12], ['Ako nemate mobitel, javite se nastavniku i on će upisati dolazak.', 12]].forEach(([t, s], j) => p.put(x0, y0 + S + 30 + j * 20, t, { s, c: [35, 45, 40] })); });
  await saveFile(`${fileName(`qr-${k.name}${days.length > 1 ? "-svi-termini" : `-${days[0]}`}`)}.pdf`, await p.blob());
}
ACT.ocQpdf = async () => { const [k, d] = oQNow(); await oQPdf(k, [d]); };
ACT.ocQall = async d => { const k = oOne('kol', d.k), l = oDays(k).map(x => x.d).filter(x => oQL(k, x).some(s => !s.rec)); if (!l.length) fail('Nema više termina bez upisanih dolazaka.'); await oQPdf(k, l); };
