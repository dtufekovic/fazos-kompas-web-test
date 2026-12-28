'use strict';
/* Tko kasni: podsjetnici jednim dodirom. Zatim zaključivanje semestra: što kome nedostaje, popis za evidenciju i arhiva dnevnika. */

/* ---------- skupine koje čekaju ---------- */
const PODS = {
  dnev: ['Studenti bez zapisa u dnevniku', 'book', 'dnevnik', 'U dnevniku prakse nedostaju zapisi. Upišite odrađene dane i pošaljite ih mentoru.'],
  dopuna: ['Studenti koji nisu dopunili zapis', 'edit', 'dnevnik', 'Mentor je zatražio dopunu zapisa u dnevniku prakse. Dopunite ga i ponovno pošaljite.'],
  mentor: ['Mentori s nepregledanim dnevnicima', 'badge', 'dnevnici', 'Zapisi u dnevnicima studenata čekaju vaš pregled dulje od tjedan dana. Molimo vas da ih pregledate.'],
  dolasci: ['Poslodavci bez upisanih dolazaka', 'building', 'praksa', 'Upišite dolaske studenata na praksu. Bez njih se praksa ne može zaključiti.'],
  anketa: ['Studenti bez ankete o praksi', 'chart', 'praksa', 'Ispunite kratku anketu o praksi. Potrebna je za završetak prakse.'],
  ocjena: ['Poslodavci koji nisu ocijenili studente', 'star', 'praksa', 'Ocijenite studente koji su kod vas završili praksu. Traje oko minutu po studentu.']
};
const empOf = x => all('employers', e => e.approved !== false && (e.partner || e.name) && norm(e.partner || e.name) === norm(x.place)).flatMap(e => empUsers(e.id)).filter(act);
/* { ključ skupine: [{ id: račun, t: što kasni }] }, i popis bez računa */
function kasne() {
  const t = curPrk().filter(x => x.place && x.status !== 'sent'), today = isoDay(), o = Object.fromEntries(Object.keys(PODS).map(k => [k, []])), noAcc = [], sk = new Map(), put1 = (k, id, a) => { const q = o[k].find(z => z.id === id); if (q) q.a.push(a); else o[k].push({ id, a: [a] }); };
  for (const x of t) {
    const i = inOf(x), u = one('users', x.userId), past = datesOf(x).filter(d => d < today), sent = i ? sentLogs(i) : [], ends = !!x.end && x.end < today, D1 = dolOf(x);
    if (!act(u)) { if (x.status !== 'done') noAcc.push(x); }
    else if (x.status !== 'done') {
      const miss = past.length - sent.length, last = sent[0]?.date || x.start; if (past.length && miss > 0 && last <= dayPlus(-5)) put1('dnev', u.id, `upisano ${sent.length} od ${plural(past.length, 'odrađenog dana', 'odrađena dana', 'odrađenih dana')}`);
      const rv = i ? logsOf(i).filter(l => l.status === 'revision' && (l.gradedAt || 0) < now() - 3 * 864e5) : []; if (rv.length) put1('dopuna', u.id, plural(rv.length, 'zapis čeka dopunu', 'zapisa čekaju dopunu', 'zapisa čeka dopunu'));
      if (ankReady(x) && !sDone(x)) put1('anketa', u.id, `praksa kod: ${x.place}`);
    }
    if (i) { const w = logsOf(i).filter(l => l.status === 'sent' && Math.max(l.at || 0, +dayObj(l.date)) < now() - 7 * 864e5).length, m = [i.mentorId, i.holderId].map(id => one('users', id)).find(act); if (w && m) { const q = sk.get(m.id) || { n: 0, s: 0 }; q.n += w; q.s++; sk.set(m.id, q); } }
    if (x.status !== 'done') { const e = empOf(x); if (!D1.ok && past.length > 2 && past.filter(d => D1.days[d] === undefined).length > 2) e.forEach(u => put1('dolasci', u.id, pName(x))); }
    if (ends && !pDone(x)) empOf(x).forEach(u => put1('ocjena', u.id, pName(x)));
  }
  for (const [id, q] of sk) o.mentor.push({ id, a: [`${plural(q.n, 'zapis', 'zapisa', 'zapisa')}, ${plural(q.s, 'student', 'studenta', 'studenata')}`] });
  return { o, noAcc };
}
const zadP = (k, id) => one('podsj', `${k}_${id}`), svjez = (k, id) => (zadP(k, id)?.at || 0) > now() - 3 * 864e5, rOff = () => S.ui.rOff ||= {}, rIds = (k, l) => l.filter(z => !rOff()[`${k}_${z.id}`]).map(z => z.id);
const kasniN = () => { const { o } = kasne(); return new Set(Object.values(o).flat().map(z => z.id)).size; };
function podsView() {
  const { o, noAcc } = kasne(), ks = Object.keys(PODS).filter(k => o[k].length), fresh = ks.reduce((n, k) => n + rIds(k, o[k]).filter(id => !svjez(k, id)).length, 0), mails = [...new Set(noAcc.map(mailOf).filter(Boolean))];
  return h`${ks.length ? h`<div class="note ok" data-key="rall"><span><b>Podsjetite sve jednim dodirom.</b><br>${fresh ? `Podsjetnik dobiva svatko s popisa koga niste podsjetili u zadnja tri dana: ${fresh}.` : 'Svi s popisa podsjećeni su u zadnja tri dana.'}</span>${btn('rAll', 'Podsjeti sve', { cls: 'sm pri', icon: 'send', dis: !fresh })}</div>` : card('', empty('check', 'Nitko ne kasni', 'Dnevnici, dolasci i ankete su uredni za ovaj semestar.'))}
    ${ks.map(k => { const l = o[k], [t, ic, , ] = PODS[k], n = rIds(k, l).length; return h`<details class="card grp" data-key="rg-${k}"><summary>${ico(ic)}<span><b>${t}: ${l.length}</b><small>${l.slice(0, 3).map(z => nameOf(z.id)).join(', ')}${l.length > 3 ? ` i još ${l.length - 3}` : ''}</small></span></summary><div class="rows">${l.map(z => { const p = zadP(k, z.id); return h`<div class="row" data-key="r-${k}-${z.id}"><input type="checkbox" class="pck" id="r-${k}-${z.id}" aria-label="Podsjeti: ${nameOf(z.id)}" ${raw(rOff()[`${k}_${z.id}`] ? '' : 'checked')} data-change="rOne" data-k="${k}" data-id="${z.id}"><span><b>${nameOf(z.id)}</b><small>${z.a.length > 3 ? `${z.a.slice(0, 3).join(', ')} i još ${z.a.length - 3}` : z.a.join(', ')}</small>${p && h`<small>podsjetnik poslan ${fmtDay(p.at)}${p.n > 1 ? `, ukupno ${p.n} puta` : ''}</small>`}</span></div>`; })}</div><div class="pad acts">${btn('rGo', n ? `Podsjeti (${n})` : 'Nitko nije odabran', { cls: 'pri', icon: 'send', dis: !n, data: { k } })}</div></details>`; })}
    ${noAcc.length > 0 && h`<details class="card grp" data-key="rg-acc"><summary>${ico('user')}<span><b>Raspoređeni bez računa: ${noAcc.length}</b><small>podsjetnik ih ne može dobiti u aplikaciji, nego e-mailom ili telefonom</small></span></summary><div class="rows">${noAcc.map(x => h`<div class="row" data-key="rn-${x.id}"><span><b>${pName(x)}</b><small>${x.place}</small>${kontakt(mailOf(x), x.phone)}</span></div>`)}</div><div class="pad acts">${btn('rMail', `Kopiraj adrese (${mails.length})`, { icon: 'copy', dis: !mails.length })}${btn('rTxt', 'Kopiraj tekst poziva', { icon: 'copy' })}</div></details>`}
    <p class="muted">Podsjetnik stiže pod zvonce, a na uređaj odmah ako je osoba uključila obavijesti. Vidi se samo da ga šalje administrator.</p>`;
}
ACT.rOne = (d, el) => { rOff()[`${d.k}_${d.id}`] = !el.checked; draw(); };
ACT.rMail = () => copy([...new Set(kasne().noAcc.map(mailOf).filter(Boolean))].join(', '), 'Adrese su kopirane. Zalijepite ih u polje Bcc.');
ACT.rTxt = () => copy(`Poštovani,\n\nraspoređeni ste na stručnu praksu. Raspored, uputnica i dnevnik prakse nalaze se u aplikaciji FAZOS KOMPAS.\n\nRegistrirajte se na ${location.origin} kao student, istim e-mailom i JMBAG-om kao u prijavi za praksu, i vaša će se prijava povezati sama.\n\nSrdačan pozdrav`, 'Tekst je kopiran.');
const rSend = (k, ids, txt) => http('/rest/v1/rpc/kompas_podsjeti', { body: { k, ids, txt, link: PODS[k][2] } });
ACT.rGo = d => { const l = kasne().o[d.k], ids = rIds(d.k, l); if (!ids.length) return; openModal(() => ({ title: PODS[d.k][0], body: h`<form data-form="rGo" id="rForm" class="stack"><input type="hidden" name="k" value="${d.k}"><p class="lead">Podsjetnik dobiva ${plural(ids.length, 'osoba', 'osobe', 'osoba')}.</p>${field('rT', 'Tekst', PODS[d.k][3], { name: 'txt', area: 4, req: 1, attr: 'maxlength="200"', hint: 'Najviše 200 znakova.' })}</form>`, foot: h`${btn('close', 'Odustani')}<button type="submit" form="rForm" class="btn pri">${ico('send')}Pošalji</button>` })); };
FORM.rGo = async (v, f) => { const n = await rSend(v.k, rIds(v.k, kasne().o[v.k]), v.txt); clean(f); closeModal(); audit(`Podsjetnik, ${PODS[v.k][0].toLowerCase()}: ${n}`, 'Uspješno'); await DB.pull(); toast(`Podsjetnik je poslan: ${plural(n, 'osoba', 'osobe', 'osoba')}.`); };
ACT.rAll = () => {
  const { o } = kasne(), l = Object.keys(PODS).map(k => [k, rIds(k, o[k]).filter(id => !svjez(k, id))]).filter(([, a]) => a.length);
  confirmBox('Podsjetiti sve koji kasne?', l.map(([k, a]) => `${PODS[k][0]}: ${a.length}`).join('. ') + '. Tekst je unaprijed napisan za svaku skupinu.', 'Podsjeti sve', async () => { let n = 0; for (const [k, a] of l) n += await rSend(k, a, PODS[k][3]); audit(`Podsjetnici svima koji kasne: ${n}`, 'Uspješno'); await DB.pull(); toast(`Poslano: ${plural(n, 'podsjetnik', 'podsjetnika', 'podsjetnika')}.`); });
};

/* ================= ZAKLJUČIVANJE SEMESTRA ================= */
const ZK = { dnev: 'Dnevnik je pregledan', dol: 'Dolasci su potvrđeni', fin: 'Završna ocjena mentora', sA: 'Anketa studenta', pA: 'Ocjena poslodavca' };
const zkReq = () => prk().zk || ['dnev', 'dol'];
/* stanje jednog studenta; svaka stavka: [je li gotova, opis] */
function zkOf(x) {
  const i = inOf(x), n = Number(x.days) || 12, s = i ? sentLogs(i) : [], ok = s.filter(l => l.status === 'approved').length, d = dolOf(x), dn = dolN(x), io = i?.final && avgScore(i.final), p = one('odgovori', 'p_' + x.id);
  const c = { dnev: [ok >= n, s.length < n ? `dnevnik ${s.length}/${n}` : `pregledano ${ok}/${n}`], dol: [!!d.ok || dn >= n, `dolasci ${dn}/${n}`], fin: [!!i?.final, 'bez završne ocjene'], sA: [sDone(x), 'bez ankete'], pA: [!!p, 'poslodavac nije ocijenio'] };
  return { x, i, n, s, ok, d, dn, io, p, c, miss: zkReq().filter(k => !c[k][0]) };
}
const zkRows = () => curPrk().filter(x => x.place && x.status !== 'sent').sort((a, b) => pName(a).localeCompare(pName(b), 'hr')).map(zkOf);
const nextTerm = t => { const m = String(t).match(/(zimski|ljetni) semestar (\d{4})/i); if (!m) return ''; return /zimski/i.test(m[1]) ? `ljetni semestar ${m[2]}./${+m[2] + 1}.` : `zimski semestar ${+m[2] + 1}./${+m[2] + 2}.`; };
function zkView() {
  const a = zkRows(), done = a.filter(z => z.x.status === 'done'), rdy = a.filter(z => z.x.status !== 'done' && !z.miss.length), wait = a.filter(z => z.x.status !== 'done' && z.miss.length), f = S.ui.zkF || '', no = curPrk().length - a.length;
  const L = f === 'rdy' ? rdy : f === 'done' ? done : f === 'wait' ? wait : f ? wait.filter(z => z.miss.includes(f)) : a, now1 = curT() === prk().term, nt = nextTerm(prk().term);
  return h`<div class="stats">${stat('check', 'Spremno', rdy.length, 'ispunjeno sve obavezno')}${stat('clock', 'Nešto nedostaje', wait.length, 'razlog je u popisu')}${stat('badge', 'Završeno', done.length, `od ${a.length} raspoređenih`)}${stat('list', 'Bez mjesta', no, 'neraspoređene prijave')}</div>
    <div class="two">${card('Završetak praksi', h`<div class="pad stack"><fieldset><legend>Što je obavezno za završetak</legend><div class="checks">${Object.entries(ZK).map(([k, t]) => h`<label><input type="checkbox" id="zk-${k}" data-change="zkReq" data-k="${k}" ${raw(zkReq().includes(k) ? 'checked' : '')}>${t}</label>`)}</div></fieldset><div class="acts">${btn('zkDone', rdy.length ? `Završi spremne (${rdy.length})` : 'Nema spremnih', { cls: 'pri', icon: 'check', dis: !rdy.length })}${wait.length > 0 && btn('pt', 'Podsjeti one koji kasne', { icon: 'send', data: { t: 'podsjetnici' } })}</div></div>`)}
    ${card('Evidencija', h`<div class="pad stack"><p>Popis sadrži podatke, dane, sate i ocjene svakog studenta. Arhiva sadrži dnevnike u PDF-u, jedan po studentu.</p><div class="acts">${btn('zkXls', 'Popis u Excelu', { icon: 'download', dis: !a.length })}${btn('zkZip', 'Arhiva dnevnika (ZIP)', { icon: 'download', dis: !a.some(z => z.s.length) })}</div>${S.ui.job && h`<p class="note ok"><span>${S.ui.job}</span></p>`}</div>`)}</div>
    ${now1 && card('Novi semestar', h`<div class="pad stack"><p>Trenutačni semestar je <b>${String(prk().term).replace(/\.$/, '')}</b>. Otvaranjem novoga počinju nove prijave i raspored, a sve iz ovoga ostaje spremljeno i dostupno u odabiru semestra.</p><div class="acts">${btn('zkNew', `Otvori ${nt || 'novi semestar'}`, { icon: 'plus' })}</div></div>`)}
    <div class="filters card">${field('zkF', 'Prikaži', f, { opts: [['', `Svi (${a.length})`], ['rdy', `Spremni (${rdy.length})`], ['wait', `Nešto nedostaje (${wait.length})`], ...zkReq().map(k => [k, `Nedostaje: ${ZK[k].toLowerCase()} (${wait.filter(z => z.miss.includes(k)).length})`]), ['done', `Završeni (${done.length})`]], change: 'zkF' })}</div>
    ${card(plural(L.length, 'student', 'studenta', 'studenata'), L.length ? h`<div class="rows">${L.map(z => h`<button type="button" class="row wrap" data-key="zk-${z.x.id}" data-act="pOpen" data-id="${z.x.id}"><span><b>${pName(z.x)}</b><small>${[shortP(z.x.program || ''), z.x.place].filter(Boolean).join(' · ')}</small><small>${[`dnevnik ${z.s.length}/${z.n}`, `odobreno ${z.ok}`, `dolasci ${z.dn}/${z.n}${z.d.ok ? ' (potvrđeno)' : ''}`, z.io && `ocjena mentora ${n1(z.io)}`].filter(Boolean).join(' · ')}</small>${z.x.status !== 'done' && z.miss.length > 0 && h`<small class="bad">Nedostaje: ${z.miss.map(k => z.c[k][1]).join(', ')}</small>`}</span>${z.x.status === 'done' ? chip('Završeno') : z.miss.length ? chip('Nedostaje', 'warn') : chip('Spremno')}</button>`)}</div>` : empty('check', 'Nema studenata u ovom prikazu', ''))}`;
}
ACT.zkF = (d, el) => { S.ui.zkF = el.value; draw(); };
ACT.zkReq = async (d, el) => { const s = new Set(zkReq()); el.checked ? s.add(d.k) : s.delete(d.k); await prkSave({ zk: Object.keys(ZK).filter(k => s.has(k)) }); };
ACT.zkDone = () => ankFinish(zkRows().filter(z => z.x.status !== 'done' && !z.miss.length).map(z => z.x), async l => { await batch(l, async x => { await patch('praksa', x.id, { status: 'done' }); notify(x.userId, 'Vaša stručna praksa je završena.', 'praksa'); }, 'Spremanje'); audit(`Završene prakse: ${l.length}`, 'Uspješno'); toast(`Završeno: ${plural(l.length, 'praksa', 'prakse', 'praksi')}.`); });
const dec = v => v ? n1(v) : '';
ACT.zkXls = async () => { const a = zkRows(), avg = s => { const v = s.filter(l => l.scores).map(l => avgScore(l.scores)); return v.length ? sum(v) / v.length : 0; }; await saveFile(`evidencija-${fileName(curT())}.xlsx`, await xlsx([['Prezime', 'Ime', 'JMBAG', 'Studij', 'Godina', 'Kolegij', 'Poslodavac', 'Lokacija', 'Početak', 'Završetak', 'Broj dana', 'Dana u dnevniku', 'Odobrenih dana', 'Sati u dnevniku', 'Upisano dolazaka', 'Poslodavac potvrdio', 'Prosjek ocjena zapisa', 'Završna ocjena mentora', 'Ocjena poslodavca', 'Anketa studenta', 'Mentor', 'Status', 'Nedostaje'],
  ...a.map(z => [z.x.last, z.x.first, z.x.jmbag, z.x.program, z.x.year, z.x.course, z.x.place, z.x.loc, fmtDay(z.x.start), fmtDay(z.x.end), z.n, z.s.length, z.ok, z.i ? hoursOf(z.i) : 0, z.dn, z.d.ok ? 'da' : 'ne', dec(avg(z.s)), dec(z.io), z.p ? n1(ankAvg(z.p)) : '', sDone(z.x) ? 'da' : 'ne', z.i ? menNm(z.i) : '', PST[z.x.status], z.x.status === 'done' ? '' : z.miss.map(k => z.c[k][1]).join(', ')])])); audit(`Popis za evidenciju: ${curT()}`, 'Uspješno'); };
ACT.zkZip = async () => {
  await loadScript('vendor/jszip.min.js'); const a = zkRows().filter(z => z.s.length), z = new JSZip(), used = {};
  try { for (const [i, q] of a.entries()) { S.ui.job = `Izrađujem PDF: ${i + 1} od ${a.length}`; changed(); await new Promise(r => setTimeout(r)); let n = `${tidy(`${q.x.last} ${q.x.first}`).replace(/[^\p{L}\d .-]/gu, '')}`; used[n] = (used[n] || 0) + 1; if (used[n] > 1) n += ` ${used[n]}`; z.file(`${fileName(shortP(q.x.program || 'ostalo'))}/${n}.pdf`, await (await logDoc(q.i)).blob()); }
    S.ui.job = 'Pakiram ZIP…'; changed(); await saveFile(`dnevnici-${fileName(curT())}.zip`, await z.generateAsync({ type: 'blob', compression: 'DEFLATE' })); } finally { S.ui.job = ''; changed(); }
  audit(`Arhiva dnevnika: ${a.length}`, 'Uspješno');
};
ACT.zkNew = () => { const t = prk().term, nt = nextTerm(t), open = zkRows().filter(z => z.x.status !== 'done').length, m = nt.match(/^(\w+) semestar (.+)$/); openModal(() => ({ title: 'Otvoriti novi semestar?', body: h`<form data-form="zkNew" id="zkForm" class="grid2">${field('znS', 'Semestar', m?.[1] || 'zimski', { name: 'sem', opts: ['zimski', 'ljetni'] })}${field('znG', 'Akademska godina', m?.[2] || '', { name: 'god', req: 1, attr: 'pattern="20[0-9]{2}\\./20[0-9]{2}\\." title="npr. 2026./2027."' })}<p class="wide">Prijave za novi semestar ostaju zatvorene dok ih ne otvorite u kartici Termini i link. Popis poslodavaca, mentori i ishodi se zadržavaju.</p>${open > 0 && h`<p class="note wide"><span><b>${plural(open, 'praksa nije završena', 'prakse nisu završene', 'praksi nije završeno')}.</b> I dalje je možete završiti u starom semestru.</span></p>`}</form>`, foot: h`${btn('close', 'Odustani')}<button type="submit" form="zkForm" class="btn pri">Otvori semestar</button>` })); };
FORM.zkNew = async (v, f) => { const t = `${v.sem} semestar ${v.god}`; if (t === prk().term) fail('Taj je semestar već otvoren.'); await prkSave({ term: t, pub: '', open: false, from: '', until: '' }); clean(f); closeModal(); S.ui.pterm = ''; S.ui.pt = 'termini'; scrollTo(0, 0); audit(`Otvoren novi semestar: ${t}`, 'Uspješno'); go('praksa'); toast(`Otvoren je ${t} Sada postavite termine i prijave.`); };
