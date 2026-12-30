'use strict';
/* Uvoz podataka: jedno mjesto za sve što administrator učitava, iz oba područja.
   Datoteka se prepoznaje po sadržaju u pregledniku, a sam uvoz i pregled prije spremanja rade isti moduli kao i dosad
   (uvoz.js, dnevnici.js, kopija.js, ocjene-uvoz.js). */

const UVK = {
  prijave: ['Prijave i raspored za praksu', 'student, mjesto prakse, termin', 'list'], studenti: ['Studenti po kolegijima', 'popis za ocjenjivanje, s izbornim kolegijima', 'cap'],
  plan: ['Izvedbeni plan', 'kolegiji, sati, nositelji i suradnici', 'book'], raspored: ['Raspored nastave', 'dan, vrijeme i dvorana', 'clock'], kalendar: ['Nastavni kalendar', 'početak i kraj nastave, blagdani', 'calendar'],
  dnevnici: ['Dnevnici prakse', 'Word dokumenti ili ZIP', 'folder'], predlozak: ['Predložak uputnice', 'vlastiti Word umjesto ugrađenog', 'file'], kopija: ['Sigurnosna kopija', 'vraćanje obrisanih podataka', 'refresh'], dokument: ['Dokument za preuzimanje', 'pravilnik, upute ili obrazac koji vide korisnici', 'download']
};
const UVX = { t: ['prijave', 'studenti', 'plan', 'dokument'], pdf: ['raspored', 'kalendar', 'dnevnici', 'dokument'], docx: ['dnevnici', 'raspored', 'kalendar', 'predlozak', 'dokument'], zip: ['dnevnici', 'dokument'], json: ['kopija'], x: ['dokument'] };
const UVO = ['studenti', 'plan', 'raspored', 'kalendar'], UVM = ['dnevnici', 'raspored'], UVCH = ['predlozak', 'kopija'];
/* uvozi za ocjenjivanje postoje samo za glavnog administratora s pristupom tom području */
const uvO = () => !isLim() && (DEMO ? areaHas('p') : S.ocj === 'admin'), uvOk = k => UVO.includes(k) ? uvO() : UVCH.includes(k) ? !isLim() : true, uvOd = () => typeof OD === 'object' && !!OD && !!oMe();
async function uvData() { await ocjLoad(); await ocjData(); }

/* ---------- što je u datoteci ---------- */
const uvExt = f => { const e = f.name.toLowerCase().split('.').pop(); return /^(xlsx|xlsm|csv|tsv)$/.test(e) ? 't' : UVX[e] ? e : 'x'; };
/* vraća oznaku vrste ili popis mogućih vrsta kad sadržaj nije jednoznačan */
async function uvKind(f) {
  const e = uvExt(f), all1 = UVX[e].filter(uvOk); if (/\.(xls|doc)$/i.test(f.name)) fail(`Ovo je stari oblik (${f.name.split('.').pop()}). Otvorite datoteku u ${/xls$/i.test(f.name) ? 'Excelu' : 'Wordu'} i spremite je kao .${/xls$/i.test(f.name) ? 'xlsx' : 'docx'}.`);
  if (all1.length < 2) return all1[0] === 'dokument' ? all1 : all1[0] || fail('Ovu datoteku može uvesti samo glavni administrator.'); if (uvO()) await uvData();
  if (e === 't') {
    const buf = await f.arrayBuffer(), sh = /\.(csv|tsv)$/i.test(f.name) ? readCsv(buf) : await readXlsx(buf), F = new Set(sh.flatMap(s => headOf(s.rows)?.m || [])), id = F.has('jmbag') || F.has('email');
    if (id && ['emp', 'place', 'contact', 'contactMail', 'visits', 'start', 'end', 'range', 'days', 'stay', 'home'].some(k => F.has(k))) return 'prijave';
    if (uvO() && !F.has('jmbag') && oPlanRead(sh, true).L.length > 2) return 'plan';
    if (uvO()) { const h = sh.map(s => oStuHead(s.rows)).filter(Boolean)[0]; if (h?.m.includes('izb') || h?.m.includes('lang')) return 'studenti'; if (F.has('choice')) return 'prijave'; if (h) return ['studenti', 'prijave']; }
    return id ? 'prijave' : all1;
  }
  if (e === 'zip') return 'dnevnici';
  let t = ''; try { t = norm(await readDoc(f)).replace(/\s+/g, ' '); } catch (x) { if (x?.code !== 'user') throw x; return all1; }
  if (/\b1 ?\. ?radni dan/.test(t)) return 'dnevnici';
  if (e === 'docx' && uvOk('predlozak')) { const { xml } = await openTpl(await f.arrayBuffer()); if (!missFields(xml).length) return 'predlozak'; }
  if (uvO()) { const c = oCalRead(t); if (c.Z.per.length || c.L.per.length) return 'kalendar'; if (/raspored nastav/.test(t) || oSlotRead(await oSlotLines(f), f.name).length > 2) return 'raspored'; }
  return ['dokument', ...all1.filter(k => k !== 'dokument')];
}

/* ---------- pokretanje uvoza ---------- */
const uvBusy = t => { S.ui.uvB = t; draw(); };
async function uvRun(k, fs) {
  if (!uvOk(k)) fail('Ovaj uvoz radi glavni administrator.'); if (fs.length > 1 && !UVM.includes(k)) fail(`${UVK[k][0]}: učitajte jednu po jednu datoteku.`); const el = { files: fs, value: '' };
  uvBusy('Čitam datoteku…');
  try {
    if (UVO.includes(k)) { await uvData(); await ({ plan: ACT.ocFp, raspored: ACT.ocFs, kalendar: ACT.ocFc, studenti: ACT.ocFu })[k]({}, el); }
    else if (k === 'prijave') { S.ui.imp = { term: curT(), upd: true, add: true }; try { await ACT.impFile({}, el); } catch (e) { S.ui.imp = null; throw e; } }
    else if (k === 'dnevnici') { S.ui.dw = { term: curT(), l: null, foto: true, st: 'sent' }; try { await ACT.dwFile({}, el); } catch (e) { S.ui.dw = null; throw e; } }
    else if (k === 'predlozak') { await ACT.tplUp({}, el); }
    else if (k === 'kopija') await ACT.rvFile({}, el);
  } finally { uvBusy(''); }
  if (k === 'dokument') { ACT.dkEd({}); await new Promise(r => setTimeout(r, 60)); const i = $('#dkF'), t = $('#dkT'); if (i) { const d = new DataTransfer(); d.items.add(fs[0]); i.files = d.files; } if (t && !t.value) { t.value = fs[0].name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').slice(0, 140); t._dirty = true; } } else scrollTo(0, 0);
}
ACT.uvF = async (d, el) => {
  const fs = [...el.files]; el.value = ''; if (!fs.length || S.ui.uvB) return; if (d.k) return uvRun(d.k, fs);
  uvBusy('Prepoznajem što je u datoteci…'); let k;
  try { k = await uvKind(fs[0]); if (fs.length > 1) { const z = await uvKind(fs.at(-1)); if (String(z) !== String(k)) fail('Odabrane datoteke nisu iste vrste. Učitajte najprije jednu vrstu, zatim drugu.'); } } finally { uvBusy(''); }
  if (typeof k === 'string') { toast(`Prepoznato: ${UVK[k][0].toLowerCase()}.`); return uvRun(k, fs); }
  S.ui.uvP = fs; openModal(() => ({ title: 'Što je u datoteci?', body: h`<div class="stack"><p class="muted">${fs.length > 1 ? plural(fs.length, 'datoteka', 'datoteke', 'datoteka') : fs[0].name}</p><div class="rows flat">${k.map(x => h`<button type="button" class="row" data-act="uvK" data-k="${x}">${ico(UVK[x][2])}<span><b>${UVK[x][0]}</b><small>${UVK[x][1]}</small></span>${ico('arrow')}</button>`)}</div></div>` }));
};
ACT.uvK = d => { const fs = S.ui.uvP || []; S.ui.uvP = null; closeModal(); return fs.length && uvRun(d.k, fs); };
/* povlačenje datoteka na svako polje za učitavanje */
for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, e => {
  const z = e.target.closest?.('.drop'); if (t !== 'dragleave' && [...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); if (!z) return; z.classList.toggle('over', t === 'dragover');
  const i = t === 'drop' && $('input[type=file]', z); if (i && e.dataTransfer.files.length) { const d = new DataTransfer(); for (const f of [...e.dataTransfer.files].slice(0, i.multiple ? 600 : 1)) d.items.add(f); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); }
});

/* ---------- ekran ---------- */
const uvPick = (k, t, acc, o = {}) => h`<label class="btn sm ${o.cls || ''}">${ico('upload')}${t}<input type="file" accept="${acc}" ${raw(o.multi ? 'multiple' : '')} data-change="uvF" data-k="${k}" hidden></label>`;
const uvRow = (k, ok, t, p, acts) => h`<div class="row wrap uvr" data-key="uv-${k}"><b class="onb ${ok ? 'ok' : ''}">${ico(ok ? 'check' : UVK[k]?.[2] || 'plus')}</b><span><b>${t}</b><small>${p}</small></span><div class="acts">${acts}</div></div>`;
const uvLast = () => [...all('audit', x => /^(Uvoz iz Excela|Uvezeno|Poništen uvoz|Vraćeno iz kopije|Dodan dokument)/.test(x.what)).map(x => [x.at, x.what, x.name]), ...(uvO() && uvOd() ? oAll('log', x => /^(Uvezen|Učitan nastavni|Spremljen nastavni|Studenti iz stručne)/.test(x.what)).map(x => [x.at, x.what, oOne('oso', x.by)?.name || '']) : [])].sort((a, b) => b[0] - a[0]).slice(0, 6);
const XL = '.xlsx,.xlsm,.csv,.tsv';
function uvOcj() {
  if (!uvOd()) return card('Ocjenjivanje i vrednovanje', h`<div class="pad">${S.ui.uvE ? h`<p class="note">${S.ui.uvE}</p><div class="acts">${btn('uvRe', 'Pokušaj ponovno', { icon: 'refresh' })}</div>` : h`<p class="muted">Učitavam stanje…</p>`}</div>`);
  const s = oSet(), T = `${s.ay}|${s.term}`, K = oAll('kol', k => oTk(k) === T), cal = oCal(s.ay, s.term), nSl = K.filter(k => k.ses.length).length, nS = new Set(K.flatMap(k => oUpi(k.id).map(e => e.j))).size, ys = [...new Set([s.ay, ...oAll('kol').map(k => k.ay), '2026./2027.', '2027./2028.'])].sort().reverse(), C = !!s.kal?.[T];
  return card('Ocjenjivanje i vrednovanje', h`<div class="pad uvs">${field('ocT', 'Semestar', T, { opts: ys.flatMap(y => ['Z', 'L'].map(t => [`${y}|${t}`, `${OTERM[t]} ${y}`])), change: 'ocT' })}</div><div class="rows">
    ${uvRow('plan', K.length > 0, '1. Izvedbeni plan', K.length ? `${plural(K.length, 'kolegij', 'kolegija', 'kolegija')} u semestru` : 'kolegiji, sati, nositelji i suradnici', uvPick('plan', 'Excel', XL, { cls: K.length ? '' : 'pri' }))}
    ${uvRow('kalendar', C, '2. Nastavni kalendar', cal ? `nastava ${cal.per.map(([a, b]) => `${oDm(a)}–${oDm(b)}`).join(' i ')}${C ? '' : ', još nije spremljen'}` : 'početak i kraj nastave, blagdani', h`${btn('ocCal', cal ? 'Pregledaj' : 'Upiši', { cls: 'sm', icon: 'calendar' })}${uvPick('kalendar', 'PDF', '.pdf,.docx')}`)}
    ${uvRow('raspored', nSl > 0, '3. Rasporedi nastave', nSl ? `satnicu ima ${nSl} od ${K.length} kolegija` : 'dan, vrijeme i dvorana za svaki kolegij', uvPick('raspored', 'PDF ili Word', '.pdf,.docx', { multi: 1, cls: K.length && !nSl ? 'pri' : '' }))}
    ${uvRow('studenti', nS > 0, '4. Studenti po kolegijima', nS ? `${plural(nS, 'student', 'studenta', 'studenata')} na kolegijima` : 'popis s odabranim izbornim kolegijima', h`${uvPick('studenti', 'Excel', XL, { cls: K.length && !nS ? 'pri' : '' })}${!DEMO && btn('uvPr', 'Preuzmi iz prakse', { cls: 'sm', icon: 'refresh' })}${btn('ocEx', 'Primjer', { cls: 'sm', icon: 'download' })}`)}
  </div><div class="pad">${toggle('ocWi', 'U planu uzmi i izvanredne studije', !!OS.ui.wi, { change: 'ocWi' })}</div>`, { side: globalThis.oSvView?.() });
}
V.uvoz = () => {
  const B = S.ui.uvB; if (S.ui.imp && !B) return impView(); if (S.ui.dw && (!B || S.ui.dw.job)) return dwView(); if (S.ui.rv && !B) return rvCard();
  if (uvO()) { if (!S.ui.uvAt || now() - S.ui.uvAt > 6e4) { S.ui.uvAt = now(); setTimeout(() => uvData().then(() => { S.ui.uvE = ''; draw(); }).catch(e => { S.ui.uvE = e?.message || 'Podaci se nisu učitali.'; draw(); })); } const u = uvOd() && !B && OS.ui.im; if (u) return h`<div class="ocj uvi">${({ plan: oImPlan, slot: oImSlot, stu: oImStu })[u.k](u)}</div>`; }
  tplInfo(); const t = curT(), P = all('praksa', x => tOf(x) === t), pl = P.filter(x => x.place).length, im = imps(), E = prk().employers, L = uvLast(), D0 = all('dokumenti').length, tp = S.ui.tpl;
  return h`${card('', h`<div class="pad stack"><label class="drop uvd ${S.ui.uvB ? 'busy' : ''}">${ico('upload')}<span><b>${S.ui.uvB || 'Odaberite datoteku'}</b><small>${S.ui.uvB ? 'Trenutak.' : `Excel, Word, PDF ili ZIP. Aplikacija prepozna je li to popis studenata, raspored, ${uvO() ? 'izvedbeni plan, ' : ''}dnevnici ili nešto drugo.`}</small></span><input type="file" multiple data-change="uvF" ${raw(S.ui.uvB ? 'disabled' : '')} hidden></label><p class="muted">Prije spremanja uvijek vidite što je pročitano. Tko već postoji neće se udvostručiti.</p></div>`)}
    <div class="two uvg"><div class="stack">${card('Stručna praksa', h`<div class="rows">
      ${uvRow('prijave', P.length > 0, 'Prijave i raspored studenata', P.length ? `${t}: ${plural(P.length, 'prijava', 'prijave', 'prijava')}, raspoređeno ${pl}` : `${t}: još nema prijava`, h`${uvPick('prijave', 'Excel', XL, { cls: P.length ? '' : 'pri' })}${btn('impTpl', 'Prazna tablica', { cls: 'sm', icon: 'download' })}`)}
      ${uvRow('dnevnici', im.length > 0, 'Dnevnici iz Worda', im.length ? `${plural(sum(im.map(q => q.u.size)), 'dnevnik', 'dnevnika', 'dnevnika')}, zadnji uvoz ${fmtDay(im[0].at)}` : 'svi odjednom, u ZIP-u ili kao Word dokumenti', h`${uvPick('dnevnici', 'ZIP ili Word', '.zip,.docx,.pdf', { multi: 1 })}${im.length > 0 && btn('dwGo', 'Prijašnji', { cls: 'sm' })}`)}
      ${uvRow('poslodavci', E.length > 0, 'Poslodavci i mjesta prakse', `${plural(E.length, 'poslodavac', 'poslodavca', 'poslodavaca')}, ${plural(sum(E.map(e => e.loc.length)), 'lokacija', 'lokacije', 'lokacija')}`, h`${btn('ptEdit', 'Dodaj', { cls: 'sm', icon: 'plus', data: { i: '' } })}${btn('uvGo', 'Uredi', { cls: 'sm', data: { t: 'postavke' } })}`)}
      ${uvRow('termini', frOn() || termini().length > 0, 'Prijavni obrazac', frOn() ? prWhen().replace(/\.$/, '').toLowerCase() : 'rok, krajnji datum, broj studenata i dani po smjeru', btn('uvGo', 'Otvori', { cls: 'sm', data: { t: 'obrazac' } }))}
      ${!isLim() && uvRow('predlozak', true, 'Predložak uputnice', tp?.own ? 'koristi se vaš Word' : 'koristi se ugrađeni', uvPick('predlozak', 'Word', '.docx'))}
    </div>`)}${card('Dodaj ručno', h`<div class="pad acts">${btn('pNew', 'Prijava za praksu', { cls: 'sm', icon: 'cap' })}${uvO() && uvOd() && btn('ocOs', 'Nastavnik', { cls: 'sm', icon: 'people' })}${btn('invNew', 'Kod za poslodavca', { cls: 'sm', icon: 'building' })}</div>`)}</div>
    <div class="stack">${uvO() && uvOcj()}</div></div>
    <div class="two uvg"><div class="stack">${card('Ostalo', h`<div class="rows">${uvRow('dokument', D0 > 0, 'Dokumenti za korisnike', D0 ? `${plural(D0, 'dokument', 'dokumenta', 'dokumenata')}: pravilnici, upute, obrasci` : 'pravilnici, upute, obrasci', h`${uvPick('dokument', 'Dodaj', '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.jpg,.jpeg,.png,.zip')}${btn('go', 'Otvori', { cls: 'sm', data: { to: 'dokumenti' } })}`)}${!isLim() && uvRow('kopija', true, 'Sigurnosna kopija', `računi i stručna praksa${uvO() ? ', bez ocjenjivanja' : ''}`, h`${btn('dbExport', 'Preuzmi', { cls: 'sm', icon: 'download' })}${uvPick('kopija', 'Vrati', '.json,application/json')}`)}</div>`)}</div>
    <div class="stack">${L.length > 0 && card('Zadnji uvozi', h`<div class="rows">${L.map(([at, w, n], i) => h`<div class="row" data-key="ul-${at}-${i}"><span><b>${w}</b><small>${[n, `${fmtDay(at)} ${fmtTime(at)}`].filter(Boolean).join(' · ')}</small></span></div>`)}</div>`)}</div></div>`;
};
ACT.uvRe = () => { S.ui.uvAt = 0; S.ui.uvE = ''; draw(); };
ACT.uvGo = d => { S.ui.pt = d.t; go('praksa'); };
/* isti studenti odmah i na kolegije */
ACT.uvPr = async () => { await uvData(); await ACT.ocPr(); };
/* iz područja ocjenjivanja na zajednički uvoz */
ACT.uvAll = async () => { await areaBack(); go('uvoz'); };
