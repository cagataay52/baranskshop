/* Bonservis — çevrimdışı çalışma. Ağ öncelikli; ağ yoksa önbellek. */
const SURUM = "bonservis-v2";
const KABUK = ["./", "index.html", "css/app.css", "manifest.webmanifest", "js/temel.js", "js/veri/tr.js", "js/veri/en.js", "js/veri/es.js", "js/veri/it.js", "js/veri/de.js", "js/veri/fr.js", "js/logolar.js", "js/motor.js", "js/arayuz.js", "ikon/ikon.svg", "ikon/ikon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("bonservis-") && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  e.respondWith(fetch(req).then((r) => {
    if (r.ok && (new URL(req.url).origin === location.origin || r.type === "opaque")) { const k = r.clone(); caches.open(SURUM).then((c) => c.put(req, k)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((h) => h || caches.match("index.html"))));
});
