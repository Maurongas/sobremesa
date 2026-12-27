/* Deja abrir la app sin internet. La compilación llena TODO con los nombres de sus archivos.
   La lista de cafés se pide siempre primero a la red. Las fotos se guardan por mes: al cambiar de mes se vuelven a pedir, y así se actualizan solas. */
const TODO = [], CAJA = 'sobremesa', MES = `fotos-${new Date().toISOString().slice(0, 7)}`, en = (f) => new URL(f, self.registration.scope).href;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(TODO.map((f) => new Request(en(f), { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(CAJA), queda = new Set([...TODO, 'datos/cafes.json'].map(en)); for (const q of await c.keys()) if (!queda.has(q.url)) await c.delete(q);
  const meses = (await caches.keys()).filter((k) => k.startsWith('fotos-')).sort(); for (const k of meses.slice(0, -2)) await caches.delete(k); await self.clients.claim();
})()));
const primeroRed = async (q, llave, espera) => { const c = await caches.open(CAJA), habia = await c.match(llave), red = fetch(q).then((r) => { if (r.ok) void c.put(llave, r.clone()); return r; }); return habia ? Promise.race([red.catch(() => habia), new Promise((ok) => setTimeout(() => ok(habia), espera))]) : red; };
const guardada = async (q) => { const c = await caches.open(CAJA); return (await c.match(q.url)) ?? fetch(q); };
const foto = async (q) => { const c = await caches.open(MES), ya = await c.match(q.url); if (ya) return ya; try { const r = await fetch(q); if (r.ok && r.type === 'cors') void c.put(q.url, r.clone()); if (r.ok || r.type === 'opaque') return r; throw 0; } catch { return (await caches.match(q.url)) ?? Response.error(); } };
self.addEventListener('fetch', (e) => {
  const q = e.request, casa = self.registration.scope; if (q.method !== 'GET') return;
  if (q.destination === 'image' && !q.url.startsWith(casa) && !/openfreemap/.test(q.url)) return e.respondWith(foto(q));
  if (!q.url.startsWith(casa)) return; const ruta = q.url.slice(casa.length).replace(/[?#].*/, '');
  if (q.mode === 'navigate') return e.respondWith(primeroRed(q, en('index.html'), 3000)); if (ruta === 'datos/cafes.json') return e.respondWith(primeroRed(q, en(ruta), 6000)); e.respondWith(guardada(q));
});
