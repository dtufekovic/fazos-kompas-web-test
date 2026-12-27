'use strict';
/* Preporuke. Koordinator (administrator) piše svoju i odobrava one koje pošalju mentori i alumni.
   Student vidi odobrene i može ih sakriti, a poslodavac ih vidi uz profil kandidata koji mu je otvoren.
   Zahtjev poslodavca ili studenta je isti zapis (status „asked”) koji koordinator pretvori u preporuku. */

const REC_K = 'koordinator stručne prakse';
const recWho = r => r.name || nameOf(r.from);
const recT = r => r.title || ({ admin: REC_K, mentor: 'mentor', alumni: 'alumni FAZOS-a' })[one('users', r.from)?.role] || '';
const recsOf = (uid, eid) => all('recs', r => r.to === uid && r.status === 'approved' && (!eid || (!r.hide && (!r.employerId || r.employerId === eid)))).sort((a, b) => (b.kind === 'k') - (a.kind === 'k') || b.at - a.at);
const recTag = l => l.some(r => r.kind === 'k') ? 'Preporuka koordinatora' : l.length ? 'Preporuka mentora' : '';
const recOpen = u => !!u && consent(u, 'employers') && !u.shield && u.open !== false;
const recQ = (r, foot) => h`<figure class="rq" data-key="rq-${r.id}"><blockquote>${para(r.text)}</blockquote><figcaption>${ico('star')}<span><b>${recWho(r)}</b><small>${[recT(r), r.position && `za: ${r.position}`, fmtDay(r.at)].filter(Boolean).join(' · ')}</small></span></figcaption>${foot}</figure>`;
const askBy = r => r.employerId ? empName(r.employerId) : 'student';

/* ---------- student i alumni ---------- */
function recMine() {
  const u = me(); if (!act(u)) return '';
  const l = recsOf(u.id), asks = all('recs', r => r.to === u.id && r.status === 'asked' && r.employerId), my = one('recs', `ask__${u.id}`), x = internOf(u.id), m = x?.mentorId;
  return card('Preporuke', h`<div class="pad stack">${l.map(r => recQ(r, toggle('rh-' + r.id, 'Vidljivo poslodavcima', !r.hide, { change: 'recHide', data: { id: r.id }, hint: r.employerId ? `Vidi je samo ${empName(r.employerId)}.` : recOpen(u) ? 'Vide je poslodavci koji otvore vaš profil.' : 'Profil vam je skriven, pa je vide samo tvrtke kojima se prijavite.' })))}
    ${!l.length && h`<p>Još nemate preporuku. Kad je koordinator ili mentor napiše, vidjet ćete je ovdje, a poslodavci uz vaš profil.</p>`}
    ${asks.map(r => h`<p class="note ok" data-key="ra-${r.id}"><span>${empName(r.employerId)} traži preporuku koordinatora o vama, ${fmtDay(r.at)}</span></p>`)}
    <div class="acts">${!l.some(r => r.kind === 'k') && btn('recAskMe', my?.status === 'asked' ? 'Zahtjev je kod koordinatora' : 'Zatraži od koordinatora', { cls: 'sm', icon: 'send', dis: my?.status === 'asked' })}${m && !l.some(r => r.from === m) && btn('askRec', 'Zatraži od mentora', { cls: 'sm', icon: 'chat', data: { id: m, p: 1 } })}</div></div>`);
}
ACT.recHide = async (d, el) => { await patch('recs', d.id, { hide: !el.checked }); toast(el.checked ? 'Poslodavci vide preporuku.' : 'Preporuka je skrivena od poslodavaca.'); };
ACT.recAskMe = async () => { await put('recs', `ask__${S.uid}`, { to: S.uid, by: S.uid, employerId: '', status: 'asked', at: now() }); notifyRole('admin', `${me().name} traži vašu preporuku`, 'praksa'); toast('Zahtjev je poslan koordinatoru.'); };
ACT.askRec = async d => { await say(d.id, d.p ? 'Molim vas preporuku na temelju moje stručne prakse. Možete je napisati uz završnu evaluaciju u Dnevnicima studenata ili pod Prakse i mentorstva.' : 'Molim vas preporuku na temelju našeg mentorstva. Možete je napisati pod Prakse i mentorstva.'); toast('Zamolba je poslana u poruci.'); };

/* ---------- mentor i alumni ---------- */
const RST = { pending: 'Čeka odobrenje', approved: 'Odobreno', rejected: 'Odbijeno' };
const recForm = () => {
  const my = new Set(all('internships', isMine).map(i => i.userId)), c = all('users', x => isCand(x) && act(x) && x.id !== S.uid && (consent(x, 'mentor') || my.has(x.id))).sort(by('name'));
  return card('Preporučite studenta ili alumnija', c.length ? h`<form data-form="rec" class="grid2 pad">${field('rcTo', 'Kandidat', S.p.rec || '', { name: 'to', opts: c.map(x => [x.id, `${x.name} · ${x.program}`]) })}${field('rcPos', 'Pozicija', '', { name: 'position', req: 1, ph: 'npr. Junior analitičar' })}${field('rcEmp', 'Poslodavac', '', { name: 'employerId', opts: [['', 'Svi partnerski poslodavci'], ...all('employers').map(e => [e.id, e.name])], wide: 1 })}${field('rcTxt', 'Obrazloženje', '', { name: 'text', area: 4, req: 1, wide: 1, hint: 'Kad je koordinator odobri, vide je student i poslodavci uz njegov profil.' })}<div class="wide">${btn('', 'Pošalji na odobrenje', { cls: 'pri', type: 'submit', icon: 'send' })}</div></form>` : h`<p class="pad muted">Još nema kandidata koje možete preporučiti.</p>`);
};
const recGiven = () => { const a = all('recs', r => r.from === S.uid).sort(by('at', -1)); return a.length > 0 && card('Preporuke koje ste napisali', h`<div class="rows">${a.map(r => h`<div class="row wrap" data-key="${r.id}">${ico('star')}<span><b>${nameOf(r.to)}</b><small>${[r.position, r.employerId && empName(r.employerId), fmtDay(r.at)].filter(Boolean).join(' · ')}</small><small>${r.text}</small></span>${chip(RST[r.status], r.status === 'pending' ? 'warn' : r.status === 'rejected' ? 'miss' : '')}</div>`)}</div>`); };
const recSend = async v => { await add('recs', { to: v.to, position: v.position || '', employerId: v.employerId || '', text: v.text, from: S.uid, status: 'pending', at: now() }); notifyRole('admin', `Preporuka čeka odobrenje: ${nameOf(v.to)}`, 'sustav'); };
FORM.rec = async (v, f) => { if (!v.to) fail('Odaberite kandidata.'); await recSend(v); f.reset(); clean(f); toast('Preporuka je poslana koordinatoru na odobrenje.'); };
/* uz završnu evaluaciju prakse */
const recPub = x => { const r = all('recs', r => r.from === S.uid && r.to === x.userId).sort(by('at', -1))[0]; return r ? h`<p class="muted">Preporuka za poslodavce: ${RST[r.status].toLowerCase()}.</p>` : h`<label class="ck"><input type="checkbox" name="pub" id="fiPub"><span>Neka je vide i poslodavci, kad je koordinator odobri</span></label>`; };

/* ---------- poslodavac, uz profil kandidata ---------- */
const recBlock = (u, eid) => {
  const l = recsOf(u.id, eid), a = eid && one('recs', `ask_${eid}_${u.id}`);
  return h`<h4>Preporuke fakulteta</h4>${l.map(r => recQ(r))}${!l.length && h`<p class="muted">Još nema preporuke.</p>`}${eid && !l.some(r => r.kind === 'k') && (a?.status === 'asked' ? h`<p class="note ok"><span>Preporuka koordinatora zatražena je ${fmtDay(a.at)} Javit ćemo vam kad stigne.</span></p>` : a?.status === 'rejected' ? h`<p class="muted">Koordinator trenutačno ne može dati preporuku za ovu osobu.</p>` : myEmp()?.approved !== false && btn('recAskE', 'Zatraži preporuku koordinatora', { icon: 'star', data: { id: u.id } }))}${role() === 'admin' && btn('recNew', 'Napiši preporuku', { icon: 'edit', data: { to: u.id } })}`;
};
ACT.recAskE = d => openModal(() => ({ title: `Preporuka koordinatora: ${nameOf(d.id)}`, body: h`<form data-form="recAskE" id="raF" class="stack"><input type="hidden" name="to" value="${d.id}"><p class="lead">Koordinator stručne prakse napisat će vam što fakultet može reći o ovoj osobi.</p>${field('raQ', 'Što vas zanima? (neobavezno)', '', { name: 'q', area: 3, attr: 'maxlength="500"', ph: 'npr. samostalnost, rad na terenu, točnost' })}<p class="muted">Kandidat će vidjeti da ste zatražili preporuku.</p></form>`, foot: h`<button type="submit" form="raF" class="btn pri">Pošalji zahtjev</button>` }));
FORM.recAskE = async v => { const e = myEmp(); await put('recs', `ask_${e.id}_${v.to}`, { to: v.to, by: S.uid, employerId: e.id, q: v.q || '', status: 'asked', at: now() }); notifyRole('admin', `${e.name} traži preporuku: ${nameOf(v.to)}`, 'praksa'); notify(v.to, `${e.name} traži preporuku koordinatora o vama`, 'passport'); closeModal(); toast('Zahtjev je poslan koordinatoru.'); };
const recTop = () => { const eid = me().employerId, a = pool().map(u => ({ u, l: recsOf(u.id, eid) })).filter(x => x.l.length).sort((x, y) => y.l[0].at - x.l[0].at).slice(0, 5); return a.length > 0 && card('Fakultet preporučuje', h`<div class="rows">${a.map(({ u, l }) => h`<button type="button" class="row wrap" data-key="rt-${u.id}" data-act="cand" data-id="${u.id}">${avatar(u)}<span><b>${u.name}</b><small>${u.program} · ${u.year}</small></span>${chip(recTag(l))}</button>`)}</div>`); };

/* ---------- koordinator ---------- */
const recAsks = () => all('recs', r => r.status === 'asked' && one('users', r.to)).sort(by('at', -1));
const recAskCard = () => { const a = recAsks(); return a.length > 0 && card('Traže vašu preporuku', h`<div class="rows">${a.map(r => h`<div class="row wrap" data-key="${r.id}">${avatar(one('users', r.to))}<span><b>${nameOf(r.to)}</b><small>${r.employerId ? `traži: ${empName(r.employerId)}` : 'traži student'} · ${fmtDay(r.at)}</small>${r.q && h`<small>„${r.q}”</small>`}</span><div class="acts">${btn('recNew', 'Napiši', { cls: 'sm pri', data: { id: r.id } })}${btn('recNo', 'Odbij', { cls: 'sm', data: { id: r.id } })}</div></div>`)}</div>`); };
const recVis = r => { const u = one('users', r.to); return r.hide ? ['Student ju je sakrio', 'miss'] : !recOpen(u) ? ['Vide je samo tvrtke kojima se prijavi', 'miss'] : [r.employerId ? `Vidi je: ${empName(r.employerId)}` : 'Vide je svi poslodavci', '']; };
function recAdmin() {
  const pen = all('recs', r => r.status === 'pending').sort(by('at', -1)), l = all('recs', r => r.status === 'approved').sort(by('at', -1));
  return h`${recAskCard()}${pen.length > 0 && card('Preporuke mentora čekaju odobrenje', h`<div class="rows">${pen.map(r => h`<div class="row wrap" data-key="${r.id}"><span><b>${nameOf(r.to)}${r.position ? ` · ${r.position}` : ''}</b><small>${[recWho(r), recT(r)].filter(Boolean).join(', ')}</small><small>${r.text}</small></span>${okNo('recs', r.id)}</div>`)}</div>`)}
    <div class="acts">${btn('recNew', 'Napiši preporuku', { cls: 'pri', icon: 'edit' })}</div>
    ${card(l.length ? plural(l.length, 'preporuka', 'preporuke', 'preporuka') : 'Preporuke', l.length ? h`<div class="rows">${l.map(r => h`<div class="row wrap" data-key="${r.id}">${avatar(one('users', r.to) || { name: '?' })}<span><b>${nameOf(r.to)}</b><small>${[recWho(r), recT(r), fmtDay(r.at)].filter(Boolean).join(' · ')}</small><small>${r.text}</small></span>${chip(...recVis(r))}<div class="acts">${r.kind === 'k' && btn('recNew', 'Uredi', { cls: 'sm', data: { id: r.id } })}${btn('recDel', '', { cls: 'sm sq', icon: 'trash', label: `Povuci preporuku: ${nameOf(r.to)}`, data: { id: r.id } })}</div></div>`)}</div>` : empty('star', 'Još nema preporuka', 'Vašu preporuku student vidi odmah, a poslodavci uz njegov profil.'))}`;
}
/* prijedlog se slaže samo iz podataka u aplikaciji; mišljenje upisuje koordinator */
function recDraft(u) {
  const x = internOf(u.id), p = all('praksa', q => q.userId === u.id && q.place).sort(by('at', -1))[0], place = x?.place || p?.place, prog = u.program ? ` (${u.program})` : '', hrs = x ? hoursOf(x, true) : 0, avg = x?.final ? avgScore(x.final) : 0;
  const pr = place && [`Stručna praksa: ${[place, x?.city || p?.loc].filter(Boolean).join(', ')}${x?.start || p?.start ? `, početak ${fmtDay(x?.start || p.start)}` : ''}`.replace(/\.$/, '') + '.', hrs > 0 && `Mentor je odobrio ${hrs} od ${x.total} sati${avg ? `, uz prosječnu ocjenu ${avg.toFixed(1).replace('.', ',')} od 5` : ''}.`].filter(Boolean).join(' ');
  return [`${u.name} ${u.role === 'alumni' ? 'ima završen studij na Fakultetu agrobiotehničkih znanosti Osijek' : 'studira na Fakultetu agrobiotehničkih znanosti Osijek'}${prog}.`, pr, '[Upišite što ste primijetili: odgovornost, stručno znanje, odnos prema radu i ljudima.]', 'Rado dajem preporuku za rad u struci.'].filter(Boolean).join('\n\n');
}
ACT.recDraft = () => { const u = one('users', $('#rkTo').value), e = $('#rkTxt'), go1 = () => setF('rkTxt', recDraft(u)); if (!u) fail('Odaberite kandidata.'); if (e.value.trim() && !/^\S[\s\S]*\[Upišite/.test(e.value) && !confirm('Zamijeniti tekst koji ste upisali?')) return; go1(); };
ACT.recNew = d => openModal(() => {
  const r = one('recs', d.id), to = r?.to || d.to || '', c = all('users', x => isCand(x) && act(x)).sort(by('name')), last = all('recs', q => q.from === S.uid && q.title).sort(by('at', -1))[0], ap = r?.employerId && all('applications', a => a.userId === to && a.employerId === r.employerId && !a.withdrawn).sort(by('at', -1))[0];
  if (!c.length) return { title: 'Nova preporuka', body: empty('people', 'Još nema registriranih studenata', 'Preporuka se veže uz račun studenta u KOMPAS-u.') };
  return { title: to ? `Preporuka: ${nameOf(to)}` : 'Nova preporuka', body: h`${r?.q && h`<p class="note ok"><span><b>${empName(r.employerId)} pita:</b><br>${r.q}</span></p>`}<form data-form="recK" id="rkF" class="grid2"><input type="hidden" name="id" value="${r?.id || ''}">${to ? h`<input type="hidden" name="to" id="rkTo" value="${to}">` : field('rkTo', 'Student ili alumni', '', { name: 'to', opts: [['', 'Odaberite'], ...c.map(x => [x.id, `${x.name} · ${x.program}`])], wide: 1, req: 1 })}${field('rkTxt', 'Preporuka', r?.text, { name: 'text', area: 9, wide: 1, req: 1, attr: 'maxlength="3000"' })}<div class="wide acts">${btn('recDraft', 'Predloži tekst', { cls: 'sm', icon: 'edit' })}</div>${field('rkE', 'Vide je', r?.employerId, { name: 'employerId', opts: [['', 'Svi poslodavci'], ...all('employers', e => e.approved !== false || e.id === r?.employerId).sort(by('name')).map(e => [e.id, `Samo ${e.name}`])] })}${field('rkP', 'Za radno mjesto (neobavezno)', r?.position || one('jobs', ap?.jobId)?.title, { name: 'position' })}${field('rkT', 'Potpis uz vaše ime', r?.title || last?.title || REC_K, { name: 'title', wide: 1, req: 1, hint: `Prikazuje se: ${me().name}, ${r?.title || last?.title || REC_K}` })}</form>`, foot: h`<button type="submit" form="rkF" class="btn pri">${r?.status === 'approved' ? 'Spremi' : 'Objavi preporuku'}</button>` };
}, { wide: true });
FORM.recK = async (v, f) => {
  if (!v.to) fail('Odaberite kandidata.'); if (/\[[^\]]*\]/.test(v.text)) fail('Zamijenite tekst u uglatim zagradama svojim mišljenjem.'); if (v.text.trim().length < 20) fail('Napišite barem jednu rečenicu.');
  const r = one('recs', v.id), old = r?.status === 'approved', u = one('users', v.to), o = { from: S.uid, to: v.to, kind: 'k', name: me().name, title: v.title, position: v.position || '', employerId: v.employerId || '', text: v.text.trim(), status: 'approved', at: old ? r.at : now() };
  if (r) await patch('recs', r.id, o); else await add('recs', o);
  if (!old) {
    notify(v.to, `Nova preporuka: ${o.name}, ${o.title}`, 'passport');
    for (const e of new Set([r?.employerId || o.employerId, ...(o.employerId ? [] : all('applications', a => a.userId === v.to && !a.withdrawn).map(a => a.employerId))].filter(Boolean))) notifyEmp(e, `Stigla je preporuka koordinatora: ${u.name}`, 'radar');
    audit(`Preporuka koordinatora: ${u.name}`, 'Uspješno');
  }
  clean(f); closeModal(); toast(old ? 'Preporuka je spremljena.' : recOpen(u) ? 'Preporuku vide student i poslodavci.' : 'Preporuku vidi student. Poslodavci je vide tek kad im se prijavi, jer mu je profil skriven.');
};
ACT.recNo = d => { const r = one('recs', d.id); confirmBox('Odbiti zahtjev?', `${askBy(r) === 'student' ? 'Student' : askBy(r)} će dobiti obavijest da trenutačno ne možete dati preporuku.`, 'Odbij', async () => { await patch('recs', r.id, { status: 'rejected' }); const t = `Koordinator trenutačno ne može dati preporuku${r.employerId ? `: ${nameOf(r.to)}` : ''}`; if (r.employerId) notifyEmp(r.employerId, t, 'radar'); else notify(r.to, t, 'passport'); toast('Zahtjev je odbijen.'); }); };
ACT.recDel = d => { const r = one('recs', d.id); confirmBox('Povući preporuku?', `Student i poslodavci više neće vidjeti preporuku za: ${nameOf(r.to)}. Ovo se ne može vratiti.`, 'Povuci', async () => { await del('recs', r.id); audit(`Povučena preporuka: ${nameOf(r.to)}`, 'Uspješno'); toast('Preporuka je povučena.'); }, true); };
