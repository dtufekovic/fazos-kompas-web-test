'use strict';
/* Potvrda dolaska QR kodom: kanal između mobitela studenta i zaslona nastavnika te stranica koju otvori skenirani kod.
   U demu nema tablice u bazi: poruke idu izravno, a mobitel šalje samo sažetak imena i JMBAG-a. */

const DRND = 'abcdefghjkmnpqrstuvwxyz23456789', dRnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => DRND[x % DRND.length]).join('');
const dHash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
const dNorm = s => norm(s).replace(/[^a-z]/g, ''), dKeyJ = (c, j) => dHash(`${c}|${j}`), dKeyN = (c, j, last, first) => dHash(`${c}|${j}|${dNorm(last)}|${dNorm(first)}`);

/* isti uređaj preko BroadcastChannela, drugi uređaji preko kanala na poslužitelju */
function dolCh(id, on, st) {
  const seen = new Set(), bc = 'BroadcastChannel' in globalThis ? new BroadcastChannel('kompas-d-' + id) : null, T = 'realtime:kompas-d-' + id; let ws, ref = 0, jr = '', hb, end = false, up = false, wait = 1000;
  const got = m => { if (!m?.i || seen.has(m.i)) return; seen.add(m.i); on(m); }, put = (event, payload, topic = T) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: jr || String(ref) })); };
  if (bc) bc.onmessage = e => got(e.data);
  const open = () => {
    if (end) return; try { ws = new WebSocket(`${CFG.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${CFG.key}&vsn=1.0.0`); } catch { return st?.(false); }
    ws.onopen = () => { jr = ''; put('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } }); jr = String(ref); hb = setInterval(() => put('heartbeat', {}, 'phoenix'), 25000); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== T) return; if (m.event === 'phx_reply' && m.ref === jr) { up = m.payload?.status === 'ok'; if (up) wait = 1000; st?.(up); } else if (m.event === 'broadcast') got(m.payload?.payload); };
    ws.onclose = () => { clearInterval(hb); if (up) { up = false; st?.(false); } if (!end) setTimeout(open, wait = Math.min(15000, wait * 2)); };
  };
  open();
  return { send(m) { const x = { ...m, i: dRnd(10) }; seen.add(x.i); bc?.postMessage(x); put('broadcast', { type: 'broadcast', event: 'm', payload: x }); }, close() { end = true; clearInterval(hb); bc?.close(); ws?.close(); }, get up() { return up; } };
}

/* ---------- stranica studenta: bez računa, bez šifre i bez ostatka modula ---------- */
let DO = null;
const DWHY = { old: ['Kod je istekao', 'Kod na zaslonu stalno se mijenja. Skenirajte ga ponovno.'], end: ['Prijava je zatvorena', 'Ako ste na nastavi, javite se nastavniku. On može upisati dolazak i ručno.'] };
function dolStart(ch, code) {
  document.title = 'Potvrda dolaska – FAZOS KOMPAS'; document.body.classList.remove('in');
  DO = { ch, code, s: dRnd(12), st: 'load', n: 0, d: null, err: '', v: {} }; let dev = ''; try { dev = localStorage.getItem('kompas.ur') || ''; if (!dev) localStorage.setItem('kompas.ur', dev = dRnd(16)); } catch { } DO.dev = dev || DO.s;
  DO.c = dolCh(ch, dolOn, () => { if (DO.st === 'load' || DO.st === 'off') dolHi(); draw(); }); globalThis.ocjDraw = root => { paint(root, dolView()); return true; };
  dolHi(); setInterval(() => { if (DO.st === 'load' || DO.st === 'off') { if (++DO.n > 3) DO.st = 'off'; dolHi(); draw(); } else if (DO.st === 'ok' && DO.d.till < now()) { DO.st = 'no'; DO.why = 'end'; draw(); } }, 2000); draw();
}
const dolHi = () => DO.c.send({ t: 'hi', s: DO.s, c: DO.code });
function dolOn(m) {
  if (m.t === 'end' && DO.st === 'ok') { DO.st = 'no'; DO.why = 'end'; return draw(); } if (m.s !== DO.s) return;
  if (m.t === 'ok' && ['load', 'off'].includes(DO.st)) { DO.st = 'ok'; DO.d = m; draw(); }
  else if (m.t === 'yes') { DO.ans?.(); DO.st = 'yes'; DO.at = now(); draw(); scrollTo(0, 0); navigator.vibrate?.(120); }
  else if (m.t === 'no') { DO.ans?.(); if (DWHY[m.why]) { DO.st = 'no'; DO.why = m.why; } else DO.err = { dup: 'Dolazak s tim JMBAG-om već je potvrđen.', dev: 'S ovog mobitela već je potvrđen dolazak drugog studenta.' }[m.why] || 'Podaci se ne podudaraju s popisom kolegija. Provjerite ime, prezime i JMBAG ili se javite nastavniku.'; draw(); }
}
FORM.dolJa = async v => {
  const j = v.dJ.replace(/\D/g, ''); DO.err = ''; if (dNorm(v.dIme).length < 2 || dNorm(v.dPrez).length < 2) fail('Upišite ime i prezime.'); if (j.length !== 10) fail('JMBAG ima 10 znamenki.');
  const m = { t: 'me', s: DO.s, a: await dKeyJ(DO.ch, j), b: await dKeyN(DO.ch, j, v.dPrez, v.dIme), v: await dHash(`${DO.ch}|${DO.dev}`) }; let ok = false; DO.name = `${v.dIme.trim()} ${v.dPrez.trim()}`;
  for (let i = 0; i < 4 && !ok; i++) { DO.c.send(m); ok = await Promise.race([new Promise(r => { DO.ans = () => r(true); }), new Promise(r => setTimeout(() => r(false), 2500))]); } DO.ans = null;
  if (!ok) { DO.err = 'Nema odgovora. Provjerite internet i pokušajte ponovno.'; draw(); }
};
ACT.dolRe = () => location.reload();
const dolView = () => { const o = DO, d = o.d, box = b => h`<div class="lbox dol">${b}</div>`, info = d && h`<div class="dolk"><b>${d.n}</b><span>${[`${fmtDay(d.d)}`, d.tm, d.o].filter(Boolean).join(' · ')}</span></div>`; return h`<div class="auth" data-key="dol"><i class="leaf l1"></i><i class="leaf l2"></i><header class="ah"><div class="al">${flogo('')}<div><strong>FAZOS KOMPAS</strong><span>Potvrda dolaska</span></div></div></header>
  ${o.st === 'yes' ? box(h`<span class="dolc">${ico('check')}</span><h2>Dolazak je potvrđen</h2><p>${o.name}, zabilježeni ste u ${fmtTime(o.at)}.</p>${info}<p class="muted">Stranicu možete zatvoriti.</p>`)
    : o.st === 'no' ? box(h`<span class="dolc x">${ico('x')}</span><h2>${DWHY[o.why][0]}</h2><p>${DWHY[o.why][1]}</p>${info}`)
    : o.st === 'ok' ? box(h`<h2>Potvrdite dolazak</h2>${info}<form data-form="dolJa" class="stack">${field('dIme', 'Ime', '', { req: true, attr: 'autocomplete="given-name" autocapitalize="words" maxlength="40"' })}${field('dPrez', 'Prezime', '', { req: true, attr: 'autocomplete="family-name" autocapitalize="words" maxlength="60"' })}${field('dJ', 'JMBAG', '', { req: true, ph: '10 znamenki', attr: 'inputmode="numeric" autocomplete="off" maxlength="14"' })}${o.err && h`<p class="dole" role="alert">${o.err}</p>`}<button type="submit" class="btn pri">${ico('check')}Potvrđujem da sam na nastavi</button></form><p class="muted">Demo: prolaze samo izmišljeni studenti s popisa.</p>`)
    : o.st === 'off' ? box(h`<h2>${o.c.up ? 'Prijava još nije otvorena' : 'Nema veze'}</h2><p>${o.c.up ? 'Nastavnik je otvara na početku ili tijekom sata. Ostavite ovu stranicu otvorenom, sama će se nastaviti.' : 'Veza s poslužiteljem nije uspjela. Provjerite internet.'}</p>${btn('dolRe', 'Pokušaj ponovno', { icon: 'refresh' })}`)
    : box(h`<h2>Povezujem…</h2><p>Trenutak, provjeravam kod.</p>`)}</div>`; };
