/* SANDIK — çevrimdışı çalışma için service worker.
   Uygulama dosyaları önbellekten gelir; yeni sürüm yayınlandığında VERSION değişir. */
const VERSION = "sandik-v42";
const SHELL = [
  "./", "index.html", "css/style.css", "manifest.webmanifest",
  "js/geo.js", "js/data.js", "js/gercek.js", "js/util.js", "js/sayfa.js", "js/avatar.js", "js/flag.js", "js/map.js", "js/sim.js", "js/secmen.js", "js/events.js", "js/politics.js", "js/gov.js", "js/party.js", "js/mayor.js", "js/strateji.js",
  "js/media.js", "js/invest.js", "js/anim.js", "js/summary.js", "js/feel.js", "js/prefs.js", "js/grafik.js", "js/eskitme.js", "js/meclis.js", "js/kanun.js", "js/genelkurul.js", "js/olay.js", "js/basin.js", "js/gorsel.js", "js/album.js",
  "js/scene.js", "js/fx.js", "js/music.js", "js/meta.js", "js/ui.js", "js/zaman.js", "js/pencere.js", "js/hedef.js", "js/dunya-geo.js", "js/bayrak-veri.js", "js/bolge-index.js", "js/bolge.js", "js/kaynak.js", "js/kaynak-nokta.js", "js/dunya.js", "js/ekonomi.js", "js/butce.js", "js/diplomasi.js", "js/tutorial.js", "js/creator.js", "js/election.js", "js/devlet-veri.js", "js/devlet.js", "js/ordu.js", "js/savas.js", "js/devlet-ui.js", "js/komsu.js", "js/main.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/icon.svg",
];
const FONTS = "sandik-fonts";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== FONTS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Google Fonts: önbellekte varsa onu ver, arka planda tazele
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // uygulama dosyaları: ağ öncelikli (güncel sürüm), ağ yoksa önbellek
  e.respondWith(fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))));
});
