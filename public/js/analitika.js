'use strict';
/* Analitika fakulteta za administratora: praksa, pokazatelji projekta i zapošljavanje. */

ACT.ant = d => { S.ui.ant = d.k; draw(); };
function anAdmin() {
  const v = S.ui.ant || 'praksa';
  return h`${segCtl('ant', v, [['praksa', 'Praksa'], ['projekt', 'Projekt'], ['posao', 'Zaposlenja']])}${v === 'projekt' ? projCard() : v === 'posao' ? outStats1() : anPraksa()}`;
}

const wkMon = s => { const d = dayObj(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }, dm = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
/* koliko je studenata na praksi u svakom tjednu, od prvog početka do zadnjeg završetka */
function anWeeks(l) {
  const a = l.filter(x => x.start && x.end >= x.start); if (!a.length) return [];
  const d = wkMon(a.reduce((m, x) => x.start < m ? x.start : m, a[0].start)), end = a.reduce((m, x) => x.end > m ? x.end : m, ''), t = isoDay(), o = [];
  for (let i = 0; i < 30 && isoDay(d) <= end; i++) { const s = new Date(d); s.setDate(s.getDate() + 6); const x = isoDay(d), y = isoDay(s); o.push({ l: dm(d), t: `${dm(d)} – ${dm(s)}`, v: a.filter(q => q.start <= y && q.end >= x).length, on: x <= t && t <= y }); d.setDate(d.getDate() + 7); }
  return o;
}
function anPraksa() {
  const t = all('praksa', x => tOf(x) === curT()), pl = t.filter(x => x.place && x.status !== 'sent'), d = isoDay(), st = pl.filter(x => x.status === 'done' || (x.start && x.start <= d)), fin = pl.filter(x => x.status === 'done' || (x.end && x.end < d)), on = st.length - fin.length, an = pl.filter(sDone).length;
  const c1 = x => x.choices?.[0]?.e || '', wish = pl.filter(c1), got = wish.filter(x => norm(c1(x)) === norm(x.place)).length, w = anWeeks(pl), rd = pl.filter(ankReady), pd = rd.filter(pDone).length, r = ankSet('*');
  const names = new Map(); t.forEach(x => { const f = c1(x); if (f) names.set(norm(f), { l: f, w: 0, p: 0, ...names.get(norm(f)) }); if (x.place && x.status !== 'sent') names.set(norm(x.place), { w: 0, p: 0, ...names.get(norm(x.place)), l: x.place }); });
  t.forEach(x => { if (c1(x)) names.get(norm(c1(x))).w++; if (x.place && x.status !== 'sent') names.get(norm(x.place)).p++; });
  const firms = [...names.values()].sort((a, b) => b.p - a.p || b.w - a.w).slice(0, 10).map(x => ({ ...x, side: logoN(x.l, 'sm') })), PR = [['w', 'Prvi izbor studenata', 'cn'], ['p', 'Raspoređeni', 'cs']];
  const by = (l, f) => group(l, f), prog = by(t, x => evShort(studOf(x.program)) || 'Ostalo'), locs = by(pl, x => x.loc).slice(0, 8).map(x => ({ ...x }));
  if (!t.length) return h`${termSel()}${empty('chart', 'Još nema prijava za praksu', `U ovom semestru (${curT()}) nema podataka za prikaz.`)}`;
  return h`${termSel()}<div class="stats">${stat('list', 'Prijave', t.length, curT())}${stat('pin', 'Raspoređeno', `${pc(pl.length, t.length)} %`, `${pl.length} od ${t.length} studenata`)}${stat('cap', 'Danas na praksi', on, `završilo ${fin.length}`)}${stat('star', 'Dobili prvi izbor', wish.length ? `${pc(got, wish.length)} %` : '–', wish.length ? `${got} od ${wish.length} raspoređenih` : 'nema podataka')}</div>
    <div class="two">${card('Od prijave do ankete', rank([{ l: 'Prijavljeni', v: t.length }, { l: 'Raspoređeni', v: pl.length }, { l: 'Praksa počela', v: st.length }, { l: 'Praksa završila', v: fin.length }, { l: 'Anketa ispunjena', v: an }], { cls: 'pad', max: t.length, of: t.length, ofT: 'svih prijava', unit: 'studenata' }))}
      ${card('Studenti na praksi po tjednima', w.length ? h`<div class="pad">${colsG(w, 'studenata')}${w.some(x => x.on) && h`<p class="lgd"><span><i class="cs"></i>ovaj tjedan</span></p>`}</div>` : h`<p class="pad muted">Još nema upisanih termina.</p>`)}</div>
    ${card('Želje i raspored po poslodavcima', h`<div class="pad stack">${legend(PR)}${pairR(firms, PR)}</div>${asTable(['Poslodavac', 'Prvi izbor', 'Raspoređeni'], firms.map(x => [x.l, x.w, x.p]))}`)}
    <div class="two">${card('Prijave po studiju', rank(prog, { cls: 'pad', of: t.length, ofT: 'svih prijava', unit: 'prijava' }))}${card('Najčešće lokacije', rank(locs, { cls: 'pad', of: pl.length, ofT: 'raspoređenih', unit: 'studenata' }))}</div>
    ${card('Ankete o praksi', h`<div class="gts pad">${gaugeT(avgAll(r.s), 5, n1(avgAll(r.s)), 'od 5', 'Studenti o praksi', plural(r.s.length, 'anketa', 'ankete', 'anketa'))}${gaugeT(avgAll(r.p), 5, n1(avgAll(r.p)), 'od 5', 'Poslodavci o studentima', plural(r.p.length, 'ocjena', 'ocjene', 'ocjena'))}${gaugeT(an, rd.length || 1, `${pc(an, rd.length)}\u00a0%`, '', 'Odaziv studenata', `${an} od ${rd.length}`)}${gaugeT(pd, rd.length || 1, `${pc(pd, rd.length)}\u00a0%`, '', 'Odaziv poslodavaca', `${pd} od ${rd.length}`)}</div>`, { side: h`<button type="button" class="btn sm" data-act="ankGo" data-v="rez">Otvori rezultate${ico('arrow')}</button>` })}`;
}
