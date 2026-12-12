/* SANDIK — açılış, başlık ekranı, kayıt yükleme */

const TITLE = { map: null, timer: null };

function ballotMark(size = 64) {
  return `<svg class="brand-mark" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
  <defs><linearGradient id="bmA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e2e8"/></linearGradient></defs>
  <g class="bm-paper"><path d="M22,4 L44,4 L44,28 L22,28 Z" fill="#fff" transform="rotate(-8 33 16)"/>
  <path d="M27,14 L31,19 L39,9" stroke="#e30a17" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-8 33 16)"/></g>
  <path d="M8,26 L56,26 L52,60 L12,60 Z" fill="url(#bmA)"/>
  <path d="M8,26 L56,26 L55,33 L9,33 Z" fill="#b8c6cf"/>
  <rect x="20" y="28" width="24" height="3.4" rx="1.7" fill="#0b2a3c"/>
  <path d="M24,44 L40,44" stroke="#e30a17" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

function showTitle() {
  closeModal();
  showScreen("scr-title");
  $("#title-mark").innerHTML = ballotMark(64);
  const cont = $("#btnContinue");
  const sv = loadGame(), dsv = dvReadSave(), save = sv || dsv;
  TITLE.cont = dsv && (!sv || (dsv.savedAt || 0) > (sv.savedAt || 0)) ? "devlet" : "secim";
  cont.classList.toggle("hidden", !save);
  /* kayıt varsa öne çıkan seçenek "Devam et" olur */
  cont.classList.toggle("primary", !!save); $("#btnNew").classList.toggle("primary", !save);
  const nsub = $("#btnNew small"); if (nsub) nsub.textContent = save ? "Kaydın yuvasında kalır" : "Seçim ya da Devlet";
  document.querySelectorAll(".title-feats [data-ic]").forEach((e) => { if (!e.querySelector("svg")) e.insertAdjacentHTML("afterbegin", icon(e.dataset.ic, 18)); });
  if (save) cont.querySelector("small").textContent = TITLE.cont === "devlet" ? `${wName(dsv.me)} · ${fmtDate(dsv.date.y, dsv.date.m)}` : `${sv.parties[0].short} · ${fmtDate(sv.date.y, sv.date.m)}`;
  const n = SLOT_KEYS.filter((_, i) => readSlot(i)).length;
  $("#btnSaves").textContent = n ? `Kayıtlar (${n}/3)` : "Kayıtlar";
  if (!TITLE.map) TITLE.map = createMap($("#title-map"), { interactive: false, labels: "none" });
  // başlık harfleri sırayla yükselir
  const h1 = $("#scr-title h1");
  if (h1 && !h1.dataset.split) { h1.dataset.split = "1"; h1.innerHTML = [..."SANDIK"].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("") + `<span style="--i:6">.</span>`; }
  $("#scr-title").classList.remove("in"); void $("#scr-title").offsetWidth; $("#scr-title").classList.add("in");
  TITLE.map.setRelief(fxEnabled() && (typeof gfxOn !== "function" || gfxOn("relief")));
  const cols = REAL_PARTIES.map((p) => p.color);
  const fills = {};
  PLATES.forEach((id) => (fills[id] = mix("#efe8da", cols[(id * 7) % cols.length], 0.25 + ((id * 13) % 10) / 20)));
  TITLE.map.setFills(fills);
  clearInterval(TITLE.timer);
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) TITLE.timer = setInterval(() => {
    if ($("#scr-title").classList.contains("hidden")) { clearInterval(TITLE.timer); return; }
    if (IDLE.on) return;
    for (let i = 0; i < 6; i++) {
      const id = PLATES[Math.floor(Math.random() * PLATES.length)];
      fills[id] = mix("#efe8da", cols[Math.floor(Math.random() * cols.length)], 0.35 + Math.random() * 0.6);
    }
    TITLE.map.setFills(fills);
    // seçim gecesi: rastgele illerde sonuç nabzı
    if (Math.random() < 0.7) { const id = PLATES[Math.floor(Math.random() * PLATES.length)]; TITLE.map.pulse(id, "#ffffff"); }
  }, 900);
}

function continueGame() {
  if (TITLE.cont === "devlet" && dvReadSave()) { dvContinue(); return; }
  const d = loadGame();
  if (!d) { toast("Kayıt bulunamadı.", "bad"); return; }
  S = d;
  startGameUI();
}

/* PWA: çevrimdışı önbellek ve ana ekrana ekleme (yalnızca kendi sayfasında açıldığında) */
const PWA = { prompt: null };
function setupPWA() {
  const btn = $("#btnInstall");
  let top = false;
  try { top = window.top === window; } catch (e) {}
  if (!top || !/^https?:$/.test(location.protocol)) return;
  if ("serviceWorker" in navigator) { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {} }
  const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (standalone) return;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); PWA.prompt = e; btn.classList.remove("hidden"); });
  window.addEventListener("appinstalled", () => { btn.classList.add("hidden"); toast("Sandık cihazına yüklendi.", "ok"); });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios) btn.classList.remove("hidden");
  btn.addEventListener("click", async () => {
    SFX.init(); SFX.click();
    if (PWA.prompt) { PWA.prompt.prompt(); try { await PWA.prompt.userChoice; } catch (e) {} PWA.prompt = null; btn.classList.add("hidden"); return; }
    openModal(`<div class="modal-hero"><div class="mi">${ballotMark(40)}</div><div><small>Sandık</small><h2>Ana ekrana ekle</h2></div></div>
    <div class="modal-body"><p>Safari'de alttaki <b>Paylaş</b> düğmesine dokun, ardından <b>Ana Ekrana Ekle</b>'yi seç.</p><p class="muted">Sandık bir uygulama gibi tam ekran açılır ve internet olmadan da çalışır.</p></div>
    <div class="modal-foot"><button class="btn primary" data-close>Tamam</button></div>`, (root) => root.querySelector("[data-close]").addEventListener("click", closeModal));
  });
}

/* Çift dokunma ve iki parmakla sayfa büyütmeyi engelle (haritanın kendi yakınlaştırması çalışmaya devam eder) */
function lockZoom() {
  const block = (e) => e.preventDefault();
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) => document.addEventListener(t, block, { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 && !e.target.closest(".map-host")) e.preventDefault(); }, { passive: false });
  let last = 0;
  document.addEventListener("touchend", (e) => {
    const now = e.timeStamp;
    if (now - last < 350 && e.touches.length === 0 && !e.target.closest("button, a, input, select, textarea, label, [role=button], .map-host, .choice")) e.preventDefault();
    last = now;
  }, { passive: false });
  document.addEventListener("dblclick", (e) => { if (!e.target.closest("input, textarea")) e.preventDefault(); }, { passive: false });
}

function boot(hotData) {
  lockZoom();
  /* yükleme ekranı yumuşakça çekilir */
  const ld = document.getElementById("boot"); if (ld) { ld.style.opacity = "0"; ld.style.pointerEvents = "none"; setTimeout(() => ld.remove(), 400); }
  $("#btnNew").addEventListener("click", () => { SFX.init(); SFX.click(); openModeChoice(); });
  $("#btnSaves").addEventListener("click", () => { SFX.init(); SFX.click(); openSaves("load"); });
  $("#btnContinue").addEventListener("click", () => { SFX.init(); SFX.click(); continueGame(); });
  $("#btnHelp").addEventListener("click", () => { SFX.init(); openHelp(); });
  $("#btnSettings").addEventListener("click", () => { SFX.init(); openSettings("title"); });
  setupPWA();
  try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => (S ? { S } : {})); } catch (e) {}
  if (hotData && hotData.S && hotData.S.mode === "devlet") { S = hotData.S; dvStartUI(); return; }
  if (hotData && hotData.S && (hotData.S.v === 1 || hotData.S.v === 2)) { S = hotData.S; if (S.slot >= 0 && S.slot < SLOT_KEYS.length) SAVE.slot = S.slot; startGameUI(); return; }
  showTitle();
}

{
  const h = window.claude && window.claude.hot;
  if (h && h.ready) h.ready(boot);
  else boot((h && h.data) || {});
}
