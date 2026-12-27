'use strict';
/* Projekt „Od FAZOS-a do posla”: oznake sufinanciranja, podaci o projektu i pokazatelji. */

const PROJ = {
  n: 'Od FAZOS-a do posla', full: 'Od FAZOS-a do posla – Jačanje kapaciteta sustava stručne prakse za povećanje praktičnih vještina i karijernih mogućnosti', code: 'SF.2.4.06.08.0015', url: 'https://www.fazos.unios.hr/od-fazos-a-do-posla',
  fin: 'Projekt sufinancira Europska unija iz Europskog socijalnog fonda plus u okviru Programa Učinkoviti ljudski potencijali 2021.–2027.', odg: 'Za sadržaj aplikacije odgovoran je Fakultet agrobiotehničkih znanosti Osijek.'
};
/* amblem EU-a uvijek je barem 1 cm visok i nije manji od drugih logotipa */
const oznake = (cls = '') => h`<div class="oz ${cls}"><img src="data/esf.png" width="560" height="168" alt="ESF+ Učinkoviti ljudski potencijali"><img class="eu" src="data/eu.png" width="620" height="150" alt="Sufinancira Europska unija"></div>`;
const projFoot = () => h`<footer class="pfoot" data-key="pfoot">${oznake()}<p>${PROJ.fin} ${PROJ.odg} <button type="button" class="lnk small" data-act="projekt">O projektu</button></p></footer>`;
ACT.projekt = () => openModal(() => ({ title: 'O projektu', wide: true, body: h`${oznake('l')}<h4>${PROJ.full}</h4><p>${PROJ.fin}</p>
  <div class="rows flat">${[['Kod projekta', PROJ.code], ['Korisnik', 'Sveučilište Josipa Jurja Strossmayera u Osijeku, Fakultet agrobiotehničkih znanosti Osijek'], ['Trajanje', '36 mjeseci, početak 24. lipnja 2026.'], ['Ukupna vrijednost', '243.602,59 EUR'], ['Bespovratna sredstva', '238.730,53 EUR (98 %)'], ['Voditelj projekta', 'prof. dr. sc. Krunoslav Zmaić']].map(([a, b]) => h`<div class="row"><span><small>${a}</small><b>${b}</b></span></div>`)}</div>
  <h4>Cilj</h4><p>Povećati zapošljivost i konkurentnost studenata boljom organizacijom, praćenjem i vrednovanjem stručne prakse, karijernim savjetovanjem te suradnjom s poslodavcima i alumnima.</p>
  <h4>Očekivani rezultati</h4><ul>${['320 stručnih praksi kod poslodavaca', '24 evaluacije stručne prakse', '8 aktivnosti karijernog savjetovanja', '6 alumni događanja', '4 aktivnosti jačanja kapaciteta, među njima i digitalna platforma za praksu'].map(x => h`<li>${x}</li>`)}</ul>
  <p>FAZOS KOMPAS razvija se kao digitalna platforma projekta.</p><p class="muted">${PROJ.odg}</p>`, foot: h`<a class="btn" href="${PROJ.url}" target="_blank" rel="noopener">${ico('link')}Stranica projekta</a>` }), { wide: true });
if (location.hash === '#projekt') { history.replaceState(null, '', location.pathname); setTimeout(() => ACT.projekt(), 400); }

/* traka oznaka za PDF dokumente */
async function projJpeg() {
  try {
    const l = await Promise.all(['fazos-logo.svg', 'esf.png', 'eu.png'].map(async s => { const im = new Image(); im.src = 'data/' + s; await im.decode(); return im; })), H = 180, c = document.createElement('canvas'), g = c.getContext('2d'), hs = [170, 168, H], ws = l.map((im, i) => (im.naturalWidth || 154) / (im.naturalHeight || 84) * hs[i]), G = 90;
    c.width = Math.round(sum(ws) + 2 * G); c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, H); let x = 0; l.forEach((im, i) => { g.drawImage(im, x, (H - hs[i]) / 2, ws[i], hs[i]); x += ws[i] + G; });
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); return { w: c.width, h: H, data: new Uint8Array(await b.arrayBuffer()) };
  } catch { return null; }
}

/* ---------- pokazatelji projekta: iz aplikacije i ono što je odrađeno izvan nje ---------- */
const EVV = [['', 'Bez oznake'], ['savj', 'Karijerno savjetovanje'], ['alum', 'Alumni događanje']];
const pokaz = () => {
  const d = one('settings', 'projekt')?.dod || {}, ev = k => all('events', e => e.vrsta === k && e.date <= isoDay()).length, pr = all('praksa', x => x.status === 'done').length;
  return [['praksa', 'Stručne prakse kod poslodavaca', 320, pr, `${all('praksa', x => ['assigned', 'issued'].includes(x.status)).length} još traje ili čeka završetak`], ['eval', 'Evaluacije prakse', 24, all('evaluacije', e => e.closed).length, 'zaključuju se u Stručna praksa, Ankete'], ['savj', 'Karijerno savjetovanje', 8, ev('savj'), 'događaji s tom oznakom'], ['alum', 'Alumni događanja', 6, ev('alum'), 'događaji s tom oznakom'], ['kap', 'Jačanje kapaciteta', 4, 0, 'upisuje se ručno']].map(([k, l, max, n, t]) => ({ k, l, max, n: n + (Number(d[k]) || 0), x: Number(d[k]) || 0, t }));
};
const PSTART = '2026-06-24', PMON = 36;
const projCard = () => {
  const s = dayObj(PSTART), n = new Date(), m = Math.max(0, Math.min(PMON, (n.getFullYear() - s.getFullYear()) * 12 + n.getMonth() - s.getMonth() - (n.getDate() < s.getDate() ? 1 : 0))), l = pokaz();
  return h`<section class="hero ah2"><div><span class="eyebrow">Projekt ${PROJ.code}</span><h2>${PROJ.n}</h2><p>Od početka projekta prošlo je ${m} od ${PMON} mjeseci.</p>${bar(m / PMON * 100)}${role() === 'admin' && h`<div class="acts">${btn('pokazE', 'Dopuni pokazatelje', { cls: 'lime', icon: 'edit' })}</div>`}</div></section>
    <div class="pks">${l.map(p => h`<section class="card pk1" data-key="pk-${p.k}">${gauge(p.n, p.max, `${Math.min(100, p.n / p.max * 100) < 1 && p.n ? '<1' : pc(p.n, p.max)}\u00a0%`, '', p.n >= p.max ? 'ful' : '')}<div><b class="n">${p.n} / ${p.max}</b><b>${p.l}</b><small>${p.t}${p.x ? ` · izvan aplikacije ${p.x}` : ''}</small></div></section>`)}</div>`;
};
ACT.pokazE = () => openModal(() => ({ title: 'Odrađeno izvan aplikacije', body: h`<p class="lead">Upišite samo ono što aplikacija ne bilježi. Zbraja se s brojkama iz aplikacije.</p><form data-form="pokaz" id="pokazF" class="grid2">${pokaz().map(p => field('pz-' + p.k, p.l, p.x || '', { name: p.k, type: 'number', attr: 'min="0" max="999"' }))}</form>`, foot: h`<button type="submit" form="pokazF" class="btn pri">Spremi</button>` }));
FORM.pokaz = async v => { await put('settings', 'projekt', { dod: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x) || 0])), at: now(), by: S.uid }); closeModal(); toast('Pokazatelji su spremljeni.'); };
