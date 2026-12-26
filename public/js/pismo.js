'use strict';
/* Motivacijsko pismo: nacrt nastaje iz životopisa i oglasa, korisnik ga dotjera, provjeri i preuzme ili pošalje uz prijavu.
   Pisma su osobni zapisi (zbirka privatno) i vidi ih samo vlasnik. Poslodavac dobiva pismo tek uz prijavu. */

const letters = () => all('privatno', x => x.kind === 'letter' && x.userId === S.uid).sort(by('at', -1));
const letterOf = j => (a => a.find(x => x.lang === 'hr') || a[0])(letters().filter(x => x.job === j && x.text && x.chk !== false));
const planDoc = () => one('privatno', `plan_${S.uid}`);
const dot = t => { t = String(t || '').trim(); return t && !/[.!?…\]]$/.test(t) ? t + '.' : t; };
const FAKN = 'Fakultet agrobiotehničkih znanosti Osijek';
/* stalne rečenice po jezicima; činjenice dolaze iz životopisa i profila */
const LT = {
  hr: {
    hi: 'Poštovani,', bye: 'Srdačan pozdrav,', subj: t => `Prijava na oglas „${t}”`, open: (t, w) => `prijavljujem se na oglas „${t}”${w ? ` (${w})` : ''}.`,
    edu: ({ stu, d, n, pr }) => { const f = `Fakultetu agrobiotehničkih znanosti Osijek${pr ? `, smjer ${pr}` : ''}`; return stu && d === 'bacc' ? `Imam završen preddiplomski studij na ${f}, a sada sam na ${n || '[godina]'}. godini diplomskog studija.` : stu && !d ? `Studiram na ${f}${n ? `, ${n}. godina preddiplomskog studija` : ''}.` : `Imam završen ${d === 'mag' ? 'diplomski' : d === 'bacc' ? 'preddiplomski' : '[preddiplomski ili diplomski]'} studij na ${f}.`; },
    exp: e => `Najvažnije iskustvo za ovu prijavu: ${e}.`, duty: a => `Zadaci i rezultati: ${a}.`, prk: (p, h) => `Na stručnoj praksi (${p}) imam ${h} odobrenih sati.`, noExp: '[Opišite jednu situaciju s prakse, studija ili gospodarstva koja vas preporučuje.]',
    hit: a => `Od vještina koje tražite već koristim: ${a}.`, own: a => `Vještine koje svakodnevno koristim: ${a}.`, learn: a => `Trenutačno učim: ${a}.`, why: '[Zašto baš ovaj poslodavac? Jedan konkretan razlog.]',
    from: (d, l) => `Mogu početi ${d ? `od ${d}` : 'odmah'}${l ? `, ${l}` : ''}.`, load: { 'Puno radno vrijeme': 'u punom radnom vremenu', 'Skraćeno radno vrijeme': 'u skraćenom radnom vremenu', 'Uz studij': 'uz studij' }, end: 'Rado ću se predstaviti na razgovoru i odgovoriti na vaša pitanja.', and: 'i'
  },
  en: {
    hi: 'Dear Sir or Madam,', bye: 'Yours faithfully,', n: { Praksa: 'the placement', Stipendija: 'the scholarship', 'Projektni zadatak': 'the project assignment' }, subj: (t, k) => `Application for ${LT.en.n[k] || 'the position'} “${t}”`, open: (t, w, k) => `I am writing to apply for ${LT.en.n[k] || 'the position'} “${t}”${w ? ` (${w})` : ''}.`,
    edu: ({ stu, d, n, pr }) => { const f = `the Faculty of Agrobiotechnical Sciences Osijek, Croatia${pr ? ` (field of study: ${pr})` : ''}`, o = ['', '1st', '2nd', '3rd'][n]; return stu && d === 'bacc' ? `I have completed my undergraduate studies at ${f}, and I am currently in the ${o || '[year]'} year of graduate studies.` : stu && !d ? `I am ${o ? `a ${o}-year undergraduate` : 'an undergraduate'} student at ${f}.` : `I have completed my ${d === 'mag' ? 'graduate' : d === 'bacc' ? 'undergraduate' : '[undergraduate or graduate]'} studies at ${f}.`; },
    exp: e => `My most relevant experience: ${e}.`, duty: a => `Responsibilities and results: ${a}.`, prk: (p, h) => `During my professional placement (${p}) I have completed ${h} approved hours.`, noExp: '[Describe one situation that shows you are a good fit.]',
    hit: a => `Skills from your advertisement that I already use: ${a}.`, own: a => `Skills I use regularly: ${a}.`, learn: a => `I am currently learning: ${a}.`, why: '[Why this employer? One concrete reason.]',
    from: (d, l) => `I can start ${d ? `on ${d}` : 'immediately'}${l ? `, ${l}` : ''}.`, load: { 'Puno radno vrijeme': 'full-time', 'Skraćeno radno vrijeme': 'part-time', 'Uz studij': 'alongside my studies' }, end: 'I would welcome the opportunity to discuss my application with you in an interview.', and: 'and'
  },
  de: {
    hi: 'Sehr geehrte Damen und Herren,', bye: 'Mit freundlichen Grüßen', n: { Praksa: 'das Praktikum', Stipendija: 'das Stipendium', 'Projektni zadatak': 'die Projektaufgabe' }, subj: (t, k) => `Bewerbung um ${LT.de.n[k] || 'die Stelle'} „${t}“`, open: (t, w, k) => `hiermit bewerbe ich mich um ${LT.de.n[k] || 'die Stelle'} „${t}“${w ? ` (${w})` : ''}.`,
    edu: ({ stu, d, n, pr }) => { const f = `an der Fakultät für Agrobiotechnische Wissenschaften Osijek, Kroatien${pr ? ` (Studienrichtung: ${pr})` : ''}`; return stu && d === 'bacc' ? `Ich habe das Bachelorstudium ${f} abgeschlossen und bin derzeit im ${n || '[Jahr]'}. Jahr des Masterstudiums.` : stu && !d ? `Ich studiere ${f}${n ? ` und bin im ${n}. Jahr des Bachelorstudiums` : ''}.` : `Ich habe das ${d === 'mag' ? 'Masterstudium' : d === 'bacc' ? 'Bachelorstudium' : '[Bachelor- oder Masterstudium]'} ${f} abgeschlossen.`; },
    exp: e => `Meine wichtigste Erfahrung für diese Bewerbung: ${e}.`, duty: a => `Aufgaben und Ergebnisse: ${a}.`, prk: (p, h) => `In meinem Fachpraktikum (${p}) habe ich ${h} bestätigte Stunden absolviert.`, noExp: '[Beschreiben Sie eine Situation, die Ihre Eignung zeigt.]',
    hit: a => `Von den gewünschten Kenntnissen bringe ich bereits mit: ${a}.`, own: a => `Kenntnisse, die ich regelmäßig einsetze: ${a}.`, learn: a => `Derzeit lerne ich: ${a}.`, why: '[Warum dieser Arbeitgeber? Ein konkreter Grund.]',
    from: (d, l) => `Ich kann ${d ? `ab dem ${d}` : 'sofort'}${l ? ` ${l}` : ''} beginnen.`, load: { 'Puno radno vrijeme': 'in Vollzeit', 'Skraćeno radno vrijeme': 'in Teilzeit', 'Uz studij': 'neben dem Studium' }, end: 'Über eine Einladung zu einem persönlichen Gespräch freue ich mich.', and: 'und'
  }
};
/* vještina usred rečenice: malo početno slovo, osim imena programa, kratica, jezika i njemačkih imenica */
const ltLow = (s, l) => l === 'de' || /^\p{Lu}[\p{Lu}\d]/u.test(s) || isSame(s.split(/[\s-]/)[0]) || l === 'en' && /^(I|English|German|Italian|French|Spanish|Hungarian|Slovene|Slovenian|Croatian|Serbian|Russian|European|Croatia)\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const LTGAP = { en: '[Upišite na engleskom: ', de: '[Upišite na njemačkom: ' };
/* prijevod činjenice iz životopisa: samo rječnik ili ono što je korisnik potvrdio */
const ltT = (u, l, k, t) => { if (l === 'hr' || !t) return t || ''; const r = trOne(k, t, l, trStore(u, l)); return r.st === 'dict' || r.st === 'ok' ? r.v : ''; };
/* unosi životopisa po važnosti za oglas */
function ltExp(u, need) {
  const cv = cvOf(u), a = [...(cv.work || []).map(x => ({ x, w: 1.5 })), ...(cv.projects || []).map(x => ({ x, w: 1 })), ...(cv.vol || []).map(x => ({ x, w: .5 }))].filter(q => q.x.title);
  return a.map((q, i) => ({ ...q, s: q.w - i * .05 + need.filter(n => norm(JSON.stringify(q.x)).includes(norm(n))).length * 2 })).sort((p, q) => q.s - p.s)[0]?.x;
}
/* dva zadatka ili rezultata, najprije oni s brojkom */
const ltDuty = x => bul(x.wins, x.desc).filter(v => v.length < 140 && !/^(19|20)\d\d/.test(v)).sort((a, b) => hasNum(b) - hasNum(a)).slice(0, 2);
/* vještine iz oglasa koje kandidat već ima */
function ltHits(u, o) { const j = one('jobs', o.job); if (j) return match(u, j).hits; const ad = norm(`${o.title || ''} ${o.ad || ''}`); return o.ad ? skillsOf(u).filter(s => norm(s).length > 1 && ad.includes(norm(s))) : []; }
function letterLocal(u, o) {
  const l = o.lang || 'hr', L = LT[l], j = one('jobs', o.job), hits = ltHits(u, o), y = YEARS.indexOf(u.year), pr = u.program && u.program !== 'Drugi smjer' ? l === 'hr' ? u.program : kFind(u.program, l) : '', tl = a => a.map(s => l === 'hr' ? s : kText(s, l) || (isSame(s) ? s : '')).filter(Boolean).map(s => ltLow(s, l)), lst = a => listT([...new Set(a)], L.and);
  const x = ltExp(u, j?.skills || hits), prk = internOf(u.id), ph = prk ? hoursOf(prk, true) : 0, P = [];
  P.push(`${L.hi}\n\n${L.open(o.title, [o.emp, o.city].filter(Boolean).join(', '), o.type)} ${L.edu({ stu: u.role === 'student', d: degOf(u), n: y < 0 ? 0 : y < 3 ? y + 1 : y - 2, pr })}`);
  const ev = []; if (o.proof) ev.push(dot(o.proof));
  if (x) {
    const T = v => ltT(u, l, 't', v) || o.dict?.[v] || '', t = T(x.title), g = ltT(u, l, 'n', x.org), ds = ltDuty(x).map(v => T(v)).filter(Boolean).map(v => ltLow(v.replace(/[.;]+$/, ''), l));
    ev.push(t ? L.exp([t, g].filter(Boolean).join(', ')) : L.exp(`${LTGAP[l]}${x.title.slice(0, 50)}]`)); if (ds.length && !o.short) ev.push(L.duty(ds.join('; ')));
  }
  if (ph && !(x && norm(x.org || '') === norm(prk.place))) ev.push(L.prk(prk.place, ph)); if (!ev.length) ev.push(L.noExp); P.push(ev.join(' '));
  const h = tl(hits), own = tl(skillsOf(u)).slice(0, 4), lr = tl(Object.values(planDoc()?.items || {}).filter(q => q.st === 'do' && j?.skills?.some(s => norm(s) === norm(q.t))).map(q => q.t));
  const sk = [h.length ? L.hit(lst(h)) : own.length ? L.own(lst(own)) : '', lr.length && !o.short ? L.learn(lst(lr)) : ''].filter(Boolean).join(' '); if (sk) P.push(sk);
  P.push(o.why ? dot(o.why) : L.why);
  const dt = u.from && u.from > isoDay() ? l === 'hr' ? fmtDay(u.from) : CVL[l].day(+u.from.slice(8), CVL[l].my(CVL[l].mon[+u.from.slice(5, 7) - 1], u.from.slice(0, 4))) : '';
  P.push(`${u.seek?.length || u.load || u.from ? L.from(dt, L.load[u.load]) + ' ' : ''}${L.end}`, `${L.bye}\n${u.name}`);
  return nice(P.join('\n\n')).replace(/ {2,}/g, ' ');
}
/* pismo na stranom jeziku: hrvatske rečenice i nazivi kojih nema u rječniku prevode se strojno, ostalo su stalne provjerene rečenice */
async function letterAuto(u, o) {
  if (o.lang === 'hr') return letterLocal(u, o); const l = o.lang, need = new Map(), add = t => t && need.set(t, ''); if (isHr(o.why)) add(o.why); if (o.proof && isHr(o.proof)) add(o.proof);
  const x = ltExp(u, one('jobs', o.job)?.skills || ltHits(u, o)); if (x) { if (!ltT(u, l, 't', x.title)) add(x.title); if (!o.short) for (const v of ltDuty(x)) if (!ltT(u, l, 't', v)) add(v); } if (!need.size) return letterLocal(u, o);
  const k = [...need.keys()], r = canTr() ? await trTexts(k, l).catch(e => { toast(e?.message || 'Automatski prijevod nije uspio.', 'err'); return null; }) : null;
  if (!r) { const gap = t => isHr(t || '') ? `${LTGAP[l]}${t.slice(0, 52).replace(/[\[\]]/g, '')}…]` : t; return letterLocal(u, { ...o, why: gap(o.why), proof: gap(o.proof) }); } k.forEach((t, i) => need.set(t, r.v[i])); o.tr = k.map(t => ({ s: t, t: need.get(t) })).filter(q => q.t); o.by = r.by; const v = Object.fromEntries(need);
  return letterLocal(u, { ...o, why: v[o.why] || o.why, proof: v[o.proof] || o.proof, dict: v });
}
/* gotovo hrvatsko pismo na drugom jeziku: ručno dotjerano prevodi se odlomak po odlomak, inače se slaže iznova */
ACT.piTr = async d => {
  const x = one('privatno', S.ui.pi.id), l = d.l, u = me(); if (!canTr()) return openModal(() => ({ title: `Prijevod na ${LNGN[l]}`, body: h`<p class="lead">Na ovom uređaju nema automatskog prijevoda.</p><p>Radi u Chromeu na računalu ili kad administrator uključi AI. Do tada odaberite jezik pisma i upišite svoje rečenice na tom jeziku, a ostalo se složi samo.</p>`, foot: btn('piLg', `Nastavi na ${LNGL[l]}`, { cls: 'pri', data: { l } }) }));
  const t0 = $('#piText')?.value ?? x.text; noGaps(t0); toast('Prevodim…'); const o = { ...x, lang: l, gen: 1, at: now(), edited: false, chk: false, tr: null, text: '' }; delete o.id;
  if (!x.edited && t0 === x.text && !aiUse()) o.text = await letterAuto(u, o);
  if (!o.text) {
    const H = LT.hr, L = LT[l], ps = t0.split(/\n{2,}/).map(p => p.trim()).filter(Boolean), mid = ps.filter(p => p !== H.hi && !p.startsWith(H.bye)), r = await trTexts(mid, l); o.tr = null; o.by = r.by; if (r.v[0]) r.v[0] = l === 'de' ? r.v[0].replace(/^(Ich|Hiermit|Mit|Auf|Gerne?)\b/, m => m.toLowerCase()) : r.v[0][0].toUpperCase() + r.v[0].slice(1); o.text = [L.hi, ...r.v, `${L.bye}\n${u.name}`].join('\n\n');
  }
  if (!o.tr?.length) delete o.tr; const id = rid('l'); await put('privatno', id, o); S.ui.pi = { id }; draw(); scrollTo(0, 0); toast('Prijevod je spreman. Pročitajte ga i potvrdite.');
};
ACT.piLg = d => { closeModal(); const x = one('privatno', S.ui.pi.id); S.ui.pi = { job: x.job, lang: d.l, pre: x.id }; draw(); scrollTo(0, 0); };
/* što pismo čini uvjerljivim: [ispunjeno, tekst] */
function letterChecks(t, o) {
  const n = (t.match(/\S+/g) || []).length, body = norm(t), j = one('jobs', o.job), need = j?.skills || [], w = norm(o.emp || '').split(/[^a-z0-9]+/).filter(x => x.length > 2 && !/^(doo|d\.o\.o|jdoo|demo|opg|obrt)$/.test(x));
  return [[!/\[[^\]\n]{4,90}\]/.test(t), 'Sva prazna mjesta u zagradama su popunjena'], [!!o.why && o.why.length > 30 || !!o.edited, 'Naveden je konkretan razlog za ovog poslodavca'], [!w.length || w.some(x => body.includes(x)), 'Spominje se ime poslodavca'], [/\d/.test(t.replace(/(19|20)\d\d\.?/g, '').replace(/\d\.? ?(godin|year|jahr|st|nd|rd)/gi, '')), 'Postoji barem jedna brojka ili rezultat'], ...(o.lang === 'hr' && need.length ? [[need.some(s => body.includes(norm(s))), 'Spominje se tražena vještina']] : []), [n >= 80 && n <= 260, `Duljina je dobra (${plural(n, 'riječ', 'riječi', 'riječi')}, najbolje 80 do 260)`]];
}

/* ---------- pregled ---------- */
V.pisma = () => {
  const u = me(), a = letters(), p = S.ui.pi ||= { id: a[0]?.id || '' }; if (S.p.job) { const q = letterOf(S.p.job); S.ui.pi = q ? { id: q.id } : { job: S.p.job }; S.p = {}; return V.pisma(); }
  const x = one('privatno', p.id), js = best(u), jid = p.job ?? x?.job ?? js[0]?.j.id ?? 'own', own = jid === 'own' || !one('jobs', jid) && !!x, lang = p.lang || x?.lang || 'hr', key = `${x?.id || 'novo'}-${own ? 'own' : 'job'}`, L = LNGL[lang], auto = canTr(), z = x || one('privatno', p.pre);
  const opts = [...js.map(({ j }) => [j.id, `${j.title}, ${empName(j.employerId)}`]), ['own', 'Drugi oglas (izvan KOMPAS-a)']];
  return h`<div class="two"><div class="stack">${card(x ? 'Podaci za pismo' : 'Novo pismo', h`<form data-form="pismo" class="pad stack" data-key="pf-${key}">
      ${field('piJ', 'Oglas', own ? 'own' : jid, { name: 'job', opts, change: 'piJob' })}
      ${own && h`<div class="grid2">${field('piT', 'Radno mjesto iz oglasa', z?.title, { name: 'title', req: 1 })}${field('piE', 'Poslodavac', z?.emp, { name: 'emp', req: 1 })}${field('piC', 'Mjesto', z?.city, { name: 'city' })}</div>${field('piA', 'Tekst oglasa (neobavezno)', z?.ad, { name: 'ad', area: 4, hint: 'Zalijepite oglas. U pismo ulaze vještine koje traži, a vi ih imate u životopisu.' })}`}
      <div class="grid2">${field('piL', 'Jezik pisma', lang, { name: 'lang', opts: Object.entries(LNG), change: 'piLang' })}${field('piS', 'Duljina', x?.short ? '1' : '', { name: 'short', opts: [['', 'Standardno'], ['1', 'Kratko, za e-mail']] })}</div>
      ${field('piW', 'Zašto baš ovaj poslodavac?', x?.why, { name: 'why', area: 3, ph: lang === 'hr' ? 'npr. Vaš tim uvodi navodnjavanje u nasade, a o tome sam pisao/la završni rad.' : '', hint: L ? auto ? `Možete pisati na hrvatskom. Aplikacija prevodi, a vi pročitate i potvrdite.` : `Upišite na ${L} jeziku. Na ovom uređaju nema automatskog prijevoda.` : 'Jedna konkretna rečenica. Po njoj se pismo najviše razlikuje od ostalih.' })}
      ${field('piP', 'Primjer kojim se ističete (neobavezno)', x?.proof, { name: 'proof', area: 3, ph: lang === 'hr' ? 'npr. Na praksi sam u dva tjedna obradio/la 120 uzoraka tla.' : '', hint: L ? auto ? 'I ovo može na hrvatskom.' : `Upišite na ${L} jeziku.` : 'Što ste napravili i kakav je bio rezultat, po mogućnosti s brojkom.' })}
      ${btn('', x ? 'Izradi ponovno' : aiUse() ? 'Izradi pismo s AI' : 'Izradi pismo', { type: 'submit', cls: 'pri', icon: 'spark' })}</form>`)}
      ${a.length > 0 && card('Spremljena pisma', h`<div class="rows">${a.map(q => h`<div class="row" data-key="${q.id}"><button type="button" class="lnk" data-act="piOpen" data-id="${q.id}"><b>${q.title}</b><small>${[q.emp, LNG[q.lang], fmtDay(q.at)].filter(Boolean).join(' · ')}</small></button>${btn('piDel', '', { icon: 'trash', cls: 'sq', data: { id: q.id } })}</div>`)}</div>`, { side: x && btn('piNew', 'Novo', { icon: 'plus', cls: 'sm' }) })}</div>
    <div class="stack">${x ? h`${card('Pismo', h`<div class="pad stack" data-key="pt-${x.id}-${x.gen || 0}">${x.chk === false && h`<div class="note"><span><b>Pročitajte cijelo pismo prije slanja.</b><br>${x.by === 'web' ? 'Rečenice je preveo prevoditelj u vašem pregledniku.' : 'Tekst je izradio AI.'} Ispravite ga ako treba pa potvrdite.</span>${x.tr?.length > 0 && h`<div class="ltp">${x.tr.map(q => h`<p><small>${q.s}</small>${q.t}</p>${trIssues(q.s, q.t, x.lang).map(m => h`<p class="trw">${m}</p>`)}`)}</div>`}<div class="acts">${btn('piOk', 'Pročitano, točno je', { cls: 'sm pri', icon: 'check' })}</div></div>`}<label class="sr" for="piText">Tekst pisma</label><textarea id="piText" rows="18" data-live="piLive" data-change="piSave" data-id="${x.id}">${x.text}</textarea>
      <ul class="lchk" id="piChk">${ltChk(x.text, x)}</ul><div class="acts">${one('jobs', x.job)?.status === 'active' && !appOf(u.id, x.job) && btn('piApply', 'Prijavi se s ovim pismom', { cls: 'pri', icon: 'send', data: { id: x.job } })}${btn('piOut', 'PDF', { icon: 'download', data: { f: 'pdf' } })}${btn('piOut', 'Word', { icon: 'download', data: { f: 'docx' } })}${btn('piCopy', 'Kopiraj', { icon: 'copy' })}</div>${x.lang === 'hr' && h`<div class="acts">${Object.keys(LNGN).map(k => btn('piTr', `Prevedi na ${LNGN[k]}`, { icon: 'spark', cls: 'ghost', data: { l: k } }))}</div>`}</div>`, { side: h`<small class="muted">Sprema se samo</small>` })}${card('Izgled u PDF-u', h`<div class="ltw" id="piView" data-key="pv-${x.id}">${letterHtml(u, x)}</div>`)}` : empty('edit', 'Pismo iz vašeg životopisa', 'Odaberite oglas i upišite zašto vas zanima. Aplikacija složi školovanje, iskustvo i vještine koje oglas traži, a vi ga dotjerate.')}</div></div>`;
};
const ltChk = (t, o) => letterChecks(t, o).map(([ok, l]) => h`<li class="${ok ? 'ok' : ''}">${ico(ok ? 'check' : 'x')}<span>${l}</span></li>`);
ACT.piJob = (d, el) => { const x = one('privatno', S.ui.pi.id); el._dirty = false; const v = el.value; if (x && v !== x.job) S.ui.pi = letterOf(v) ? { id: letterOf(v).id } : { job: v }; else S.ui.pi.job = v; draw(); };
ACT.piLang = (d, el) => { S.ui.pi.lang = el.value; el._dirty = false; draw(); };
ACT.piOpen = d => { S.ui.pi = { id: d.id }; draw(); scrollTo(0, 0); };
ACT.piNew = () => { S.ui.pi = {}; draw(); scrollTo(0, 0); };
ACT.piDel = d => confirmBox('Obrisati pismo?', 'Pismo će biti trajno obrisano. Prijave koje ste već poslali ostaju iste.', 'Obriši', async () => { await del('privatno', d.id); S.ui.pi = null; draw(); }, true);
ACT.piFor = d => { closeModal(); go('pisma', { job: d.id }); };
FORM.pismo = async (v, f) => {
  const u = me(), p = S.ui.pi || {}, old = one('privatno', p.id), j = v.job === 'own' ? null : one('jobs', v.job), run = async () => {
    const o = { userId: u.id, kind: 'letter', job: j ? j.id : 'own', title: j ? j.title : v.title, type: j?.type || '', emp: j ? empName(j.employerId) : v.emp, city: j ? j.city : v.city || '', ad: j ? '' : (v.ad || '').slice(0, 8000), lang: v.lang, short: !!v.short, why: v.why.trim(), proof: v.proof.trim(), at: now(), gen: (old?.gen || 0) + 1, edited: false };
    o.text = aiUse() ? await aiText(`${RULES}\nNapiši motivacijsko pismo (${o.short ? 'do 110' : '160 do 220'} riječi), jezik: ${{ hr: 'hrvatski', en: 'engleski', de: 'njemački' }[o.lang]}. Oglas: ${j ? jobInfo(j) : JSON.stringify({ naziv: o.title, tvrtka: o.emp, mjesto: o.city, tekst: o.ad.slice(0, 4000) })}\nRazlog kandidata: ${o.why || 'nije naveden, ostavi [Zašto baš ovaj poslodavac?]'}\nPrimjer kandidata: ${o.proof || 'odaberi iz podataka'}\nPodaci i razlozi mogu biti na hrvatskom, a pismo mora biti u cijelosti na traženom jeziku, gramatički i pravopisno besprijekorno. Prvo lice, bez izmišljanja iskustva i brojki, bez naslova. Počni pozdravom, završi pozdravom i imenom ${u.name}. Samo tekst pisma.\n<podaci>${candInfo(u)}</podaci>`) : await letterAuto(u, o);
    if (o.lang !== 'hr' && (aiUse() || o.tr?.length)) o.chk = false; o.by ||= 'ai';
    const id = old?.id || rid('l'); await put('privatno', id, o); clean(f); S.ui.pi = { id }; draw(); audit('Izrađeno motivacijsko pismo', 'Uspješno'); requestAnimationFrame(() => $('#piText')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };
  if (old?.edited) confirmBox('Izraditi pismo ponovno?', 'Vaše izmjene u tekstu bit će zamijenjene novim nacrtom.', 'Izradi', run); else await run();
};
ACT.piLive = (d, el) => { const x = one('privatno', d.id); if (!x) return; paint($('#piChk'), h`${ltChk(el.value, { ...x, edited: true })}`); paint($('#piView'), letterHtml(me(), { ...x, text: el.value })); };
ACT.piSave = async (d, el) => { const t = el.value.slice(0, 6000); if (one('privatno', d.id)?.text !== t) await patch('privatno', d.id, { text: t, edited: true, at: now() }); el._dirty = false; };
const piNow = () => { const x = one('privatno', S.ui.pi?.id), t = $('#piText')?.value ?? x.text; noGaps(t); if (x.chk === false) fail('Prvo pročitajte pismo i potvrdite da je točno.'); return { ...x, text: t }; };
ACT.piCopy = () => copy(piNow().text);
ACT.piOut = async d => { const x = piNow(), u = me(), n = `${{ hr: 'motivacijsko-pismo', en: 'cover-letter', de: 'anschreiben' }[x.lang]}-${fileName(u.name)}-${fileName(x.emp.replace(/\s(j\.?\s?)?d\.?\s?(o\.?\s?o|d)\.?$/i, ''))}`; await saveFile(`${n}.${d.f}`, await (d.f === 'pdf' ? letterPdf : letterDocx)(u, x)); audit(`Preuzeto motivacijsko pismo (${d.f.toUpperCase()})`, 'Uspješno'); };
ACT.piApply = async d => { const x = piNow(), el = $('#piText'); if (el) await ACT.piSave({ id: x.id }, el); ACT.apply({ ...d, letter: x.id }); };
ACT.piOk = async () => { await patch('privatno', S.ui.pi.id, { chk: true }); toast('Potvrđeno. Pismo možete preuzeti ili poslati.'); };

/* ---------- izgled, PDF i Word ---------- */
const ltHead = (u, x) => { const m = cvModel(u, cvIn(u, x.lang), x.lang), p = cvOf(u).personal || {}, city = p.city || u.city || ''; return { m, c: m.rows.flat().filter(r => r.i !== 'pin' && r.i !== 'web').concat(m.rows.flat().filter(r => r.l === 'LinkedIn:')), to: [x.emp, x.city].filter(Boolean), date: `${city ? city + ', ' : ''}${dDay(isoDay())}`, subj: LT[x.lang].subj(x.title, x.type), ps: x.text.split(/\n{2,}/).map(t => t.trim()).filter(Boolean) }; };
function letterHtml(u, x) { cvFace(); const H = ltHead(u, x); return h`<article class="ecv ltr" lang="${H.m.L.code}"><img class="k-lg" src="data/fazos-logo.svg" alt="${FAKN}"><h2>${H.m.name}</h2><p class="lc">${H.c.map(r => h`<span>${r.v}</span>`)}</p><div class="lt"><div>${H.to.map((t, i) => i ? h`<p>${t}</p>` : h`<p><b>${t}</b></p>`)}</div><p>${H.date}</p></div><h3>${H.subj}</h3>${H.ps.map(t => h`<p class="lb">${t.split('\n').map((l, i) => i ? h`<br>${l}` : l)}</p>`)}</article>`; }
async function letterPdf(u, x) {
  const H = ltHead(u, x), p = await PDF({ font: 'data/cv-font.json', foot: false, lang: H.m.L.code }), lg = await logoJpeg(), G = [59, 158, 128], C1 = [64, 64, 64], C2 = [70, 70, 70], X = 71, R = 524; let y = 58;
  const wrap = (t, s, f, w) => { const o = []; for (const q of t.split('\n')) { let l = ''; for (const k of q.split(/\s+/)) { const n = l ? `${l} ${k}` : k; if (l && p.width(n, s, f) > w) { o.push(l); l = k; } else l = n; } o.push(l); } return o; };
  const put = (t, { s = 10.5, f = 'regular', c = C2, w = R - X, lh = 16, x: X0 = X } = {}) => { for (const l of wrap(t, s, f, w)) { if (y > 776) { p.page(); y = 58; } p.put(X0, y, l, { s, f, c }); y += lh; } };
  if (lg) p.img(lg, R - 78, 30, 78, 78 * lg.h / lg.w); put(H.m.name, { s: 17, f: 'bold', c: C1, w: R - X - 100, lh: 24 }); let cx = X; for (const r of H.c) { const w = p.width(r.v, 9.5); if (cx > X && cx + w > R - 90) { cx = X; y += 14; } p.put(cx, y, r.v, { s: 9.5, c: r.u ? [12, 86, 165] : C2 }); if (r.u) p.link(cx, y, w, 13, r.u); cx += w + 14; } y += 22; p.rect(X, y, R - X, 1.1, G); y += 30;
  const y0 = y; H.to.forEach((t, i) => put(t, { f: i ? 'regular' : 'bold', c: i ? C2 : C1, w: 260 })); p.put(R, y0, H.date, { s: 10.5, c: C2, right: 1 }); y = Math.max(y, y0 + 16) + 22; put(H.subj, { s: 12, f: 'bold', c: C1, lh: 18 }); y += 10;
  H.ps.forEach(t => { const n = wrap(t, 10.5, 'regular', R - X).length; if (n < 4 && y + n * 16 > 790) { p.page(); y = 58; } put(t); y += 9; }); return p.blob();
}
async function letterDocx(u, x) {
  await loadScript('vendor/jszip.min.js'); const H = ltHead(u, x), z = new JSZip(), lg = await logoJpeg(), e = s => esc(s).replace(/&#39;/g, "'"), xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', RL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const run = (t, { s = 21, b, c = '464646' } = {}) => t.split('\n').map((l, i) => `<w:r><w:rPr>${b ? '<w:b/>' : ''}<w:color w:val="${c}"/><w:sz w:val="${s}"/></w:rPr>${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${e(l)}</w:t></w:r>`).join(''), P = (r, { a = 0, jc, ex = '' } = {}) => `<w:p><w:pPr>${ex}<w:spacing w:before="0" w:after="${a}"/>${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${r}</w:p>`;
  const pic = lg ? `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="990600" cy="${Math.round(990600 * lg.h / lg.w)}"/><wp:docPr id="1" name="logo" descr="${FAKN}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="logo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="990600" cy="${Math.round(990600 * lg.h / lg.w)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>` : ''; if (lg) z.file('word/media/logo.jpg', lg.data);
  const body = (pic ? P(pic, { jc: 'right' }) : '') + P(run(H.m.name, { s: 34, b: 1, c: '404040' }), { a: 60 }) + P(run(H.c.map(r => r.v).join('   ')), { a: 260, ex: '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="8" w:color="3B9E80"/></w:pBdr>' }) + P(run(H.date), { jc: 'right' }) + H.to.map((t, i) => P(run(t, { b: !i, c: i ? '464646' : '404040' }))).join('') + P(run(H.subj, { s: 24, b: 1, c: '404040' }), { a: 200, ex: '<w:keepNext/>' }).replace('w:before="0"', 'w:before="320"') + H.ps.map(t => P(run(t), { a: 180 })).join('');
  z.file('[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/></Types>`);
  z.file('_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${RL}/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file('word/_rels/document.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="${RL}/styles" Target="styles.xml"/>${lg ? `<Relationship Id="logo" Type="${RL}/image" Target="media/logo.jpg"/>` : ''}</Relationships>`);
  z.file('word/styles.xml', `${xml}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Open Sans" w:hAnsi="Open Sans" w:cs="Open Sans" w:eastAsia="Open Sans"/><w:sz w:val="21"/><w:lang w:val="${H.m.L.code}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  z.file('word/document.xml', `${xml}<w:document ${W} xmlns:r="${RL}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="1417" w:bottom="1000" w:left="1417" w:header="300" w:footer="300" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: 'blob', mimeType: `${CT}.document` });
}
