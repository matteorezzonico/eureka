// Uso offline e aggiornamenti.
// Ogni versione viene scaricata tutta intera in una sua copia e sostituisce la precedente
// in un colpo solo: così non si mescolano mai file vecchi e nuovi.
// A OGNI PUBBLICAZIONE va aumentata la versione (qui e in app.js, uguale):
// piccole modifiche 1.0.2 -> 1.0.3, cambiamenti importanti 1.0 -> 1.1.
const VERSIONE = "1.1.2";
const CACHE = "eureka-" + VERSIONE;
const FILE = ["./", "index.html", "stile.css", "app.js", "catalogo.js", "progressi.js", "utili.js", "sync.js", "personaggi.js", "storici.js", "mate-caselline.js", "mate-relativi2.js", "mate-poligoni.js", "mate-aree.js", "figure.js", "mate-equivalenze.js",
  "mate-relativi.js", "mate-frazioni.js", "mate-testo.js", "mate-cerchio.js", "ita-verbi.js",
  "manifest.json", "lexend.woff2", "lilita.woff2", "icona-180.png", "icona-192.png", "icona-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomi = await caches.keys(), primaVersione = nomi.includes("eureka");
    await Promise.all(nomi.filter((n) => n.startsWith("eureka") && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
    // Le prime versioni dell'app non sanno ricaricarsi da sole: lo fa questo file.
    if (primaVersione) for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});

// ---------- promemoria ----------
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch (x) { /* messaggio vuoto: va bene il testo qui sotto */ }
  e.waitUntil(self.registration.showNotification(m.titolo || "È l'ora di Eureka!", { body: m.testo || "Oggi non hai ancora giocato.", icon: "icona-192.png", tag: "promemoria" + (m.vai || ""), data: m.vai || "" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL("./" + e.notification.data, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(async (c) => {
    if (!c.length) return self.clients.openWindow(url);
    await c[0].focus();
    if (!/#\/\w+\/\w+\/|\/misto/.test(c[0].url)) await c[0].navigate(url).catch(() => {}); // non interrompe un esercizio
  }));
});
