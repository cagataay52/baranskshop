// Skor Ağı: ana ekrandan açılış ve çevrimdışı açılış için.
// Her istekte önce ağa gider (güncel sürüm hemen gelir); ağ yoksa son kaydedilen kopyayı verir.
// Yalnızca bu klasördeki dosyalar saklanır; yazı tipleri, logolar ve API istekleri dokunulmadan geçer.
const KAP = "skoragi-v1";
const TEMEL = ["./", "./index.html", "./manifest.json", "./ikon/ikon-192.png", "./ikon/ikon-512.png", "./ikon/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(KAP).then((c) => c.addAll(TEMEL)).catch(() => {}));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ad) => Promise.all(ad.filter((x) => x.startsWith("skoragi-") && x !== KAP).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url), kapsam = new URL("./", self.registration.scope);
  if (r.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(kapsam.pathname) || u.pathname.endsWith("/sw.js")) return;
  const anahtar = u.origin + u.pathname; // ?t=... gibi ekler ayrı kopya açmasın
  e.respondWith(
    fetch(r).then((y) => {
      if (y.ok && y.type === "basic") { const k = y.clone(); e.waitUntil(caches.open(KAP).then((c) => c.put(anahtar, k)).catch(() => {})); }
      return y;
    }).catch(() => caches.match(anahtar).then((y) => y || (r.mode === "navigate" ? caches.match(new URL("./", self.registration.scope).href) : null)).then((y) => y || Response.error()))
  );
});
