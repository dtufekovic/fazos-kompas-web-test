'use strict';
/* Crtanje stranice i pokretanje. */
function draw() {
  const root = $('#root'), u = me();
  if (globalThis.ocjDraw?.(root)) return drawModal(); /* područje Ocjenjivanje i vrednovanje */
  if (S.ank) { document.body.classList.remove('in'); paint(root, ankPublic()); return drawModal(); }
  if (S.gnew) { document.body.classList.remove('in'); paint(root, S.ui.role ? authView(S.ui.role) : loginView()); return drawModal(); }
  if (SES && !S.ready) return paint(root, h`<div class="splash"><img src="data/fazos-mark.svg" width="41" height="82" alt=""><b>FAZOS KOMPAS</b><p>${S.dberr || (S.slow ? 'Baza još ne odgovara. Provjerite internetsku vezu.' : 'Učitavam podatke…')}</p>${(S.slow || S.dberr) && h`<div class="acts">${btn('retry', 'Pokušaj ponovno', { cls: 'pri' })}${btn('logout', 'Odjava')}</div>`}</div>`);
  if (u && S.ready) plUse(u);
  if (!SES || !u) { document.body.classList.remove('in'); paint(root, DEMO ? typeof demoHome === 'function' && demoHome() || '' : loginView()); return drawModal(); }
  if (u.stop || u.tmp && !SES.g) { document.body.classList.remove('in'); paint(root, u.stop ? stopView(u) : tmpView(u)); return drawModal(); }
  if (!act(u)) { document.body.classList.remove('in'); paint(root, waitView(u)); return drawModal(); }
  if (ocjAuto() || u.role === 'nastavnik') { document.body.classList.remove('in'); paint(root, splash(S.dberr || 'Otvaram vaše kolegije…')); return drawModal(); }
  if (!NAV[u.role].includes(S.route)) S.route = 'ploca';
  document.body.classList.add('in');
  if (S.tk) { const t = S.tk; S.tk = ''; setTimeout(() => tkShow(t)); }
  const ch = S.p.convo && S.route === 'poruke' && one('convos', S.p.convo);
  if (ch && (ch.at || 0) > (ch.read?.[S.uid] || 0) && document.visibilityState === 'visible' && !S.ui.rd) { S.ui.rd = true; patch('convos', ch.id, { read: { [S.uid]: now() } }).catch(() => { }).finally(() => { S.ui.rd = false; }); scrollChat(); }
  paint(root, DEMO ? h`${demoBar()}${shell()}` : shell()); drawModal();
  const t = $('.tabsx:not(.sm) [aria-selected="true"]'), k = t && `${S.route} ${t.dataset.t}`; if (k && S.ui.tabK !== k) { S.ui.tabK = k; t.parentNode.scrollTo({ left: t.offsetLeft - (t.parentNode.clientWidth - t.clientWidth) / 2 }); }
}
addEventListener('hashchange', () => { if (!DEMO && /^#d=/.test(location.hash)) return location.reload(); if (/^#ocj/.test(location.hash) && S.ocj) return draw(); if (/^#anketa=/.test(location.hash)) { ankRead(); return draw(); } const r = location.hash.slice(1); if (me() && VIEWS[r] && r !== S.route) { if (modal) closeModal(); leaveRoom(); S.route = r; S.p = {}; draw(); scrollTo(0, 0); } });
document.addEventListener('visibilitychange', () => { if (S.ready) changed(); });
addEventListener('error', e => console.error(e.error || e.message));

ACT.retry = () => DB.pull(true);
{ const t = mem.get('theme', ''); if (t) document.documentElement.dataset.theme = t; const r = location.hash.slice(1); if (VIEWS[r]) S.route = r; }
plRead(); tkRead(); ankRead(); boot();
