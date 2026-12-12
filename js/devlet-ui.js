/* SANDIK — Devlet modu arayüzü.
   Oyun ekranı Seçim moduyla aynıdır (üst çubuk, harita, panel, zaman); sekmeler, harita katmanları ve pencereler
   bu modun kendisidir. Haritada bir birliğe dokun, sonra bir bölgeye dokun: birlik oraya yürür. */

const DV_TABS = [["bolge", "Bölge", "map"], ["ordu", "Ordu", "shield"], ["savas", "Savaş", "swords"], ["ulke", "Ülke", "flag"], ["dunya", "Dünya", "globe"], ["haber", "Haber", "news"]];
const SECIM_TABS = TABS.slice();
const DV_MODES = [["siyasi", "Siyasi"], ["arazi", "Arazi"], ["kalkinma", "Kalkınma"], ["iliski", "İlişkiler"]];
const DV_HALF = new Set(["bolge", "ordu", "savas", "dunya"]);
const DV_FEAT = ["TUR", "USA", "CHN", "RUS", "DEU", "FRA", "GBR", "IND", "JPN", "BRA", "IRN", "EGY"];
const dvToast = (m, k) => toast(m, k);

/* ---------- mod geçişi ---------- */
function dvSetTabs(on) {
  TABS.splice(0, TABS.length, ...(on ? DV_TABS : SECIM_TABS));
  const t = $("#tabs"); if (t) t.innerHTML = TABS.map(([k, n, ic]) => `<button data-tab="${k}">${icon(ic, 20)}<span>${n}</span></button>`).join("");
  const scr = $("#scr-game"); if (scr) { if (on) scr.dataset.mode = "devlet"; else delete scr.dataset.mode; }
}
/* Seçim oyunu başlarken: Devlet katmanları temizlenir */
function dvLeave() {
  const scr = $("#scr-game"); if (!scr || scr.dataset.mode !== "devlet") return;
  dvSetTabs(false);
  if (UI.wmap) { for (const n of ["dvo", "dvs", "dvp", "dvu"]) { const g = UI.wmap.layer(n); if (g) g.innerHTML = ""; } UI.wmap.forceRegions([]); }
  DV.sel = -1; DV.selU = null;
  const mb = document.getElementById("dvMoveBar"); if (mb) mb.hidden = true;
  if (typeof buildModeList === "function") buildModeList();
}
function dvTheme() {
  const c = S.color, st = document.documentElement.style;
  st.setProperty("--party", c); st.setProperty("--party-ink", readableOn(c));
  const ad = accentFor(c, true), al = accentFor(c, false);
  st.setProperty("--acc-d", ad); st.setProperty("--acc-d-ink", readableOn(ad));
  st.setProperty("--acc-l", al); st.setProperty("--acc-l-ink", readableOn(al));
}
function dvStartUI() {
  dvNeed(() => {
    DV.byOwner = null; DV.bat = {}; DV.selU = null; DV.sel = -1; DV.mapMode = "siyasi"; DV.last = {};
    DV.nbSet = new Set(dvNeighbors(S.me));
    DV.cf = clamp(dvGdpOf(S.me) / 1400, 0.02, 25);
    closeModal();
    dvSetTabs(true);
    dvTheme();
    document.documentElement.classList.remove("el-season");
    showScreen("scr-game");
    document.documentElement.classList.add("pt");
    if (!UI.bound) bindGameUI();
    if (!UI.hudRO && window.ResizeObserver) {
      const hud = $("#scr-game .hud"), scr = $("#scr-game");
      UI.hudRO = new ResizeObserver(() => { if (hud.offsetHeight) scr.style.setProperty("--hud-h", hud.offsetHeight + "px"); if (UI.sheet === "full") syncSheetFull(); });
      window.addEventListener("resize", () => { if (UI.sheet === "full") syncSheetFull(); });
      UI.hudRO.observe(hud);
    }
    UI.lv = "world";
    const scr = $("#scr-game"); scr.dataset.world = "on"; delete scr.dataset.mx; UI.mx = false;
    ensureWmap(); $("#wmap").hidden = false;
    buildModeList();
    timeReset();
    UI.tab = "bolge"; UI.wsel = null; UI.wreg = null; setSheet("half"); setBook(false);
    UI.wmap.select(null); UI.wmap.selectRegion(null, -1);
    dvForce();
    dvFocusHome(true);
    dvRenderAll();
    if (S.offer) setTimeout(dvShowOffer, 600);
  });
}
/* bölgeleri her yakınlıkta görünen ülkeler: oyuncu, komşuları, savaştıkları ve kukla hükümetler */
function dvForce() {
  if (!UI.wmap) return;
  const set = new Set([S.me, ...dvNeighbors(S.me)]);
  for (const c of dvEnemies(S.me)) set.add(c);
  for (const c in S.sub) if (S.sub[c] === S.me) { set.add(c); dvNeighbors(c).forEach((x) => set.add(x)); }
  for (const k in S.own) set.add(DVK.cof[+k]);
  DV.known = set;
  UI.wmap.forceRegions([...set].filter((c) => typeof bolgeIdx === "function" && bolgeIdx(c)));
  for (const c of set) if (bolgeIdx(c) && !BOLGE[c]) bolgeLoad(c, dvBolgeLoaded);
}
let dvBolT = 0;
function dvBolgeLoaded() { clearTimeout(dvBolT); dvBolT = setTimeout(() => { if (dvOn()) { dvDrawOwn(); dvDrawSel(); } }, 80); }
function dvFocusHome(instant) {
  const L = dvOwned(S.me); if (!L.length || !UI.wmap) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of L) { x0 = Math.min(x0, DVK.x[p]); x1 = Math.max(x1, DVK.x[p]); y0 = Math.min(y0, DVK.y[p]); y1 = Math.max(y1, DVK.y[p]); }
  const G = WORLD_GEO, vw = UI.wmap.visW(), k = clamp(Math.min(vw / (Math.max(x1 - x0, 6) * 2.4), G.h / (Math.max(y1 - y0, 4) * 2.6)), 1.4, 10);
  const v = { k, x: G.w / 2 - ((x0 + x1) / 2) * k, y: G.h / 2 - ((y0 + y1) / 2) * k };
  if (instant) UI.wmap.setView(v); else UI.wmap.flyTo(v, 700);
}

/* ---------- yeni oyun ve devam ---------- */
function openModeChoice() {
  openModal(`<div class="modal-hero"><div class="mi">${icon("flag", 34)}</div><div><small>Yeni oyun</small><h2>Oyun türünü seç</h2></div></div>
  <div class="modal-body"><div class="dv-modes">
    <button class="dv-mode" data-g="secim"><span class="dm-ic">${icon("ballot", 30)}</span><span class="dm-t"><b>Seçim</b><small>Gerçek bir partinin başına geç ya da kendi partini kur; 81 ilde kampanya yap, seçim kazan.</small></span></button>
    <button class="dv-mode" data-g="devlet"><span class="dm-ic">${icon("swords", 30)}</span><span class="dm-t"><b>Devlet</b><small>Dünyadaki herhangi bir ülkenin başına geç: bölgeler, ordu, savaş ve barış masası. Liderler kurgusaldır.</small></span></button>
  </div></div><div class="modal-foot"><button class="btn" data-close>Vazgeç</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { SFX.click(); closeModal(); if (b.dataset.g === "devlet") dvNewFlow(); else newGameFlow(); }));
  });
}
function dvNewFlow() {
  newCreator();
  CR.game = "devlet";
  CR.dv = { cid: "TUR", gov: "demokrasi", color: DV_COLORS[0], q: "" };
  CR.party.color = CR.dv.color; CR.party.c2 = "#f2efe8";
  CR.leader.age = 52; CR.leader.look.age = 52;
  showScreen("scr-create");
  if (!openCreator.bound) bindCreator();
  renderCreator();
}
function dvContinue() {
  dvNeed(() => {
    const d = dvReadSave();
    if (!d) { toast("Kayıt bulunamadı.", "bad"); return; }
    S = dvUnpack(d);
    dvStartUI();
  });
}
function dvStartNew() {
  const L = CR.leader;
  const o = { cid: CR.dv.cid, gov: CR.dv.gov, color: CR.dv.color, leader: { name: (L.name || "").trim() || "Lider", gender: L.gender, age: L.age, look: { ...L.look, gender: L.gender, age: L.age } } };
  dvNeed(() => {
    S = dvNewState(o);
    dvSetup();
    dvSave();
    dvStartUI();
    setTimeout(dvWelcome, 700);
  });
}

/* ---------- oluşturucu adımları ---------- */
const DV_CR_STEPS = [["ulke", "Ülke", dvCrUlke], ["lider", "Lider", dvCrLider], ["gorunum", "Görünüm", crGorunum], ["yonetim", "Yönetim", dvCrYonetim]];
function dvCrDiff(cid) {
  const g = wGeo(cid); if (!g) return "";
  const me = dvCS(cid).mil * dvCS(cid).q;
  return me >= 900 ? "Büyük güç" : me >= 250 ? "Bölgesel güç" : me >= 60 ? "Orta ölçekli" : "Küçük devlet";
}
function dvCrCard(cid, on) {
  const C = dvCS(cid);
  return `<button class="dv-cc${on ? " on" : ""}" data-k="dvc" data-v="${cid}">${flagSVG(cid, 22, "dv-ccf")}<span><b>${esc(wName(cid))}</b><small>${dvMoney(C.gdp)}</small></span></button>`;
}
function dvCrResults() {
  const box = $("#dvcr-res"); if (!box) return;
  const norm = (t) => t.toLocaleLowerCase("tr").replace(/[çğıöşüâî]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i" }[c]));
  const q = norm((CR.dv.q || "").trim());
  const list = q ? WORLD_GEO.countries.filter((c) => !DV_PARENT[c.id] && c.pop > 0 && norm(c.n).includes(q)).sort((a, b) => b.pop - a.pop).slice(0, 8).map((c) => c.id) : DV_FEAT;
  box.innerHTML = list.length ? list.map((c) => dvCrCard(c, c === CR.dv.cid)).join("") : `<p class="muted" style="margin:4px 0">Sonuç yok</p>`;
}
function dvCrUlke() {
  const c = CR.dv.cid, C = dvCS(c), ix = typeof bolgeIdx === "function" ? bolgeIdx(c) : null, nreg = c === "TUR" ? 81 : ix ? ix[0] : 1;
  return `<div class="field"><label for="dvq">Ülke ara</label><input class="inp" id="dvq" data-in="dvq" value="${esc(CR.dv.q || "")}" placeholder="Örneğin: Japonya" autocomplete="off"></div>
  <div class="dv-cc-grid" id="dvcr-res"></div>
  <div class="dv-cr-sel card"><div class="dv-cr-h">${flagSVG(c, 34, "dv-crf")}<div><small class="muted">${c === "TUR" ? "Önerilen · " : ""}${esc(dvCrDiff(c))}</small><h3>${esc(wName(c))}</h3></div></div>
    <div class="w-reg-st dv-st4"><div><b class="num">${nfTR1.format(C.pop / 1e6)}</b><small>milyon nüfus</small></div><div><b class="num">${dvMoney(C.gdp)}</b><small>GSYİH</small></div><div><b class="num">${dvK(C.mil)}</b><small>muvazzaf asker</small></div><div><b class="num">${nreg}</b><small>bölge</small></div></div></div>
  <p class="muted" style="font-size:13.5px;margin:6px 0 0">Bütün ülkeler oynanabilir. Diğer ülkeler oyunda kurumsal adlarıyla (örneğin "Yunanistan Hükümeti") anılır; liderler kurgusaldır.</p>`;
}
function dvCrLider() {
  const L = CR.leader;
  return `
  <div class="field"><label for="lnameIn">Devlet başkanının adı</label><div style="display:flex;gap:8px"><input class="inp" id="lnameIn" data-in="lname" value="${esc(L.name)}" maxlength="32" autocomplete="off"><button class="iconbtn" data-k="lname" title="Rastgele isim">${icon("dice")}</button></div></div>
  <div class="row2">
    <div class="field"><span class="lab">Cinsiyet</span>${chipRow("gender", [["e", "Erkek"], ["k", "Kadın"]], L.gender)}</div>
    <div class="field"><label for="ageIn">Yaş: <span id="ageVal">${L.age}</span></label><input type="range" id="ageIn" data-in="age" min="35" max="78" value="${L.age}"></div>
  </div>
  <p class="muted" style="font-size:14px">Bu oyunda yalnız sen ve kabinen kurgusal kişilersiniz; diğer ülkeler kurumsal adlarıyla (hükümet) yer alır.</p>`;
}
function dvCrYonetim() {
  const D = CR.dv, old = dvReadSave();
  return `<div class="field"><span class="lab">Yönetim biçimi</span><div class="choices">${Object.entries(DV_GOV).map(([k, g]) => `<button class="choice ${D.gov === k ? "on" : ""}" data-k="dvgov" data-v="${k}"><b>${g.n}</b><small>${g.d}</small></button>`).join("")}</div></div>
  <div class="field"><span class="lab">Harita rengin</span><div class="swatches">${DV_COLORS.map((c) => `<button class="sw ${D.color === c ? "on" : ""}" style="background:${c}" data-k="dvcol" data-v="${c}" aria-label="Renk ${c}"></button>`).join("")}</div></div>
  <div class="card dv-cr-sum"><p style="margin:0"><b>${esc(CR.leader.name || "Lider")}</b>, 1 ${MONTHS[DV_START.m]} ${DV_START.y} tarihinde ${esc(wName(D.cid))} devlet başkanı olarak göreve başlar.</p>${old ? `<p class="muted" style="margin:6px 0 0;font-size:13.5px">Önceki Devlet kaydının (${esc(wName(old.me))}, ${fmtDate(old.date.y, old.date.m)}) üzerine yazılır.</p>` : ""}</div>`;
}
function dvCrPreview() {
  const c = CR.dv.cid, L = CR.leader;
  document.documentElement.style.setProperty("--party", CR.dv.color);
  $("#cr-flag").innerHTML = `<div class="dv-crflag">${flagSVG(c, 300)}</div>`;
  $("#cr-portrait").innerHTML = renderAvatar({ ...L.look, gender: L.gender, age: L.age }, { w: 400, h: 460 });
  $("#cr-plate").innerHTML = `${flagSVG(c, 30, "dv-plf")}<div><b>${esc(L.name || "Lider")}</b><small>${esc(wName(c))} · Devlet başkanı</small></div>`;
}
/* oluşturucunun tıklamaları (Devlet adımları) */
function dvCrClick(k, v) {
  const D = CR.dv; if (!D) return false;
  if (k === "dvc") { D.cid = v; return true; }
  if (k === "dvgov") { D.gov = v; return true; }
  if (k === "dvcol") { D.color = v; CR.party.color = v; return true; }
  return false;
}

/* ---------- çizim: hepsi ---------- */
function dvRenderAll() { dvRenderHUD(); dvRenderMap(); dvRenderPanel(); dvRenderTurnbar(); }
function dvSet(el, html, key) { if (!el) return; if (DV.last[key] === html) return; DV.last[key] = html; el.innerHTML = html; }

/* ---------- üst çubuk ---------- */
function dvArmyK() { return S.units.filter((u) => u.o === S.me).reduce((t, u) => t + u.n, 0); }
function dvRenderHUD() {
  const L = S.leader, f = S.fin, war = dvWarsOf(S.me).length;
  const hp = `<div class="ava">${renderAvatar(L.look, { crop: "head", w: 44, h: 44, bg: S.color })}</div><div><b>${esc(wName(S.me))}</b><small>${esc(L.name)}</small></div>`;
  dvSet($("#hud-party"), hp, "hp");
  const st = `
    <div class="stat s-date" title="Tarih">${icon("calendar", 18)}<div><div class="v">${fmtDay()}</div><div class="l">${war ? `<span class="down">Savaşta</span>` : "Barış"}</div></div></div>
    <div class="stat s-money" title="Hazine">${icon("coin", 18)}<div><div class="v">${dvMoney(S.money)}</div><div class="l">${f ? `<span class="${f.net >= 0 ? "up" : "down"} d">${dvMoney(f.net, true)}</span> aylık` : "Hazine"}</div></div></div>
    <div class="stat s-army" title="Ordu">${icon("shield", 18)}<div><div class="v">${dvK(dvArmyK())}</div><div class="l">${S.units.filter((u) => u.o === S.me).length} birlik</div></div></div>
    <div class="stat s-mp" title="İnsan gücü">${icon("users", 18)}<div><div class="v">${dvK(S.mp)}</div><div class="l">insan gücü</div></div></div>
    <div class="stat s-stab" title="İstikrar">${icon("scale", 18)}<div><div class="v">${Math.round(S.stab)}</div><div class="l">istikrar</div></div></div>
    ${war || S.ww > 1 ? `<div class="stat s-ww" title="Savaş yorgunluğu">${icon("flame", 18)}<div><div class="v">${Math.round(S.ww)}</div><div class="l">yorgunluk</div></div></div>` : ""}`;
  dvSet($("#hud-stats"), st, "hs");
}
function dvRenderTurnbar() {
  const f = S.fin, w = dvWarsOf(S.me);
  dvSet($("#tbInfo"), `<div class="tb-l1"><b id="tbDate">${fmtDay()}</b><span id="tbState" class="tb-st"></span></div><div class="tb-l2"><span class="tb-ap">${f ? `Aylık ${dvMoney(f.net, true)}` : "Hazine " + dvMoney(S.money)}</span><span class="tb-next ${w.length ? "hot" : ""}">${w.length ? `${w.length} savaş` : "Barış"}</span></div>`, "tb");
  timeSync();
}

/* ---------- harita ---------- */
const dvFillOwner = (c) => { const cp = DVK.capOf[c]; return cp !== undefined ? dvOwner(cp) : DVK.base[DVK.off[c]]; };
function dvRelCol(c) { if (c === S.me) return S.color; if (S.sub[c] === S.me) return mix(S.color, "#f3ead6", 0.48); if (dvAtWar(S.me, c)) return "#b8322c"; return wRelColor(dvRel(c)); }
function dvOwnFill(o) { return DV.mapMode === "iliski" ? dvRelCol(o) : dvColor(o); }
function dvDevCol(v) { return mix("#efe3c6", "#2b6f8f", clamp((v - 5) / 85, 0, 1)); }
function dvProvModeFill(p) { return DV.mapMode === "arazi" ? dvTer(p).c : dvDevCol(dvDevNow(p)); }
function dvRenderMap() {
  const wm = UI.wmap; if (!wm) return;
  const fills = {}, mode = DV.mapMode, geoMode = mode === "arazi" || mode === "kalkinma";
  for (const g of WORLD_GEO.countries) {
    const c = g.id;
    if (geoMode) fills[c] = DV.known && DV.known.has(DV_PARENT[c] || c) && !bolgeIdx(c) && c !== "TUR" && DVK.off[c] !== undefined ? dvProvModeFill(DVK.off[c]) : "#d9d0bb";
    else fills[c] = DVK.off[c] !== undefined ? dvOwnFill(dvFillOwner(c)) : "#d9d0bb";
  }
  wm.setMode("dv-" + mode);
  wm.setFills(fills);
  const pf = {};
  for (let pl = 1; pl <= 81; pl++) { const p = dvTrP(pl); pf[pl] = geoMode ? dvProvModeFill(p) : dvOwnFill(dvOwner(p)); }
  wm.setProvFills(pf);
  wm.setMarkers([]);
  dvDrawOwn(); dvDrawUnits(); dvDrawSel(); dvLegend();
  document.querySelectorAll("#mapmodes [data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === mode));
  const cur = document.querySelector("#mapmodes .mm-cur span"); if (cur) cur.textContent = (DV_MODES.find((m) => m[0] === mode) || DV_MODES[0])[1];
}
const DV_TRD = {};
function dvPathD(p) {
  const c = DVK.cof[p];
  if (c === "TUR") {
    if (!DV_TRD.ok) { for (const q of WORLD_GEO.tr.provs) DV_TRD[q.id] = q.d; DV_TRD.ok = true; }
    return DV_TRD[p - DVK.off.TUR + 1] || null;
  }
  if (typeof bolgeIdx === "function" && bolgeIdx(c)) {
    const B = BOLGE[c];
    if (!B) { bolgeLoad(c, dvBolgeLoaded); return null; }
    return (B.r[p - DVK.off[c]] || [])[4] || null;
  }
  const g = wGeo(c); return (g && g.d) || null;
}
function dvDrawOwn() {
  const wm = UI.wmap; if (!wm) return;
  DV.ownDirty = false;
  const g = wm.layer("dvo"); if (!g) return;
  const mode = DV.mapMode, pats = new Set();
  let out = "";
  if (mode === "arazi" || mode === "kalkinma") {
    for (const c of DV.known || []) {
      if (c === "TUR" || DVK.off[c] === undefined || !bolgeIdx(c)) continue;
      for (let i = 0; i < DVK.cnt[c]; i++) { const p = DVK.off[c] + i, d = dvPathD(p); if (d) out += `<path class="dvo-p" d="${d}" fill="${dvProvModeFill(p)}"/>`; }
    }
  } else {
    const cs = new Set(); for (const k in S.own) cs.add(DVK.cof[+k]);
    for (const c of cs) {
      if (c === "TUR") continue;
      const fo = dvFillOwner(c);
      for (let i = 0; i < DVK.cnt[c]; i++) { const p = DVK.off[c] + i, o = dvOwner(p); if (o === fo) continue; const d = dvPathD(p); if (d) out += `<path class="dvo-p" d="${d}" fill="${dvOwnFill(o)}"/>`; }
    }
  }
  for (const k in S.ctl) {
    const p = +k, c = S.ctl[k], d = dvPathD(p); if (!d) continue;
    pats.add(c);
    out += `<path class="dvo-h" d="${d}" fill="url(#dvh${c})"/>`;
  }
  const defs = [...pats].map((c) => `<pattern id="dvh${c}" width="1.3" height="1.3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".62" height="1.3" fill="${dvColor(c)}"/></pattern>`).join("");
  g.innerHTML = `<defs>${defs}</defs>${out}`;
}
/* birliklerin ekrandaki yeri: yürürken iki bölge arasında */
function dvUnitXY(u) {
  const x = DVK.x[u.p], y = DVK.y[u.p];
  if (!u.path.length || !u.need) return [x, y];
  const q = u.path[0], f = clamp(u.t / u.need, 0, 1) * 0.92;
  return [x + (DVK.x[q] - x) * f, y + (DVK.y[q] - y) * f];
}
const dvNum = (n) => (n >= 10 ? fmtInt(n) : nfTR1.format(Math.max(0, n)));
function dvDrawUnits() {
  const wm = UI.wmap; if (!wm) return;
  const g = wm.layer("dvu"), gp = wm.layer("dvp"); if (!g || !gp) return;
  const groups = new Map();
  for (const u of S.units) {
    const [x, y] = dvUnitXY(u), key = u.path.length && u.t ? `m${u.id}` : `p${u.p}`;
    let G = groups.get(key); if (!G) groups.set(key, (G = { x, y, us: [] }));
    G.us.push(u);
  }
  let out = "", paths = "";
  for (const [, G] of groups) {
    G.us.sort((a, b) => (a.o === S.me ? -1 : 1) - (b.o === S.me ? -1 : 1) || b.n - a.n);
    G.us.forEach((u, i) => {
      const me = u.o === S.me, sel = DV.selU === u.id, col = me ? S.color : dvColor(u.o), ink = readableOn(col);
      const cls = `dvu${me ? " me" : dvAtWar(S.me, u.o) ? " foe" : ""}${sel ? " dvu-on" : ""}${u.rt > 0 ? " rt" : ""}`;
      out += `<g class="${cls}" data-u="${u.id}" transform="translate(${G.x.toFixed(2)} ${G.y.toFixed(2)})"><g class="dvu-s"><g transform="translate(0 ${(-i * 21).toFixed(0)})"><rect class="dvu-hit" x="-24" y="-14" width="48" height="28" rx="6"/><rect class="dvu-b" x="-19" y="-10" width="38" height="20" rx="4" fill="${col}"/><rect class="dvu-t" x="-19" y="-10" width="9" height="20" rx="4" fill="${shade(col, -0.32)}"/><text class="dvu-n" x="5" y="4.3" fill="${ink}">${dvNum(u.n)}</text><rect class="dvu-m" x="-8" y="6" width="${(25 * clamp(u.mor, 0, 1)).toFixed(1)}" height="2.2" rx="1"/></g></g></g>`;
      if (u.path.length && (me || sel)) {
        let d = `M${G.x.toFixed(2)} ${G.y.toFixed(2)}`;
        for (const q of u.path) d += `L${DVK.x[q]} ${DVK.y[q]}`;
        const e = u.path[u.path.length - 1];
        paths += `<path class="dvp-l${me ? " me" : ""}" d="${d}"/><g transform="translate(${DVK.x[e]} ${DVK.y[e]})"><circle class="dvu-s dvp-e${me ? " me" : ""}" r="4.5"/></g>`;
      }
    });
  }
  // muharebe ve işgal
  for (const k in DV.bat) { const p = +k; out += `<g class="dvb" transform="translate(${DVK.x[p]} ${DVK.y[p]})"><g class="dvu-s"><g transform="translate(0 -30)"><circle r="11" class="dvb-c"/><path class="dvb-i" d="${ICONS.swords}" transform="translate(-8 -8) scale(.68)"/></g></g></g>`; }
  for (const k in S.sg) {
    const p = +k, s = S.sg[k], f = clamp(s.d / Math.max(1, s.n), 0, 1), mine = dvAllied(s.c, S.me);
    out += `<g class="dvsg${mine ? " me" : ""}" transform="translate(${DVK.x[p]} ${DVK.y[p]})"><g class="dvu-s"><g transform="translate(0 16)"><rect class="dvsg-b" x="-17" y="-3" width="34" height="6" rx="3"/><rect class="dvsg-f" x="-16" y="-2" width="${(32 * f).toFixed(1)}" height="4" rx="2"/></g></g></g>`;
  }
  if (DV.ghost) paths += DV.ghost;
  g.innerHTML = out; gp.innerHTML = paths;
  // hareket kipi: seçili birlik varken diğer rozetler dokunuşu alttaki bölgeye geçirir
  g.classList.toggle("mv", !!DV.selU);
  dvMoveBar();
}
/* yatay telefonda açık kitap haritayı kapatır: seçili birlik haritanın altında bir şeritle gösterilir */
function dvMoveBar() {
  const st = document.querySelector("#scr-game .stage"); if (!st) return;
  let bar = document.getElementById("dvMoveBar");
  const u = DV.selU && typeof S !== "undefined" && S && S.units ? dvUnit(DV.selU) : null, show = !!(u && dvOn() && bookMode() && !UI.book);
  if (!show) { if (bar) bar.hidden = true; return; }
  if (!bar) {
    bar = document.createElement("div"); bar.id = "dvMoveBar"; bar.className = "dv-mvbar"; st.append(bar);
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mb]"); if (!b) return;
      SFX.click();
      if (b.dataset.mb === "x") { DV.selU = null; DV.ghost = ""; dvDrawUnits(); dvRenderPanel(); return; }
      UI.tab = "ordu"; setBook(true); dvRenderPanel();
    });
  }
  bar.hidden = false;
  bar.innerHTML = `<span class="mb-ic" style="background:${S.color};color:${readableOn(S.color)}">${icon("shield", 16)}</span><span class="mb-t"><b>${esc(u.nm)}</b><small>${u.path.length ? `${esc(dvPName(u.path[u.path.length - 1]))} yönünde · ` : ""}hedef bölgeye dokun</small></span><button class="btn small" data-mb="d">Ayrıntı</button><button class="iconbtn" data-mb="x" aria-label="Birlik seçimini kaldır">${icon("close", 16)}</button>`;
}
function dvDrawSel() {
  const wm = UI.wmap; if (!wm) return;
  const g = wm.layer("dvs"); if (!g) return;
  const d = DV.sel >= 0 ? dvPathD(DV.sel) : null;
  g.innerHTML = d ? `<path class="dvs-p" d="${d}"/>` : "";
}
function dvLegend() {
  const el = $("#legend"); if (!el) return;
  const m = DV.mapMode;
  let h;
  if (m === "arazi") h = `<div class="lg-t">Arazi</div><div class="lg-items">${Object.values(DV_TER).map((t) => `<span><i style="background:${t.c}"></i>${t.n}</span>`).join("")}</div>`;
  else if (m === "kalkinma") h = `<div class="lg-t">Kalkınma</div><div class="ramp" style="background:linear-gradient(90deg,${dvDevCol(5)},${dvDevCol(90)})"></div><div class="ramp-l"><span>Düşük</span><span>Yüksek</span></div>`;
  else if (m === "iliski") h = `<div class="lg-t">İlişkiler</div><div class="ramp" style="background:linear-gradient(90deg,#d63c3c,#e6dfcf,#159a63)"></div><div class="ramp-l"><span>Düşmanca</span><span>Dost</span></div>`;
  else {
    const en = [...dvEnemies(S.me)];
    h = `<div class="lg-t">Siyasi harita</div><div class="lg-items"><span><i style="background:${S.color}"></i>${esc(wName(S.me))}</span>${en.slice(0, 3).map((c) => `<span><i style="background:${dvColor(c)}"></i>${esc(wName(c))}</span>`).join("")}<span><i class="lg-h" style="--c:${S.color}"></i>İşgal</span></div>`;
  }
  dvSet(el, h, "lg");
}
function dvSetMapMode(m) { DV.mapMode = m; SFX.click(); dvRenderMap(); }

/* ---------- harita etkileşimi ---------- */
function dvProvAt(cid, pid, rid) {
  if (!cid) return -1;
  if (cid === "TUR" && pid) return dvTrP(pid);
  if (DVK.off[cid] === undefined) return -1;
  if (rid >= 0) return DVK.off[cid] + rid;
  if (DVK.cnt[cid] === 1) return DVK.off[cid];
  return -1;
}
function dvMapSelect(cid, pid, rid, unit) {
  if (unit) {
    const u = dvUnit(unit); if (!u) return;
    if (u.o === S.me) {
      // seçili birlik varken başka bir kendi birliğine dokunmak seçimi değiştirir
      DV.selU = DV.selU === u.id ? null : u.id; DV.ghost = "";
      if (DV.selU) { UI.tab = "ordu"; DV.sel = -1; }
      // yatay telefonda kitap haritayı örtmesin: hedef seçimi için harita açık kalır
      if (bookMode()) { if (UI.book) setBook(false); SFX.click(); dvRenderPanel(); dvDrawUnits(); dvDrawSel(); return; }
    } else if (DV.selU) { const m = dvUnit(DV.selU); if (m) { dvMoveTo(m, u.p); return; } }
    else { DV.sel = u.p; UI.tab = "bolge"; }
    SFX.click(); dvOpenSheet(); dvRenderPanel(); dvDrawUnits(); dvDrawSel();
    return;
  }
  const p = dvProvAt(cid, pid, rid);
  if (DV.selU && p >= 0) { const u = dvUnit(DV.selU); if (u) { dvMoveTo(u, p); return; } }
  if (p < 0) {
    if (cid) { UI.wsel = cid; UI.tab = "dunya"; DV.sel = -1; UI.wmap.select(cid); SFX.click(); dvOpenSheet(); dvRenderPanel(); dvDrawSel(); return; }
    DV.sel = -1; DV.selU = null; UI.wmap.select(null); dvDrawSel(); dvDrawUnits(); dvRenderPanel();
    if (sheetMode() && UI.sheet === "full") setSheet("half");
    return;
  }
  DV.sel = p; UI.tab = "bolge"; UI.wsel = DVK.cof[p] === S.me ? null : dvOwner(p);
  UI.wmap.select(null);
  SFX.click(); dvOpenSheet(); dvRenderPanel(); dvDrawSel();
}
function dvOpenSheet() { if (sheetMode() && UI.sheet === "full" && DV_HALF.has(UI.tab)) setSheet("half"); else openSheet(); }
function dvMoveTo(u, p) {
  DV.ghost = "";
  if (p === u.p) { u.path = []; u.t = 0; DV.selU = null; toast(`${u.nm} bulunduğu yerde bekliyor.`, "ok"); SFX.click(); dvDrawUnits(); dvRenderPanel(); return; }
  const r = dvOrder(u, p);
  // emir verilince seçim bırakılır: sıradaki birliğe doğrudan dokunulabilir
  if (r.ok) { DV.selU = null; toast(r.msg, "ok"); SFX.click(); if (typeof tutEvent === "function") tutEvent("dvmove"); }
  else { toast(r.msg, "bad"); SFX.bad(); }
  dvDrawUnits(); dvRenderPanel();
}
let dvHovP = -2;
function dvHover(cid, e, pid, rid) {
  const tip = $("#tip"); if (!tip || (e && e.pointerType && e.pointerType !== "mouse")) return;
  const ue = e && e.target && e.target.closest && e.target.closest("[data-u]");
  if (ue) {
    const u = dvUnit(+ue.dataset.u);
    if (u) { const key = "u" + u.id + ":" + Math.round(u.n) + ":" + u.path.length; if (tip.dataset.id !== key) { tip.innerHTML = dvUnitTip(u); tip.dataset.id = key; } tip.classList.remove("hidden"); placeTip(tip, e.clientX, e.clientY); }
    return;
  }
  const p = dvProvAt(cid, pid, rid);
  if (p < 0) { if (!cid) { tip.classList.add("hidden"); dvGhost(-1); return; } const key = "c" + cid; if (tip.dataset.id !== key) { tip.innerHTML = dvCountryTip(cid); tip.dataset.id = key; } tip.classList.remove("hidden"); placeTip(tip, e.clientX, e.clientY); dvGhost(-1); return; }
  const key = "p" + p + (DV.selU || "");
  if (tip.dataset.id !== key) { tip.innerHTML = dvProvTip(p); tip.dataset.id = key; }
  tip.classList.remove("hidden");
  placeTip(tip, e.clientX, e.clientY);
  dvGhost(p);
}
/* seçili birlik varken fareyle gezinilen bölgeye giden yol soluk çizilir */
function dvGhost(p) {
  if (p === dvHovP) return;
  dvHovP = p;
  const u = DV.selU && dvUnit(DV.selU);
  if (!u || p < 0 || p === u.p) { if (DV.ghost) { DV.ghost = ""; dvDrawUnits(); } return; }
  const path = dvPathTo(u.o, u.p, p);
  if (!path) { DV.ghost = `<g transform="translate(${DVK.x[p]} ${DVK.y[p]})"><path class="dvu-s dvp-x" d="M-5-5L5 5M5-5L-5 5"/></g>`; dvDrawUnits(); return; }
  let d = `M${DVK.x[u.p]} ${DVK.y[u.p]}`; for (const q of path) d += `L${DVK.x[q]} ${DVK.y[q]}`;
  DV.ghost = `<path class="dvp-l ghost" d="${d}"/>`;
  dvDrawUnits();
}
function dvProvTip(p) {
  const o = dvOwner(p), k = dvCtl(p), us = dvUnitsAt(p), u = DV.selU && dvUnit(DV.selU);
  let eta = "";
  if (u && p !== u.p) { const path = dvPathTo(u.o, u.p, p); eta = path ? `<div class="pc-notes"><div>${icon("arrowR", 12)} ${esc(u.nm)}: ${path.reduce((t, q, i) => t + dvStepDays(u.o, i ? path[i - 1] : u.p, q, dvIsSea(i ? path[i - 1] : u.p, q)), 0)} gün</div></div>` : `<div class="pc-notes"><div>Bu birlik oraya gidemez</div></div>`; }
  return `<div class="pc-h">${flagSVG(o, 26, "pc-fl")}<div><b>${esc(dvPName(p))}</b><small>${esc(wName(o))}${k !== o ? ` · ${esc(wName(k))} işgalinde` : ""} · ${dvTer(p).n}</small></div></div>${us.length ? `<div class="pc-notes"><div>${us.length} birlik · ${dvK(us.reduce((t, x) => t + x.n, 0))} asker</div></div>` : ""}${eta}`;
}
function dvCountryTip(c) { return `<div class="pc-h">${flagSVG(c, 26, "pc-fl")}<div><b>${esc(wName(c))}</b><small>${c === S.me ? "Senin ülken" : `İlişki: ${dvRelLabel(dvRel(c))}`}${dvAtWar(S.me, c) ? " · savaştasınız" : ""}</small></div></div>`; }
function dvUnitTip(u) { return `<div class="pc-h">${flagSVG(u.o, 26, "pc-fl")}<div><b>${esc(u.nm)}</b><small>${esc(wName(u.o))} · ${dvK(u.n)} asker · moral %${Math.round(u.mor * 100)}</small></div></div><div class="pc-notes"><div>${esc(dvUnitStatus(u))}</div></div>`; }

/* ---------- panel ---------- */
function dvRenderPanel() {
  document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === UI.tab));
  const st = $('#tabs [data-tab="savas"]'); if (st) st.classList.toggle("dot", dvWarsOf(S.me).length > 0);
  const el = $("#panel");
  const t = UI.tab;
  const html = t === "ordu" ? dvOrduHTML() : t === "savas" ? dvSavasHTML() : t === "ulke" ? dvUlkeHTML() : t === "dunya" ? dvDunyaHTML() : t === "haber" ? dvHaberHTML() : dvBolgeHTML();
  DV.panT = performance.now();
  if (DV.last.panel === html + t && el.childElementCount) return;
  DV.last.panel = html + t;
  el.innerHTML = html;
  mwBuild(el);
  if (bookMode()) { bookify(el); bookBarSync(); }
  mwAfter(el);
  renderTut();
  watchOffscreen(el);
}
/* gün içinde panel en çok saniyede bir yenilenir */
function dvPanelSoon() {
  const now = performance.now();
  if (now - (DV.panT || 0) >= 900) { dvRenderPanel(); return; }
  clearTimeout(DV.panQ); DV.panQ = setTimeout(() => { if (dvOn()) dvRenderPanel(); }, 900 - (now - DV.panT));
}
const dvBar = (v, max, col, cls = "") => `<span class="dv-bar ${cls}"><i style="width:${clamp((v / Math.max(1e-9, max)) * 100, 0, 100).toFixed(1)}%${col ? `;background:${col}` : ""}"></i></span>`;
function dvStat(v, l) { return `<div><b class="num">${v}</b><small>${l}</small></div>`; }
function dvUnitStatus(u) {
  if (dvEngaged(u)) return "Muharebede";
  if (u.rt > 0) return "Geri çekiliyor";
  if (u.path.length) return `${dvPName(u.path[u.path.length - 1])} yönüne yürüyor · ${dvEtaDays(u)} gün`;
  const s = S.sg[u.p]; if (s && dvAllied(s.c, u.o)) return `İşgal ediyor · %${Math.round((s.d / Math.max(1, s.n)) * 100)}`;
  return dvAllied(u.o, dvCtl(u.p)) ? "Bekliyor" : "Düşman topraklarında bekliyor";
}

/* --- Bölge --- */
function dvBolgeHTML() {
  const p = DV.sel;
  if (p < 0) return dvHomeHTML();
  const o = dvOwner(p), k = dvCtl(p), mine = o === S.me, T = dvTer(p), us = dvUnitsAt(p);
  const typ = (() => { const c = DVK.cof[p]; if (c === "TUR") return "İl"; const B = BOLGE[c]; return B ? B.t[B.r[p - DVK.off[c]][1]] : DVK.cnt[c] === 1 ? "Ülke" : "Bölge"; })();
  const tax = mine ? dvTaxNow(p) : dvTax0(p), res = DVK.res[p] || [], un = dvUnrest(p);
  let h = `<div class="card dv-prov"><div class="w-reg-h"><span class="w-reg-ic">${flagSVG(o, 22) || icon("pin", 20)}</span><div><small class="muted">${esc(typ)} · ${esc(wName(o))}${DVK.isCap.has(p) && DVK.capOf[o] === p ? " · başkent" : ""}</small><h3 style="margin:0">${esc(dvPName(p))}</h3></div><button class="iconbtn" data-a="dvdesel" aria-label="Seçimi kaldır">${icon("close", 16)}</button></div>
    ${k !== o ? `<div class="dv-occ" style="--c:${dvColor(k)}">${icon("flag", 15)} ${esc(dvGovName(k))} denetiminde${S.sg[p] ? ` · geri alınıyor %${Math.round((S.sg[p].d / Math.max(1, S.sg[p].n)) * 100)}` : ""}</div>` : S.sg[p] ? `<div class="dv-occ" style="--c:${dvColor(S.sg[p].c)}">${icon("swords", 15)} İşgal ediliyor · %${Math.round((S.sg[p].d / Math.max(1, S.sg[p].n)) * 100)}</div>` : ""}
    <div class="w-reg-st dv-st4">${dvStat(DVK.pop[p] >= 1e6 ? nfTR1.format(DVK.pop[p] / 1e6) + " mn" : fmtInt(DVK.pop[p] / 1000) + " bin", "nüfus")}${dvStat(Math.round(dvDevNow(p)), "kalkınma")}${dvStat(dvMoney(tax), mine ? "aylık vergi" : "vergi değeri")}${dvStat(T.n, "arazi")}</div>
    ${res.length || un ? `<div class="dv-tags">${res.map((r) => (typeof resChip === "function" ? resChip(r, true) : "")).join("")}${un ? `<span class="chip dv-un">${icon("flame", 13)} Huzursuzluk ${Math.round(un)}</span>` : ""}</div>` : ""}
    <p class="muted dv-terr">Savunma ×${nfTR1.format(T.def * (dvHas(p, "kale") ? 1.4 : 1))} · yürüyüş ×${nfTR1.format(T.mv)}${dvBld(p).length ? ` · ${dvBld(p).map((b) => DV_BLD[b].n).join(", ")}` : ""}</p></div>`;
  if (us.length) h += `<div class="card"><h3>${icon("shield")} Burada ${us.length} birlik</h3><div class="dv-ugrid">${us.map(dvUnitRow).join("")}</div></div>`;
  if (mine && k === S.me) h += dvBuildCard(p);
  if (!mine) h += dvForeignProvCard(p);
  return h;
}
function dvHomeHTML() {
  const me = S.me, L = dvOwned(me), C = dvCS(me);
  const pop = dvPopOf(me), gdp = dvGdpOf(me), occ = L.filter((p) => dvCtl(p) !== me).length;
  let h = `<div class="card dv-home"><div class="w-dh">${flagSVG(me, 30, "w-dflag")}<div><h3 style="margin:0">${esc(wName(me))}</h3><small class="muted">${esc(S.leader.name)} · ${esc(DV_GOV[S.gov].n)}</small></div><button class="iconbtn" data-a="dvhome" aria-label="Ülkeme git">${icon("map", 18)}</button></div>
    <div class="w-reg-st dv-st4">${dvStat(L.length, "bölge")}${dvStat(nfTR1.format(pop / 1e6), "milyon nüfus")}${dvStat(dvMoney(gdp), "GSYİH")}${dvStat(dvK(dvArmyK()), "asker")}</div>
    ${occ ? `<div class="dv-occ" style="--c:#b8322c">${icon("flag", 15)} ${occ} bölgemiz işgal altında</div>` : ""}
    <p class="muted" style="margin:8px 0 0;font-size:13.5px">Haritada bir bölgeye dokun: bilgisi, binaları ve oradaki birlikler görünür. Bir birliğe dokunup başka bir bölgeye dokunursan birlik oraya yürür.</p></div>`;
  const wars = dvWarsOf(me);
  if (wars.length) h += `<div class="card"><h3>${icon("swords")} Süren savaşlar</h3>${wars.map(dvWarMini).join("")}</div>`;
  const q = S.bq.slice(0, 4);
  if (q.length || (S.rec || []).length) h += `<div class="card"><h3>${icon("crane")} Yapım ve eğitim</h3><div class="w-list">${q.map((x) => `<button class="w-row" data-a="dvsel" data-p="${x.p}"><b>${icon(DV_BLD[x.k].ic, 14)} ${DV_BLD[x.k].n}</b><small>${esc(dvPName(x.p))}</small><em class="num">${Math.ceil(x.d / 30)} ay</em></button>`).join("")}${(S.rec || []).map((r) => `<button class="w-row" data-a="dvsel" data-p="${r.p}"><b>${icon("users", 14)} ${esc(r.nm)}</b><small>${esc(dvPName(r.p))}</small><em class="num">${r.d} gün</em></button>`).join("")}</div></div>`;
  return h;
}
/* birlik kartı: ad, kısa durum, asker sayısı ve moral çubuğu (iki sütunlu ızgarada) */
function dvUnitShort(u) {
  if (dvEngaged(u)) return [icon("swords", 12), "Muharebede"];
  if (u.rt > 0) return [icon("arrowL", 12), "Geri çekiliyor"];
  if (u.path.length) return [icon("arrowR", 12), `${dvPName(u.path[u.path.length - 1])} · ${dvEtaDays(u)} g`];
  const s = S.sg[u.p]; if (s && dvAllied(s.c, u.o)) return [icon("flag", 12), `${dvPName(u.p)} · %${Math.round((s.d / Math.max(1, s.n)) * 100)}`];
  return [icon("pin", 12), dvPName(u.p)];
}
function dvUnitRow(u) {
  const me = u.o === S.me, [ic, st] = dvUnitShort(u);
  return `<button class="dv-uc${DV.selU === u.id ? " on" : ""}${me ? "" : " foe"}" data-a="dvu" data-u="${u.id}" style="--c:${me ? S.color : dvColor(u.o)}"><span class="dv-uc-n">${me ? "" : flagSVG(u.o, 12)}${esc(u.nm)}</span><b class="num">${dvNum(u.n)}</b><span class="dv-uc-s">${ic}<span>${esc(st)}</span></span>${dvBar(u.mor, 1, me ? "" : dvColor(u.o))}</button>`;
}
function dvBuildCard(p) {
  const rows = DV_BLD_ORDER.map((k) => {
    const B = DV_BLD[k], has = dvHas(p, k), q = S.bq.find((x) => x.p === p && x.k === k), c = B.cost(p);
    const right = has ? `<em class="dv-ok">${icon("check", 13)} Var</em>` : q ? `<em>${Math.ceil(q.d / 30)} ay</em>` : `<i>${icon("coin", 13)}${dvMoney(c)}</i>`;
    return `<button class="w-act${has || q || S.money < c ? " off" : ""}" data-a="dvbld" data-p="${p}" data-k="${k}"><span class="wa-ic">${icon(B.ic, 20)}</span><span class="wa-t"><b>${B.n}</b><small>${B.d}</small></span><span class="wa-c">${right}</span></button>`;
  }).join("");
  const canRec = dvHas(p, "kisla") || p === DVK.capOf[S.me];
  const rc = dvRecCost();
  return `<div class="card"><h3>${icon("crane")} Binalar</h3><div class="w-acts">${rows}${canRec ? `<button class="w-act${S.money < rc || S.mp < DV_DIV ? " off" : ""}" data-a="dvrec" data-p="${p}"><span class="wa-ic">${icon("users", 20)}</span><span class="wa-t"><b>Tümen topla</b><small>${DV_DIV} bin asker, ${DV_TRAIN} günde hazır. İnsan gücü: ${dvK(S.mp)}</small></span><span class="wa-c"><i>${icon("coin", 13)}${dvMoney(rc)}</i></span></button>` : ""}</div></div>`;
}
function dvForeignProvCard(p) {
  const o = dvOwner(p), cl = S.clm[p];
  let acts = "";
  if (cl !== undefined) acts += `<div class="dv-note">${icon("doc", 15)} ${cl ? `Toprak talebi hazırlanıyor: ${Math.ceil(cl / 30)} ay` : "Toprak talebin hazır"}</div>`;
  else if (dvClaimable(p) && !dvAtWar(S.me, o)) acts += `<button class="w-act${S.money < 0.06 * DV_CF() ? " off" : ""}" data-a="dvclaim" data-p="${p}"><span class="wa-ic">${icon("doc", 20)}</span><span class="wa-t"><b>Toprak talebi hazırla</b><small>3 ayda hazır olur; savaş için gerekçe sağlar. İlişki −12.</small></span><span class="wa-c"><i>${icon("coin", 13)}${dvMoney(0.06 * DV_CF())}</i></span></button>`;
  acts += `<button class="w-act" data-a="dvcty" data-c="${o}"><span class="wa-ic">${flagSVG(o, 18) || icon("globe", 20)}</span><span class="wa-t"><b>${esc(dvGovName(o))}</b><small>İlişki: ${dvRelLabel(dvRel(o))} (${Math.round(dvRel(o))})${dvAtWar(S.me, o) ? " · savaştasınız" : ""}</small></span><span class="wa-c">${icon("arrowR", 16)}</span></button>`;
  return `<div class="card"><h3>${icon("globe")} Dış ilişki</h3><div class="w-acts">${acts}</div></div>`;
}

/* --- Ordu --- */
function dvOrduHTML() {
  const me = S.me, us = S.units.filter((u) => u.o === me), tot = us.reduce((t, u) => t + u.n, 0), up = tot * S.uc;
  let h = "";
  const u = DV.selU && dvUnit(DV.selU);
  if (u) {
    const s = S.sg[u.p];
    h += `<div class="card dv-unit"><div class="w-reg-h"><span class="w-reg-ic" style="background:${S.color};color:${readableOn(S.color)}">${icon("shield", 20)}</span><div><small class="muted">${esc(dvPName(u.p))}</small><h3 style="margin:0">${esc(u.nm)}</h3></div><button class="iconbtn" data-a="dvuact" data-k="desel" aria-label="Birlik seçimini kaldır">${icon("close", 16)}</button></div>
      <div class="dv-ust"><div><span>Asker</span><b class="num">${dvK(u.n)} / ${dvK(u.m)}</b>${dvBar(u.n, u.m)}</div><div><span>Moral</span><b class="num">%${Math.round(u.mor * 100)}</b>${dvBar(u.mor, 1, u.mor < 0.35 ? "#d63c3c" : "")}</div><div><span>İkmal</span><b class="num">%${Math.round(dvSupply(u) * 100)}</b>${dvBar(dvSupply(u), 1, dvSupply(u) < 1 ? "#d08a1e" : "")}</div></div>
      <p class="dv-ustat">${icon(u.path.length ? "arrowR" : dvEngaged(u) ? "swords" : "pin", 15)} ${esc(dvUnitStatus(u))}${s && dvAllied(s.c, me) ? ` · ${Math.max(0, Math.ceil(s.n - s.d))} gün kaldı` : ""}</p>
      <div class="dv-btns"><button class="btn small" data-a="dvuact" data-k="stop"${u.path.length ? "" : " disabled"}>${icon("pause", 15)} Dur</button><button class="btn small" data-a="dvuact" data-k="split">Böl</button><button class="btn small" data-a="dvuact" data-k="merge">Birleştir</button><button class="btn small ghost" data-a="dvuact" data-k="disband">Terhis</button></div>
      ${bookMode() || sheetMode() ? `<button class="btn small primary dv-aim" data-a="dvuact" data-k="aim">${icon("pin", 15)} Haritada hedef seç</button>` : `<p class="muted dv-hint">Haritada bir bölgeye dokun: birlik en kısa yoldan oraya yürür.</p>`}</div>`;
  }
  h += `<div class="card"><h3>${icon("shield")} Ordu</h3><div class="w-reg-st dv-st4">${dvStat(dvK(tot), "asker")}${dvStat(us.length, "birlik")}${dvStat(dvMoney(up), "aylık bakım")}${dvStat(dvK(S.mp), "insan gücü")}</div>
    <div class="dv-mp"><span>İnsan gücü havuzu</span>${dvBar(S.mp, dvMpMax())}<small class="muted">${dvK(S.mp)} / ${dvK(dvMpMax())} · ayda +${dvK(dvMpGain())}</small></div>
    <p class="muted" style="margin:8px 0 0;font-size:13.5px">Yeni tümen başkentte ya da kışlası olan bir bölgede toplanır (${dvMoney(dvRecCost())}). Kendi topraklarında bekleyen birlikler eksiklerini insan gücünden tamamlar.</p>
    <div class="dv-btns"><button class="btn small primary" data-a="dvrec" data-p="${DV.sel >= 0 && dvOwner(DV.sel) === me ? DV.sel : DVK.capOf[me]}"${S.mp < DV_DIV || S.money < dvRecCost() ? " disabled" : ""}>${icon("users", 15)} Tümen topla</button></div></div>`;
  if ((S.rec || []).length) h += `<div class="card"><h3>${icon("users")} Eğitimde</h3><div class="w-list">${S.rec.map((r) => `<div class="w-row"><b>${esc(r.nm)}</b><small>${esc(dvPName(r.p))}</small><em class="num">${r.d} gün</em></div>`).join("")}</div></div>`;
  if (us.length) h += `<div class="card"><h3>${icon("list")} Birlikler</h3><div class="dv-ugrid">${us.slice().sort((a, b) => b.n - a.n).map(dvUnitRow).join("")}</div></div>`;
  const foe = S.units.filter((x) => dvAtWar(me, x.o));
  if (foe.length) h += `<div class="card"><h3>${icon("eye")} Düşman birlikleri</h3><div class="dv-ugrid">${foe.slice().sort((a, b) => b.n - a.n).slice(0, 10).map(dvUnitRow).join("")}</div></div>`;
  return h;
}

/* --- Savaş --- */
function dvScoreBar(sc) { const x = (sc + 100) / 2; return `<div class="dv-score"><span class="dv-sc-t"><i style="left:${x.toFixed(1)}%"></i></span><b class="num ${sc >= 0 ? "up" : "down"}">${sc > 0 ? "+" : ""}${sc}</b></div>`; }
function dvWarMini(w) {
  const t = dvWarLead(w), sc = dvScore(w);
  return `<button class="w-row dv-wrow" data-a="dvpeace" data-w="${w.id}"><b>${flagSVG(t, 14)}${esc(wName(t))}</b><small>${dvWarMonths(w)} ay</small>${dvScoreBar(sc)}</button>`;
}
function dvSavasHTML() {
  const me = S.me, wars = dvWarsOf(me);
  let h = "";
  for (const w of wars) {
    const t = dvWarLead(w), sc = dvScore(w), { mine, them } = dvSides(w);
    const occT = them.reduce((n, c) => n + dvOwned(c).filter((p) => mine.includes(dvCtl(p))).length, 0), occM = mine.reduce((n, c) => n + dvOwned(c).filter((p) => them.includes(dvCtl(p))).length, 0);
    const lm = mine.reduce((s, c) => s + ((w.l || {})[c] || 0), 0), lt = them.reduce((s, c) => s + ((w.l || {})[c] || 0), 0);
    h += `<div class="card dv-war"><div class="w-dh">${flagSVG(t, 28, "w-dflag")}<div><h3 style="margin:0">${esc(dvGovName(t))}</h3><small class="muted">${esc((DV_CB[w.cb] || { n: w.att === me ? "Savaş" : "Sınır anlaşmazlığı" }).n)} · ${dvWarMonths(w)} ay${w.att === me ? "" : " · bize savaş açtılar"}</small></div></div>
      <div class="dv-sc-h"><span>Savaş skoru</span>${dvScoreBar(sc)}</div>
      <div class="w-reg-st dv-st4">${dvStat(occT, "ele geçirilen bölge")}${dvStat(occM, "kaybedilen bölge")}${dvStat(dvK(lm), "kaybımız")}${dvStat(dvK(lt), "karşı kayıp")}</div>
      ${them.length > 1 ? `<p class="muted" style="margin:6px 0 0;font-size:13px">Karşı taraf: ${them.map((c) => esc(wName(c))).join(", ")}</p>` : ""}
      <div class="dv-btns"><button class="btn small primary" data-a="dvpeace" data-w="${w.id}">${icon("dove", 15)} Barış masası</button><button class="btn small" data-a="dvcty" data-c="${t}">${icon("globe", 15)} Ülke</button></div></div>`;
  }
  if (!wars.length) h += `<div class="card"><h3>${icon("dove")} Barış</h3><p class="muted" style="margin:0;font-size:14px">Ülken savaşta değil. Bir komşuna savaş açmak için gerekçe gerekir: toprak talebi hazırla ya da kaybettiğin toprakları geri iste. ${DV_GOV[S.gov].tez ? "Savaş için Meclis'ten tezkere çıkması gerekir." : ""}</p></div>`;
  h += `<div class="card"><h3>${icon("flame")} Savaş yorgunluğu ve istikrar</h3><div class="dv-mp"><span>Savaş yorgunluğu</span>${dvBar(S.ww, 100, S.ww > 60 ? "#d63c3c" : "#d08a1e")}<small class="muted">${Math.round(S.ww)} / 100 · istikrar ${Math.round(S.stab)}</small></div></div>`;
  const nb = dvNeighbors(me).filter((c) => c !== me && !DV_PARENT[c]).sort((a, b) => dvSidePow(b) - dvSidePow(a));
  if (nb.length) {
    const myP = dvSidePow(me);
    h += `<div class="card"><h3>${icon("users")} Komşular</h3><div class="w-list">${nb.map((c) => {
      const r = dvSidePow(c) / Math.max(1, myP), tr = S.truce[c] !== undefined && S.truce[c] > S.turn ? S.truce[c] - S.turn : 0;
      const st = dvAtWar(me, c) ? "Savaşta" : S.sub[c] === me ? "Kukla hükümet" : tr ? `Ateşkes ${tr} ay` : dvRelLabel(dvRel(c));
      return `<button class="w-row" data-a="dvcty" data-c="${c}"><b>${flagSVG(c, 14)}${esc(wName(c))}</b><small>${esc(st)}</small><em class="num ${r > 1.2 ? "down" : r < 0.8 ? "up" : ""}">${r >= 10 ? "×" + fmtInt(r) : "×" + nfTR1.format(r)}</em></button>`;
    }).join("")}</div><p class="muted" style="margin:6px 0 0;font-size:13px">Sağdaki sayı, ordusunun seninkine oranı.</p></div>`;
  }
  const cl = Object.keys(S.clm);
  if (cl.length) h += `<div class="card"><h3>${icon("doc")} Toprak talepleri</h3><div class="w-list">${cl.map((k) => `<button class="w-row" data-a="dvsel" data-p="${k}"><b>${flagSVG(dvOwner(+k), 13)}${esc(dvPName(+k))}</b><small>${esc(wName(dvOwner(+k)))}</small><em>${S.clm[k] ? Math.ceil(S.clm[k] / 30) + " ay" : "Hazır"}</em></button>`).join("")}</div></div>`;
  return h;
}

/* --- Ülke --- */
function dvUlkeHTML() {
  const me = S.me, f = S.fin || { tax: 0, trib: 0, up: 0, bld: 0, war: 0, inc: 0, exp: 0, net: 0 }, L = S.leader;
  let h = `<div class="card dv-lead"><div class="dv-lh"><span class="dv-la">${renderAvatar(L.look, { crop: "head", w: 64, h: 64, bg: S.color })}</span><div><h3 style="margin:0">${esc(L.name)}</h3><small class="muted">${esc(wName(me))} devlet başkanı · ${esc(DV_GOV[S.gov].n)}</small></div>${flagSVG(me, 26)}</div></div>`;
  const row = (n, v, cls = "") => `<div class="dv-fr ${cls}"><span>${n}</span><b class="num">${v}</b></div>`;
  h += `<div class="card"><h3>${icon("coin")} Hazine</h3><div class="w-reg-st dv-st2">${dvStat(dvMoney(S.money), "hazine")}${dvStat(`<span class="${f.net >= 0 ? "up" : "down"}">${dvMoney(f.net, true)}</span>`, "aylık denge")}</div>
    <div class="dv-fin">${row("Vergi geliri", dvMoney(f.tax, true), "up")}${f.trib ? row("Kukla hükümetlerden", dvMoney(f.trib, true), "up") : ""}${row("Ordu bakımı", dvMoney(-f.up), "down")}${f.war ? row("Harekât gideri", dvMoney(-f.war), "down") : ""}${f.bld ? row("Bina bakımı", dvMoney(-f.bld), "down") : ""}</div></div>`;
  h += `<div class="card"><h3>${icon("bank")} Vergi oranı</h3><div class="chips">${Object.entries(DV_TAX).map(([k, t]) => `<button class="chip ${S.tax === k ? "on" : ""}" data-a="dvtax" data-k="${k}">${t.n}</button>`).join("")}</div><p class="muted" style="margin:8px 0 0;font-size:13.5px">${S.tax === "yuksek" ? "Gelir artar, istikrar düşer." : S.tax === "dusuk" ? "Halk memnun, istikrar artar; gelir azalır." : "Gelir ve istikrar dengede."}</p></div>`;
  h += `<div class="card"><h3>${icon("scale")} İç durum</h3><div class="dv-mp"><span>İstikrar</span>${dvBar(S.stab, 100, S.stab < 35 ? "#d63c3c" : "#159a63")}<small class="muted">${Math.round(S.stab)} / 100 · vergi verimi ×${nfTR1.format(dvStabMul())}</small></div><div class="dv-mp"><span>Savaş yorgunluğu</span>${dvBar(S.ww, 100, "#d08a1e")}<small class="muted">${Math.round(S.ww)} / 100</small></div></div>`;
  const ann = dvOwned(me).filter((p) => DVK.base[p] !== me), subs = Object.keys(S.sub).filter((c) => S.sub[c] === me && dvAlive(c));
  if (ann.length || subs.length) {
    const bases = {}; for (const p of ann) (bases[DVK.base[p]] || (bases[DVK.base[p]] = [])).push(p);
    h += `<div class="card"><h3>${icon("flag")} Topraklar ve bağlılar</h3><div class="w-list">${Object.keys(bases).map((c) => `<div class="w-row"><b>${flagSVG(c, 13)}${esc(wName(c))}</b><small>${bases[c].length} bölge katıldı</small><button class="btn small ghost" data-a="dvfree" data-c="${c}">Serbest bırak</button></div>`).join("")}${subs.map((c) => `<button class="w-row" data-a="dvcty" data-c="${c}"><b>${flagSVG(c, 13)}${esc(wName(c))}</b><small>Kukla hükümet · gelirinin %15'i</small><em>${icon("arrowR", 14)}</em></button>`).join("")}</div><p class="muted" style="margin:6px 0 0;font-size:13px">Serbest bırakılan ulus bağımsızlığına kavuşur ve sana yakın durur.</p></div>`;
  }
  return h;
}

/* --- Dünya --- */
function dvDunyaHTML() {
  const c = UI.wsel;
  if (c && c !== S.me && wGeo(c)) return dvDossierHTML(c);
  const me = S.me;
  const pw = WORLD_GEO.countries.filter((g) => !DV_PARENT[g.id] && dvAlive(g.id)).map((g) => [g.id, dvSidePow(g.id)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const rels = Object.keys(S.rel).filter((x) => dvAlive(x)).sort((a, b) => dvRel(a) - dvRel(b));
  let h = `<div class="card"><h3>${icon("globe")} Dünya</h3><p class="muted" style="margin:0;font-size:14px">Haritada bir ülkeye dokun. Uzaktaki ülkelerde bölgeler yaklaşınca görünür.</p></div>`;
  h += `<div class="card"><h3>${icon("shield")} En güçlü ordular</h3><div class="w-list">${pw.map(([x, v]) => `<button class="w-row${x === me ? " on" : ""}" data-a="dvcty" data-c="${x}"><b>${flagSVG(x, 14)}${esc(wName(x))}</b><small>${dvK(x === me ? dvArmyK() : (S.ai[x] && S.ai[x].mil) ?? dvCS(x).mil)} asker</small><span class="w-me" style="--c:${dvColor(x)}"><i style="width:${((v / pw[0][1]) * 100).toFixed(0)}%"></i></span></button>`).join("")}</div></div>`;
  if (rels.length) h += `<div class="card"><h3>${icon("hand")} İlişkiler</h3><div class="w-chips">${rels.slice(0, 10).map((x) => `<button class="chip w-chip" data-a="dvcty" data-c="${x}">${flagSVG(x, 14)}${esc(wName(x))}<em class="num">${Math.round(dvRel(x))}</em></button>`).join("")}</div></div>`;
  return h;
}
function dvDossierHTML(c) {
  const me = S.me, g = wGeo(c), r = dvRel(c), alive = dvAlive(c), base = DV_PARENT[c];
  if (base) return `<div class="card w-dossier"><div class="w-dh"><button class="iconbtn w-back" data-a="dvcty" data-c="" aria-label="Tüm dünya">${icon("arrowL", 18)}</button>${flagSVG(c, 30, "w-dflag")}<div><h3 style="margin:0">${esc(wName(c))}</h3><small class="muted">${esc(wName(base))} toprağı</small></div></div><div class="dv-btns"><button class="btn small" data-a="dvcty" data-c="${base}">${flagSVG(base, 14)} ${esc(wName(base))}</button></div></div>`;
  const C = dvCS(c), war = dvWarsOf(me).find((w) => dvSides(w).them.includes(c));
  const can = dvCanDeclare(c), tr = S.truce[c] !== undefined && S.truce[c] > S.turn ? S.truce[c] - S.turn : 0;
  const chips = [];
  if (war) chips.push(`<span class="chip dv-red">${icon("swords", 13)} Savaştasınız</span>`);
  if (S.sub[c] === me) chips.push(`<span class="chip on">${icon("crown", 13)} Kukla hükümetin</span>`);
  if (S.sub[c] && S.sub[c] !== me) chips.push(`<span class="chip">${icon("crown", 13)} ${esc(wName(S.sub[c]))} bağlısı</span>`);
  if (tr) chips.push(`<span class="chip">${icon("dove", 13)} Ateşkes ${tr} ay</span>`);
  if (DV.nbSet && DV.nbSet.has(c)) chips.push(`<span class="chip">${icon("map", 13)} Komşu</span>`);
  const mil = S.units.some((u) => u.o === c) ? S.units.filter((u) => u.o === c).reduce((t, u) => t + u.n, 0) : (S.ai[c] && S.ai[c].mil) ?? C.mil;
  let h = `<div class="card w-dossier"><div class="w-dh"><button class="iconbtn w-back" data-a="dvcty" data-c="" aria-label="Tüm dünya">${icon("arrowL", 18)}</button>${flagSVG(c, 30, "w-dflag")}<div><h3 style="margin:0">${esc(dvGovName(c))}</h3><small class="muted">${alive ? `${dvOwned(c).length} bölge · ${nfTR1.format(dvPopOf(c) / 1e6)} milyon nüfus` : "Bu devlet artık yok"}</small></div></div>
    <div class="w-rel"><div class="w-rel-t"><span>İlişki</span><b style="color:${wRelColor(r)}">${dvRelLabel(r)} · ${Math.round(r)}</b></div><div class="w-rel-bar"><i style="left:${((r + 100) / 2).toFixed(1)}%"></i></div></div>
    ${chips.length ? `<div class="w-chips">${chips.join("")}</div>` : ""}
    <div class="w-reg-st dv-st4">${dvStat(dvMoney(dvGdpOf(c)), "GSYİH")}${dvStat(dvK(mil), "asker")}${dvStat("×" + nfTR1.format(dvSidePow(c) / Math.max(1, dvSidePow(me))), "güç oranı")}${dvStat(Math.round(C.q * 100), "nitelik")}</div></div>`;
  if (!alive) return h;
  let acts = "";
  if (war) acts += `<button class="w-act" data-a="dvpeace" data-w="${war.id}"><span class="wa-ic">${icon("dove", 20)}</span><span class="wa-t"><b>Barış masası</b><small>Savaş skoru ${dvScore(war) > 0 ? "+" : ""}${dvScore(war)}</small></span><span class="wa-c">${icon("arrowR", 16)}</span></button>`;
  else if (S.sub[c] !== me) {
    const k = "rel:" + c, cd = S.cd[k] !== undefined && S.turn - S.cd[k] < 6 ? 6 - (S.turn - S.cd[k]) : 0, cost = 0.04 * DV_CF();
    acts += `<button class="w-act${cd || S.money < cost ? " off" : ""}" data-a="dvimp" data-c="${c}"><span class="wa-ic">${icon("handshake", 20)}</span><span class="wa-t"><b>İlişkileri geliştir</b><small>Diplomatik ziyaret ve iş birliği: ilişki +12.</small></span><span class="wa-c">${cd ? `<em>${cd} ay bekle</em>` : `<i>${icon("coin", 13)}${dvMoney(cost)}</i>`}</span></button>`;
    acts += `<button class="w-act${can.ok ? "" : " off"}" data-a="dvwar" data-c="${c}"><span class="wa-ic">${icon("swords", 20)}</span><span class="wa-t"><b>Savaş ilan et</b><small>${can.ok ? `Gerekçe: ${dvCBs(c).map((x) => DV_CB[x].n).join(", ")}` : esc(can.why)}</small></span><span class="wa-c">${icon("arrowR", 16)}</span></button>`;
  }
  if (acts) h += `<div class="card"><h3>${icon("bolt")} Eylemler</h3><div class="w-acts">${acts}</div></div>`;
  if (typeof resCardHTML === "function") h += resCardHTML(c).replace(/<p class="muted rs-note">[\s\S]*?<\/p>/, "");
  return h;
}

/* --- Haber --- */
const DV_NF = { all: ["Tümü", null], savas: ["Savaş", ["savas"]], ordu: ["Ordu", ["ordu"]], ulke: ["Ülke", ["ulke"]] };
function dvHaberHTML() {
  const f = UI.dvnf || "all", L = S.news.filter((n) => !DV_NF[f][1] || DV_NF[f][1].includes(n.kind)).slice(0, 24);
  const ic = { savas: "swords", ordu: "shield", ulke: "flag" };
  return `<div class="card"><h3>${icon("news")} Haberler</h3><div class="chips dv-nf">${Object.entries(DV_NF).map(([k, [n]]) => `<button class="chip ${f === k ? "on" : ""}" data-a="dvnf" data-f="${k}">${n}</button>`).join("")}</div>
    <div class="ts-news dv-news">${L.length ? L.map((n) => `<div><span class="ni">${n.c ? flagSVG(n.c, 12) : icon(ic[n.kind] || "news", 15)}</span><span><small class="muted">${dvFmtDate(n.t, n.d)}</small> ${esc(n.txt)}</span></div>`).join("") : `<p class="muted" style="margin:0">Henüz haber yok.</p>`}</div></div>`;
}

/* ---------- panel tıklamaları ---------- */
function dvPanelClick(e) {
  const b = e.target.closest("[data-a]"); if (!b) return;
  e.preventDefault();
  const a = b.dataset.a;
  const res = (r) => { if (!r) return; toast(r.msg, r.ok ? "ok" : "bad"); if (r.ok) SFX.click(); else SFX.bad(); dvRenderAll(); };
  if (a === "dvsel") { DV.sel = +b.dataset.p; DV.selU = null; UI.tab = "bolge"; SFX.click(); dvRenderPanel(); dvDrawSel(); dvDrawUnits(); dvFocusP(DV.sel); return; }
  if (a === "dvdesel") { DV.sel = -1; SFX.click(); dvRenderPanel(); dvDrawSel(); return; }
  if (a === "dvhome") { SFX.click(); dvFocusHome(); return; }
  if (a === "dvu") {
    const u = dvUnit(+b.dataset.u); if (!u) return;
    if (u.o === S.me) { DV.selU = DV.selU === u.id ? null : u.id; UI.tab = "ordu"; } else { DV.sel = u.p; UI.tab = "bolge"; }
    SFX.click(); dvRenderPanel(); dvDrawUnits(); dvFocusP(u.p); return;
  }
  if (a === "dvuact") {
    const u = DV.selU && dvUnit(DV.selU), k = b.dataset.k;
    if (k === "desel" || !u) { DV.selU = null; DV.ghost = ""; SFX.click(); dvRenderPanel(); dvDrawUnits(); return; }
    if (k === "aim") { SFX.click(); if (bookMode()) setBook(false); else if (sheetMode()) setSheet("min"); dvFocusP(u.p); dvDrawUnits(); return; }
    if (k === "stop") { u.path = []; u.t = 0; res({ ok: true, msg: `${u.nm} durdu.` }); return; }
    if (k === "split") { const r = dvSplit(u); res(r); return; }
    if (k === "merge") { res(dvMerge(u)); return; }
    if (k === "disband") { if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Emin misin?"; b.classList.add("danger"); return; } const r = dvDisband(u); DV.selU = null; res(r); return; }
  }
  if (a === "dvbld") { res(dvBuild(+b.dataset.p, b.dataset.k)); return; }
  if (a === "dvrec") { res(dvRecruit(+b.dataset.p)); return; }
  if (a === "dvclaim") { res(dvClaim(+b.dataset.p)); return; }
  if (a === "dvimp") { res(dvImprove(b.dataset.c)); return; }
  if (a === "dvcty") { const c = b.dataset.c || null; UI.wsel = c && c !== S.me ? c : null; UI.tab = c === S.me ? "ulke" : "dunya"; if (UI.wmap) { UI.wmap.select(UI.wsel); if (UI.wsel) UI.wmap.focus(UI.wsel); } SFX.click(); dvRenderPanel(); return; }
  if (a === "dvwar") { const c = b.dataset.c, ok = dvCanDeclare(c); if (!ok.ok) { toast(ok.why, "bad"); SFX.bad(); return; } SFX.click(); dvWarModal(c); return; }
  if (a === "dvpeace") { const w = S.wars.find((x) => x.id === +b.dataset.w); if (w) { SFX.click(); dvPeaceModal(w); } return; }
  if (a === "dvtax") { S.tax = b.dataset.k; SFX.click(); toast(`Vergi oranı: ${DV_TAX[S.tax].n}`, "ok"); dvRenderAll(); return; }
  if (a === "dvnf") { UI.dvnf = b.dataset.f; SFX.click(); dvRenderPanel(); return; }
  if (a === "dvfree") { const c = b.dataset.c; if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Emin misin?"; b.classList.add("danger"); return; } res(dvFree(c)); dvForce(); return; }
}
function dvFocusP(p) { if (!UI.wmap || p < 0) return; const k = Math.max(UI.wmap.view.k, 3.2); UI.wmap.center(DVK.x[p], DVK.y[p], k); }
/* ilhak edilmiş toprakların ulusunu serbest bırak */
function dvFree(c) {
  const L = dvOwned(S.me).filter((p) => DVK.base[p] === c);
  if (!L.length) return { ok: false, msg: "Serbest bırakılacak toprak yok." };
  if (L.length === dvOwned(S.me).length) return { ok: false, msg: "Bütün topraklarını bırakamazsın." };
  for (const p of L) { dvSetOwner(p, c); delete S.unr[p]; delete S.bld[p]; }
  S.bq = S.bq.filter((q) => dvOwner(q.p) === S.me);
  for (const u of S.units) if (u.o === S.me) dvSendHome(u);
  S.ai[c] = { mil: dvCS(c).mil * 0.3, mp: 0, mx: 0, ww: 0 };
  dvRelAdd(c, 50);
  DV.byOwner = null; DV.ownDirty = true;
  dvNews(`${wName(c)} bağımsızlığına kavuştu.`, "ulke", c);
  return { ok: true, msg: `${wName(c)} serbest bırakıldı.` };
}

/* ---------- savaş ilanı ve Meclis ---------- */
function dvWarModal(t) {
  const cbs = dvCBs(t), tez = DV_GOV[S.gov].tez;
  let cb = cbs[0];
  const ratio = dvSidePow(S.me) / Math.max(1, dvSidePow(t));
  const body = () => `<div class="choices">${cbs.map((k) => `<button class="choice ${cb === k ? "on" : ""}" data-cb="${k}"><b>${DV_CB[k].n}</b><small>${DV_CB[k].d}${DV_CB[k].stab ? ` İstikrar ${DV_CB[k].stab}.` : ""}</small></button>`).join("")}</div>
    <div class="dv-wm-st">${tez ? `<div><span>Tezkere desteği (tahmin)</span><b class="num">%${Math.round(dvTezOdds(t, cb) * 100)}</b>${dvBar(dvTezOdds(t, cb), 1, dvTezOdds(t, cb) >= 0.5 ? "#159a63" : "#d63c3c")}</div>` : ""}<div><span>Ordu gücü oranı</span><b class="num">×${nfTR1.format(ratio)}</b>${dvBar(Math.min(ratio, 2), 2, ratio >= 1 ? "#159a63" : "#d63c3c")}</div></div>
    <p class="muted" style="font-size:13.5px;margin:8px 0 0">${dvWarSide(t).length > 1 || S.sub[t] ? "Bağlı yönetimleri de savaşa katılır. " : ""}Savaş süresince ordu bakımına %25 harekât gideri eklenir ve savaş yorgunluğu birikir.</p>`;
  openModal(`<div class="modal-hero dv-hero-war"><div class="mi">${flagSVG(t, 34) || icon("swords", 34)}</div><div><small>Savaş ilanı</small><h2>${esc(dvGovName(t))}</h2></div></div>
  <div class="modal-body" id="dvwm">${body()}</div>
  <div class="modal-foot"><button class="btn" data-close>Vazgeç</button><button class="btn primary danger" data-go>${tez ? "Tezkereyi Meclis'e sun" : "Savaş ilan et"}</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelector("#dvwm").addEventListener("click", (e) => { const b = e.target.closest("[data-cb]"); if (!b) return; cb = b.dataset.cb; SFX.click(); root.querySelector("#dvwm").innerHTML = body(); });
    root.querySelector("[data-go]").addEventListener("click", () => { SFX.click(); if (tez) dvVoteModal(t, cb); else dvDoDeclare(t, cb); });
  });
}
function dvDoDeclare(t, cb) {
  closeModal();
  dvDeclare(t, cb);
  dvForce();
  UI.tab = "savas";
  toast(`${dvGovName(t)}'ne savaş ilan edildi.`, "bad");
  if (SFX.bad) SFX.bad();
  dvRenderAll(); dvSave();
}
/* Genel Kurul oylaması: 600 sandalye yarım daire üzerinde sırayla renklenir */
function dvSeatsSVG(n = 600) {
  const rows = 12, pts = [];
  let left = n;
  const radii = Array.from({ length: rows }, (_, i) => 40 + i * 5.2), tot = radii.reduce((s, r) => s + r, 0);
  radii.forEach((r, i) => { const k = i === rows - 1 ? left : Math.round((n * r) / tot); left -= k; for (let j = 0; j < k; j++) { const a = Math.PI - (Math.PI * (j + 0.5)) / k; pts.push([100 + Math.cos(a) * r, 104 - Math.sin(a) * r, a]); } });
  pts.sort((p, q) => q[2] - p[2]);
  return `<svg class="dv-seats" viewBox="0 0 200 110" aria-hidden="true">${pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7" data-i="${i}"/>`).join("")}</svg>`;
}
function dvVoteModal(t, cb) {
  const V = dvVote(t, cb);
  openModal(`<div class="modal-hero"><div class="mi">${icon("scale", 34)}</div><div><small>Meclis Genel Kurulu</small><h2>Savaş tezkeresi oylaması</h2></div></div>
  <div class="modal-body"><p style="margin:0 0 8px">${esc(dvGovName(t))}'ne karşı sınır ötesi harekât yetkisi. Gerekçe: ${esc(DV_CB[cb].n.toLocaleLowerCase("tr"))}.</p>${dvSeatsSVG()}
  <div class="dv-vote"><span class="dv-v-y"><b class="num" id="dvVy">0</b><small>Kabul</small></span><span class="dv-v-a"><b class="num" id="dvVa">0</b><small>Çekimser</small></span><span class="dv-v-n"><b class="num" id="dvVn">0</b><small>Ret</small></span></div>
  <p class="dv-v-res" id="dvVres"></p></div>
  <div class="modal-foot"><button class="btn primary" data-done disabled>Devam</button></div>`, (root) => {
    const dots = [...root.querySelectorAll(".dv-seats circle")];
    // kabuller soldan, retler sağdan, çekimserler ortada
    const order = []; for (let i = 0; i < V.yes; i++) order.push([i, "y"]); for (let i = 0; i < V.no; i++) order.push([599 - i, "n"]); for (let i = V.yes; i < V.yes + V.abs; i++) order.push([i, "a"]);
    let i = 0, y = 0, n = 0, ab = 0;
    const fast = fxReduced ? fxReduced() : false, step = fast ? 600 : 24;
    const tick = () => {
      for (let k = 0; k < step && i < order.length; k++, i++) { const [d, v] = order[i]; dots[d] && dots[d].setAttribute("class", "v" + v); if (v === "y") y++; else if (v === "n") n++; else ab++; }
      root.querySelector("#dvVy").textContent = y; root.querySelector("#dvVn").textContent = n; root.querySelector("#dvVa").textContent = ab;
      if (i < order.length) { requestAnimationFrame(tick); return; }
      const r = root.querySelector("#dvVres");
      r.textContent = V.pass ? `Tezkere ${V.yes} oyla kabul edildi.` : `Tezkere ${V.no} ret oyuyla reddedildi.`;
      r.className = "dv-v-res " + (V.pass ? "ok" : "bad");
      const d = root.querySelector("[data-done]"); d.disabled = false; d.focus();
      if (V.pass) { if (SFX.good) SFX.good(); } else SFX.bad();
    };
    requestAnimationFrame(tick);
    root.querySelector("[data-done]").addEventListener("click", () => {
      if (V.pass) dvDoDeclare(t, cb);
      else { closeModal(); S.tez[t] = S.turn; S.stab = clamp(S.stab - 2, 0, 100); dvNews(`${dvGovName(t)}'ne karşı savaş tezkeresi Meclis'te reddedildi.`, "savas", t); dvRenderAll(); dvSave(); }
    });
  }, false);
}

/* ---------- barış masası ---------- */
function dvPeaceModal(w) {
  const t = dvWarLead(w), { mine, them } = dvSides(w);
  const occ = []; for (const c of them) for (const p of dvOwned(c)) if (mine.includes(dvCtl(p))) occ.push(p);
  occ.sort((p, q) => DVK.V[q] - DVK.V[p]);
  const relL = Object.keys(dvReleasable(t));
  const D = { prov: [], rep: 0, pup: false, rel: [] };
  const AI = dvAIDemand(w);
  const view = () => {
    const sc = dvScore(w), cost = dvDealCost(w, D), acc = dvAIAccepts(w, D), all = occ.length && occ.every((p) => D.prov.includes(p)) && occ.length === dvOwned(t).length;
    const pr = occ.map((p) => `<button class="dv-pp ${D.prov.includes(p) ? "on" : ""}" data-pp="${p}"><b>${esc(dvPName(p))}</b><em class="num">${Math.round(dvProvCost(p))}</em></button>`).join("");
    return `<div class="dv-pt-h"><span>Savaş skoru</span>${dvScoreBar(sc)}</div>
      ${occ.length ? `<h4>Ele geçirilen bölgeler <small class="muted">· dokun: talep et</small></h4><div class="dv-pps">${pr}</div>` : `<p class="muted" style="margin:6px 0">Henüz karşı tarafın bir bölgesini ele geçirmedin.</p>`}
      <h4>Tazminat</h4><div class="chips">${[0, 10, 20, 30].map((k) => `<button class="chip ${D.rep === k ? "on" : ""}" data-rep="${k}">${k ? `${dvMoney(dvRepAmt(t, k))} · ${k}` : "Yok"}</button>`).join("")}</div>
      <div class="chips dv-pt-x"><button class="chip ${D.pup ? "on" : ""}" data-pup="1"${all ? " disabled" : ""}>${icon("crown", 13)} Kukla hükümet · ${dvPupCost(t)}</button>${relL.map((c) => `<button class="chip ${D.rel.includes(c) ? "on" : ""}" data-rel="${c}">${flagSVG(c, 12)} ${esc(wName(c))} serbest · ${dvRelCost(t, c)}</button>`).join("")}</div>
      <div class="dv-pt-sum ${acc ? "ok" : "bad"}"><span>Talebin: <b class="num">${cost}</b> puan</span><b>${acc ? "Kabul etmeleri beklenir" : cost ? "Kabul etmezler" : "Beyaz barışı reddederler"}</b></div>
      ${AI.prov.length || AI.rep ? `<div class="dv-pt-ai"><b>${esc(dvGovName(t))}'nin şartları:</b> ${AI.prov.length ? `${AI.prov.map((p) => esc(dvPName(p))).join(", ")} bölgeleri` : ""}${AI.prov.length && AI.rep ? " ve " : ""}${AI.rep ? `${dvMoney(dvRepAmt(S.me, AI.rep))} tazminat` : ""}. <button class="btn small" data-yield>Bu şartları kabul et</button></div>` : ""}`;
  };
  openModal(`<div class="modal-hero"><div class="mi">${icon("dove", 34)}</div><div><small>Barış masası</small><h2>${esc(dvGovName(t))}</h2></div></div>
  <div class="modal-body" id="dvpt">${view()}</div>
  <div class="modal-foot"><button class="btn" data-close>Kapat</button><button class="btn primary" data-offer>Teklif et</button></div>`, (root) => {
    const box = root.querySelector("#dvpt"), re = () => { box.innerHTML = view(); };
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    box.addEventListener("click", (e) => {
      const pp = e.target.closest("[data-pp]"), rp = e.target.closest("[data-rep]"), pu = e.target.closest("[data-pup]"), rl = e.target.closest("[data-rel]"), y = e.target.closest("[data-yield]");
      if (pp) { const p = +pp.dataset.pp, i = D.prov.indexOf(p); if (i >= 0) D.prov.splice(i, 1); else D.prov.push(p); }
      else if (rp) D.rep = +rp.dataset.rep;
      else if (pu) D.pup = !D.pup;
      else if (rl) { const c = rl.dataset.rel, i = D.rel.indexOf(c); if (i >= 0) D.rel.splice(i, 1); else D.rel.push(c); }
      else if (y) { closeModal(); dvPeaceDone(w, { ...AI, to: t }, false); return; }
      else return;
      if (D.pup && occ.length && D.prov.length === dvOwned(t).length) D.pup = false;
      SFX.click(); re();
    });
    root.querySelector("[data-offer]").addEventListener("click", () => {
      if (!dvAIAccepts(w, D)) { toast(`${dvGovName(t)} teklifi reddetti.`, "bad"); SFX.bad(); return; }
      closeModal(); dvPeaceDone(w, D, true);
    });
  });
}
function dvPeaceDone(w, D, meGets) {
  const r = dvMakePeace(w, D, meGets);
  dvForce();
  DV.ownDirty = true; DV.sel = -1;
  if (DV.selU && !dvUnit(DV.selU)) DV.selU = null;
  toast(`Barış imzalandı${r.parts.length ? ": " + r.parts[0] : ""}.`, "ok");
  if (SFX.good) SFX.good();
  dvRenderAll(); dvSave();
  if (!dvAlive(S.me)) setTimeout(dvGameOver, 400);
}
/* yapay zekânın barış önerisi */
function dvShowOffer() {
  const O = S.offer; if (!O) return;
  const w = S.wars.find((x) => x.id === O.w); if (!w) { S.offer = null; return; }
  if (document.querySelector(".modal-back:not(.closing)")) { setTimeout(dvShowOffer, 1500); return; }
  const t = dvWarLead(w), D = O.D;
  const gives = O.kind === "teslim";
  const terms = [];
  if (D.prov.length) terms.push(`${D.prov.length} bölge (${D.prov.slice(0, 4).map((p) => esc(dvPName(p))).join(", ")}${D.prov.length > 4 ? "…" : ""}) ${gives ? "bize bırakılır" : "onlara bırakılır"}`);
  if (D.rep) terms.push(`${dvMoney(dvRepAmt(gives ? t : S.me, D.rep))} tazminat ${gives ? "alırız" : "öderiz"}`);
  if (!terms.length) terms.push("Savaş öncesi sınırlara dönülür (beyaz barış)");
  openModal(`<div class="modal-hero"><div class="mi">${flagSVG(t, 34) || icon("dove", 34)}</div><div><small>Barış önerisi</small><h2>${esc(dvGovName(t))}</h2></div></div>
  <div class="modal-body"><p style="margin:0 0 8px">${gives ? "Karşı taraf savaşı sona erdirmek istiyor ve şu şartları öneriyor:" : O.kind === "beyaz" ? "Uzayan savaşta karşı taraf masaya oturmayı öneriyor:" : "Karşı taraf üstünlüğünü kullanarak şu şartları öne sürüyor:"}</p><ul class="dv-terms">${terms.map((x) => `<li>${x}</li>`).join("")}</ul>
  <div class="dv-pt-h"><span>Savaş skoru</span>${dvScoreBar(dvScore(w))}</div></div>
  <div class="modal-foot"><button class="btn" data-no>Reddet</button><button class="btn primary" data-yes>Kabul et</button></div>`, (root) => {
    root.querySelector("[data-no]").addEventListener("click", () => { S.offer = null; closeModal(); dvNews(`${dvGovName(t)}'nin barış önerisi reddedildi.`, "savas", t); });
    root.querySelector("[data-yes]").addEventListener("click", () => { S.offer = null; closeModal(); dvPeaceDone(w, { ...D, to: t }, gives); });
  }, false);
}
/* yapay zekâ savaş açınca */
function dvAlert(kind, c) {
  if (kind !== "war") return;
  setSpeed(0, true);
  dvForce();
  setTimeout(() => openModal(`<div class="modal-hero dv-hero-war"><div class="mi">${flagSVG(c, 34) || icon("swords", 34)}</div><div><small>Savaş</small><h2>${esc(dvGovName(c))} savaş ilan etti</h2></div></div>
    <div class="modal-body"><p style="margin:0">Sınır anlaşmazlığı gerekçesiyle ${esc(dvGovName(c))} ülkemize savaş ilan etti. Birlikleri sınıra doğru ilerliyor. Ordu sekmesinden birliklerini sınıra gönder.</p></div>
    <div class="modal-foot"><button class="btn primary" data-ok>Anlaşıldı</button></div>`, (root) => root.querySelector("[data-ok]").addEventListener("click", () => { closeModal(); UI.tab = "savas"; dvRenderAll(); }), false), 200);
}
function dvGameOver() {
  setSpeed(0, true);
  dvDeleteSave();
  openModal(`<div class="modal-hero dv-hero-war"><div class="mi">${flagSVG(S.me, 34)}</div><div><small>Oyun bitti</small><h2>${esc(wName(S.me))} haritadan silindi</h2></div></div>
  <div class="modal-body"><p style="margin:0">${esc(S.leader.name)} yönetimi son bölgesini de kaybetti. ${S.stats.won} muharebe kazanıldı, ${S.stats.annex} bölge katıldı.</p></div>
  <div class="modal-foot"><button class="btn primary" data-ok>Ana menü</button></div>`, (root) => root.querySelector("[data-ok]").addEventListener("click", () => { closeModal(); S = null; showTitle(); }), false);
}
function dvWelcome() {
  if (!dvOn() || document.querySelector(".modal-back:not(.closing)")) return;
  const tez = DV_GOV[S.gov].tez;
  openModal(`<div class="modal-hero"><div class="mi">${flagSVG(S.me, 34)}</div><div><small>${esc(S.leader.name)}</small><h2>${esc(wName(S.me))} senin yönetiminde</h2></div></div>
  <div class="modal-body"><div class="dv-howto">
    <div>${icon("play", 20)}<span><b>Zaman</b> sağ alttaki düğmelerle akar: durdur, 1×, 2×, 3×, 5×. Ay sonunda hazine ve insan gücü güncellenir.</span></div>
    <div>${icon("shield", 20)}<span><b>Birlikler</b> haritadaki sayılı rozetlerdir (bin asker). Birine dokun, sonra bir bölgeye dokun: oraya yürür.</span></div>
    <div>${icon("swords", 20)}<span><b>Savaş</b> için gerekçe gerekir: komşunun sınır bölgesine dokunup toprak talebi hazırla. ${tez ? "Savaş ilanı Meclis'in onayına sunulur." : ""}</span></div>
    <div>${icon("flag", 20)}<span><b>İşgal</b>: düşman birliği olmayan düşman bölgesinde bekleyen birlik orayı denetime alır. Savaş skoru yükselince barış masasında toprak iste.</span></div>
    <div>${icon("crane", 20)}<span><b>Bölgelerinde</b> fabrika, kışla, tahkimat ve altyapı kur; vergi oranını Ülke sekmesinden ayarla.</span></div>
  </div><p class="muted" style="font-size:13px;margin:10px 0 0">Bir simülasyondur: olaylar ve sonuçlar kurgudur. Diğer ülkeler kurumsal adlarıyla (hükümet) anılır.</p></div>
  <div class="modal-foot"><button class="btn primary" data-ok>Başla</button></div>`, (root) => root.querySelector("[data-ok]").addEventListener("click", closeModal));
}

/* ---------- menü ve yardım ---------- */
function dvOpenMenu() {
  openModal(`<div class="modal-hero"><div class="mi">${icon("gear", 34)}</div><div><small>${esc(wName(S.me))} · Devlet</small><h2>Menü</h2></div></div>
  <div class="modal-body"><div class="choices menu-list">
    <button class="choice" data-m="save"><b>Oyunu kaydet</b><small>Her ay sonunda otomatik kaydedilir.</small></button>
    <button class="choice" data-m="settings"><b>Ayarlar</b><small>Grafik, tema, yazı boyutu, ses ve efektler.</small></button>
    <button class="choice" data-m="help"><b>Nasıl oynanır?</b><small>Ordu, savaş ve barış kuralları</small></button>
    <button class="choice" data-m="title"><b>Ana menüye dön</b><small>Oyun kayıtlı kalır.</small></button>
  </div></div><div class="modal-foot"><button class="btn" data-close>Kapat</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
      const m = b.dataset.m;
      if (m === "save") { toast(dvSave() ? "Oyun kaydedildi." : "Bu tarayıcı kayıt yapmaya izin vermiyor.", "ok"); closeModal(); }
      if (m === "settings") { closeModal(); openSettings(); }
      if (m === "help") { closeModal(); dvWelcome(); }
      if (m === "title") { dvSave(); setSpeed(0, true); closeModal(); showTitle(); }
    }));
  });
}

/* ---------- gün ve ay ---------- */
function dvDay() {
  dvDayArmy();
  dvDayBuild();
  if (DV.ownDirty) { dvRenderMap(); dvForce(); } else dvDrawUnits();
  dvRenderHUD();
  dvPanelSoon();
}
function dvMonthEnd() {
  if (turnBusy) return;
  turnBusy = true;
  S.turn++; S.date.m++; if (S.date.m > 11) { S.date.m = 0; S.date.y++; } S.day = 1;
  try { dvMonthEco(); dvMonthWar(); } finally { turnBusy = false; }
  DV.nbSet = new Set(dvNeighbors(S.me));
  dvForce();
  dvRenderAll();
  dvSave();
  if (!dvAlive(S.me)) { dvGameOver(); return; }
  if (S.offer) setTimeout(dvShowOffer, 350);
}
function dvSearchHTML(q) {
  const norm = (t) => t.toLocaleLowerCase("tr").replace(/[çğıöşüâî]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i" }[c]));
  const wh = WORLD_GEO.countries.filter((c) => norm(c.n).includes(q)).slice(0, 5);
  const ph = [];
  for (let p = 0; p < DVK.n && ph.length < 6; p++) if (norm(DVK.name[p]).startsWith(q) && (DV.known ? DV.known.has(DVK.cof[p]) || q.length > 2 : true)) ph.push(p);
  return wh.map((c) => `<button data-w="${c.id}"><span>${flagSVG(c.id, 14)}${esc(c.n)}</span><span class="muted">${c.id === S.me ? "Ülken" : dvRelLabel(dvRel(c.id))}</span></button>`).join("") + ph.map((p) => `<button data-dvp="${p}"><span>${flagSVG(dvOwner(p), 14)}${esc(dvPName(p))}</span><span class="muted">${esc(wName(dvOwner(p)))}</span></button>`).join("") || `<div class="empty" style="padding:10px 14px">Sonuç yok</div>`;
}
function dvSearchPick(el) {
  const w = el.closest("[data-w]"), p = el.closest("[data-dvp]");
  if (w) { const c = w.dataset.w; UI.wsel = c === S.me ? null : c; UI.tab = c === S.me ? "ulke" : "dunya"; UI.wmap.select(UI.wsel); UI.wmap.focus(c); dvOpenSheet(); dvRenderPanel(); return true; }
  if (p) { DV.sel = +p.dataset.dvp; UI.tab = "bolge"; dvForce(); dvFocusP(DV.sel); dvOpenSheet(); dvRenderPanel(); dvDrawSel(); return true; }
  return false;
}
