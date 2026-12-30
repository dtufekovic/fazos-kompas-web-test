'use strict';
/* Zamjena dana prakse: student javi kad ne može doći, a sustav predloži zamjenske dane do krajnjeg datuma.
   Odobrava poslodavac ili administrator. Sve provjere ponavlja baza (kompas_zamjena, migracija 32). */

const ZST = { wait: ['Čeka odluku', 'warn'], ok: ['Odobreno', ''], no: ['Nije odobreno', 'miss'] };
const pomOf = x => x?.pom && typeof x.pom === 'object' ? x.pom : null, zahOf = x => x?.zah && typeof x.zah === 'object' && x.zah.st ? x.zah : null;
const zamOk = x => !!x?.place && ['assigned', 'issued'].includes(x.status) && !!x.start && !!x.end && !dolOf(x).ok;
const zamKraj = x => { const z = frR(tOf(x))?.z; if (z) return z; const d = dayObj(x.end); d.setDate(d.getDate() + 60); return isoDay(d); };
const dShort = k => fmtDay(k).slice(0, 6), dList = l => (l || []).map(dShort).join(', '), zamT = z => `${dList(z.out)} → ${z.in?.length ? dList(z.in) : 'bez zamjene'}`;
/* mogući zamjenski dani: prvo dani smjera nakon završetka, zatim ostali radni dani do krajnjeg datuma */
function zamDays(x) {
  const off = offOf(tOf(x)), have = new Set(datesOf(x)), w = visitDays(x.visits), z = zamKraj(x), rows = occ() || [], o = []; const d = dayObj(isoDay()); if (dayObj(x.start) > d) d.setTime(dayObj(x.start).getTime()); d.setDate(d.getDate() + 1);
  for (let i = 0; i < 400; i++) { const k = isoDay(d), wd = d.getDay(); if (k > z) break; if (wd && (wd < 6 || w.includes(6)) && !holiday(d) && !isOff(k, off) && !have.has(k) && frFree({ term: tOf(x), e: x.place, l: x.loc || '', start: k, end: k, d: [k] }, x, rows) > 0) o.push({ k, p: w.includes(wd) && k > x.end }); d.setDate(d.getDate() + 1); }
  return o;
}
const zamPick = (x, n) => { const l = zamDays(x), a = [...l.filter(q => q.p), ...l.filter(q => !q.p && q.k > x.end), ...l.filter(q => !q.p && q.k <= x.end).reverse()]; return a.slice(0, n).map(q => q.k).sort(); };
const zamSync = () => { const m = S.ui.zm, x = one('praksa', m.id); m.out.sort(); const keep = m.in.filter(k => k).slice(0, m.out.length), more = zamPick(x, 40).filter(k => !keep.includes(k)); while (keep.length < m.out.length && more.length) keep.push(more.shift()); m.in = keep.sort(); };
ACT.zam = d => {
  const x = one('praksa', d.id), z = zahOf(x), stu = role() === 'student' || role() === 'alumni', r = !stu && z?.st === 'wait'; S.ui.zm = { id: d.id, out: r ? [...z.out] : [], in: r ? [...z.in] : [], req: r };
  openModal(() => {
    const m = S.ui.zm, y = m && one('praksa', m.id); if (!y || !zamOk(y)) return null; occGet(); const t = isoDay(), o = dolOf(y), wk = (() => { const q = dayObj(t); q.setDate(q.getDate() - 7); return isoDay(q); })(), ds = datesOf(y).filter(k => o.days[k] !== 1 && (!stu || k >= wk)), av = zamDays(y), end = [...datesOf(y).filter(k => !m.out.includes(k)), ...m.in].sort().at(-1), miss = m.out.length - m.in.length;
    return { title: stu ? 'Ne mogu doći na praksu' : `Zamjena dana: ${pName(y)}`, body: h`<p class="lead">${y.place}, ${y.loc}</p>${m.req && zahOf(y)?.t && h`<p class="note ok"><span><b>Poruka studenta:</b> ${zahOf(y).t}</span></p>`}
      <h4>${stu ? 'Koje dane ne možete doći?' : 'Dani na koje student ne dolazi'}</h4>${ds.length ? h`<div class="dds">${ds.map(k => h`<button type="button" class="dd ${m.out.includes(k) ? 'n' : ''}" data-key="zo-${k}" data-act="zamO" data-k="${k}" aria-pressed="${m.out.includes(k) ? 'true' : 'false'}" aria-label="${fmtDay(k)}"><span>${fmtWd(k)}</span>${m.out.includes(k) ? ico('x') : h`<i></i>`}</button>`)}</div>` : h`<p class="muted">Nema dana koje možete zamijeniti.</p>`}
      ${m.out.length > 0 && h`<h4>Zamjenski dani</h4><div class="grid2">${m.in.map((k, i) => field(`zi${i}`, `${i + 1}. zamjenski dan`, k, { opts: [...new Map([...av.filter(q => q.k === k || !m.in.includes(q.k)).map(q => q.k), k].sort().map(q => [q, `${WDN[dayObj(q).getDay()]}, ${fmtDay(q)}`]))], change: 'zamI', attr: `data-i="${i}"` }))}</div>${miss > 0 && h`<p class="note zmi"><span>Do ${fmtDay(zamKraj(y))} nema više slobodnih dana, pa ${plural(miss, 'dan ostaje', 'dana ostaju', 'dana ostaje')} bez zamjene. ${stu ? 'Nadoknadu dogovorite s koordinatorom.' : ''}</span></p>`}<p class="note ok zmi"><span><b>Praksa bi završila ${fmtDay(end)}</b>${end === y.end ? ' Završetak se ne mijenja.' : ` Sada završava ${fmtDay(y.end)}`}</span></p>
      ${stu && field('zmT', 'Poruka poslodavcu (neobavezno)', m.t || '', { area: 2, change: 'zamT', attr: 'maxlength="300"', hint: 'Vide je poslodavac i administrator. Ne upisujte dijagnozu ni druge zdravstvene podatke.' })}`}`,
      foot: h`${btn('close', 'Odustani')}${m.req && btn('zamNo', 'Ne odobri', { data: { id: y.id } })}${btn('zamGo', stu ? 'Pošalji zahtjev' : m.req ? 'Odobri' : 'Spremi zamjenu', { cls: 'pri', icon: stu ? 'send' : 'check', dis: !m.out.length })}` };
  }, { wide: true });
};
ACT.zamO = d => { const m = S.ui.zm; m.out = m.out.includes(d.k) ? m.out.filter(k => k !== d.k) : [...m.out, d.k]; zamSync(); draw(); };
ACT.zamI = (d, el) => { const m = S.ui.zm; m.in[+d.i] = el.value; m.in.sort(); draw(); };
ACT.zamT = (d, el) => { S.ui.zm.t = el.value; };
const zamRpc = async (i, op, d = {}) => { await http('/rest/v1/rpc/kompas_zamjena', { body: { i, op, d } }); S.ui.occ = null; await DB.pull(); };
ACT.zamGo = async () => { const m = S.ui.zm, stu = role() === 'student' || role() === 'alumni', t = $('#zmT')?.value ?? m.t ?? ''; if (!m.out.length) fail('Odaberite dane.'); try { await zamRpc(m.id, stu ? 'ask' : 'ok', { out: m.out, in: m.in, ...(stu ? { t } : {}) }); } catch (e) { S.ui.occ = null; draw(); throw e; } S.ui.zm = null; closeModal(); toast(stu ? 'Zahtjev je poslan. Javit ćemo vam kad se odluči.' : 'Zamjena je spremljena, student je obaviješten.'); };
ACT.zamOk = async d => { await zamRpc(d.id, 'ok'); toast('Zamjena je odobrena, student je obaviješten.'); };
ACT.zamNo = d => openModal(() => ({ title: 'Ne odobriti zamjenu?', body: h`<form data-form="zamNo" id="znF"><input type="hidden" name="id" value="${d.id}">${field('znT', 'Razlog ili prijedlog (neobavezno)', '', { name: 'why', area: 3, attr: 'maxlength="300"', hint: 'Student ga vidi u obavijesti.' })}</form>`, foot: h`${btn('close', 'Odustani')}<button type="submit" form="znF" class="btn pri">Ne odobri</button>` }));
FORM.zamNo = async v => { await zamRpc(v.id, 'no', { why: v.why }); S.ui.zm = null; closeModal(); toast('Student je obaviješten.'); };
ACT.zamX = d => confirmBox('Povući zahtjev?', 'Dani prakse ostaju kakvi jesu.', 'Povuci', async () => { await zamRpc(d.id, 'drop'); toast('Zahtjev je povučen.'); });
/* zahtjevi koji čekaju, neovisno o odabranom semestru */
const zamWait = () => all('praksa', x => zahOf(x)?.st === 'wait' && zamOk(x)).sort((a, b) => zahOf(a).at - zahOf(b).at);
function zamCard(f = '') {
  const l = zamWait().filter(x => !f || x.place === f); return l.length > 0 && card('Zahtjevi za zamjenu dana', h`<div class="rows">${l.map(x => { const z = zahOf(x); return h`<div class="row wrap" data-key="zm-${x.id}"><span><b>${pName(x)}</b><small>${[role() === 'admin' && x.place, x.loc].filter(Boolean).join(', ')}</small><small class="wt">ne može ${dList(z.out)} · zamjena ${z.in?.length ? dList(z.in) : 'nije predložena'}</small>${z.t && h`<small><em>${z.t}</em></small>`}</span><div class="acts">${btn('zamOk', 'Odobri', { cls: 'sm pri', icon: 'check', data: { id: x.id } })}${btn('zam', 'Promijeni', { cls: 'sm', data: { id: x.id } })}${btn('zamNo', 'Ne odobri', { cls: 'sm', data: { id: x.id } })}</div></div>`; })}</div>`, { side: chip(`${l.length}`, 'warn') });
}
/* student: stanje zadnjeg zahtjeva i gumb */
function zamStu(x) {
  const z = zahOf(x), t = isoDay(); if (!zamOk(x)) return ''; const last = [...(z?.out || []), ...(z?.in || [])].sort().at(-1) || '', show = z && (z.st === 'wait' || last >= t || now() - (z.rat || z.at) < 7 * 864e5);
  return h`${show && h`<p class="note ${z.st === 'ok' ? 'ok' : ''}" data-key="zah"><span><b>${z.st === 'wait' ? 'Zahtjev za zamjenu dana čeka odluku' : z.st === 'ok' ? 'Zamjena dana je odobrena' : 'Zamjena dana nije odobrena'}</b><br>${zamT(z)}${z.st === 'ok' ? `, praksa završava ${fmtDay(x.end)}` : ''}${z.st === 'no' && z.why && h`<br>${z.why}`}</span>${z.st === 'wait' && btn('zamX', 'Povuci', { cls: 'sm', data: { id: x.id } })}</p>`}`;
}
const zamInfo = x => { const p = pomOf(x); return p && (p.out?.length || p.in?.length) ? h`<p class="muted zmi">Zamjene dana: ${dList(p.out) || '–'} → ${dList(p.in) || 'bez zamjene.'} Prvotni završetak ${fmtDay(p.z0)}</p>` : ''; };

/* ---------- lista čekanja u prijavnom obrascu (kompas_cekaj, migracija 33) ---------- */
const cekOf = (t = prk().term) => all('cekanje', c => c.term === t), cekMine = () => cekOf().filter(c => c.userId === S.uid && c.start > isoDay()).sort((a, b) => a.start.localeCompare(b.start));
const cekHas = s => cekMine().find(c => c.slot === s.id && c.e === s.e && c.l === s.l);
const cekRpc = async (op, d) => { await http('/rest/v1/rpc/kompas_cekaj', { body: { op, d } }); await DB.pull(); };
ACT.cek = async d => { const f = $('#prForm'), v = f ? vals(f) : {}; try { await cekRpc('add', { e: d.e, l: d.l, slot: d.s, program: v.program, mode: v.mode, year: v.year }); } catch (e) { S.ui.occ = null; draw(); throw e; } toast('Na listi ste. Javit ćemo vam ako se mjesto oslobodi.'); };
ACT.cekX = async d => { await cekRpc('del', { id: d.id }); toast('Više niste na listi čekanja.'); };
function cekCard() {
  const l = cekMine(); return l.length > 0 && prOpen() && h`<div class="cek" data-key="cek"><h4>Čekate mjesto</h4><div class="rows flat">${l.map(c => h`<div class="row wrap" data-key="ck-${c.id}"><span><b>${c.e}, ${c.l}</b><small>početak ${fmtDay(c.start)} · ${c.n ? 'mjesto se oslobodilo, provjerite je li još slobodno' : 'javit ćemo vam ako se oslobodi'}</small></span>${btn('cekX', 'Odustani', { cls: 'sm', data: { id: c.id } })}</div>`)}</div></div>`;
}
