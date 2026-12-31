// Uso offline: prova sempre la rete (così gli aggiornamenti arrivano subito),
// e se non c'è usa l'ultima copia salvata.
const CACHE = "eureka";
const FILE = ["./", "index.html", "stile.css", "app.js", "catalogo.js", "progressi.js", "utili.js", "personaggi.js", "storici.js", "mate-caselline.js", "mate-relativi2.js", "mate-poligoni.js", "mate-aree.js", "figure.js", "mate-equivalenze.js",
  "mate-relativi.js", "mate-frazioni.js", "mate-testo.js", "mate-cerchio.js", "ita-verbi.js",
  "manifest.json", "lexend.woff2", "lilita.woff2", "icona-180.png", "icona-192.png", "icona-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const copia = await cache.match(e.request, { ignoreSearch: true });
    const rete = fetch(e.request.url, { cache: "no-cache" }).then((r) => {
      if (r.ok) e.waitUntil(cache.put(e.request, r.clone()));
      return r;
    });
    if (!copia) return rete;
    rete.catch(() => {});
    const attesa = new Promise((ok) => setTimeout(() => ok(copia), 3000));
    return Promise.race([rete.catch(() => copia), attesa]);
  })());
});
