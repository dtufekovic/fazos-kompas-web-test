'use strict';
/* Dva odvojena područja u istom profilu: Praksa i karijere te Ocjenjivanje i vrednovanje. Kod modula učitava se tek kad ga otvori netko tko ima pristup. */

const OCJF = ['js/ocjene-racun.js', 'js/ocjene.js', 'js/ocjene-bodovi.js', 'js/ocjene-izvj.js', 'js/ocjene-uvoz.js', 'js/ocjene-osoblje.js', 'js/ocjene-prijava.js', 'js/dolazak.js', 'js/ocjene-qr.js'];
const AREA = [['p', 'Praksa i karijere', 'cap'], ['o', 'Ocjenjivanje i vrednovanje', 'chart']];
/* obavijesti za ocjenjivanje ne miješaju se s obavijestima o praksi */
const inArea = (x, o) => (x.area === 'o') === !!o, areaN = () => all('notifs', x => x.to === S.uid && !x.read && inArea(x, 1)).length;
/* cur: područje u kojem se osoba nalazi; tko ima samo jedno područje ne vidi izbor */
let areaHas = () => !!S.ocj && !!me() && role() !== 'nastavnik', areaOpen = async () => { await ocjLoad(); await ocjStart(); }, areaBack = async () => oLeave();
const areaSw = (cur, pl = 's') => areaHas(cur) ? h`<div class="asw asw-${pl}" data-key="asw-${pl}" role="group" aria-label="Područje rada"><small>Područje rada</small>${AREA.map(([k, l, i]) => h`<button type="button" data-act="area" data-v="${k}" aria-pressed="${k === cur ? 'true' : 'false'}">${ico(i)}<span>${pl === 'm' && k === 'o' ? 'Ocjenjivanje' : l}</span>${k === 'o' && cur === 'p' && !DEMO && areaN() > 0 && h`<em>${areaN()}</em>`}</button>`)}</div>` : '';
ACT.area = async d => { const on = typeof OS === 'object' && OS.on; if (modal) closeModal(); if (d.v === 'o') return on || areaOpen(); if (on) await areaBack(); };
const areaPick = () => { const dean = me()?.dean, t = dean ? ['studenti na praksi, dnevnici i arhiva', 'svi kolegiji i ocjene, tko kasni s upisom, opomene'] : role() === 'admin' ? ['prijave, raspored, dnevnici, poslodavci', 'studenti, nastavnici i registracije, raspored, pravila'] : ['studenti na praksi i dnevnici', 'vaši kolegiji, dolasci i ocjene']; return { title: 'Gdje želite raditi?', body: h`<div class="stack"><div class="arf apk">${AREA.map(([k, l, i], n) => h`<button type="button" data-act="area" data-v="${k}">${ico(i)}<span><b>${l}</b><small>${t[n]}</small></span>${ico('arrow')}</button>`)}</div><p class="muted">Područja su odvojena: svako ima svoj izbornik i svoje obavijesti. Prebacite se u bilo kojem trenutku preko svojeg profila.</p></div>` }; };

async function ocjLoad() { for (const f of [...OCJF, DEMO ? 'js/ocjene-demo.js' : 'js/ocjene-baza.js']) await loadScript(f); }
/* poziva se pri svakom iscrtavanju: nastavnik ima samo ocjenjivanje, a poveznica #ocj otvara ga i ostalima */
let ocjBusy = false;
function ocjAuto() {
  if (DEMO || ocjBusy || typeof OS === 'object' && OS.on || !S.ocj || !(role() === 'nastavnik' || /^#ocj/.test(location.hash))) return false; ocjBusy = true;
  areaOpen().catch(e => { S.dberr = e.message || 'Ocjenjivanje se nije učitalo. Osvježite stranicu.'; draw(); }).finally(() => { ocjBusy = false; }); return true;
}
const splash = t => h`<div class="splash"><img src="data/fazos-mark.svg" width="41" height="82" alt=""><b>FAZOS KOMPAS</b><p>${t}</p>${S.dberr && h`<div class="acts"><button type="button" class="btn pri" data-act="reload">Pokušaj ponovno</button>${btn('logout', 'Odjava')}</div>`}</div>`;
ACT.reload = () => location.reload();

/* ---------- registracija nastavnika: službena adresa, kod iz e-maila, odobrenje administratora ---------- */
const nasReg = () => h`<form data-form="nasReg" class="grid2" id="regForm" autocomplete="on">${field('rTit', 'Titula ispred imena', '', { name: 'tit', ph: 'doc. dr. sc.', attr: 'maxlength="40"' })}${field('rTit2', 'Titula iza imena', '', { name: 'tit2', ph: 'mag. ing. agr.', attr: 'maxlength="60"' })}${field('rFirst', 'Ime', '', { name: 'first', req: 1, attr: 'autocomplete="given-name" maxlength="50"' })}${field('rLast', 'Prezime', '', { name: 'last', req: 1, attr: 'autocomplete="family-name" maxlength="50"' })}
  ${field('rMail', 'Službeni e-mail', '', { name: 'email', type: 'email', req: 1, wide: 1, ph: 'ime.prezime@fazos.hr', hint: 'Samo adresa fakulteta. Na nju stiže i potvrda kad vas administrator odobri.', attr: 'autocomplete="username"' })}${pwField('rPass', 'Lozinka', { name: 'password', min: 1, wide: 1, ac: 'new-password', hint: 'Najmanje 8 znakova. Odaberite novu, ne onu od službenog e-maila.' })}
  <input type="text" name="web2" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="ck wide"><input type="checkbox" id="rTerms" name="terms" required><span>Pročitao/la sam <button type="button" class="lnk small" data-act="policy">kako postupate s podacima</button>.</span></label><div class="wide">${btn('', 'Izradi račun', { cls: 'pri full', type: 'submit' })}</div></form>`;
FORM.nasReg = async (v, f) => { const password = f.elements.password.value, email = v.email.trim(); await api('register', { role: 'nastavnik', name: `${[v.tit, v.first, v.last].map(x => (x || '').trim()).filter(Boolean).join(' ')}${v.tit2?.trim() ? `, ${v.tit2.trim()}` : ''}`, email, password, web2: v.web2 }); clean(f); await signIn(email, password); toast('Račun je izrađen.'); };
/* koda nema dok se ne uključi u bazi: osobu potvrđuje administrator */
const nasWait = u => { const bez = S.nk === 'bez' || !u.kod, ok = u.verified && u.verified === norm(u.email); return h`<div class="auth" data-key="wait"><i class="leaf l1"></i><i class="leaf l2"></i><header class="ah"><div class="al">${flogo('')}<div><strong>FAZOS KOMPAS</strong><span>Ocjenjivanje i vrednovanje</span></div></div></header><div class="lbox dol">${ok || bez
  ? h`<span class="dolc">${ico('clock')}</span><h2>Čeka odobrenje</h2><p>${u.name}, administrator je dobio obavijest o vašoj registraciji (${fmtDay(u.at)}). Čim je odobri, ovdje se otvaraju vaši kolegiji. Stranica se sama osvježava.</p>`
  : h`<h2>Potvrdite službeni e-mail</h2><p>Na adresu <b>${u.email}</b> poslan je kod od 6 znamenki. Vrijedi 30 minuta. Pogledajte i neželjenu poštu.</p><form data-form="nasKod" class="stack">${field('nKod', 'Kod iz e-maila', '', { req: true, attr: 'inputmode="numeric" autocomplete="one-time-code" maxlength="7"' })}<button type="submit" class="btn pri">Potvrdi</button></form>`}
  <div class="acts">${!ok && !bez && btn('nasNovi', 'Pošalji novi kod', { icon: 'refresh' })}${btn('logout', 'Odjava', { icon: 'out' })}${btn('regCancel', 'Obriši registraciju', { cls: 'redt' })}</div></div></div>`; };
FORM.nasKod = async (v, f) => { const r = await api('kod', { kod: v.nKod.replace(/\D/g, '') }); if (!r.ok) fail('Kod nije ispravan.'); clean(f); toast('E-mail je potvrđen.'); await DB.pull(true); };
ACT.nasNovi = async () => { const r = await api('kod', {}); if (r.bez) { S.nk = 'bez'; toast('E-mail se trenutačno ne šalje. Administrator će provjeriti vašu registraciju.'); return draw(); } toast('Novi kod je poslan.'); };
