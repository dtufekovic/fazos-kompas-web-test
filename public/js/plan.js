'use strict';
/* Kako biti konkurentniji: što treba riješiti prije prijave, što traže stvarni oglasi, a kandidat nema, i čime se može istaknuti. */

/* savjet kako steći i dokazati vještinu; redoslijed je važan */
const HOW = [
  [/excel|tablic/, 'Napravite tablicu troška po hektaru s formulama i grafikonom, pa je navedite kao projekt.'], [/power ?bi/, 'Od podataka s prakse složite izvještaj s tri grafikona. Power BI Desktop je besplatan.'],
  [/\bq?gis\b|kartir/, 'Ucrtajte parcele jednog gospodarstva u besplatni QGIS i izračunajte površine.'], [/pesticid|prskal|zastit\w* bilj|zastit\w* nasad|herbicid/, 'Završite izobrazbu za sigurno rukovanje i pravilnu primjenu pesticida i upišite je u Certifikate.'],
  [/vozack|\bb kategor|\bf kategor/, 'Upišite kategorije koje imate. Za teren se najčešće traži B, a za traktor F.'], [/englesk|njemack|talijansk|madarsk|jezik/, 'Upišite razinu za svih pet jezičnih vještina i uvježbajte predstavljanje od dvije minute na tom jeziku.'],
  [/\beu\b|natjecaj|fond/, 'Odaberite jedan otvoreni poljoprivredni natječaj i napišite sažetak projekta na jednoj stranici.'], [/poslovn\w* plan|trosk|kalkulac|financ|racunovod/, 'Izradite kalkulaciju jedne kulture: prihod, varijabilni troškovi i dobit po hektaru.'],
  [/trzist|cijen|analitik/, 'Četiri tjedna pratite cijenu jedne kulture i u pet rečenica objasnite što ju je promijenilo.'], [/tlo|tla\b|uzorkov|gnojidb/, 'Uzmite uzorke tla na praksi i iz nalaza složite preporuku gnojidbe.'],
  [/plodored/, 'Složite četverogodišnji plodored za stvarno gospodarstvo i obrazložite ga.'], [/precizn|navoden|dron|navigac|\bgps\b/, 'Zamolite mentora da vam pokaže rad s navigacijom ili kartama i zapišite što ste sami podesili.'],
  [/stroj|priklj|mehaniz|servis/, 'Popišite strojeve kojima ste radili, podešavanja koja znate i približan broj sati.'], [/hranidb/, 'Izračunajte obrok za jednu kategoriju životinja i usporedite ga s obrokom na farmi.'],
  [/dobrobit|biosigur/, 'Napravite kontrolnu listu za jednu farmu i opišite što biste promijenili.'], [/goved|muz|mlij|svinj|perad|ovc|koz/, 'Na farmi pratite nekoliko pokazatelja stada i opišite jedan zaključak.'],
  [/rezidb|vinograd|nasad|vocn|voce/, 'Odradite rezidbu uz iskusnu osobu i upišite nasad, sortu i broj trsova ili stabala.'], [/berb|podrum|senzorn|vin[ao]/, 'Pratite jednu seriju od berbe do punjenja i vodite bilješke.'],
  [/prodaj|pregovar|komercij|kupc/, 'Opišite jednu prodaju ili pregovor: što ste ponudili i kako je završilo.'], [/tim|komunik|organiz|vodenj\w* ljud/, 'Dodajte primjer: koliko je ljudi bilo, koja je bila vaša uloga i kakav je rezultat.'],
  [/evidenc|dokument|haccp|sljediv|administr/, 'Uredan dnevnik prakse već je dokaz. Napišite koje ste evidencije vodili.'], [/teren/, 'Upišite koliko ste dana radili na terenu i koje ste poslove radili sami.']
];
const howTo = t => HOW.find(([re]) => re.test(norm(t)))?.[1] || 'Potražite kolegij, radionicu ili zadatak na praksi gdje to možete raditi, pa primjer upišite u životopis.';
const plKey = t => fileName(t).slice(0, 60);
/* što traže otvoreni oglasi koji odgovaraju smjeru */
function market(u) {
  const op = openJobs().filter(j => j.type !== 'Stipendija'), rel = op.filter(j => !j.programs?.length || j.programs.includes(u.program)), js = rel.length ? rel : op, c = new Map(), t = cvText(u);
  for (const j of js) { const m = match(u, j); for (const s of j.skills || []) { const k = norm(s), x = c.get(k) || { t: s, n: 0, gain: 0, have: m.hits.includes(s) }; x.n++; x.gain = Math.max(x.gain, Math.round(55 / j.skills.length)); c.set(k, x); } }
  const sk = [...c.values()].sort((a, b) => b.n - a.n || b.gain - a.gain), base = (KW.find(([re]) => re.test(norm(u.program)))?.[1] || []).filter(k => !t.includes(norm(k)) && ![...c.keys()].some(q => q.includes(norm(k)) || norm(k).includes(q))).map(k => ({ t: k[0].toUpperCase() + k.slice(1), n: 0, gain: 0 }));
  return { js, n: js.length, have: sk.filter(x => x.have), miss: [...sk.filter(x => !x.have), ...base.slice(0, Math.max(0, 6 - sk.filter(x => !x.have).length))] };
}
const numEnt = u => { const cv = cvOf(u); return [...(cv.work || []), ...(cv.projects || [])].filter(x => x.title && hasNum([x.desc, x.wins].join(' '))).length; };
/* [riješeno, naslov, objašnjenje, akcija, podaci] */
function mustList(u) {
  const cv = cvOf(u), p = cv.personal || {}, alum = u.role === 'alumni', ms = cvMissing(u), lg = (cv.lang || []).filter(x => !isNat(x)), iv = factsOf(u).iv, vis = u.consents?.employers && !u.shield && u.open !== false;
  return [
    [cvPct(u) >= 80, 'Životopis popunjen barem 80%', ms.length ? `Sada je ${cvPct(u)}%. Nedostaje: ${ms.slice(0, 3).join(', ')}.` : `Sada je ${cvPct(u)}%.`, 'go', { to: 'cv' }],
    [!!((p.phone || u.phone) && (p.email || u.email)), 'Mobitel i e-mail', 'Bez njih vas poslodavac ne može pozvati.', 'go', { to: 'profil' }],
    [numEnt(u) > 0, alum ? 'Radno iskustvo s rezultatom u brojkama' : 'Praksa, posao ili projekt s brojkom', alum ? 'Npr. površina, ušteda, broj kupaca ili rok.' : 'Vrijedi i rad na obiteljskom gospodarstvu: hektari, grla, uzorci, dani.', 'go', { to: 'cv' }],
    [lg.some(x => ['listen', 'read', 'talk', 'speak', 'write'].some(k => x[k])), 'Strani jezik s razinom', 'Upišite razine od A1 do C2, ne samo naziv jezika.', 'go', { to: 'cv' }],
    [!!(u.seek?.length && (!alum || degOf(u))), 'Obrazovanje i kakav posao tražite', 'Poslodavci po tome filtriraju kandidate u Talent Radaru.', 'planWork', {}],
    [!!vis, 'Vidljivost poslodavcima', 'Uključite privolu ako želite da vas poslodavci sami pronađu.', 'go', { to: 'privatnost' }],
    [letters().some(x => !/\[[^\]\n]{4,90}\]/.test(x.text)), 'Motivacijsko pismo za konkretan oglas', 'Jedno pismo za sve oglase prepozna se odmah.', 'go', { to: 'pisma' }],
    [iv >= 60, 'Vježba razgovora s barem 60 bodova', iv ? `Najbolji rezultat: ${iv}.` : 'Prođite pet pitanja prije pravog razgovora.', 'planIv', {}]
  ];
}
function plusList(u) {
  const cv = cvOf(u), f = factsOf(u), alum = u.role === 'alumni', x = internOf(u.id);
  return [
    [f.rec > 0, alum ? 'Preporuka bivšeg nadređenog ili mentora' : 'Preporuka mentora s prakse', 'Zatražite je odmah nakon dobro odrađenog zadatka.', 'go', { to: 'mentorstva' }],
    [f.pass >= 2, 'Dvije potvrđene aktivnosti u Career Passportu', 'Radionice, stručni skupovi i volontiranje.', 'go', { to: 'passport' }],
    ...(alum ? [[(cv.certs || []).some(c => +(c.from || '').slice(0, 4) >= new Date().getFullYear() - 3), 'Certifikat ili tečaj iz zadnje tri godine', 'Pokazuje da i nakon studija učite.', 'go', { to: 'cv' }]] : [[!!x && f.hrs > 0, 'Uredan dnevnik prakse s odobrenim satima', 'To je najjači dokaz da znate raditi, a ne samo učiti.', 'go', { to: 'dnevnik' }]]),
    [!!(cv.personal?.linkedin), 'LinkedIn u životopisu', 'Tekst profila možete izraditi u Moj CV, Pisanje.', 'go', { to: 'cv' }],
    [Object.keys(LNGN).some(l => u.cvTr?.[l] && !trLeft(u, l)), 'Životopis na engleskom ili njemačkom', 'Traže ga strane tvrtke i veliki dobavljači.', 'go', { to: 'cv' }],
    [all('bookings', b => b.userId === u.id).length > 0, 'Osobni susret s poslodavcem', 'Rezervirajte Speed Dating termin.', 'go', { to: 'dogadaji' }]
  ];
}
/* koraci za jedan oglas */
function jobSteps(u, j) {
  const m = match(u, j), q = letterOf(j.id), o = []; if (!m.lvl) o.push([`Traži se: ${JLEVL[j.level].toLowerCase()}`, 'Prijaviti se možete i ovako. U pismu objasnite zašto ste ipak dobar izbor.']);
  m.miss.slice(0, 3).forEach(s => o.push([s, howTo(s)])); if (!q) o.push(['Motivacijsko pismo', 'Izradite ga baš za ovaj oglas i navedite jedan konkretan razlog.']); if (!numEnt(u)) o.push(['Rezultat u brojkama', 'Dodajte ga uz praksu, posao ili projekt.']); if (factsOf(u).iv < 60) o.push(['Vježba razgovora', 'Odaberite ovaj oglas u Interview Roomu i prođite pet pitanja.']);
  return o.slice(0, 5);
}

V.plan = () => {
  const u = me(), M = mustList(u), P = plusList(u), k = market(u), n = M.filter(x => x[0]).length, nx = M.find(x => !x[0]), it = planDoc()?.items || {}, d = degOf(u), js = best(u).slice(0, 3), bac = openJobs().filter(j => j.level !== 'mag' && j.type !== 'Praksa').length, tot = openJobs().filter(j => j.type !== 'Praksa').length;
  const row = ([ok, t, s, act, data]) => h`<button type="button" class="row pl ${ok ? 'ok' : ''}" data-key="${t}" data-act="${act}" ${raw(Object.entries(data).map(([a, b]) => `data-${a}="${esc(b)}"`).join(' '))}>${ico(ok ? 'check' : 'target')}<span><b>${t}</b>${!ok && h`<small>${s}</small>`}</span>${ok ? chip('Riješeno') : ico('arrow')}</button>`;
  return h`<section class="hero"><div><span class="eyebrow">Prije prijave</span><h2>${nx ? `Riješeno ${n} od ${M.length}. Sljedeće: ${nx[1][0].toLowerCase() + nx[1].slice(1)}` : 'Sve obavezno je riješeno. Sada se istaknite.'}</h2><p>${k.n ? `Računato iz ${plural(k.n, 'otvorenog oglasa', 'otvorena oglasa', 'otvorenih oglasa')} za vaš smjer.` : 'Kad poslodavci objave oglase, preporuke će pratiti što traže.'}</p></div>${ring(n, M.length, 'lg')}</section>
    <div class="two"><div class="stack">${card('Morate riješiti', h`<div class="rows">${[...M].sort((a, b) => a[0] - b[0]).map(row)}</div>`)}
    ${card('Vještine koje vam nedostaju', k.miss.length ? h`<div class="rows">${k.miss.slice(0, 8).map(x => { const q = it[plKey(x.t)]; return h`<div class="row wrap" data-key="${plKey(x.t)}"><span><b>${x.t}</b><small>${x.n ? `Traži se u ${x.n} od ${k.n} oglasa, do +${x.gain}% podudarnosti` : 'Korisno za vaš smjer'}</small><small class="how">${howTo(x.t)}</small></span><div class="acts">${q?.st === 'do' ? btn('znam', 'Naučeno', { cls: 'sm pri', icon: 'check', data: { t: x.t } }) : btn('planAdd', 'U plan', { cls: 'sm', icon: 'plus', data: { t: x.t } })}${q?.st === 'do' ? btn('planX', 'Makni', { cls: 'sm', data: { t: x.t } }) : btn('znam', 'Već znam', { cls: 'sm', data: { t: x.t } })}</div></div>`; })}</div>` : h`<p class="pad">Imate sve vještine koje traže trenutačni oglasi za vaš smjer.</p>`, { side: Object.values(it).some(q => q.st === 'do') && chip(`U planu: ${Object.values(it).filter(q => q.st === 'do').length}`) })}</div>
    <div class="stack">${card('Time se ističete', h`<div class="rows">${[...P].sort((a, b) => a[0] - b[0]).map(row)}</div>`)}
      ${js.length > 0 && card('Oglasi kojima ste najbliži', h`<div class="rows">${js.map(({ j, m }) => h`<button type="button" class="row" data-key="${j.id}" data-act="job" data-id="${j.id}"><span><b>${j.title}</b><small>${empName(j.employerId)}</small><small>${m.miss.length ? `Dodajte: ${m.miss.slice(0, 2).join(', ')}` : 'Imate sve tražene vještine'}</small></span>${chip(`${m.score}%`)}</button>`)}</div>`)}
      ${k.have.length > 0 && card('Već imate ono što se traži', h`<div class="pad chips">${k.have.map(x => chip(`${x.t} · ${x.n}/${k.n}`))}</div>`)}
      ${d === 'bacc' && tot > 0 && card('Ne morate čekati diplomski', h`<div class="pad stack"><p>Završen preddiplomski dovoljan je za ${bac} od ${tot} otvorenih oglasa. Možete raditi i nastaviti studij.</p>${btn('go', 'Pogledaj oglase', { icon: 'briefcase', cls: 'left', data: { to: 'poslovi' } })}</div>`)}</div></div>`;
};
ACT.planWork = () => { go('profil'); requestAnimationFrame(() => $('#pwD')?.closest('.card').scrollIntoView({ block: 'start' })); };
ACT.planIv = () => { S.ui.aiTab = 'interview'; go('ai'); };
const planSet = async (t, v) => { const id = `plan_${S.uid}`; if (planDoc()) await patch('privatno', id, { items: { [plKey(t)]: v } }); else await put('privatno', id, { userId: S.uid, kind: 'plan', items: { [plKey(t)]: v }, at: now() }); };
ACT.planAdd = async d => { await planSet(d.t, { t: d.t, st: 'do', at: now() }); toast('Dodano u plan.'); };
ACT.planX = d => planSet(d.t, { t: d.t, st: '', at: now() });
const DIGI = /excel|power|\bq?gis\b|word|access|sql|python|\bsap\b|autocad|canva|photoshop|\bbi\b|software|programir/;
ACT.znam = d => openModal(() => { const cv = cvOf(me()), w = [...(cv.work || []).map(x => ['work', x]), ...(cv.projects || []).map(x => ['projects', x]), ...(cv.vol || []).map(x => ['vol', x])].filter(([, x]) => x.title && x.id); return { title: `Dodajte u životopis: ${d.t}`, body: h`<form data-form="znam" id="znForm" class="stack"><input type="hidden" name="t" value="${d.t}">${field('znL', 'Razina', 'Srednja', { name: 'level', opts: LEVELS })}${field('znD', 'Gdje ste to koristili?', '', { name: 'desc', area: 3, ph: 'npr. Vodio/la tablicu otkupa za 40 kooperanata', hint: 'Jedna rečenica. Poslodavac će na razgovoru pitati baš za taj primjer.' })}${w.length > 0 && field('znW', 'Upiši primjer uz', '', { name: 'at', opts: w.map(([k, x]) => [`${k}|${x.id}`, x.title]) })}</form>`, foot: h`${btn('close', 'Odustani')}<button type="submit" form="znForm" class="btn pri">Dodaj</button>` }; });
FORM.znam = async v => {
  const u = me(), cv = clone(cvOf(u)), k = DIGI.test(norm(v.t)) ? 'digital' : 'pro', [ak, ai] = (v.at || '').split('|'), out = {}; if (!(cv[k] || []).some(x => norm(x.title) === norm(v.t))) out[k] = [...(cv[k] || []), { id: rid('c'), title: v.t, level: v.level }];
  if (v.desc.trim()) { if (ai) { const a = out[ak] || cv[ak], x = a.find(q => q.id === ai), f = ak === 'vol' ? 'desc' : 'wins'; x[f] = [x[f], dot(v.desc)].filter(Boolean).join('\n'); out[ak] = a; } else out.projects = [...(cv.projects || []), { id: rid('c'), title: v.t, desc: dot(v.desc) }]; }
  if (Object.keys(out).length) await patch('users', u.id, { cv: out }); if (planDoc()?.items?.[plKey(v.t)]) await planSet(v.t, { t: v.t, st: 'ok', at: now() }); closeModal(); toast('Dodano u životopis.');
};
