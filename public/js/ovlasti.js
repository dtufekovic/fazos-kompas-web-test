'use strict';
/* Ovlasti administratora: upravljanje računom, blokada, privremena lozinka, suradnik, zamjena mentora.
   Izdana uputnica: preuzimaju je mentor studenta, prodekan i poslodavac kod kojeg je student. */

/* suradnik je administrator bez brisanja računa, uloga, lozinki, sigurnosne kopije i ocjenjivanja (polje lim) */
const isLim = () => role() === 'admin' && !!me().lim, chief = () => role() === 'admin' && !me().lim;

/* ---------- blokiran račun i privremena lozinka ---------- */
const gate = (key, body) => h`${DEMO && demoBar()}<div class="auth" data-key="${key}"><i class="leaf l1"></i><i class="leaf l2"></i><header class="ah"><div class="al">${flogo('')}<div><strong>FAZOS KOMPAS</strong><span>Od prvog dana studija do prvog zaposlenja.</span></div></div></header><div class="lbox">${body}</div>${projFoot()}</div>`;
const stopView = u => gate('stop', h`${avatar(u, 'big')}<h2>Vaš račun je blokiran</h2><p>${u.name}, administrator je privremeno blokirao pristup aplikaciji. Vaši podaci su sačuvani.</p>${u.stop.why && h`<p class="note"><span><b>Razlog</b><br>${u.stop.why}</span></p>`}<p class="muted">Za pojašnjenje se javite koordinatoru stručne prakse na fakultetu.</p><div class="acts">${btn('logout', 'Odjava', { icon: 'out' })}</div>`);
const tmpView = u => gate('tmp', h`<h2>Odaberite svoju lozinku</h2><p>${u.name}, prijavili ste se privremenom lozinkom. Prije nastavka postavite svoju, koju znate samo vi.</p><form data-form="tmpPw" class="stack"><input type="text" class="hp" autocomplete="username" value="${u.email || ''}" tabindex="-1" aria-hidden="true">${pwField('tpN', 'Nova lozinka', { name: 'next', min: 1, ac: 'new-password', hint: 'Najmanje 8 znakova.' })}${pwField('tpR', 'Ponovite lozinku', { name: 'rep', min: 1, ac: 'new-password' })}${btn('', 'Spremi i nastavi', { cls: 'pri full', type: 'submit' })}</form><div class="acts">${btn('logout', 'Odjava', { icon: 'out' })}</div>`);
FORM.tmpPw = async (v, f) => { const a = f.elements.next.value; if (a !== f.elements.rep.value) fail('Lozinke nisu jednake.'); await api('lozinka', { password: a }); clean(f); await DB.pull(true); toast('Lozinka je spremljena. Dobrodošli!'); };

/* ---------- zadnji ulazak: vidi ga samo administrator ---------- */
const zadnje = () => { if (now() - (S.ui.zadT || 0) < 60000) return; S.ui.zadT = now(); http('/rest/v1/rpc/kompas_zadnje', { body: {} }).then(r => { S.ui.zad = r || {}; changed(); if (modal) drawModal(); }).catch(() => { }); };
const zadL = u => { const t = S.ui.zad?.[u.id]; return !S.ui.zad ? '' : t ? `zadnji ulazak ${isoDay(new Date(t)) === isoDay() ? `danas u ${fmtTime(t)}` : fmtDay(t)}` : 'još nije ušao/la'; };
const UF = { '': 'Svi računi', student: 'Studenti', alumni: 'Alumni', employer: 'Poslodavci', mentor: 'Mentori', advisor: 'Savjetnici', admin: 'Administratori', stop: 'Blokirani', nikad: 'Još nisu ušli', davno: 'Bez ulaska 30 dana', tel: 'Bez broja mobitela' };
const uPass = (u, f) => !f || (f === 'stop' ? !!u.stop : f === 'nikad' ? S.ui.zad && !S.ui.zad[u.id] : f === 'tel' ? !telOf(u) : f === 'davno' ? S.ui.zad?.[u.id] < now() - 30 * 864e5 : u.role === f);
ACT.uf = (d, el) => { S.ui.uf = el.value; draw(); };
const uList = () => { const q = norm(S.ui.uq), f = S.ui.uf || ''; return all('users', u => uPass(u, f) && norm([u.name, u.email, telOf(u), telOf(u).replace(/\D/g, ''), roleL(u), u.program, u.city, u.jmbag].join(' ')).includes(q)).sort(by('name')); };
ACT.uMails = () => { const l = [...new Set(uList().map(u => u.email).filter(Boolean))]; return copy(l.join(', '), `Kopirano: ${plural(l.length, 'adresa', 'adrese', 'adresa')}. Zalijepite ih u polje Bcc.`); };
function usersView() {
  zadnje(); const f = S.ui.uf || '', a = uList();
  return h`<div class="filters card"><label class="srch">${ico('search')}<input id="uq" type="search" placeholder="Ime, e-mail, mobitel, JMBAG ili smjer" aria-label="Pretraži korisnike" data-live="uq" value="${S.ui.uq || ''}"></label>${field('ufS', 'Prikaži', f, { opts: Object.entries(UF), change: 'uf' })}${btn('uMails', `Kopiraj e-mailove (${a.length})`, { icon: 'copy', dis: !a.length })}${btn('usersCsv', 'Izvezi CSV', { icon: 'download' })}</div>
    ${card(plural(a.length, 'korisnik', 'korisnika', 'korisnika'), a.length ? h`<div class="rows">${a.slice(0, 200).map(u => h`<div class="row wrap" data-key="${u.id}">${avatar(u)}<span><b>${u.name}</b><small>${[roleL(u), u.program, u.city, u.approved === false && 'čeka odobrenje'].filter(Boolean).join(' · ')}</small>${kontakt(u.email, telOf(u))}${S.ui.zad && h`<small>${zadL(u)}</small>`}</span>${u.stop && chip('Blokiran', 'miss')}${isCand(u) && chip(readiness(u).total)}<div class="acts">${isCand(u) && btn('cand', 'Profil', { cls: 'sm', data: { id: u.id } })}${btn('uMan', 'Upravljaj', { cls: 'sm', icon: 'gear', data: { id: u.id } })}</div></div>`)}</div>` : empty('people', 'Nema korisnika', 'Promijenite pretragu ili prikaz.'))}${a.length > 200 && h`<p class="muted">Prikazano je prvih 200. Suzite pretragu.</p>`}`;
}

/* ---------- sve o jednom računu ---------- */
const linkedP = id => all('praksa', x => x.userId === id && x.status !== 'done' && !x.hidden)[0];
ACT.uMan = d => (zadnje(), openModal(() => {
  const u = one('users', d.id); if (!u) return null; const x = linkedP(u.id), cp = u.cv?.personal || {}, [f0, ...l0] = String(u.name).split(' '), self = u.id === S.uid, prot = isLim() && u.role === 'admin', st = u.role === 'student', cand = isCand(u);
  return { title: u.name, body: h`<div class="who">${avatar(u, 'big')}<div><b>${roleL(u)}</b>${kontakt(u.email, telOf(u))}<div class="chips">${u.stop ? chip('Blokiran', 'miss') : u.approved === false ? chip('Čeka odobrenje', 'warn') : chip('Aktivan')}${S.ui.zad && chip(zadL(u), 'soft')}${u.tmp && chip('Privremena lozinka', 'warn')}</div></div></div>
    ${u.stop && h`<p class="note bad"><span><b>Blokirao/la ${nameOf(u.stop.by)}, ${fmtDay(u.stop.at)}</b>${u.stop.why && h`<br>${u.stop.why}`}</span></p>`}
    ${!prot && u.approved !== false && h`<h4>Podaci</h4><form data-form="uEd" class="grid2" data-key="ue-${u.id}"><input type="hidden" name="id" value="${u.id}">
      ${cand ? h`${field('ueF', 'Ime', cp.first || f0, { name: 'first', req: 1, attr: 'maxlength="50"' })}${field('ueL', 'Prezime', cp.last || l0.join(' '), { name: 'last', req: 1, attr: 'maxlength="50"' })}${st && field('ueJ', 'JMBAG', u.jmbag, { name: 'jmbag', attr: 'inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="JMBAG ima 10 znamenki"' })}${field('ueP', 'Smjer', u.program, { name: 'program', opts: PROGRAMS.includes(u.program) || !u.program ? PROGRAMS : [u.program, ...PROGRAMS] })}${field('ueY', st ? 'Godina studija' : 'Generacija', u.year, { name: 'year', opts: [...new Set([u.year, ...(st ? YEARS : GENS)])].filter(Boolean) })}` : field('ueN', u.role === 'employer' ? 'Ime kontakt osobe' : 'Ime s titulom', u.name, { name: 'name', req: 1, attr: 'maxlength="100"' })}
      ${field('ueT', 'Mobitel', telOf(u), { name: 'phone', type: 'tel', ph: 'npr. 098 123 4567', attr: TELA })}${field('ueC', 'Mjesto', u.city, { name: 'city', attr: 'maxlength="80"' })}${x && h`<div class="wide">${toggle('ueX', 'Ispravi i u prijavi za praksu', true, { hint: `Ime i JMBAG pišu i na uputnici i dnevniku. Prijava: ${pName(x)}, JMBAG ${x.jmbag || 'nije upisan'}.` })}</div>`}<div class="wide">${btn('', 'Spremi podatke', { cls: 'pri', type: 'submit' })}</div></form>`}
    ${btn('userPhoto', cand || u.role === 'employer' ? 'Fotografija' : 'Fotografija i titula', { cls: 'sm', icon: 'camera', data: { id: u.id } })}
    ${!self && chief() && u.approved !== false && h`<h4>Prijava</h4><form data-form="uMail" class="inl" data-key="um-${u.id}"><input type="hidden" name="id" value="${u.id}"><label class="sr" for="umE">E-mail za prijavu</label><input id="umE" name="email" type="email" required value="${u.email || ''}">${btn('', 'Promijeni', { type: 'submit' })}</form><p class="muted">Ovim e-mailom osoba se prijavljuje. Lozinku ne vidi nitko, pa ni administrator. Ako je zaboravljena, postavite privremenu, a osoba je pri prvoj prijavi mora promijeniti.</p><div class="acts">${btn('pwReset', 'Privremena lozinka', { icon: 'lock', data: { id: u.id } })}${u.role !== 'employer' && btn('roleSet', 'Promijeni ulogu', { icon: 'badge', data: { id: u.id } })}</div>
      <h4>Pristup</h4><p class="muted">${u.stop ? 'Osoba nakon prijave vidi samo obavijest o blokadi. Odblokiranjem se sve vraća kako je bilo.' : `Blokada zaustavlja pristup, a svi podaci ostaju.${u.role === 'employer' ? ' Oglasi tvrtke ostaju vidljivi dok tvrtku ne isključite u kartici Poslodavci.' : ''} Brisanje je trajno.`}</p><div class="acts">${u.stop ? btn('uGo', 'Odblokiraj', { cls: 'pri', icon: 'check', data: { id: u.id } }) : btn('uStop', 'Blokiraj', { icon: 'lock', data: { id: u.id } })}${btn('userDel', 'Trajno obriši', { cls: 'redt', icon: 'trash', data: { id: u.id } })}</div>`}
    ${isLim() && !self && h`<p class="muted">E-mail, lozinku, ulogu, blokadu i brisanje mijenja glavni administrator.</p>`}` };
}, { wide: true }));
FORM.uEd = async (v, f) => {
  const u = one('users', v.id), cand = isCand(u), name = (cand ? `${v.first} ${v.last}` : v.name).replace(/\s+/g, ' ').trim(), c = {}; if (name.length < 3) fail('Upišite ime i prezime.');
  if (name !== u.name) c.name = name; if (cand && (v.first !== (u.cv?.personal?.first || '') || v.last !== (u.cv?.personal?.last || ''))) c.cv = { personal: { first: v.first, last: v.last } };
  for (const k of ['jmbag', 'program', 'year', 'city', 'phone']) if (v[k] !== undefined && v[k] !== (u[k] || '')) c[k] = v[k];
  if (c.jmbag) { const z = all('users', y => y.id !== u.id && y.jmbag === c.jmbag)[0]; if (z) fail(`Taj JMBAG već ima ${z.name}.`); }
  const x = f.querySelector('#ueX')?.checked && linkedP(u.id), p = {}; if (x) { if (v.first !== x.first) p.first = v.first; if (v.last !== x.last) p.last = v.last; if (v.jmbag && v.jmbag !== x.jmbag) p.jmbag = v.jmbag; }
  const L = { name: 'ime', jmbag: 'JMBAG', program: 'smjer', year: 'godina', city: 'mjesto', phone: 'mobitel' }, ch = Object.keys(L).filter(k => k in c).map(k => L[k]); if (!Object.keys(c).length && !Object.keys(p).length) { clean(f); return toast('Nema promjena.'); }
  if (Object.keys(c).length) await patch('users', u.id, c); if (Object.keys(p).length) await patch('praksa', x.id, p);
  if (!cand && c.name && u.role === 'mentor') await ishBind([one('users', u.id)]); clean(f); if (ch.length) notify(u.id, `Administrator je ispravio vaše podatke: ${ch.join(', ')}`, cand ? 'profil' : 'ploca'); audit(`Ispravljeni podaci: ${name}${ch.length ? ` (${ch.join(', ')})` : ''}`, 'Uspješno'); toast('Podaci su spremljeni.');
};
FORM.uMail = async (v, f) => { const u = one('users', v.id), old = u.email, { email } = await api('email', { target: v.id, email: v.email }); if (email !== old) { await patch('users', v.id, { email, ...(u.cv?.personal?.email === old && old && { cv: { personal: { email } } }) }); audit(`Promijenjen e-mail za prijavu: ${u.name}`, 'Uspješno'); notify(v.id, `Novi e-mail za prijavu: ${email}`, 'ploca'); } clean(f); toast(email !== old ? 'E-mail za prijavu je promijenjen.' : 'E-mail je već takav.'); };
ACT.uStop = d => { const u = one('users', d.id); openModal(() => ({ title: `Blokirati: ${u.name}?`, body: h`<form data-form="uStop" id="usForm" class="stack"><input type="hidden" name="id" value="${u.id}"><p class="lead">Pristup prestaje odmah. Podaci, prijave i dnevnik ostaju sačuvani.</p>${field('usW', 'Razlog', '', { name: 'why', area: 2, attr: 'maxlength="300"', hint: 'Neobavezno. Osoba ga vidi na zaslonu.' })}</form>`, foot: h`${btn('uMan', 'Odustani', { data: { id: u.id } })}<button type="submit" form="usForm" class="btn red">Blokiraj</button>` })); };
FORM.uStop = async (v, f) => { const u = one('users', v.id); await patch('users', v.id, { stop: { at: now(), by: S.uid, why: v.why } }); clean(f); audit(`Blokiran račun: ${u.name}`, 'Uspješno'); toast('Račun je blokiran.'); ACT.uMan({ id: v.id }); };
ACT.uGo = async d => { await patch('users', d.id, { stop: null }); audit(`Odblokiran račun: ${nameOf(d.id)}`, 'Uspješno'); toast('Račun je ponovno aktivan.'); };

/* ---------- zamjena mentora ---------- */
const subNote = l => l?.sub ? h`<p class="note ok"><span>Pregledao/la umjesto mentora: <b>${l.sub.name}</b>, ${fmtDay(l.sub.at)}</span></p>` : '';
const subCard = (x, l) => !chief() || !['sent', 'revision', 'approved'].includes(l?.status) || (l.status !== 'sent' && !l.sub) ? '' : S.ui.sub !== l.id ? card('Mentor nije dostupan?', h`<div class="pad stack"><p>Zapis inače ocjenjuje ${menNm(x)}. Ako ne može, pregledajte ga vi. Uz zapis će pisati vaše ime.</p><div class="acts">${btn('subOn', l.sub ? 'Promijeni ocjenu' : 'Pregledaj umjesto mentora', { icon: 'edit', data: { id: l.id } })}</div></div>`)
  : card('Pregled umjesto mentora', h`<form data-form="grade" class="pad stack" data-key="sg${l.id}"><input type="hidden" name="id" value="${l.id}">${CRITERIA.map(([k, t]) => h`<label class="rng" for="gr-${k}"><span>${t}</span><output>${l.scores?.[k] || 4}</output><input id="gr-${k}" name="${k}" type="range" min="1" max="5" step="1" value="${l.scores?.[k] || 4}" data-live="rng"></label>`)}${field('grC', 'Komentar studentu', l.comment, { name: 'comment', area: 3 })}<div class="acts"><button type="submit" class="btn" value="revision">Zatraži dopunu</button><button type="submit" class="btn pri" value="approved">${ico('check')}Odobri zapis</button></div></form>`);
ACT.subOn = d => { S.ui.sub = d.id; draw(); };

/* ---------- uputnica ---------- */
const upKey = x => ['first', 'last', 'program', 'place', 'loc', 'start', 'days'].map(k => x[k] ?? '').join('|');
/* administrator vidi cijeli zapis, a mentor i poslodavac samo oznaku da je uputnica spremna */
const upOk = x => !!x && ['issued', 'done'].includes(x.status) && (x.up === true || x.up?.k === upKey(x));
const upMiss = () => all('praksa', x => tOf(x) === curT() && x.status === 'issued' && x.place && x.start && !upOk(x)).sort((a, b) => pName(a).localeCompare(pName(b), 'hr'));
const upBtn = (x, cls = '') => upOk(x) && btn('upGet', 'Uputnica', { icon: 'download', cls, data: { id: x.id } });
const upTxt = x => upOk(x) ? '' : x.status === 'assigned' ? 'Uputnica još nije izdana. Ovdje će se pojaviti gumb za preuzimanje.' : x.status === 'issued' || x.status === 'done' ? 'Uputnica se mijenja. Nova će biti ovdje čim je koordinator izda.' : '';
const upFetch = async id => { const { name, data } = await api('uputnica', { id }); return [`uputnica-${fileName(name)}.docx`, b64out(data)]; };
ACT.upGet = async d => { const [n, b] = await upFetch(d.id); await saveFile(n, new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); };
const upAllBtn = l => (a => a.length > 1 && btn('upAll', `Preuzmi sve uputnice (${a.length})`, { icon: 'download' }))(l.filter(upOk));
ACT.upAll = async () => {
  const l = (role() === 'employer' ? placed(myEmp()?.partner) : curPrk()).filter(upOk); await loadScript('vendor/jszip.min.js'); const z = new JSZip(), used = new Set(); let k = 0, bad = 0;
  for (let i = 0; i < l.length; i += 4) { toast(`Preuzimam uputnice: ${Math.min(i + 4, l.length)} od ${l.length}`); await Promise.all(l.slice(i, i + 4).map(async x => { try { let [n, b] = await upFetch(x.id); while (used.has(n)) n = n.replace(/(-\d+)?\.docx$/, `-${++k}.docx`); used.add(n); z.file(n, b); } catch { bad++; } })); }
  if (!used.size) fail('Uputnice se nisu preuzele. Pokušajte ponovno.'); await saveFile(`uputnice-${isoDay()}.zip`, await z.generateAsync({ type: 'blob' })); if (bad) toast(`Nije preuzeto: ${bad}. Pokušajte ponovno.`, 'err');
};
/* nakon izrade svaka se uputnica sprema zasebno, zaštićena od slučajnih izmjena, i odmah je dostupna mentoru i poslodavcu */
async function upStore(l, day) {
  const t = await tplLoad(); let bad = 0; upDay = day;
  try { for (let i = 0; i < l.length; i += 3) { S.ui.job = `Spremam uputnice: ${Math.min(i + 3, l.length)} od ${l.length}`; changed(); await Promise.all(l.slice(i, i + 3).map(async x => { try { const b = await buildDocs([x], t, true); await api('uputnica', { op: 'save', id: x.id, day, data: b64in(await b.arrayBuffer()) }); } catch (e) { console.error(e?.message || e); bad++; } })); } }
  finally { upDay = ''; S.ui.job = ''; changed(); }
  await DB.pull(true); return bad;
}
/* jedna obavijest po poslodavcu i po mentoru, ne po studentu */
function upTell(l) {
  for (const p of new Set(l.map(x => x.place))) { const n = l.filter(x => x.place === p); all('employers', e => norm(e.partner) === norm(p)).forEach(e => notifyEmp(e.id, n.length > 1 ? `Izdane su uputnice za praksu: ${plural(n.length, 'student', 'studenta', 'studenata')}` : `Izdana je uputnica: ${pName(n[0])}`, 'praksa')); }
  const m = new Map(); for (const x of l) { const { mid, hid } = menOf(x); for (const i of new Set([mid, hid].filter(Boolean))) m.set(i, [...(m.get(i) || []), x]); }
  for (const [i, a] of m) notify(i, a.length > 1 ? `Izdane su uputnice vaših studenata: ${a.length}` : `Izdana je uputnica: ${pName(a[0])}`, 'studenti');
}
ACT.pDocsMiss = () => upAsk(upMiss());
