'use strict';
/* Izgled životopisa u dva stupca (datumi lijevo, sadržaj desno), isti za pregled, PDF, Word i web stranicu.
   Mjere u točkama (pt) odgovaraju uzorku koji je zadao fakultet. */

const MJG = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
let cvL; /* jezik životopisa koji se upravo slaže (CVL u prijevod.js) */
const isIso = v => /^\d{4}-\d\d-\d\d$/.test(v || ''), dMon = v => isIso(v) ? cvL.my(cvL.mon[+v.slice(5, 7) - 1], v.slice(0, 4)) : yr(v), dDay = v => isIso(v) ? cvL.day(+v.slice(8), dMon(v)) : String(v || '');
const yr = v => cvL.low ? String(v || '') : kPeriod(String(v || ''), cvL.code.slice(0, 2)) || String(v || '');
const bul = (...t) => t.flatMap(x => String(x || '').split(/\n+/)).map(l => l.replace(/^\s*[-•*–]\s+/, '').trim()).filter(Boolean);
const spanM = x => !x.from && !x.to ? [] : !x.from ? [`[ ${dMon(x.to)} ]`] : [`[ ${dMon(x.from)} –`, `${x.to ? dMon(x.to) : cvL.now} ]`];
const spanY = x => { const y = v => isIso(v) ? v.slice(0, 4) : yr(v); return !x.from && !x.to ? [] : [`[ ${[y(x.from), x.to ? y(x.to) : cvL.now].filter(Boolean).join(' – ')} ]`]; };
const one1 = v => v ? [`[ ${yr(v)} ]`] : [];
const kvs = (...a) => a.filter(([, v]) => v).map(([k, v]) => [cvL.kv(k), v]);
/* kategorije vozačke dozvole po vrsti vozila */
const VEH = [['Motocikli', /^(AM|A1|A2|A)$/], ['Automobili', /^(B1|B|BE|B\+E)$/], ['Kamioni', /^(C1|C|CE|C1E|C\+E)$/], ['Autobusi', /^(D1|D|DE|D1E)$/], ['Traktori i radni strojevi', /^(F|G)$/], ['Tramvaji', /^H$/]];
const licOf = t => { const a = String(t || '').toUpperCase().split(/[\s,;/]+|\bI\b/).map(x => x.replace(/[^A-Z0-9+]/g, '')).filter(Boolean), g = VEH.map(([l, re]) => [l, a.filter(x => re.test(x)).join(', ')]).filter(([, v]) => v); return g.length && a.every(x => VEH.some(([, re]) => re.test(x))) ? g : t ? [['Kategorije', String(t)]] : []; };

/* jedan opis životopisa za sve oblike */
function cvModel(u, cv, lang = 'hr') {
  cvL = CVL[lang]; const L = cvL, low = x => L.low ? x.toLowerCase() : x;
  const p = cv.personal || {}, adr = [p.address, p.zip, p.city, p.country].filter(Boolean).join(', '), ln = v => String(v || '').replace(/\/$/, ''), S1 = {
    about: v => ({ k: 'text', t: bul(v.summary, v.goal) }),
    work: v => v.map(x => ({ d: spanM(x), h: x.title, o: x.org, kv: kvs(['Mjesto', x.place], ['Zemlja', x.country]), li: bul(x.desc, x.wins) })),
    edu: v => v.map(x => ({ d: spanY(x), h: x.degree || x.title, o: x.org, kv: kvs(['Adresa', x.addr], ['Studij', x.degree && x.title !== x.degree && x.title], ['Razina', x.level], ['Prosjek ocjena', x.gpa && L.gpa ? L.gpa(x.gpa) : x.gpa], ['Tema završnog rada', x.thesis]), li: bul(x.desc) })),
    lang: v => { const nat = v.filter(x => x.title && isNat(x)), oth = v.filter(x => x.title && !isNat(x)); return { k: 'lang', nat: nat.map(x => low(x.title)).join(', '), oth: oth.map(x => ({ h: low(x.title), l: [[[L.cef[0], x.listen], [L.cef[1], x.read], [L.cef[2], x.write]], [[L.cef[3], x.speak], [L.cef[4], x.talk]]].map(r => r.filter(([, q]) => q)).filter(r => r.length) })) }; },
    digital: v => joinT(v), pro: v => v.some(x => x.desc) ? v.map(x => ({ d: [], h: x.title, kv: kvs(['Razina', x.level && lvl(x.level)]), li: bul(x.desc) })) : joinT(v), hobby: v => v.some(x => x.desc) ? v.map(x => ({ d: [], h: x.title, kv: [], li: bul(x.desc) })) : joinT(v),
    soft: v => v.some(x => x.desc || x.proof) ? v.map(x => ({ d: [], h: x.title, kv: [], li: bul(x.desc, x.proof) })) : joinT(v),
    projects: v => v.map(x => ({ d: spanM(x), h: x.title, o: x.org, kv: kvs(['Uloga', x.role]), li: bul(x.desc, x.wins) })),
    pubs: v => v.map(x => ({ d: one1(x.year), h: x.title, o: x.org, kv: kvs(['Poveznica', x.link]), li: [] })), conf: v => v.map(x => ({ d: one1(x.year), h: x.title, o: x.org, kv: kvs(['Uloga', x.role]), li: [] })),
    certs: v => v.map(x => ({ d: one1(dMon(x.from)), h: x.title, o: x.org, kv: kvs(['Broj certifikata', x.num]), li: [] })), vol: v => v.map(x => ({ d: one1(x.period), h: x.role || x.title, o: x.role && x.title, kv: [], li: bul(x.desc) })),
    awards: v => v.map(x => ({ d: one1(x.year), h: x.title, o: x.org, kv: [], li: bul(x.desc) })), member: v => v.map(x => ({ d: one1(x.period), h: x.role || x.title, o: x.role && x.title, kv: [], li: [] })),
    licence: v => ({ k: 'lic', l: licOf(v.cats).map(([k, x]) => [L.veh(k), x]) })
  }, secs = [];
  for (const s of CV) {
    const v = cv[s.k]; if (s.k === 'personal' || !v || Array.isArray(v) && !v.some(x => x.title)) continue;
    const b = S1[s.k](s.one ? v : v.filter(x => x.title)), m = Array.isArray(b) ? { k: 'items', a: b } : b; if (!L.low && m.a) m.a.forEach(x => { if (!/^(univ|mag|bacc|dipl)\b/.test(x.h)) x.h = x.h[0].toUpperCase() + x.h.slice(1); }); if (m.k === 'text' && !m.t.length || m.k === 'lic' && !m.l.length) continue; secs.push({ n: L.sec(s).toUpperCase(), ...m });
  }
  const mail = p.email || u.email, tel = p.phone || u.phone, url = x => safeUrl(/^https?:/.test(x) ? x : 'https://' + x);
  return {
    L, name: [p.first, p.last].filter(Boolean).join(' ') || u.name, secs,
    rows: [[adr && { i: 'pin', l: p.address ? L.home : L.city, v: adr }], [mail && { i: 'mail', l: L.mail, v: mail, u: 'mailto:' + mail }, tel && { i: 'tel', l: L.tel, v: tel }], [p.linkedin && { i: 'web', l: 'LinkedIn:', v: ln(p.linkedin), u: url(p.linkedin) }], [p.web && { i: 'web', l: 'Web:', v: ln(p.web), u: url(p.web) }]].map(r => r.filter(Boolean)).filter(r => r.length),
    facts: [[L.sex, L.sx?.[p.sex] || p.sex], [L.birth, dDay(p.birth)], [L.nation, p.nation]].filter(([, v]) => v)
  };
}
const isNat = x => x.native === 'Da' || /^hrvatski/i.test(x.title) && !['listen', 'read', 'talk', 'speak', 'write'].some(k => x[k]);
const lvl = x => cvL.lv?.[x] || x;
const joinT = v => ({ k: 'text', join: true, t: [v.map(x => x.title + (x.level ? ` (${lvl(x.level).replace(/^\p{Lu}/u, c => cvL.low ? c.toLowerCase() : c)})` : '')).join(' | ')] });

/* sitne ikone zaglavlja u polju 12 x 12: [putanja, f = ispuna | bijela crta | crta] */
const CVI = {
  pin: [['M6 12C4 9 2 7.200 2 4.500C2 2.100 3.800 0.500 6 0.500C8.200 0.500 10 2.100 10 4.500C10 7.200 8 9 6 12Z', 'f'], ['M6 2.900C6.900 2.900 7.600 3.600 7.600 4.500C7.600 5.400 6.900 6.100 6 6.100C5.100 6.100 4.400 5.400 4.400 4.500C4.400 3.600 5.100 2.900 6 2.900Z', 'w']],
  mail: [['M0.500 2L11.500 2L11.500 10.500L0.500 10.500Z', 'f'], ['M0.800 3.200L6 7.200L11.200 3.200', 'ws']],
  tel: [['M2.900 2.300C3 6 6 9 9.700 9.100', 's3'], ['M2.700 1.900L3.600 4.100', 's4'], ['M10.100 9.300L7.900 8.400', 's4']],
  web: [['M6 0.800C8.900 0.800 11.200 3.100 11.200 6C11.200 8.900 8.900 11.200 6 11.200C3.100 11.200 0.800 8.900 0.800 6C0.800 3.100 3.100 0.800 6 0.800Z', 's1'], ['M6 0.800C3 3.800 3 8.200 6 11.200C9 8.200 9 3.800 6 0.800', 's1'], ['M0.800 6L11.200 6', 's1']]
};
const CVW1 = { s1: 1.1, s3: 2, s4: 3, ws: 1.1 };
const cvIco = k => raw(`<svg viewBox="0 0 12 12" aria-hidden="true">${CVI[k].map(([d, m]) => m === 'f' || m === 'w' ? `<path d="${d}" fill="${m === 'f' ? '#3b9e80' : '#fff'}"/>` : `<path d="${d}" fill="none" stroke="${m === 'ws' ? '#fff' : '#3b9e80'}" stroke-width="${CVW1[m]}" stroke-linecap="round"/>`).join('')}</svg>`);

/* ---------- pregled u aplikaciji i web stranica ---------- */
const CVCSS = `.ecv{--g:#3b9e80;background:#fff;color:#565656;font:400 14px/1.36 'KOMPAS CV','Open Sans','Segoe UI',system-ui,sans-serif;padding:26px 34px 40px 16px;text-align:left}.ecv *{box-sizing:border-box}.ecv p,.ecv h2,.ecv h3,.ecv h4,.ecv ul{margin:0;padding:0;letter-spacing:normal}.ecv b,.ecv h2,.ecv h3,.ecv h4{font-weight:700;font-family:inherit}.ecv .k-lg{display:block;height:62px;margin:0 0 10px auto}.ecv .k-hd,.ecv .k-it,.ecv .k-st{display:grid;grid-template-columns:174px minmax(0,1fr);column-gap:7px}.ecv .k-hd{column-gap:26px;align-items:start;margin-bottom:20px}.ecv .k-hd.k-no{grid-template-columns:1fr;padding-left:181px}.ecv .k-ph{width:135px;height:135px;border-radius:50%;border:3px solid var(--g);object-fit:cover;justify-self:end}.ecv h2{font-size:22.500px;color:#404040;margin-bottom:12px;line-height:1.36}.ecv .k-ct{display:flex;flex-wrap:wrap;gap:2px 14px;margin-bottom:8px}.ecv .k-ct span{overflow-wrap:anywhere}.ecv .k-ct svg{width:15px;height:15px;margin-right:6px;vertical-align:-2px}.ecv a{color:#0c56a5;text-decoration:underline}.ecv .k-st{align-items:end;margin-top:14px}.ecv .k-st h3{font-size:15.500px;color:#404040;text-align:right;line-height:1.2}.ecv .k-st i{display:block;height:1px;background:var(--g);margin-bottom:8px}.ecv .k-it{margin-top:2px;padding-bottom:12px}.ecv .k-dt{text-align:right}.ecv .k-it.k-d1 .k-bd{padding-top:8px}.ecv .k-it.k-d2 .k-bd{padding-top:26px}.ecv h4{font-size:15.500px;color:#404040;line-height:1.2;margin:0 0 11px}.ecv .k-or{font-size:15.500px;font-weight:700;font-style:italic;line-height:1.2;margin-bottom:9px}.ecv .k-kv{margin-bottom:3px;overflow-wrap:anywhere}.ecv ul{list-style:none;padding-left:21px}.ecv li{padding-left:10px;text-indent:-10px}.ecv li:before{content:'• '}.ecv .k-lv{color:#6b6b6b;margin-bottom:7px}.ecv .k-lv span{margin-right:10px}.ecv .k-tx p+p{margin-top:6px}
@media(max-width:640px){.ecv{padding:18px 16px 26px}.ecv .k-lg{height:48px}.ecv .k-hd,.ecv .k-hd.k-no{grid-template-columns:1fr;padding:0;row-gap:12px}.ecv .k-ph{justify-self:start;width:112px;height:112px}.ecv .k-st,.ecv .k-it{grid-template-columns:1fr}.ecv .k-st h3,.ecv .k-dt{text-align:left}.ecv .k-st i{margin:4px 0}.ecv .k-it.k-d1 .k-bd,.ecv .k-it.k-d2 .k-bd{padding-top:2px}.ecv .k-dt br{display:none}.ecv .k-em{display:none}}`;
function cvHtml(m, photo, lg) {
  const kv = ([k, v]) => h`<p class="k-kv"><b>${k}:</b> ${/^https?:/.test(v) ? h`<a href="${safeUrl(v)}" target="_blank" rel="noopener">${v}</a>` : v}</p>`, bd = s => s.k === 'items' ? s.a.map(x => h`<div class="k-it k-d${x.d.length}"><div class="k-dt${x.d.length ? '' : ' k-em'}">${x.d[0]}${x.d[1] && h` <br>${x.d[1]}`}</div><div class="k-bd"><h4>${x.h}</h4>${x.o && h`<p class="k-or">${x.o}</p>`}${x.kv.map(kv)}${x.li.length > 0 && h`<ul>${x.li.map(l => h`<li>${l}</li>`)}</ul>`}</div></div>`)
    : h`<div class="k-it"><div class="k-dt k-em"></div><div class="k-bd k-tx">${s.k === 'text' ? s.t.map(t => h`<p>${t}</p>`) : s.k === 'lic' ? s.l.map(kv) : h`${s.nat && h`<p class="k-kv" style="margin-bottom:12px"><b>${m.L.nat}</b> ${s.nat}</p>`}${s.oth.length > 0 && h`<p style="margin-bottom:6px"><b>${m.L.oth}</b></p>`}${s.oth.map(o => h`<h4 style="margin-bottom:5px">${o.h}</h4>${o.l.map(r => h`<p class="k-lv">${r.map(([k, v]) => h`<span><b>${k}</b> ${v}</span> `)}</p>`)}`)}`}</div></div>`;
  return h`<article class="ecv" lang="${m.L.code}"><img class="k-lg" src="${lg || 'data/fazos-logo.svg'}" alt="Fakultet agrobiotehničkih znanosti Osijek"><div class="k-hd${photo ? '' : ' k-no'}">${photo && h`<img class="k-ph" src="${photo}" alt="">`}<div><h2>${m.name}</h2>${m.rows.map(r => h`<div class="k-ct">${r.map(c => h`<span>${cvIco(c.i)}<b>${c.l}</b> ${c.u ? h`<a href="${c.u}" target="_blank" rel="noopener">${c.v}</a>` : c.v}</span>`)}</div>`)}${m.facts.length > 0 && h`<div class="k-ct">${m.facts.map(([k, v]) => h`<span><b>${k}:</b> ${v}</span>`)}</div>`}</div></div>${m.secs.map(s => h`<section><div class="k-st"><h3>${s.n}</h3><i></i></div>${bd(s)}</section>`)}</article>`;
}
let cvFontOn = 0;
function cvFace() { if (cvFontOn) return; cvFontOn = 1; const st = document.createElement('style'); st.textContent = CVCSS; document.head.append(st); pdfFonts('data/cv-font.json').then(f => Promise.all([['regular', '400', 'normal'], ['bold', '700', 'normal'], ['italic', '700', 'italic']].map(async ([k, weight, style]) => document.fonts.add(await new FontFace('KOMPAS CV', Uint8Array.from(atob(f[k].b64), c => c.charCodeAt(0)).buffer, { weight, style }).load())))).catch(() => { cvFontOn = 2; }); }
function cvDoc(u, cv, lang) { cvFace(); return cvHtml(cvModel(u, cv, lang), u.photo && picUrl(u.photo)); }

/* ---------- PDF ---------- */
async function logoJpeg() { try { const im = new Image(); im.src = 'data/fazos-logo.svg'; await im.decode(); const c = document.createElement('canvas'); c.width = 924; c.height = 504; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 924, 504); g.drawImage(im, 0, 0, 924, 504); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); return { w: 924, h: 504, data: new Uint8Array(await b.arrayBuffer()) }; } catch { return null; } }
async function cvPdf(m, photo, logo) {
  const p = await PDF({ font: 'data/cv-font.json', foot: false, lang: m.L.code }), G = [59, 158, 128], C1 = [64, 64, 64], C2 = [86, 86, 86], C3 = [107, 107, 107], CL = [12, 86, 165], X = 145, R = 561.3, LX = 140.4, LIM = 792, s0 = 9.97, s1 = 10.97;
  /* tekst s više stilova, prelomljen na širinu */
  const rich = (parts, w) => {
    const out = [[]]; let x = 0; const words = parts.flatMap(q => String(q.t).split(/(\s+)/).filter(Boolean).map(t => ({ ...q, t })));
    for (let q of words) {
      const sp = /^\s+$/.test(q.t); if (sp) q = { ...q, t: q.wide ? q.t : ' ' }; let ww = p.width(q.t, q.s || s0, q.f); if (sp && !x) continue;
      if (!sp && x && x + ww > w) { while (/^\s+$/.test(out.at(-1).at(-1)?.t || '')) out.at(-1).pop(); out.push([]); x = 0; }
      while (!sp && ww > w) { let i = q.t.length - 1; while (i > 1 && p.width(q.t.slice(0, i), q.s || s0, q.f) > w) i--; out.at(-1).push({ ...q, t: q.t.slice(0, i), x: 0 }); out.push([]); q = { ...q, t: q.t.slice(i) }; ww = p.width(q.t, q.s || s0, q.f); }
      out.at(-1).push({ ...q, x }); x += ww;
    }
    return out.filter(l => l.length);
  };
  const draw = (line, x, top) => line.forEach(q => { if (/^\s+$/.test(q.t)) return; p.put(x + q.x, top, q.t, { s: q.s || s0, f: q.f, c: q.c || C2 }); if (q.u) { const w = p.width(q.t, q.s || s0, q.f); p.rect(x + q.x, top + (q.s || s0) * 1.16, w, .55, CL); p.link(x + q.x, top, w, 13.5, q.u); } });
  /* zaglavlje */
  if (logo) p.img(logo, R - 82, 11, 82, 82 * logo.h / logo.w);
  if (photo) p.photo(photo, 99, 117.4, 46, G);
  const hx = photo ? 164.4 : X; let y = 68.17;
  for (const l of rich([{ t: m.name, s: 15.96, f: 'bold', c: C1 }], R - hx)) { draw(l, hx, y); y += 21; }
  y += 11.1;
  for (const r of m.rows) {
    let x = hx; for (const c of r) {
      const ps = [{ t: c.l + ' ', f: 'bold' }, { t: c.v, u: c.u, c: c.u && CL }], w = 14.4 + p.width(c.l + ' ', s0, 'bold') + p.width(c.v, s0); if (x > hx && x + w > R + 4) { x = hx; y += 19.95; }
      p.icon(CVI[c.i], x - .4, y + 1.6, 11, G); const ls = rich(ps, R - x - 14.4); ls.forEach((l, i) => draw(l, x + 14.4, y + i * 12.47)); if (ls.length > 1) y += (ls.length - 1) * 12.47; x += w + 8;
    }
    y += 19.95;
  }
  if (m.facts.length) { let x = hx; for (const [k, v] of m.facts) { const a = p.width(`${k}: `, s0, 'bold'), w = a + p.width(v, s0); if (x > hx && x + w > R) { x = hx; y += 13.5; } p.put(x, y, `${k}: `, { s: s0, f: 'bold', c: C2 }); rich([{ t: v }], Math.max(60, R - x - a)).forEach((l, i) => { if (i) y += 12.47; draw(l, x + a, y); }); x += w + 8.5; } y += 13.5; } else y -= 6;
  y = Math.max(y + 8.4, photo ? 182 : 0) - 0.01; let fresh = true;
  /* redci: [razmak od prethodnog retka, crtanje]; skupina ostaje na istoj stranici */
  const flow = rows => { const need = rows.slice(1).reduce((a, r) => a + r[0], fresh ? 0 : rows[0][0]); if (!fresh && y + need > LIM) { p.page(); y = 33.5; fresh = true; } rows.forEach(([dy, fn], i) => { if (i || !fresh) y += dy; if (y > LIM + 4) { p.page(); y = 33.5; } fresh = false; fn?.(y); }); };
  const txt = (parts, x = X, w = R - x) => rich(parts, w), HB = t => [{ t, s: s1, f: 'bold', c: C1 }];
  let gap = 19;
  for (const s of m.secs) {
    const tl = rich(HB(s.n), 124), head = tl.map((l, i) => [i ? 13.17 : gap, yy => { const w = l.at(-1).x + p.width(l.at(-1).t, s1, 'bold'); draw(l, LX - w, yy); if (i === tl.length - 1) p.rect(X, yy + 8.1, R - X, .75, G); }]);
    const group = [];
    if (s.k === 'items') for (const x of s.a) {
      const rows = x.d.map((d, i) => [i ? 12.47 : 0, yy => p.put(LX, yy, d, { s: s0, c: C2, right: 1 })]); let n = 0; const add = (ls, dy, lh, xx) => ls.forEach((l, i) => { rows.push([i ? lh : rows.length ? dy : 0, yy => draw(l, xx || X, yy)]); });
      add(txt(HB(x.h)), 6.14, 13.17); if (x.o) add(txt([{ t: x.o, s: s1, f: 'italic' }]), 21.95, 13.17);
      x.kv.forEach(([k, v]) => { add(txt([{ t: `${k}: `, f: 'bold' }, { t: v, ...(/^https?:/.test(v) && { u: safeUrl(v), c: CL }) }]), n++ ? 14.96 : 20, 12.47); }); const keep = rows.length + (x.li.length ? 1 : 0);
      x.li.forEach((t, i) => { const ls = rich([{ t }], R - X - 21.5); ls.forEach((l, k) => rows.push([k || i ? 12.47 : x.kv.length ? 13.72 : 19, yy => { if (!k) p.put(159.97, yy, '•', { s: s0, c: C2 }); draw(l, 166.5, yy); }])); });
      group.push({ rows, keep, after: x.li.length ? 18.4 : x.kv.length ? 19.7 : 24 });
    } else {
      const rows = [], add = (ls, dy, lh = 12.47, xx = X) => ls.forEach((l, i) => rows.push([i ? lh : rows.length ? dy : 0, yy => draw(l, xx, yy)]));
      if (s.k === 'text') s.t.forEach(t => add(txt([{ t }]), 17)); if (s.k === 'lic') s.l.forEach(([k, v]) => add(txt([{ t: `${k}: `, f: 'bold' }, { t: v }], 153.3), 14.96, 12.47, 153.3));
      if (s.k === 'lang') { if (s.nat) add(txt([{ t: m.L.nat + ' ', f: 'bold' }, { t: s.nat }]), 0); if (s.oth.length) add(txt([{ t: m.L.oth, f: 'bold' }]), 23.8); for (const o of s.oth) { add(txt(HB(o.h)), 17.8); o.l.forEach((r, i) => add(txt(r.flatMap(([k, v], j) => [j && { t: '  ', wide: 1 }, { t: `${k} `, f: 'bold', c: C3 }, { t: v, c: C3 }].filter(Boolean))), i ? 17.96 : 19.07)); } }
      group.push({ rows, keep: Math.min(rows.length, s.k === 'lang' ? 5 : 2), after: 27 });
    }
    group.forEach((g, i) => { const f = g.rows.map((r, k) => k ? r : [i ? gap : 14.31, r[1]]); flow([...(i ? [] : head), ...f.slice(0, g.keep)]); f.slice(g.keep).forEach(r => flow([r])); gap = g.after; });
  }
  return p.blob();
}

/* isti sadržaj kao običan popis redaka, za klasični PDF i tekst na drugom jeziku */
const cvPlain = m => m.secs.map(s => ({ t: s.n, items: s.k === 'items' ? s.a.map(x => ({ h: x.h, sub: [x.o, x.d.join(' ')].filter(Boolean).join(' · '), lines: [...x.kv.map(([k, v]) => `${k}: ${v}`), ...x.li.map(t => '• ' + t)] })) : [{ lines: s.k === 'text' ? s.t : s.k === 'lic' ? s.l.map(([k, v]) => `${k}: ${v}`) : [s.nat && `${m.L.nat} ${s.nat}`, ...s.oth.map(o => `${o.h}: ${o.l.flat().map(([k, v]) => `${k} ${v}`).join(', ')}`)].filter(Boolean) }] }));

/* ---------- Word ---------- */
async function cvDocx(m, photo, logo) {
  await loadScript('vendor/jszip.min.js');
  const z = new JSZip(), x = s => esc(s).replace(/&#39;/g, "'"), xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', rel = [], ty = ['styles', 'fontTable'];
  const run = (t, { s = 20, b, i, c = '565656', u } = {}) => `<w:r><w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}<w:color w:val="${u ? '0C56A5' : c}"/><w:sz w:val="${s}"/>${u ? '<w:u w:val="single"/>' : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const lnk = (t, u) => { if (!u) return run(t); rel.push(`<Relationship Id="l${rel.length}" Type="${R}/hyperlink" Target="${x(u)}" TargetMode="External"/>`); return `<w:hyperlink r:id="l${rel.length - 1}">${run(t, { u: 1 })}</w:hyperlink>`; };
  const P = (r, { a = 0, bf = 0, jc, ind, keep, x: ex = '' } = {}) => `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}${ex}<w:spacing w:before="${bf}" w:after="${a}"/>${ind ? `<w:ind w:left="${ind}" w:hanging="140"/>` : ''}${jc ? `<w:jc w:val="${jc}"/>` : ''}</w:pPr>${r}</w:p>`;
  const cell = (w, body, { va } = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${va ? `<w:vAlign w:val="${va}"/>` : ''}</w:tcPr>${body || P('')}</w:tc>`, L = 2560, D = 8330, row = (a, b, o = {}) => `<w:tr><w:trPr>${o.split ? '' : '<w:cantSplit/>'}</w:trPr>${cell(L, a, o)}${cell(D, b, o)}</w:tr>`;
  const pic = (id, im, w, hh, round) => { z.file(`word/media/${id}.jpg`, im.data); rel.push(`<Relationship Id="${id}" Type="${R}/image" Target="media/${id}.jpg"/>`); const e = v => Math.round(v * 12700), n = id === 'foto' ? 1 : 2, r = im.w / im.h, cr = !round || Math.abs(r - 1) < .01 ? '' : r > 1 ? `<a:srcRect l="${Math.round((1 - 1 / r) * 50000)}" r="${Math.round((1 - 1 / r) * 50000)}"/>` : `<a:srcRect t="${Math.round((1 - r) * 50000)}" b="${Math.round((1 - r) * 50000)}"/>`; return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${e(w)}" cy="${e(hh)}"/><wp:docPr id="${n}" name="${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/>${cr}<a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${e(w)}" cy="${e(hh)}"/></a:xfrm><a:prstGeom prst="${round ? 'ellipse' : 'rect'}"><a:avLst/></a:prstGeom>${round ? '<a:ln w="25400"><a:solidFill><a:srgbClr val="3B9E80"/></a:solidFill></a:ln>' : ''}</pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`; };
  const H4 = (t, o = {}) => P(run(t, { s: 22, b: 1, c: '404040' }), { a: 110, keep: 1, ...o }), KV = ([k, v]) => P(run(k + ': ', { b: 1 }) + (/^https?:/.test(v) ? lnk(v, safeUrl(v)) : run(v)), { a: 30 });
  const head = P(run(m.name, { s: 32, b: 1, c: '404040' }), { a: 120 }) + m.rows.map(r => P(r.map((c, i) => (i ? run('   ') : '') + run(c.l + ' ', { b: 1 }) + lnk(c.v, c.u)).join(''), { a: 110 })).join('') + (m.facts.length ? P(m.facts.map(([k, v], i) => (i ? run('   ') : '') + run(k + ':\u00a0', { b: 1 }) + run(v.replace(/ /g, '\u00a0'))).join(''), { a: 60 }) : '');
  const trs = [row(photo ? P(pic('foto', photo, 92, 92, true), { jc: 'center' }) : '', head)];
  for (const s of m.secs) {
    trs.push(row(P(run(s.n, { s: 22, b: 1, c: '404040' }), { jc: 'right', bf: 140, keep: 1 }), P('', { a: 60, x: '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="0" w:color="3B9E80"/></w:pBdr>', keep: 1 }), { va: 'bottom' }));
    if (s.k === 'items') for (const q of s.a) trs.push(row(q.d.map(d => P(run(d), { jc: 'right' })).join(''), H4(q.h, { bf: q.d.length > 1 ? 330 : q.d.length ? 90 : 20 }) + (q.o ? P(run(q.o, { s: 22, b: 1, i: 1 }), { a: 80 }) : '') + q.kv.map(KV).join('') + q.li.map(t => P(run('• ' + t), { ind: 440 })).join('') + '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>', { split: q.li.length > 6 }));
    else trs.push(row('', s.k === 'text' ? s.t.map(t => P(run(t), { a: 80 })).join('') : s.k === 'lic' ? s.l.map(KV).join('') : (s.nat ? P(run(m.L.nat + ' ', { b: 1 }) + run(s.nat), { a: 160 }) : '') + (s.oth.length ? P(run(m.L.oth, { b: 1 }), { a: 80 }) : '') + s.oth.map(o => H4(o.h, { a: 60 }) + o.l.map(r => P(r.map(([k, v], i) => (i ? run('  ') : '') + run(k + ' ', { b: 1, c: '6B6B6B' }) + run(v, { c: '6B6B6B' })).join(''), { a: 80 })).join('')).join('')));
  }
  const body = (logo ? P(pic('logo', logo, 82, 82 * logo.h / logo.w), { jc: 'right', a: 60 }) : '') + `<w:tbl><w:tblPr><w:tblW w:w="${L + D}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${L}"/><w:gridCol w:w="${D}"/></w:tblGrid>${trs.join('')}</w:tbl>${P('')}`;
  z.file('[Content_Types].xml', xml + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${ty.map(t => `<Override PartName="/word/${t}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${t}+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels', xml + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`);
  z.file('word/_rels/document.xml.rels', xml + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ty.map(t => `<Relationship Id="${t}" Type="${R}/${t}" Target="${t}.xml"/>`).join('')}${rel.join('')}</Relationships>`);
  z.file('word/fontTable.xml', xml + `<w:fonts ${W}><w:font w:name="Open Sans"><w:altName w:val="Calibri"/><w:charset w:val="EE"/><w:family w:val="swiss"/><w:pitch w:val="variable"/></w:font></w:fonts>`);
  z.file('word/styles.xml', xml + `<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Open Sans" w:hAnsi="Open Sans" w:cs="Open Sans" w:eastAsia="Open Sans"/><w:sz w:val="20"/><w:lang w:val="${m.L.code}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  z.file('word/document.xml', xml + `<w:document ${W} xmlns:r="${R}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="400" w:right="600" w:bottom="700" w:left="340" w:header="300" w:footer="300" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* ---------- uvoz Europassova PDF-a: "[ prosinca 2022. – Trenutačno ]", "Mjesto:", "SLUŠANJE C1" ---------- */
const EUD = /\[\s*((?:\p{L}+\s+)?(?:19|20)\d\d)\.?\s*[–—-]\s*((?:\p{L}+\s+)?(?:19|20)\d\d|Trenuta[čc]no|Current)\.?\s*\]/giu, isEuro = t => (t.match(EUD) || []).length > 0 && /RADNO ISKUSTVO|OBRAZOVANJE I|JEZIČNE VJEŠTINE/.test(t);
const monIso = v => { const m = String(v).match(/^(?:(\p{L}+)\s+)?(\d{4})$/u); if (!m) return ''; const i = m[1] ? MJG.findIndex(x => norm(x).slice(0, 4) === norm(m[1]).slice(0, 4)) : 0; return i < 0 ? '' : `${m[2]}-${pad(i + 1)}-01`; };
function importEuro(raw0) {
  const t0 = raw0.replace(/\u00ad|\u200b/g, '').replace(/OSPO[\u2010-]\s*SOBLJAVANJE/g, 'OSPOSOBLJAVANJE').replace(/[ \t]+/g, ' '), out = {}, val = re => (t0.match(re)?.[1] || '').replace(/\s+/g, ' ').trim(), H = [['work', 'RADNO ISKUSTVO'], ['edu', 'OBRAZOVANJE I\\s+OSPOSOBLJAVANJE'], ['lang', 'JEZIČNE VJEŠTINE'], ['digital', 'DIGITALNE VJEŠTINE'], ['licence', 'VOZAČKA DOZVOLA'], ['projects', 'PROJEKTI'], ['vol', 'VOLONTIRANJE'], ['hobby', 'HOBIJI I INTERESI'], ['pro', 'STRUČNE VJEŠTINE|VJEŠTINE'], ['about', 'O MENI'], ['certs', 'CERTIFIKATI'], ['awards', 'PRIZNANJA I NAGRADE'], ['conf', 'KONFERENCIJE I SEMINARI'], ['x', 'KOMUNIKACIJSKE I MEĐULJUDSKE VJEŠTINE|ORGANIZACIJSKE VJEŠTINE|PUBLIKACIJE|PREPORUKE|MREŽE I ČLANSTVA']];
  const marks = H.flatMap(([k, re]) => [...t0.matchAll(new RegExp(`(?:^|\\n) *(${re}) *(?=\\n|$)`, 'g'))].map(m => ({ k, a: m.index, b: m.index + m[0].length }))).sort((a, b) => a.a - b.a), sec = k => marks.map((m, i) => m.k === k ? t0.slice(m.b, marks[i + 1]?.a) : '').join('\n').trim();
  /* osobni podaci */
  const top = t0.slice(0, marks[0]?.a), name = top.split('\n').map(l => l.trim()).find(l => /^\p{Lu}[\p{L}-]+( \p{Lu}[\p{L}-]+){1,3}$/u.test(l)), p = {}, V = (k, v) => { if (v) p[k] = v; };
  if (name) { const a = name.split(' '); p.last = a.pop(); p.first = a.join(' '); }
  const adr = val(/Kućna(?: adresa)? ?: ?([^\n]+)/).split(/, ?/).filter(Boolean), zi = adr.findIndex(x => /^\d{5}$/.test(x)); if (adr.length) { V('address', adr.slice(0, zi < 0 ? 1 : zi).join(', ')); if (zi >= 0) { V('zip', adr[zi]); V('city', adr[zi + 1]); V('country', adr[zi + 2]); } else { V('city', adr[1]); V('country', adr[2]); } }
  V('email', val(/([\w.+-]+@[\w-]+\.[\w.]*\w)/)); V('phone', val(/Telefonski broj: ?([+()\d][\d ()+/-]{6,})/)); V('linkedin', val(/LinkedIn: ?(https?:\/\/\S+)/)); V('sex', val(/Spol: ?(Muško|Žensko)/)); V('nation', val(/Državljanstvo: ?([^\n]+?)(?= *(?:\n|Spol|Datum|$))/)); { const m = t0.match(/Datum rođenja: ?(\d{1,2})\. ?(\p{L}+|\d{1,2}\.?) ?(\d{4})/u); if (m) { const i = /\d/.test(m[2]) ? +m[2].replace('.', '') : MJG.indexOf(m[2]) + 1; if (i) p.birth = `${m[3]}-${pad(i)}-${pad(m[1])}`; } } if (Object.keys(p).length) out.personal = p;
  /* unosi s datumima */
  const items = (k, f) => { const s = sec(k); if (!s) return; const m = [...s.matchAll(EUD)], a = m.map((q, i) => { const b = s.slice(q.index + q[0].length, m[i + 1]?.index).split('\n').map(l => l.trim()).filter(Boolean), kv = {}, li = [], hd = []; for (const l of b) { const c = l.match(/^(Mjesto|Zemlja|Adresa|Internetske stranice|Razina EKO-a|Završni rad|Konačna ocjena|Odjel)\s*: ?(.*)/), bl = l.match(/^[•▪-]\s*(.*)/); if (c) kv[c[1]] = c[2]; else if (bl) li.push(bl[1]); else if (Object.keys(kv).length || li.length) { if (li.length && !/^\p{Lu}/u.test(l)) li[li.length - 1] += ' ' + l; else li.push(l); } else hd.push(l); } const org = hd.length > 1 ? hd.pop() : ''; return { title: hd.join(' '), org, from: monIso(q[1]), to: monIso(q[2]), ...f(kv, li) }; }).filter(x => x.title).map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => v))); if (a.length) out[k] = a; };
  items('work', (kv, li) => ({ place: kv.Mjesto, country: kv.Zemlja, desc: li.join('\n') })); items('edu', (kv, li) => ({ addr: kv.Adresa || [kv.Mjesto, kv.Zemlja].filter(Boolean).join(', '), gpa: kv['Konačna ocjena'], thesis: kv['Završni rad'], desc: li.join('\n') })); items('projects', (kv, li) => ({ desc: li.join('\n') }));
  /* jezici, vještine, dozvola */
  const lg = sec('lang'), la = []; if (lg) { const nat = lg.match(/Materinski jezik\/jezici: ?([^\n]+)/)?.[1]; if (nat) nat.split(/,| i /).map(x => x.trim()).filter(Boolean).forEach(x => la.push({ title: x[0].toUpperCase() + x.slice(1), native: 'Da' })); const L = lg.split('\n').map(l => l.trim()).filter(Boolean); let c = null; for (const l of L) { if (/^(Materinski|Drugi)/.test(l)) continue; if (/^\p{L}+( \p{L}+)?$/u.test(l) && !/^[A-C][12]$/.test(l) && l !== l.toUpperCase()) { c = { title: l[0].toUpperCase() + l.slice(1) }; la.push(c); continue; } if (c) for (const [k, n] of [['listen', 'SLUŠANJE'], ['read', 'ČITANJE'], ['write', 'PISANJE'], ['speak', 'GOVORNA PRODUKCIJA'], ['talk', 'GOVORNA INTERAKCIJA']]) { const v = l.match(new RegExp(`${n} ([A-C][12])`)); if (v) c[k] = v[1]; } } if (la.length) out.lang = la; }
  const lst = k => sec(k).replace(/\n/g, ' ').split(/\s*[|•]\s*/).map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length > 1).map(title => ({ title: title.slice(0, 200) })); for (const k of ['digital', 'pro', 'hobby']) { const a = lst(k); if (a.length) out[k] = a.slice(0, 15); }
  const lic = [...(sec('licence') + '\n' + t0.slice(marks.find(m => m.k === 'licence')?.b ?? t0.length)).matchAll(/(?:Automobili|Motocikli|Mopedi|Kamioni|Autobusi|Traktori)[^:\n]*: *([A-H][\dE,+ A-H]*)/g)].map(m => m[1].trim()); if (lic.length) out.licence = { cats: [...new Set(lic.join(', ').split(/, */))].join(', ') };
  const ab = sec('about'); if (ab) out.about = { summary: ab.replace(/\n/g, ' ').slice(0, 1500) };
  return out;
}
