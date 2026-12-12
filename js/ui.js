/* SANDIK — oyun ekranı arayüzü */

const UI = { tab: "il", dtab: "kampanya", sel: null, mode: "siyasi", map: null, bound: false, hoverId: null, sheet: "half" };
const $ = (sel, root = document) => root.querySelector(sel);
/* Telefon dikey düzeni: harita üstte, panel alttan açılan sayfa */
const SHEET_MQ = "(max-width: 860px) and (min-height: 521px)";
const sheetMode = () => !!(window.matchMedia && matchMedia(SHEET_MQ).matches);
function setSheet(s) {
  if (s === "full" && typeof syncSheetFull === "function") syncSheetFull();
  UI.sheet = s;
  const side = document.querySelector("#scr-game .side");
  if (side) side.dataset.sheet = s;
  const gs = document.getElementById("scr-game"); if (gs) gs.dataset.sheet = s;
  const g = document.getElementById("grab");
  if (g) g.setAttribute("aria-label", s === "full" ? "Paneli küçült" : "Paneli büyüt");
}
const openSheet = () => { if (sheetMode() && UI.sheet === "min") setSheet("half"); else if (bookMode() && !UI.book) setBook(true); };
/* tam açık panel üst çubuğun hemen altına kadar uzanır (harita gizlenir, bölümler tam ekran görünür) */
function sheetFullH() {
  const hud = document.querySelector("#scr-game .hud"), side = document.querySelector("#scr-game .side"), panel = document.getElementById("panel");
  if (!hud || !side || !panel || !side.offsetHeight) return Math.max(0, window.innerHeight - 290);
  const other = side.getBoundingClientRect().height - panel.getBoundingClientRect().height;
  return Math.round(Math.max(window.innerHeight * 0.42, window.innerHeight - hud.getBoundingClientRect().bottom - 8 - other));
}
function syncSheetFull() { const gs = document.getElementById("scr-game"); if (gs && sheetMode()) gs.style.setProperty("--sheet-full", sheetFullH() + "px"); }
/* telefonda bilgi sekmeleri (Ülke, Meclis, Parti, Anket, Haber) tam ekran, il dosyası haritayla birlikte yarım açılır */
/* haritayla çalışılan sekmeler (İl, Dünya) yarım açılır, bilgi sekmeleri tam ekran */
const sheetForTab = () => { if (sheetMode()) setSheet(UI.tab === "il" || UI.tab === "dunya" || (dvOn() && DV_HALF.has(UI.tab)) ? "half" : "full"); else openSheet(); };
/* Yatay telefon: harita bütün ekranı kaplar, sekmeler sağda dizilir; panel ortada iki sayfalı bir kitap gibi açılır */
const BOOK_MQ = "(max-width: 1000px) and (max-height: 520px)";
const bookMode = () => !!(window.matchMedia && matchMedia(BOOK_MQ).matches);
function setBook(open) {
  UI.book = !!open;
  const gs = document.getElementById("scr-game"); if (gs) gs.dataset.book = UI.book ? "open" : "shut";
  const p = document.getElementById("panel"); if (p) p.setAttribute("aria-hidden", bookMode() && !UI.book ? "true" : "false");
  if (typeof dvMoveBar === "function") dvMoveBar();
}
function bookBarSync() {
  const b = document.getElementById("bookBar"); if (!b) return;
  const i = Math.max(0, TABS.findIndex(([k]) => k === UI.tab)), [, n, ic] = TABS[i];
  b.querySelector(".bb-t").innerHTML = `${icon(ic, 18)}<b>${dvOn() && UI.tab === "bolge" && DV.sel >= 0 ? esc(dvPName(DV.sel)) : UI.tab === "il" && UI.sel ? esc(PROVS[UI.sel].name) : UI.tab === "dunya" && UI.wsel ? esc(wName(UI.wsel)) : n}</b><small>${i + 1} / ${TABS.length}</small>`;
  /* kitap üst çubuğun yerini alır: hazine ve eylem puanı başlıkta kalır */
  const stt = b.querySelector(".bb-st");
  if (stt && typeof S !== "undefined" && S && dvOn()) stt.innerHTML = `<span title="Hazine">${icon("coin", 14)}${dvMoney(S.money)}</span><span title="Ordu">${icon("shield", 14)}${dvK(dvArmyK())}</span>`;
  else if (stt && typeof S !== "undefined" && S) stt.innerHTML = `<span title="Parti hazinesi">${icon("coin", 14)}${fmtMoney(S.money)}</span><span title="Eylem puanı">${icon("bolt", 14)}${S.ap}/${S.apMax}</span>`;
  b.querySelector('[data-bk="prev"]').disabled = i <= 0;
  b.querySelector('[data-bk="next"]').disabled = i >= TABS.length - 1;
}
/* panelin içeriği iki sayfaya bölünür: il dosyasında alt sekmeler sağ sayfayı açar, diğerlerinde yükseklik eşitlenir */
function bookify(el) {
  const kids = [...el.children]; if (!kids.length) return;
  if (el.clientWidth >= 620 && !kids.some((k) => k.classList.contains("dtabs"))) {
    /* gerçek kitap gibi akış: içerik sol sayfadan sağ sayfaya, oradan sonraki iki sayfaya akar;
       bir bölüm sayfaya sığmazsa karşı sayfada sürer, böylece iki sayfada birlikte görünür */
    const cols = document.createElement("div"), F = document.createElement("div");
    cols.className = "bk-cols flow"; F.className = "bk-pg bk-flow";
    F.append(...kids); cols.append(F); el.append(cols);
    return;
  }
  const cols = document.createElement("div"), L = document.createElement("div"), R = document.createElement("div");
  cols.className = "bk-cols"; L.className = "bk-pg bk-l"; R.className = "bk-pg bk-r";
  L.append(...kids); cols.append(L, R); el.append(cols);
  if (el.clientWidth < 620) { cols.classList.add("one"); return; }
  let cut = kids.findIndex((k) => k.classList.contains("dtabs"));
  if (cut < 0) {
    const hs = kids.map((k) => { const cs = getComputedStyle(k); return k.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0); });
    const tot = hs.reduce((a, b) => a + b, 0);
    let acc = 0, best = Infinity; cut = kids.length;
    for (let i = 0; i <= kids.length; i++) { const v = Math.max(acc, tot - acc); if (v < best - 0.5) { best = v; cut = i; } acc += hs[i] || 0; }
    if (cut === kids.length && kids.length > 1) cut = kids.length - 1;
  }
  R.append(...kids.slice(cut));
  if (!R.children.length) cols.classList.add("one");
}
function flipTab(dir) {
  const i = TABS.findIndex(([k]) => k === UI.tab), j = i + dir;
  if (i < 0 || j < 0 || j >= TABS.length) return;
  UI.tab = TABS[j][0]; SFX.click(); renderPanel(); tutEvent("tab:" + UI.tab); panelEnter(dir);
}

const MAP_MODES = [
  ["siyasi", "Siyasi"], ["destek", "Desteğim"], ["degisim", "Değişim"], ["firsat", "Fırsat"], ["belediye", "Belediyeler"], ["memnun", "Memnuniyet"], ["teskilat", "Teşkilat"], ["kalkinma", "Kalkınma"],
];
const TABS = [["il", "İl", "map"], ["ulke", "Ülke", "flag"], ["meclis", "Meclis", "scale"], ["parti", "Parti", "users"], ["anket", "Anket", "chart"], ["haber", "Haber", "news"], ["dunya", "Dünya", "globe"]];
const LAND = "#efe8da";

/* arayüz vurgusu parti rengidir; koyu temada fazla koyu, açık temada fazla açık renk okunur hâle getirilir */
function accentFor(c, dark) {
  let a = c;
  for (let i = 0; i < 10; i++) {
    const L = luminance(a);
    if (dark ? L >= 0.11 : L <= 0.36) break;
    a = mix(a, dark ? "#ffffff" : "#000000", 0.16);
  }
  return a;
}
/* seçim dönemi flamaları: parti rengi, beyaz ve al; tekrar eden küçük bir desen */
function buntingURL(P) {
  const tri = [P.color, "#ffffff", "#e30a17"].map((c, i) => { const x = 4 + i * 18, t = (x + 6) / 54, y = 2 + 14 * t * (1 - t); return `<path d='M${x} ${y.toFixed(1)}h12l-6 ${12 - Math.abs(i - 1)}z' fill='${c}' stroke='rgba(0,0,0,.25)' stroke-width='.6'/>`; }).join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='54' height='18' viewBox='0 0 54 18'><path d='M0 2Q27 9 54 2' stroke='#c9ced4' stroke-width='.9' fill='none'/>${tri}</svg>`;
  return "data:image/svg+xml," + svg.replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E");
}
function applyPartyTheme() {
  const P = PL(), st = document.documentElement.style;
  st.setProperty("--party", P.color);
  st.setProperty("--party-ink", readableOn(P.color));
  const ad = accentFor(P.color, true), al = accentFor(P.color, false);
  st.setProperty("--acc-d", ad); st.setProperty("--acc-d-ink", readableOn(ad));
  st.setProperty("--acc-l", al); st.setProperty("--acc-l-ink", readableOn(al));
  st.setProperty("--bunting", `url("${buntingURL(P)}")`);
}

/* ---------- Kurulum ---------- */
function startGameUI() {
  dvLeave();
  applyPartyTheme();
  showScreen("scr-game");
  if (!UI.map) {
    UI.map = createMap($("#map"));
    UI.map.on("select", (id) => { if (id) selectProvince(id, false); else if (sheetMode() && UI.sheet === "full") setSheet("half"); });
    UI.map.on("hover", onHover);
    UI.map.on("press", onPress);
    /* tüm Türkiye görünümünden daha da uzaklaşınca dünya haritasına çıkılır */
    UI.map.on("out", () => { if (typeof mapToWorld === "function") mapToWorld(); });
  }
  if (!UI.bound) bindGameUI();
  /* üst çubuk haritanın üstünde yüzer: yüksekliği harita düğmelerinin konumunu belirler */
  if (!UI.hudRO && window.ResizeObserver) {
    const hud = $("#scr-game .hud"), scr = $("#scr-game");
    UI.hudRO = new ResizeObserver(() => { if (hud.offsetHeight) scr.style.setProperty("--hud-h", hud.offsetHeight + "px"); if (UI.sheet === "full") syncSheetFull(); });
    window.addEventListener("resize", () => { if (UI.sheet === "full") syncSheetFull(); });
    UI.hudRO.observe(hud);
  }
  timeReset();
  UI.tab = "il"; UI.sel = null; setSheet("half"); setBook(false);
  if (UI.lv === "world") UI.mxHow = { instant: true };
  UI.map.select(null);
  UI.map.reset();
  ensureParty();
  ensureMayors();
  ensureMedia();
  ensureRails();
  ensureWorld();
  UI.wsel = null;
  renderAll();
  if (S.kurNow) setTimeout(() => openKurultay(S.kurNow), 400);
  else if (S.successionNow === "saglik") setTimeout(() => openSuccession("saglik", true), 400);
  else if (S.pendingEvent) setTimeout(showEvent, 400);
}

function bindGameUI() {
  UI.bound = true;
  const mm = $("#mapmodes");
  mm.innerHTML = `<button class="mm-cur" aria-haspopup="true" aria-expanded="false"><span></span><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div class="mm-list">${MAP_MODES.map(([k, n]) => `<button data-mode="${k}">${n}</button>`).join("")}</div>`;
  const mmOpen = (o) => { mm.classList.toggle("open", o); mm.querySelector(".mm-cur").setAttribute("aria-expanded", o ? "true" : "false"); renderTut(); };
  mm.addEventListener("click", (e) => {
    if (e.target.closest(".mm-cur")) { SFX.click(); const o = !mm.classList.contains("open"); if (o && sheetMode() && UI.sheet !== "min") setSheet("min"); mmOpen(o); return; }
    const b = e.target.closest("[data-mode]"); if (!b) return;
    if (dvOn()) { mmOpen(false); dvSetMapMode(b.dataset.mode); return; }
    if (worldOn()) { UI.wmode = b.dataset.mode; SFX.click(); mmOpen(false); renderWorld(); return; }
    UI.mode = b.dataset.mode; SFX.click(); mm.classList.remove("open"); renderMap(); tutEvent("mode:" + UI.mode);
  });
  document.addEventListener("pointerdown", (e) => { if (mm.classList.contains("open") && !e.target.closest("#mapmodes")) mmOpen(false); });
  $("#tabs").innerHTML = TABS.map(([k, n, ic]) => `<button data-tab="${k}">${icon(ic, 20)}<span>${n}</span></button>`).join("");
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    if (sheetMode() && b.dataset.tab === UI.tab && UI.sheet !== "min") { SFX.click(); setSheet("min"); return; }
    if (bookMode() && UI.book && b.dataset.tab === UI.tab) { SFX.click(); setBook(false); return; }
    /* yatay telefonda Dünya'ya geçince önce harita görünür; kitap ikinci dokunuşta açılır */
    if (bookMode() && b.dataset.tab === "dunya" && UI.tab !== "dunya") { UI.tab = "dunya"; SFX.click(); setBook(false); renderPanel(); tutEvent("tab:dunya"); return; }
    const from = TABS.findIndex(([k]) => k === UI.tab), to = TABS.findIndex(([k]) => k === b.dataset.tab), was = UI.book;
    UI.tab = b.dataset.tab; sheetForTab(); SFX.click(); renderPanel(); $("#panel").scrollTop = 0; tutEvent("tab:" + UI.tab);
    if (from !== to && (was || !bookMode())) panelEnter(to - from);
  });
  bindSheet();
  bindBook();
  const curMap = () => (worldOn() && UI.wmap ? UI.wmap : UI.map);
  $("#zoomIn").addEventListener("click", () => curMap().zoom(1.5));
  $("#zoomOut").addEventListener("click", () => curMap().zoom(1 / 1.5));
  /* Türkiye düğmesi: dünyadaysan il haritasına iner, il haritasındaysan tüm Türkiye'yi gösterir.
     Dünya düğmesi: il haritasından dünyaya çıkar, dünyadaysan bütün dünyayı gösterir. */
  $("#zoomReset").addEventListener("click", () => { if (dvOn()) { SFX.click(); dvFocusHome(); return; } if (worldOn()) mapToTurkey(); else UI.map.reset(); });
  $("#zoomWorld").addEventListener("click", () => { SFX.click(); if (worldOn()) { if (UI.wsel) { UI.wsel = null; renderPanel(); } UI.wmap.flyTo(worldDest(), 700); } else mapToWorld({ dest: "" }); });
  bindTime();
  bindMW();
  $("#tbInfo").addEventListener("click", () => { if (turnBusy) return; if (dvOn()) { SFX.click(); UI.tab = "ulke"; sheetForTab(); renderPanel(); return; } SFX.click(); if (eotOpen()) hideEotPreview(); else showEotPreview(); });
  $("#panel").addEventListener("click", onPanelClick);
  $("#panel").addEventListener("scroll", dtabStuck, { passive: true });
  bindSwipe();
  $("#hud-party").addEventListener("click", () => { UI.tab = dvOn() ? "ulke" : "parti"; sheetForTab(); renderPanel(); });
  $("#hud-stats").addEventListener("click", (e) => { if (e.target.closest(".s-goal")) { SFX.click(); openGoals(); } });
  $("#menuBtn").addEventListener("click", openMenu);
  bindTut();
  // arama
  const si = $("#searchInput"), sr = $("#searchRes"), box = $("#search");
  const norm = (t) => t.toLocaleLowerCase("tr").replace(/[çğıöşüâî]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i" }[c]));
  si.addEventListener("focus", () => box.classList.add("open"));
  si.addEventListener("input", () => {
    const q = norm(si.value.trim());
    if (!q) { sr.innerHTML = ""; sr.classList.add("hidden"); return; }
    if (dvOn()) { sr.innerHTML = dvSearchHTML(q); sr.classList.remove("hidden"); return; }
    if (worldOn() && typeof WORLD_GEO !== "undefined") {
      /* dünyada ülkeler ve Türkiye'nin illeri birlikte aranır; il seçilince il haritasına inilir */
      const wh = WORLD_GEO.countries.filter((c) => c.id !== "TUR" && norm(c.n).includes(q)).slice(0, 6);
      const ph = PLATES.filter((id) => norm(PROVS[id].name).startsWith(q)).slice(0, Math.max(2, 8 - wh.length));
      sr.innerHTML = wh.map((c) => `<button data-w="${c.id}"><span>${typeof flagSVG === "function" ? flagSVG(c.id, 14) : ""}${esc(c.n)}</span><span class="muted">${esc(wRelLabel(wRel(c.id)))}</span></button>`).join("") + ph.map((id) => `<button data-id="${id}"><span>${typeof flagSVG === "function" ? flagSVG("TUR", 14) : ""}${esc(PROVS[id].name)}</span><span class="muted">İl · ${id}</span></button>`).join("") || `<div class="empty" style="padding:10px 14px">Sonuç yok</div>`;
      sr.classList.remove("hidden"); return;
    }
    const hits = PLATES.filter((id) => norm(PROVS[id].name).includes(q) || String(id) === q).slice(0, 8);
    sr.innerHTML = hits.map((id) => `<button data-id="${id}"><span>${esc(PROVS[id].name)}</span><span class="muted">${id}</span></button>`).join("") || `<div class="empty" style="padding:10px 14px">Sonuç yok</div>`;
    sr.classList.remove("hidden");
  });
  si.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const b = sr.querySelector("button"); if (b) b.click(); }
    if (e.key === "Escape") { si.value = ""; sr.classList.add("hidden"); si.blur(); box.classList.remove("open"); }
  });
  si.addEventListener("blur", () => setTimeout(() => { if (!si.value) box.classList.remove("open"); }, 200));
  sr.addEventListener("click", (e) => {
    if (dvOn()) { if (dvSearchPick(e.target)) { si.value = ""; sr.classList.add("hidden"); si.blur(); box.classList.remove("open"); } return; }
    const w = e.target.closest("[data-w]");
    if (w) { selectCountry(w.dataset.w); si.value = ""; sr.classList.add("hidden"); si.blur(); box.classList.remove("open"); return; }
    const b = e.target.closest("[data-id]"); if (!b) return;
    if (worldOn()) goProvince(+b.dataset.id); else selectProvince(+b.dataset.id, true);
    si.value = ""; sr.classList.add("hidden"); si.blur(); box.classList.remove("open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.querySelector(".modal-back[data-closable]")) closeModal();
    else if (e.key === "Escape" && UI.book && bookMode() && !document.querySelector(".modal-back")) setBook(false);
  });
}

function bindBook() {
  const gs = $("#scr-game"), bar = document.createElement("div"), back = document.createElement("div");
  back.id = "bookBack"; back.className = "book-back";
  bar.id = "bookBar"; bar.className = "book-bar";
  bar.innerHTML = `<i class="bb-rib" aria-hidden="true"></i><span class="bb-t"></span><span class="bb-st"></span><button class="iconbtn" data-bk="prev" aria-label="Önceki sayfa">${icon("arrowL", 18)}</button><button class="iconbtn" data-bk="next" aria-label="Sonraki sayfa">${icon("arrowR", 18)}</button><button class="iconbtn" data-bk="close" aria-label="Kitabı kapat">${icon("close", 18)}</button>`;
  gs.append(back, bar);
  back.addEventListener("click", () => { SFX.click(); setBook(false); });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bk]"); if (!b || b.disabled) return;
    if (b.dataset.bk === "close") { SFX.click(); setBook(false); }
    else flipTab(b.dataset.bk === "next" ? 1 : -1);
  });
  // yön değişince panel yeni düzene göre yeniden çizilir
  if (window.matchMedia) {
    const mq = matchMedia(BOOK_MQ), f = () => { setBook(UI.book); if (S && (S.parties || dvOn()) && !gs.classList.contains("hidden")) renderPanel(); };
    if (mq.addEventListener) mq.addEventListener("change", f); else if (mq.addListener) mq.addListener(f);
  }
}

function bindSheet() {
  const side = $("#scr-game .side"), grab = $("#grab"), panel = $("#panel");
  if (!grab) return;
  let st = null;
  const maxH = () => sheetFullH();
  grab.addEventListener("pointerdown", (e) => {
    if (!sheetMode()) return;
    st = { y: e.clientY, h: panel.getBoundingClientRect().height, moved: false };
    try { grab.setPointerCapture(e.pointerId); } catch (er) {}
  });
  grab.addEventListener("pointermove", (e) => {
    if (!st) return;
    const dy = e.clientY - st.y;
    if (!st.moved && Math.abs(dy) > 6) { st.moved = true; side.classList.add("dragging"); }
    if (st.moved) panel.style.height = clamp(st.h - dy, 0, maxH()) + "px";
  });
  const end = () => {
    if (!st) return;
    const h = panel.getBoundingClientRect().height, moved = st.moved;
    st = null; side.classList.remove("dragging"); panel.style.height = "";
    if (!moved) { SFX.click(); setSheet(UI.sheet === "full" ? "half" : UI.sheet === "half" ? "full" : "half"); return; }
    const half = window.innerHeight * 0.42, full = maxH();
    setSheet(h < half * 0.5 ? "min" : h < (half + full) / 2 ? "half" : "full");
  };
  grab.addEventListener("pointerup", end);
  grab.addEventListener("pointercancel", end);
  grab.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSheet(UI.sheet === "full" ? "half" : "full"); } });
}

function selectProvince(id, zoom) {
  UI.sel = id; UI.tab = "il"; if (sheetMode() && UI.sheet === "full") setSheet("half"); else openSheet();
  UI.map.select(id);
  if (zoom) UI.map.focus(id);
  SFX.click();
  renderPanel();
  $("#panel").scrollTop = 0;
  tutEvent("select");
}

function renderAll() { if (dvOn()) { dvRenderAll(); return; } renderHUD(); renderMap(); renderPanel(); renderTurnbar(); applyAmbient(); applyMood(); goalCelebrate(); }

/* ---------- HUD ---------- */
function renderHUD() {
  if (dvOn()) { dvRenderHUD(); return; }
  const P = PL();
  const ns = nationalShares();
  const prev = S.polls.length > 1 ? S.polls[S.polls.length - 2].s.p : ns.p;
  const last = S.polls[S.polls.length - 1].s.p;
  const dp = (last - prev) * 100;
  const nextEl = monthsTo(S.nextPres) <= monthsTo(S.nextLocal) ? { n: "Genel seçim", d: S.nextPres } : { n: "Yerel seçim", d: S.nextLocal };
  const mt = monthsTo(nextEl.d);
  const mood = dp >= 0.25 ? "mutlu" : dp <= -0.25 ? "uzgun" : null;
  /* seçime üç ay ve daha az kala: flamalar ve geri sayım rozeti */
  const hot = mt >= 0 && mt <= 3;
  document.documentElement.classList.toggle("el-season", hot);
  $("#hud-party").innerHTML = `<div class="ava">${renderAvatar(leaderLook(P), { crop: "head", w: 44, h: 44, bg: P.color, mood })}</div><div><b>${esc(P.short)}</b><small>${esc(P.leader.name)}</small></div>`;
  const fin = S.fin, sdNow = specialDay(S.date.y, S.date.m);
  $("#hud-stats").innerHTML = `
    <div class="stat s-date" title="${sdNow ? esc(specialDays(S.date.y, S.date.m).map((x) => x.name).join(" · ")) : "Tarih"}">${icon("calendar", 18)}<div><div class="v">${fmtDay()}</div><div class="l">${sdNow ? `<span class="sd-l">${esc(sdNow.short)}</span> · ` : fxEnabled() ? `${weatherNow().name} · ` : ""}Tur ${S.turn + 1}</div></div></div>
    <div class="stat s-money" title="Parti hazinesi">${icon("coin", 18)}<div><div class="v">${fmtMoney(S.money)}</div><div class="l">${fin ? `<span class="${fin.net >= 0 ? "up" : "down"} d">${fin.net >= 0 ? "+" : ""}${nfTR1.format(fin.net)}</span> aylık` : "Hazine"}</div></div></div>
    <div class="stat s-ap" title="Eylem puanı">${icon("bolt", 18)}<div><div class="ap-dots">${Array.from({ length: S.apMax }, (_, i) => `<i class="${i < S.ap ? "on" : ""}"></i>`).join("")}</div><div class="l">${S.ap}/${S.apMax} eylem</div></div></div>
    <div class="stat s-poll" title="Ulusal anket">${icon("chart", 18)}<div><div class="v">${fmtPct(last)}</div><div class="l"><span class="d ${dp >= 0 ? "up" : "down"}">${dp >= 0 ? "▲" : "▼"} ${nfTR1.format(Math.abs(dp))}</span> anket</div></div></div>
    <div class="stat s-mem" title="Üye sayısı">${icon("users", 18)}<div><div class="v">${fmtInt(S.members)}</div><div class="l">üye</div></div></div>
    <div class="stat s-next ${hot ? "hot" : ""}" title="Sonraki seçim">${icon("ballot", 18)}<div><div class="v">${mt <= 0 ? "Bu ay" : mt + " ay"}</div><div class="l">${hot && mt > 0 ? `${nextEl.n}e kaldı` : nextEl.n}</div></div></div>
    ${inCoalition("p") ? `<div class="stat s-bud" title="Bakanlık bütçesi">${icon("crown", 18)}<div><div class="v">${fmtMoney(S.minBud)}</div><div class="l">bakanlık</div></div></div>` : ""}
    ${S.president === "p" ? `<div class="stat s-bud" title="Devlet bütçesi">${icon("crown", 18)}<div><div class="v">${fmtMoney(S.stateBud)}</div><div class="l">devlet bütçesi</div></div></div>` : ""}
    ${goalHudHTML()}`;
  hudFeel();
}

/* ---------- Harita ---------- */
/* il desteğinde son ay sonundan bu yana değişim */
function provDelta(id) { const p0 = S.prevSh && S.prevSh[id]; return p0 == null ? 0 : S.prov[id].sh.p - p0; }
/* fırsat: önde değilsen öndekine oranın × milletvekili ağırlığı (0–1), öndeysen −1 */
const MAX_SEATS = () => Math.max(...PLATES.map((id) => SEATS[id]));
function provOpp(id) {
  const L = leaderOf(id);
  if (L.id === "p") return -1;
  const r = clamp(S.prov[id].sh.p / Math.max(L.share, 0.01), 0, 1);
  return Math.pow(r, 0.85) * (0.55 + 0.45 * Math.sqrt(SEATS[id] / MAX_SEATS()));
}
function provFill(id) {
  const ps = S.prov[id];
  switch (UI.mode) {
    case "destek": {
      const t = Math.pow(clamp(ps.sh.p / 0.45, 0, 1), 0.75);
      return mix(LAND, PL().color, t);
    }
    case "degisim": {
      const t = clamp(provDelta(id) / 0.025, -1, 1), k = Math.pow(Math.abs(t), 0.75);
      return Math.abs(t) < 0.04 ? "#ece6da" : mix("#ece6da", t > 0 ? "#159a63" : "#d63c3c", k);
    }
    case "firsat": {
      const o = provOpp(id);
      return o < 0 ? mix(LAND, PL().color, 0.5) : o < 0.02 ? "#e4ddcf" : mix("#f6e7c1", o > 0.5 ? "#d7263d" : "#ff9f1c", o > 0.5 ? (o - 0.5) * 2 : o * 2);
    }
    case "belediye": return ps.mayor ? mix(party(ps.mayor).color, "#ffffff", 0.08) : "#cfc8bb";
    case "memnun": return hapFill(ps.hap);
    case "teskilat": return ps.off ? mix("#e4dccb", PL().color, 0.25 + ps.off * 0.15) : ps.offP ? mix(LAND, PL().color, 0.18) : "#d3ccbe";
    case "kalkinma": return mix("#f3e6c8", "#14735a", clamp((ps.dev - 28) / 70, 0, 1));
    default: {
      const L = leaderOf(id);
      return mix(LAND, party(L.id).color, clamp(0.62 + L.margin * 2, 0.62, 1));
    }
  }
}
function renderMap() {
  if (dvOn()) { dvRenderMap(); return; }
  const tip = $("#tip"); if (tip) tip.dataset.id = "";
  if (worldOn()) { renderWorld(); return; }
  const fills = {};
  for (const id of PLATES) fills[id] = provFill(id);
  UI.map.setFills(fills);
  document.querySelectorAll("#mapmodes [data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === UI.mode));
  const cur = document.querySelector("#mapmodes .mm-cur span"); if (cur) cur.textContent = MAP_MODES.find((m) => m[0] === UI.mode)[1];
  // işaretler
  const mk = [];
  const P = PL();
  mk.push({ id: P.hq, kind: "hq", color: P.color });
  if (!UI.busMoving) mk.push({ id: busAt(), kind: "bus", color: P.color });
  /* kazanılan belediyelere parti bayrağı dikilir (yeni kazanılanlar dikilirken görünür);
     teşkilatlı illerde seviyesi kadar katlı il binası durur */
  const prevMay = UI.mayPrev, binaOn = UI.mode === "siyasi" || UI.mode === "destek" || UI.mode === "teskilat";
  UI.mayPrev = new Set();
  let fresh = 0;
  /* rakip liderlerin bu ayki mitingleri: kendi renginde otobüs ve küçük kalabalık */
  const rr = S.rr || [], rivalOn = UI.mode === "siyasi" || UI.mode === "destek" || UI.mode === "degisim" || UI.mode === "firsat";
  for (const id of PLATES) {
    const ps = S.prov[id];
    if (ps.mayor === "p") { const nw = !!prevMay && !prevMay.has(id); mk.push({ id, kind: "flag", color: P.color, c2: P.c2, fresh: nw, d: nw ? fresh++ * 0.07 : 0 }); UI.mayPrev.add(id); }
    if (ps.builds.some((b) => b.by === "p")) mk.push({ id, kind: "build" });
    if (rivalOn) for (const r of rr) if (r.id === id) { const R = party(r.p); if (R) mk.push({ id, kind: "rival", color: R.color, c2: R.c2 }); }
    if (binaOn && ps.off > 0 && id !== P.hq && (UI.mode === "teskilat" || ps.mayor !== "p")) mk.push({ id, kind: "bina", lv: ps.off, color: P.color });
    if ((UI.mode === "siyasi" || UI.mode === "destek") && S.adRep && S.adRep.t === S.turn - 1 && S.adRep.targets.includes(id)) mk.push({ id, kind: "ad", color: P.color });
    if ((UI.mode === "belediye" || UI.mode === "memnun") && ps.mayor === "p") { const lv = lvlOf(munAlerts(id)); if (lv) mk.push({ id, kind: "alert", color: lv === "bad" ? "#e5484d" : "#f59e0b" }); }
  }
  /* kriz ayında afetin vurduğu il kırmızı halkalarla yanıp söner */
  const cz = crisisNow(); if (cz && cz.prov) mk.push({ id: cz.prov, kind: "kriz" });
  UI.map.setMarkers(mk);
  UI.map.setRails(railEdges(), sceneAnimOn());
  UI.map.setRelief(fxEnabled() && (typeof gfxOn !== "function" || gfxOn("relief")));
  UI.map.setPatterns(mapPatterns());
  renderLegend();
}
function renderLegend() {
  const el = $("#legend");
  let h = "";
  if (UI.mode === "siyasi") {
    const ns = nationalShares();
    h = `<div class="lg-t">İllerde önde olan parti</div><div class="lg-items">${S.parties.filter((p) => PLATES.some((id) => leaderOf(id).id === p.id)).map((p) => `<span>${patSwatch(p.id, p.color)}${esc(p.short)}</span>`).join("")}</div><div class="muted" style="margin-top:4px">Koyu renk: fark büyük${(S.rr || []).length ? " · küçük otobüs: rakip liderin bu ayki mitingi" : ""}</div>`;
  } else if (UI.mode === "destek") {
    h = `<div class="lg-t">${esc(PL().short)} oy oranı</div><div class="ramp" style="background:linear-gradient(90deg,${LAND},${PL().color})"></div><div class="ramp-l"><span>%0</span><span>%45+</span></div>`;
  } else if (UI.mode === "degisim") {
    const ids = PLATES.slice().sort((a, b) => provDelta(b) - provDelta(a));
    const up = ids.filter((id) => provDelta(id) >= 0.002).length, dn = ids.filter((id) => provDelta(id) <= -0.002).length;
    h = `<div class="lg-t">${esc(PL().short)} desteğinde son ay</div><div class="ramp" style="background:linear-gradient(90deg,#d63c3c,#ece6da,#159a63)"></div><div class="ramp-l"><span>−2,5 puan</span><span>+2,5 puan</span></div><div class="muted" style="margin-top:5px">${S.prevSh ? `${up} ilde yükseliş, ${dn} ilde düşüş${provDelta(ids[0]) > 0.002 ? ` · en çok: ${esc(PROVS[ids[0]].name)}` : ""}` : "Ay bitince değişim görünür."}</div>`;
  } else if (UI.mode === "firsat") {
    const top = PLATES.filter((id) => provOpp(id) > 0).sort((a, b) => provOpp(b) - provOpp(a)).slice(0, 3);
    h = `<div class="lg-t">Kazanılabilir iller</div><div class="ramp" style="background:linear-gradient(90deg,#f6e7c1,#ff9f1c,#d7263d)"></div><div class="ramp-l"><span>Uzak</span><span>Kıl payı + çok vekil</span></div><div class="lg-items" style="margin-top:5px"><span><i style="background:${mix(LAND, PL().color, 0.5)}"></i>Öndesin</span></div>${top.length ? `<div class="muted" style="margin-top:4px">Öncelik: ${top.map((id) => esc(PROVS[id].name)).join(", ")}</div>` : ""}`;
  } else if (UI.mode === "belediye") {
    const cnt = {};
    for (const id of PLATES) { const k = S.prov[id].mayor && party(S.prov[id].mayor) ? S.prov[id].mayor : "_"; cnt[k] = (cnt[k] || 0) + 1; }
    h = `<div class="lg-t">İl belediye başkanlıkları</div><div class="lg-items">${Object.keys(cnt).sort((a, b) => (a === "_") - (b === "_") || cnt[b] - cnt[a]).map((k) => k === "_" ? `<span><i style="background:#cfc8bb"></i>Diğer ${cnt[k]}</span>` : `<span>${patSwatch(k, party(k).color)}${esc(party(k).short)} ${cnt[k]}</span>`).join("")}</div>${mayorCount() ? `<div class="muted" style="margin-top:5px"><span class="lg-al">!</span> Dikkat isteyen belediyelerimiz</div>` : ""}`;
  } else if (UI.mode === "memnun") {
    h = `<div class="lg-t">Belediye memnuniyeti</div><div class="ramp" style="background:linear-gradient(90deg,${hapFill(25)},${hapFill(52)},${hapFill(80)})"></div><div class="ramp-l"><span>%25</span><span>%80+</span></div><div class="muted" style="margin-top:5px">Memnuniyeti düşük belediyeler seçimde el değiştirir.${mayorCount() ? ` <span class="lg-al">!</span> dikkat isteyen belediyelerimiz` : ""}</div>`;
  } else if (UI.mode === "teskilat") {
    h = `<div class="lg-t">Teşkilat seviyesi · ${officeCount()}/81 il</div><div class="ramp" style="background:linear-gradient(90deg,#d3ccbe,${mix("#e4dccb", PL().color, 1)})"></div><div class="ramp-l"><span>Yok</span><span>5. seviye</span></div>`;
  } else {
    h = `<div class="lg-t">Kalkınma endeksi</div><div class="ramp" style="background:linear-gradient(90deg,#f3e6c8,#14735a)"></div><div class="ramp-l"><span>Düşük</span><span>Yüksek</span></div>`;
  }
  el.innerHTML = h;
}
function provCardHTML(id) {
  const st = PROVS[id], ps = S.prov[id], L = leaderOf(id), P = PL(), me = ps.sh.p;
  const ids = Object.keys(ps.sh).sort((a, b) => ps.sh[b] - ps.sh[a]);
  const show = ids.slice(0, 3); if (!show.includes("p")) show.push("p");
  const max = ps.sh[ids[0]] || 1, d = provDelta(id);
  const match = st.issues.filter((k) => P.issues.includes(k)).length;
  const notes = [];
  if (UI.mode === "memnun" || UI.mode === "belediye") { if (ps.mayor) notes.push(`Memnuniyet %${Math.round(ps.hap)}${ps.mayor === "p" && ps.may ? ` · ${esc(ps.may.name)}` : ""}`); }
  if (UI.mode === "firsat" && L.id !== "p") notes.push(`Öne geçmek için ${nfTR1.format((L.share - me) * 100)} puan`);
  if (ps.builds.some((b) => b.by === "p")) { const b = ps.builds.find((x) => x.by === "p"), pr = projById(b.k); notes.push(`${icon(pr.icon, 13)} ${esc(projName(pr, ps.done[pr.id] || 0))}: ${b.left} ay`); }
  if (ribbonList().some((r) => r.id === id)) notes.push(`${icon("scissors", 13)} Açılış töreni bekliyor`);
  if (busNote(id)) notes.push(`${icon("bus", 13)} ${busNote(id).replace("otobüs", "Otobüs")}`);
  for (const r of S.rr || []) if (r.id === id) { const R = party(r.p); if (R) notes.push(`<span class="pc-rv" style="--rc:${R.color}"></span>${esc(R.short)} lideri ${esc(R.leader.name)} geçen ay burada miting yaptı`); }
  return `<div class="pc-h"><span class="pc-pl">${String(id).padStart(2, "0")}</span><div><b>${esc(st.name)}</b><small>${REGIONS[st.reg]} · ${fmtPop(st.pop)} · ${SEATS[id]} vekil</small></div></div>
  <div class="pc-bars">${show.map((k) => { const Q = party(k); return `<div class="${k === "p" ? "me" : ""}"><span>${esc(Q.short)}</span><i><em style="width:${((ps.sh[k] / max) * 100).toFixed(0)}%;background:${Q.color}"></em></i><span>${fmtPct(ps.sh[k])}</span></div>`; }).join("")}</div>
  <div class="pc-kv"><span>Son ay <b class="${d > 0.0005 ? "up" : d < -0.0005 ? "down" : ""}">${Math.abs(d) < 0.0005 ? "=" : (d > 0 ? "▲ " : "▼ ") + nfTR1.format(Math.abs(d * 100))}</b></span><span>Teşkilat <b>${ps.off ? ps.off + ". sv" : ps.offP ? "açılıyor" : "yok"}</b></span><span>Belediye <b style="color:${ps.mayor ? shade(party(ps.mayor).color, 0.35) : "inherit"}">${ps.mayor ? esc(party(ps.mayor).short) : "—"}</b></span></div>
  <div class="pc-iss" title="${esc(st.issues.map((k) => ISSUES[k]).join(", "))}">${st.issues.map((k) => `<i class="${P.issues.includes(k) ? "on" : ""}"></i>`).join("")}<span>Önceliklerden ${match}/${st.issues.length} programında</span></div>
  ${notes.length ? `<div class="pc-notes">${notes.map((n) => `<div>${n}</div>`).join("")}</div>` : ""}`;
}
function placeTip(tip, x, y, above) {
  const host = $(".stage").getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  let lx = x - host.left + (above ? -w / 2 : 16), ly = y - host.top + (above ? -h - 28 : 16);
  if (!above && lx + w > host.width - 8) lx = x - host.left - w - 14;
  if (!above && ly + h > host.height - 8) ly = y - host.top - h - 12;
  lx = clamp(lx, 8, Math.max(8, host.width - w - 8)); ly = clamp(ly, 8, Math.max(8, host.height - h - 8));
  tip.style.left = lx + "px"; tip.style.top = ly + "px";
}
function onHover(id, e) {
  const tip = $("#tip");
  if (UI.pressTip) return;
  if (!id || window.matchMedia("(hover: none)").matches) { tip.classList.add("hidden"); return; }
  if (tip.dataset.id !== String(id) || tip.dataset.mode !== UI.mode) { tip.innerHTML = provCardHTML(id); tip.dataset.id = id; tip.dataset.mode = UI.mode; }
  tip.classList.remove("hidden", "press");
  placeTip(tip, e.clientX, e.clientY, false);
}
/* dokunmatik: ile basılı tutunca kart görünür, bırakınca kaybolur */
function onPress(id, e) {
  const tip = $("#tip");
  if (!id) { UI.pressTip = false; tip.classList.add("hidden"); return; }
  UI.pressTip = true;
  tip.innerHTML = provCardHTML(id); tip.dataset.id = id; tip.dataset.mode = UI.mode;
  tip.classList.remove("hidden"); tip.classList.add("press");
  placeTip(tip, e.clientX, e.clientY, true);
  UI.map.pulse(id, "#ffffff");
  buzz(12);
}

/* ---------- Panel ---------- */
function renderPanel() {
  if (dvOn()) { dvRenderPanel(); return; }
  document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === UI.tab));
  const mt = document.querySelector('#tabs [data-tab="meclis"]');
  if (mt) mt.classList.toggle("dot", !!(S.govBill && seatsOf("p") > 0 && !S.govBill.pv));
  const mk = munBadKey();
  if (UI.tab === "parti") S.munSeen = mk;
  const pt = document.querySelector('#tabs [data-tab="parti"]');
  if (pt) pt.classList.toggle("dot", !!mk && mk !== S.munSeen);
  const el = $("#panel");
  syncWorldView();
  if (UI.tab === "il") el.innerHTML = UI.sel ? dossierHTML(UI.sel) : provinceHomeHTML();
  else if (UI.tab === "ulke") el.innerHTML = countryHTML();
  else if (UI.tab === "meclis") el.innerHTML = meclisHTML();
  else if (UI.tab === "parti") el.innerHTML = partyHTML();
  else if (UI.tab === "anket") el.innerHTML = pollsHTML();
  else if (UI.tab === "dunya") el.innerHTML = worldHTML();
  else el.innerHTML = newsHTML();
  mwBuild(el);
  if (bookMode()) { bookify(el); bookBarSync(); }
  mwAfter(el);
  if (UI.tab === "anket") drawPollChart();
  dtabStuck();
  renderTut();
  watchOffscreen(el);
}
function renderTurnbar() {
  if (dvOn()) { dvRenderTurnbar(); return; }
  const fin = S.fin;
  const nextEl = monthsTo(S.nextPres) <= monthsTo(S.nextLocal) ? { n: "Genel seçim", d: S.nextPres } : { n: "Yerel seçim", d: S.nextLocal };
  const mt = monthsTo(nextEl.d);
  $("#tbInfo").innerHTML = `<div class="tb-l1"><b id="tbDate">${fmtDay()}</b><span id="tbState" class="tb-st"></span></div><div class="tb-l2"><span class="tb-ap">${S.ap > 0 ? `${S.ap} eylem puanı<span class="tb-lg">n kaldı</span>` : "Eylem puanın bitti"}</span><span class="tb-next ${mt >= 0 && mt <= 3 ? "hot" : ""}">${mt <= 0 ? `${nextEl.n} bu ay` : mt <= 3 ? `${nextEl.n}e ${mt} ay` : `${nextEl.n}: ${mt} ay`}</span></div>`;
  timeSync();
}

function supportBars(sh, highlight = "p") {
  const ids = Object.keys(sh).sort((a, b) => sh[b] - sh[a]);
  const max = Math.max(...ids.map((k) => sh[k]));
  return `<div class="bars">${ids.map((k) => { const P = party(k); return `<div class="bar ${k === highlight ? "me" : ""}"><span class="n" title="${esc(P.name)}">${esc(P.short)}</span><span class="t"><i style="width:${((sh[k] / max) * 100).toFixed(1)}%;background:${P.color}"></i></span><span class="p">${fmtPct(sh[k])}</span></div>`; }).join("")}</div>`;
}

function provinceHomeHTML() {
  const P = PL();
  const targets = PLATES.map((id) => ({ id, sh: S.prov[id].sh.p, L: leaderOf(id) }))
    .filter((x) => x.L.id !== "p")
    .sort((a, b) => (b.sh - b.L.share * 0.6) * Math.sqrt(PROVS[b.id].pop) - (a.sh - a.L.share * 0.6) * Math.sqrt(PROVS[a.id].pop))
    .slice(0, 6);
  return `<div class="card"><h3>${icon("map")} Bir il seç</h3><p class="muted">Haritada bir ile dokun ya da ara. Her ilde miting yapabilir, teşkilat kurabilir ve yatırım yapabilirsin.</p>
  <h4>Fırsat illeri</h4><div class="chips">${targets.map((t) => `<button class="chip" data-a="sel" data-id="${t.id}">${esc(PROVS[t.id].name)} <span class="muted">${fmtPct(t.sh, 0)}</span></button>`).join("")}</div>
  <h4>Büyükşehirler</h4><div class="chips">${[34, 6, 35, 16, 7, 1, 42, 27, 33, 38, 21, 63].map((id) => `<button class="chip" data-a="sel" data-id="${id}">${esc(PROVS[id].name)}</button>`).join("")}</div></div>
  ${goalCardHTML()}
  ${ribbonHomeHTML()}
  ${calendarCard()}
  <div class="card"><h3>${icon("info")} Nasıl ilerlerim?</h3>
  <p>1. İllerde <b>teşkilat</b> aç: genel seçime girmek için en az 41 il gerekir.</p>
  <p>2. <b>Miting</b>, kapı kapı çalışma ve reklamla desteğini artır. Her ay ${S.apMax} eylem puanın var.</p>
  <p>3. <b>Yatırım</b> yap: parti projeleri kalıcı itibar kazandırır. Belediyeyi kazanınca belediye projeleri, cumhurbaşkanı olunca devlet yatırımları açılır.</p>
  <p class="muted">Ay bitince rakipler de hamle yapar, ekonomi değişir, olaylar yaşanır.</p></div>`;
}

function calendarCard() {
  const mp = monthsTo(S.nextPres), ml = monthsTo(S.nextLocal);
  const items = [
    { d: S.nextPres, m: mp, t: "Cumhurbaşkanlığı ve milletvekili genel seçimi", reqs: [
      { ok: generalEligible(), t: `Meclis için 41 ilde teşkilat (${officeCount()}/41)` },
      { ok: presEligible(), t: presEligible() ? `Cumhurbaşkanı adayı gösterebilirsin${(S.parliament.p || 0) >= 20 ? " (Meclis grubu)" : (S.lastGeneral.p || 0) >= 0.05 ? " (son seçimde %5)" : " (100.000 imza)"}` : `Adaylık: 20 vekil, son seçimde %5 ya da 100.000 imza (${fmtInt(Math.max(S.sigs, S.members))})` },
      { ok: nationalShares().p >= 0.07 || !!S.alliance, t: S.alliance ? `%7 barajı: ittifak toplamı sayılır (${esc(S.alliance.name || "İttifak")})` : `%7 barajı (anket: ${fmtPct(nationalShares().p)})` },
    ] },
    { d: S.nextLocal, m: ml, t: "Yerel seçimler (81 il belediyesi)", reqs: [{ ok: officeCount() > 0, t: `Teşkilatın olan illerde aday çıkarırsın (${officeCount()} il)` }, nomOpen() ? { ok: candCount() > 0, t: `Adaylar belirlendi: ${candCount()} il`, btn: `<button class="btn small ghost" data-a="candList">Aday listesi</button>` } : { ok: false, t: `Adaylar seçimden ${NOM_MONTHS} ay önce belirlenir` }] },
  ].sort((a, b) => a.m - b.m);
  return `<div class="card"><h3>${icon("calendar")} Seçim takvimi</h3><div class="calendar">${items.map((it) => `<div class="cal-item"><div class="cd"><b>${it.m}</b><small>ay</small></div><div><b>${it.t}</b><div class="muted">${fmtDate(it.d.y, it.d.m)}</div>${it.reqs.map((r) => `<div class="req ${r.ok ? "ok" : "no"}">${icon(r.ok ? "check" : "info", 16)}${r.t}</div>${r.btn || ""}`).join("")}</div></div>`).join("")}</div></div>`;
}

/* İl dosyası: üstte sahne ve özet, altında yapışkan alt sekmeler (Kampanya · Yatırım · Belediye) */
const DTABS = [["kampanya", "megaphone", "Kampanya"], ["yatirim", "crane", "Yatırım"], ["belediye", "office", "Belediye"]];
function dtabMark(id, k) {
  const ps = S.prov[id];
  if (k === "yatirim") return ribbonList().some((r) => r.id === id) ? `<i class="dt-dot" title="Tören bekliyor"></i>` : ps.builds.length ? `<em>${ps.builds.length}</em>` : "";
  if (k === "belediye") return munAlerts(id).some((a) => a.lvl === "bad") ? `<i class="dt-dot" title="Dikkat istiyor"></i>` : "";
  return "";
}
function dtabsHTML(id) {
  return `<div class="dtabs" role="tablist"><span class="dt-name"><i>${String(id).padStart(2, "0")}</i>${esc(PROVS[id].name)}</span>${DTABS.map(([k, ic, n]) => `<button role="tab" aria-selected="${UI.dtab === k}" class="${UI.dtab === k ? "on" : ""}" data-a="dtab" data-k="${k}">${icon(ic, 16)}<span>${n}</span>${dtabMark(id, k)}</button>`).join("")}</div>`;
}
function dtabStuck() {
  const p = $("#panel"), t = p && p.querySelector(".dtabs");
  if (t) t.classList.toggle("stuck", t.getBoundingClientRect().top - p.getBoundingClientRect().top < 2 && p.scrollTop > 40);
}
function setDtab(k) {
  const p = $("#panel"), t = p.querySelector(".dtabs"), stuck = t && t.classList.contains("stuck");
  UI.dtab = k; SFX.click(); renderPanel();
  const t2 = p.querySelector(".dtabs");
  if (t2) {
    t2.style.position = "relative";
    const y = Math.round(t2.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop);
    t2.style.position = "";
    p.style.scrollBehavior = "auto";
    if (stuck || p.scrollTop > y) p.scrollTop = y;
    p.style.scrollBehavior = "";
  }
  dtabStuck();
  tutEvent("dtab:" + k);
}
function dossierHTML(id) {
  const st = PROVS[id], ps = S.prov[id], P = PL();
  const mayor = ps.mayor ? party(ps.mayor) : null;
  const L = leaderOf(id);
  if (!DTABS.some(([k]) => k === UI.dtab)) UI.dtab = "kampanya";
  let h = `<div class="dossier-head">${renderCityScene(id)}<div class="dossier-title"><div><h2>${esc(st.name)}</h2><small>${REGIONS[st.reg]} Bölgesi · ${fmtPop(st.pop)}${st.metro ? " · Büyükşehir" : ""}</small></div><div class="plate"><i>TR</i><span>${String(id).padStart(2, "0")}</span></div></div></div>`;
  h += `<div class="kv dkv"><div class="hl"><div class="k">${esc(P.short)} desteği</div><div class="v">${fmtPct(ps.sh.p)}</div></div><div><div class="k">Önde</div><div class="v" style="color:${shade(party(L.id).color, 0.3)}">${esc(party(L.id).short)}</div></div><div><div class="k">Belediye</div><div class="v" style="color:${mayor ? shade(mayor.color, 0.3) : "var(--muted)"}">${mayor ? esc(mayor.short) : ps.mayX && MAY_LABEL[ps.mayX] ? MAY_LABEL[ps.mayX] : "—"}</div></div><div><div class="k">Teşkilat</div><div class="v">${ps.off ? ps.off + ". sv" : ps.offP ? "Açılıyor" : "Yok"}</div></div><div><div class="k">Kalkınma</div><div class="v">${Math.round(ps.dev)}</div></div><div><div class="k">Milletvekili</div><div class="v">${SEATS[id]}</div></div></div>`;
  h += dtabsHTML(id);
  if (UI.dtab === "yatirim") h += dosInvestHTML(id);
  else if (UI.dtab === "belediye") h += dosMunHTML(id);
  else h += dosCampaignHTML(id);
  return h;
}
function dosCampaignHTML(id) {
  const st = PROVS[id], ps = S.prov[id], P = PL();
  let h = `<div class="card"><h3>${icon("chart")} Anket</h3>${supportBars(ps.sh)}<h4>Halkın öncelikleri</h4><div class="issues">${st.issues.map((k) => `<span class="${P.issues.includes(k) ? "match" : ""}">${ISSUES[k]}</span>`).join("")}</div></div>`;
  const off = ps.off >= 5 ? null : costOffice(id, ps.off + 1);
  const recent = ps.ral.filter((t) => S.turn - t < 3).length;
  const notes = [];
  if (recent) notes.push(`${icon("megaphone", 14)} Son 3 ayda ${recent} miting${recent > 1 ? " · kalabalık yorgun" : ""}`);
  if (S.adRep && S.adRep.t === S.turn - 1 && S.adRep.targets && S.adRep.targets.includes(id)) notes.push(`${icon("billboard", 14)} Tanıtım ekibinin panoları burada`);
  if (!ps.off && !ps.offP) notes.push(`${icon("info", 14)} Teşkilat yok: seçimde aday çıkaramazsın`);
  const chip = (ic, t) => `<i>${icon(ic, 13)}${t}</i>`;
  const card = (a, name, desc, chips, badge, ok) => `<button class="nat-card ${ok ? "" : "off"}" data-a="${a}"><span class="nc-art">${provActArt(a, id)}${badge ? `<em class="nc-cd">${badge}</em>` : ""}<span class="nc-cost">${chips}</span></span><span class="nc-txt"><b>${name}</b><small>${desc}</small></span></button>`;
  const fat = Math.round(Math.pow(0.6, recent) * 100), bus = busNote(id);
  h += `<div class="card"><h3>${icon("megaphone")} Kampanya</h3><div class="nat-cards prov-acts">
    ${card("rally", "Miting", "İlde ve komşu illerde desteği hızla artırır.", chip("coin", fmtMoney(costRally(id))) + chip("bolt", "1 eylem"), [bus ? bus.replace("otobüs burada", "Otobüs").replace("otobüs yakın", "Otobüs yakın") : "", recent ? `Etki %${fat}` : ""].filter(Boolean).join(" · "), canPay(costRally(id), 1))}
    ${card("door", "Kapı kapı", ps.off > 0 ? "Küçük ama kalıcı destek; teşkilat güçlenir." : "Kalıcı destek; teşkilat varsa daha etkili.", chip("coin", fmtMoney(costDoor(id))) + chip("bolt", "1 eylem"), "", canPay(costDoor(id), 1))}
    ${card("ad", "Yerel reklam", "Pano ve yerel TV; ayda bir, eylem harcamaz.", ps.ad === S.turn ? "" : chip("coin", fmtMoney(costAd(id))), ps.ad === S.turn ? "Bu ay yapıldı" : "", ps.ad !== S.turn && canPay(costAd(id)))}
    ${card("office", ps.off ? "Teşkilatı büyüt" : "Teşkilat aç", ps.off ? `Şu an ${ps.off}. seviye; her seviye destek getirir.` : "Seçimde aday için il başkanlığı gerekir.", off !== null && !ps.offP ? chip("coin", fmtMoney(off)) + `<i>Seviye ${ps.off + 1}</i>` : "", ps.offP ? "Açılıyor…" : off === null ? "En üst seviye" : "", !ps.offP && off !== null && canPay(off))}
  </div>${notes.length ? `<div class="dnotes">${notes.map((n) => `<span>${n}</span>`).join("")}</div>` : ""}</div>`;
  return h;
}
function dosInvestHTML(id) {
  const ps = S.prov[id];
  let h = `<div class="card"><h3>${icon("crane")} Yatırımlar <span class="tier-key"><i class="t-parti"></i>Parti<i class="t-bel"></i>Belediye<i class="t-dev"></i>Devlet</span></h3>${provTagsHTML(id)}${ribbonCardHTML(id)}`;
  if (ps.builds.length) {
    h += `<div class="builds">${ps.builds.map((b) => { const pr = PROJECTS.find((x) => x.id === b.k), by = party(b.by); return `<div class="build t-${pr.tier}"><span class="bi">${icon(pr.icon, 18)}</span><div><b>${projName(pr, ps.done[pr.id] || 0)}</b> <span class="muted">· ${esc(by.short)}</span><div class="pb"><i style="width:${(((b.tot - b.left) / b.tot) * 100).toFixed(0)}%"></i></div></div><span class="muted nowrap">${b.left} ay</span></div>`; }).join("")}</div>`;
  }
  const doneK = Object.keys(ps.done);
  if (doneK.length) h += `<h4>Tamamlananlar</h4><div class="done-icons">${doneK.map((k) => { const pr = PROJECTS.find((x) => x.id === k); return `<span class="t-${pr.tier}">${icon(pr.icon, 15)}${pr.repeat ? pr.name + (ps.done[k] > 1 ? " ×" + ps.done[k] : "") : projName(pr, ps.done[k] - 1) + (pr.lv && ps.done[k] > 1 ? ` <small>sv ${Math.min(ps.done[k], 3)}</small>` : "")}</span>`; }).join("")}</div>${synHTML(id)}`;
  h += projGroup(id, "parti", "Parti projeleri", `Hazine ${fmtMoney(S.money)}`);
  h += ps.mayor === "p" ? projGroup(id, "bel", "Belediye projeleri", `Bütçe ${fmtMoney(ps.bud)}`) : `<div class="proj-head t-bel"><b>Belediye projeleri</b></div><div class="lockline">${icon("lock", 16)}Bu ilin belediyesini kazanınca açılır.</div>`;
  h += S.president === "p" ? projGroup(id, "dev", "Devlet yatırımları", `Bütçe ${fmtMoney(S.stateBud)}`) : inCoalition("p") ? projGroup(id, "dev", "Devlet yatırımları", `Bakanlık ${fmtMoney(S.minBud)}`) : `<div class="proj-head t-dev"><b>Devlet yatırımları</b></div><div class="lockline">${icon("lock", 16)}Cumhurbaşkanı ya da hükümet ortağı olunca açılır.</div>`;
  return h + `</div>`;
}
function dosMunHTML(id) {
  const ps = S.prov[id], mayor = ps.mayor ? party(ps.mayor) : null, L = leaderOf(id);
  let h = "";
  if (mayor) h += `<div class="mayor-line"><div class="ava">${renderLogo(mayor, 40)}</div><div><b>Belediye: ${esc(mayor.name)}</b><small>Halkın memnuniyeti %${Math.round(ps.hap)}${ps.mayor === "p" ? ` · Bütçe ${fmtMoney(ps.bud)}` : ""}</small></div></div>`;
  else if (ps.mayX && MAY_LABEL[ps.mayX]) h += `<div class="mayor-line"><div class="ava">${icon("office", 22)}</div><div><b>Belediye: ${ps.mayX === "kay" ? "Kayyum yönetiminde" : MAY_LABEL[ps.mayX]}</b><small>Halkın memnuniyeti %${Math.round(ps.hap)} · Yerel seçimde yeniden belirlenecek</small></div></div>`;
  h += munCardHTML(id);
  h += candCardHTML(id);
  if (ps.mayor !== "p") {
    const ml = monthsTo(S.nextLocal), lead = L.id === "p";
    const reqs = [
      { ok: ps.off > 0, t: ps.off > 0 ? `Teşkilatın var (${ps.off}. seviye)` : "Aday çıkarmak için önce teşkilat aç" },
      nomOpen() ? { ok: !!ps.cand, t: ps.cand ? "Adayın belirlendi" : "Aday belirlenmedi" } : { ok: false, t: `Adaylar seçimden ${NOM_MONTHS} ay önce belirlenir` },
      { ok: lead, t: lead ? `İlde öndesin: ${fmtPct(ps.sh.p)}` : `${esc(party(L.id).short)} önde: ${fmtPct(L.share)} · sen ${fmtPct(ps.sh.p)}` },
    ];
    h += `<div class="card"><h3>${icon("ballot")} Belediyeyi kazanmak</h3><p class="muted" style="margin:0 0 8px;font-size:14px">Yerel seçim ${fmtDate(S.nextLocal.y, S.nextLocal.m)} · ${ml} ay sonra. Kazanırsan belediye bütçesi, belediye projeleri ve başkan ataması açılır.</p>${reqs.map((r) => `<div class="req ${r.ok ? "ok" : "no"}">${icon(r.ok ? "check" : "info", 16)}${r.t}</div>`).join("")}${ps.off ? "" : `<button class="btn small" style="margin-top:10px" data-a="dtab" data-k="kampanya">${icon("office", 15)} Kampanya sekmesine git</button>`}</div>`;
  }
  return h;
}
function projGroup(id, tier, title, budget) {
  const w = tier === "bel" ? S.prov[id].bud : tier === "dev" ? (S.president === "p" ? S.stateBud : S.minBud) : S.money;
  return `<div class="proj-head t-${tier}"><b>${title}</b><span>${budget}</span></div>${projListHTML(id, tier, w)}`;
}

function countryHTML() {
  const e = S.eco, pres = party(S.president);
  let h = goalCardHTML() + `<div class="card"><h3>${icon("flag")} Ulusal eylemler</h3><div class="nat-cards">${NATIONAL_ACTIONS.map((a) => {
    const c = costNational(a);
    const cd = a.cooldown && S.cd[a.id] && S.turn < S.cd[a.id];
    const ms = a.season ? manifestoState() : "open";
    const ok = !cd && ms === "open" && canPay(c, a.ap);
    const cost = `${c ? `<i>${icon("coin", 13)}${fmtMoney(c)}</i>` : ""}<i>${icon("bolt", 13)}${a.ap} eylem</i>`;
    return `<button class="nat-card ${ok ? "" : "off"}" data-a="nat" data-n="${a.id}"><span class="nc-art">${natArt(a.id)}${cd ? `<em class="nc-cd">${S.cd[a.id] - S.turn} ay bekle</em>` : ms === "done" ? `<em class="nc-cd">Dağıtıldı</em>` : ms === "early" ? `<em class="nc-cd">Seçime 6 ay kala</em>` : ""}<span class="nc-cost">${cost}</span></span><span class="nc-txt"><b>${a.name}</b><small>${a.desc}</small></span></button>`;
  }).join("")}</div></div>`;
  h += mediaCardHTML();
  h += `<div class="card"><h3>${icon("crown")} Cumhurbaşkanlığı</h3><div class="mayor-line"><div class="ava" style="background:${pres.color}">${renderAvatar(leaderLook(pres), { crop: "head", w: 40, h: 40, bg: pres.color, img: true })}</div><div><b>${esc(S.presName)}</b><small>${esc(pres.name)} · ${dateEk(S.presSince.y, S.presSince.m, "dan")} beri</small></div></div>
  <div class="kv"><div><div class="k">Hükümete onay</div><div class="v">%${Math.round(e.appr * 100)}</div></div><div><div class="k">Büyüme</div><div class="v">${nfTR1.format(e.g)}</div></div><div><div class="k">Enflasyon</div><div class="v">${nfTR1.format(e.inf)}</div></div><div><div class="k">İşsizlik</div><div class="v">${nfTR1.format(e.un)}</div></div></div>`;
  if (S.president === "p") {
    h += `<h4>Ekonomi politikası</h4><div class="policy">${ECO_POLICIES.map((p) => `<button class="${e.policy === p.id ? "on" : ""}" data-a="policy" data-p="${p.id}"><b>${p.name}</b><small>${p.desc}</small></button>`).join("")}</div>
    <p class="muted" style="margin-top:10px">Devlet bütçesi: <b class="num">${fmtMoney(S.stateBud)}</b>. Bir ile girip devlet yatırımı başlatabilirsin.</p>`;
  } else h += `<p class="muted" style="margin-top:10px">Ekonomi kötüleştikçe iktidar partisi oy kaybeder. Cumhurbaşkanı olursan ekonomi politikasını sen belirlersin.</p>`;
  h += `</div>`;
  if (typeof mktCardHTML === "function") h += mktCardHTML("ulke");
  h += budgetCardHTML() + cabinetCardHTML();
  h += calendarCard();
  if (S.alliance) h += `<div class="card"><h3>${icon("hand")} İttifak</h3><p>${esc(party(S.alliance.with).name)} ile ittifaktasın. Ayrıntılar Meclis sekmesinde.</p></div>`;
  return h;
}

function partyHTML() {
  const P = PL(), st = P.leader.stats, bg = BACKGROUNDS.find((b) => b.id === P.leader.bg);
  const fin = S.fin;
  let h = `<div class="party-banner">${renderFlag(P.flag, [P.color, P.c2, P.c3], { wave: true, round: 0 })}<div class="pb-txt"><b>${esc(P.name)}</b><small>${esc(P.short)}${P.slogan ? " · “" + esc(P.slogan) + "”" : ""} · Genel merkez ${PROVS[P.hq].name}</small></div></div>`;
  h += myMunsHTML(); // belediyeler: rapor ve dikkat isteyenler en üstte
  h += `<div class="card"><div class="leader-card"><div class="ava">${renderAvatar(leaderLook(P), { bg: P.color, pin: { c1: P.color, c2: P.c2, emblem: P.flag.emblem }, w: 120, h: 138 })}</div><div><h3>${esc(P.leader.name)}</h3><div class="muted">${P.leader.title ? `${esc(P.leader.title)} · ` : ""}${P.leader.co ? `Eş Genel Başkan: ${esc(P.leader.co)} · ` : ""}${P.leader.age} yaşında · ${bg.name}${P.leader.birth ? ` · ${PROVS[P.leader.birth].name} doğumlu` : ""}</div><div class="muted" style="margin:4px 0 8px;font-size:14px">${bg.perk}</div>${lookTags(P)}${STATS.map((s) => `<div class="statrow" style="padding:4px 0;border:0"><span>${s.name}</span><span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < st[s.id] ? "on" : ""}"></i>`).join("")}</span></div>`).join("")}</div></div></div>`;
  h += `<div class="card"><h3>${icon("users")} Örgüt</h3><div class="kv"><div><div class="k">Üye</div><div class="v">${fmtInt(S.members)}</div></div><div><div class="k">Teşkilat</div><div class="v">${officeCount()}/81</div></div><div><div class="k">Belediye</div><div class="v">${mayorCount()}</div></div><div><div class="k">Milletvekili</div><div class="v">${S.parliament.p || 0}</div></div><div><div class="k">Marka</div><div class="v">${Math.round(P.brand * 100)}</div></div><div><div class="k">İmza</div><div class="v">${fmtInt(S.sigs)}</div></div></div>
  <h4>Program başlıkları</h4><div class="issues">${P.issues.map((k) => `<span class="match">${ISSUES[k]}</span>`).join("")}</div></div>`;
  h += partyMgmtHTML();
  h += galleryHTML();
  h += songCardHTML();
  if (fin) h += `<div class="card"><h3>${icon("coin")} Geçen ayın hesabı</h3>${finFlowHTML(fin)}${(S.lastGeneral.p || 0) < 0.03 ? `<p class="muted" style="margin:8px 0 0;font-size:14px">Genel seçimde %3'ü geçersen devletten hazine yardımı alırsın.</p>` : ""}</div>`;
  h += achShowcaseHTML();
  h += albumCardHTML();
  return h;
}

/* liderin görünüşündeki değişimlerin kısa açıklaması */
function lookTags(P) {
  const L = leaderLook(P), t = [];
  if (L.badge === "cb") t.push(["crown", "Cumhurbaşkanlığı rozeti"]);
  if (L.gray >= 0.25) t.push(["calendar", L.gray >= 0.6 ? "Saçları ağardı" : "Saçlarına ak düştü"]);
  if (L.tired) t.push(["info", "Kriz ayı: yorgun görünüyor"]);
  return t.length ? `<div class="lk-tags">${t.map(([ic, x]) => `<span class="${ic === "info" ? "warn" : ""}">${icon(ic, 13)}${x}</span>`).join("")}</div>` : "";
}

function pollsHTML() {
  const ns = S.polls[S.polls.length - 1].s;
  let h = `<div class="card"><h3>${icon("chart")} Ulusal anket</h3>${supportBars(ns)}<div class="fig" id="pollFig" style="margin-top:14px"><svg id="pollSvg"></svg></div></div>`;
  h += groupsCardHTML();
  h += rivalMovesHTML();
  h += rivalsHTML();
  if (S.history.length) {
    h += `<div class="card"><h3>${icon("ballot")} Geçmiş seçimler</h3>${S.history.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${fmtDate(x.y, x.m)} · ${x.type === "genel" ? "Genel seçim" : "Yerel seçim"}</b>${x.real ? "" : `<button class="btn small ghost hs-share" data-a="shareEl" data-i="${i}" title="Paylaşım kartı">${icon("arrowR", 14)} Kart</button>`}<div class="muted" style="font-size:14px">${x.real ? `Oyun öncesi gerçek sonuç · Cumhurbaşkanı: ${esc(party(x.win) ? party(x.win).short : "")} adayı, ikinci turda ${fmtPct(x.pres2[x.win] || 0)} · ${Object.keys(x.nat).filter((k) => party(k)).sort((a, b) => x.nat[b] - x.nat[a]).slice(0, 5).map((k) => `${esc(party(k).short)} ${fmtPct(x.nat[k])}`).join(" · ")}` : x.type === "genel" ? `Cumhurbaşkanı: ${esc(party(x.win).leader.name)} (${esc(party(x.win).short)}) · ${esc(PL().short)} ${fmtPct(x.nat.p || 0)}, ${x.seats.p || 0} MV` : Object.keys(x.count).sort((a, b) => x.count[b] - x.count[a]).map((k) => `${esc(party(k).short)} ${x.count[k]}`).join(" · ")}</div></div>`).join("")}</div>`;
  }
  return h;
}
function drawPollChart() {
  const s = $("#pollSvg"); if (!s) return;
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const data = S.polls.slice(-36);
    /* sağdaki parti adları sığsın: en uzun ada göre boşluk (Barlow Condensed ~7,2 px/harf) */
    const ml = 30, mt = 10, mb = 22, mr = Math.round(Math.min(W * 0.3, Math.max(48, Math.max(...S.parties.map((p) => party(p.id).short.length)) * 7.4 + 12)));
    const max = Math.min(0.7, Math.ceil(Math.max(...data.flatMap((d) => Object.values(d.s))) * 10) / 10 + 0.05);
    const X = (i) => ml + (data.length < 2 ? 0 : (i / (data.length - 1)) * (W - ml - mr));
    const Y = (v) => mt + (1 - v / max) * (H - mt - mb);
    let g = "";
    for (let v = 0; v <= max + 1e-9; v += 0.1) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.07)"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v * 100)}</text>`;
    const step = Math.max(1, Math.ceil(data.length / (W < 520 ? 3 : 6)));
    data.forEach((d, i) => { if (i % step === 0) g += `<text x="${X(i)}" y="${H - 5}" text-anchor="middle">${MONTHS[d.m].slice(0, 3)} ${String(d.y).slice(2)}</text>`; });
    const ids = S.parties.map((p) => p.id).sort((a, b) => (a === "p") - (b === "p"));
    const ends = [];
    for (const k of ids) {
      const P = party(k);
      const pts = data.map((d, i) => `${X(i).toFixed(1)},${Y(d.s[k] || 0).toFixed(1)}`).join(" ");
      g += `<polyline points="${pts}" fill="none" stroke="${P.color}" stroke-width="${k === "p" ? 3.4 : 1.8}" stroke-linejoin="round" stroke-linecap="round" opacity="${k === "p" ? 1 : 0.85}"/>`;
      ends.push({ k, y: Y(data[data.length - 1].s[k] || 0), c: P.color });
    }
    /* etiketler üst üste binmez ve grafiğin altından taşmaz: aşağı, sonra yukarı itilir */
    ends.sort((a, b) => a.y - b.y);
    const gap = Math.min(16, Math.max(11, (H - mt - mb + 8) / Math.max(1, ends.length - 1)));
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < gap) ends[i].y = ends[i - 1].y + gap;
    const lo = H - mb - 2;
    for (let i = ends.length - 1; i >= 0; i--) { const lim = i === ends.length - 1 ? lo : ends[i + 1].y - gap; if (ends[i].y > lim) ends[i].y = lim; }
    for (let i = 0; i < ends.length; i++) { const lim = i === 0 ? mt + 4 : ends[i - 1].y + gap * 0.82; if (ends[i].y < lim) ends[i].y = lim; }
    const fs = Math.min(14, gap - 1);
    for (const e of ends) g += `<text class="lab" x="${W - mr + 6}" y="${e.y + 4}" fill="${shade(e.c, 0.25)}" style="font-size:${fs}px">${esc(party(e.k).short)}</text>`;
    s.innerHTML = g;
  };
  if (UI.pollRO) UI.pollRO.disconnect();
  UI.pollRO = new ResizeObserver(draw);
  UI.pollRO.observe(s);
  draw();
}
function hemicycleSVG(seats) {
  const order = S.parties.slice().sort((a, b) => (a.ideo[0] + a.ideo[1]) - (b.ideo[0] + b.ideo[1]));
  const pts = [];
  const rows = 13, total = 600;
  let radii = Array.from({ length: rows }, (_, i) => 0.38 + (0.62 * i) / (rows - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  let counts = radii.map((r) => Math.round((r / sum) * total));
  counts[rows - 1] += total - counts.reduce((a, b) => a + b, 0);
  radii.forEach((r, i) => { for (let j = 0; j < counts[i]; j++) { const t = Math.PI - (j / (counts[i] - 1)) * Math.PI; pts.push({ t, r }); } });
  pts.sort((a, b) => b.t - a.t || a.r - b.r);
  const colors = [];
  for (const P of order) for (let i = 0; i < (seats[P.id] || 0); i++) colors.push(P.color);
  for (let i = 0; i < (seats.x || 0); i++) colors.push("#7b858c"); // bağımsızlar, küçük partiler, boş sandalyeler
  const empty = "rgba(255,255,255,.12)";
  /* 600 ayrı daire yerine renk başına tek yol: aynı görüntü, ~8 öğe */
  const by = new Map();
  pts.forEach((p, i) => { const c = colors[i] || empty, x = Math.cos(p.t) * p.r * 100 - 2.15, y = -Math.sin(p.t) * p.r * 100; by.set(c, (by.get(c) || "") + `M${x.toFixed(1)} ${y.toFixed(1)}a2.15 2.15 0 1 0 4.3 0a2.15 2.15 0 1 0 -4.3 0`); });
  return `<svg class="hemi" viewBox="-104 -104 208 110" role="img" aria-label="Meclis dağılımı">${[...by].map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join("")}<line x1="0" y1="-104" x2="0" y2="-36" stroke="rgba(255,255,255,.25)" stroke-dasharray="2 3"/><text x="0" y="2" text-anchor="middle" font-size="12" fill="#fff" font-family="Barlow Condensed" font-weight="700">${seats.p || 0} / 600</text></svg>`;
}

const NEWS_ICONS = { meclis: "scale", miting: "megaphone", rakip: "megaphone", parti: "flag", anket: "chart", ekonomi: "coin", secim: "ballot", uyari: "info", yatirim: "crane", iktidar: "crown", medya: "tv", basarim: "trophy", dunya: "globe" };
const NEWS_FILTERS = { all: ["Tümü", null], meclis: ["Meclis", ["meclis"]], parti: ["Parti", ["parti", "basarim"]], secim: ["Seçim ve anket", ["secim", "anket"]], ekonomi: ["Ekonomi", ["ekonomi", "yatirim", "iktidar"]], dunya: ["Dünya", ["dunya"]], rakip: ["Rakipler ve medya", ["rakip", "miting", "medya"]] };
function newsHTML() {
  const top = S.news.find((n) => ["secim", "basarim", "parti", "medya"].includes(n.kind)) || S.news[0];
  const kname = (n) => NEWS_KIND[n.kind] || "Gündem";
  let h = "";
  if (top) {
    const side = S.news.filter((n) => n !== top && NEWS_ART[n.kind] && n.kind !== "uyari").slice(0, 2);
    h += `<div class="paper"><div class="mast"><b>SANDIK GAZETESİ</b><span>${fmtDate(top.y, top.m)}</span></div>
    <div class="pp-lead"><span class="pp-ph">${newsArt(top)}</span><div class="pp-txt"><span class="pp-k">${kname(top)}</span><h3>${esc(top.txt)}</h3><p>Siyasi kulislerde bu ay en çok konuşulan gelişme.</p></div></div>
    ${side.length ? `<div class="pp-cols">${side.map((n) => `<div class="pp-col"><span class="pp-ph">${newsArt(n)}</span><span class="pp-k">${kname(n)}</span><b>${esc(n.txt)}</b></div>`).join("")}</div>` : ""}
    <div class="pp-cartoon"><span class="pp-k">Ayın karikatürü</span>${cartoonHTML()}</div></div>`;
  }
  h += socialHTML();
  const F = NEWS_FILTERS[UI.newsF] ? UI.newsF : "all";
  const list = S.news.slice(0, 40).filter((n) => !NEWS_FILTERS[F][1] || NEWS_FILTERS[F][1].includes(n.kind));
  let last = -1;
  const rows = list.map((n) => {
    const k = n.y * 12 + n.m, head = k !== last ? `<div class="nf-month">${fmtDate(n.y, n.m)}</div>` : "";
    last = k;
    const nc = n.kind === "dunya" && typeof newsCountry === "function" ? newsCountry(n.txt) : null;
    return `${head}<div class="news-item k-${n.kind}"><span class="ni">${nc ? flagSVG(nc, 13, "ni-fl") : icon(NEWS_ICONS[n.kind] || "news", 17)}</span><div><span class="nk">${kname(n)}</span>${esc(n.txt)}${n.id ? `<small><a href="#" data-a="sel" data-id="${n.id}" style="color:inherit">${esc(PROVS[n.id].name)}</a></small>` : ""}</div></div>`;
  }).join("");
  h += `<div class="card"><h3>${icon("news")} Gündem</h3><div class="nf-chips">${Object.entries(NEWS_FILTERS).map(([k, [t]]) => `<button class="${k === F ? "on" : ""}" data-a="newsF" data-f="${k}">${t}</button>`).join("")}</div><div class="news">${rows || `<div class="empty">${S.news.length ? "Bu başlıkta haber yok." : "Henüz haber yok."}</div>`}</div></div>`;
  return h;
}

/* ---------- Panel olayları ---------- */
function onPanelClick(e) {
  if (dvOn()) { dvPanelClick(e); return; }
  const b = e.target.closest("[data-a]"); if (!b) return;
  e.preventDefault();
  const a = b.dataset.a, id = UI.sel;
  let r = null;
  if (a === "sel") { if (b.dataset.dt) UI.dtab = b.dataset.dt; selectProvince(+b.dataset.id, true); return; }
  if (a === "dtab") { setDtab(b.dataset.k); return; }
  if (a === "album") { SFX.click(); openAlbum(); return; }
  if (a === "goals") { SFX.click(); openGoals(); return; }
  if (a === "shareEl") { const x = S.history[+b.dataset.i]; if (x) { SFX.click(); openShareCard("secim", x); } return; }
  if (a === "shareAch") { SFX.click(); openShareCard("basarim", b.dataset.id); return; }
  if (a === "smLike") { const on = b.classList.toggle("on"), n = +b.dataset.n + (on ? 1 : 0); b.querySelector("em").textContent = smK(n); if (on) SFX.click(); return; }
  if (a === "newsF") { UI.newsF = b.dataset.f; renderPanel(); return; }
  if (a === "achSel") { UI.achSel = b.dataset.id; const c = b.closest(".vt-card"); c.querySelectorAll(".vt-it").forEach((x) => x.classList.toggle("on", x === b)); c.querySelector(".vt-plate").innerHTML = achPlate(UI.achSel); SFX.click(); return; }
  const pre = feelBefore(b);
  if (meclisClick(a, b) || govClick(a, b) || mediaClick(a, b) || investClick(a, b) || partyClick(a, b) || worldClick(a, b)) { feelAfter(pre, true, true); return; }
  const busFrom = busAt();
  if (a === "rally") r = actRally(id);
  else if (a === "door") r = actDoor(id);
  else if (a === "ad") r = actAd(id);
  else if (a === "office") r = actOffice(id);
  else if (a === "proj") r = actProject(id, b.dataset.p);
  else if (a === "policy") { setEcoPolicy(b.dataset.p); toast("Ekonomi politikası güncellendi.", "ok"); renderPanel(); return; }
  else if (a === "nat") {
    if (b.dataset.n === "beyanname") { const ms = manifestoState(); if (ms !== "open") { toast(ms === "done" ? "Bu seçim için beyanname zaten dağıtıldı." : "Beyanname seçime 6 ay kala açıklanabilir.", "bad"); SFX.bad(); return; } SFX.click(); openManifesto(); return; }
    if (b.dataset.n === "tv") { const ac = NATIONAL_ACTIONS[0]; if (S.ap < ac.ap) { toast("Eylem puanın kalmadı.", "bad"); SFX.bad(); return; } openDebate(); return; }
    r = actNational(b.dataset.n);
  }
  if (!r) return;
  if (r.ok) {
    tutEvent(a);
    toast(r.msg, "ok");
    if (a === "rally") { rallyTrip(busFrom, id); SFX.good(); playJingle(); }
    else if (a === "proj") SFX.coin();
    else SFX.click();
  } else { toast(r.msg, "bad"); SFX.bad(); }
  checkAchievements().forEach((x) => toast(`Başarım: ${x.name}`, "ok"));
  renderAll();
  saveGame();
  feelAfter(pre, r.ok);
}

/* ---------- Ay sonu ---------- */
let turnBusy = false;
/* dokunmatikte panelde sola/sağa kaydırınca ana sekme değişir */
function swipeBlocked(el) {
  for (let n = el; n && n.id !== "panel"; n = n.parentElement) {
    if (n.matches("input, textarea, select, [data-noswipe]")) return true;
    if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
  }
  return false;
}
function bindSwipe() {
  const pn = $("#panel"); let t0 = null;
  pn.addEventListener("touchstart", (e) => {
    t0 = e.touches.length === 1 && !swipeBlocked(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null;
  }, { passive: true });
  pn.addEventListener("touchend", (e) => {
    if (!t0 || turnBusy || document.querySelector(".modal-back:not(.closing)")) return (t0 = null);
    const c = e.changedTouches[0], dx = c.clientX - t0.x, dy = c.clientY - t0.y, dt = performance.now() - t0.t; t0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || dt > 650) return;
    const i = TABS.findIndex(([k]) => k === UI.tab), j = i + (dx < 0 ? 1 : -1);
    if (i < 0 || j < 0 || j >= TABS.length) { pn.animate([{ transform: `translateX(${dx < 0 ? -10 : 10}px)` }, { transform: "none" }], { duration: 220, easing: "ease-out" }); return; }
    UI.tab = TABS[j][0]; if (sheetMode()) sheetForTab(); SFX.click(); buzz(8); renderPanel(); pn.scrollTop = 0; tutEvent("tab:" + UI.tab);
    panelEnter(dx < 0 ? 1 : -1, 36);
  }, { passive: true });
  pn.addEventListener("touchcancel", () => (t0 = null), { passive: true });
}

/* ay sonu: zaman akışı ayın son gününden sonra çağırır (js/zaman.js) */
function onEndTurn() {
  if (dvOn()) { dvMonthEnd(); return; }
  if (turnBusy) return;
  hideEotPreview();
  S.day = 1;
  turnBusy = true;
  SFX.click();
  const pre = { share: S.polls[S.polls.length - 1].s.p, money: S.money, y: S.date.y, m: S.date.m, newsTop: S.news[0] };
  const res = endTurn();
  tutEvent("end");
  let autoDone = 0;
  for (const b of res.report.built) {
    const pr = PROJECTS.find((x) => x.id === b.k), may = S.prov[b.id].may;
    UI.map.pulse(b.id, "#f5c400");
    if (pr.tier === "bel" && may && !may.manual) autoDone++; // başkanların projeleri rapora toplanır
  }
  adTurnFX();
  const D = collectTurn(res, pre, checkAchievements(), autoDone);
  const summary = sumEnabled() && !res.election && !tutActive();
  if (summary) S.synNew = []; else turnToasts(D);
  renderAll();
  saveGame();
  turnBusy = false;
  if (res.election) { setTimeout(() => startElection(res.election), 500); return; }
  const flip = monthFlip(pre, S.date);
  rivalRallyFX();
  if (summary) { setTimeout(() => openTurnSummary(D), flip ? MONTH_FLIP_MS : 380); return; }
  if (S.pendingEvent) setTimeout(showEvent, flip ? MONTH_FLIP_MS : 450);
}

/* ay geçerken rakip liderlerin mitingleri haritada kısa bir kalabalık olarak belirir */
function rivalRallyFX() {
  if (!fxEnabled() || fxReduced() || !UI.map) return;
  (S.rr || []).forEach((r, i) => { const R = party(r.p); if (R) setTimeout(() => rallyFX(UI.map, r.id, R.color), 120 + i * 140); });
}

/* ---------- Olay penceresi ---------- */
function showEvent() {
  const pe = S.pendingEvent; if (!pe) return;
  const v = eventView(pe);
  noteCrisis(pe, v);
  const P = PL(), tick = S.news.slice(0, 6).map((n) => esc(n.txt)).join(" <b>•</b> ");
  const cam = (mood) => renderAvatar(leaderLook(P), { crop: "head", w: 62, h: 62, bg: P.color, mood });
  openModal(`<div class="ev-tv"><div class="tv-screen">${eventSceneHTML(pe, v)}
    <span class="tv-logo">SND<i>HABER</i></span><span class="tv-live"><i></i>${v.follow ? "GELİŞME" : "CANLI"}</span>
    <span class="tv-cam">${cam("dusunceli")}</span></div>
    <div class="tv-lower"><small>${icon(v.icon, 13, 2.2)} ${fmtDate(S.date.y, S.date.m)} · ${v.follow ? "Gelişme" : "Son dakika"}</small><h2>${esc(v.title)}</h2></div>
    ${tick ? `<div class="tv-ticker"><span>${tick} <b>•</b> ${tick}</span></div>` : ""}</div>
  <div class="modal-body"><p>${esc(v.text)}</p><div class="choices ev-choices">${v.choices.map((c, i) => `<button class="choice" data-c="${i}"><i class="ch-n">${i + 1}</i><span><b>${esc(c.t)}</b><small>${esc(c.sub)}</small></span></button>`).join("")}</div></div>`, (root) => {
    const after = () => {
      if (S.kurNow) setTimeout(() => openKurultay(S.kurNow), 250);
      else if (S.successionNow) { const w = S.successionNow; if (w !== "saglik") S.successionNow = null; setTimeout(() => openSuccession(w, w === "saglik"), 250); }
      else if (UI.after) { const f = UI.after; UI.after = null; setTimeout(f, 250); }
    };
    root.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => {
      if (root.dataset.done) return;
      root.dataset.done = "1";
      const i = +b.dataset.c, before = { sh: nationalShares().p, money: S.money, ap: S.ap };
      const msg = eventApply(pe, i);
      S.pendingEvent = null;
      renderAll(); saveGame();
      // karar ekranda: seçilen yol, etkisi ve liderin yüzü
      const r = eventResultHTML(v.choices[i], before, msg);
      root.querySelectorAll("[data-c]").forEach((x) => { x.disabled = true; x.classList.toggle("on", x === b); });
      const scr = root.querySelector(".tv-screen");
      scr.insertAdjacentHTML("beforeend", r.html); scr.classList.add("decided");
      root.querySelector(".tv-cam").innerHTML = cam(r.mood);
      if (r.mood === "mutlu") SFX.good(); else if (r.mood === "uzgun") SFX.bad(); else SFX.click();
      // ardından başka bir pencere açılacaksa (aday listesi, kurultay…) kısa bekle
      const next = !!(S.kurNow || S.successionNow || UI.after);
      let tm = 0;
      const finish = () => {
        if (root.dataset.fin) return;
        root.dataset.fin = "1"; clearTimeout(tm);
        if (!root.isConnected || root.closest(".closing")) return; // bu arada pencere kapandıysa ya da yenisi açıldıysa dokunma
        closeModal(); after();
      };
      tm = setTimeout(finish, next ? 1300 : 3400);
      setTimeout(() => root.parentElement.addEventListener("click", finish), 200);
    }));
  }, false);
}

/* ---------- Münazara (canlı yayın) ---------- */
const DEBATE_QS = [
  { q: "Mutfaktaki yangını nasıl söndüreceksiniz?", best: "detay", alt: "duygu" },
  { q: "Partiniz çok yeni. Neden size güvenelim?", best: "duygu", alt: "detay" },
  { q: "Rakibiniz sizi deneyimsizlikle suçluyor.", best: "atak", alt: "duygu" },
  { q: "Gençler neden yurt dışına gitmek istiyor?", best: "duygu", alt: "detay" },
  { q: "Büyük bir depreme şehirlerimiz hazır mı?", best: "detay", alt: "atak" },
  { q: "Kira artışları için somut öneriniz nedir?", best: "detay", alt: "duygu" },
  { q: "Yargı bağımsızlığı hakkında ne düşünüyorsunuz?", best: "atak", alt: "detay" },
  { q: "Çiftçi neden üretimden kaçıyor?", best: "duygu", alt: "atak" },
  { q: "Hükümetin son ekonomi paketini nasıl değerlendiriyorsunuz?", best: "atak", alt: "detay" },
  { q: "Eğitim sisteminde ilk neyi değiştirirdiniz?", best: "detay", alt: "duygu" },
];
const DEBATE_STYLES = [["detay", "Rakamlarla somut plan anlat", "chart", "Ölçülü, güven verir"], ["atak", "Rakibe sert yüklen", "megaphone", "Riskli ama etkili olabilir"], ["duygu", "Halkın hikâyesini anlat", "users", "Seyirciyle bağ kurar"]];
/* münazara stüdyosu: iki kürsü, sunucu ve seyirci; seyircinin renkleri tartıya göre değişir */
function debateStudioSVG(P, R, st) {
  const g = "dbs" + ++EVN, m = st.meter / 100;
  const cols = Array.from({ length: 10 }, (_, i) => shade(i < Math.round(m * 10) ? P.color : R.color, -0.3));
  const pod = (x, Q, mood, lit) => `<path d="M${x} -10 L${x - 34} 116 H${x + 34}z" fill="#fff" opacity="${(0.03 + lit * 0.09).toFixed(3)}"/>
    <g transform="translate(${x - 32} 18)">${renderAvatar(leaderLook(Q), { w: 64, h: 74, mood })}</g>
    <path d="M${x + 13} 76 l-7 -11" stroke="#1a1a1a" stroke-width="1.4"/><rect x="${x + 3}" y="60" width="5" height="7" rx="2.4" fill="#2b2b2b" transform="rotate(-32 ${x + 5} 64)"/>
    <path d="M${x - 24} 76 H${x + 24} L${x + 20} 112 H${x - 20}z" fill="${shade(Q.color, -0.3)}"/><rect x="${x - 26}" y="73" width="52" height="5" rx="1.5" fill="${shade(Q.color, 0.12)}"/>
    <g transform="translate(${x - 9} 81)">${renderLogo(Q, 18)}</g>`;
  const pop = (x, y, txt, col) => `<g transform="translate(${x} ${y})"><g class="db-pop"><rect x="${-txt.length * 2.6 - 8}" y="-11" width="${txt.length * 5.2 + 16}" height="16" rx="8" fill="#fff"/><path d="M-4 4.5 l4 6 l4 -6z" fill="#fff"/><text y="1" text-anchor="middle" font-size="9" font-weight="800" fill="${col}" font-family="Barlow Condensed" letter-spacing=".6">${txt}</text></g></g>`;
  let fx = "";
  const d = st.react;
  if (st.fin !== undefined) fx = st.fin > 0.2 ? pop(78, 16, "KAZANDI", "#1f9d63") : st.fin < -0.2 ? pop(242, 16, "KAZANDI", "#c8102e") : pop(160, 74, "BERABERE", "#555");
  else if (d !== undefined && d !== null) {
    if (d > 0.35) fx = pop(78, 22, "ALKIŞ!", "#1f9d63") + [40, 110, 200, 280].map((x, i) => _E.flash(x, 104, i, 0.5)).join("");
    else if (d > 0) fx = pop(78, 22, "BRAVO", "#1f9d63");
    else if (d > -0.25) fx = pop(160, 80, "SÖZÜNÜ KESTİ", "#c8102e");
    else fx = pop(242, 22, "FIRSAT!", "#c8102e");
  }
  const tm = st.fin !== undefined ? (st.fin > 0.2 ? "mutlu" : st.fin < -0.2 ? "uzgun" : "dusunceli") : d === undefined || d === null ? undefined : d > 0 ? "mutlu" : d > -0.25 ? "saskin" : "uzgun";
  const rm = st.fin !== undefined ? (st.fin > 0.2 ? "uzgun" : st.fin < -0.2 ? "mutlu" : "dusunceli") : d === undefined || d === null ? "dusunceli" : d > 0.35 ? "kizgin" : d < -0.25 ? "mutlu" : "dusunceli";
  return `<svg class="ev-scene${sceneAnimOn() ? " anim" : ""}" viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d1c"/><stop offset="1" stop-color="#1b2a4a"/></linearGradient>
    <linearGradient id="${g}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22355a"/><stop offset="1" stop-color="#0b1426"/></linearGradient>
    <linearGradient id="${g}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect width="320" height="130" fill="url(#${g})"/>
    ${[18, 50, 270, 302].map((x, i) => `<rect x="${x - 3}" y="6" width="6" height="88" rx="3" fill="${i < 2 ? P.color : R.color}" opacity=".55"/><rect x="${x - 1}" y="6" width="2" height="88" fill="#fff" opacity=".35"/>`).join("")}
    <g class="e-sweep" style="transform-origin:110px -10px"><path d="M110 -10 L76 120 H144z" fill="#9fc3ff" opacity=".07"/></g><g class="e-sweep" style="transform-origin:210px -10px;animation-delay:-1.8s"><path d="M210 -10 L176 120 H244z" fill="#9fc3ff" opacity=".07"/></g>
    <rect x="108" y="12" width="104" height="44" rx="3" fill="#0d2a55" stroke="#2c5a9a" stroke-width="1.2"/><rect x="108" y="12" width="104" height="44" rx="3" fill="url(#${g}s)"/>
    <text x="160" y="31" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff" font-family="Barlow Condensed" letter-spacing="1.6">CANLI MÜNAZARA</text>
    <text x="160" y="46" text-anchor="middle" font-size="8.5" font-weight="700" fill="#9fc3ff" font-family="Barlow Condensed" letter-spacing="1">${esc(st.label)}</text>
    <path d="M0 94 H320 V130 H0z" fill="url(#${g}f)"/><path d="M0 94 H320" stroke="#4d8bff" stroke-width="1.2" opacity=".6"/>
    ${pod(78, P, tm, m)}${pod(242, R, rm, 1 - m)}
    ${_fig(160, 104, 1.25, "#2a3b5c", "#e2b48c", "#5a5a5a")}<path d="M138 100 H182 L178 116 H142z" fill="#16233c"/><path d="M138 100 H182" stroke="#7fb3ff" stroke-width="1.2"/>
    ${_E.crowd(61, -6, 326, 121, 2, cols)}${fx}</svg>`;
}
function openDebate() {
  const P = PL();
  const rival = S.parties.filter((p) => p.ai).sort((a, b) => nationalShares()[b.id] - nationalShares()[a.id])[Math.floor(Math.random() * 3)];
  const qs = DEBATE_QS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  let round = 0, score = 0, prev = 50, react = null;
  const hit = P.leader.stats.hit;
  const meterHTML = (from, to) => `<div class="db-meter" data-to="${to}"><span class="a" style="width:${from}%;--c:${P.color}"></span><span class="b" style="--c:${rival.color}"></span><span class="l"><b>${esc(P.short)}</b> %${Math.round(to)}</span><span class="r">%${100 - Math.round(to)} <b>${esc(rival.short)}</b></span></div>`;
  const render = (feedback) => {
    const meter = clamp(50 + score * 40, 3, 97);
    const done = round >= 3, fin = clamp((score / 3) * 1.6, -1, 1);
    const st = { meter, react, label: done ? "YAYIN SONA ERDİ" : `SORU ${round + 1} / 3`, fin: done ? fin : undefined };
    const head = `<div class="ev-tv db-tv"><div class="tv-screen">${debateStudioSVG(P, rival, st)}<span class="tv-logo">SND<i>HABER</i></span><span class="tv-live"><i></i>CANLI</span></div>
      <div class="tv-lower"><small>${icon("tv", 13, 2.2)} Ana haber münazarası · ${esc(P.short)} – ${esc(rival.short)}</small><h2>${done ? (fin > 0.2 ? "Münazarayı kazandın" : fin < -0.2 ? "Zor bir geceydi" : "Berabere bir gece") : `“${qs[round].q}”`}</h2></div></div>`;
    const mh = `<div class="db-mh"><span>Stüdyo seyircisi</span><span class="db-pips">${[0, 1, 2].map((i) => `<i class="${i < round ? "on" : i === round && !done ? "now" : ""}"></i>`).join("")}</span></div>`;
    if (done) return `${head}<div class="modal-body">${mh}${meterHTML(prev, meter)}<p>${feedback || ""} ${fin > 0.2 ? "Sosyal medyada kesitlerin dolaşıyor." : fin < -0.2 ? "Rakibin kesitleri gündemde." : "İki taraf da sözünü söyledi."}</p></div><div class="modal-foot"><button class="btn primary" data-fin="${fin}">Sonucu gör</button></div>`;
    return `${head}<div class="modal-body">${mh}${meterHTML(prev, meter)}
      <p class="muted">${feedback || `Karşında ${esc(rival.leader.name)} (${esc(rival.short)}) var. Cevabının tonunu seç; seyirci tepkisini çubuktan izle.`}</p>
      <div class="choices ev-choices">${DEBATE_STYLES.map(([k, t, ic, sub], i) => `<button class="choice" data-s="${k}"><i class="ch-n">${icon(ic, 15)}</i><span><b>${t}</b><small>${sub}</small></span></button>`).join("")}</div></div>`;
  };
  const bind = (root) => {
    const mt = root.querySelector(".db-meter");
    if (mt) { const a = mt.querySelector(".a"); a.offsetWidth; a.style.width = mt.dataset.to + "%"; }
    root.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => {
      const q = qs[round], st = b.dataset.s;
      const base = st === q.best ? 0.55 : st === q.alt ? 0.12 : -0.3;
      const d = base + (hit - 5) * 0.06 + (Math.random() - 0.5) * 0.35;
      prev = clamp(50 + score * 40, 3, 97);
      score += d; round++; react = d;
      const fb = d > 0.35 ? "Stüdyoda alkış koptu." : d > 0 ? "Seyirci başını sallıyor." : d > -0.25 ? "Sunucu sözünü kesti." : "Rakibin bu cevabı fırsata çevirdi.";
      d > 0 ? SFX.good() : SFX.bad();
      $(".modal").innerHTML = render(fb); bind($(".modal"));
    }));
    const f = root.querySelector("[data-fin]");
    if (f) f.addEventListener("click", () => {
      const r = actNational("tv", { score: +f.dataset.fin });
      closeModal(); toast(r.msg, r.ok && +f.dataset.fin >= 0 ? "ok" : "bad");
      renderAll(); saveGame();
    });
  };
  openModal(render(), bind, false);
}

/* ---------- Menü ---------- */
function openMenu() {
  if (dvOn()) { dvOpenMenu(); return; }
  openModal(`<div class="modal-hero"><div class="mi">${icon("gear", 34)}</div><div><small>${esc(PL().name)}</small><h2>Menü</h2></div></div>
  <div class="modal-body"><div class="choices menu-list">
    <button class="choice" data-m="save"><b>Oyunu kaydet</b><small>Her ay sonunda ${SAVE.slot + 1}. yuvaya otomatik kaydedilir.</small></button>
    <button class="choice" data-m="saves"><b>Kayıtlar</b><small>Başka yuvaya kaydet ya da dosyaya aktar.</small></button>
    <button class="choice" data-m="goals"><b>Yol haritası</b><small>Partini kur, belediyeleri kazan, Cumhurbaşkanı ol, Türkiye'yi yönet: ${goalCount()}/4 aşama.</small></button>
    <button class="choice" data-m="career"><b>Kariyer özeti</b><small>Anket grafiğin, önemli anlar ve istatistikler.</small></button>
    <button class="choice" data-m="settings"><b>Ayarlar</b><small>Grafik kalitesi ${esc(gfxPref() === "oto" ? "Otomatik (" + gfxName(gfxLevel()) + ")" : gfxName())}, tema, yazı boyutu, ses ve efektler.</small></button>
    <button class="choice" data-m="help"><b>Nasıl oynanır?</b><small>Kurallar ve ipuçları</small></button>
    <button class="choice" data-m="title"><b>Ana menüye dön</b><small>Oyun kayıtlı kalır.</small></button>
  </div></div><div class="modal-foot"><button class="btn" data-close>Kapat</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
      const m = b.dataset.m;
      if (m === "save") { toast(saveGame() ? "Oyun kaydedildi." : "Bu tarayıcı kayıt yapmaya izin vermiyor.", "ok"); closeModal(); }
      if (m === "settings") { closeModal(); openSettings(); }
      if (m === "goals") { closeModal(); openGoals(); }
      if (m === "help") { closeModal(); openHelp(); }
      if (m === "saves") { closeModal(); openSaves("game"); }
      if (m === "career") { closeModal(); openCareer(); }
      if (m === "title") { saveGame(); closeModal(); showTitle(); }
    }));
  });
}
/* Ayarlar: grafik, görünüm ve oyun tercihleri. Değişiklik hemen uygulanır, pencere yerinde yenilenir. */
function settingsHTML() {
  const seg = (k, list, cur) => `<div class="seg" role="radiogroup">${list.map(([v, n]) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? "on" : ""}" data-s="${k}" data-v="${v}">${n}</button>`).join("")}</div>`;
  const sw = (m, name, desc, on) => `<button type="button" class="set-row" role="switch" aria-checked="${on}" data-m="${m}"><span><b>${name}</b><small>${desc}</small></span><i class="set-sw${on ? " on" : ""}" aria-hidden="true"></i></button>`;
  const lv = gfxLevel(), auto = gfxPref() === "oto";
  return `<section class="set-sec"><h4>${icon("spark", 16)} Grafik kalitesi</h4>
      ${seg("gfx", GFX_LEVELS, gfxPref())}
      <p class="set-note">${auto ? `Otomatik: cihazına göre <b>${gfxName(lv)}</b> seçildi. ` : ""}${GFX_INFO[lv]}</p></section>
    <section class="set-sec"><h4>${icon("eye", 16)} Görünüm</h4>
      <div class="set-line"><span>Tema</span>${seg("theme", THEMES, themePref())}</div>
      <div class="set-line"><span>Yazı boyutu</span>${seg("fs", FONT_STEPS.map(([v, n]) => [v, n]), fontScale())}</div>
      ${sw("fx", "Hava ve gece efektleri", "Kar, yağmur, bulutlar ve gece şehir ışıkları.", fxEnabled())}
      ${sw("aged", "Eskitme efekti", "Kâğıt dokusu, köşelerde hafif kararma; haritalarda leke ve katlanma izleri.", agedOn())}
      ${sw("pat", "Renk körü desenleri", "Haritada her partiye renkle birlikte ayrı bir desen.", patOn())}</section>
    <section class="set-sec"><h4>${icon("gear", 16)} Oyun</h4>
      ${sw("sound", "Ses", "Efekt sesleri.", SFX.on)}
      ${sw("sum", "Ay sonu özeti", "Her ayın sonunda gazete manşeti, anket, hazine ve ayın olayları.", sumEnabled())}
      ${sw("mpause", "Her ay başında durdur", "Ay bitince zaman kendiliğinden durur.", pauseAtMonth())}
      ${canVibrate() ? sw("vib", "Titreşim", "Eylemlerde, hatalarda ve seçim sonuçlarında kısa titreşim.", vibOn()) : ""}</section>`;
}
function openSettings(from = "game") {
  const inGame = from === "game" && typeof S !== "undefined" && !!S && $("#scr-game") && !$("#scr-game").classList.contains("hidden");
  const rerender = () => { if (inGame) renderAll(); };
  openModal(`<div class="modal-hero"><div class="mi">${icon("gear", 34)}</div><div><small>Sandık</small><h2>Ayarlar</h2></div></div>
  <div class="modal-body set-body">${settingsHTML()}</div><div class="modal-foot">${inGame ? `<button class="btn ghost" data-back>${icon("arrowL", 16)} Menü</button>` : ""}<button class="btn" data-close>Tamam</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    const bk = root.querySelector("[data-back]"); if (bk) bk.addEventListener("click", () => { closeModal(); openMenu(); });
    const body = root.querySelector(".set-body");
    const bind = () => {
      body.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => {
        const k = b.dataset.s, v = b.dataset.v;
        if (k === "gfx") setGfx(v);
        if (k === "theme" || k === "fs") { prefSet(k, v); applyPrefs(); rerender(); }
        SFX.click(); body.innerHTML = settingsHTML(); bind();
      }));
      body.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
        const m = b.dataset.m;
        if (m === "sound") SFX.on = !SFX.on;
        if (m === "fx") { setFxEnabled(!fxEnabled()); if (inGame) renderHUD(); }
        if (m === "sum") setSumEnabled(!sumEnabled());
        if (m === "mpause") setPauseAtMonth(!pauseAtMonth());
        if (m === "aged") setAged(!agedOn());
        if (m === "pat") { cyclePref("pat"); rerender(); }
        if (m === "vib") { setVibOn(!vibOn()); buzz(20); }
        SFX.click(); body.innerHTML = settingsHTML(); bind();
      }));
    };
    bind();
  });
}
/* Nasıl oynanır: başlık başlık (telefonda kapalı gelir, dokununca açılır) */
const HELP_SECTIONS = [
  ["Amaç", "Yol haritası dört aşamadır: <b>partini kur</b> (41 ilde teşkilat, anketlerde %7), <b>belediyeleri kazan</b> (10 il belediyesi ve bir büyükşehir), <b>Cumhurbaşkanı ol</b> ve <b>Türkiye'yi yönet</b> (kanun geçir, ekonomiye güveni %55'e çıkar, bir sonraki seçimde iktidarı koru). Üst çubuktaki yol haritası düğmesi nerede olduğunu gösterir. Gerçek bir partinin başında başlarsan o partinin geçtiği aşamalar tamamlanmış sayılır; sıfırdan kendi partini de kurabilirsin."],
  ["Zaman nasıl akar?", "Takvim gün gün ilerler. Alttaki zaman düğmeleriyle durdurur ya da 1×, 2×, 3×, 5× hızı seçersin (klavyede Boşluk ve 1, 2, 3, 5). Bir pencere açıkken zaman kendiliğinden durur. Her ay eylem puanların ve hazinenle hamle yaparsın; kullanılmayan eylem puanı gelecek aya geçmez. Ay bitince rakipler de kampanya yapar, ekonomi değişir, gündem olayları çıkar."],
  ["Teşkilat ve miting", "<b>Teşkilat</b> bir ildeki örgüt gücündür; oyları kalıcı biçimde artırır. Genel seçime girmek için en az 41 ilde teşkilat gerekir. <b>Miting</b> o ilde ve komşu illerde hızlı ama geçici destek sağlar; aynı ile üst üste gitmek etkiyi düşürür. Seçimden önceki son 3 ay mitingler daha etkilidir."],
  ["Yatırımlar", "Yatırımlar kalıcı itibar kazandırır. Halkın önceliklerine uyan projeler daha etkilidir. Belediyeyi kazandığında o ilin bütçesiyle belediye projeleri, Cumhurbaşkanı olduğunda devlet bütçesiyle büyük yatırımlar yaparsın."],
  ["Seçimler", "Cumhurbaşkanlığı ve milletvekili seçimi Mayıs 2028, yerel seçim Mart 2029; sonra beş yılda bir. Cumhurbaşkanlığında ilk turda %50'yi geçen kazanır, geçemezse en yüksek iki aday ikinci tura kalır. Aday gösterebilmek için Meclis grubu (20 vekil), son seçimde %5 ya da 100.000 imza gerekir. Vekiller her ilde D'Hondt yöntemiyle dağıtılır; %7 barajı tek başına ya da ittifak toplamıyla aşılır."],
  ["Erken seçim ve görev süresi", "Cumhurbaşkanı iki dönem görev yapabilir. İkinci dönemindeyken Meclis 360 oyla erken seçim kararı alırsa yeniden aday olabilir. 20 vekilin varsa Meclis sekmesinden erken seçim önergesi verebilirsin."],
  ["Seçmen grupları ve tutumlar", "Seçmenler sekiz gruptan oluşur: muhafazakârlar, milliyetçiler, laikler, Kürt seçmenler, gençler, emekliler, ücretliler, esnaf ve çiftçiler. Anket sekmesindeki tutumların bazı grupları yaklaştırır, bazılarını uzaklaştırır. Sık fikir değiştirmek güveni sarsar."],
  ["Rakipler ve ittifaklar", "Rakip partiler her ay bir seçmen grubunu hedefler ve bir rakibe yüklenir. Seçim yaklaşınca küçük partiler ittifak arar, iktidar vaat paketleri açıklar; düşüşteki partilerden milletvekilleri ve belediye başkanları yükselen partilere geçebilir."],
  ["Para", "Tutarlar gerçek Türk lirasıyla ve enflasyonla birlikte büyür. Barajı geçen ya da %3'ü aşan partiler, son genel seçimdeki oyları oranında her ocak Hazine yardımı alır; genel seçim yılında üç, yerel seçim yılında iki katı. Aidat ve bağışlar da kasaya girer; teşkilat, personel ve kampanyalar para ister."],
  ["Meclis", "20 vekille kanun teklifi verebilir, partileri ikna edip oylamaya sunabilirsin. İttifak ve koalisyonlar da Meclis sekmesinde."],
  ["Dünya", "Harita tektir: Türkiye haritasında tüm Türkiye'den daha da uzaklaşınca (ya da dünya düğmesine basınca) dünya haritasına çıkarsın; dünyada Türkiye'ye yaklaşınca ya da bir ile dokununca il haritasına inersin. Dünya sekmesi de dünya haritasını açar. Yurt dışında yaklaşık 3,4 milyon kayıtlı seçmen var; oyları genel seçimde ulusal toplama eklenir, sandalye hesabında illere dağıtılır. Gurbetçilerin yoğun olduğu ülkelerde miting yapabilir ya da kalıcı temsilcilik açabilirsin. Cumhurbaşkanıysan resmî ziyaret, ticaret anlaşması ve sert açıklamayla ülkelerle ilişkileri yönetirsin; iyi ilişkiler ve anlaşmalar büyümeye katkı yapar. Haritada ilişkiler, gurbetçi seçmen ve bloklar (AB, NATO, Türk Devletleri Teşkilatı, Körfez, BRICS) görünümleri var."],
  ["Parti yönetimi", "Parti sekmesindeki kadrolar eylemlerini güçlendirir. Seçim yenilgileri ve küskün kadrolar parti içi huzuru bozar; huzur çok düşerse olağanüstü kurultay toplanır."],
];
const HELP_NOTE = "Gerçek partiler ve genel başkanları oyunda yer alır; gündem olayları, sözler ve sonuçlar kurgusaldır.";
function helpHTML() {
  const sec = (t, body, open) => `<details class="hp"${open ? " open" : ""}><summary>${t}</summary><div>${body}</div></details>`;
  return `<div class="modal-hero"><div class="mi">${icon("info", 34)}</div><div><small>SANDIK</small><h2>Nasıl oynanır?</h2></div></div>
  <div class="modal-body help-body">
  ${HELP_SECTIONS.map(([t, b], i) => sec(t, b, i === 0)).join("")}
  <p class="muted help-note">${HELP_NOTE}</p>
  </div><div class="modal-foot"><button class="btn primary" data-close>Anladım</button></div>`;
}
function openHelp() { openModal(helpHTML(), (root) => root.querySelector("[data-close]").addEventListener("click", closeModal)); }

/* ---------- Modal ve bildirim ---------- */
function openModal(html, bind, closable = true) {
  $("#modal-root").innerHTML = "";
  const back = document.createElement("div");
  back.className = "modal-back";
  if (closable) back.dataset.closable = "1";
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  if (closable) back.addEventListener("click", (e) => { if (e.target === back) closeModal(); });
  $("#modal-root").appendChild(back);
  if (bind) bind(back.querySelector(".modal"));
  const f = back.querySelector("button"); if (f) f.focus({ preventScroll: true });
}
/* pencere kapanırken kısa bir çıkış animasyonu; yenisi açılırsa eskisi anında gider */
function closeModal() {
  const r = $("#modal-root"), b = r.querySelector(".modal-back:not(.closing)");
  r.querySelectorAll(".modal-back.closing").forEach((x) => x.remove());
  if (!b || fxReduced()) { r.innerHTML = ""; return; }
  b.classList.add("closing"); b.removeAttribute("data-closable");
  setTimeout(() => b.remove(), 180);
}
function toast(msg, kind = "") {
  const t = document.createElement("div");
  t.className = "toast " + kind;
  t.innerHTML = `${icon(kind === "bad" ? "info" : "check", 20)}<span>${esc(msg)}</span>`;
  const root = $("#toasts");
  root.appendChild(t);
  while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => t.remove(), 3400);
}
function showScreen(id) {
  const prev = document.querySelector(".screen:not(.hidden)");
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("hidden", s.id !== id));
  if (prev && prev.id !== id) screenEnter(id);
  /* parti renkli vurgular yalnız oyun ekranında; açılış ve seçim gecesi kendi renginde kalır */
  document.documentElement.classList.toggle("pt", id === "scr-game");
}
