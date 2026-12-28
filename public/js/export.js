'use strict';
/* Datoteke: PDF, Word, CSV, kalendar, QR kod i čitanje dokumenata. */

async function saveFile(filename, data) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.append(a); a.click(); a.remove(); toast('Datoteka je preuzeta: ' + filename); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const fileName = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dokument';
const loadScript = src => new Promise((ok, no) => { if ($(`script[src="${src}"]`)?._ok) return ok(); const s = document.createElement('script'); s.src = src; s.onload = () => { s._ok = true; ok(); }; s.onerror = () => no({ code: 'user', message: 'Potrebna datoteka se nije učitala. Osvježite stranicu.' }); document.head.append(s); });
const csv = rows => '\ufeff' + rows.map(r => r.map(c => { const s = String(c ?? ''), t = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? "'" + s : s; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(';')).join('\r\n');

/* ---------- PDF s hrvatskim slovima ---------- */
const PDFF = {};
const pdfFonts = u => PDFF[u] ||= fetch(u).then(r => r.json()).catch(e => { delete PDFF[u]; throw e; });
async function PDF({ font = 'data/pdf-font.json', foot: hasFoot = true, lang = 'hr-HR', proj = false } = {}) {
  const ozn = proj ? await projJpeg() : null, MB = ozn ? 62 : 48; /* dno stranice s oznakama projekta */
  const pdfFont = await pdfFonts(font), FK = Object.keys(pdfFont), I0 = 3 + 5 * FK.length;
  const W = 595, H = 842, M = 48, pages = [], imgs = [], links = []; let ops, y;
  const F = b => pdfFont[b] || pdfFont[b ? 'bold' : 'regular'];
  const gid = (f, c) => f.cmap[c.codePointAt(0)] ?? f.cmap[63];
  const width = (t, s, b) => { const f = F(b); let w = 0; for (const c of t) w += f.w[gid(f, c)] || 0; return w * s / 1000; };
  const hex = (t, b) => { const f = F(b); return [...t].map(c => gid(f, c).toString(16).padStart(4, '0')).join(''); };
  const page = () => { ops = []; pages.push(ops); y = H - M; };
  const col = c => c.map(x => (x / 255).toFixed(3)).join(' ');
  const wrap = (t, s, b, mw) => {
    const out = [];
    for (const p of String(t ?? '').split('\n')) {
      let l = '';
      for (let w of p.split(/\s+/)) {
        while (width(w, s, b) > mw) { let i = w.length - 1; while (i > 1 && width(w.slice(0, i), s, b) > mw) i--; if (l) { out.push(l); l = ''; } out.push(w.slice(0, i)); w = w.slice(i); }
        const n = l ? l + ' ' + w : w; if (width(n, s, b) > mw) { out.push(l); l = w; } else l = n;
      }
      out.push(l);
    }
    return out;
  };
  page(); if (ozn) imgs.push(ozn);
  /* putanja sa SVG naredbama M, L, C, Z u polju 12 x 12 */
  const pathOps = (d, x, top, k) => d.replace(/([MLCZ])([^MLCZ]*)/g, (_, c, a) => { const v = (a.match(/-?[\d.]+/g) || []).map((n, i) => (i % 2 ? H - top - n * k : x + n * k).toFixed(2)).join(' '); return c === 'Z' ? 'h ' : `${v} ${{ M: 'm', L: 'l', C: 'c' }[c]} `; });
  const circ = (x, cy, r) => { const q = r * .5523, Y = H - cy, n = v => v.toFixed(2); return `${n(x + r)} ${n(Y)} m ${n(x + r)} ${n(Y + q)} ${n(x + q)} ${n(Y + r)} ${n(x)} ${n(Y + r)} c ${n(x - q)} ${n(Y + r)} ${n(x - r)} ${n(Y + q)} ${n(x - r)} ${n(Y)} c ${n(x - r)} ${n(Y - q)} ${n(x - q)} ${n(Y - r)} ${n(x)} ${n(Y - r)} c ${n(x + q)} ${n(Y - r)} ${n(x + r)} ${n(Y - q)} ${n(x + r)} ${n(Y)} c h`; };
  const api = {
    /* crtanje na točnom mjestu; top je gornji rub retka od vrha stranice */
    page, width, put(x, top, t, { s = 10, f = 'regular', c = [0, 0, 0], right = 0 } = {}) { const X = right ? x - width(t, s, f) : x; ops.push(`BT /${{ bold: 'B', italic: 'I' }[f] || 'R'} ${s} Tf ${col(c)} rg ${X.toFixed(2)} ${(H - top - F(f).asc * s / 1000).toFixed(2)} Td <${hex(t, f)}> Tj ET`); return api; },
    rect(x, top, w, hh, c) { ops.push(`${col(c)} rg ${x.toFixed(2)} ${(H - top - hh).toFixed(2)} ${w.toFixed(2)} ${hh.toFixed(2)} re f`); return api; },
    img(im, x, top, w, hh) { imgs.push(im); ops.push(`q ${w.toFixed(2)} 0 0 ${hh.toFixed(2)} ${x.toFixed(2)} ${(H - top - hh).toFixed(2)} cm /I${imgs.length} Do Q`); return api; },
    photo(im, x, cy, r, c) { const k = 2 * r / Math.min(im.w, im.h), w = im.w * k, hh = im.h * k; ops.push(`q ${circ(x, cy, r)} W n`); api.img(im, x - w / 2, cy - hh / 2, w, hh); ops.push(`Q ${col(c)} RG 2 w ${circ(x, cy, r + 1)} S`); return api; },
    icon(ps, x, top, size, c) { const k = size / 12; for (const [d, m] of ps) ops.push(m === 'f' || m === 'w' ? `${col(m === 'f' ? c : [255, 255, 255])} rg ${pathOps(d, x, top, k)}f` : `${col(m === 'ws' ? [255, 255, 255] : c)} RG 1 J 1 j ${(CVW1[m] * k).toFixed(2)} w ${pathOps(d, x, top, k)}S`); return api; },
    link(x, top, w, hh, u) { links.push({ p: pages.length - 1, a: `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[x, H - top - hh, x + w, H - top].map(v => v.toFixed(1)).join(' ')}]/A<</S/URI/URI(${encodeURI(u).replace(/%25/g, '%').replace(/[()\\]/g, '\\$&')})>>>>` }); return api; },
    text(t, { s = 10, b = false, c = [35, 45, 40], x = 0, gap = 4, lead = 1.38, w = W - 2 * M - x } = {}) {
      for (const l of wrap(t, s, b, w)) { if (y - s < MB) page(); y -= s * lead; if (l) ops.push(`BT /${b ? 'B' : 'R'} ${s} Tf ${col(c)} rg ${(M + x).toFixed(1)} ${y.toFixed(1)} Td <${hex(l, b)}> Tj ET`); }
      y -= gap; return api;
    },
    head(t) { if (y < M + 60) page(); y -= 8; api.text(t, { s: 12.5, b: true, c: [6, 60, 37], gap: 2 }); ops.push(`${col([120, 192, 46])} RG 1.2 w ${M} ${y.toFixed(1)} m ${W - M} ${y.toFixed(1)} l S`); y -= 5; return api; },
    band(t, sub, img) {
      const hh = img ? 104 : 84; ops.push(`${col([6, 60, 37])} rg 0 ${H - hh} ${W} ${hh} re f`);
      if (img) { imgs.push(img); const k = 72, r = Math.min(img.w, img.h); ops.push(`q ${W - M - k} ${H - 16 - k} ${k} ${k} re W n ${(k * img.w / r).toFixed(1)} 0 0 ${(k * img.h / r).toFixed(1)} ${(W - M - k - (k * img.w / r - k) / 2).toFixed(1)} ${(H - 16 - k - (k * img.h / r - k) / 2).toFixed(1)} cm /I${imgs.length} Do Q`); }
      y = H - 22; const w = W - 2 * M - (img ? 90 : 0); api.text(t, { s: 20, b: true, c: [255, 255, 255], gap: 0, w }); api.text(sub, { s: 9.5, c: [214, 236, 200], gap: 0, w }); y = Math.min(y, H - hh) - 14; return api;
    },
    /* fotografije u redovima iste visine */
    pics(l, hh = 128) { const mw = W - 2 * M; let x = 0, on = false; for (const im of l) { const w = Math.min(im.w * hh / im.h, mw); if (!on || x + w > mw) { if (y - hh - 6 < MB) page(); y -= hh + (on ? 6 : 0); x = 0; on = true; } api.img(im, M + x, H - y - hh, w, w * im.h / im.w); x += w + 6; } if (on) y -= 6; return api; },
    table(headRow, rows, ws) {
      const tot = sum(ws), cw = ws.map(w => w / tot * (W - 2 * M));
      const row = (r, b) => { const ls = r.map((c, i) => wrap(c, 8, b, cw[i] - 6)), hh = Math.max(...ls.map(l => l.length)) * 10.5 + 5; if (y - hh < MB) { page(); if (!b) row(headRow, true); } if (b) ops.push(`${col([229, 243, 214])} rg ${M} ${(y - hh).toFixed(1)} ${W - 2 * M} ${hh.toFixed(1)} re f`); let x = M; ls.forEach((l, i) => { l.forEach((t, k) => t && ops.push(`BT /${b ? 'B' : 'R'} 8 Tf ${col([35, 45, 40])} rg ${(x + 3).toFixed(1)} ${(y - 9.5 - k * 10.5).toFixed(1)} Td <${hex(t, b)}> Tj ET`)); x += cw[i]; }); y -= hh; ops.push(`${col([220, 228, 215])} RG .5 w ${M} ${y.toFixed(1)} m ${W - M} ${y.toFixed(1)} l S`); };
      row(headRow, true); rows.forEach(r => row(r)); y -= 8; return api;
    },
    md(t) { for (const l of String(t).split('\n')) { const hd = l.match(/^#+\s+(.*)/), li = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/), c = s => s.replace(/\*\*?/g, ''); if (hd) api.head(c(hd[1])); else if (li) api.text('• ' + c(li[1]), { x: 8, gap: 1 }); else if (l.trim()) api.text(c(l)); } return api; },
    async blob() {
      const enc = new TextEncoder(), parts = [], off = []; let len = 0;
      const push = d => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); len += u.length; };
      const obj = (n, d, st) => { off[n] = len; push(`${n} 0 obj\n`); if (st) { push(d.replace('>>', `/Length ${st.length}>>`) + '\nstream\n'); push(st); push('\nendstream'); } else push(d); push('\nendobj\n'); };
      const zip = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
      push('%PDF-1.7\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]));
      const base = I0 + imgs.length, kids = pages.map((_, i) => `${base + i * 2} 0 R`).join(' ');
      obj(1, `<</Type/Catalog/Pages 2 0 R/Lang(${lang})>>`); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${kids}]>>`);
      let n = 3;
      for (const b of FK) {
        const f = F(b), bin = Uint8Array.from(atob(f.b64), c => c.charCodeAt(0)), z = await zip(bin);
        const map = Object.entries(f.cmap).map(([u, g]) => `<${g.toString(16).padStart(4, '0')}> <${(+u).toString(16).padStart(4, '0')}>`), chunks = []; for (let i = 0; i < map.length; i += 100) chunks.push(map.slice(i, i + 100));
        const cm = await zip(enc.encode(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange ${chunks.map(c => `${c.length} beginbfchar ${c.join('\n')} endbfchar`).join('\n')} endcmap end end`));
        obj(n, `<</Type/Font/Subtype/Type0/BaseFont/${f.name}/Encoding/Identity-H/DescendantFonts[${n + 1} 0 R]/ToUnicode ${n + 4} 0 R>>`);
        obj(n + 1, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${f.name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${n + 2} 0 R/CIDToGIDMap/Identity/W[0[${f.w.join(' ')}]]>>`);
        obj(n + 2, `<</Type/FontDescriptor/FontName/${f.name}/Flags 32/FontBBox[${f.bbox.join(' ')}]/ItalicAngle 0/Ascent ${f.asc}/Descent ${f.desc}/CapHeight ${f.cap}/StemV 80/FontFile2 ${n + 3} 0 R>>`);
        obj(n + 3, `<</Filter/FlateDecode/Length1 ${bin.length}>>`, z); obj(n + 4, '<</Filter/FlateDecode>>', cm); n += 5;
      }
      imgs.forEach((im, i) => obj(I0 + i, `<</Type/XObject/Subtype/Image/Width ${im.w}/Height ${im.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode>>`, im.data));
      for (let i = 0; i < pages.length; i++) {
        const foot = `BT /R 8 Tf ${col([120, 135, 125])} rg ${M} 26 Td <${hex(`FAZOS KOMPAS · ${i + 1} / ${pages.length}`)}> Tj ET`.replace(`${M} 26 Td`, `${ozn ? W - M - width(`FAZOS KOMPAS · ${i + 1} / ${pages.length}`, 8) : M} 26 Td`) + (ozn ? `\nq ${(30 * ozn.w / ozn.h).toFixed(1)} 0 0 30 ${M} 16 cm /I1 Do Q` : '');
        obj(base + i * 2, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${base + i * 2 + 1} 0 R/Resources<</Font<</R 3 0 R/B 8 0 R${FK[2] ? '/I 13 0 R' : ''}>>${imgs.length ? `/XObject<<${imgs.map((_, k) => `/I${k + 1} ${I0 + k} 0 R`).join('')}>>` : ''}>>${links.some(l => l.p === i) ? `/Annots[${links.filter(l => l.p === i).map(l => l.a).join('')}]` : ''}>>`);
        obj(base + i * 2 + 1, '<</Filter/FlateDecode>>', await zip(enc.encode(pages[i].join('\n') + (hasFoot ? '\n' + foot : ''))));
      }
      const cnt = base + pages.length * 2, x = len;
      push(`xref\n0 ${cnt}\n0000000000 65535 f \n${Array.from({ length: cnt - 1 }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${cnt}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
      return new Blob(parts, { type: 'application/pdf' });
    }
  };
  return api;
}
async function photoJpeg(u) {
  if (!u.photo) return null;
  try {
    const im = new Image(); im.src = picUrl(u.photo); await im.decode();
    const k = Math.min(1, 500 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); return { w: c.width, h: c.height, data: new Uint8Array(await bl.arrayBuffer()) };
  } catch { return null; }
}

/* ---------- životopis kao struktura za sve formate ---------- */
function cvBlocks(cv) {
  const d = v => /^\d{4}-\d\d-\d\d$/.test(v) ? fmtDay(v) : v, out = [];
  for (const s of CV) {
    if (s.k === 'personal') continue; const v = cv[s.k]; if (!v || (Array.isArray(v) && !v.length)) continue;
    if (s.one) { const lines = s.f.filter(f => v[f.k]).map(f => s.k === 'licence' ? v[f.k] : f.k === 'goal' ? `Cilj: ${v[f.k]}` : v[f.k]); if (lines.length) out.push({ t: s.l, items: [{ lines }] }); continue; }
    out.push({
      t: s.l, items: v.map(x => {
        const span = [d(x.from), x.to ? d(x.to) : x.from && ['work', 'edu', 'projects'].includes(s.k) ? 'danas' : ''].filter(Boolean).join(' – '), used = new Set(['title', 'from', 'to', 'org', 'place', 'role', 'desc', 'wins', 'proof', 'period', 'year']);
        const sub = [x.org, x.role, x.place, x.period, x.year, span].filter(Boolean).join(' · ');
        const rest = s.f.filter(f => !used.has(f.k) && x[f.k]).map(f => `${f.l}: ${x[f.k]}`).join(' · ');
        return { h: x.title, sub, lines: [rest, x.desc, x.wins && (s.k === 'work' ? 'Postignuća: ' : 'Rezultati: ') + x.wins, x.proof && 'Primjer: ' + x.proof].filter(Boolean) };
      })
    });
  }
  return out;
}
const cvHead = cv => { const p = cv.personal || {}; return { name: [p.first, p.last].filter(Boolean).join(' '), line: [p.email, p.phone, [p.address, [p.zip, p.city].filter(Boolean).join(' '), p.country].filter(Boolean).join(', '), p.linkedin, p.web].filter(Boolean).join(' · ') }; };
async function cvExport(u, cv, fmt, lang = 'hr') {
  if (trLeft(u, lang)) fail('Prijevod još nije dovršen. Potvrdite preostale dijelove.');
  const hd = cvHead(cv), bl = lang === 'hr' ? cvBlocks(cv) : cvPlain(cvModel(u, cv, lang)), fn = 'cv-' + fileName(hd.name || u.name) + (lang === 'hr' ? '' : '-' + lang); hd.name ||= u.name;
  if (fmt === 'pdf') return saveFile(fn + '.pdf', await cvPdf(cvModel(u, cv, lang), await photoJpeg(u), await logoJpeg()));
  if (fmt === 'klas') { const p = await PDF(), k = [20, 20, 20]; p.text(hd.name, { s: 21, b: true, c: k, gap: 2 }); p.text(hd.line, { s: 9.5, c: [70, 70, 70], gap: 8 }); for (const b of bl) { p.text(b.t.toUpperCase(), { s: 10.5, b: true, c: k, gap: 3 }); for (const i of b.items) { if (i.h) p.text(i.h, { s: 10.5, b: true, c: k, gap: 0, x: 10 }); if (i.sub) p.text(i.sub, { s: 9, c: [80, 80, 80], gap: 1, x: 10 }); i.lines.forEach(l => p.text(l, { gap: 1, x: 10, c: k })); p.text('', { s: 3, gap: 0 }); } p.text('', { s: 3, gap: 2 }); } return saveFile(fn + '-klasicni.pdf', await p.blob()); }
  if (fmt === 'xml') return saveFile(fn + '.xml', cvXml(cv, hd.name));
  if (fmt === 'li') return saveFile(fn + '-linkedin.txt', liText(u, cv));
  if (fmt === 'docx') return saveFile(fn + '.docx', await cvDocx(cvModel(u, cv, lang), await photoJpeg(u), await logoJpeg()));
  if (fmt === 'html') { const ph = await photoJpeg(u), b64 = d => { let r = ''; for (let i = 0; i < d.length; i += 8192) r += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(r); }, lg = await fetch('data/fazos-logo.svg').then(r => r.text()).catch(() => ''); return saveFile(fn + '.html', String(h`<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${hd.name} – ${CVL[lang].cv}</title><style>${raw(CVCSS)}body{margin:0;background:#eef1ec}.ecv{max-width:793px;margin:0 auto}@media print{body{background:#fff}}</style>${cvHtml(cvModel(u, cv, lang), ph && 'data:image/jpeg;base64,' + b64(ph.data), 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(lg))))}</html>`)); }
  if (fmt === 'txt') return saveFile(fn + '.txt', [hd.name, hd.line, ...bl.flatMap(b => ['', b.t.toUpperCase(), ...b.items.flatMap(i => [i.h, i.sub, ...i.lines].filter(Boolean))])].join('\n'));
  return saveFile(fn + '.json', JSON.stringify(cv, null, 2));
}
/* XML: iste cjeline i polja kao u životopisu, za prijenos u druge sustave */
function cvXml(cv, name) {
  const x = v => esc(String(v)).replace(/&#39;/g, "'").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''), one = (s, o, p) => s.f.filter(f => o?.[f.k]).map(f => `${p}<${f.k}>${x(o[f.k])}</${f.k}>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<zivotopis ime="${x(name)}" izradeno="${isoDay()}" izvor="FAZOS KOMPAS">\n${CV.map(s => { const v = cv[s.k]; if (s.one) { const b = one(s, v, '    '); return b && `  <${s.k} naziv="${x(s.l)}">\n${b}\n  </${s.k}>`; } return v?.length ? `  <${s.k} naziv="${x(s.l)}">\n${v.map(o => `    <unos>\n${one(s, o, '      ')}\n    </unos>`).join('\n')}\n  </${s.k}>` : ''; }).filter(Boolean).join('\n')}\n</zivotopis>\n`;
}
/* tekst raspoređen po poljima LinkedIn profila */
function liText(u, cv) {
  const t = writeLocal('linkedin').split('\n\n'), it = k => cvBlocks({ [k]: cv[k] })[0]?.items.map(i => [i.h, i.sub, ...i.lines].filter(Boolean).join('\n')).join('\n\n'), sk = [...(cv.pro || []), ...(cv.digital || []), ...(cv.soft || [])].map(x => x.title).filter(Boolean);
  return [['NASLOV (Headline)', t[0]], ['O MENI (About)', t.slice(1).join('\n\n')], ['ISKUSTVO (Experience)', it('work')], ['OBRAZOVANJE (Education)', it('edu') || `Fakultet agrobiotehničkih znanosti Osijek, ${u.program}`], ['PROJEKTI (Projects)', it('projects')], ['CERTIFIKATI (Licenses)', it('certs')], ['VOLONTIRANJE (Volunteering)', it('vol')], ['VJEŠTINE (Skills)', sk.join(', ')], ['JEZICI (Languages)', (cv.lang || []).filter(l => l.title).map(l => `${l.title}${l.talk ? ` (${l.talk})` : ''}`).join(', ')]].filter(([, v]) => v).map(([a, b]) => `${a}\n${b}`).join('\n\n----------\n\n') + '\n';
}
/* spaja dijelove teksta prema razmaku na stranici: č i ć često su u zasebnom dijelu iste riječi */
function pdfLine(items) {
  let s = '', q; for (const t of items) { const h0 = Math.hypot(t.transform[2], t.transform[3]) || 10; if (q && t.str && !q.hasEOL && !/\s$/.test(s) && !/^\s/.test(t.str)) { const dx = t.transform[4] - (q.transform[4] + q.width), dy = Math.abs(t.transform[5] - q.transform[5]); if (dy > h0 * .5) s += '\n'; else if (dx > h0 * .14) s += ' '; } s += t.str; if (t.hasEOL) s += '\n'; if (t.str || t.hasEOL) q = t; }
  return s;
}
async function dwPdfText(buf, max = 15) {
  globalThis.pdfjsWorker ||= await import(new URL('vendor/pdf.worker.min.js', document.baseURI)); const lib = await import(new URL('vendor/pdf.min.js', document.baseURI));
  const doc = await lib.getDocument({ data: buf, isEvalSupported: false }).promise.catch(() => fail('PDF se ne može otvoriti (možda je zaštićen lozinkom).')); let out = ''; const pg = [];
  for (let i = 1; i <= Math.min(doc.numPages, max); i++) { const c = await (await doc.getPage(i)).getTextContent(); pg.push(c.items); out += pdfLine(c.items) + '\n'; }
  return { text: out, pg };
}
async function readDoc(file) {
  const n = file.name.toLowerCase();
  if (/\.(txt|md|csv|html?|json)$/.test(n)) return (await file.text()).replace(/<[^>]+>/g, ' ');
  if (n.endsWith('.docx')) {
    await loadScript('vendor/jszip.min.js'); const z = await JSZip.loadAsync(await file.arrayBuffer()).catch(() => fail('Word dokument je oštećen.')), f = z.file('word/document.xml'); if (!f) fail('Ovo nije ispravan Word dokument.');
    const d = new DOMParser().parseFromString(await f.async('string'), 'application/xml'); return [...d.getElementsByTagName('w:p')].map(p => [...p.getElementsByTagName('w:t')].map(t => t.textContent).join('')).join('\n');
  }
  if (n.endsWith('.pdf')) {
    const { text: out0, pg } = await dwPdfText(await file.arrayBuffer()); let out = out0;
    /* Europass sprema dijelove stranice izvan redoslijeda, pa se redci slažu po visini */
    if (isEuro(out)) out = pg.map(it => { const l = []; for (const t of it.filter(t => t.str.trim())) { const y = t.transform[5], r = l.find(q => Math.abs(q.y - y) < 3); r ? r.a.push(t) : l.push({ y, a: [t] }); } return l.sort((a, b) => b.y - a.y).map(r => pdfLine(r.a.sort((a, b) => a.transform[4] - b.transform[4]).map(t => ({ str: t.str, transform: t.transform, width: t.width })))).join('\n'); }).join('\n');
    return out;
  }
  fail('Podržani su PDF, Word (.docx) i tekstualne datoteke.');
}

/* ---------- kalendar i kontakt ---------- */
const ics = (id, title, day, time, min, place, desc) => { const e = s => String(s || '').replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n'), st = new Date(`${day}T${time || '09:00'}`), f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FAZOS KOMPAS//HR', 'BEGIN:VEVENT', `UID:${id}@kompas`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(st)}`, `DTEND:${f(new Date(+st + min * 60000))}`, `SUMMARY:${e(title)}`, `LOCATION:${e(place)}`, `DESCRIPTION:${e(desc)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); };
const vcard = u => { const p = u.name.split(' '), l = p.pop(); return ['BEGIN:VCARD', 'VERSION:3.0', `N:${l};${p.join(' ')}`, `FN:${u.name}`, `TITLE:${u.program ? 'FAZOS · ' + u.program : roleL(u)}`, u.email && `EMAIL:${u.email}`, u.phone && `TEL:${u.phone.replace(/\s/g, '')}`, u.city && `ADR:;;;${u.city};;;`, 'END:VCARD'].filter(Boolean).join('\n'); };

/* ---------- QR kod (byte način, razina ispravka M) ---------- */
function qr(text) {
  const data = new TextEncoder().encode(text);
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
  const rawBits = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; };
  let v = 1; const cap = v => Math.floor(rawBits(v) / 8) - ECC[v] * BLK[v], cb = v => v < 10 ? 8 : 16;
  while (v <= 20 && 4 + cb(v) + data.length * 8 > cap(v) * 8) v++; if (v > 20) return null;
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
  put(4, 4); put(data.length, cb(v)); data.forEach(b => put(b, 8)); const C = cap(v) * 8; put(0, Math.min(4, C - bits.length)); while (bits.length % 8) bits.push(0); for (let p = 236; bits.length < C; p ^= 236 ^ 17) put(p, 8);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 285; z ^= (y >>> i & 1) * x; } return z; };
  const dv = Array(ECC[v]).fill(0); dv[ECC[v] - 1] = 1; let rt = 1; for (let i = 0; i < ECC[v]; i++) { for (let j = 0; j < ECC[v]; j++) { dv[j] = mul(dv[j], rt); if (j + 1 < ECC[v]) dv[j] ^= dv[j + 1]; } rt = mul(rt, 2); }
  const rem = d => { const r = Array(ECC[v]).fill(0); for (const b of d) { const f = b ^ r.shift(); r.push(0); dv.forEach((c, i) => r[i] ^= mul(c, f)); } return r; };
  const tot = Math.floor(rawBits(v) / 8), nb = BLK[v], sh = nb - tot % nb, sl = Math.floor(tot / nb), blocks = []; let k = 0;
  for (let i = 0; i < nb; i++) { const d = cw.slice(k, k + sl - ECC[v] + (i < sh ? 0 : 1)); k += d.length; const e = rem(d); if (i < sh) d.push(null); blocks.push(d.concat(e)); }
  const fin = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] != null) fin.push(b[i]);
  const N = v * 4 + 17, m = Array.from({ length: N }, () => Array(N).fill(false)), fx = Array.from({ length: N }, () => Array(N).fill(false));
  const set = (x, y, d) => { m[y][x] = d; fx[y][x] = true; };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const fnd = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const q = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < N && yy >= 0 && yy < N) set(xx, yy, q !== 2 && q !== 4); } };
  fnd(3, 3); fnd(N - 4, 3); fnd(3, N - 4);
  const ap = []; if (v > 1) { const n = Math.floor(v / 7) + 2, st = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; for (let p = N - 7; ap.length < n - 1; p -= st) ap.unshift(p); ap.unshift(6); }
  ap.forEach((a, i) => ap.forEach((b, j) => { if (i === 0 && j === 0 || i === 0 && j === ap.length - 1 || i === ap.length - 1 && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const fmt = mk => { const d = mk; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 1335; const b = (d << 10 | r) ^ 21522, g = i => (b >>> i & 1) === 1; for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, g(i)); set(8, N - 8, true); };
  fmt(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 7973; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const c = (b >>> i & 1) === 1, a = N - 11 + i % 3, q = Math.floor(i / 3); set(a, q, c); set(q, a, c); } }
  let i = 0; for (let r = N - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let t = 0; t < N; t++) for (let j = 0; j < 2; j++) { const x = r - j, up = (r + 1 & 2) === 0, y = up ? N - 1 - t : t; if (!fx[y][x] && i < fin.length * 8) { m[y][x] = (fin[i >>> 3] >>> 7 - (i & 7) & 1) === 1; i++; } } }
  const MK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const app = k => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fx[y][x] && MK[k](x, y)) m[y][x] = !m[y][x]; };
  const pen = () => { let p = 0, dk = 0; for (let a = 0; a < N; a++) for (const g of [i => m[a][i], i => m[i][a]]) { let run = 1; for (let i = 1; i <= N; i++) { if (i < N && g(i) === g(i - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } } } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (m[y][x]) dk++; if (x < N - 1 && y < N - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; } return p + Math.floor(Math.abs(dk / N / N - .5) * 20) * 10; };
  let best = 0, bp = 1e9; for (let k = 0; k < 8; k++) { app(k); fmt(k); const p = pen(); if (p < bp) { bp = p; best = k; } app(k); }
  app(best); fmt(best); return m;
}
function qrSvg(text, size = 200) {
  const m = qr(text); if (!m) return ''; const N = m.length; let d = '';
  m.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 3} ${y + 3}h1v1h-1z`; }));
  return raw(`<svg class="qr" viewBox="0 0 ${N + 6} ${N + 6}" width="${size}" height="${size}" role="img" aria-label="QR kod" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${N + 6}v${N + 6}H0z"/><path fill="#063c25" d="${d}"/></svg>`);
}
