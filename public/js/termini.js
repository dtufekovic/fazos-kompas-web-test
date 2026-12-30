'use strict';
/* Stručna praksa: uvjeti po smjeru, termini, link za prijavu, odabir studenata, objava rasporeda i dolasci. */

/* ---------- uvjeti po smjeru: kojim danima studenti idu na praksu ---------- */
const WDN = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'], WDS = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'], IZV = PNACIN[1];
const visitsT = d => { const a = [...d].sort(), l = a.map((x, i) => i ? WDN[x].toLowerCase() : WDN[x]); return !a.length ? '' : a.length > 2 && a.at(-1) - a[0] === a.length - 1 ? `${l[0]} – ${l.at(-1)}` : l.length > 1 ? `${l.slice(0, -1).join(', ')} i ${l.at(-1)}` : l[0]; };
const isIzv = x => /^izv/i.test(x?.mode || '');
/* zimski i ljetni semestar imaju zasebne uvjete */
const rkey = t => isLj(t) ? 'rulesL' : 'rules', rulesFor = t => prk()[rkey(t)];
const ruleOf = x => rulesFor(x?.term || prk().term).find(r => r.p === (isIzv(x) ? IZV : x?.program));
const ruleV = x => visitsT(ruleOf(x)?.d || []);
/* 2 = točno dani smjera, 1 = dio tih dana, 0 = ne odgovara */
function fitDays(v, x) { const r = ruleOf(x)?.d || [], d = visitDays(v); return !r.length ? 1 : d.some(k => !r.includes(k)) ? 0 : d.length === r.length ? 2 : 1; }
const dayWarn = x => x.place && x.visits && !fitDays(x.visits, x) ? `Smjer na praksu ide: ${ruleV(x).toLowerCase()}.` : '';
const shortP = p => { const [st, sm] = splitProg(p); return `${sm || st.replace(/^.*studij\s*/i, '')}, ${/^Diplomski/.test(p) ? 'dipl.' : 'preddipl.'}`; };
const whoT = x => [x.program && shortP(x.program), isIzv(x) && 'izvanredni'].filter(Boolean).join(' · ');
const dipOnly = (e, x) => /^3\./.test(x.year || '') && !!prk().employers.find(q => q.n === e)?.dip;
const dayBtns = (act, d, data) => h`<span class="days" role="group">${[1, 2, 3, 4, 5, 6].map(k => h`<button type="button" aria-label="${WDN[k]}" aria-pressed="${d.includes(k) ? 'true' : 'false'}" data-act="${act}" ${raw(Object.entries(data).map(([a, v]) => `data-${a}="${esc(v)}"`).join(' '))} data-k="${k}">${WDS[k]}</button>`)}</span>`;
function rulesCard(one1) {
  const se = S.ui.rs || (isLj(prk().term) ? 'ljetni' : 'zimski');
  const row = (r, l) => h`<div class="row wrap" data-key="${r.p}"><span><b>${l}</b><small>${visitsT(r.d) || 'bez uvjeta, svi dani'}${r.note && ` · ${r.note}`}</small></span>${btn('ruleN', '', { cls: 'sm sq', icon: 'edit', label: `Napomena: ${l}`, data: { p: r.p } })}${dayBtns('ruleD', r.d, { p: r.p })}</div>`, a = rulesFor(se), g = re => a.filter(r => re.test(r.p));
  return card(one1 ? `Dani po smjeru, ${se} semestar` : 'Uvjeti po smjeru', h`${!one1 && h`<div class="pad"><div class="seg">${['zimski', 'ljetni'].map(k => h`<button type="button" data-act="ruleS" data-k="${k}" aria-pressed="${se === k ? 'true' : 'false'}">${k === 'zimski' ? 'Zimski' : 'Ljetni'}</button>`)}</div></div>`}<p class="pad muted">Kojim danima studenti ${se === 'ljetni' ? 'u ljetnom' : 'u zimskom'} semestru smiju na praksu. Po tome se računaju počeci u prijavnom obrascu i generiraju termini, a kod raspoređivanja se upozorava na odstupanje.</p>
    <h4 class="gh">Preddiplomski</h4><div class="rows">${g(/^Preddiplomski/).map(r => row(r, shortP(r.p).replace(/, preddipl\.$/, '')))}</div><h4 class="gh">Diplomski</h4><div class="rows">${g(/^Diplomski/).map(r => row(r, shortP(r.p).replace(/, dipl\.$/, '')))}</div><h4 class="gh">Izvanredni</h4><div class="rows">${a.filter(r => r.p === IZV).map(r => row(r, 'Svi izvanredni studenti'))}</div>`);
}
const ruleK = () => rkey(S.ui.rs || prk().term), ruleSave = (p, o) => prkSave({ [ruleK()]: clone(prk()[ruleK()]).map(r => r.p === p ? { ...r, ...o } : r) });
ACT.ruleS = d => { S.ui.rs = d.k; draw(); };
ACT.ruleD = d => { const r = prk()[ruleK()].find(q => q.p === d.p), k = +d.k; return ruleSave(d.p, { d: (r.d.includes(k) ? r.d.filter(x => x !== k) : [...r.d, k]).sort() }); };
ACT.ruleN = d => openModal(() => { const r = prk()[ruleK()].find(q => q.p === d.p); return { title: 'Napomena uz smjer', body: h`<form data-form="ruleN" id="rnForm"><input type="hidden" name="p" value="${r.p}">${field('rnT', d.p === IZV ? 'Izvanredni studenti' : shortP(d.p), r.note, { name: 'note', ph: 'npr. tek nakon ispita 14.12.', hint: 'Vide je student i poslodavac.', attr: 'maxlength="140"' })}</form>`, foot: h`<button type="submit" form="rnForm" class="btn pri">Spremi</button>` }; });
FORM.ruleN = async v => { await ruleSave(v.p, { note: v.note }); closeModal(); toast('Napomena je spremljena.'); };

/* ---------- datumi dolazaka ---------- */
const nextVisit = (s, v, off = []) => { const d = dayObj(s), w = visitDays(v); if (!d) return ''; for (let i = 0; i < 200 && (!w.includes(d.getDay()) || holiday(d) || isOff(isoDay(d), off)); i++) d.setDate(d.getDate() + 1); return isoDay(d); };
const dayAfter = s => { const d = dayObj(s); d.setDate(d.getDate() + 1); return isoDay(d); };
const DTS = new Map();
function datesOf(x) {
  if (!x.start) return []; const off = offOf(tOf(x)), z = x.end || endOf(x.start, x.days || 12, x.visits, off), k = `${x.start}|${z}|${x.visits}|${off.join()}`; if (DTS.has(k)) return DTS.get(k);
  const d = dayObj(x.start), e = dayObj(z), w = visitDays(x.visits), o = []; for (let i = 0; e && d <= e && i < 400; i++) { if (w.includes(d.getDay()) && !holiday(d) && !isOff(isoDay(d), off)) o.push(isoDay(d)); d.setDate(d.getDate() + 1); } DTS.set(k, o); return o;
}
const fmtWd = s => { const d = dayObj(s); return `${WDS[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };

/* ---------- termini ---------- */
const parts = () => prk().employers.map(e => e.n);
const parOf = () => role() === 'admin' ? (parts().includes(S.ui.pkE) ? S.ui.pkE : parts()[0]) : myEmp()?.partner || '';
const termini = (e, tm = prk().term) => all('termini', t => t.term === tm && (!e || t.e === e)).sort((a, b) => (a.start || '').localeCompare(b.start || '') || a.visits.localeCompare(b.visits, 'hr') || (a.l || '').localeCompare(b.l || '', 'hr'));
const slotT = t => t ? [t.visits, term(t)].filter(Boolean).join(', ') : '';
const inSlot = x => x.status !== 'sent' ? [x.slot] : [...Object.values(x.dec || {}).filter(d => d?.v === 'yes').map(d => d.slot), ...(x.choices || []).slice(0, 1).filter(c => c.start && !x.dec?.[c.e]?.v).map(c => c.slots?.[0])];
const takenMap = () => { const m = new Map(); for (const x of all('praksa')) for (const s of new Set(inSlot(x))) if (s) m.set(s, (m.get(s) || 0) + 1); m.occ = [...(occ() || all('praksa').flatMap(occOf))]; return m; };
const free = (t, x, tm) => t.auto ? frFree(t, x, tm.occ) : t.cap - (tm.get(t.id) || 0) + (inSlot(x).includes(t.id) ? 1 : 0);
/* ručno upisani termini i, uz pravila semestra, izračunati počeci; termin koji je student već odabrao ostaje i kad se pravila promijene */
function slotsFor(x, e, l) {
  if (dipOnly(e, x)) return []; const tm = tOf(x), o = termini(e, tm).filter(t => !t.l || !l || t.l === l).map(t => ({ t, f: fitDays(t.visits, x) })).filter(q => q.f), c = chOf(x, e), id = c.start && c.l === l && c.slots?.[0];
  if (frOn(tm)) { o.push(...frSlots(x, e, l).filter(a => !o.some(q => q.t.start === a.start && q.t.visits === a.visits)).map(t => ({ t, f: 2 }))); const mine = /^a:/.test(id || '') && !o.some(q => q.t.id === id) && slotOf(id, { e, l }, tm); if (mine && fitDays(mine.visits, x)) o.push({ t: mine, f: 2 }); o.sort((a, b) => a.t.start.localeCompare(b.t.start)); }
  return o.sort((a, b) => b.f - a.f);
}
const prOpen = () => { const p = prk(), d = isoDay(); return !!p.open && (!p.from || p.from <= d) && (!p.until || d <= p.until); };
const prWhen = () => { const p = prk(), d = isoDay(); return !p.open ? 'Prijave su zatvorene.' : p.from > d ? `Prijave se otvaraju ${fmtDay(p.from)}` : p.until && d > p.until ? `Prijave su zatvorene od ${fmtDay(p.until)}` : p.until ? `Prijave su otvorene do ${fmtDay(p.until)}` : 'Prijave su otvorene.'; };
const plUrl = e => DEMO ? `${location.origin}/demo?praksa=${e ? pKey(e) : ''}` : `${location.origin}/praksa${e ? '/' + pKey(e) : ''}`;
ACT.plCopy = d => copy(plUrl(d.e), d.e ? `Kopiran je link za prijavu: ${d.e}` : 'Kopiran je link za prijavu prakse.');
ACT.plShare = d => navigator.share({ title: 'Prijava za stručnu praksu', text: `Prijava za stručnu praksu${d.e ? `: ${d.e}` : ''}, ${prk().term}`, url: plUrl(d.e) }).catch(() => { });
const plBtns = (e, cls = 'sm') => h`${btn('plCopy', 'Kopiraj link', { cls, icon: 'copy', data: { e } })}${!!navigator.share && btn('plShare', 'Podijeli', { cls, icon: 'send', data: { e } })}`;
const slotRows = (l, tm, e) => l.length ? h`<div class="rows">${l.map(t => { const n = tm.get(t.id) || 0; return h`<button type="button" class="row" data-key="${t.id}" data-act="slEdit" data-id="${t.id}"><span><b>${t.visits}</b><small>${term(t)} · ${t.l || 'sve lokacije'}</small>${bar(t.cap ? n / t.cap * 100 : 0)}</span><b class="tm">${n} / ${t.cap}</b>${ico('edit')}</button>`; })}</div>` : h`<p class="pad muted">Još nema termina.${e ? ' Poslodavac i dalje može primati studente, a datume upisujete pri raspoređivanju.' : ''}</p>`;
function terminiAdmin() {
  const tm = takenMap(), l = termini();
  return h`<div class="two w"><div class="stack">${card(`Termini, ${prk().term}`, h`${frOn() && h`<p class="note ok nm"><span>Studentima se počeci nude automatski, prema kartici Prijavni obrazac. Ovdje dodajete samo posebne termine izvan tih pravila.</span></p>`}<div class="pad acts">${btn('genNew', 'Generiraj termine', { cls: 'pri', icon: 'calendar' })}${btn('slEdit', 'Dodaj jedan', { icon: 'plus', data: { id: '' } })}</div>${parts().map(e => { const a = l.filter(t => t.e === e); return h`<details class="grp" data-key="tg-${e}"><summary>${logoN(e, 'sm')}<span><b>${e}</b><small>${a.length ? `${plural(a.length, 'termin', 'termina', 'termina')}, ${plural(sum(a.map(t => t.cap)), 'mjesto', 'mjesta', 'mjesta')}` : 'bez termina'}</small></span></summary>${slotRows(a, tm)}</details>`; })}`)}
      ${card('Link za prijavu', h`<div class="pad stack"><p><b>${prWhen()}</b> ${btn('pt', 'Prijavni obrazac', { cls: 'sm', data: { t: 'obrazac' } })}</p><p class="muted">Objavite opći link na početku semestra ili svakom poslodavcu pošaljite njegov. Student se prijavi ili registrira i odmah dobije obrazac.</p><p class="code sm">${plUrl('').replace(/^https?:\/\//, '')}</p><div class="acts">${plBtns('', '')}</div></div><div class="rows">${parts().map(e => h`<div class="row wrap" data-key="pl-${e}">${logoN(e, 'sm')}<span><b>${e}</b><small>${plUrl(e).replace(/^https?:\/\//, '')}</small></span><div class="acts">${plBtns(e)}</div></div>`)}</div>`)}</div>
    ${rulesCard()}</div>`;
}
/* generator: svaki smjer dobiva svoje dane, a blokovi idu jedan iza drugoga */
const patterns = () => { const m = new Map(); for (const r of rulesFor(prk().term)) { const v = visitsT(r.d); if (v) m.set(v, [...(m.get(v) || []), r]); } return [...m]; };
const genS = () => S.ui.gen ||= { e: '', off: {}, start: '', last: '', days: prk().days, groups: 4, cap: 5 };
function genList() {
  const g = genS(), o = [], have = new Set(termini().map(t => [t.e, t.visits, t.start].join('|'))); if (!g.start || !(g.days > 0) || !(g.cap > 0)) return o;
  for (const [v, rs] of patterns()) {
    if (g.off[v]) continue; let s = nextVisit(g.start, v, offOf());
    for (let k = 0; k < (visitDays(v).length > 2 ? g.groups : 1); k++) {
      const end = endOf(s, g.days, v, offOf()); if (!end || (g.last && end > g.last)) break;
      for (const e of g.e ? [g.e] : parts()) if (!(prk().employers.find(q => q.n === e)?.dip && rs.every(r => /^Preddipl/.test(r.p))) && !have.has([e, v, s].join('|'))) o.push({ e, l: '', visits: v, start: s, end, days: g.days, cap: g.cap });
      s = nextVisit(dayAfter(end), v, offOf());
    }
  }
  return o;
}
ACT.genNew = () => { S.ui.gen = null; openModal(() => {
  const g = genS(), l = genList(), uniq = [...new Map(l.map(t => [slotT(t), t])).values()];
  return { title: 'Generiraj termine', wide: true, body: h`<form data-form="gen" id="genForm" class="grid2">${field('gnE', 'Poslodavac', g.e, { name: 'e', opts: [['', 'Svi poslodavci'], ...parts()], change: 'genF' })}${field('gnS', 'Početak', g.start, { name: 'start', type: 'date', req: 1, change: 'genF' })}${field('gnD', 'Broj dana prakse', g.days, { name: 'days', type: 'number', change: 'genF', attr: 'min="1" max="200"' })}${field('gnC', 'Mjesta po terminu', g.cap, { name: 'cap', type: 'number', change: 'genF', attr: 'min="1" max="500"', hint: 'Kod svakog poslodavca. Kasnije možete promijeniti pojedinačno.' })}${field('gnG', 'Uzastopnih blokova (pon – pet)', g.groups, { name: 'groups', type: 'number', change: 'genF', attr: 'min="1" max="20"' })}${field('gnL', 'Najkasniji završetak', g.last, { name: 'last', type: 'date', change: 'genF', hint: 'Neobavezno, npr. kraj nastave.' })}
    <fieldset class="wide"><legend>Dani prema uvjetima smjerova</legend>${patterns().map(([v, rs]) => toggle('gv-' + norm(v).replace(/[^a-z]/g, ''), v, !g.off[v], { change: 'genV', data: { v }, hint: rs.length >= SMJEROVI.length ? 'svi smjerovi, preddiplomski i diplomski' : rs.length > 6 ? `${plural(rs.length, 'smjer', 'smjera', 'smjerova')}: ${rs.slice(0, 3).map(r => r.p === IZV ? 'izvanredni' : shortP(r.p)).join('; ')}…` : rs.map(r => r.p === IZV ? 'izvanredni' : shortP(r.p)).join('; ') }))}</fieldset></form>
    ${g.start ? h`<div class="note ok"><span><b>${l.length ? `Nastaje ${plural(l.length, 'termin', 'termina', 'termina')}, ukupno ${plural(sum(l.map(t => t.cap)), 'mjesto', 'mjesta', 'mjesta')}` : 'Nema novih termina za ove postavke'}</b>${uniq.map(t => h`<br>${slotT(t)}`)}</span></div>` : h`<p class="muted">Odaberite početak da vidite datume. Blagdani se preskaču.</p>`}`, foot: h`<button type="submit" form="genForm" class="btn pri" ${raw(l.length ? '' : 'disabled')}>Izradi termine</button>` };
}, { wide: true }); };
ACT.genF = (d, el) => { genS()[el.name] = el.type === 'number' ? Number(el.value) : el.value; draw(); };
ACT.genV = (d, el) => { genS().off[d.v] = !el.checked; draw(); };
FORM.gen = async () => { const l = genList(); if (!l.length) fail('Odaberite početak.'); closeModal(); for (let i = 0; i < l.length; i += 40) await Promise.all(l.slice(i, i + 40).map(t => add('termini', { ...t, term: prk().term, at: now(), by: S.uid }, rid('t') + (i + l.indexOf(t))))); audit(`Generirani termini prakse: ${l.length}`, 'Uspješno'); toast(`Izrađeno termina: ${l.length}.`); };
ACT.slEdit = d => openModal(() => {
  const adm = role() === 'admin', t = d.id ? one('termini', d.id) : { e: parOf(), visits: VISITS[0], days: prk().days, cap: 5 }; if (!t) return null; const p = prk().employers.find(e => e.n === (S.ui.slE ?? t.e)), n = d.id ? takenMap().get(d.id) || 0 : 0;
  return { title: d.id ? 'Uredi termin' : 'Novi termin', body: h`<form data-form="sl" id="slForm" class="grid2"><input type="hidden" name="id" value="${d.id || ''}">${adm ? field('slE', 'Poslodavac', S.ui.slE ?? t.e, { name: 'e', opts: parts(), change: 'slE', wide: 1 }) : h`<p class="wide"><b>${t.e}</b></p>`}${field('slL', 'Lokacija', t.l, { name: 'l', opts: [['', 'Sve lokacije'], ...(p?.loc || [])], wide: 1 })}${visitField('slV', t.visits, 'slCalc')}${field('slC', 'Broj mjesta', t.cap, { name: 'cap', type: 'number', req: 1, attr: 'min="1" max="500"' })}${field('slS', 'Početak', t.start, { name: 'start', type: 'date', req: 1, change: 'slCalc' })}${field('slD', 'Broj dana', t.days, { name: 'days', type: 'number', change: 'slCalc', attr: 'min="1" max="200"' })}${field('slZ', 'Završetak', t.end, { name: 'end', type: 'date', hint: 'Računa se sam, bez blagdana.' })}</form>${n > 0 && h`<p class="note">Na ovaj termin ${n === 1 ? 'je primljen 1 student' : `je primljeno ${n} studenata`}.</p>`}`, foot: h`${d.id && !n && btn('slDel', '', { icon: 'trash', cls: 'sq redt', data: { id: d.id } })}<button type="submit" form="slForm" class="btn pri">Spremi</button>` };
}, { onclose: () => { S.ui.slE = undefined; } });
ACT.slE = (d, el) => { S.ui.slE = el.value; draw(); };
ACT.slCalc = () => { const e = endOf($('#slS').value, $('#slD').value, $('#slV').value, offOf()); if (e) setF('slZ', e); };
ACT.slDel = d => confirmBox('Obrisati termin?', 'Studenti ga više neće moći odabrati.', 'Obriši', async () => { await del('termini', d.id); toast('Termin je obrisan.'); }, true);
FORM.sl = async v => { const o = one('termini', v.id), d = { e: v.e || parOf(), l: v.l, visits: v.visits || VISITS[0], start: v.start, end: v.end || endOf(v.start, v.days, v.visits, offOf()), days: Number(v.days) || prk().days, cap: Number(v.cap) || 1 }; if (d.end < d.start) fail('Završetak je prije početka.'); await put('termini', v.id || rid('t'), { ...d, term: o?.term || prk().term, at: o?.at || now(), by: S.uid }); closeModal(); toast('Termin je spremljen.'); };

/* ---------- odabir studenata: poslodavac, ili administrator u njegovo ime ---------- */
const rk = (x, e) => x.rank || (x.choices || []).findIndex(c => c.e === e) + 1, chOf = (x, e) => (x.choices || []).find(c => c.e === e) || {}, decOf = (x, e) => x.dec?.[e] || {};
const dupOf = x => jm(x.jmbag) ? all('praksa', y => y.id !== x.id && tOf(y) === tOf(x) && y.status !== 'sent' && jm(y.jmbag) === jm(x.jmbag))[0] : null;
const applicants = e => all('praksa', x => x.status === 'sent' && tOf(x) === prk().term && rk(x, e) > 0 && !dupOf(x)).sort((a, b) => rk(a, e) - rk(b, e) || a.at - b.at);
const bestSlot = (x, e, tm) => { const o = slotsFor(x, e, chOf(x, e).l), w = chOf(x, e).slots || []; return (w.map(id => o.find(q => q.t.id === id)).find(q => q && free(q.t, x, tm) > 0) || o.find(q => free(q.t, x, tm) > 0))?.t.id || ''; };
function pickView(e) {
  occGet(); const au = frOn() && !frR().e?.[e]?.x, a = applicants(e), tm = takenMap(), ts = termini(e), st = x => decOf(x, e).v || 'wait', n = k => a.filter(x => st(x) === k).length, f = S.ui.pkf || (n('wait') ? 'wait' : 'yes'), l = a.filter(x => f === 'all' || st(x) === f), adm = role() === 'admin', cap = sum(ts.map(t => t.cap));
  return h`${!adm && ankMineP().length > 0 && h`<p class="note"><span>${plural(ankMineP().length, 'student s prošle prakse čeka', 'studenta s prošle prakse čekaju', 'studenata s prošle prakse čeka')} vašu ocjenu.</span>${btn('pe', 'Ocijeni', { cls: 'sm', data: { t: 'raspored' } })}</p>`}<div class="stats">${stat('list', 'Prijave', a.length, `${a.filter(x => rk(x, e) === 1).length} kao 1. odabir`)}${stat('check', 'Primljeno', n('yes'), au ? frLim(frR(), e).split(' · ')[0] : ts.length ? `od ${plural(cap, 'mjesta', 'mjesta', 'mjesta')}` : 'termini nisu zadani')}${stat('clock', 'Čeka odluku', n('wait'), prWhen().replace(/\.$/, ''))}</div>
    <div class="two w"><div class="stack"><div class="tabsx" role="tablist">${[['wait', 'Čekaju'], ['yes', 'Primljeni'], ['no', 'Nisu primljeni'], ['all', 'Svi']].map(([k, t]) => h`<button type="button" role="tab" aria-selected="${f === k ? 'true' : 'false'}" data-act="pkf" data-k="${k}">${t} (${k === 'all' ? a.length : n(k)})</button>`)}</div>
      ${S.ui.job && h`<p class="note">${S.ui.job}</p>`}
      ${card('Studenti', l.length ? h`<div class="rows">${l.map(x => { const c = chOf(x, e), d = decOf(x, e), o = d.v ? [] : slotsFor(x, e, c.l), cur = o.some(q => q.t.id === S.ui.pk?.[x.id]) ? S.ui.pk[x.id] : bestSlot(x, e, tm), other = adm && Object.entries(x.dec || {}).find(([k, v]) => k !== e && v?.v === 'yes'), rn = ruleOf(x)?.note;
        return h`<div class="row wrap pk" data-key="pk-${x.id}"><span>${adm ? h`<button type="button" class="lnk" data-act="pOpen" data-id="${x.id}"><b>${pName(x)}</b></button>` : h`<b>${pName(x)}</b>`}<small>${whoT(x)}${ruleV(x) && ` · ${ruleV(x).toLowerCase()}`}${rn && ` · ${rn}`}</small><small>${rk(x, e)}. odabir${c.l && ` · ${c.l}`}${c.start ? ` · odabrao početak ${fmtDay(c.start)}` : c.slots?.length ? ` · odgovara: ${c.slots.map(s => one('termini', s)).filter(Boolean).map(t => term(t)).join('; ')}` : ''}</small>${x.msg && h`<small class="q">${x.msg}</small>`}${d.v === 'yes' && h`<small class="okt">${slotT(d.start ? d : one('termini', d.slot)) || 'Primljen bez termina, datume upisuje fakultet'}</small>`}${other && h`<small class="bad">Primljen i kod: ${other[0]}</small>`}</span>
          ${d.v ? h`${chip(d.v === 'yes' ? 'Primljen' : 'Nije primljen', d.v === 'yes' ? '' : 'miss')}<div class="acts">${btn('pkUndo', 'Poništi', { cls: 'sm', data: { id: x.id } })}</div>` : h`<div class="acts">${(au || ts.length > 0) && h`<label class="sr" for="pk-${x.id}">Termin</label><select id="pk-${x.id}" data-change="pkSlot" data-id="${x.id}">${!cur && h`<option value="">${o.length ? 'Svi termini su popunjeni' : 'Nema termina za ovaj smjer'}</option>`}${o.map(({ t }) => { const k = free(t, x, tm); return h`<option value="${t.id}" ${raw(t.id === cur ? 'selected' : '')} ${raw(k > 0 ? '' : 'disabled')}>${slotT(t)}${t.l && `, ${t.l}`} (${t.id === c.slots?.[0] && c.start ? 'odabrao student' : k === Infinity ? 'slobodno' : k > 0 ? `slobodno ${k}` : 'popunjeno'})</option>`; })}</select>`}${btn('pkYes', 'Primi', { cls: 'sm pri', icon: 'check', data: { id: x.id } })}${btn('pkNo', 'Ne primi', { cls: 'sm', data: { id: x.id } })}</div>`}</div>`; })}</div>` : empty('people', f === 'wait' ? 'Nitko ne čeka odluku' : 'Nema studenata', a.length ? 'Pogledajte ostale kartice iznad.' : 'Podijelite link za prijavu. Studenti koji odaberu vas pojavit će se ovdje.'))}</div>
      <div class="stack">${n('wait') > 0 && (au || ts.length > 0) && card('Prijedlog odabira', h`<div class="pad stack"><p>Aplikacija popuni slobodna mjesta: prvo studenti kojima ste 1. odabir, zatim redom prijave, samo u dane njihova smjera.${au ? ' Tko je već odabrao početak, zadržava ga.' : ''}</p><div class="acts">${btn('pkAuto', 'Predloži odabir', { icon: 'star' })}</div></div>`)}
      ${card('Termini i mjesta', h`${au && h`<div class="rows">${(m => m.size ? [...m].sort().map(([k, n]) => { const [s, v] = k.split('|'); return h`<div class="row" data-key="au-${k}"><span><b>${fmtDay(s)}</b><small>${v}</small></span><b class="tm">${n}</b></div>`; }) : h`<p class="pad muted">Još nitko nije odabrao početak.</p>`)(a.reduce((m, x) => { const c = decOf(x, e).start ? decOf(x, e) : decOf(x, e).v ? {} : chOf(x, e), k = c.start && `${c.start}|${c.visits}`; return k ? m.set(k, (m.get(k) || 0) + 1) : m; }, new Map()))}</div><p class="pad muted">${frLim(frR(), e)[0].toUpperCase()}${frLim(frR(), e).slice(1)}. ${adm ? 'Mijenja se u kartici Prijavni obrazac.' : 'Broj mjesta mijenja fakultet, javite im se porukom.'}</p>`}${(!au || ts.length > 0) && slotRows(ts, tm)}<div class="pad acts">${btn('slEdit', au ? 'Dodaj poseban termin' : 'Dodaj termin', { icon: 'plus', cls: 'sm', data: { id: '' } })}${plBtns(e)}</div>`)}
      ${!adm && a.length > 0 && card('Gotovo?', h`<div class="pad stack"><p>Studenti vide rezultat tek kad fakultet objavi raspored. Do tada odluke možete mijenjati.</p><div class="acts">${btn('pkDone', 'Javi fakultetu da je odabir gotov', { icon: 'send', dis: n('wait') > 0 })}</div>${n('wait') > 0 && h`<p class="muted">Još ${plural(n('wait'), 'student čeka', 'studenta čekaju', 'studenata čeka')} odluku.</p>`}</div>`)}</div></div>`;
}
ACT.pkf = d => { S.ui.pkf = d.k; draw(); };
ACT.pkSlot = (d, el) => { (S.ui.pk ||= {})[d.id] = el.value; };
const decide = (x, e, v, slot = '') => { const t = /^a:/.test(slot) && slotOf(slot, chOf(x, e), tOf(x)); if (S.ui.occ) S.ui.occ.at = 0; return patch('praksa', x.id, { dec: { [e]: { v, slot, by: S.uid, at: now(), ...(t ? { start: t.start, end: t.end, visits: t.visits } : x.dec?.[e]?.start ? { start: '', end: '', visits: '' } : {}) } } }); };
ACT.pkYes = async d => { const x = one('praksa', d.id), e = parOf(), s = $('#pk-' + d.id)?.value || ''; if ((termini(e).length || frOn() && !frR().e?.[e]?.x) && !s) fail(slotsFor(x, e, chOf(x, e).l).length ? `Svi termini za ovaj smjer su popunjeni. ${frOn() && role() !== 'admin' ? 'Dodajte poseban termin ili se javite fakultetu.' : 'Povećajte broj mjesta ili dodajte termin.'}` : `Nema termina za dane ovog smjera${ruleV(x) ? ` (${ruleV(x).toLowerCase()})` : ''}. Dodajte termin.`); await decide(x, e, 'yes', s); };
ACT.pkNo = d => decide(one('praksa', d.id), parOf(), 'no');
ACT.pkUndo = d => decide(one('praksa', d.id), parOf(), '');
ACT.pkAuto = () => { const e = parOf(); confirmBox('Predložiti odabir?', 'Prijedlog se odnosi samo na studente koji čekaju odluku. Svaku odluku poslije možete promijeniti.', 'Predloži', async () => {
  const tm = takenMap(), l = []; let no = 0; for (const x of applicants(e).filter(x => !decOf(x, e).v)) { const s = bestSlot(x, e, tm); if (s) { tm.set(s, (tm.get(s) || 0) + 1); occMove(tm, x, e, slotOf(s, chOf(x, e), tOf(x))); l.push([x, s]); } else no++; }
  await batch(l, ([x, s]) => decide(x, e, 'yes', s), 'Prijedlog odabira'); audit(`Prijedlog odabira za praksu: ${e}, ${l.length}`, 'Uspješno'); S.ui.pkf = 'yes'; draw(); toast(`Predloženo: ${l.length}.${no ? ` Bez slobodnog termina: ${no}.` : ''}`);
}); };
ACT.pkDone = () => { const e = parOf(), a = applicants(e), n = a.filter(x => decOf(x, e).v === 'yes').length; notifyRole('admin', `${e}: odabir je gotov, primljeno ${n} od ${a.length}`, 'praksa'); audit(`Odabir za praksu je gotov: ${e}, primljeno ${n}`, 'Uspješno'); toast('Fakultet je obaviješten.'); };

/* administrator: pregled svih poslodavaca i objava */
const pubPlan = () => { const l = [], no = []; for (const x of all('praksa', q => q.status === 'sent' && tOf(q) === prk().term && !dupOf(q))) { const y = (x.choices || []).filter(c => decOf(x, c.e).v === 'yes'); y.length ? l.push({ x, c: y[0], t: slotOf(decOf(x, y[0].e).slot || y[0].start && y[0].slots?.[0], y[0], tOf(x)), more: y.length > 1 }) : no.push(x); } return { l, no }; };
function pickAdmin() {
  const tm = takenMap(), e = parOf(), pl = pubPlan();
  return h`${card('Odabir po poslodavcima', h`<div class="rows">${parts().map(p => { const a = applicants(p), y = a.filter(x => decOf(x, p).v === 'yes').length, w = a.filter(x => !decOf(x, p).v).length, c = frOn() ? 0 : sum(termini(p).map(t => t.cap)); return h`<button type="button" class="row ${p === e ? 'on' : ''}" data-key="pe-${p}" data-act="pkE" data-e="${p}">${logoN(p, 'sm')}<span><b>${p}</b><small>${plural(a.length, 'prijava', 'prijave', 'prijava')} · primljeno ${y}${c ? ` od ${c}` : ''}${all('employers', q => q.partner === p && q.approved !== false).length ? '' : ' · nema računa, odlučujete vi'}</small></span>${w > 0 && chip(`${w} čeka`, 'warn')}</button>`; })}</div>
    <footer>${(k => k > 0 && btn('pkRes', `Prihvati rezervirane (${k})`, { icon: 'check' }))(pkRes().length)}${btn('pubAsk', `Objavi raspored (${pl.l.length})`, { cls: 'pri', icon: 'send', dis: !pl.l.length })}<p class="muted">Do objave studenti ne vide odluke.</p></footer>`)}<div class="sech" id="pkTop"><h3>${e}</h3></div>${pickView(e)}`;
}
ACT.pkE = d => { S.ui.pkE = d.e; S.ui.pkf = ''; draw(); $('#pkTop')?.scrollIntoView({ behavior: 'smooth' }); };
ACT.pubAsk = () => openModal(() => { const { l, no } = pubPlan(), m = l.filter(q => q.more).length, z = l.filter(q => !q.t).length, bad = l.filter(q => q.t && !fitDays(q.t.visits, q.x)).length; return { title: 'Objavi raspored', body: h`<div class="rows flat">${[['Dobivaju mjesto', l.length], ['Ostaju bez mjesta', no.length]].map(([a, b]) => h`<div class="row"><span><b>${a}</b></span><b class="tm">${b}</b></div>`)}</div>
  ${m > 0 && h`<p class="note">${plural(m, 'student je primljen', 'studenta su primljena', 'studenata je primljeno')} na dva mjesta. ${m === 1 ? 'Dobiva' : 'Dobivaju'} svoj 1. odabir, a drugo mjesto se oslobađa.</p>`}${z > 0 && h`<p class="note">${plural(z, 'student nema', 'studenta nemaju', 'studenata nema')} termin. Datume ćete im upisati u Prijavama.</p>`}${bad > 0 && h`<p class="note">${plural(bad, 'student ima', 'studenta imaju', 'studenata ima')} termin izvan dana svojega smjera.</p>`}
  <p>Studenti s računom odmah dobivaju obavijest i vide mjesto, termin i kontakt osobu. Poslodavci vide mobitel i mail svojih studenata. Prijave se zatvaraju.</p>`, foot: h`${btn('close', 'Odustani')}${btn('pubGo', 'Objavi', { cls: 'pri', dis: !l.length })}` }; });
ACT.pubGo = async () => {
  const { l, no } = pubPlan(); closeModal(); await batch(l, ({ x, c, t }) => assign(x, { e: c.e, l: t?.l || c.l }, { ...(t ? { visits: t.visits, start: t.start, end: t.end, days: t.days } : {}), slot: t?.id || '', keep: true }), 'Objava rasporeda');
  await prkSave({ open: false, pub: now() }); no.forEach(x => notify(x.userId, 'Raspored prakse je objavljen. Za vas još tražimo mjesto.', 'praksa')); for (const e of parts()) { const n = l.filter(q => q.c.e === e).length; if (n) all('employers', q => q.partner === e).forEach(q => notifyEmp(q.id, `Raspored prakse je objavljen: ${plural(n, 'student', 'studenta', 'studenata')}`, 'praksa')); }
  audit(`Objavljen raspored prakse: ${l.length}`, 'Uspješno'); S.ui.pt = 'mjesta'; draw(); toast(`Raspored je objavljen: ${plural(l.length, 'student', 'studenta', 'studenata')}.`);
};

/* ---------- raspored i dolasci ---------- */
const dolOf = x => { const d = one('dolasci', x.id); return d && d.place === x.place ? d : { days: {}, note: '', ok: false }; };
const dolN = x => Object.values(dolOf(x).days).filter(v => v === 1).length;
const dolChip = x => { const n = dolN(x), d = dolOf(x); return d.ok ? chip(`Potvrđeno ${n}/${x.days || 12}`) : chip(`${n}/${x.days || 12} dana`, n ? '' : 'miss'); };
const placed = e => all('praksa', x => x.status !== 'sent' && tOf(x) === curT() && (!e || norm(x.place) === norm(e)));
const dolSave = (x, o) => { const d = dolOf(x); return put('dolasci', x.id, { place: x.place, days: d.days, note: d.note || '', ok: !!d.ok, by: S.uid, at: now(), ...o }); };
const toggleDay = (x, k, v) => { const days = { ...dolOf(x).days }; if (v === '' || days[k] === +v) delete days[k]; else days[k] = +v; return dolSave(x, { days }); };
ACT.dol = d => { const x = one('praksa', d.id); return toggleDay(x, d.k, d.v); };
ACT.dolNext = d => { const x = one('praksa', d.id), c = dolOf(x).days[d.k]; return toggleDay(x, d.k, c === undefined ? 1 : c === 1 ? 0 : ''); };
ACT.dolAll = d => { const x = one('praksa', d.id), days = { ...dolOf(x).days }; for (const k of datesOf(x)) if (k <= isoDay() && days[k] === undefined) days[k] = 1; return dolSave(x, { days }); };
ACT.dolNote = (d, el) => dolSave(one('praksa', d.id), { note: el.value.trim() }).then(() => { el._dirty = false; });
FORM.dolAdd = async (v, f) => { const x = one('praksa', v.id); if (!v.day) fail('Odaberite datum.'); if (v.day > isoDay()) fail('Datum je u budućnosti.'); await dolSave(x, { days: { ...dolOf(x).days, [v.day]: 1 } }); clean(f); };
ACT.dolOk = d => { const x = one('praksa', d.id), n = dolN(x), m = Number(x.days) || 12, go = async () => { await dolSave(x, { ok: true }); if (role() !== 'admin') notifyRole('admin', `${x.place} potvrđuje praksu: ${pName(x)}, ${n} dana`, 'praksa'); audit(`Potvrđena praksa: ${pName(x)}, ${n} od ${m} dana`, 'Uspješno'); toast('Praksa je potvrđena.'); if (role() === 'employer' && !pDone(x)) ACT.ankP({ id: x.id }); }; if (!n) fail('Prvo upišite dolaske.'); confirmBox('Potvrditi odrađenu praksu?', n < m ? `Upisano je ${n} od ${m} dana. Nakon potvrde izmjene može napraviti samo administrator.` : `Student je odradio ${n} dana. Nakon potvrde izmjene može napraviti samo administrator.`, 'Potvrdi', go); };
ACT.dolRe = d => dolSave(one('praksa', d.id), { ok: false });
ACT.stOpen = d => openModal(() => {
  const x = one('praksa', d.id); if (!x?.place) return null; const o = dolOf(x), n = dolN(x), m = Number(x.days) || 12, adm = role() === 'admin', lock = o.ok && !adm, ds = [...new Set([...datesOf(x), ...Object.keys(o.days)])].sort(), t = isoDay();
  return { title: pName(x), body: h`<p class="lead">${whoT(x)}</p><div class="rows flat">${[['Mjesto', choiceT({ e: x.place, l: x.loc })], ['Termin', [x.visits, term(x)].filter(Boolean).join(', ')], ['Napomena smjera', ruleOf(x)?.note], ['Mobitel', x.phone], ['E-mail', x.email]].map(([l, v]) => v && h`<div class="row"><span><small>${l}</small><b>${v}</b></span></div>`)}</div>
    <div class="acts">${x.phone && h`<a class="btn sm" href="tel:${x.phone.replace(/[^\d+]/g, '')}">${ico('phone')}Nazovi</a>`}${x.email && h`<a class="btn sm" href="mailto:${x.email.split(/[\s,;]+/)[0]}">${ico('send')}Pošalji mail</a>`}</div>
    <h4>Dolasci: ${n} od ${m} dana</h4>${bar(n / m * 100)}${termWarn(x) && h`<p class="note">${termWarn(x)}</p>`}${ds.length ? h`<div class="dds">${ds.map(k => { const v = o.days[k]; return h`<button type="button" class="dd ${v === 1 ? 'y' : v === 0 ? 'n' : ''}" data-key="dd-${k}" data-act="dolNext" data-id="${x.id}" data-k="${k}" aria-label="${fmtDay(k)}: ${v === 1 ? 'bio na praksi' : v === 0 ? 'nije došao' : 'nije upisano'}" ${raw(lock || k > t ? 'disabled' : '')}><span>${fmtWd(k)}</span>${v === 1 ? ico('check') : v === 0 ? ico('x') : h`<i></i>`}</button>`; })}</div><p class="muted">Dodir mijenja: bio na praksi, nije došao, nije upisano. Budući dani su zaključani.</p>` : h`<p class="muted">Termin još nije upisan.</p>`}
    ${!lock && h`<div class="acts">${btn('dolAll', 'Upiši sve dosadašnje dane', { cls: 'sm', icon: 'check', data: { id: x.id } })}</div><form data-form="dolAdd" class="inl"><input type="hidden" name="id" value="${x.id}"><label class="f" for="daD"><span>Zamjenski dan</span><input id="daD" name="day" type="date" max="${t}"></label>${btn('', 'Dodaj', { type: 'submit' })}</form>`}
    ${upTxt(x) && !adm && h`<p class="muted">${upTxt(x)}</p>`}${ishDet(x)}${field('dnT', 'Napomena', o.note, { area: 2, change: 'dolNote', attr: `data-id="${x.id}" maxlength="600" ${lock ? 'disabled' : ''}`, hint: 'Vide je student, mentor i administrator.' })}`,
    foot: h`${!adm && upBtn(x)}${o.ok ? h`${chip('Praksa je potvrđena')}${!pDone(x) && btn('ankP', 'Ocijeni studenta', { cls: 'pri', icon: 'edit', data: { id: x.id } })}${adm && btn('dolRe', 'Ponovno otvori', { data: { id: x.id } })}` : btn('dolOk', 'Potvrdi odrađenu praksu', { cls: 'pri', icon: 'check', data: { id: x.id } })}` };
}, { wide: true });
function schedView(l, act) {
  const g = new Map(); for (const x of [...l].sort((a, b) => (a.start || '9').localeCompare(b.start || '9') || (a.loc || '').localeCompare(b.loc || '', 'hr') || pName(a).localeCompare(pName(b), 'hr'))) { const k = [x.start, x.end, x.visits, x.loc].join('|'); g.has(k) ? g.get(k).push(x) : g.set(k, [x]); }
  return [...g].map(([k, a]) => h`<details class="grp" data-key="sg-${a[0].place}-${k}" ${raw(g.size < 5 ? 'open' : '')}><summary><span><b>${a[0].loc || a[0].place}</b><small>${[a[0].visits, term(a[0])].filter(Boolean).join(', ') || 'termin nije upisan'}</small></span>${chip(plural(a.length, 'student', 'studenta', 'studenata'), 'soft')}</summary><div class="rows">${a.map(x => h`<button type="button" class="row" data-key="s-${x.id}" data-act="${act}" data-id="${x.id}"><span><b>${pName(x)}</b><small>${whoT(x)}</small>${act !== 'stuOpen' && dayWarn(x) && h`<small class="bad">${dayWarn(x)}</small>`}</span>${dolChip(x)}</button>`)}</div></details>`);
}
function schedAdmin() {
  const f = S.ui.sF || '', es = [...new Set([...parts(), ...placed().map(x => x.place)])].filter(e => (!f || e === f) && placed(e).length), all0 = placed(f), ok = all0.filter(x => dolOf(x).ok);
  return h`<div class="stats">${stat('people', 'Raspoređeno', all0.length, curT())}${stat('calendar', 'Danas na praksi', all0.filter(x => datesOf(x).includes(isoDay())).length, fmtDay(isoDay()))}${stat('check', 'Potvrdio poslodavac', ok.length, `${ok.filter(x => x.status !== 'done').length} čeka završetak`)}</div>
    <div class="filters card">${field('sfE', 'Poslodavac', f, { opts: [['', 'Svi'], ...parts()], change: 'sF' })}<div class="acts">${ok.some(x => x.status !== 'done') && btn('okDone', 'Završi sve potvrđene', { icon: 'check' })}${btn('pCsv', 'Izvezi Excel', { icon: 'download' })}</div></div>
    ${es.length ? es.map(e => { const a = placed(e); return card(h`<span class="ct">${logoN(e, 'sm')}${e}</span>`, schedView(a, 'stOpen'), { side: chip(`${a.length}`, 'soft') }); }) : empty('pin', 'Još nema rasporeda', 'Rasporedite studente u Prijavama ili objavite raspored iz Odabira.')}`;
}
ACT.sF = (d, el) => { S.ui.sF = el.value; draw(); };
ACT.okDone = () => { const a = placed(S.ui.sF || '').filter(x => dolOf(x).ok && x.status !== 'done'); ankFinish(a, async l => { await batch(l, async x => { await patch('praksa', x.id, { status: 'done' }); notify(x.userId, 'Vaša stručna praksa je završena.', 'praksa'); }, 'Spremanje'); toast('Spremljeno.'); }); };

/* ---------- zaslon poslodavca ---------- */
function prkEmp() {
  const e = myEmp()?.partner; if (!e) return h`${waitNote()}${empty('cap', 'Niste uključeni u stručnu praksu', 'Želite li primati studente na praksu, javite se administratoru Fakulteta.', btn('go', 'Otvori poruke', { icon: 'chat', data: { to: 'poruke' } }))}`;
  const pick = prk().pick !== false, l = placed(e), w = pick ? applicants(e).filter(x => !decOf(x, e).v).length : 0, tab = pick ? S.ui.pe || (w && !l.length ? 'odabir' : 'raspored') : 'raspored', t = isoDay(), td = l.filter(x => !dolOf(x).ok && datesOf(x).includes(t));
  const top = h`<div class="tabsx" role="tablist">${[['raspored', 'Moji studenti'], pick && ['odabir', `Odabir${w ? ` (${w})` : ''}`]].filter(Boolean).map(([k, n]) => h`<button type="button" role="tab" aria-selected="${tab === k ? 'true' : 'false'}" data-act="pe" data-t="${k}">${n}</button>`)}</div>`;
  if (tab === 'odabir') return h`${top}${pickView(e)}`;
  return h`${top}${termSel()}${ankPCard()}<div class="stats">${stat('people', 'Studenti na praksi', l.length, curT())}${stat('calendar', 'Danas dolazi', td.length, fmtDay(t))}${stat('check', 'Potvrđena praksa', l.filter(x => dolOf(x).ok).length, `od ${l.length}`)}</div>
    ${td.length > 0 && card(`Danas, ${fmtDay(t)}`, h`<div class="rows">${td.map(x => { const v = dolOf(x).days[t]; return h`<div class="row wrap" data-key="td-${x.id}"><span><button type="button" class="lnk" data-act="stOpen" data-id="${x.id}"><b>${pName(x)}</b><small>${x.loc}</small></button></span><div class="acts">${btn('dol', 'Došao/la', { cls: `sm ${v === 1 ? 'pri' : ''}`, icon: 'check', data: { id: x.id, k: t, v: 1 } })}${btn('dol', 'Nije', { cls: `sm ${v === 0 ? 'red' : ''}`, data: { id: x.id, k: t, v: 0 } })}</div></div>`; })}</div>`)}
    ${l.filter(upOk).length > 1 && h`<div class="acts">${upAllBtn(l)}</div>`}${l.length ? card('Raspored po terminima', schedView(l, 'stOpen')) : empty('cap', 'Još nema raspoređenih studenata', 'Vidjet ćete ih čim fakultet objavi raspored.')}
    <p class="muted">Podatke studenata koristite samo za organizaciju prakse.</p>`;
}
ACT.pe = d => { S.ui.pe = d.t; draw(); };
/* sažetak na nadzornoj ploči poslodavca */
function prkEmpCard() { const e = myEmp()?.partner; if (!e || !act(myEmp())) return ''; const l = placed(e), w = prk().pick !== false ? applicants(e).filter(x => !decOf(x, e).v).length : 0, n = l.filter(x => !dolOf(x).ok && datesOf(x).includes(isoDay())).length; return l.length || w ? card('Stručna praksa', h`<div class="rows">${l.length > 0 && h`<button type="button" class="row" data-act="peGo" data-t="raspored"><span><b>${plural(l.length, 'student', 'studenta', 'studenata')} na praksi</b><small>${n ? `danas dolazi ${n}` : 'danas nitko ne dolazi'}</small></span>${ico('arrow')}</button>`}${w > 0 && h`<button type="button" class="row" data-act="peGo" data-t="odabir"><span><b>${plural(w, 'prijava čeka', 'prijave čekaju', 'prijava čeka')} vašu odluku</b><small>${prk().term}</small></span>${ico('arrow')}</button>`}</div>`) : ''; }
ACT.peGo = d => { S.ui.pe = d.t; go('praksa'); };

/* ---------- student ---------- */
/* termini koji odgovaraju danima smjera; student označi sve koji mu odgovaraju */
function termPick(x) {
  const e = S.ui.prE ?? x.choices?.[0]?.e, p = prk().employers.find(q => q.n === e); if (!p) return '';
  const l = S.ui.prL ?? (p.loc.length === 1 ? p.loc[0] : x.choices?.[0]?.e === e ? x.choices[0].l : ''), q = { program: S.ui.prP ?? x.program, mode: S.ui.prN ?? x.mode ?? PNACIN[0], year: x.year }, r = ruleOf(q), v = ruleV(q), a = termini(e); if (!q.program && !isIzv(q)) return a.length ? h`<p class="muted wide">Odaberite smjer studija da vidite svoje termine.</p>` : '';
  const o = slotsFor(q, e, l), b = o.filter(k => k.f === o[0].f).map(k => k.t).sort((m, n) => m.start.localeCompare(n.start)), on = x.choices?.[0]?.slots || [];
  return h`<div class="wide stack" data-key="tp">${v && h`<p class="note ok"><span>Studenti vašeg smjera na praksu idu: <b>${v.toLowerCase()}</b>.${r?.note && ` ${r.note}`}</span></p>`}${a.length > 0 && (b.length ? h`<fieldset><legend>Koji termini vam odgovaraju?</legend><div class="tps">${b.map(t => h`<label class="tp" for="pt-${t.id}" data-key="tp-${t.id}"><input type="checkbox" id="pt-${t.id}" name="t_${t.id}" ${raw(on.includes(t.id) ? 'checked' : '')}><span><b>${t.visits}, ${term(t)}</b><small>${[t.l, plural(t.cap, 'mjesto', 'mjesta', 'mjesta'), t._n ? `prijavljeno ${t._n}` : ''].filter(Boolean).join(' · ')}</small></span></label>`)}</div><small class="muted">Označite sve koji vam odgovaraju. Konačan termin objavljuje fakultet.</small></fieldset>` : h`<p class="note"><span>Za dane vašeg smjera ovdje još nema termina. Možete se svejedno prijaviti.</span></p>`)}</div>`;
}
ACT.prLoc = (d, el) => { S.ui.prL = toChoice(el.value)?.l || ''; S.ui.prS = undefined; draw(); };
ACT.prProg = (d, el) => { S.ui[{ mode: 'prN', year: 'prY' }[el.name] || 'prP'] = el.value; draw(); };
function dolStudent(x) { const d = dolOf(x), n = dolN(x), ds = [...new Set([...datesOf(x), ...Object.keys(d.days)])].sort(); return ds.length > 0 && h`<details class="grp" data-key="ds"><summary><span><b>Dani dolaska</b><small>${n ? `poslodavac je potvrdio ${n} od ${x.days || 12}` : 'poslodavac još nije upisao dolaske'}</small></span>${d.ok && chip('Praksa potvrđena')}</summary><div class="dds pad">${ds.map(k => { const v = d.days[k]; return h`<span class="dd ${v === 1 ? 'y' : v === 0 ? 'n' : ''}"><span>${fmtWd(k)}</span>${v === 1 ? ico('check') : v === 0 ? ico('x') : h`<i></i>`}</span>`; })}</div>${d.note && h`<p class="pad muted">${d.note}</p>`}</details>`; }
const dolMentor = i => { const d = one('dolasci', i?.praksaId); return d ? h`<p class="muted">Poslodavac je potvrdio ${plural(Object.values(d.days || {}).filter(v => v === 1).length, 'dan', 'dana', 'dana')}${d.ok ? ' i cijelu praksu' : ''}.</p>` : ''; };

/* ---------- link za prijavu: /praksa ili /praksa/zito ---------- */
const plink = () => { const p = mem.get('pl', null); return p && now() - p.at < 864e5 ? p : null; };
const plName = p => prk().employers.find(e => pKey(e.n) === p?.k)?.n || '';
function plRead() { const q = new URLSearchParams(location.search); if (!q.has('praksa')) return; const k = q.get('praksa').toLowerCase(); mem.set('pl', { k: /^[a-z0-9]{1,40}$/.test(k) ? k : '', at: now() }); S.ui.role = 'student'; history.replaceState(null, '', location.pathname); }
function plUse(u) { const p = plink(); if (!p) return; mem.del('pl'); if (u.role !== 'student') return; S.route = 'praksa'; if (prOpen()) S.ui.prE = plName(p) || undefined; }
const plNote = () => { const p = plink(); return p && h`<p class="note ok"><span><b>Prijava za stručnu praksu${plName(p) && `: ${plName(p)}`}</b><br>Prijavite se ili izradite račun, a zatim ispunite obrazac.</span></p>`; };
