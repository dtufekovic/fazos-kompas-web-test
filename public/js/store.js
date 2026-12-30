'use strict';
/* Podaci: trajna zajednička baza ili, kad je nema, spremanje u ovom pregledniku. */

const COLS = ['users', 'employers', 'jobs', 'jobviews', 'applications', 'interviews', 'internships', 'logs', 'convos', 'messages', 'posts', 'comments', 'groups',
  'events', 'bookings', 'mentorships', 'recs', 'interventions', 'views', 'audit', 'gdpr', 'notifs', 'saved', 'shares', 'passport', 'aichats', 'aiinterviews', 'outcomes', 'cvversions', 'privatno', 'praksa', 'settings', 'invites', 'termini', 'cekanje', 'dolasci', 'ankete', 'odgovori', 'anklink', 'evaluacije', 'objave', 'dokumenti', 'podsj'];
const D = Object.fromEntries(COLS.map(c => [c, new Map()]));
const S = { mode: 'load', ready: false, uid: null, route: 'ploca', p: {}, ui: {}, me: null, owner: false, cap: {}, seen: new Set() };

const all = (c, f) => { const a = [...D[c].values()]; return f ? a.filter(f) : a; };
const one = (c, id) => id ? D[c].get(id) : undefined;

/* ---- prijava ---- */
let SES = mem.get('ses', null), refreshing = null;
const saveSes = x => { SES = x && { a: x.access_token, r: x.refresh_token, u: x.user?.id || SES?.u, e: now() + (x.expires_in || 3600) * 1000, ...(SES?.g && !x.user?.id || SES?.g && x.user?.id === SES.u ? { g: 1 } : {}) }; x ? mem.set('ses', SES) : mem.del('ses'); };
async function http(path, { method = 'POST', body, auth = true, raw, headers = {} } = {}) {
  if (DEMO) return demoHttp(path, { body });
  const had = auth && SES; if (had && SES.e - now() < 60000) await refresh(); if (had && !SES) expired();
  const h = { apikey: CFG.key, ...headers }; if (auth && SES) h.Authorization = 'Bearer ' + SES.a; if (body && !raw) h['Content-Type'] = 'application/json';
  let r; try { r = await fetch(CFG.url + path, { method, headers: h, body: raw ? body : body && JSON.stringify(body) }); } catch { throw { code: 'net', message: 'Nema veze s poslužiteljem. Provjerite internet.' }; }
  if (r.status === 401 && had) expired();
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { }
  if (!r.ok) throw { code: j?.code === 'P0001' || path.startsWith('/functions') ? 'user' : j?.error_code || j?.code || 'net', message: j?.message || j?.msg || j?.error_description || 'Poslužitelj trenutačno ne odgovara.' };
  return j;
}
function expired(m = 'Prijava je istekla. Prijavite se ponovno.') { saveSes(null); S.uid = null; wipeMem(); S.ui = {}; closeModal(); changed(); throw { code: 'user', message: m }; }
const refresh = () => refreshing ||= (async () => {
  try { const r = await fetch(CFG.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: SES.r }) }); if (r.ok) saveSes(await r.json()); else if (r.status < 500) saveSes(null); } catch { } finally { refreshing = null; }
})();
/* prijava Googleom (PKCE): lozinka i tajni ključ nikad ne prolaze kroz ovu stranicu */
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function googleGo(pick = '&prompt=select_account') {
  const v = b64u(crypto.getRandomValues(new Uint8Array(48))), c = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); mem.set('pkce', { v, r: S.ui.role, at: now() });
  location.href = `${CFG.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}&code_challenge=${c}&code_challenge_method=s256${pick}`;
}
async function googleBack() {
  const q = new URLSearchParams(location.search), code = q.get('code'), err = q.get('error_description') || q.get('error'), k = mem.get('pkce', null); if (!code && !err) return;
  history.replaceState(null, '', location.pathname); mem.del('pkce');
  if (err || !k) return toast('Prijava Googleom nije dovršena. Pokušajte ponovno.', 'err');
  try { const r = await http('/auth/v1/token?grant_type=pkce', { auth: false, body: { auth_code: code, code_verifier: k.v } }); saveSes(r); SES.g = 1; mem.set('ses', SES); S.uid = SES.u; wipeMem(); await googleCheck(k.r); } catch (e) { saveSes(null); toast(e.message || 'Prijava Googleom nije uspjela.', 'err'); }
}
/* poznat račun ulazi, a novi dovršava registraciju */
async function googleCheck(r) { const g = await api('google'); if (g.again) { toast('Od sada se prijavljujete Googleom. Još trenutak.'); S.gwait = true; return googleGo(''); } if (g.known) { S.gnew = null; return; } S.gnew = { email: g.email, name: g.name, prk: g.prk }; S.ui.role = g.prk ? 'student' : ROLES[r] && !ROLES[r].o ? r : ''; S.ui.reg = true; }
const api = (action, body = {}) => http('/functions/v1/api', { body: { action, ...body } });

/* ---- baza: poslužitelj šalje samo ono što korisnik smije vidjeti ---- */
class ServerDB {
  constructor() { this.chain = Promise.resolve(); this.busy = new Map(); this.since = null; this.lastFull = 0; }
  rpc(ops) { return http('/rest/v1/rpc/kompas_write', { body: { ops } }); }
  local(c, id, v) { const m = new Map(D[c]); if (v) m.set(id, { ...v, id }); else m.delete(id); D[c] = m; changed(); }
  send(op, c, id, d, opt) {
    const k = c + '/' + id, old = D[c].get(id), mark = n => { const v = (this.busy.get(k) || 0) + n; v > 0 ? this.busy.set(k, v) : this.busy.delete(k); };
    if (opt !== undefined) this.local(c, id, opt); mark(1);
    const p = this.chain.then(() => this.rpc([{ op, c, i: id, d }])).then(r => { mark(-1); return r[0]; }, e => { mark(-1); if (opt !== undefined) this.local(c, id, old); throw e; });
    this.chain = p.catch(() => { }); return p;
  }
  set(c, id, d) { return this.send('set', c, id, d, d); }
  update(c, id, d) { const o = clone(D[c].get(id) || {}); const mg = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) mg(a[k], b[k]); else a[k] = b[k]; }; mg(o, clone(d)); return this.send('update', c, id, d, o); }
  del(c, id) { return this.send('del', c, id, undefined, null); }
  /* više zapisa jednim zahtjevom (do 60): spreme se svi ili nijedan */
  async bulk(ops) {
    const ks = ops.map(o => o.c + '/' + o.i), mark = n => ks.forEach(k => { const v = (this.busy.get(k) || 0) + n; v > 0 ? this.busy.set(k, v) : this.busy.delete(k); }); mark(1);
    const p = this.chain.then(() => this.rpc(ops)); this.chain = p.catch(() => { });
    try { await p; } finally { mark(-1); }
    const T = {}; for (const { op, c, i, d } of ops) { const m = T[c] ||= new Map(D[c]); if (op === 'del') m.delete(i); else m.set(i, { ...(op === 'update' ? m.get(i) || {} : {}), ...clone(d), id: i }); }
    Object.assign(D, T); changed();
  }
  async claim(c, id, d) { const r = await this.send('claim', c, id, d); await this.pull(); return r === true; }
  async pull(full) {
    if (!SES || this.pulling || S.gnew) return; this.pulling = true;
    try {
      full ||= !this.since || now() - this.lastFull > 180000;
      const r = await http('/rest/v1/rpc/kompas_pull', { body: full ? {} : { since: this.since } });
      if (r.me === null) { if (SES.g) { await googleCheck(); if (S.gnew) return changed(); } expired('Ovaj račun više ne postoji.'); }
      this.since = r.now; S.dberr = ''; if (S.ocj !== r.ocj) { S.ocj = r.ocj; changed(); } S.slow = false;
      if (full) { this.lastFull = now(); for (const c of COLS) { const keep = [...D[c]].filter(([id]) => this.busy.has(c + '/' + id)); D[c] = new Map(keep); } }
      const touched = new Set();
      for (const [c, id, v] of r.docs) { if (!D[c] || this.busy.has(c + '/' + id)) continue; if (!touched.has(c)) { D[c] = new Map(D[c]); touched.add(c); } if (v) D[c].set(id, { ...v, id }); else D[c].delete(id); }
      S.ready = true; if (full || touched.size) changed();
    } catch (e) { if (!SES) toast(e.message, 'err'); else S.dberr = e.message || 'Veza s bazom je prekinuta.'; changed(); }
    finally { this.pulling = false; }
  }
}
let DB = null;
const strip = d => { const o = clone(d); delete o.id; return o; };
const put = (c, id, d) => DB.set(c, id, strip(d));
const patch = (c, id, d) => DB.update(c, id, strip(d));
const del = (c, id) => DB.del(c, id);
const add = async (c, d, id = rid()) => { await put(c, id, d); return id; };

/* ---- pokretanje ---- */
let drawTimer = 0;
const changed = () => { if (!drawTimer) drawTimer = requestAnimationFrame(() => { drawTimer = 0; draw(); }); };
const wipeMem = () => { S.ocj = null; globalThis.oWipe?.(); for (const c of COLS) D[c] = new Map(); DB.since = null; S.ready = false; };
async function boot() {
  S.mode = 'supa'; DB = new ServerDB();
  const qd = !DEMO && location.hash.match(/^#d=([a-z0-9]{12})([a-z0-9]{6})$/); if (qd) { await loadScript('js/dolazak.js'); return dolStart(qd[1], qd[2]); } /* student je skenirao QR kod termina */
  if (DEMO) { await loadScript('js/demo.js'); await demoBoot(); const t = async () => { if (SES) await DB.pull(); setTimeout(t, 4000); }; return void t(); }
  api('status').then(r => { S.cap.sample = r.ai ? askAi() : null; S.cap.mail = !!r.mail; changed(); }).catch(() => { });
  fetch(CFG.url + '/auth/v1/settings', { headers: { apikey: CFG.key } }).then(r => r.json()).then(r => { S.cap.google = !!r?.external?.google; changed(); }).catch(() => { });
  await googleBack();
  if (S.gwait) return;
  if (SES && !S.gnew) { S.uid = SES.u; draw(); setTimeout(() => { if (!S.ready) { S.slow = true; changed(); } }, 10000); await DB.pull(true); }
  draw(); tuSam();
  const tick = async () => { if (SES && (document.visibilityState === 'visible' || now() - S.tick > 30000)) { S.tick = now(); await DB.pull(); } setTimeout(tick, 5000); };
  S.tick = 0; tick(); addEventListener('focus', () => DB.pull());
}
async function signIn(email, password) {
  let r; try { r = await http('/auth/v1/token?grant_type=password', { auth: false, body: { email, password } }); } catch (e) { fail(e.code === 'invalid_credentials' ? 'E-mail ili lozinka nisu ispravni.' : e.code === 'over_request_rate_limit' ? 'Previše pokušaja. Pričekajte nekoliko minuta.' : e.message); }
  SES = null; saveSes(r); wipeMem(); S.uid = r.user.id; S.ui = {}; S.p = {}; S.route = 'ploca'; if (location.hash.length > 1) history.replaceState(null, '', location.pathname); await DB.pull(true); if (S.dberr) fail(S.dberr); if (act(me()) && role() !== 'nastavnik') audit('Prijava u sustav', 'Uspješno'); tuSam(); scrollTo(0, 0);
}
/* zadnji ulazak, vidi ga samo administrator */
const tuSam = () => { if (SES && me()) pushCheck(); if (SES && me() && !DEMO) http('/rest/v1/rpc/kompas_tu', { body: {} }).catch(() => { }); };
/* AI preko poslužitelja, da ključ ostane skriven */
function askAi() {
  const f = async (input, o = {}) => { const r = await api('ai', { messages: typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content })) }); o.onText?.({ text: r.text, delta: r.text }); return { text: r.text }; };
  f.json = async i => { const { text } = await f(i + '\nBez teksta prije ili poslije JSON-a.'); const m = text.match(/[\[{][\s\S]*[\]}]/); try { return JSON.parse(m[0]); } catch { throw { code: 'invalid_json' }; } };
  return f;
}
/* slike u privatnom spremniku; poveznica vrijedi sat vremena */
async function putImage(blob) { if (DEMO) return { id: await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }) }; const id = `${S.uid}/${rid()}${Math.random().toString(36).slice(2, 10)}.jpg`; await http('/storage/v1/object/slike/' + id, { body: blob, raw: true, headers: { 'Content-Type': 'image/jpeg' } }); return { id }; }
const PIC = new Map(); let picWant = new Set(), picT = 0;
function picSign() { picT = 0; const paths = [...picWant]; picWant = new Set(); http('/storage/v1/object/sign/slike', { body: { expiresIn: 3600, paths } }).then(r => { r.forEach(x => PIC.set(x.path, { u: x.signedURL ? CFG.url + '/storage/v1' + x.signedURL : '', t: now() })); changed(); }).catch(() => { }); }

/* ---------- tko sam ---------- */
const me = () => one('users', S.uid);
const role = () => me()?.role;
const myEmp = () => one('employers', me()?.employerId);
const isCand = u => u && (u.role === 'student' || u.role === 'alumni');
const act = u => u && u.approved !== false && !u.stop;   // račun je odobren i nije blokiran
const consent = (u, k) => u?.consents?.[k] !== false;
const nameOf = id => osoba(id)?.name || (ghost(id) ? 'Student bez računa' : 'Obrisani korisnik');
const empName = id => one('employers', id)?.name || 'Poslodavac';

/* ---------- bilješke o radnjama ---------- */
const audit = (what, status = 'Evidentirano') => add('audit', { at: now(), who: S.uid, name: me()?.name || '', what, status }).catch(() => { });
const notify = (to, text, link = 'ploca') => to && to !== S.uid && !ghost(to) ? add('notifs', { to, text, link, at: now(), read: false }).catch(() => { }) : null;
const empUsers = eid => all('users', u => u.role === 'employer' && u.employerId === eid);
const notifyEmp = (eid, text, link) => empUsers(eid).forEach(u => notify(u.id, text, link));
const notifyRole = (r, text, link) => all('users', u => u.role === r).forEach(u => notify(u.id, text, link));

/* ---------- razgovori ---------- */
const convoId = (a, b) => 'c-' + [a, b].sort().join('_');
async function say(to, text, o = {}) {
  const id = convoId(S.uid, to), at = now();
  if (!one('convos', id)) await put('convos', id, { members: [S.uid, to], last: text, at, read: { [S.uid]: at } });
  else await patch('convos', id, { last: text, at, read: { [S.uid]: at } });
  await add('messages', { convo: id, from: S.uid, text, at, ...o });
  notify(to, `Nova poruka: ${me().name}`, 'poruke');
  return id;
}
const unread = () => all('convos', c => c.members?.includes(S.uid) && (c.at || 0) > (c.read?.[S.uid] || 0));

/* ---------- životopis, spremnost, podudarnost ---------- */
const cvOf = u => u?.cv || {};
const secFill = (cv, s) => s.one ? s.f.filter(f => cv[s.k]?.[f.k]).length / Math.min(s.f.length, s.k === 'personal' ? 7 : s.f.length) : (cv[s.k]?.length ? 1 : 0);
const CVW = { personal: 15, about: 15, work: 15, edu: 15, lang: 8, digital: 8, pro: 8, soft: 4, projects: 6, certs: 3, vol: 3 };
const cvPct = u => Math.round(Object.entries(CVW).reduce((a, [k, w]) => a + Math.min(1, secFill(cvOf(u), CVMAP[k])) * w, 0));
const cvMissing = u => Object.keys(CVW).filter(k => secFill(cvOf(u), CVMAP[k]) < 0.6).map(k => CVMAP[k].l);
const PF = [['photo', 'fotografija'], ['name', 'ime'], ['email', 'e-mail'], ['phone', 'telefon'], ['city', 'mjesto'], ['program', 'smjer'], ['summary', 'sažetak'], ['interests', 'karijerni interesi']];
const profMissing = u => PF.filter(([k]) => !u?.[k]?.length && !(u?._s && (k === 'phone' || k === 'email'))).map(x => x[1]);
const profPct = u => Math.round((PF.length - profMissing(u).length) / PF.length * 100);
const skillsOf = u => { const cv = cvOf(u); return [...new Set([...['pro', 'digital', 'soft'].flatMap(k => (cv[k] || []).map(x => x.title)), ...(u?.skills || [])].filter(Boolean))]; };
const cvText = u => norm(JSON.stringify([cvOf(u), u?.skills, u?.interests, u?.summary]));
const expYears = u => { const ms = sum((cvOf(u).work || []).map(w => { const a = dayObj(w.from), b = dayObj(w.to) || new Date(); return a && b > a ? b - a : 0; })); return Math.round(ms / 31557600000 * 10) / 10; };

const logMin = l => { const m = t => { const [a, b] = String(t || '').split(':').map(Number); return a * 60 + (b || 0); }; const d = l.in && l.out ? m(l.out) - m(l.in) : 0; return d < 0 ? d + 1440 : d; };
const hm = m => `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const internOf = uid => all('internships', x => x.userId === uid).sort(by('at', -1))[0];
const logsOf = x => x ? all('logs', l => l.internshipId === x.id).sort(by('date', -1)) : [];
const hoursOf = (x, onlyOk) => Math.round(sum(logsOf(x).filter(l => onlyOk ? l.status === 'approved' : l.status !== 'draft').map(logMin)) / 60);
const avgScore = o => { const v = CRITERIA.map(([k]) => o?.[k]).filter(Boolean); return v.length ? sum(v) / v.length : 0; };

const factsOf = u => {
  if (u._s) return { hrs: Number(u._s.int?.ok) || 0, total: Number(u._s.int?.total) || 0, place: u._s.int?.place || '', iv: Number(u._s.iv) || 0, pass: u._s.pass, apps: u._s.apps, rec: u._s.rec };
  const x = internOf(u.id);
  return { hrs: x ? hoursOf(x, true) : 0, total: x ? x.total || 120 : 0, place: x?.place || '', iv: Math.max(0, ...all('aiinterviews', a => a.userId === u.id && a.result).map(a => Number(a.result.score) || 0)), pass: all('passport', p => p.userId === u.id && p.ok).length, apps: all('applications', a => a.userId === u.id).length, rec: all('recs', r => r.to === u.id && r.status === 'approved' && r.kind !== 'u').length };
};
function readiness(u) {
  const f = factsOf(u), hrs = f.total ? Math.min(1, f.hrs / f.total) : 0, best = f.iv, pass = f.pass, apps = f.apps, rec = f.rec;
  const work = (cvOf(u).work || []).length;
  const parts = [
    ['Profil', profPct(u) / 100 * 15, 15, 'profil', 'Dovršite osobni profil'],
    ['Životopis', cvPct(u) / 100 * 25, 25, 'cv', 'Dopunite cjeline životopisa'],
    [u.role === 'alumni' ? 'Radno iskustvo' : 'Stručna praksa', (u.role === 'alumni' ? Math.max(hrs, Math.min(1, work / 2)) : Math.max(hrs, work ? .4 : 0)) * 20, 20, u.role === 'alumni' ? 'cv' : 'dnevnik', u.role === 'alumni' ? 'Upišite radno iskustvo' : 'Prikupite odobrene sate prakse'],
    ['Vježba razgovora', best / 100 * 15, 15, 'ai', 'Odradite vježbu razgovora'],
    ['Potvrđene aktivnosti', Math.min(10, pass * 5), 10, 'passport', 'Dodajte potvrđenu aktivnost'],
    ['Prijave', Math.min(10, apps ? 5 + (apps - 1) * 2.5 : 0), 10, 'poslovi', 'Prijavite se na priliku'],
    ['Preporuke', rec ? 5 : 0, 5, 'mentorstva', 'Zatražite preporuku mentora']
  ].map(([l, v, m, to, tip]) => ({ l, v: Math.round(v), m, to, tip }));
  const total = Math.min(100, sum(parts.map(p => p.v)));
  return { total, parts, label: total >= 75 ? 'Spremni za tržište rada' : total >= 50 ? 'Na dobrom putu' : 'Vrijeme je za prve korake', next: [...parts].sort((a, b) => (b.m - b.v) - (a.m - a.v))[0] };
}
const xpOf = u => {
  const id = u.id;
  return all('cvversions', v => v.userId === id).length * 50 + all('logs', l => l.userId === id && l.status === 'approved').length * 40 + all('applications', a => a.userId === id).length * 30 +
    all('aiinterviews', a => a.userId === id && a.result).length * 80 + all('passport', p => p.userId === id && p.ok).length * 60 + all('posts', p => p.from === id).length * 10 + all('bookings', b => b.userId === id).length * 20 + profPct(u) * 2;
};
const levelOf = xp => { const n = Math.floor(xp / 300) + 1; return `Razina ${n} · ${['Početnik', 'Istraživač', 'Suradnik', 'Stručnjak', 'Ambasador'][Math.min(4, n - 1)]}`; };

/* ima li kandidat traženu vještinu: isti izraz ili druga padežna završnica u istom unosu, jezik s popisa jezika, vozačka iz kategorija */
function hasSkill(cv, txt, s) {
  const n = norm(s).trim(); if (!n) return false; if (txt.includes(n)) return true;
  if (/vozack/.test(n)) { const c = String(cv.licence?.cats || '').toUpperCase().match(/[A-Z]\d?E?/g) || [], w = String(s).match(/\b(AM|A1|A2|A|B1|BE|B|C1|CE|C|D1|D|F|G|H)\b/g); return c.length > 0 && (!w || w.every(x => c.includes(x))); }
  const w = n.split(/[^a-z0-9+#.]+/).filter(Boolean); if ((cv.lang || []).some(x => x.title && norm(x.title).split(' ')[0] === w[0])) return w.length < 3 && (w.length < 2 || w[1] === 'jezik');
  return w.some(x => x.length > 4) && txt.split('"').some(q => q.length > 3 && w.every(x => x.length > 4 ? new RegExp('(^|[^a-z])' + x.slice(0, Math.max(4, x.length - 2)).replace(/[.+#]/g, '\\$&')).test(q) : q.split(/[^a-z0-9+#.]+/).includes(x)));
}
/* završena razina: upisana u profilu, a student diplomskog studija već ima preddiplomski */
const degOf = u => u?.degree || (u?.role === 'student' && YEARS.indexOf(u.year) > 2 ? 'bacc' : '');
const startOf = u => !u.seek?.length && !u.from ? '' : u.from && u.from > isoDay() ? `od ${fmtDay(u.from)}` : 'odmah';
/* Podudarnost kandidata i oglasa: vještine 55, smjer 20, spremnost 15, mjesto 10. Nedovoljna razina studija smanjuje rezultat za petinu. */
function match(u, j) {
  const txt = cvText(u), need = j.skills || [];
  const cv = cvOf(u), hits = need.filter(s => hasSkill(cv, txt, s)), miss = need.filter(s => !hits.includes(s));
  const prog = !j.programs?.length || j.programs.includes(u.program);
  const near = j.mode === 'Na daljinu' || norm(j.city) === norm(u.city) || (j.county && j.county === u.county);
  const lvl = (DEGN[degOf(u)] || 0) >= (DEGN[j.level] || 0);
  const score = Math.round((lvl ? 1 : .8) * ((need.length ? hits.length / need.length : .6) * 55 + (prog ? 20 : 4) + readiness(u).total / 100 * 15 + (near ? 10 : j.mode === 'Hibridno' ? 5 : 2)));
  return { score, hits, miss, prog, near, lvl };
}
const openJobs = () => all('jobs', j => j.status === 'active' && one('employers', j.employerId)?.approved !== false);
const appOf = (uid, jid) => all('applications', a => a.userId === uid && a.jobId === jid && !a.withdrawn)[0];
const blockedBy = (u, eid) => !!u.blocked?.[eid];
/* Koga poslodavac smije vidjeti: privola, Privacy Shield i blokade; vlastiti prijavljeni kandidati uvijek. */
const visibleTo = (u, eid) => act(u) && (all('applications', a => a.userId === u.id && a.employerId === eid && !a.withdrawn).length > 0 || (consent(u, 'employers') && !u.shield && !blockedBy(u, eid) && u.open !== false));

const EMPTYPIC = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const picUrl = id => { if (/^(data:|blob:)/.test(id)) return id; const p = PIC.get(id); if (p && now() - p.t < 3300000) return p.u || EMPTYPIC; picWant.add(id); picT ||= setTimeout(picSign, 30); return p?.u || EMPTYPIC; };
const loadImg = file => file.type === 'image/svg+xml'
  ? new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { if (!i.naturalWidth) i.width = i.height = 600; ok(i); }; i.onerror = no; i.src = u; })
  : createImageBitmap(file, { imageOrientation: 'from-image' });
async function shrink(file, max = 1400) {
  if (!/^image\//.test(file.type)) fail('Odaberite sliku (JPG ili PNG).');
  const b = await loadImg(file).catch(() => fail('Ova slika se ne može otvoriti. Koristite JPG ili PNG.'));
  const svg = file.type === 'image/svg+xml', w = b.naturalWidth || b.width, h0 = b.naturalHeight || b.height, k = svg ? max / Math.max(w, h0) : Math.min(1, max / Math.max(w, h0)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h0 * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .88));
}
/* znak tvrtke: učitani logotip, zatim znak s njezine web stranice, inače inicijali */
const pKey = n => { const x = norm(n); return x.includes('hapih') ? 'hapih' : x.replace(/\b(d\.?\s*o\.?\s*o\.?|d\.?\s*d\.?|plus|grupa)(?=\W|$)/g, '').replace(/[^a-z0-9]/g, ''); };
const partnerOf = n => { const k = pKey(n); return k ? prk().employers.find(p => pKey(p.n) === k) : null; };
const regOf = n => { const k = pKey(n); return k ? all('employers', e => e.approved !== false && pKey(e.name) === k)[0] : null; };
const hostOf = u => { const m = String(u || '').trim().toLowerCase().match(/^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,12})/); return m ? m[1].replace(/^www\./, '') : ''; };
/* logotipi koje je dao Fakultet: puni za kartice, znak za male kvadrate */
const LOGOS = { zito: 'zito', pikvinkovci: 'pik', timacagro: 'timac' };
const LG = new Map();
function logoSrc(e, big) {
  const p = partnerOf(e?.partner) || partnerOf(e?.name), own = e?.logo || p?.logo; if (own) { const u = picUrl(own); return u === EMPTYPIC ? '' : u; }
  const f = LOGOS[pKey(p?.n || e?.name)]; if (f) return `data/logo/${f}${big ? '' : '-znak'}.png`;
  const d = hostOf(e?.web) || hostOf(p?.w); if (!d) return ''; if (LG.has(d)) return LG.get(d);
  LG.set(d, ''); fetch('api/logo?d=' + d).then(r => r.ok ? r.blob() : null).then(b => { if (b && /^image\//.test(b.type)) { LG.set(d, URL.createObjectURL(b)); changed(); } }).catch(() => { }); return '';
}
const logo = (e, cls = '') => { const u = logoSrc(e, /\b(lg|xl)\b/.test(cls)); return h`<span class="logo ${cls} ${u ? 'has' : ''}" style="--h:${hue(e?.name || '?')}">${u ? h`<img src="${u}" alt="">` : initials(String(e?.name || '?').replace(/[^\p{L}\p{N} ]/gu, ' '))}</span>`; };
/* poslodavac bez svoje fotografije prikazuje se logotipom tvrtke */
const empLogoOf = u => { const e = u?.role === 'employer' && !u.photo && one('employers', u.employerId); return e ? logoSrc(e) : ''; };
/* znak prema nazivu, i kad tvrtka nema račun */
const logoN = (n, cls) => logo(regOf(n) || { name: n }, cls);
const canUpload = () => true;
const upload = async (file, max) => (await putImage(await shrink(file, max))).id;
