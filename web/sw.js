/* VITALIS – Betrieb ohne Internet. Alle Dateien der App liegen im Speicher des Geräts, geladen wird von dort. */
const CACHE = 'vitalis-__VERSION__',
  FILES = __FILES__;
const fill = async () => {
  const c = await caches.open(CACHE),
    have = new Set((await c.keys()).map(r => r.url)),
    miss = FILES.map(f => new URL(f, self.registration.scope).href).filter(u => !have.has(u));
  await Promise.all(
    miss.map(async u => {
      const r = await fetch(u, { cache: 'reload' });
      if (!r.ok) throw new Error(u);
      await c.put(u, r);
    }),
  );
};
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
/* Andere Web-Apps derselben Adresse behalten ihren Speicher */
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(x => x.startsWith('vitalis-') && x !== CACHE).map(x => caches.delete(x))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', e => {
  const q = e.request,
    u = new URL(q.url);
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  const key = q.mode === 'navigate' ? self.registration.scope : u.origin + u.pathname;
  e.respondWith(
    caches
      .open(CACHE)
      .then(c => c.match(key))
      .then(r => r || fetch(q)),
  );
});
/* Fehlt etwas im Speicher, etwa weil eine andere App derselben Adresse aufgeräumt hat, wird es nachgeladen */
self.addEventListener('message', e => {
  if (e.data === 'pruefen') e.waitUntil(fill().catch(() => {}));
});
