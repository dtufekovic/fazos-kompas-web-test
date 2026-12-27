'use strict';
/* Grafikoni: prstenovi, raspodjela ocjena, dijeljene trake, poredak i stupci kroz vrijeme. Boje su u app.css (--c-*, --o1 do --o5). */

const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
/* oblačić: prvi redak je naslov, ostali su [boja, vrijednost, naziv]. Sve se upisuje kao običan tekst. */
const tip = (t, rows = []) => raw(`tabindex="0" data-tip="${esc(JSON.stringify([t, ...rows]))}"`);

/* prsten: v od max, u sredini broj */
const gauge = (v, max, txt, sub, cls = '') => h`<span class="gg ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="43"/>${v > 0 && raw(`<circle class="v" cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${Math.max(1, Math.min(100, v / max * 100)).toFixed(1)} 200" transform="rotate(-90 50 50)"/>`)}</svg><span><b>${txt}</b>${sub && h`<small>${sub}</small>`}</span></span>`;
const gaugeT = (v, max, txt, sub, l, note, cls) => h`<div class="gt">${gauge(v, max, txt, sub, cls)}<div><b>${l}</b><small>${note}</small></div></div>`;

/* koliko je puta dana koja ocjena, od 1 do 5 */
const likert = (cn, dk, label) => { const n = sum(cn), q = [5, 4, 3, 2, 1].map(i => [`o${i}`, cn[i - 1], `ocjena ${i}`]).filter(x => x[1]); return h`<span class="lk" role="img" aria-label="${label}: ${q.map(x => `${x[2]} ${x[1]} puta`).join(', ') || 'nema ocjena'}" ${tip(label, [...q, ...(dk ? [['', dk, 'ne zna']] : [])])}>${n ? cn.map((c, i) => c > 0 && h`<i class="o${i + 1}" style="flex:${c}"></i>`) : h`<i class="o0" style="flex:1"></i>`}</span>`; };
const likertKey = () => h`<p class="lkk"><span>vrlo slabo</span>${[1, 2, 3, 4, 5].map(i => h`<i class="o${i}">${i}</i>`)}<span>odlično</span></p>`;

/* jedna cjelina podijeljena na dijelove: [{ l, v, c }] */
const splitB = (t, l) => { const n = sum(l.map(x => x.v)); return h`<div class="pt"><b>${t}</b>${n ? h`<span class="ptb" role="img" aria-label="${t} ${l.map(x => `${x.l} ${x.v}`).join(', ')}" ${tip(t, l.map(x => [x.c, `${pc(x.v, n)} %`, `${x.l} (${x.v})`]))}>${l.map(x => x.v > 0 && h`<i class="${x.c}" style="flex:${x.v}">${x.v / n >= .15 && `${pc(x.v, n)} %`}</i>`)}</span>` : h`<p class="muted">Još nema odgovora.</p>`}<p class="lgd">${l.map(x => h`<span class="${x.v ? '' : 'z'}"><i class="${x.c}"></i>${x.l} <b>${x.v}</b></span>`)}</p></div>`; };

/* poredak: [{ l, v, s, c, side }], jedna boja, broj na kraju */
const rank = (data, o = {}) => { const mx = o.max || Math.max(1, ...data.map(d => d.v)), n = o.of || 0; return data.length ? h`<div class="rk ${o.cls || ''}">${data.map(d => h`<div class="rkr" data-key="rk-${d.l}" ${tip(d.l, [[d.c || 'c1', d.v, o.unit || ''], ...(n ? [['', `${pc(d.v, n)} %`, o.ofT || 'od ukupnog broja']] : [])])}>${d.side}<span class="rkl">${d.l}${d.s && h`<small>${d.s}</small>`}</span><span class="rkb"><i class="${d.c || 'c1'}" style="width:${d.v ? Math.max(1.5, d.v / mx * 100) : 0}%"></i></span><b>${d.v}</b></div>`)}</div>` : h`<p class="pad muted">Još nema podataka.</p>`; };
/* poredak s više skupina u istom retku: ser = [[ključ, naziv, boja]] */
const legend = ser => h`<p class="lgd">${ser.map(([, l, c]) => h`<span><i class="${c}"></i>${l}</span>`)}</p>`;
const stackR = (data, ser) => { const mx = Math.max(1, ...data.map(d => sum(ser.map(s => d[s[0]])))); return h`<div class="rk">${data.map(d => { const n = sum(ser.map(s => d[s[0]])); return h`<div class="rkr" data-key="st-${d.l}" ${tip(d.l, ser.map(([k, l, c]) => [c, d[k], l]))}><span class="rkl">${d.l}</span><span class="rkb m" style="--w:${n / mx * 100}%">${ser.map(([k, , c]) => d[k] > 0 && h`<i class="${c}" style="flex:${d[k]}"></i>`)}</span><b>${n}</b></div>`; })}</div>`; };
const pairR = (data, ser) => { const mx = Math.max(1, ...data.flatMap(d => ser.map(s => d[s[0]]))); return h`<div class="rk pr">${data.map(d => h`<div class="rkr" data-key="pr-${d.l}" ${tip(d.l, ser.map(([k, l, c]) => [c, d[k], l]))}>${d.side}<span class="rkl">${d.l}</span><span class="rkd">${ser.map(([k, , c]) => h`<span class="rkb"><i class="${c}" style="width:${d[k] ? Math.max(1.5, d[k] / mx * 100) : 0}%"></i></span><b>${d[k]}</b>`)}</span></div>`)}</div>`; };

/* stupci kroz vrijeme: [{ l, v, t, on }], najviši i trenutačni imaju ispisanu vrijednost */
const colsG = (data, unit = '') => {
  const top = Math.max(...data.map(d => d.v), 1), st = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(s => top / s <= 4) || Math.ceil(top / 4), mx = Math.ceil(top / st) * st, tk = Array.from({ length: mx / st + 1 }, (_, i) => i * st), hi = data.findIndex(d => d.v === top), dense = data.length > 7;
  return h`<div class="cg ${dense ? 'ds' : ''}" role="group" aria-label="${data.map(d => `${d.t || d.l}: ${d.v}`).join(', ')}"><div class="cgy" aria-hidden="true">${tk.map(t => h`<span style="bottom:${t / mx * 100}%">${t}</span>`)}</div><div class="cgp">${tk.map(t => h`<hr style="bottom:${t / mx * 100}%">`)}${data.map((d, i) => h`<div class="cgc ${d.on ? 'on' : ''}" data-key="cg-${i}" ${tip(d.t || d.l, [[d.on ? 'c1' : 'c0', d.v, unit]])}><i style="height:${d.v / mx * 100}%">${(d.on || i === hi) && d.v > 0 && h`<b>${d.v}</b>`}</i><span>${d.l}</span></div>`)}</div></div>`;
};
/* tablica s istim brojkama, za čitač zaslona i ispis */
const asTable = (head, rows) => h`<details class="grp tbv"><summary><span><b>Prikaži kao tablicu</b></span></summary><div class="scroll"><table><thead><tr>${head.map(x => h`<th>${x}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map(x => h`<td>${x}</td>`)}</tr>`)}</tbody></table></div></details>`;
const segCtl = (act, cur, l) => h`<div class="seg wd" role="tablist">${l.map(([k, t, n]) => h`<button type="button" role="tab" aria-selected="${cur === k ? 'true' : 'false'}" aria-pressed="${cur === k ? 'true' : 'false'}" data-act="${act}" data-k="${k}">${t}${n != null && h` <small>${n}</small>`}</button>`)}</div>`;

/* oblačić s podacima: miš, dodir i tipkovnica */
(() => {
  let box, cur;
  const hide = () => { if (box) box.hidden = true; cur?.classList.remove('hov'); cur = null; };
  const show = el => {
    if (cur === el) return; hide(); let d; try { d = JSON.parse(el.dataset.tip); } catch { return; }
    if (!box) { box = document.createElement('div'); box.id = 'tip'; box.setAttribute('role', 'tooltip'); document.body.append(box); }
    const mk = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; e.textContent = t; return e; };
    box.replaceChildren(mk('p', '', d[0]), ...d.slice(1).map(([c, v, l]) => { const r = document.createElement('div'); r.append(mk('i', c || 'no', ''), mk('b', '', String(v)), mk('span', '', l || '')); return r; }));
    cur = el; el.classList.add('hov'); box.hidden = false; const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), w = document.documentElement.clientWidth;
    box.style.left = `${Math.max(8, Math.min(w - b.width - 8, r.left + r.width / 2 - b.width / 2))}px`; box.style.top = `${r.top - b.height - 8 > 8 ? r.top - b.height - 8 : r.bottom + 8}px`;
  };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const t = e.target.closest?.('[data-tip]'); t ? show(t) : hide(); } });
  document.addEventListener('click', e => { const t = e.target.closest?.('[data-tip]'); t ? show(t) : hide(); });
  document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.matches(':focus-visible')) show(t); else if (!t) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true, capture: true }); addEventListener('resize', hide);
})();
