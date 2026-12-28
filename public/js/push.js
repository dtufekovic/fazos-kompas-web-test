'use strict';
/* Obavijesti na uređaju i kad je aplikacija zatvorena, te broj mobitela svih korisnika. */

const PU = { st: '', key: '' };   // st: on | off | ban (zabranjeno u pregledniku) | ios (treba početni zaslon) | no (preglednik ne podržava)
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const isApp = () => matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
const pushRpc = (op, s) => http('/rest/v1/rpc/kompas_push', { body: { op, s } }), k64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pushSub = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
/* poslije prijave: je li ovaj uređaj uključen za ovu osobu */
async function pushCheck() {
  if (DEMO) { PU.st ||= 'off'; return changed(); }
  if (!('serviceWorker' in navigator)) PU.st = 'no'; else if (!('PushManager' in window) || !('Notification' in window)) PU.st = isIos() && !isApp() ? 'ios' : 'no';
  else if (Notification.permission === 'denied') PU.st = 'ban';
  else try { const s = await pushSub(), mine = s && await pushRpc('has', { endpoint: s.endpoint }); if (s && !mine) { await pushRpc('del', { endpoint: s.endpoint }).catch(() => { }); await s.unsubscribe(); } PU.st = mine ? 'on' : 'off'; if (!mine) api('pushkey').then(r => { PU.key = r.key; }).catch(() => { }); } catch { PU.st = 'off'; }
  changed(); if (modal) drawModal();
}
ACT.pushOn = async () => {
  if (PU.st === 'ios') return ACT.pushIos(); if (DEMO) { PU.st = 'on'; changed(); if (modal) drawModal(); return toast('Obavijesti su uključene (demo).'); }
  if (await Notification.requestPermission() !== 'granted') { PU.st = Notification.permission === 'denied' ? 'ban' : 'off'; changed(); if (modal) drawModal(); fail('Preglednik nije dopustio obavijesti. Dopustite ih u postavkama stranice pa pokušajte ponovno.'); }
  PU.key ||= (await api('pushkey')).key; await navigator.serviceWorker.register('/sw.js'); const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
  if (s && b64u(s.options?.applicationServerKey || new ArrayBuffer(0)) !== PU.key) { await s.unsubscribe(); s = null; }
  try { s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k64(PU.key) }); } catch { fail('Ovaj preglednik trenutačno ne može primati obavijesti. Pokušajte u Chromeu, Edgeu ili Firefoxu.'); }
  await pushRpc('add', { ...s.toJSON(), ua: navigator.userAgent.slice(0, 120) }); PU.st = 'on'; mem.del('pushNo'); changed(); if (modal) drawModal(); toast('Obavijesti su uključene na ovom uređaju.');
};
async function pushOff() { if (DEMO) { PU.st = 'off'; return; } try { const s = await pushSub(); if (s) { await pushRpc('del', { endpoint: s.endpoint }).catch(() => { }); await s.unsubscribe(); } } catch { } PU.st = 'off'; }
ACT.pushOff = async () => { await pushOff(); changed(); if (modal) drawModal(); toast('Obavijesti na ovom uređaju su isključene.'); };
ACT.pushTest = async () => { if (!DEMO) await pushRpc('test'); toast('Probna obavijest stiže za nekoliko sekundi. Zatvorite aplikaciju da je vidite.'); };
ACT.pushNo = () => { mem.set('pushNo', now()); changed(); };
ACT.pushIos = () => openModal(() => ({ title: 'Obavijesti na iPhoneu', body: h`<p class="lead">Apple dopušta obavijesti samo aplikacijama s početnog zaslona.</p><ol class="tips"><li>Otvorite ovu stranicu u Safariju.</li><li>Dodirnite gumb za dijeljenje (kvadrat sa strelicom).</li><li>Odaberite „Dodaj na početni zaslon”.</li><li>Otvorite KOMPAS s početnog zaslona, prijavite se i ovdje uključite obavijesti.</li></ol><p class="muted">Potreban je iOS 16.4 ili noviji.</p>` }));
const pushT = { on: 'Stižu i kad je aplikacija zatvorena.', off: 'Raspored, pregledan dnevnik i događaji stižu i kad je aplikacija zatvorena.', ban: 'Blokirane su u postavkama preglednika. Dopustite ih za ovu stranicu, pa se vratite ovamo.', ios: 'Na iPhoneu prvo dodajte KOMPAS na početni zaslon.', no: 'Ovaj preglednik ih ne podržava. Obavijesti i dalje vidite pod zvoncem.' };
const pushRow = () => PU.st ? h`<div class="row wrap" data-key="pushrow">${ico('bell')}<span><b>Obavijesti na ovom uređaju</b><small>${pushT[PU.st]}</small></span>${PU.st === 'on' ? h`<div class="acts">${btn('pushTest', 'Pošalji probnu', { cls: 'sm' })}${btn('pushOff', 'Isključi', { cls: 'sm' })}</div>` : (PU.st === 'off' || PU.st === 'ios') && btn('pushOn', PU.st === 'ios' ? 'Kako uključiti' : 'Uključi', { cls: 'sm pri' })}</div>` : '';
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const g = e.data?.go; if (!g || !me() || DEMO) return; DB.pull(); if (g === 'ocj') return S.ocj && ACT.area({ v: 'o' }); if (VIEWS[g] && NAV[role()].includes(g)) go(g); if (e.data.o && one('objave', e.data.o)) ACT.obOpen({ id: e.data.o }); });

/* ---------- broj mobitela ---------- */
const TELA = 'pattern="[+0-9\\(][0-9 \\(\\)\\/.\\-]{7,24}" maxlength="25" autocomplete="tel" inputmode="tel" title="Upišite broj mobitela, npr. 098 123 4567"', telHref = t => 'tel:' + String(t).replace(/(?!^\+)[^\d]/g, '');
const telOf = u => u?.phone || u?.cv?.personal?.phone || all('praksa', x => x.userId === u?.id && x.phone).sort(by('at', -1))[0]?.phone || '';
const telForm = u => h`<form data-form="tel" class="inl nm" data-key="tel-${u.id}">${field('telF', 'Mobitel', telOf(u), { name: 'phone', type: 'tel', req: 1, ph: 'npr. 098 123 4567', hint: isCand(u) ? '' : 'Vidi ga samo administrator.', attr: TELA })}${btn('', 'Spremi', { type: 'submit' })}</form>`;
FORM.tel = async (v, f) => { const u = me(); await patch('users', S.uid, { phone: v.phone, ...(isCand(u) && !u.cv?.personal?.phone && { cv: { personal: { phone: v.phone } } }) }); clean(f); toast('Broj mobitela je spremljen.'); };
/* mail i broj uz osobu, dodirom se šalje poruka ili zove */
const kontakt = (mail, tel) => h`<small class="kon">${mail ? h`<a href="mailto:${mail}">${mail}</a>` : 'bez e-maila'}${tel ? h`<a href="${telHref(tel)}">${tel}</a>` : h`<i>bez broja mobitela</i>`}</small>`;
/* najviše jedna molba na početnoj stranici */
function molba() {
  const u = me(); if (!isCand(u) && !telOf(u)) return card('Upišite broj mobitela', h`<div class="pad stack"><p>Fakultet vas tako može brzo nazvati oko prakse. Broj vidi samo administrator.</p>${telForm(u)}</div>`);
  if (!['off', 'ios'].includes(PU.st) || now() - mem.get('pushNo', 0) < 30 * 864e5) return '';
  return h`<div class="note ok" data-key="pushask"><span><b>Uključite obavijesti na ovom uređaju</b><br>${pushT[PU.st]}</span><div class="acts">${btn('pushOn', PU.st === 'ios' ? 'Kako' : 'Uključi', { cls: 'sm pri', icon: 'bell' })}${btn('pushNo', 'Ne sada', { cls: 'sm' })}</div></div>`;
}
