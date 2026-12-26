'use strict';
/* Stručna praksa fakulteta: prijava studenta, raspored, uputnice i privola. */

const SMJEROVI = ['Preddiplomski sveučilišni studij Poljoprivreda, smjer Agroekonomika', 'Preddiplomski sveučilišni studij Poljoprivreda, smjer Bilinogojstvo', 'Preddiplomski sveučilišni studij Poljoprivreda, smjer Hortikultura', 'Preddiplomski sveučilišni studij Poljoprivreda, smjer Mehanizacija', 'Preddiplomski sveučilišni studij Poljoprivreda, smjer Zootehnika',
  'Diplomski sveučilišni studij Agroekonomika', 'Diplomski sveučilišni studij Bilinogojstvo - smjer Biljna proizvodnja', 'Diplomski sveučilišni studij Bilinogojstvo - smjer Oplemenjivanje bilja i sjemenarstvo', 'Diplomski sveučilišni studij Bilinogojstvo - smjer Zaštita bilja', 'Diplomski sveučilišni studij Ekološka poljoprivreda', 'Diplomski sveučilišni studij Mehanizacija', 'Diplomski sveučilišni studij Povrćarstvo i cvjećarstvo', 'Diplomski sveučilišni studij smjer - Vinogradarstvo i vinarstvo', 'Diplomski sveučilišni studij Voćarstvo, vinogradarstvo i vinarstvo - smjer Voćarstvo', 'Diplomski sveučilišni studij Zootehnika - smjer Hranidba domaćih životinja', 'Diplomski sveučilišni studij Zootehnika - smjer Lovstvo i pčelarstvo', 'Diplomski sveučilišni studij Zootehnika - smjer Specijalna zootehnika'];
const KOLEGIJI = ['STRUČNA PRAKSA (I-I)', 'STRUČNA PRAKSA (I-II)'], PGOD = ['3. GODINA PREDDIPLOMSKOG', '2. GODINA DIPLOMSKOG'], PNACIN = ['REDOVITI STUDIJ', 'IZVANREDNI STUDIJ'];
const PST = { sent: 'Zaprimljena', assigned: 'Raspoređena', issued: 'Uputnica izdana', done: 'Završena' };
const PRK0 = { term: 'zimski semestar 2026./2027.', open: true, days: 12, employers: [
  { n: 'ŽITO d.d.', loc: ['Mehanizacija – Centralna mehaničarska radiona', 'Kooperacija ĐAKOVO', 'Kooperacija LIPOVAC', 'Kooperacija KNEŽEVI VINOGRADI', 'Kooperacija DALJ', 'Kooperacija ŠLJIVOŠEVCI', 'Kooperacija KOŠKA', 'Kooperacija KOPANICA', 'Govedarske farme – Farma muznih krava Mala Branjevina'] },
  { n: 'BELJE PLUS d.o.o.', loc: ['Vina Belje', 'PC Ratarstvo Brestovac', ...['Popovac', 'Mitrovac', 'Čeminac', 'Topolik', 'Prosine', 'Karanac', 'Eblin', 'Sudaraž', 'Hatvan', 'Mala Karašica'].map(x => 'PC Govedarstvo Farma ' + x)] },
  { n: 'PIK VINKOVCI plus d.o.o.', loc: ['RATARSTVO PIK VINKOVCI'] }, { n: 'VUPIK plus d.o.o.', loc: ['VUPIK RATARSTVO'] },
  { n: 'AGRO INVEST GRUPA d.o.o.', loc: ['Vinogradarstvo Orahovica', 'Ratarstvo Zdenci', 'Voćarstvo Orahovica (proizvodnja lješnjaka)', 'Ribnjačarstvo - ribnjak Donji Miholjac', 'Ribnjačarstvo - ribnjak Grudnjak', 'Mehanizacija Orahovica'] },
  { n: 'HRVATSKA AGENCIJA ZA POLJOPRIVREDU I HRANU (HAPIH)', loc: ['Centar za tlo - OSIJEK', 'Centar za stočarstvo - OSIJEK'] },
  { n: 'TIMAC AGRO d.o.o.', dip: true, loc: ['TIMAC AKADEMIJA'] }] };
const prk = () => ({ ...PRK0, ...(one('settings', 'praksa') || {}) });
const myPrk = () => all('praksa', x => x.userId === S.uid).sort(by('at', -1))[0];
const choiceT = c => [c.e, c.l].filter(Boolean).join(' – ');
const pName = x => `${x.last || ''} ${x.first || ''}`.trim();
/* "Diplomski … Bilinogojstvo - smjer Biljna proizvodnja" -> [studij, smjer] */
const splitProg = p => { const m = String(p || '').match(/^(.*?)[\s,]*(?:-\s*)?smjer\s*-?\s*(.+)$/i); return m ? [m[1].trim(), m[2].trim()] : [String(p || ''), '']; };
/* znamenke JMBAG-a bez oznaka HR: i dodataka u zagradi */
const jd = s => String(s || '').replace(/\(.*?\)/g, '').replace(/\D/g, ''), jm = s => jd(s).replace(/^0+/, '');
const pWarn = x => [
  !x.choices?.length && 'Bez odabira poslodavca', x.choices?.length > 1 && 'Više odabira', jd(x.jmbag).length !== 10 && (x.jmbag ? 'JMBAG nema 10 znamenki' : 'Nema JMBAG-a'),
  jm(x.jmbag) && all('praksa', y => y.id !== x.id && jm(y.jmbag) === jm(x.jmbag) && y.status !== 'done').length > 0 && 'Isti JMBAG u više prijava',
  /^3\./.test(x.year) && (x.choices || []).some(c => prk().employers.find(e => norm(e.n) === norm(c.e))?.dip) && 'Mjesto je samo za diplomski studij'].filter(Boolean);
const placeSel = (id, label, val, o = {}) => h`<label class="f ${o.wide ? 'wide' : ''}" for="${id}"><span>${label}${o.req && h`<b> *</b>`}</span><select id="${id}" name="${o.name || id}" ${raw(o.req ? 'required' : '')}><option value="">${o.none || 'Odaberite'}</option>${prk().employers.map(e => h`<optgroup label="${e.n}${e.dip ? ' (samo diplomski)' : ''}">${e.loc.map(l => { const v = `${e.n}|${l}`; return h`<option value="${v}" ${raw(v === val ? 'selected' : '')}>${l}</option>`; })}</optgroup>`)}${val && !prk().employers.some(e => e.loc.some(l => `${e.n}|${l}` === val)) && h`<option value="${val}" selected>${val.replace('|', ' – ')}</option>`}</select>${o.hint && h`<small>${o.hint}</small>`}</label>`;
const toChoice = v => { const [e, l] = String(v || '').split('|'); return e ? { e, l: l || '' } : null; };

/* ---------- prijava ---------- */
function prkForm(x, adm) {
  const c = (x.choices || []).map(q => `${q.e}|${q.l}`);
  return h`<form data-form="praksa" id="prForm" class="grid2 ${adm ? '' : 'pad'}"><input type="hidden" name="id" value="${x.id || ''}">
    ${field('prF', 'Ime', x.first, { name: 'first', req: 1 })}${field('prL', 'Prezime', x.last, { name: 'last', req: 1 })}
    ${field('prJ', 'JMBAG', x.jmbag, { name: 'jmbag', req: !adm, attr: adm ? 'inputmode="numeric"' : 'inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="JMBAG ima 10 znamenki"', hint: '10 znamenki s iksice' })}${field('prT', 'Broj mobitela', x.phone, { name: 'phone', type: 'tel', req: !adm })}
    ${field('prM', 'E-mail', x.email, { name: 'email', type: 'email', req: !adm })}${field('prA', 'Adresa boravišta', x.stay, { name: 'stay', req: !adm })}${field('prB', 'Adresa prebivališta', x.home, { name: 'home', req: !adm, wide: 1 })}
    ${field('prK', 'Kolegij', x.course, { name: 'course', opts: KOLEGIJI })}${field('prG', 'Godina studija', x.year, { name: 'year', opts: PGOD })}${field('prN', 'Način studiranja', x.mode, { name: 'mode', opts: PNACIN })}
    ${field('prS', 'Smjer studija', x.program, { name: 'program', opts: [['', 'Odaberite'], ...SMJEROVI], req: !adm, wide: 1 })}
    ${placeSel('prC1', 'Gdje želite obaviti praksu?', c[0], { name: 'c1', req: !adm, wide: 1 })}${placeSel('prC2', 'Drugi izbor (neobavezno)', c[1], { name: 'c2', wide: 1, none: 'Bez drugog izbora' })}
    ${!adm && h`<label class="ck wide"><input type="checkbox" id="prOk" name="ok" required><span>Potvrđujem da su podaci i odabiri točni.</span></label><div class="wide">${btn('', x.id ? 'Spremi izmjene' : 'Pošalji prijavu', { cls: 'pri', type: 'submit' })}</div>`}</form>`;
}
FORM.praksa = async v => {
  const old = one('praksa', v.id), adm = role() === 'admin', c1 = toChoice(v.c1), c2 = toChoice(v.c2);
  const choices = [c1, c2 && choiceT(c2) !== (c1 && choiceT(c1)) ? c2 : null].filter(Boolean);
  if (/^3\./.test(v.year) && !adm) for (const c of choices) if (prk().employers.find(e => e.n === c.e)?.dip) fail(`${c.e} prima samo studente diplomskog studija.`);
  if (/^3\./.test(v.year) === /^Diplomski/.test(v.program) && v.program && !adm) fail('Godina i smjer studija se ne podudaraju.');
  if (old?.choices?.length > 2 && adm && choices.length === 2 && choiceT(old.choices[0]) === choiceT(choices[0])) choices.push(...clone(old.choices).slice(2));
  const d = { first: v.first, last: v.last, jmbag: v.jmbag.replace(/\s/g, ''), phone: v.phone, email: v.email, stay: v.stay, home: v.home, course: v.course, year: v.year, mode: v.mode, program: v.program, choices, term: old?.term || prk().term };
  if (old) await patch('praksa', old.id, adm && old.note ? { ...d, note: '' } : d); else await add('praksa', { ...d, status: 'sent', at: now(), ...(adm ? { src: 'admin' } : { userId: S.uid }) }, rid('p'));
  S.ui.prEdit = false;
  if (adm) { closeModal(); return toast('Prijava je spremljena.'); }
  if (!old) notifyRole('admin', `Nova prijava za praksu: ${v.first} ${v.last}`, 'praksa');
  toast(old ? 'Izmjene su spremljene.' : 'Prijava je poslana.'); scrollTo(0, 0);
};
const myPrkNew = () => { const u = me(), [first, ...r] = u.name.split(' '), cv = cvOf(u).personal || {}; return { first, last: r.join(' '), jmbag: u.jmbag, phone: u.phone, email: u.email, home: cv.address ? [cv.address, cv.city].filter(Boolean).join(', ') : '' }; };
function prkStudent() {
  const x = myPrk(), p = prk(), done = x?.status === 'done';
  if (S.ui.prEdit && x?.status === 'sent') return h`<div class="bar2"><button type="button" class="btn ghost" data-act="prEdit" data-v="">${ico('back')}Natrag</button></div>${card('Uredi prijavu', prkForm(x))}`;
  const form = p.open ? card(`Prijava za stručnu praksu, ${p.term}`, prkForm(myPrkNew())) : empty('cap', 'Prijave su zatvorene', 'Kad fakultet otvori prijave za praksu, obrazac će biti ovdje.');
  if (!x) return form;
  const i = Object.keys(PST).indexOf(x.status);
  return h`<section class="card ap"><header>${ico('cap')}<div><h3>${x.course}</h3><small>${x.term} · poslano ${fmtDay(x.at)}</small></div>${chip(PST[x.status], x.status === 'sent' ? 'warn' : '')}</header>
      <ol class="steps">${Object.values(PST).map((s, k) => h`<li class="${k < i ? 'done' : k === i ? 'now' : ''}"><i>${k < i ? ico('check') : k + 1}</i><span>${s}</span></li>`)}</ol>
      ${x.place && h`<div class="note ok"><span><b>${x.place}</b><br>${[x.loc, x.start && `početak ${fmtDay(x.start)}`, `${x.days || p.days} radnih dana`].filter(Boolean).join(' · ')}</span></div>`}
      ${x.status === 'issued' && h`<p class="pad">Potpisanu uputnicu preuzmite kod koordinatora stručne prakse.</p>`}
      <div class="rows">${[['Vaš odabir', (x.choices || []).map(choiceT).join('; ') || 'nije odabrano'], ['Smjer', x.program], ['Godina i način', `${x.year}, ${x.mode}`], ['JMBAG', x.jmbag], ['Mobitel i e-mail', `${x.phone}, ${x.email}`], ['Boravište', x.stay], ['Prebivalište', x.home]].map(([l, t]) => h`<div class="row"><span><small>${l}</small><b>${t || '–'}</b></span></div>`)}</div>
      <footer>${x.status === 'sent' && btn('prEdit', 'Uredi prijavu', { icon: 'edit', data: { v: 1 } })}${btn('privola', 'Privola za potpis (Word)', { icon: 'download' })}${internOf(S.uid) && btn('go', 'Dnevnik prakse', { icon: 'book', data: { to: 'dnevnik' } })}</footer></section>
    <p class="muted">U privoli su već upisani ime, adresa, mobitel i e-mail. OIB, datum rođenja i broj osobne iskaznice upišite rukom, jer ih aplikacija ne sprema.</p>${done && form}`;
}
ACT.prEdit = d => { S.ui.prEdit = !!d.v; draw(); scrollTo(0, 0); };

/* ---------- pregled administratora ---------- */
const pF = () => S.ui.pf ||= { q: '', st: '', e: '', k: '', w: '' };
const pRows = () => { const f = pF(); return all('praksa', x => (!f.st || x.status === f.st) && (!f.k || x.course === f.k) && (!f.e || (x.place ? norm(x.place) === norm(f.e) : (x.choices || []).some(c => norm(c.e) === norm(f.e)))) && (!f.w || (f.w === 'any' ? pWarn(x).length > 0 : f.w === 'ok' ? !pWarn(x).length : !!x.userId === (f.w === 'acc'))) && norm([x.first, x.last, x.jmbag, x.email, x.program, x.place, x.loc, ...(x.choices || []).map(choiceT)].join(' ')).includes(norm(f.q))).sort((a, b) => pName(a).localeCompare(pName(b), 'hr')); };
const pSel = () => S.ui.ps ||= {};
const pPicked = () => all('praksa', x => pSel()[x.id]).sort((a, b) => pName(a).localeCompare(pName(b), 'hr'));
function prkAdmin() {
  const f = pF(), a = pRows(), t = all('praksa'), n = s => t.filter(x => x.status === s).length, sel = pPicked(), tab = S.ui.pt || 'popis';
  const top = h`<div class="tabsx" role="tablist">${[['popis', 'Prijave'], ['mjesta', 'Raspored po mjestima'], ['postavke', 'Postavke i uputnica']].map(([k, l]) => h`<button type="button" role="tab" aria-selected="${tab === k ? 'true' : 'false'}" data-act="pt" data-t="${k}">${l}</button>`)}</div>`;
  if (tab === 'mjesta') return h`${top}${prkPlaces(t)}`;
  if (tab === 'postavke') return h`${top}${prkSettings()}`;
  const s = (id, l, k, opts) => field(id, l, f[k], { opts, change: 'pf', attr: `data-k="${k}"` });
  return h`${top}<div class="stats">${stat('list', 'Prijave', t.length, prk().term)}${stat('clock', 'Čeka raspored', n('sent'), 'nema dodijeljeno mjesto')}${stat('pin', 'Raspoređeno', n('assigned'), 'čeka uputnicu')}${stat('file', 'Uputnica izdana', n('issued') + n('done'), `${n('done')} završeno`)}</div>
    <div class="filters card"><label class="srch">${ico('search')}<input id="pfq" type="search" placeholder="Ime, JMBAG, smjer ili mjesto" aria-label="Pretraži prijave" data-live="pf" data-k="q" value="${f.q}"></label>${s('pfSt', 'Status', 'st', [['', 'Svi'], ...Object.entries(PST)])}${s('pfE', 'Poslodavac', 'e', [['', 'Svi'], ...prk().employers.map(e => e.n)])}${s('pfK', 'Kolegij', 'k', [['', 'Svi'], ...KOLEGIJI])}${s('pfW', 'Provjera', 'w', [['', 'Sve prijave'], ['any', 'S upozorenjem'], ['ok', 'Bez upozorenja'], ['acc', 'Povezane s računom'], ['noacc', 'Bez računa u KOMPAS-u']])}</div>
    <div class="acts">${btn('pAll', sel.length && a.every(x => pSel()[x.id]) ? 'Poništi odabir' : `Odaberi sve (${a.length})`, { icon: 'check' })}${btn('pNew', 'Dodaj prijavu', { icon: 'plus' })}${btn('pCsv', 'Izvezi Excel', { icon: 'download' })}</div>
    ${sel.length > 0 && h`<div class="card pad stack selbar" data-key="selbar"><b>${plural(sel.length, 'odabrana prijava', 'odabrane prijave', 'odabranih prijava')}</b><div class="acts">${btn('pAssign', 'Rasporedi', { cls: 'pri', icon: 'pin' })}${btn('pDocs', 'Izradi uputnice', { icon: 'file' })}${btn('pDone', 'Označi završeno', { icon: 'check' })}</div>${S.ui.job && h`<p class="note">${S.ui.job}</p>`}</div>`}
    ${card(plural(a.length, 'prijava', 'prijave', 'prijava'), a.length ? h`<div class="rows">${a.map(x => { const w = pWarn(x); return h`<div class="row wrap" data-key="${x.id}"><input type="checkbox" class="pck" id="ps-${x.id}" aria-label="Odaberi: ${pName(x)}" ${raw(pSel()[x.id] ? 'checked' : '')} data-change="pSel" data-id="${x.id}"><button type="button" class="lnk" data-act="pOpen" data-id="${x.id}"><b>${pName(x)}</b><small>${x.place ? choiceT({ e: x.place, l: x.loc }) + (x.start ? ` · od ${fmtDay(x.start)}` : '') : (x.choices || []).length > 2 ? `${choiceT(x.choices[0])} i još ${x.choices.length - 1}` : (x.choices || []).map(choiceT).join('; ') || 'Bez odabira'}</small>${w.length > 0 && x.status === 'sent' && h`<small class="bad">${w.join(' · ')}</small>`}</button>${chip(PST[x.status], x.status === 'sent' ? 'warn' : '')}</div>`; })}</div>` : empty('cap', 'Nema prijava', 'Promijenite filtre ili pričekajte nove prijave.'))}`;
}
V.praksa = () => role() === 'admin' ? prkAdmin() : prkStudent();
ACT.pt = d => { S.ui.pt = d.t; draw(); };
ACT.pf = (d, el) => { pF()[d.k] = el.value; draw(); };
ACT.pSel = (d, el) => { if (el.checked) pSel()[d.id] = true; else delete pSel()[d.id]; draw(); };
ACT.pAll = () => { const a = pRows(), on = !(a.length && a.every(x => pSel()[x.id])); S.ui.ps = on ? Object.fromEntries(a.map(x => [x.id, true])) : {}; $$('.pck').forEach(e => { e._dirty = false; }); draw(); };
ACT.pNew = () => openModal(() => ({ title: 'Nova prijava', wide: true, body: prkForm({}, true), foot: h`<button type="submit" form="prForm" class="btn pri">Spremi</button>` }), { wide: true });
ACT.pEdit = d => openModal(() => { const x = one('praksa', d.id); return x && { title: 'Uredi prijavu', body: prkForm(x, true), foot: h`<button type="submit" form="prForm" class="btn pri">Spremi</button>` }; }, { wide: true });
function prkPlaces(t) {
  const g = new Map(); for (const x of t) for (const c of x.place ? [{ e: x.place, l: x.loc }] : (x.choices || [])) { const k = choiceT(c); if (!g.has(k)) g.set(k, { c, ok: 0, w: 0 }); g.get(k)[x.place ? 'ok' : 'w']++; }
  const emps = [...new Set([...prk().employers.map(e => e.n), ...[...g.values()].map(v => v.c.e)])];
  return h`${emps.map(e => { const l = [...g.values()].filter(v => norm(v.c.e) === norm(e)).sort((a, b) => b.ok + b.w - a.ok - a.w); return l.length ? card(e, h`<div class="rows">${l.map(v => h`<div class="row"><span><b>${v.c.l}</b></span>${v.ok > 0 && chip(`${v.ok} raspoređeno`)}${v.w > 0 && chip(plural(v.w, 'želja', 'želje', 'želja'), 'warn')}</div>`)}</div>`) : ''; })}`;
}
/* jedna prijava */
const mentors = () => all('users', m => m.role === 'mentor' && act(m)).sort(by('name'));
ACT.pOpen = d => openModal(() => {
  const x = one('praksa', d.id); if (!x) return null; const w = pWarn(x), acc = one('users', x.userId), cand = acc ? [] : all('users', u => u.role === 'student' && act(u) && !all('praksa', p => p.userId === u.id && p.status !== 'done').length).sort((a, b) => (norm(b.name) === norm(`${x.first} ${x.last}`)) - (norm(a.name) === norm(`${x.first} ${x.last}`)) || (a.name > b.name ? 1 : -1));
  return { title: pName(x), body: h`<div class="chips">${chip(PST[x.status], x.status === 'sent' ? 'warn' : '')}${w.map(t => chip(t, 'miss'))}${x.src === 'excel' && chip('Iz obrasca', 'soft')}</div>
    <div class="rows flat">${[['Odabir studenta', (x.choices || []).map(choiceT).join('; ') || 'nije odabrano'], ['Kolegij', x.course], ['Studij', x.program], ['Godina i način', [x.year, x.mode].filter(Boolean).join(', ')], ['JMBAG', x.jmbag], ['Mobitel', x.phone], ['E-mail', x.email], ['Boravište', x.stay], ['Prebivalište', x.home], ['Prijavljeno', `${fmtDay(x.at)} ${fmtTime(x.at)}`]].map(([l, t]) => h`<div class="row"><span><small>${l}</small><b>${t || '–'}</b></span></div>`)}</div>${x.note && h`<p class="note">${x.note}</p>`}
    <h4>Raspored</h4><form data-form="pAsg" id="pAsg" class="grid2"><input type="hidden" name="id" value="${x.id}">${placeSel('paP', 'Mjesto prakse', x.place ? `${x.place}|${x.loc || ''}` : x.choices?.length === 1 ? `${x.choices[0].e}|${x.choices[0].l}` : '', { name: 'p', wide: 1, req: 1 })}${field('paS', 'Početak', x.start, { name: 'start', type: 'date' })}${field('paN', 'Radnih dana', x.days || prk().days, { name: 'days', type: 'number', attr: 'min="1" max="200"' })}${field('paMe', 'Mentor u KOMPAS-u', x.mentorId, { name: 'mentorId', opts: [['', 'Bez mentora'], ...mentors().map(m => [m.id, m.name])], hint: 'Mentor odobrava dnevnik prakse.', wide: 1 })}<div class="wide">${btn('', 'Spremi raspored', { cls: 'pri', type: 'submit' })}</div></form>
    <h4>Račun u KOMPAS-u</h4>${acc ? h`<div class="row">${avatar(acc)}<span><b>${acc.name}</b><small>${acc.email}</small></span>${btn('pLink', 'Odspoji', { cls: 'sm', data: { id: x.id, u: '' } })}</div>` : cand.length ? h`<form data-form="pLinkF" class="inl"><input type="hidden" name="id" value="${x.id}"><label class="sr" for="plU">Student</label><select id="plU" name="u">${cand.map(u => h`<option value="${u.id}">${u.name} · ${u.email}</option>`)}</select>${btn('', 'Poveži', { type: 'submit' })}</form><p class="muted">Povezani student vidi cijelu ovu prijavu i raspored.</p>` : h`<p class="muted">Student se još nije registrirao. Kad ga odobrite, ponudit će se povezivanje.</p>`}`,
    foot: h`${btn('pDel', '', { icon: 'trash', cls: 'sq redt', data: { id: x.id } })}${btn('pEdit', 'Uredi podatke', { icon: 'edit', data: { id: x.id } })}${x.place && btn('pDoc1', 'Uputnica', { icon: 'file', cls: 'pri', data: { id: x.id } })}` };
}, { wide: true });
ACT.pDel = d => confirmBox('Obrisati prijavu?', 'Prijava za praksu bit će trajno obrisana.', 'Obriši', async () => { await del('praksa', d.id); delete pSel()[d.id]; toast('Prijava je obrisana.'); }, true);
FORM.pLinkF = v => ACT.pLink(v);
ACT.pLink = async d => { await patch('praksa', d.id, { userId: d.u }); if (d.u) { notify(d.u, 'Vaša prijava za stručnu praksu povezana je s računom', 'praksa'); await prkIntern(one('praksa', d.id)); } toast(d.u ? 'Prijava je povezana s računom.' : 'Prijava je odspojena.'); };
/* raspored: povezanom studentu s mentorom otvara i dnevnik */
async function prkIntern(x) {
  if (!x?.userId || !x.place || !x.mentorId || !x.start) return;
  const old = all('internships', i => i.praksaId === x.id)[0], d = { place: x.place, city: x.loc || '', mentorId: x.mentorId, start: x.start, total: (x.days || 12) * 8 };
  if (old) return patch('internships', old.id, d);
  await add('internships', { ...d, userId: x.userId, praksaId: x.id, employerId: all('employers', e => norm(e.name) === norm(x.place))[0]?.id || '', status: 'active', at: now() }); notify(x.mentorId, `${x.first} ${x.last}: nova praksa, ${x.place}`, 'mentorstva');
}
async function assign(x, p, o) {
  const d = { place: p.e, loc: p.l, days: Number(o.days) || prk().days, start: o.start || x.start || '', mentorId: o.mentorId || (o.keep ? x.mentorId || '' : ''), status: x.status === 'sent' ? 'assigned' : x.status };
  await patch('praksa', x.id, d); const y = { ...x, ...d };
  if (x.userId && (x.place !== d.place || x.loc !== d.loc || x.start !== d.start)) notify(x.userId, `Raspored prakse: ${p.e}${d.start ? `, od ${fmtDay(d.start)}` : ''}`, 'praksa');
  await prkIntern(y);
}
FORM.pAsg = async (v, f) => { const p = toChoice(v.p); if (!p) fail('Odaberite mjesto prakse.'); await assign(one('praksa', v.id), p, v); clean(f); toast('Raspored je spremljen.'); };
ACT.pAssign = () => { const a = pPicked(), one1 = a.filter(x => x.choices?.length === 1).length; openModal(() => ({ title: `Rasporedi: ${plural(a.length, 'prijava', 'prijave', 'prijava')}`, body: h`<form data-form="pMany" id="pMany" class="grid2">${placeSel('pmP', 'Mjesto prakse', '', { name: 'p', wide: 1, none: 'Prema odabiru svakog studenta', hint: `Jedan jasan odabir ima ${one1} od ${a.length}. Ostale ćete rasporediti pojedinačno.` })}${field('pmS', 'Početak', '', { name: 'start', type: 'date' })}${field('pmD', 'Radnih dana', prk().days, { name: 'days', type: 'number', attr: 'min="1" max="200"' })}${field('pmM', 'Mentor u KOMPAS-u', '', { name: 'mentorId', opts: [['', 'Ne mijenjaj'], ...mentors().map(m => [m.id, m.name])], wide: 1 })}</form>`, foot: h`<button type="submit" form="pMany" class="btn pri">Rasporedi</button>` })); };
FORM.pMany = async v => {
  const a = pPicked(), all1 = toChoice(v.p), l = a.map(x => [x, all1 || (x.place ? { e: x.place, l: x.loc } : x.choices?.length === 1 ? x.choices[0] : null)]), ok = l.filter(q => q[1]); closeModal();
  await batch(ok, ([x, p]) => assign(x, p, { ...v, keep: true }), 'Raspoređivanje'); audit(`Raspoređeno za praksu: ${ok.length}`, 'Uspješno');
  toast(`Raspoređeno: ${ok.length}.${l.length > ok.length ? ` Bez jasnog odabira: ${l.length - ok.length}.` : ''}`); S.ui.ps = Object.fromEntries(l.filter(q => !q[1]).map(([x]) => [x.id, true])); $$('.pck').forEach(e => { e._dirty = false; }); draw();
};
ACT.pDone = () => { const a = pPicked().filter(x => x.place && x.status !== 'done'); if (!a.length) fail('Odabrane prijave još nemaju mjesto prakse.'); confirmBox('Označiti prakse završenima?', `Status "Završena" dobit će ${plural(a.length, 'prijava', 'prijave', 'prijava')}.`, 'Označi', async () => { await batch(a, x => patch('praksa', x.id, { status: 'done' }), 'Spremanje'); toast('Spremljeno.'); }); };
ACT.pCsv = async () => saveFile(`prijave-praksa-${isoDay()}.xlsx`, await xlsx([['Prezime', 'Ime', 'JMBAG', 'Mobitel', 'E-mail', 'Boravište', 'Prebivalište', 'Kolegij', 'Godina', 'Način', 'Smjer', 'Odabir studenta', 'Mjesto prakse', 'Lokacija', 'Početak', 'Radnih dana', 'Status', 'Upozorenja', 'Prijavljeno'], ...pRows().map(x => [x.last, x.first, x.jmbag, x.phone, x.email, x.stay, x.home, x.course, x.year, x.mode, x.program, (x.choices || []).map(choiceT).join(' + '), x.place, x.loc, fmtDay(x.start), x.place ? x.days : '', PST[x.status], pWarn(x).join(', '), fmtDay(x.at)])]));

/* Excel s tekstnim ćelijama, da JMBAG i mobitel zadrže početnu nulu */
async function xlsx(rows) {
  await loadScript('vendor/jszip.min.js'); const z = new JSZip(), X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/', x = v => esc(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''), col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  z.file('[Content_Types].xml', `${X}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  z.file('_rels/.rels', `${X}<Relationships xmlns="${P}relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  z.file('xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="Prijave" sheetId="1" r:id="r1"/></sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}relationships"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', `${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf numFmtId="49" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`);
  const n = rows[0].length, w = rows[0].map((_, i) => Math.min(50, Math.max(...rows.map(r => String(r[i] ?? '').length)) + 2));
  z.file('xl/worksheets/sheet1.xml', `${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((v, i) => `<col min="${i + 1}" max="${i + 1}" width="${v}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, k) => `<row r="${k + 1}">${r.map((c, i) => c == null || c === '' ? '' : `<c r="${col(i)}${k + 1}" t="inlineStr" s="${k ? 0 : 1}"><is><t xml:space="preserve">${x(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${col(n - 1)}${rows.length}"/></worksheet>`);
  return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- postavke ---------- */
const empText = () => prk().employers.map(e => `${e.dip ? '*' : ''}${e.n}: ${e.loc.join('; ')}`).join('\n');
function prkSettings() {
  const p = prk(), t = S.ui.tplInfo;
  return h`<div class="two w"><div class="stack">${card('Predložak uputnice', h`<div class="pad stack"><p>${t ? h`<b>${t.name}</b> je spreman (učitan ${fmtDay(t.at)}).` : 'Učitajte svoju uputnicu u Wordu, s potpisom i logotipima. Aplikacija popunjava polja u uglatim zagradama.'}</p><div class="acts"><label class="btn ${t ? '' : 'pri'}">${ico('upload')}${t ? 'Zamijeni predložak' : 'Učitaj predložak'}<input type="file" accept=".docx" data-change="tplUp" hidden></label>${t && btn('tplDel', 'Ukloni', { cls: 'redt' })}</div><p class="muted">Predložak s potpisom ostaje samo na ovom uređaju. Ne šalje se u bazu i nitko drugi ga ne može preuzeti.</p></div>`)}
    ${card('Prijave', h`<form data-form="pSet" class="grid2 pad">${field('psT', 'Razdoblje', p.term, { name: 'term', req: 1 })}${field('psD', 'Trajanje (radnih dana)', p.days, { name: 'days', type: 'number', req: 1, attr: 'min="1" max="200"' })}<div class="wide">${toggle('psO', 'Prijave su otvorene studentima', p.open)}</div>${field('psE', 'Poslodavci i lokacije', empText(), { name: 'emps', area: 14, wide: 1, hint: 'Jedan poslodavac po retku. Nakon dvotočke upišite lokacije odvojene točkom sa zarezom. Zvjezdica ispred naziva znači samo diplomski studij.' })}<div class="wide">${btn('', 'Spremi postavke', { cls: 'pri', type: 'submit' })}</div></form>`)}</div>
    ${card('Polja koja se popunjavaju', h`<div class="rows">${TPLF.map(([l, s]) => h`<div class="row"><span><b>${l}</b><small>${s}</small></span></div>`)}</div>`)}</div>`;
}
FORM.pSet = async (v, f) => {
  const employers = v.emps.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(':'), n = (i < 0 ? l : l.slice(0, i)).trim(); return { n: n.replace(/^\*\s*/, ''), ...(n[0] === '*' ? { dip: true } : {}), loc: (i < 0 ? '' : l.slice(i + 1)).split(';').map(x => x.trim()).filter(Boolean) }; });
  const bad = employers.find(e => !e.n || !e.loc.length); if (bad) fail(`Upišite barem jednu lokaciju: ${bad.n || 'prazan naziv'}.`);
  await put('settings', 'praksa', { term: v.term, days: Number(v.days) || 12, open: $('#psO').checked, employers }); clean(f); toast('Postavke su spremljene.');
};

/* ---------- Word: uputnica i privola ---------- */
const idb = (mode, fn) => new Promise((ok, no) => { let o; try { o = indexedDB.open('kompas', 1); } catch { return no({ code: 'user', message: 'Ovaj preglednik ne dopušta spremanje predloška.' }); } o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onerror = () => no({ code: 'user', message: 'Ovaj preglednik ne dopušta spremanje predloška.' }); o.onsuccess = () => { const t = o.result.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => { ok(r?.result); o.result.close(); }; t.onerror = () => no(t.error); }; });
const tplGet = () => idb('readonly', s => s.get('uputnica'));
const tplInfo = () => tplGet().then(t => { S.ui.tplInfo = t ? { name: t.name, at: t.at } : null; changed(); }).catch(() => { });
const TPLF = [['Ime i prezime', '[ ime i prezime ]'], ['Studij i smjer', '[naziv studija], smjer [ upisati naziv ]'], ['Poslodavac', '[PUNI NAZIV POSLODAVCA]'], ['Lokacija', '[lokacija obavljanja stručne prakse]'], ['Početak', '[upisati datum početka]'], ['Trajanje', 'broj ispred "radnih dana"'], ['Datum uputnice', 'redak "Osijek, 16.11.2026."']];
/* zamjena teksta i kad ga je Word razlomio na više dijelova */
function swap(p, re, to) {
  const ts = [...p.getElementsByTagName('w:t')], full = ts.map(t => t.textContent).join(''), m = full.match(re); if (!m) return false;
  const a = m.index, b = a + m[0].length; let pos = 0, put1 = false;
  for (const t of ts) { const s = t.textContent, x = Math.max(a - pos, 0), y = Math.min(b - pos, s.length); if (x < s.length && y > 0 && x < y) { t.textContent = s.slice(0, x) + (put1 ? '' : to) + s.slice(y); t.setAttribute('xml:space', 'preserve'); put1 = true; } pos += s.length; }
  return true;
}
const parseX = s => new DOMParser().parseFromString(s, 'application/xml');
const upMap = x => { const [st, sm] = splitProg(x.program); return [
  [/\[\s*ime i prezime\s*\]/i, `${x.first} ${x.last}`], [/\[\s*naziv studija\s*\]/i, st], [/,?\s*smjer\s*\[\s*upisati naziv\s*\]/i, sm ? `, smjer ${sm}` : ''], [/\[\s*puni naziv poslodavca\s*\]/i, x.place], [/\[\s*lokacija[^\]]*\]/i, x.loc || ''], [/\[\s*upisati datum po[^\]]*\]/i, x.start ? fmtDay(x.start) : ''], [/\d+(?=\s*radnih dana)/i, String(x.days || prk().days)], [/^\s*Osijek,\s*[\d.\s]+$/, `Osijek, ${fmtDay(isoDay())}`]]; };
const MUST = 6;
async function openTpl(buf) { await loadScript('vendor/jszip.min.js'); const z = await JSZip.loadAsync(buf).catch(() => fail('Ovo nije ispravan Word dokument (.docx).')), f = z.file('word/document.xml'); if (!f) fail('Ovo nije ispravan Word dokument (.docx).'); return { z, xml: await f.async('string') }; }
const missFields = xml => { const ps = [...parseX(xml).getElementsByTagName('w:p')].map(p => [...p.getElementsByTagName('w:t')].map(t => t.textContent).join('')); return upMap({ program: 'a, smjer b' }).slice(0, MUST).map(([re], i) => ps.some(s => re.test(s)) ? null : ['Ime i prezime', 'Studij', 'Smjer', 'Poslodavac', 'Lokacija', 'Početak'][i]).filter(Boolean); };
ACT.tplUp = async (d, el) => { const f = el.files[0]; if (!f) return; const buf = await f.arrayBuffer(), { xml } = await openTpl(buf), m = missFields(xml); if (m.length) fail(`U predlošku nedostaju polja: ${m.join(', ')}.`); await idb('readwrite', s => s.put({ name: f.name, at: now(), buf }, 'uputnica')); await tplInfo(); toast('Predložak je spremljen na ovom uređaju.'); };
ACT.tplDel = () => confirmBox('Ukloniti predložak?', 'Predložak se briše s ovog uređaja. Izvorna datoteka ostaje kod vas.', 'Ukloni', async () => { await idb('readwrite', s => s.delete('uputnica')); await tplInfo(); }, true);
/* sve uputnice u jednom dokumentu, svaka na svojoj stranici */
async function buildDocs(list) {
  const t = await tplGet().catch(() => null); if (!t) { S.ui.pt = 'postavke'; if (modal) closeModal(); go('praksa'); fail('Prvo učitajte predložak uputnice u Postavkama.'); }
  const { z, xml } = await openTpl(t.buf), doc = parseX(xml), body = doc.getElementsByTagName('w:body')[0], kids = [...body.childNodes], sect = kids.filter(n => n.nodeName === 'w:sectPr').at(-1), tpl = kids.filter(n => n !== sect); tpl.forEach(n => n.remove());
  while (tpl.length > 1 && tpl.at(-1).nodeName === 'w:p' && !tpl.at(-1).textContent.trim() && !tpl.at(-1).getElementsByTagName('w:drawing').length) tpl.pop();
  let pic = 9000;
  list.forEach((x, i) => { const part = tpl.map(n => n.cloneNode(true)), map = upMap(x);
    part.forEach(n => { if (n.nodeType !== 1) return; if (i) for (const q of [n, ...n.getElementsByTagName('*')]) for (const a of ['w14:paraId', 'w14:textId', 'wp14:anchorId', 'wp14:editId']) q.removeAttribute(a); const ps = n.nodeName === 'w:p' ? [n] : [...n.getElementsByTagName('w:p')]; for (const p of ps) for (const [re, to] of map) swap(p, re, to); [...n.getElementsByTagName('wp:docPr')].forEach(q => q.setAttribute('id', String(pic++))); });
    if (i) { const p = part.find(n => n.nodeName === 'w:p'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'; let pr = [...p.childNodes].find(n => n.nodeName === 'w:pPr'); if (!pr) { pr = doc.createElementNS(W, 'w:pPr'); p.insertBefore(pr, p.firstChild); } const st = [...pr.childNodes].find(n => n.nodeName === 'w:pStyle'); pr.insertBefore(doc.createElementNS(W, 'w:pageBreakBefore'), st ? st.nextSibling : pr.firstChild); }
    part.forEach(n => body.insertBefore(n, sect || null)); });
  z.file('word/document.xml', new XMLSerializer().serializeToString(doc)); return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
async function issue(list) { await batch(list.filter(x => x.status !== 'issued' && x.status !== 'done'), async x => { await patch('praksa', x.id, { status: 'issued', issued: now() }); notify(x.userId, `Uputnica za praksu je izdana: ${x.place}`, 'praksa'); }, 'Spremanje'); audit(`Izrađene uputnice: ${list.length}`, 'Uspješno'); }
const noStart = l => l.filter(x => !x.start).length;
ACT.pDocs = async () => { const a = pPicked(), l = a.filter(x => x.place && x.start); if (!l.length) fail('Prvo rasporedite studente i upišite početak prakse.'); await saveFile(`uputnice-${isoDay()}.docx`, await buildDocs(l)); await issue(l); if (a.length > l.length) toast(`Preskočeno ${a.length - l.length} bez mjesta ili početka.`, 'err'); };
ACT.pDoc1 = async d => { const x = one('praksa', d.id); if (!x.start) fail('Upišite početak prakse i spremite raspored.'); await saveFile(`uputnica-${fileName(`${x.last} ${x.first}`)}.docx`, await buildDocs([x])); await issue([x]); };
ACT.privola = async () => {
  const x = myPrk(), r = await fetch('data/privola.docx').catch(() => null); if (!r?.ok) fail('Predložak privole se nije učitao. Pokušajte ponovno.');
  const { z, xml } = await openTpl(await r.arrayBuffer()), doc = parseX(xml), ps = [...doc.getElementsByTagName('w:p')], name = `${x.first} ${x.last}`;
  for (const p of ps) { for (const [re, v] of [[/^IME I PREZIME:\s*/, `IME I PREZIME: ${name}`], [/^PREBIVALIŠTE\/BORAVIŠTE:\s*/, `PREBIVALIŠTE/BORAVIŠTE: ${[...new Set([x.home, x.stay].filter(Boolean))].join(' / ')}`], [/^MOBITEL:\s*/, `MOBITEL: ${x.phone}`], [/^E-MAIL:\s*/, `E-MAIL: ${x.email}`]]) swap(p, re, v); swap(p, /_{5,}(?=\s*\(ime i prezime\))/, name); swap(p, /_{5,}(?=\s*\(e-mail\))/, x.email); }
  z.file('word/document.xml', new XMLSerializer().serializeToString(doc)); return saveFile(`privola-${fileName(name)}.docx`, await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }));
};

/* ---------- odobravanje studenta: prijava iz obrasca ---------- */
const prkFor = u => u.role !== 'student' ? null : all('praksa', x => !x.userId && x.status !== 'done' && ((jm(u.jmbag) && jm(x.jmbag) === jm(u.jmbag)) || norm(`${x.first} ${x.last}`) === norm(u.name) || (u.email && norm(x.email) === norm(u.email)))).map(x => ({ x, j: !!jm(u.jmbag) && jm(x.jmbag) === jm(u.jmbag), n: norm(`${x.first} ${x.last}`) === norm(u.name), m: norm(x.email) === norm(u.email) })).sort((a, b) => b.j + b.n + b.m - a.j - a.n - a.m)[0];
