'use strict';
/* Osnova: sigurni predlošci, ikone, crtanje bez gubljenja unosa, prozori, obavijesti na ekranu. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s);
const piece = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(piece).join('') : esc(v);
/* h`...` escapa sve umetnute vrijednosti osim onih koje su i same h`...` */
const h = (st, ...vs) => new Raw(st.reduce((a, s, i) => a + s + (i < vs.length ? piece(vs[i]) : ''), ''));

/* kraj rečenice iza naziva koji već završava točkom: „Žito d.o.o.”, „Ana Anić, mag. ing. agr.” */
const tck = s => `${String(s ?? '').replace(/\.$/, '')}.`;
const rid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => Date.now();
const pad = n => String(n).padStart(2, '0');
const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayObj = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y ? new Date(y, (m || 1) - 1, d || 1) : null; };
const fmtDay = s => { const d = typeof s === 'number' ? new Date(s) : dayObj(s); return d && !isNaN(d) ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}.` : ''; };
const fmtTime = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ago = t => {
  const m = Math.round((now() - t) / 60000);
  if (m < 1) return 'upravo sada'; if (m < 60) return `prije ${m} min`;
  if (m < 1440) return `prije ${Math.round(m / 60)} h`; if (m < 2880) return 'jučer';
  return m < 14400 ? `prije ${Math.round(m / 1440)} dana` : fmtDay(t);
};
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`; };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const sum = a => a.reduce((x, y) => x + y, 0);
/* ime bez titula ispred: „prof. dr. sc. Ana Anić” → „Ana Anić” */
const pure = n => String(n || '').replace(/^(?:[^\s.]+\.\s*)+(?=\S)/, '');
const by = (k, dir = 1) => k === 'name' ? (a, b) => pure(a.name).localeCompare(pure(b.name), 'hr') * dir : (a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * dir;
const initials = n => (pure(n) || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const safeUrl = u => /^https:\/\/[^\s]+$/i.test(String(u || '')) ? u : '';
/* /demo: izmišljeni podaci, zasebna pohrana, bez poslužitelja (demo.js) */
const DEMO = /^\/demo\/?$/.test(location.pathname), memS = () => DEMO ? sessionStorage : localStorage;
const mem = {
  get(k, d) { try { const v = memS().getItem('kompas.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { memS().setItem('kompas.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { memS().removeItem('kompas.' + k); } catch { } }
};

/* ---------- ikone ---------- */
const P = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18"/>',
  list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h6"/>',
  building: '<path d="M4 21V5l9-2v18M13 9h7v12M2 21h20M8 8v.01M8 12v.01M8 16v.01M17 13v.01M17 17v.01"/>',
  book: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12M9 8h6"/>',
  robot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13v.01M15 13v.01M9.5 16h5M2 12v3M22 12v3"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10.5 6-3.5v10l-6-3.5z"/>',
  badge: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17c.6-1.8 2-2.6 3.5-2.6s2.900.8 3.5 2.600"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  chat: '<path d="M4 5h16v12H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.500 2.900-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 15c2.200.700 3.500 2.300 3.500 5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12 18 6"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 5 5"/>',
  send: '<path d="M4 12 20 4l-5 16-3.500-6.500z"/>',
  clip: '<path d="m19 11-7.500 7.500a4.500 4.500 0 0 1-6.400-6.400L13 4.300a3 3 0 0 1 4.300 4.300l-7.700 7.700a1.500 1.500 0 0 1-2.200-2.200l6.900-6.900"/>',
  heart: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
  star: '<path d="m12 4 2.500 5.200 5.500.8-4 4 1 5.600-5-2.700-5 2.700 1-5.600-4-4 5.500-.8z"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  edit: '<path d="M5 19h3L19 8l-3-3L5 16zM14 7l3 3"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  camera: '<path d="M4 8h4l1.500-3h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.500v.01"/>',
  cap: '<path d="m12 5 10 4.500L12 14 2 9.500zM6 11.500V16c1.500 1.500 3.500 2.200 6 2.200s4.500-.7 6-2.200v-4.500M22 9.500V15"/>',
  out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  spark: '<path d="M12 3c.700 4.500 2.500 6.300 7 7-4.500.700-6.300 2.500-7 7-.700-4.500-2.500-6.300-7-7 4.500-.700 6.300-2.500 7-7zM19 16v4M17 18h4"/>',
  leaf: '<path d="M5 19C4 10 9 5 20 4c0 11-5 16-13 14M5 21c1-5 4-8.500 9-11"/>',
  target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12v.01"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.600-5.600l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.600 5.600l1.500-1.500"/>',
  phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5"/>'
};
const ico = (n, c = '') => raw(`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.leaf}</svg>`);

/* ---------- crtanje: mijenja samo ono što se promijenilo, ne dira polje u koje se piše ---------- */
const FIELD = /^(INPUT|TEXTAREA|SELECT)$/;
const keyOf = n => n && n.nodeType === 1 ? n.dataset.key : undefined;
function morph(from, to) {
  const keyed = new Map([...from.childNodes].filter(keyOf).map(n => [keyOf(n), n]));
  let cur = from.firstChild;
  for (const n of [...to.childNodes]) {
    const k = keyOf(n), m = k ? keyed.get(k) : cur && !keyOf(cur) ? cur : null;
    if (m && m.nodeType === n.nodeType && m.nodeName === n.nodeName) {
      if (m === cur) cur = cur.nextSibling; else from.insertBefore(m, cur);
      if (m.nodeType === 1) patchEl(m, n); else if (m.data !== n.data) m.data = n.data;
    } else from.insertBefore(n, cur);
  }
  while (cur) { const nx = cur.nextSibling; cur.remove(); cur = nx; }
}
function patchEl(m, n) {
  if (m.hasAttribute('data-keep')) return;
  for (const at of [...m.attributes]) if (!n.hasAttribute(at.name) && at.name !== 'open') m.removeAttribute(at.name);
  for (const at of [...n.attributes]) if (m.getAttribute(at.name) !== at.value) m.setAttribute(at.name, at.value);
  if (FIELD.test(m.nodeName)) {
    const busy = m._dirty || document.activeElement === m;
    if (m.nodeName === 'SELECT') { const v = m.value; if (m.innerHTML !== n.innerHTML) { m.innerHTML = n.innerHTML; if (busy) m.value = v; } else if (!busy) m.value = n.value; return; }
    if (busy) return;
    if (/checkbox|radio/.test(m.type)) m.checked = n.hasAttribute('checked');
    else if (m.type !== 'file') { const v = m.nodeName === 'TEXTAREA' ? n.textContent : n.getAttribute('value') ?? ''; if (m.value !== v) m.value = v; }
    return;
  }
  morph(m, n);
}
function paint(el, tpl, fresh) {
  const t = document.createElement('template');
  t.innerHTML = String(tpl);
  if (fresh) { el.replaceChildren(t.content); return; }
  morph(el, t.content);
}

/* ---------- mali dijelovi sučelja ---------- */
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const avatar = (u, cls = '') => u?.photo
  ? h`<img class="av ${cls}" src="${picUrl(u.photo)}" alt="${u.name || ''}">`
  : empLogoOf(u) ? h`<img class="av lgo ${cls}" src="${empLogoOf(u)}" alt="${u.name || ''}">`
  : h`<span class="av ${cls}" style="--h:${hue(u?.name || '?')}" aria-hidden="true">${initials(u?.name)}</span>`;
const chip = (t, c = '') => h`<span class="chip ${c}">${t}</span>`;
const btn = (act, label, { cls = '', icon = '', data = {}, dis = false, type = 'button', label: al = icon === 'trash' ? 'Obriši' : '' } = {}) =>
  h`<button type="${type}" class="btn ${cls}" ${raw(!label && al ? `aria-label="${esc(al)}"` : '')} ${raw(act ? `data-act="${esc(act)}"` : '')} ${raw(Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' '))} ${raw(dis ? 'disabled' : '')}>${icon && ico(icon)}${label}</button>`;
const field = (id, label, val = '', o = {}) => {
  const a = `id="${esc(id)}" name="${esc(o.name || id)}" ${o.req ? 'required' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.change ? `data-change="${esc(o.change)}"` : ''} ${o.attr || ''}`;
  const inner = o.opts ? raw(`<select ${a}>${o.opts.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(v) === String(val ?? '') ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`)
    : o.area ? raw(`<textarea ${a} rows="${o.area === true ? 4 : o.area}">${esc(val)}</textarea>`)
      : raw(`<input ${a} type="${o.type || 'text'}" value="${esc(val)}">`);
  return h`<label class="f ${o.wide ? 'wide' : ''}" for="${id}"><span>${label}${o.req && h`<b> *</b>`}</span>${inner}${o.hint && h`<small>${o.hint}</small>`}</label>`;
};
const toggle = (id, label, on, o = {}) => h`<label class="tg" for="${id}"><span><b>${label}</b>${o.hint && h`<small>${o.hint}</small>`}</span><input id="${id}" type="checkbox" role="switch" ${raw(on ? 'checked' : '')} data-change="${o.change || ''}" ${raw(Object.entries(o.data || {}).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' '))}></label>`;
const empty = (icon, title, text, action) => h`<div class="empty">${ico(icon)}<b>${title}</b><p>${text}</p>${action}</div>`;
const ring = (n, max = 100, cls = '') => h`<span class="ring ${cls}" style="--p:${Math.round(n / max * 100)}"><b>${n}</b></span>`;
const bar = (p, cls = '') => h`<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></span>`;
const card = (title, body, o = {}) => h`<section class="card ${o.cls || ''}">${title && h`<header><h3>${title}</h3>${o.side}</header>`}${body}</section>`;
const stat = (icon, label, val, note, act) => h`<${raw(act ? `button type="button" data-act="go" data-to="${esc(act)}"` : 'div')} class="stat">${ico(icon)}<span>${label}</span><b>${val}</b><small>${note}</small></${raw(act ? 'button' : 'div')}>`;
const hero = (title, text, side, eb = 'Dobrodošli natrag') => h`<section class="hero"><div><span class="eyebrow">${eb}</span><h2>${title}</h2><p>${text}</p></div>${side && h`<div class="hs">${side}</div>`}</section>`;
const para = t => String(t || '').split(/\n+/).filter(Boolean).map(x => h`<p>${x}</p>`);

/* Kratki Markdown (AI odgovori): naslovi, liste, podebljano. Sve se prvo escapa. */
function md(t) {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(\S.*?\S)\*(?=\s|$|[.,;:!?])/g, '$1<i>$2</i>');
  let out = '', li = '';
  const flush = () => { if (li) { out += `<${li}>`.replace('<', '</'); li = ''; } };
  for (const l of String(t || '').split('\n')) {
    const m = l.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)/), hd = l.match(/^#{1,4}\s+(.*)/);
    if (m) { const k = m[1] ? 'ul' : 'ol'; if (li !== k) { flush(); out += `<${k}>`; li = k; } out += `<li>${inl(m[3])}</li>`; continue; }
    flush();
    if (hd) out += `<h4>${inl(hd[1])}</h4>`; else if (l.trim()) out += `<p>${inl(l)}</p>`;
  }
  flush();
  return raw(out);
}

/* ---------- poruke i prozori ---------- */
function toast(text, kind = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.setAttribute('role', 'status');
  t.append(document.createTextNode(text));
  $('#toasts').append(t); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  setTimeout(() => t.classList.add('bye'), kind === 'err' ? 6500 : 3400);
  setTimeout(() => t.remove(), kind === 'err' ? 7000 : 3900);
}
let modal = null, lastFocus = null;
/* render() vraća {title, body, foot}; ponovno se crta kad se podaci promijene */
function openModal(render, o = {}) {
  if (!modal) lastFocus = document.activeElement;
  modal = { render, ...o }; drawModal(true);
  $('#modal .sheet')?.focus();
}
function closeModal() { modal?.onclose?.(); modal = null; $('#modal').hidden = true; $('#modal').replaceChildren(); document.body.classList.remove('locked'); lastFocus?.isConnected && lastFocus.focus(); }
function drawModal(fresh) {
  if (!modal) return;
  const m = modal.render(); if (!m) return closeModal();
  $('#modal').hidden = false; document.body.classList.add('locked');
  paint($('#modal'), h`<div class="shade" data-act="close"></div><div class="sheet ${modal.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${m.title}" tabindex="-1"><header><h3>${m.title}</h3><button type="button" class="ib" data-act="close" aria-label="Zatvori">${ico('x')}</button></header><div class="sb">${m.body}</div>${m.foot && h`<footer>${m.foot}</footer>`}</div>`, fresh);
}
function confirmBox(title, text, yes, fn, danger) {
  openModal(() => ({ title, body: h`<p class="lead">${text}</p>`, foot: h`${btn('close', 'Odustani')}${btn('confirmYes', yes, { cls: danger ? 'red' : 'pri' })}` }), { yes: fn });
}

/* ---------- događaji ---------- */
const ACT = {
  close: () => closeModal(),
  async confirmYes() { const f = modal?.yes; closeModal(); await f?.(); }
};
const FORM = {};
const vals = f => { const o = {}; for (const e of f.elements) if (e.name) { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else if (e.type !== 'file') o[e.name] = e.value.trim(); } return o; };
const clean = r => $$('input,textarea,select', r).forEach(e => { e._dirty = false; });
async function run(fn, el) {
  if (el?._busy) return;
  if (el) { el._busy = true; el.classList.add('busy'); }
  try { await fn(); } catch (e) { if (e?.code !== 'user') console.error(e); toast(errText(e), 'err'); }
  finally { if (el) { el._busy = false; el.classList.remove('busy'); } }
}
function errText(e) {
  const c = e?.code;
  return ({
    quota_exceeded: 'Baza je puna. Administrator treba obrisati stare zapise.', resource_exhausted: 'Previše radnji odjednom. Pričekajte nekoliko sekundi.',
    unavailable: 'Baza trenutačno ne odgovara. Pokušajte ponovno.', revoked: 'Veza s bazom je prekinuta. Osvježite stranicu.', invalid_argument: 'Nemate dopuštenje za spremanje ili podatak nije ispravan.',
    not_granted: 'AI nije odobren za ovu stranicu.', rate_limited: 'AI je trenutačno zauzet ili ste dosegli ograničenje. Pokušajte kasnije.', session_expired: 'Prijavite se ponovno.',
    refused: 'AI je odbio ovaj upit. Preformulirajte ga.', invalid_json: 'AI odgovor nije bio čitljiv. Pokušajte još jednom.', upstream_error: 'AI usluga je nakratko nedostupna. Pokušajte ponovno.',
    net: e?.message, declined: 'Preuzimanje je otkazano.', host_unavailable: 'Aplikacija na ovom uređaju ne može spremiti datoteku. Otvorite stranicu u pregledniku.', user: e?.message
  })[c] || (c ? 'Nešto nije uspjelo. Pokušajte ponovno.' : e?.message || 'Nešto nije uspjelo.');
}
const fail = m => { throw { code: 'user', message: m }; };

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el || el.disabled) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === 'BUTTON' && el.type === 'submit') return;
  run(() => f(el.dataset, el, ev), el);
});
document.addEventListener('submit', ev => {
  const f = ev.target.closest('form[data-form]'); if (!f) return;
  ev.preventDefault();
  const fn = FORM[f.dataset.form]; if (fn) run(async () => { await fn(vals(f), f, ev.submitter); }, ev.submitter || f);
});
document.addEventListener('input', ev => { if (FIELD.test(ev.target.nodeName)) ev.target._dirty = true; const l = ev.target.dataset?.live; if (l) ACT[l]?.(ev.target.dataset, ev.target, ev); });
document.addEventListener('change', ev => {
  const el = ev.target, c = el.dataset?.change; if (!c) return;
  run(async () => { try { await ACT[c]?.(el.dataset, el, ev); } finally { if (!el.closest('form')) el._dirty = false; if (el.type === 'file') el.value = ''; } });
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && modal) closeModal();
  if (ev.key === 'Enter' && !ev.shiftKey && ev.target.dataset?.enter != null && !ev.isComposing) { ev.preventDefault(); ev.target.form?.requestSubmit(); }
  if (ev.key === 'Tab' && modal) {
    const f = $$('button:not([disabled]),input:not([type=hidden]),select,textarea,a[href]', $('#modal .sheet')).filter(e => e.offsetParent);
    if (!f.length) return; const a = document.activeElement;
    if (ev.shiftKey && (a === f[0] || a === $('#modal .sheet'))) { ev.preventDefault(); f.at(-1).focus(); }
    else if (!ev.shiftKey && a === f.at(-1)) { ev.preventDefault(); f[0].focus(); }
  }
});
