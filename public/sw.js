'use strict';
/* Samo obavijesti na uređaju. Stranica se ne sprema za rad bez interneta, pa je verzija uvijek najnovija. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { }
  e.waitUntil(self.registration.showNotification('FAZOS KOMPAS', { body: m.t || 'Imate novu obavijest.', icon: '/data/icon-192.png', tag: m.i || 'kompas', lang: 'hr', data: { l: m.l || 'ploca', o: m.o || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const d = e.notification.data || {}, l = /^[a-z]{2,30}$/.test(d.l) ? d.l : 'ploca';
  e.waitUntil((async () => {
    const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => { const p = new URL(c.url).pathname; return p === '/' || p === '/index.html'; });
    if (w) { await w.focus().catch(() => { }); w.postMessage({ go: l, o: d.o }); } else await self.clients.openWindow('/#' + l);
  })());
});
