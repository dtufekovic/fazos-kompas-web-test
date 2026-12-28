'use strict';
/* Dobrodošlica: e-mail kad administrator odobri račun i pozdrav pri prvoj prijavi. Tekst po ulozi administrator može promijeniti.
   Dok slanje nije uključeno na poslužitelju, ista se poruka otvara u administratorovoj aplikaciji za poštu. */

const WSUBJ = 'Vaš račun u FAZOS KOMPAS-u je odobren', WTITLE = 'Dobro došli u FAZOS KOMPAS!', WEND = 'Srdačan pozdrav,\nFakultet agrobiotehničkih znanosti Osijek';
const WTXT = {
  student: `Račun na ime {ime} je odobren. Od danas su vam stručna praksa, životopis i prilike za posao na jednom mjestu.\n\n{praksa}\n\nZa dobar početak:\n1. U Stručnoj praksi pogledajte prijavu i raspored.\n2. U Moj CV popunite životopis i preuzmite ga u PDF-u ili Wordu.\n3. U Kako biti konkurentniji provjerite što traže poslodavci.\n\nKarijera ne počinje diplomom, nego prvim korakom. Veselimo se vašem.\n\n${WEND}`,
  alumni: `Račun na ime {ime} je odobren. Drago nam je što ste i nakon studija dio naše zajednice.\n\nZa dobar početak:\n1. U Moj profil označite završeno obrazovanje i kakav posao tražite.\n2. U Preporučenim poslovima pogledajte oglase koji odgovaraju vašem iskustvu.\n3. U Alumni Connectu javite se kolegama ili ponudite mentorstvo studentima.\n\nVaše iskustvo nekome može biti putokaz. Hvala vam što ste s nama.\n\n${WEND}`,
  employer: `Račun na ime {ime} ({tvrtka}) je odobren. Hvala vam što našim studentima otvarate vrata svoje tvrtke.\n\nZa dobar početak:\n1. U Profilu tvrtke dodajte logotip i nekoliko rečenica o sebi.\n2. U Oglasima objavite praksu ili posao.\n3. U Talent Radaru pogledajte kandidate koji su dali privolu.\n\nVjerujemo da ćete među njima pronaći ljude s kojima ćete rasti.\n\n${WEND}`,
  mentor: `Račun na ime {ime} je odobren. Hvala vam što svoje znanje dijelite sa studentima.\n\nZa dobar početak:\n1. U Studentima na praksi vidite sve svoje studente, mjesta i termine.\n2. U Dnevnicima studenata pregledajte zapise i odobrite sate.\n3. U Praksama i mentorstvima odgovorite na zahtjeve i napišite preporuku.\n\nJedan dobar savjet student pamti cijeli radni vijek.\n\n${WEND}`,
  advisor: `Račun na ime {ime} je odobren.\n\nZa dobar početak:\n1. U Intervencijama pogledajte kojim studentima treba podrška.\n2. U Analitici pratite kako napreduju.\n\nHvala vam što pomažete studentima da na vrijeme pronađu svoj smjer.\n\n${WEND}`,
  dean: `Račun na ime {ime} je odobren. Imate uvid u sve studente na stručnoj praksi i njihove dnevnike.\n\nZa dobar početak:\n1. Na početnoj stranici vidite što čeka mentore dulje od 7 dana.\n2. U Studentima na praksi pronađite studenta po imenu, smjeru ili mjestu.\n3. U Dnevnicima studenata otvorite zapise i ocjene.\n\n${WEND}`,
  admin: `Račun na ime {ime} je odobren. Sada možete odobravati registracije, uređivati stručnu praksu i pratiti cijeli sustav.\n\n${WEND}`
};
const welTpl = r => { const x = one('settings', 'posta')?.[r] || {}; return { subj: x.subj || WSUBJ, title: x.title || WTITLE, text: x.text || WTXT[r] }; };
/* poruka za jednu osobu; odlomak s praznim podatkom o praksi ispada */
function welOf(u) {
  const t = welTpl(u.dean ? 'dean' : u.role), p = all('praksa', x => x.userId === u.id && x.place && x.status !== 'sent')[0], v = { ime: u.name, tvrtka: empName(u.employerId) || 'poslodavac', praksa: p ? `Vaša stručna praksa: ${[p.place, p.loc].filter(Boolean).join(', ')}${p.start ? `, od ${fmtDay(p.start)}` : '.'}` : '' };
  const f = s => s.replace(/\{(ime|tvrtka|praksa)\}/g, (_, k) => v[k]); return { subj: f(t.subj), title: f(t.title), text: f(t.text).split(/\n{2,}/).map(x => x.trim()).filter(Boolean).join('\n\n') };
}
const welUrl = () => location.origin.startsWith('http') ? location.origin : '';
const welBody = m => `${m.title}\n\n${m.text}\n\n${welUrl()}`;
const welTo = (to, m, bcc) => `mailto:${bcc ? '' : to}?${bcc ? `bcc=${encodeURIComponent(to)}&` : ''}subject=${encodeURIComponent(m.subj)}&body=${encodeURIComponent(welBody(m).replace(/\n/g, '\r\n'))}`;
/* odobreni u zadnjih 60 dana kojima dobrodošlica još nije poslana */
const welWait = () => all('users', u => u.approved && !u.mailed && u.id !== S.uid && u.email && (u.okAt || u.at || 0) > now() - 60 * 864e5).sort(by('okAt', -1));
async function welSend(u) {
  const m = welOf(u); try { await api('mail', { target: u.id, subject: m.subj, title: m.title, text: m.text }); } catch (e) { audit(`Dobrodošlica nije poslana: ${u.name}`, 'Pogreška'); return e?.message || 'E-mail nije poslan.'; }
  await patch('users', u.id, { mailed: now() }); audit(`Poslana dobrodošlica: ${u.name}`, 'Uspješno'); return '';
}
/* poziva se nakon odobrenja jedne ili više osoba */
async function welDone(ids) {
  if (!S.cap.mail) return; let bad = ''; await batch(ids.map(i => one('users', i)).filter(u => u && !u.mailed), async u => { bad ||= ''; const e = await welSend(u); if (e) bad = e; }, 'Šaljem dobrodošlicu'); if (bad) toast(`${bad} Osobe su na popisu za ponovno slanje.`, 'err'); else toast(ids.length > 1 ? 'Dobrodošlica je poslana svima.' : 'Dobrodošlica je poslana e-mailom.');
}
const welList = () => {
  const a = welWait(); if (!a.length) return ''; const on = S.cap.mail;
  return card(`Pošaljite dobrodošlicu (${a.length})`, h`<div class="rows">${a.slice(0, 30).map(u => h`<div class="row" data-key="wl-${u.id}">${avatar(u)}<span><b>${u.name}</b><small>${roleL(u)} · ${u.email}</small></span>${on ? btn('welOne', 'Pošalji', { icon: 'send', cls: 'sm', data: { id: u.id } }) : h`<a class="btn sm" href="${welTo(u.email, welOf(u))}" data-act="welMark" data-id="${u.id}">${ico('send')}Pošalji</a>`}</div>`)}</div>`,
    { side: a.length > 1 && (on ? btn('welAll', 'Pošalji svima', { cls: 'sm pri' }) : btn('welMany', 'Svima odjednom', { cls: 'sm' })) });
};
ACT.welOne = async d => { const e = await welSend(one('users', d.id)); toast(e || 'Dobrodošlica je poslana.', e ? 'err' : 'ok'); };
ACT.welAll = () => welDone(welWait().map(u => u.id));
/* veza mailto: otvara se sama; ovdje se samo bilježi da je poruka pripremljena */
ACT.welMark = d => { setTimeout(() => patch('users', d.id, { mailed: now() }), 600); };
ACT.welMany = () => openModal(() => { const a = welWait(), g = Object.entries(ROLES).filter(x => !x[1].o).map(([r, x]) => [r, x.l, a.filter(u => u.role === r)]).filter(x => x[2].length), gen = r => { const m = welTpl(r); return { ...m, text: m.text.replace(/\{praksa\}\n*/g, '').replace(/Račun na ime \{ime\}( \(\{tvrtka\}\))? je odobren/, 'Vaš račun je odobren').replace(/\{\w+\}/g, '') }; }; return a.length ? { title: 'Dobrodošlica svima', body: h`<p class="lead">Otvara se vaša pošta, a adrese su u skrivenoj kopiji.</p><div class="rows flat">${g.map(([r, l, us]) => h`<div class="row wrap" data-key="${r}"><span><b>${l}</b><small>${plural(us.length, 'osoba', 'osobe', 'osoba')}</small></span>${btn('welAdr', 'Kopiraj adrese', { icon: 'copy', cls: 'sm', data: { r } })}<a class="btn sm pri" href="${welTo(us.slice(0, 40).map(u => u.email).join(','), gen(r), true)}" data-act="welMarkR" data-r="${r}">${ico('send')}Otvori poštu</a></div>`)}</div>${g.some(x => x[2].length > 40) && h`<p class="muted">Odjednom najviše 40 adresa. Nakon slanja popis nudi sljedeće.</p>`}` } : null; });
ACT.welAdr = d => copy(welWait().filter(u => u.role === d.r).map(u => u.email).join(', '), 'Adrese su kopirane.');
ACT.welMarkR = d => { const l = welWait().filter(u => u.role === d.r).slice(0, 40); setTimeout(() => batch(l, u => patch('users', u.id, { mailed: now() }), 'Bilježim'), 600); };

/* pozdrav na početnoj stranici dok ga korisnik ne zatvori */
const welCard = () => { const u = me(); if (!u?.approved || u.welcomed || u.role === 'admin') return ''; const m = welOf(u), ps = m.text.split('\n\n').slice(0, -1); return h`<section class="card wel" data-key="wel"><div class="pad stack"><h3>${m.title}</h3>${ps.map(p => h`<p>${p.split('\n').map((l, i) => i ? h`<br>${l}` : l)}</p>`)}<div class="acts">${btn('welOk', 'Krenimo', { cls: 'pri', icon: 'check' })}</div></div></section>`; };
ACT.welOk = () => patch('users', S.uid, { welcomed: now() });

/* postavke pošte u Upravljanju sustavom */
const postaView = () => {
  const r = S.ui.poR || 'student', t = welTpl(r), own = !!one('settings', 'posta')?.[r], ex = all('users', u => u.role === r && u.id !== S.uid)[0] || { ...me(), id: 'x', name: 'Ime Prezime', role: r }, m = welOf(ex);
  return h`<div class="two"><div class="stack">${card('Automatsko slanje', S.cap.mail ? h`<div class="pad stack"><p>Čim odobrite račun, osoba dobije e-mail s tekstom ispod. Student kojeg sustav odobri sam dobije ga odmah pri registraciji.</p><div class="acts">${btn('welTest', 'Pošalji probnu poruku meni', { icon: 'send' })}</div></div>` : h`<div class="pad stack"><p>Još nije uključeno. Do tada nakon odobrenja na kartici Odobravanja dobijete gumb koji otvara vašu poštu s gotovom porukom.</p><ol class="stp"><li><b>Otvorite novi Gmail samo za slanje</b> Fakultetski Google račun obično ne dopušta lozinke za aplikacije.</li><li><b>Izradite lozinku za aplikacije</b> U tom računu uključite potvrdu u dva koraka pa otvorite <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">zaporke aplikacija</a>. Dobijete 16 slova.</li><li><b>Upišite je u Supabase</b> Otvorite <a href="${'https://supabase.com/dashboard/project/' + new URL(CFG.url).hostname.split('.')[0] + '/functions/secrets'}" target="_blank" rel="noopener">Edge Functions, Secrets</a> i dodajte dvije stavke: SMTP_USER je Gmail adresa, SMTP_PASS je tih 16 slova.</li><li><b>Osvježite ovu stranicu</b> Ovdje će pisati Uključeno, a gumb šalje probnu poruku vama.</li></ol><p class="muted">Lozinku upisujete samo ondje. U aplikaciji se nigdje ne vidi.</p></div>`, { side: chip(S.cap.mail ? 'Uključeno' : 'Isključeno', S.cap.mail ? '' : 'miss') })}
    ${card('Tekst dobrodošlice', h`<form data-form="posta" class="pad stack" data-key="po-${r}-${own ? one('settings', 'posta')[r].at : 0}"><input type="hidden" name="role" value="${r}">${field('poR', 'Uloga', r, { opts: Object.entries(ROLES).filter(x => !x[1].o).map(([k, x]) => [k, x.l]), change: 'poR' })}${field('poS', 'Predmet', t.subj, { name: 'subj', req: 1, attr: 'maxlength="150"' })}${field('poN', 'Naslov', t.title, { name: 'title', req: 1, attr: 'maxlength="150"' })}${field('poT', 'Poruka', t.text, { name: 'text', area: 14, req: 1, attr: 'maxlength="4000"', hint: 'Samo se popunjava: {ime}, {tvrtka} i {praksa}. Prazan red odvaja odlomke.' })}<div class="acts">${btn('', 'Spremi', { type: 'submit', cls: 'pri' })}${own && btn('poBack', 'Vrati izvorni tekst', { data: { r } })}</div></form>`)}</div>
    ${card('Kako izgleda', h`<div class="pad"><div class="wmail"><header><img src="data/icon-192.png" width="34" height="34" alt="">FAZOS KOMPAS</header><div><h4>${m.title}</h4>${m.text.split('\n\n').map(p => h`<p>${p.split('\n').map((l, i) => i ? h`<br>${l}` : l)}</p>`)}<span class="btn pri">Otvori FAZOS KOMPAS</span></div></div></div>`)}</div>`;
};
ACT.poR = (d, el) => { S.ui.poR = el.value; el._dirty = false; draw(); };
FORM.posta = async (v, f) => { const x = { subj: v.subj, title: v.title, text: v.text, at: now() }; if (one('settings', 'posta')) await patch('settings', 'posta', { [v.role]: x }); else await put('settings', 'posta', { [v.role]: x }); clean(f); audit(`Promijenjen tekst dobrodošlice: ${roleL(v)}`, 'Uspješno'); toast('Tekst je spremljen.'); };
ACT.poBack = async d => { const s = clone(one('settings', 'posta')); delete s[d.r]; await put('settings', 'posta', strip(s)); toast('Vraćen je izvorni tekst.'); };
ACT.welTest = async () => { const u = me(), m = welOf({ ...u, role: S.ui.poR || 'student' }); await api('mail', { target: u.id, subject: `Proba: ${m.subj}`, title: m.title, text: m.text }); toast(`Probna poruka je poslana na ${u.email}.`); };
