// Japan trip phrases: keeps the whole app on the phone so it works with no internet.
const CACHE = "jptrip-v2";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("jptrip-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Newest version when online, saved copy when offline or when the connection is slow.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request.url, { cache: "no-cache" }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    net.catch(() => {});
    const slow = new Promise(r => setTimeout(() => r(saved), 3000));
    return Promise.race([net.then(r => r.ok ? r : saved).catch(() => saved), slow]);
  })());
});
