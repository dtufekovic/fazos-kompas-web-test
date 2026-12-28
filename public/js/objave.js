'use strict';
/* Obavijesti: administrator javlja što se događa na fakultetu (svima ili odabranoj skupini), a mentor svojim studentima.
   Primatelj dobije zvonce i vidi obavijest u izborniku. Tko se registrira kasnije, vidi sve koje još vrijede. */

const OBK = { dogadaj: ['Događaj', 'calendar'], rok: ['Rok', 'clock'], natjecaj: ['Natječaj', 'star'], praksa: ['Praksa', 'cap'], info: ['Obavijest', 'bell'] };
const obEnd = o => o.until || o.day || isoDay(new Date((o.at || now()) + 60 * 864e5)), obLive = o => obEnd(o) >= isoDay();
const obNew = o => all('notifs', n => n.to === S.uid && n.oid === o.id && !n.read).length > 0;
const obWhen = o => { if (!o.day) return ''; const n = Math.round((dayObj(o.day) - dayObj(isoDay())) / 864e5), t = [o.time, o.end].filter(Boolean).join(' – '); return `${n === 0 ? 'Danas' : n === 1 ? 'Sutra' : `${['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'][dayObj(o.day).getDay()]}, ${fmtDay(o.day)}`}${t ? ` u ${t}` : ''}`; };
const obSort = a => [...a].sort((x, y) => !!y.pin - !!x.pin || (x.day || '9').localeCompare(y.day || '9') || y.at - x.at);
const obMine = () => all('objave', o => o.from !== S.uid && (role() !== 'admin' || o.to?.m));
const obDate = o => o.day ? h`<span class="odt"><b>${dayObj(o.day).getDate()}</b><i>${['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'][dayObj(o.day).getMonth()]}</i></span>` : h`<span class="odt none">${ico(OBK[o.kind]?.[1] || 'bell')}</span>`;
const obRow = o => h`<button type="button" class="row ${obNew(o) ? 'new' : ''}" data-key="ob-${o.id}" data-act="obOpen" data-id="${o.id}">${obDate(o)}<span><b>${o.title}</b><small>${[!o.day && OBK[o.kind]?.[0], obWhen(o), o.place, o.name].filter(Boolean).join(' · ')}</small></span>${o.pin && chip('Važno', 'warn')}</button>`;

/* ---------- što vidi primatelj ---------- */
function obList() {
  const a = obMine(), live = obSort(a.filter(obLive)), old = a.filter(o => !obLive(o)).sort(by('at', -1));
  return h`${live.length ? card('Aktualno', h`<div class="rows">${live.map(obRow)}</div>`) : empty('bell', 'Trenutačno nema novih obavijesti', role() === 'mentor' ? 'Ovdje stižu obavijesti fakulteta.' : 'Kad se na fakultetu nešto događa, vidjet ćete ovdje i pod zvoncem.')}${old.length > 0 && h`<details class="card grp"><summary><span><b>Ranije</b><small>${plural(old.length, 'obavijest', 'obavijesti', 'obavijesti')}</small></span></summary><div class="rows">${old.slice(0, 40).map(obRow)}</div></details>`}`;
}
/* kartica na početnoj: nepročitane i ono što je u iduća tri dana */
function obHome() {
  if (role() === 'admin') return ''; const a = obSort(obMine().filter(o => obLive(o) && (obNew(o) || o.day && o.day >= isoDay() && o.day <= dayPlus(3)))).sort((x, y) => obNew(y) - obNew(x)).slice(0, 3);
  return a.length ? card(role() === 'student' || role() === 'alumni' ? 'Što se događa na fakultetu' : 'Obavijesti fakulteta', h`<div class="rows">${a.map(obRow)}</div>`, { side: btn('go', 'Sve', { cls: 'sm', data: { to: 'objave' } }) }) : '';
}
const obRead = async id => { for (const n of all('notifs', n => n.to === S.uid && n.oid === id && !n.read)) await patch('notifs', n.id, { read: true }); };
ACT.obOpen = d => {
  if (!one('objave', d.id)) fail('Ova obavijest više nije dostupna.');
  openModal(() => {
    const o = one('objave', d.id); if (!o) return null; const e = o.ev && one('events', o.ev);
    return { title: o.title, body: h`<div class="chips">${chip(OBK[o.kind]?.[0] || 'Obavijest', 'soft')}${o.pin && chip('Važno', 'warn')}${!obLive(o) && chip('Prošlo', 'miss')}</div>${o.img && h`<a class="oimg" href="${picUrl(o.img)}" target="_blank" rel="noopener"><img src="${picUrl(o.img)}" alt="Plakat: ${o.title}"></a>`}
      ${(o.day || o.place) && h`<div class="rows flat">${o.day && h`<div class="row">${ico('calendar')}<span><b>${obWhen(o)}</b><small>${o.kind === 'rok' ? 'rok' : 'datum i vrijeme'}</small></span></div>`}${o.place && h`<div class="row">${ico('pin')}<span><b>${o.place}</b><small>mjesto</small></span></div>`}</div>`}
      ${para(o.text)}<p class="muted">${o.name}, ${fmtDay(o.at)}${o.edit ? `, izmijenjeno ${fmtDay(o.edit)}` : ''}</p>`,
      foot: h`${o.day && btn('obIcs', 'U kalendar', { icon: 'calendar', data: { id: o.id } })}${o.pdf && btn('obPdf', 'Otvori PDF', { icon: 'file', data: { id: o.id } })}${o.link && h`<a class="btn ${e ? '' : 'pri'}" href="${o.link}" target="_blank" rel="noopener">${ico('arrow')}Otvori poveznicu</a>`}${e && NAV[role()].includes('dogadaji') && btn('go', 'Prijavi se na događaj', { cls: 'pri', data: { to: 'dogadaji' } })}` };
  });
  obRead(d.id).catch(() => { });
};
ACT.obIcs = d => { const o = one('objave', d.id), min = o.time && o.end ? Math.max(15, (+o.end.slice(0, 2) * 60 + +o.end.slice(3)) - (+o.time.slice(0, 2) * 60 + +o.time.slice(3))) : 60; return saveFile(fileName(o.title) + '.ics', ics(o.id, o.title, o.day, o.time || '09:00', min, o.place, [o.text, o.link].filter(Boolean).join('\n'))); };
ACT.obPdf = async d => { const o = one('objave', d.id), { data } = await api('prilog', { id: d.id }); await saveFile(o.pdfn || `${fileName(o.title)}.pdf`, new Blob([b64out(data)], { type: 'application/pdf' })); };

/* ---------- što vidi onaj tko objavljuje ---------- */
const obStat = () => { if (now() - (S.ui.obT || 0) < 20000) return; S.ui.obT = now(); http('/rest/v1/rpc/kompas_objave_stat', { body: {} }).then(r => { S.ui.obS = r || {}; changed(); }).catch(() => { }); };
const obTo = t => { if (!t) return ''; if (t.m) return t.a ? 'svi studenti na praksi' : t.u?.length ? plural(t.u.length, 'odabrani student', 'odabrana studenta', 'odabranih studenata') : t.p?.length ? `moji studenti: ${t.p.map(shortP).join(', ')}` : 'svi moji studenti'; const n = { student: t.k ? 'studenti na praksi' : 'studenti', alumni: 'alumni', mentor: 'mentori', employer: 'poslodavci', advisor: 'savjetnici' }; return [(t.r || []).map(r => n[r]).join(', '), t.p?.length && t.p.join(', ')].filter(Boolean).join(' · '); };
V.objave = () => {
  if (!['admin', 'mentor'].includes(role())) return obList(); obStat();
  const adm = role() === 'admin', my = all('objave', o => o.from === S.uid || adm && !o.to?.m).sort(by('at', -1)), oth = adm ? all('objave', o => o.to?.m).sort(by('at', -1)) : [], stat1 = o => { const z = S.ui.obS?.[o.id]; return z ? `pročitalo ${z[1]} od ${z[0]}` : 'bez primatelja s računom'; };
  const row = (o, own) => h`<div class="row wrap" data-key="obs-${o.id}">${obDate(o)}<span><button type="button" class="lnk" data-act="obOpen" data-id="${o.id}"><b>${o.title}</b></button><small>${[!own && o.name, obTo(o.to)].filter(Boolean).join(' · ')}</small><small>${[fmtDay(o.at), S.ui.obS && stat1(o), !obLive(o) && 'prošlo'].filter(Boolean).join(' · ')}</small></span><div class="acts">${own && btn('obEdit', 'Uredi', { cls: 'sm', icon: 'edit', data: { id: o.id } })}${btn('obDel', '', { cls: 'sm sq', icon: 'trash', label: `Obriši: ${o.title}`, data: { id: o.id } })}</div></div>`;
  return h`<div class="bar2 end">${btn('obEdit', adm ? 'Nova obavijest' : 'Obavijest mojim studentima', { icon: 'plus', cls: 'pri' })}</div>${card(adm ? 'Obavijesti fakulteta' : 'Vaše obavijesti', my.length ? h`<div class="rows">${my.slice(0, 60).map(o => row(o, true))}</div>` : empty('bell', 'Još niste poslali obavijest', adm ? 'Najavite predavanje, rok ili natječaj. Primatelji ga dobiju pod zvoncem i na početnoj stranici.' : 'Javite studentima konzultacije, rok za dnevnik ili promjenu rasporeda.'))}${oth.length > 0 && card('Obavijesti mentora', h`<div class="rows">${oth.slice(0, 60).map(o => row(o, false))}</div>`)}${!adm && h`<div class="sech"><h2 class="sec">Od fakulteta</h2></div>${obList()}`}`;
};
ACT.obDel = d => { const o = one('objave', d.id); confirmBox('Obrisati obavijest?', `„${o.title}” će nestati svim primateljima, i pod zvoncem.`, 'Obriši', async () => { await http('/rest/v1/rpc/kompas_objava_makni', { body: { i: d.id } }); if (o.pdf) api('prilog', { op: 'del', path: o.pdf }).catch(() => { }); audit(`Obrisana obavijest: ${o.title}`, 'Uspješno'); await DB.pull(true); toast('Obavijest je obrisana.'); }, true); };

/* ---------- pisanje ---------- */
const OBT = {
  admin: [['Predavanje', 'dogadaj', 'Gostujuće predavanje: ', 'Pozivamo vas na predavanje. Gost je …\n\nUlaz je slobodan, prijava nije potrebna.'], ['Rok za prijavu prakse', 'rok', 'Rok za prijavu stručne prakse', 'Prijavu za stručnu praksu pošaljite u KOMPAS-u, u izborniku Stručna praksa. Nakon roka prijave se zatvaraju.'], ['Natječaj', 'natjecaj', 'Otvoren je natječaj: ', 'Tko se može prijaviti: …\nŠto treba priložiti: …\nKome se javiti: …'], ['Radionica', 'dogadaj', 'Radionica: ', 'Što ćete naučiti: …\nBroj mjesta: …\nŠto ponijeti: …']],
  mentor: [['Konzultacije', 'dogadaj', 'Konzultacije o praksi', 'Konzultacije za sve koji su na praksi. Ponesite pitanja o dnevniku i zadacima.'], ['Dnevnik', 'rok', 'Dopunite dnevnik prakse', 'Molim vas da do navedenog datuma upišete sve odrađene dane i pošaljete zapise na pregled.'], ['Promjena', 'info', 'Promjena termina prakse', 'Zbog … praksa se pomiče na …\n\nAko vam novi termin ne odgovara, javite mi se porukom.']]
};
/* mentorovi studenti s računom, za odabir pojedinaca */
const obStu = () => [...new Map(curPrk().filter(x => x.userId && one('users', x.userId)).map(x => [x.userId, x])).values()].sort((a, b) => pName(a).localeCompare(pName(b), 'hr'));
const OBR = [['student', 'Studenti'], ['alumni', 'Alumni'], ['mentor', 'Mentori'], ['employer', 'Poslodavci'], ['advisor', 'Karijerni savjetnici']];
ACT.obEdit = d => {
  const o = one('objave', d.id), adm = role() === 'admin', t = o?.to || (adm ? { r: ['student'], p: [] } : { m: true, p: [], u: [] }), st = adm ? [] : obStu(), ps = adm ? PROGRAMS : [...new Set(curPrk().map(x => x.program).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hr')); S.ui.ob = { n: null, img: o?.img || '', pdf: o?.pdf || '', pdfn: o?.pdfn || '', to: t };
  const ck = (n, l, on) => h`<label><input type="checkbox" id="${n}" name="${n}" ${raw(on ? 'checked' : '')} data-change="obN">${l}</label>`;
  openModal(() => {
    const b = S.ui.ob, all1 = adm ? 0 : curPrk().length;
    return { title: o ? 'Uredi obavijest' : adm ? 'Nova obavijest' : 'Obavijest mojim studentima', body: h`${!o && h`<div class="chips obt">${OBT[adm ? 'admin' : 'mentor'].map(([l], i) => btn('obTpl', l, { cls: 'sm', data: { i } }))}</div>`}<form data-form="objava" id="obForm" class="grid2"><input type="hidden" name="id" value="${o?.id || ''}">
      ${field('obT', 'Naslov', o?.title, { name: 'title', req: 1, wide: 1, attr: 'maxlength="120"' })}${field('obX', 'Tekst', o?.text, { name: 'text', area: 5, wide: 1, attr: 'maxlength="4000"' })}
      ${field('obK', 'Vrsta', o?.kind || 'dogadaj', { name: 'kind', opts: Object.entries(OBK).map(([k, x]) => [k, x[0]]) })}${field('obP', 'Mjesto', o?.place, { name: 'place', ph: 'npr. dvorana 1 ili online', attr: 'maxlength="160"' })}${field('obD', 'Datum', o?.day, { name: 'day', type: 'date' })}${field('obA', 'Početak', o?.time, { name: 'time', type: 'time' })}${field('obE', 'Završetak', o?.end, { name: 'end', type: 'time' })}${field('obU', 'Prikazuj do', o?.until, { name: 'until', type: 'date', hint: 'Prazno: do dana događaja, a bez datuma 60 dana.' })}
      ${field('obL', 'Poveznica', o?.link, { name: 'link', type: 'url', wide: 1, ph: 'https://' })}
      <div class="wide acts">${b.img ? h`<span class="oth"><img src="${b.img.startsWith?.('blob:') ? b.img : picUrl(b.img)}" alt="Plakat"></span>${btn('obX1', 'Ukloni sliku', { cls: 'sm', data: { k: 'img' } })}` : h`<label class="btn">${ico('camera')}Dodaj plakat<input type="file" accept="image/*" data-change="obImg" hidden></label>`}${b.pdf ? h`<span class="chip soft">${b.pdfn || 'PDF'}</span>${btn('obX1', 'Ukloni PDF', { cls: 'sm', data: { k: 'pdf' } })}` : h`<label class="btn">${ico('upload')}Dodaj PDF<input type="file" accept="application/pdf" data-change="obPdfUp" hidden></label>`}</div>
      <fieldset class="wide"><legend>Kome</legend>${adm ? h`<div class="checks">${OBR.map(([k, l]) => ck('r_' + k, l, t.r?.includes(k)))}</div>${toggle('obKp', 'Samo studenti raspoređeni na praksu', !!t.k, { change: 'obN', hint: `Vrijedi za ${prk().term}` })}<details class="obd" ${raw(t.p?.length ? 'open' : '')}><summary>Samo određeni smjerovi</summary><div class="checks">${ps.map((p, i) => ck('p_' + i, p, t.p?.includes(p)))}</div></details>`
        : h`${me().dean && toggle('obKa', 'Svi studenti na praksi', !!t.a, { change: 'obN', hint: 'Kao prodekan možete pisati i studentima drugih mentora.' })}${ps.length > 1 && h`<details class="obd" ${raw(t.p?.length ? 'open' : '')}><summary>Samo određeni studiji</summary><div class="checks">${ps.map((p, i) => ck('p_' + i, shortP(p), t.p?.includes(p)))}</div></details>`}${st.length > 1 && h`<details class="obd" ${raw(t.u?.length ? 'open' : '')}><summary>Samo odabrani studenti</summary><div class="checks">${st.map(x => ck('u_' + x.userId, pName(x), t.u?.includes(x.userId)))}</div></details>`}`}
        <p class="note ok" id="obCnt"><span>${obCnt(b.to, all1)}</span></p></fieldset>
      ${adm && h`<div class="wide">${toggle('obPin', 'Istakni kao važno', !!o?.pin, { hint: 'Stoji na vrhu popisa.' })}</div>`}${o && h`<div class="wide">${toggle('obAg', 'Ponovno obavijesti primatelje', false, { hint: 'Dobit će zvonce s oznakom „Izmjena”.' })}</div>`}</form>`,
      foot: h`${btn('close', 'Odustani')}<button type="submit" form="obForm" class="btn pri">${o ? 'Spremi' : 'Objavi'}</button>` };
  }, { wide: true, onclose: () => { S.ui.ob = null; } });
};
/* koliko ljudi prima, prije slanja */
const obFor = (u, t) => act(u) && u.id !== S.uid && (t.m ? u.role === 'student' && (!t.u?.length || t.u.includes(u.id)) && curPrk().some(x => x.userId === u.id && (!t.p?.length || t.p.includes(x.program))) : t.r?.includes(u.role) && (!isCand(u) || !t.p?.length || t.p.includes(u.program)) && (u.role !== 'student' || !t.k || all('praksa', x => x.userId === u.id && x.term === prk().term && x.place && x.status !== 'sent').length > 0));
const obCnt = (t, n) => { const k = all('users', u => obFor(u, t)).length; return h`<b>Prima ${plural(k, 'osoba', 'osobe', 'osoba')}.</b>${n > k && !t.u?.length && !t.p?.length ? ` Od ${plural(n, 'studenta', 'studenta', 'studenata')} na praksi račun ${k === 1 ? 'ima' : 'imaju'} ${k}. Ostali će je vidjeti kad se registriraju.` : ' Tko se registrira poslije, vidi je dok vrijedi.'}`; };
const obVals = f => { const v = vals(f), on = k => Object.keys(v).filter(x => x.startsWith(k) && v[x]).map(x => x.slice(k.length)), ps = role() === 'admin' ? PROGRAMS : [...new Set(curPrk().map(x => x.program).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'hr')), p = on('p_').map(i => ps[+i]), g = id => !!f.querySelector('#' + id)?.checked; return role() === 'admin' ? { r: on('r_'), p, k: g('obKp') } : { m: true, p, u: on('u_'), a: g('obKa') }; };
ACT.obN = (d, el) => { if (!S.ui.ob) return; S.ui.ob.to = obVals($('#obForm')); drawModal(); };
ACT.obTpl = d => { const [, k, t, x] = OBT[role() === 'admin' ? 'admin' : 'mentor'][d.i]; setF('obK', k); setF('obT', t); setF('obX', x); $('#obT').focus(); };
ACT.obImg = (d, el) => { const f = el.files[0]; if (!f) return; if (!/^image\//.test(f.type)) fail('Plakat mora biti slika.'); S.ui.ob.imgF = f; S.ui.ob.img = URL.createObjectURL(f); drawModal(); };
ACT.obPdfUp = (d, el) => { const f = el.files[0]; if (!f) return; if (f.type !== 'application/pdf' || f.size > 4e6) fail('Prilog mora biti PDF do 4 MB.'); S.ui.ob.pdfF = f; S.ui.ob.pdf = 'novi'; S.ui.ob.pdfn = f.name.slice(-120); drawModal(); };
ACT.obX1 = d => { const b = S.ui.ob; b[d.k] = ''; b[d.k + 'F'] = null; if (d.k === 'pdf') b.pdfn = ''; drawModal(); };
FORM.objava = async (v, f) => {
  const b = S.ui.ob, o = one('objave', v.id), to = obVals(f), again = !!f.querySelector('#obAg')?.checked, pin = !!f.querySelector('#obPin')?.checked;
  if (!to.m && !to.r.length) fail('Odaberite kome šaljete obavijest.'); if (v.end && !v.time) fail('Upišite i početak.'); if (v.time && !v.day) fail('Uz vrijeme upišite i datum.'); if (v.end && v.end <= v.time) fail('Završetak mora biti nakon početka.'); if (v.until && v.until < isoDay()) fail('Datum „Prikazuj do” je prošao.');
  if (v.day && v.day < isoDay() && !o) fail('Datum je u prošlosti.'); if (v.link && !/^https?:\/\//.test(v.link)) fail('Poveznica mora početi s https://');
  const img = b.imgF ? await upload(b.imgF) : b.img, pdf = b.pdfF ? (await api('prilog', { op: 'save', data: b64in(await b.pdfF.arrayBuffer()) })).path : b.pdf, id = o?.id || rid('ob');
  const n = { title: v.title, text: v.text, kind: v.kind, day: v.day, time: v.time, end: v.end, place: v.place, link: v.link, until: v.until, img, pdf, pdfn: b.pdfn, ev: o?.ev || '', pin, to };
  await obPut(id, n, o, again); if (o?.pdf && o.pdf !== pdf) api('prilog', { op: 'del', path: o.pdf }).catch(() => { }); clean(f); closeModal(); 
};
async function obPut(id, n, o, again) {
  /* cijeli zapis, a ne dopuna, da se popis primatelja zamijeni */
  await put('objave', id, { ...(o ? strip(o) : { at: now(), from: S.uid, name: me().name }), ...n }); const k = await http('/rest/v1/rpc/kompas_objavi', { body: { i: id, again: !!(o && again) } });
  audit(`${o ? 'Izmijenjena' : 'Poslana'} obavijest: ${n.title} (${k})`, 'Uspješno'); S.ui.obT = 0; await DB.pull(true); toast(o && !k ? 'Obavijest je spremljena.' : `${o ? 'Obavijest je spremljena' : 'Obavijest je objavljena'}. Zvonce je dobilo: ${k}.`); return k;
}
/* najava događaja iz modula Speed Dating */
const obFromEvent = (id, v, agenda) => obPut('ob-' + id, { title: v.title, text: v.desc, kind: 'dogadaj', day: v.date, time: agenda[0]?.t || '', end: '', place: v.place, link: '', until: '', img: '', pdf: '', pdfn: '', ev: id, pin: false, to: { r: ['student', 'alumni'], p: [], k: false } }, one('objave', 'ob-' + id), true);
