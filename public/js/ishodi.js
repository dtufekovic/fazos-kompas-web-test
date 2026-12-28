'use strict';
/* Nositelji kolegija i ishodi učenja po smjeru. Podaci stoje u bazi (settings/ishodi): s[smjer] = [zimski, ljetni], svaki { h: nositelj, l: izvođač, hid, lid: računi, o: ishodi }. */

const ishD = () => one('settings', 'ishodi') || {}, isho = () => ishD().s || {};
const isDip = x => /^Diplomski/.test(x?.program || '') || /^2\./.test(x?.year || '');
/* preddiplomski: I-I i I-II, diplomski: II-I i II-II; prvi je u zimskom, drugi u ljetnom semestru */
const kIx = x => { const c = x?.course || '', d = isDip(x); return d ? /\(II-II?\)/.test(c) ? +/\(II-II\)/.test(c) : +isLj(x.term || prk().term) : +/\(I-II\)/.test(c); };
const kolOf = x => KOLEGIJI[(isDip(x) ? 2 : 0) + (isLj(x.term || prk().term) ? 1 : 0)], kNm = (dip, k) => `Stručna praksa ${dip ? 'II' : 'I'}-${k ? 'II' : 'I'}`;
const ishOf = x => isho()[x?.program]?.[kIx(x)], ishI = i => i?.prog ? isho()[i.prog]?.[i.kx || 0] : null;
/* ime bez titula, da se prepozna i kad se redoslijed ili titula razlikuju */
const bare = n => norm(String(n || '').split(',')[0]).split(/\s+/).filter(w => w && !w.endsWith('.')).sort().join(' ');
const accOk = id => { const u = id && one('users', id); return u && act(u) ? id : ''; };
/* dnevnik odobrava izvođač, a ako ga nema nositelj; nositelj uvijek vidi dnevnik */
function menOf(x) { const i = ishOf(x), hid = accOk(i?.hid), mid = accOk(x?.mentorId) || accOk(i?.lid) || hid || accOk(prk().mentorId); return { mid, hid: hid && hid !== mid ? hid : '' }; }
const isMine = d => !!S.uid && (d.mentorId === S.uid || d.holderId === S.uid);
const menNm = i => i?.mentorId ? nameOf(i.mentorId) : ishI(i)?.l || ishI(i)?.h || 'još nije dodijeljen';
const ishSave = o => { const { id, ...r } = ishD(); return put('settings', 'ishodi', { ...clone(r), ...o }); };
/* ime s titulom kako piše na popisu nositelja, izvođača ili u pripremljenom profilu */
const titled = n => { const b = bare(n); return b.includes(' ') && [...Object.values(isho()).flat().flatMap(c => [c?.h, c?.l]), ...all('invites', x => x.kind === 'profil').map(x => x.name)].find(x => x && bare(x) === b) || n; };
/* povezuje račun mentora s kolegijima na kojima piše njegovo ime, zatim otvara ili dopunjava dnevnike */
async function ishBind(us) {
  const s = clone(isho()); let n = 0;
  for (const u of us) { const b = bare(u.name); if (u.role !== 'mentor' || !b) continue; if (pure(u.name) === u.name && titled(u.name) !== u.name) await patch('users', u.id, { name: titled(u.name) }); for (const c of Object.values(s).flat()) { if (bare(c.h) === b && !accOk(c.hid)) { c.hid = u.id; n++; } if (c.l && bare(c.l) === b && !accOk(c.lid)) { c.lid = u.id; n++; } } }
  if (n) { await ishSave({ s }); await ishSync(); } return n;
}
const ishTodo = () => { const g = new Set(all('internships', i => ghost(i.userId)).map(i => i.praksaId)); return all('praksa', x => x.place && x.start && x.status !== 'done' && (x.userId ? one('users', x.userId) : g.has(x.id))); };
async function ishSync() { let n = 0; for (const x of ishTodo()) n += await prkIntern(x) || 0; return n; }
/* tko je na kojem kolegiju, za popis i za odobravanje registracije */
function ishPeople() {
  const m = new Map(), t = all('praksa', x => tOf(x) === curT());
  const s = isho(); for (const p of [...SMJEROVI.filter(p => s[p]), ...Object.keys(s).filter(p => !SMJEROVI.includes(p))]) s[p].forEach((c, k) => { for (const r of ['h', 'l']) { if (!c[r]) continue; const b = bare(c[r]), o = m.get(b) || { b, n: c[r], h: new Set(), l: new Set(), id: '', st: new Set() }; o[r].add(p); o.id ||= accOk(c[r + 'id']); t.forEach(x => x.program === p && kIx(x) === k && o.st.add(x.id)); m.set(b, o); } });
  return [...m.values()].sort((a, b) => b.st.size - a.st.size);
}
const ishRole = o => [['h', 'nositelj'], ['l', 'izvođač']].filter(([r]) => o[r].size).map(([r, l]) => { const g = [[/^Pred/, 'preddipl.'], [/^Dipl/, 'dipl.']].map(([q, d]) => [[...o[r]].filter(p => q.test(p)).map(p => shortP(p).replace(/, (pred)?dipl\.$/, '')), d]).filter(z => z[0].length); return `${l}: ${g.map(([a, d]) => `${a.join(', ')} (${d})`).join('; ')}`; }).join(' · ');
const ishWho = n => { const o = ishPeople().find(q => q.b === bare(n)); return o ? ishRole(o) : ''; };

/* ---------- prikaz studentu, mentoru i poslodavcu ---------- */
const ishCov = i => { const c = {}; for (const l of i ? logsOf(i) : []) for (const k of l.ish || []) c[k] = (c[k] || 0) + 1; return c; };
const ishMen = o => [o.h && `nositelj: ${o.h}`, o.l && `izvođač: ${o.l}`].filter(Boolean).join(', ');
const ishList = (o, c) => h`<ol class="ish">${o.o.map((t, k) => h`<li class="${c?.[k] ? 'on' : ''}"><span>${t}${c?.[k] > 0 && h`<small>u dnevniku ${plural(c[k], 'dan', 'dana', 'dana')}</small>`}</span></li>`)}</ol>`;
/* o = ishodi kolegija, n = naziv, i = praksa s dnevnikom */
function ishCard(o, n, i) {
  if (!o?.o?.length) return ''; const c = ishCov(i), k = o.o.filter((_, j) => c[j]).length;
  return card('Ishodi učenja', h`<div class="pad stack"><p><b>${n}</b>${ishD().e && `, ${ishD().e} ECTS`}<br><span class="muted">${ishMen(o)}</span></p>${i && h`${bar(k / o.o.length * 100)}<p class="muted">U dnevniku je ${k} od ${o.o.length} ishoda.</p>`}${i?.ishW?.length > 0 && h`<p>Nastavnik je u Word obrascu označio ostvarene ishode: <b>${i.ishW.map(j => j + 1).join(', ')}</b>.</p>`}${ishList(o, i && c)}</div>`);
}
const ishDet = x => { const o = ishOf(x); return o?.o?.length > 0 && h`<details class="grp" data-key="ish"><summary><span><b>Što student treba naučiti</b><small>${kNm(isDip(x), kIx(x))}, ${plural(o.o.length, 'ishod', 'ishoda', 'ishoda')}</small></span></summary><div class="pad">${ishList(o)}</div></details>`; };
/* odabir ishoda u zapisu dnevnika */
const ishPick = (x, l, lock) => { const o = ishI(x)?.o || [], s = l.ish || []; return o.length > 0 && h`<fieldset class="wide ishp"><legend>Ishodi učenja</legend><p class="muted">Označite što ste taj dan vježbali.</p>${o.map((t, k) => h`<label for="ish-${k}"><input type="checkbox" id="ish-${k}" name="ish_${k}" ${raw(s.includes(k) ? 'checked' : '')} ${raw(lock ? 'disabled' : '')}><span>${t}</span></label>`)}</fieldset>`; };
const ishRead = f => [...f.querySelectorAll('[name^="ish_"]:checked')].map(e => +e.name.slice(4));
const ishTags = (x, l) => { const o = ishI(x)?.o || [], s = (l.ish || []).filter(k => o[k]); return s.length > 0 && h`<p><b>Ishodi učenja:</b></p><ul class="ishu">${s.map(k => h`<li>${o[k]}</li>`)}</ul>`; };

/* ---------- administrator ---------- */
function ishAdmin() {
  const s = isho(), P = ishPeople(), t = all('praksa', x => tOf(x) === curT()), un = ishTodo().filter(x => !all('internships', i => i.praksaId === x.id).length), free = mentors().filter(m => !P.some(o => o.id === m.id));
  const row = p => { const c = s[p], n = t.filter(x => x.program === p).length, m = c && [...new Set(c.flatMap(q => [q.h, q.l]).filter(Boolean))].join(', '); return h`<button type="button" class="row" data-key="${p}" data-act="ishEdit" data-p="${p}"><span><b>${shortP(p).replace(/, (pred)?dipl\.$/, '')}</b><small>${m || 'nositelj i ishodi nisu upisani'}</small></span>${n > 0 && chip(plural(n, 'student', 'studenta', 'studenata'), 'soft')}${ico('edit')}</button>`; };
  return h`${un.length > 0 && h`<div class="note ok"><span><b>${plural(un.length, 'student nema', 'studenta nemaju', 'studenata nema')} otvoren dnevnik.</b><br>Imaju račun, mjesto i početak prakse.</span>${btn('ishGo', 'Otvori dnevnike', { cls: 'sm pri', icon: 'book' })}</div>`}
    <div class="two w"><div class="stack">${card('Nositelji i izvođači', P.length ? h`<div class="rows">${P.map(o => h`<div class="row wrap" data-key="ip-${o.b}"><span><b>${o.n}</b><small>${ishRole(o)}</small><small>${plural(o.st.size, 'student', 'studenta', 'studenata')}, ${curT()}</small></span>${o.id ? chip('Ima račun') : h`${chip('Nema račun', 'warn')}<div class="acts">${btn('ishInv', 'Kopiraj poziv', { cls: 'sm', icon: 'copy', data: { b: o.b } })}${free.length > 0 && btn('ishLink', 'Poveži', { cls: 'sm', data: { b: o.b } })}</div>`}</div>`)}</div><p class="pad muted">Kad se nastavnik registrira kao mentor pod svojim imenom i odobrite ga, sam se povezuje sa svojim smjerovima i studentima. Odmah vidi sve svoje studente i raspored, a dnevnike kad se studenti registriraju. Dnevnik odobrava izvođač, a ako ga nema nositelj. Nositelj uvijek vidi dnevnike.</p>` : h`<p class="pad muted">Još nije upisan nijedan nositelj.</p>`)}</div>
    <div class="stack">${deanCard()}${[['Preddiplomski', /^Preddiplomski/], ['Diplomski', /^Diplomski/]].map(([n, r]) => card(n, h`<div class="rows">${SMJEROVI.filter(p => r.test(p)).map(row)}</div>`, { side: chip(`${kNm(n[0] === 'D', 0).slice(15)} i ${kNm(n[0] === 'D', 1).slice(15)}`, 'soft') }))}</div></div>`;
}
ACT.ishGo = async () => { const n = await ishSync(); toast(n ? `Dnevnici su otvoreni: ${n}.` : 'Svi dnevnici su već otvoreni.'); };
ACT.ishInv = d => { const o = ishPeople().find(q => q.b === d.b); return copy(`Poštovani,\n\notvoren je FAZOS KOMPAS, stranica za stručnu praksu. Upisani ste za: ${ishRole(o)}.\n\nMolim Vas da se registrirate na ${location.origin}: odaberite Mentor i upišite svoje ime i prezime. Kad odobrim registraciju, vidjet ćete svoje studente i njihove dnevnike prakse.\n\nSrdačan pozdrav`, 'Poziv je kopiran.'); };
ACT.ishLink = d => openModal(() => { const o = ishPeople().find(q => q.b === d.b), P = ishPeople(); return o && { title: o.n, body: h`<form data-form="ishLink" id="ilF"><input type="hidden" name="b" value="${d.b}">${field('ilU', 'Račun mentora', '', { name: 'u', opts: mentors().filter(m => !P.some(q => q.id === m.id)).map(m => [m.id, `${m.name} · ${m.email}`]), hint: 'Koristite samo ako se ime u računu razlikuje od imena na popisu.' })}</form>`, foot: h`<button type="submit" form="ilF" class="btn pri">Poveži</button>` }; });
FORM.ishLink = async v => { if (!v.u) fail('Odaberite račun.'); const s = clone(isho()); for (const c of Object.values(s).flat()) { if (bare(c.h) === v.b) c.hid = v.u; if (c.l && bare(c.l) === v.b) c.lid = v.u; } const tu = one('users', v.u), tn = ishPeople().find(q => q.b === v.b)?.n.match(/^(?:[^\s.]+\.\s*)+/)?.[0].trim(); closeModal(); await ishSave({ s }); if (tn && pure(tu.name) === tu.name) await patch('users', tu.id, { name: `${tn} ${tu.name}` }); await ishSync(); audit(`Povezan mentor: ${nameOf(v.u)}`, 'Uspješno'); toast('Mentor je povezan sa svojim smjerovima.'); };
/* promijeni li se titula na popisu, mijenja se i uz račun */
async function ishTit(a, b) { for (const k of [0, 1]) for (const [q, id] of [['h', 'hid'], ['l', 'lid']]) { const n = b[k]?.[q], u = one('users', b[k]?.[id]); if (n && u && n !== a[k]?.[q] && bare(n) === bare(u.name) && n !== u.name) await patch('users', u.id, { name: n }); } }
ACT.ishEdit = d => openModal(() => { const dip = /^Diplomski/.test(d.p), c = isho()[d.p] || [{}, {}]; return { title: shortP(d.p), body: h`<form data-form="ish" id="ishF" class="grid2"><input type="hidden" name="p" value="${d.p}">${[0, 1].map(k => h`<h4 class="wide">${kNm(dip, k)}, ${k ? 'ljetni' : 'zimski'} semestar</h4>${field('ih' + k, 'Nositelj', c[k]?.h, { name: 'h' + k })}${field('il' + k, 'Izvođač', c[k]?.l, { name: 'l' + k, hint: 'Samo ako nije isti kao nositelj.' })}${field('io' + k, 'Ishodi učenja', (c[k]?.o || []).join('\n'), { name: 'o' + k, area: 12, wide: 1, hint: k ? '' : 'Jedan ishod po retku. Dok studenti vode dnevnik ne mijenjajte redoslijed, jer se zapisi vežu uz broj ishoda.' })}`)}</form>`, foot: h`<button type="submit" form="ishF" class="btn pri">Spremi</button>` }; }, { wide: true });
FORM.ish = async v => {
  const s = clone(isho()), old = s[v.p] || [{}, {}], ln = t => String(t || '').split('\n').map(x => x.replace(/^\s*\d{1,2}[.)]\s+/, '').trim()).filter(Boolean).slice(0, 12);
  s[v.p] = [0, 1].map(k => ({ h: v['h' + k] || '', l: v['l' + k] || '', o: ln(v['o' + k]), hid: bare(v['h' + k]) === bare(old[k]?.h) ? old[k]?.hid || '' : '', lid: v['l' + k] && bare(v['l' + k]) === bare(old[k]?.l) ? old[k]?.lid || '' : '' }));
  await ishSave({ s }); closeModal(); await ishTit(old, s[v.p]); if (!await ishBind(mentors())) await ishSync(); audit(`Ishodi učenja: ${shortP(v.p)}`, 'Uspješno'); toast('Spremljeno.');
};
