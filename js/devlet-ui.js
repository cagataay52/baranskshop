/* SANDIK — Devlet katmanının arayüzü (birleşik oyun).
   Seçim oyununun dünya haritasında el değiştiren bölgeler, işgaller, birlikler ve muharebeler çizilir.
   Haritada bir birliğe dokun, sonra bir bölgeye dokun: birlik oraya yürür (yalnız başkomutanken). */

const DV_HALF = new Set(["ordu", "dunya"]);
const dvToast = (m, k) => toast(m, k);
/* harekât görünümü: panelde Ordu sekmesi açıkken harita komut alır */
const dvOps = () => dvCmd() && UI.tab === "ordu";

/* bölgeleri her yakınlıkta görünen ülkeler: savaştıkları, toprak değiştirenler ve bağlı yönetimler */
function dvForce() {
  if (!UI.wmap) return;
  const set = new Set();
  for (const w of DS.wars) for (const c of w.a.concat(w.d)) if (c !== DS.me) set.add(c);
  for (const c in DS.sub) set.add(c);
  for (const k in DS.own) set.add(DVK.cof[+k]);
  for (const k in DS.ctl) set.add(DVK.cof[+k]);
  for (const c of dvOps() ? dvNeighbors(DS.me) : []) set.add(c);
  set.delete("TUR");
  const L = [...set].filter((c) => typeof bolgeIdx === "function" && bolgeIdx(c)), key = L.sort().join(",");
  DV.known = set;
  if (DV.forceKey === key) return;
  DV.forceKey = key;
  UI.wmap.forceRegions(L);
  for (const c of L) if (!BOLGE[c]) bolgeLoad(c, dvBolgeLoaded);
}
let dvBolT = 0;
function dvBolgeLoaded() { clearTimeout(dvBolT); dvBolT = setTimeout(() => { if (dvLive()) { dvDrawOwn(); dvDrawSel(); } }, 80); }
/* Türkiye (ve elindeki topraklar) çevresiyle birlikte görünecek harita görünümü */
function dvHomeView() {
  const L = dvOwned(DS.me); if (!L.length || !UI.wmap) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of L) { x0 = Math.min(x0, DVK.x[p]); x1 = Math.max(x1, DVK.x[p]); y0 = Math.min(y0, DVK.y[p]); y1 = Math.max(y1, DVK.y[p]); }
  const G = WORLD_GEO, vw = UI.wmap.visW(), k = clamp(Math.min(vw / (Math.max(x1 - x0, 6) * 2.4), G.h / (Math.max(y1 - y0, 4) * 2.6)), 1.4, 10);
  return { k, x: G.w / 2 - ((x0 + x1) / 2) * k, y: G.h / 2 - ((y0 + y1) / 2) * k };
}
function dvFocusHome(instant) {
  const v = dvHomeView(); if (!v) return;
  if (instant) UI.wmap.setView(v); else UI.wmap.flyTo(v, 700);
}

/* ---------- çizim ---------- */
/* dünya haritası çizildikçe (Seçim oyununun renkleri üstüne) Devlet katmanları */
function dvLayers() {
  if (!dvLive() || !UI.wmap) return;
  dvForce(); dvDrawOwn(); dvDrawUnits(); dvDrawSel();
}
/* bir eylemden sonra harita katmanları ve (açıksa) Ordu paneli */
function dvRefresh() {
  if (!dvLive()) return;
  if (UI.wmap) dvLayers();
  if (dvOps()) dvRenderPanel();
}
function dvSet(el, html, key) { if (!el) return; if (DV.last[key] === html) return; DV.last[key] = html; el.innerHTML = html; }
function dvArmyK() { return DS.units.filter((u) => u.o === DS.me).reduce((t, u) => t + u.n, 0); }
/* ---------- harita ---------- */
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
  const pats = new Set();
  let out = "";
  // asıl sahibinden başka bir ülkeye geçmiş bölgeler yeni sahibinin rengini alır
  for (const k in DS.own) { const p = +k, d = dvPathD(p); if (d) out += `<path class="dvo-p" d="${d}" fill="${dvColor(DS.own[k])}"/>`; }
  // işgal altındaki bölgeler işgalcinin renginde taranır
  for (const k in DS.ctl) {
    const p = +k, c = DS.ctl[k], d = dvPathD(p); if (!d) continue;
    pats.add(c);
    out += `<path class="dvo-h" d="${d}" fill="url(#dvh${c})"/>`;
  }
  const defs = [...pats].map((c) => `<pattern id="dvh${c}" width="1.3" height="1.3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".62" height="1.3" fill="${dvColor(c)}"/></pattern>`).join("");
  g.innerHTML = out ? `<defs>${defs}</defs>${out}` : "";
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
  for (const u of DS.units) {
    const [x, y] = dvUnitXY(u), key = u.path.length && u.t ? `m${u.id}` : `p${u.p}`;
    let G = groups.get(key); if (!G) groups.set(key, (G = { x, y, us: [] }));
    G.us.push(u);
  }
  let out = "", paths = "";
  for (const [, G] of groups) {
    G.us.sort((a, b) => (a.o === DS.me ? -1 : 1) - (b.o === DS.me ? -1 : 1) || b.n - a.n);
    G.us.forEach((u, i) => {
      const me = u.o === DS.me, sel = DV.selU === u.id, col = me ? DS.color : dvColor(u.o), ink = readableOn(col);
      const cls = `dvu${me ? " me" : dvAtWar(DS.me, u.o) ? " foe" : ""}${sel ? " dvu-on" : ""}${u.rt > 0 ? " rt" : ""}`;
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
  for (const k in DS.sg) {
    const p = +k, s = DS.sg[k], f = clamp(s.d / Math.max(1, s.n), 0, 1), mine = dvAllied(s.c, DS.me);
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
  const u = DV.selU && typeof S !== "undefined" && S && DS.units ? dvUnit(DV.selU) : null, show = !!(u && dvOps() && bookMode() && !UI.book);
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
  bar.innerHTML = `<span class="mb-ic" style="background:${DS.color};color:${readableOn(DS.color)}">${icon("shield", 16)}</span><span class="mb-t"><b>${esc(u.nm)}</b><small>${u.path.length ? `${esc(dvPName(u.path[u.path.length - 1]))} yönünde · ` : ""}hedef bölgeye dokun</small></span><button class="btn small" data-mb="d">Ayrıntı</button><button class="iconbtn" data-mb="x" aria-label="Birlik seçimini kaldır">${icon("close", 16)}</button>`;
}
function dvDrawSel() {
  const wm = UI.wmap; if (!wm) return;
  const g = wm.layer("dvs"); if (!g) return;
  const d = DV.sel >= 0 ? dvPathD(DV.sel) : null;
  g.innerHTML = d ? `<path class="dvs-p" d="${d}"/>` : "";
}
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
    if (u.o === DS.me) {
      // seçili birlik varken başka bir kendi birliğine dokunmak seçimi değiştirir
      DV.selU = DV.selU === u.id ? null : u.id; DV.ghost = "";
      if (DV.selU) { UI.dvt = "birlik"; DV.sel = -1; }
      // yatay telefonda kitap haritayı örtmesin: hedef seçimi için harita açık kalır
      if (bookMode()) { if (UI.book) setBook(false); SFX.click(); dvRenderPanel(); dvDrawUnits(); dvDrawSel(); return; }
    } else if (DV.selU) { const m = dvUnit(DV.selU); if (m) { dvMoveTo(m, u.p); return; } }
    else { DV.sel = u.p; UI.dvt = "birlik"; }
    SFX.click(); dvOpenSheet(); dvRenderPanel(); dvDrawUnits(); dvDrawSel();
    return;
  }
  const p = dvProvAt(cid, pid, rid);
  if (DV.selU && p >= 0) { const u = dvUnit(DV.selU); if (u) { dvMoveTo(u, p); return; } }
  if (p < 0) {
    // bölgeleri yüklenmemiş bir ülke: Savaş bölümünde ülke kartı açılır
    if (cid && cid !== DS.me) { DV.nb = cid; UI.dvt = "savas"; DV.sel = -1; SFX.click(); dvOpenSheet(); dvRenderPanel(); dvDrawSel(); return; }
    DV.sel = -1; DV.selU = null; dvDrawSel(); dvDrawUnits(); dvRenderPanel();
    if (sheetMode() && UI.sheet === "full") setSheet("half");
    return;
  }
  DV.sel = DV.sel === p ? -1 : p; UI.dvt = "birlik";
  SFX.click(); if (DV.sel >= 0) dvOpenSheet(); dvRenderPanel(); dvDrawSel();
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
function dvCountryTip(c) { return `<div class="pc-h">${flagSVG(c, 26, "pc-fl")}<div><b>${esc(wName(c))}</b><small>${c === DS.me ? "Senin ülken" : `İlişki: ${dvRelLabel(dvRel(c))}`}${dvAtWar(DS.me, c) ? " · savaştasınız" : ""}</small></div></div>`; }
function dvUnitTip(u) { return `<div class="pc-h">${flagSVG(u.o, 26, "pc-fl")}<div><b>${esc(u.nm)}</b><small>${esc(wName(u.o))} · ${dvK(u.n)} asker · moral %${Math.round(u.mor * 100)}</small></div></div><div class="pc-notes"><div>${esc(dvUnitStatus(u))}</div></div>`; }

/* ---------- panel ---------- */
function dvRenderPanel() {
  if (!dvOps()) return;
  dvTabDots();
  const el = $("#panel");
  const html = dvPanelHTML();
  DV.panT = performance.now();
  if (DV.last.panel === html && el.childElementCount) return;
  DV.last.panel = html;
  el.innerHTML = html;
  mwBuild(el);
  if (bookMode()) { bookify(el); bookBarSync(); }
  mwAfter(el);
  renderTut();
  watchOffscreen(el);
}
/* Ordu sekmesi: Birlikler ve Savaş bölümleri */
const DV_SUB = [["birlik", "shield", "Birlikler"], ["savas", "swords", "Savaş"]];
function dvPanelHTML() {
  const t = UI.dvt === "savas" ? "savas" : "birlik", nW = dvWarsOf(DS.me).length;
  const tabs = `<div class="dtabs dv-sub" role="tablist">${DV_SUB.map(([k, ic, n]) => `<button role="tab" aria-selected="${t === k}" class="${t === k ? "on" : ""}" data-a="dvt" data-k="${k}">${icon(ic, 16)}<span>${n}</span>${k === "savas" && nW ? `<em>${nW}</em>` : ""}</button>`).join("")}</div>`;
  const sel = t === "savas" ? dvNbCard() : dvRegionHTML() + dvUnitSelHTML(), head = t === "savas" ? dvWwCard() : dvArmyCard(), rest = t === "savas" ? dvSavasHTML() : dvOrduHTML();
  // yatay kitapta özet sol sayfada, alt sekmeler ve ayrıntı sağ sayfada; başka yerde önce seçim kartları, sonra özet
  return bookMode() ? head + tabs + sel + rest : tabs + sel + (t === "savas" ? rest + head : head + rest);
}
function dvTabDots() {
  document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === UI.tab));
  const ot = $('#tabs [data-tab="ordu"]'); if (ot) ot.classList.toggle("dot", dvWarsOf(DS.me).length > 0);
}
/* haritada seçilen bölge */
function dvRegionHTML() {
  const p = DV.sel; if (p < 0 || p === undefined) return "";
  const o = dvOwner(p), k = dvCtl(p), us = dvUnitsAt(p), mine = o === DS.me;
  let h = `<div class="card dv-reg"><div class="w-reg-h">${flagSVG(o, 30, "w-dflag")}<div><small class="muted">${esc(wName(o))}${k !== o ? ` · ${esc(wName(k))} işgalinde` : ""} · ${esc(dvTer(p).n)}</small><h3 style="margin:0">${esc(dvPName(p))}</h3></div><button class="iconbtn" data-a="dvdesel" aria-label="Bölge seçimini kaldır">${icon("close", 16)}</button></div>`;
  if (DS.unr[p]) h += `<div class="dv-mp"><span>Huzursuzluk</span>${dvBar(DS.unr[p], 100, "#d08a1e")}<small class="muted">Yeni katılan bölge: zamanla sakinleşir. Vergi ve asker vermez, oy kullanmaz.</small></div>`;
  if (us.length) h += `<div class="dv-ugrid">${us.slice().sort((a, b) => b.n - a.n).map(dvUnitRow).join("")}</div>`;
  else h += `<p class="muted" style="margin:6px 0 0;font-size:13.5px">Bu bölgede birlik yok.</p>`;
  h += `</div>`;
  return h + (mine ? dvBuildCard(p) : dvForeignProvCard(p));
}
/* Savaş bölümünde seçilen komşu: güç oranı, gerekçe ve savaş ilanı */
function dvNbCard() {
  const c = DV.nb; if (!c || c === DS.me || !dvAlive(c)) return "";
  const ok = dvCanDeclare(c), r = dvSidePow(DS.me) / Math.max(1, dvSidePow(c)), war = dvAtWar(DS.me, c);
  const tr = DS.truce[c] !== undefined && DS.truce[c] > S.turn ? DS.truce[c] - S.turn : 0;
  const st = war ? "Savaştasınız" : DS.sub[c] === DS.me ? "Kukla hükümet" : tr ? `Ateşkes: ${tr} ay` : `İlişki: ${dvRelLabel(dvRel(c))}`;
  return `<div class="card dv-nb"><div class="w-reg-h">${flagSVG(c, 30, "w-dflag")}<div><small class="muted">${esc(st)}</small><h3 style="margin:0">${esc(dvGovName(c))}</h3></div><button class="iconbtn" data-a="dvnbx" aria-label="Ülke seçimini kaldır">${icon("close", 16)}</button></div>
    <div class="w-reg-st dv-st4">${dvStat("×" + nfTR1.format(r), "ordu oranımız")}${dvStat(dvK(dvArmyPow(c)), "ordusu")}${dvStat(dvOwned(c).length, "bölge")}${dvStat(Math.round(dvRel(c)), "ilişki")}</div>
    ${!war && !ok.ok ? `<p class="muted" style="margin:6px 0 0;font-size:13px">${esc(ok.why)}</p>` : ""}
    <div class="dv-btns">${war ? "" : `<button class="btn small primary danger" data-a="dvwar" data-c="${c}"${ok.ok ? "" : " disabled"}>${icon("swords", 15)} Savaş ilan et</button>`}<button class="btn small" data-a="dvcty" data-c="${c}">${icon("globe", 15)} Dış ilişkiler</button></div></div>`;
}
/* gün içinde panel en çok saniyede bir yenilenir */
function dvPanelSoon() {
  const now = performance.now();
  if (now - (DV.panT || 0) >= 900) { dvRenderPanel(); return; }
  clearTimeout(DV.panQ); DV.panQ = setTimeout(() => { if (dvOps()) dvRenderPanel(); }, 900 - (now - DV.panT));
}
const dvBar = (v, max, col, cls = "") => `<span class="dv-bar ${cls}"><i style="width:${clamp((v / Math.max(1e-9, max)) * 100, 0, 100).toFixed(1)}%${col ? `;background:${col}` : ""}"></i></span>`;
function dvStat(v, l) { return `<div><b class="num">${v}</b><small>${l}</small></div>`; }
function dvUnitStatus(u) {
  if (dvEngaged(u)) return "Muharebede";
  if (u.rt > 0) return "Geri çekiliyor";
  if (u.path.length) return `${dvPName(u.path[u.path.length - 1])} yönüne yürüyor · ${dvEtaDays(u)} gün`;
  const s = DS.sg[u.p]; if (s && dvAllied(s.c, u.o)) return `İşgal ediyor · %${Math.round((s.d / Math.max(1, s.n)) * 100)}`;
  return dvAllied(u.o, dvCtl(u.p)) ? "Bekliyor" : "Düşman topraklarında bekliyor";
}

/* --- Bölge --- */
/* birlik kartı: ad, kısa durum, asker sayısı ve moral çubuğu (iki sütunlu ızgarada) */
function dvUnitShort(u) {
  if (dvEngaged(u)) return [icon("swords", 12), "Muharebede"];
  if (u.rt > 0) return [icon("arrowL", 12), "Geri çekiliyor"];
  if (u.path.length) return [icon("arrowR", 12), `${dvPName(u.path[u.path.length - 1])} · ${dvEtaDays(u)} g`];
  const s = DS.sg[u.p]; if (s && dvAllied(s.c, u.o)) return [icon("flag", 12), `${dvPName(u.p)} · %${Math.round((s.d / Math.max(1, s.n)) * 100)}`];
  return [icon("pin", 12), dvPName(u.p)];
}
function dvUnitRow(u) {
  const me = u.o === DS.me, [ic, st] = dvUnitShort(u);
  return `<button class="dv-uc${DV.selU === u.id ? " on" : ""}${me ? "" : " foe"}" data-a="dvu" data-u="${u.id}" style="--c:${me ? DS.color : dvColor(u.o)}"><span class="dv-uc-n">${me ? "" : flagSVG(u.o, 12)}${esc(u.nm)}</span><b class="num">${dvNum(u.n)}</b><span class="dv-uc-s">${ic}<span>${esc(st)}</span></span>${dvBar(u.mor, 1, me ? "" : dvColor(u.o))}</button>`;
}
function dvBuildCard(p) {
  const rows = DV_BLD_ORDER.map((k) => {
    const B = DV_BLD[k], has = dvHas(p, k), q = DS.bq.find((x) => x.p === p && x.k === k), c = B.cost(p);
    const right = has ? `<em class="dv-ok">${icon("check", 13)} Var</em>` : q ? `<em>${Math.ceil(q.d / 30)} ay</em>` : `<i>${icon("coin", 13)}${dvMoney(c)}</i>`;
    return `<button class="w-act${has || q || DS.money < c ? " off" : ""}" data-a="dvbld" data-p="${p}" data-k="${k}"><span class="wa-ic">${icon(B.ic, 20)}</span><span class="wa-t"><b>${B.n}</b><small>${B.d}</small></span><span class="wa-c">${right}</span></button>`;
  }).join("");
  const canRec = dvHas(p, "kisla") || p === DVK.capOf[DS.me];
  const rc = dvRecCost();
  return `<div class="card"><h3>${icon("crane")} Binalar</h3><div class="w-acts">${rows}${canRec ? `<button class="w-act${DS.money < rc || DS.mp < DV_DIV ? " off" : ""}" data-a="dvrec" data-p="${p}"><span class="wa-ic">${icon("users", 20)}</span><span class="wa-t"><b>Tümen topla</b><small>${DV_DIV} bin asker, ${DV_TRAIN} günde hazır. İnsan gücü: ${dvK(DS.mp)}</small></span><span class="wa-c"><i>${icon("coin", 13)}${dvMoney(rc)}</i></span></button>` : ""}</div></div>`;
}
function dvForeignProvCard(p) {
  const o = dvOwner(p), cl = DS.clm[p];
  let acts = "";
  if (cl !== undefined) acts += `<div class="dv-note">${icon("doc", 15)} ${cl ? `Toprak talebi hazırlanıyor: ${Math.ceil(cl / 30)} ay` : "Toprak talebin hazır"}</div>`;
  else if (dvClaimable(p) && !dvAtWar(DS.me, o)) acts += `<button class="w-act${DS.money < 0.06 * DV_CF() ? " off" : ""}" data-a="dvclaim" data-p="${p}"><span class="wa-ic">${icon("doc", 20)}</span><span class="wa-t"><b>Toprak talebi hazırla</b><small>3 ayda hazır olur; savaş için gerekçe sağlar. İlişki −12.</small></span><span class="wa-c"><i>${icon("coin", 13)}${dvMoney(0.06 * DV_CF())}</i></span></button>`;
  acts += `<button class="w-act" data-a="dvcty" data-c="${o}"><span class="wa-ic">${flagSVG(o, 18) || icon("globe", 20)}</span><span class="wa-t"><b>${esc(dvGovName(o))}</b><small>İlişki: ${dvRelLabel(dvRel(o))} (${Math.round(dvRel(o))})${dvAtWar(DS.me, o) ? " · savaştasınız" : ""}</small></span><span class="wa-c">${icon("arrowR", 16)}</span></button>`;
  return `<div class="card"><h3>${icon("globe")} Dış ilişki</h3><div class="w-acts">${acts}</div></div>`;
}

/* --- Ordu --- */
/* seçili birlik kartı */
function dvUnitSelHTML() {
  const me = DS.me, u = DV.selU && dvUnit(DV.selU);
  let h = "";
  if (u) {
    const s = DS.sg[u.p];
    h += `<div class="card dv-unit"><div class="w-reg-h"><span class="w-reg-ic" style="background:${DS.color};color:${readableOn(DS.color)}">${icon("shield", 20)}</span><div><small class="muted">${esc(dvPName(u.p))}</small><h3 style="margin:0">${esc(u.nm)}</h3></div><button class="iconbtn" data-a="dvuact" data-k="desel" aria-label="Birlik seçimini kaldır">${icon("close", 16)}</button></div>
      <div class="dv-ust"><div><span>Asker</span><b class="num">${dvK(u.n)} / ${dvK(u.m)}</b>${dvBar(u.n, u.m)}</div><div><span>Moral</span><b class="num">%${Math.round(u.mor * 100)}</b>${dvBar(u.mor, 1, u.mor < 0.35 ? "#d63c3c" : "")}</div><div><span>İkmal</span><b class="num">%${Math.round(dvSupply(u) * 100)}</b>${dvBar(dvSupply(u), 1, dvSupply(u) < 1 ? "#d08a1e" : "")}</div></div>
      <p class="dv-ustat">${icon(u.path.length ? "arrowR" : dvEngaged(u) ? "swords" : "pin", 15)} ${esc(dvUnitStatus(u))}${s && dvAllied(s.c, me) ? ` · ${Math.max(0, Math.ceil(s.n - s.d))} gün kaldı` : ""}</p>
      <div class="dv-btns"><button class="btn small" data-a="dvuact" data-k="stop"${u.path.length ? "" : " disabled"}>${icon("pause", 15)} Dur</button><button class="btn small" data-a="dvuact" data-k="split">Böl</button><button class="btn small" data-a="dvuact" data-k="merge">Birleştir</button><button class="btn small ghost" data-a="dvuact" data-k="disband">Terhis</button></div>
      ${bookMode() || sheetMode() ? `<button class="btn small primary dv-aim" data-a="dvuact" data-k="aim">${icon("pin", 15)} Haritada hedef seç</button>` : `<p class="muted dv-hint">Haritada bir bölgeye dokun: birlik en kısa yoldan oraya yürür.</p>`}</div>`;
  }
  return h;
}
/* eğitimdeki tümenler, birlikler ve düşman birlikleri */
function dvOrduHTML() {
  const me = DS.me, us = DS.units.filter((u) => u.o === me);
  let h = "";
  if ((DS.rec || []).length) h += `<div class="card"><h3>${icon("users")} Eğitimde</h3><div class="w-list">${DS.rec.map((r) => `<div class="w-row dv-row"><b>${esc(r.nm)}</b><small>${esc(dvPName(r.p))}</small><em class="num">${r.d} gün</em></div>`).join("")}</div></div>`;
  if (us.length) h += `<div class="card"><h3>${icon("list")} Birlikler</h3><div class="dv-ugrid">${us.slice().sort((a, b) => b.n - a.n).map(dvUnitRow).join("")}</div></div>`;
  const foe = DS.units.filter((x) => dvAtWar(me, x.o));
  if (foe.length) h += `<div class="card"><h3>${icon("eye")} Düşman birlikleri</h3><div class="dv-ugrid">${foe.slice().sort((a, b) => b.n - a.n).slice(0, 10).map(dvUnitRow).join("")}</div></div>`;
  return h;
}
/* ordunun özeti ve tümen toplama */
function dvArmyCard() {
  const me = DS.me, us = DS.units.filter((u) => u.o === me), tot = us.reduce((t, u) => t + u.n, 0), up = tot * DS.uc;
  const recP = DV.sel >= 0 && dvOwner(DV.sel) === me && dvCtl(DV.sel) === me && (dvHas(DV.sel, "kisla") || DV.sel === DVK.capOf[me]) ? DV.sel : DVK.capOf[me];
  const fin = DS.fin || dvFinCalc(), net = fin.net;
  return `<div class="card"><h3>${icon("shield")} Ordu</h3><div class="w-reg-st dv-st4">${dvStat(dvK(tot), "asker")}${dvStat(dvMoney(DS.money), "savunma fonu")}${dvStat(`<span class="${net < 0 ? "down" : "up"}">${net < 0 ? "−" : "+"}${dvMoney(Math.abs(net))}</span>`, "aylık fon")}${dvStat(dvK(DS.mp), "insan gücü")}</div>
    <div class="dv-btns dv-rec"><button class="btn small primary" data-a="dvrec" data-p="${recP}"${DS.mp < DV_DIV || DS.money < dvRecCost() ? " disabled" : ""}>${icon("users", 15)} Tümen topla · ${dvMoney(dvRecCost())}</button><small class="muted">Ödenek ayda ${dvMoney(fin.allot)} (devlet bütçesinin savunma kalemi) · bakım ${dvMoney(fin.up + fin.bld)}${fin.war ? ` · harekât ${dvMoney(fin.war)} bütçeden` : ""}</small></div></div>`;
}

/* --- Savaş --- */
function dvWwCard() { return `<div class="card"><h3>${icon("flame")} Savaş yorgunluğu ve istikrar</h3><div class="dv-mp"><span>Savaş yorgunluğu</span>${dvBar(DS.ww, 100, DS.ww > 60 ? "#d63c3c" : "#d08a1e")}<small class="muted">${Math.round(DS.ww)} / 100 · istikrar ${Math.round(DS.stab)}</small></div></div>`; }
function dvScoreBar(sc) { const x = (sc + 100) / 2; return `<div class="dv-score"><span class="dv-sc-t"><i style="left:${x.toFixed(1)}%"></i></span><b class="num ${sc >= 0 ? "up" : "down"}">${sc > 0 ? "+" : ""}${sc}</b></div>`; }
function dvWarMini(w) {
  const t = dvWarLead(w), sc = dvScore(w);
  return `<button class="w-row dv-wrow" data-a="dvpeace" data-w="${w.id}"><b>${flagSVG(t, 14)}${esc(wName(t))}</b><small>${dvWarMonths(w)} ay</small>${dvScoreBar(sc)}</button>`;
}
function dvSavasHTML() {
  const me = DS.me, wars = dvWarsOf(me);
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
  if (!wars.length) h += `<div class="card"><h3>${icon("dove")} Barış</h3><p class="muted" style="margin:0;font-size:14px">Ülken savaşta değil. Bir komşuna savaş açmak için gerekçe gerekir: toprak talebi hazırla ya da kaybettiğin toprakları geri iste. ${DV_GOV[DS.gov].tez ? "Savaş için Meclis'ten tezkere çıkması gerekir." : ""}</p></div>`;
  const nb = dvNeighbors(me).filter((c) => c !== me && !DV_PARENT[c]).sort((a, b) => dvSidePow(b) - dvSidePow(a));
  if (nb.length) {
    const myP = dvSidePow(me);
    h += `<div class="card"><h3>${icon("users")} Komşular</h3><div class="w-list">${nb.map((c) => {
      const r = dvSidePow(c) / Math.max(1, myP), tr = DS.truce[c] !== undefined && DS.truce[c] > S.turn ? DS.truce[c] - S.turn : 0;
      const st = dvAtWar(me, c) ? "Savaşta" : DS.sub[c] === me ? "Kukla hükümet" : tr ? `Ateşkes ${tr} ay` : dvRelLabel(dvRel(c));
      return `<button class="w-row dv-row${DV.nb === c ? " on" : ""}" data-a="dvnb" data-c="${c}"><b>${flagSVG(c, 14)}${esc(wName(c))}</b><small>${esc(st)}</small><em class="num ${r > 1.2 ? "down" : r < 0.8 ? "up" : ""}">${r >= 10 ? "×" + fmtInt(r) : "×" + nfTR1.format(r)}</em></button>`;
    }).join("")}</div><p class="muted" style="margin:6px 0 0;font-size:13px">Sağdaki sayı, ordusunun seninkine oranı.</p></div>`;
  }
  const cl = Object.keys(DS.clm);
  if (cl.length) h += `<div class="card"><h3>${icon("doc")} Toprak talepleri</h3><div class="w-list">${cl.map((k) => `<button class="w-row dv-row" data-a="dvsel" data-p="${k}"><b>${flagSVG(dvOwner(+k), 13)}${esc(dvPName(+k))}</b><small>${esc(wName(dvOwner(+k)))}</small><em>${DS.clm[k] ? Math.ceil(DS.clm[k] / 30) + " ay" : "Hazır"}</em></button>`).join("")}</div></div>`;
  return h;
}

/* --- Ülke --- */
/* --- Dünya --- */
/* --- Haber --- */
/* ---------- panel tıklamaları ---------- */
function dvPanelClick(e) {
  const b = e.target.closest("[data-a]"); if (!b) return;
  e.preventDefault();
  const a = b.dataset.a;
  const res = (r) => { if (!r) return; toast(r.msg, r.ok ? "ok" : "bad"); if (r.ok) SFX.click(); else SFX.bad(); dvRefresh(); };
  if (a === "dvt") { UI.dvt = b.dataset.k; SFX.click(); if (UI.tab !== "ordu" && dvCmd()) { UI.tab = "ordu"; sheetForTab(); renderPanel(); return; } dvRenderPanel(); return; }
  if (a === "dvnb") { DV.nb = b.dataset.c; UI.dvt = "savas"; SFX.click(); dvRenderPanel(); if (UI.wmap) UI.wmap.focus(DV.nb); return; }
  if (a === "dvnbx") { DV.nb = null; SFX.click(); dvRenderPanel(); return; }
  if (a === "dvsel") { DV.sel = +b.dataset.p; DV.selU = null; UI.dvt = "birlik"; SFX.click(); dvRenderPanel(); dvDrawSel(); dvDrawUnits(); dvFocusP(DV.sel); return; }
  if (a === "dvdesel") { DV.sel = -1; SFX.click(); dvRenderPanel(); dvDrawSel(); return; }
  if (a === "dvhome") { SFX.click(); dvFocusHome(); return; }
  if (a === "dvu") {
    const u = dvUnit(+b.dataset.u); if (!u) return;
    if (u.o === DS.me) DV.selU = DV.selU === u.id ? null : u.id; else DV.sel = u.p;
    UI.dvt = "birlik";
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
  // ülkenin dış ilişkiler dosyası Dünya sekmesinde açılır
  if (a === "dvcty") { const c = b.dataset.c || null; if (!c || c === DS.me) { UI.tab = "ulke"; SFX.click(); renderPanel(); return; } UI.tab = "dunya"; selectCountry(c); return; }
  if (a === "dvwar") { const c = b.dataset.c, ok = dvCanDeclare(c); if (!ok.ok) { toast(ok.why, "bad"); SFX.bad(); return; } SFX.click(); dvWarModal(c); return; }
  if (a === "dvpeace") { const w = DS.wars.find((x) => x.id === +b.dataset.w); if (w) { SFX.click(); dvPeaceModal(w); } return; }
  if (a === "dvfree") { const c = b.dataset.c; if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Emin misin?"; b.classList.add("danger"); return; } res(dvFree(c)); dvForce(); return; }
}
function dvFocusP(p) { if (!UI.wmap || p < 0) return; const k = Math.max(UI.wmap.view.k, 3.2); UI.wmap.center(DVK.x[p], DVK.y[p], k); }
/* ilhak edilmiş toprakların ulusunu serbest bırak */
function dvFree(c) {
  const L = dvOwned(DS.me).filter((p) => DVK.base[p] === c);
  if (!L.length) return { ok: false, msg: "Serbest bırakılacak toprak yok." };
  if (L.length === dvOwned(DS.me).length) return { ok: false, msg: "Bütün topraklarını bırakamazsın." };
  for (const p of L) { dvSetOwner(p, c); delete DS.unr[p]; delete DS.bld[p]; }
  DS.bq = DS.bq.filter((q) => dvOwner(q.p) === DS.me);
  for (const u of DS.units) if (u.o === DS.me) dvSendHome(u);
  DS.ai[c] = { mil: dvCS(c).mil * 0.3, mp: 0, mx: 0, ww: 0 };
  dvRelAdd(c, 50);
  DV.byOwner = null; DV.ownDirty = true;
  dvNews(`${wName(c)} bağımsızlığına kavuştu.`, "ulke", c);
  return { ok: true, msg: `${wName(c)} serbest bırakıldı.` };
}

/* ---------- savaş ilanı ve Meclis ---------- */
function dvWarModal(t) {
  const cbs = dvCBs(t), tez = DV_GOV[DS.gov].tez;
  let cb = cbs[0];
  const ratio = dvSidePow(DS.me) / Math.max(1, dvSidePow(t));
  const body = () => `<div class="choices">${cbs.map((k) => `<button class="choice ${cb === k ? "on" : ""}" data-cb="${k}"><b>${DV_CB[k].n}</b><small>${DV_CB[k].d}${DV_CB[k].stab ? ` İstikrar ${DV_CB[k].stab}.` : ""}</small></button>`).join("")}</div>
    <div class="dv-wm-st">${tez ? `<div><span>Tezkere desteği (tahmin)</span><b class="num">%${Math.round(dvTezOdds(t, cb) * 100)}</b>${dvBar(dvTezOdds(t, cb), 1, dvTezOdds(t, cb) >= 0.5 ? "#159a63" : "#d63c3c")}</div>` : ""}<div><span>Ordu gücü oranı</span><b class="num">×${nfTR1.format(ratio)}</b>${dvBar(Math.min(ratio, 2), 2, ratio >= 1 ? "#159a63" : "#d63c3c")}</div></div>
    <p class="muted" style="font-size:13.5px;margin:8px 0 0">${dvWarSide(t).length > 1 || DS.sub[t] ? "Bağlı yönetimleri de savaşa katılır. " : ""}Savaş süresince ordu bakımına %25 harekât gideri eklenir ve savaş yorgunluğu birikir.</p>`;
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
  UI.tab = "ordu"; UI.dvt = "savas"; DV.nb = null;
  toast(`${dvGovName(t)}'ne savaş ilan edildi.`, "bad");
  if (SFX.bad) SFX.bad();
  dvRefresh(); saveGame();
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
/* mine: oyuncunun partisinin oyu (hükümetin tezkeresinde); done: oylamadan sonra (hükümetin tezkeresi) */
function dvVoteModal(t, cb, mine, done) {
  const V = dvVote(t, cb, mine), N = V.yes + V.no + V.abs;
  DV.tezOpen = true;
  openModal(`<div class="modal-hero"><div class="mi">${icon("scale", 34)}</div><div><small>Meclis Genel Kurulu</small><h2>Savaş tezkeresi oylaması</h2></div></div>
  <div class="modal-body"><p style="margin:0 0 8px">${esc(dvGovName(t))}'ne karşı sınır ötesi harekât yetkisi. Gerekçe: ${esc(DV_CB[cb].n.toLocaleLowerCase("tr"))}.</p>${dvSeatsSVG(N)}
  <div class="dv-vote"><span class="dv-v-y"><b class="num" id="dvVy">0</b><small>Kabul</small></span><span class="dv-v-a"><b class="num" id="dvVa">0</b><small>Çekimser</small></span><span class="dv-v-n"><b class="num" id="dvVn">0</b><small>Ret</small></span></div>
  <div class="dv-vrows" id="dvVrows" hidden><small class="muted dv-vl">Partilere göre kabul · ret · çekimser</small>${V.rows.map((r) => { const P = r.pid === "x" ? { color: "#8a8fa3", short: "Bağımsız" } : party(r.pid); return `<span class="dv-vp" style="--c:${P.color}"><b>${esc(P.short)}</b><em class="num">${r.y} · ${r.n}${r.a ? ` · ${r.a}` : ""}</em></span>`; }).join("")}</div>
  <p class="dv-v-res" id="dvVres"></p></div>
  <div class="modal-foot"><button class="btn primary" data-done disabled>Devam</button></div>`, (root) => {
    const dots = [...root.querySelectorAll(".dv-seats circle")];
    // kabuller soldan, retler sağdan, çekimserler ortada
    const order = []; for (let i = 0; i < V.yes; i++) order.push([i, "y"]); for (let i = 0; i < V.no; i++) order.push([N - 1 - i, "n"]); for (let i = V.yes; i < V.yes + V.abs; i++) order.push([i, "a"]);
    let i = 0, y = 0, n = 0, ab = 0;
    const fast = fxReduced ? fxReduced() : false, step = fast ? 600 : 24;
    const tick = () => {
      for (let k = 0; k < step && i < order.length; k++, i++) { const [d, v] = order[i]; dots[d] && dots[d].setAttribute("class", "v" + v); if (v === "y") y++; else if (v === "n") n++; else ab++; }
      root.querySelector("#dvVy").textContent = y; root.querySelector("#dvVn").textContent = n; root.querySelector("#dvVa").textContent = ab;
      if (i < order.length) { requestAnimationFrame(tick); return; }
      const r = root.querySelector("#dvVres");
      r.textContent = V.pass ? `Tezkere ${V.yes} oyla kabul edildi.` : `Tezkere ${V.no} ret oyuyla reddedildi.`;
      r.className = "dv-v-res " + (V.pass ? "ok" : "bad");
      root.querySelector("#dvVrows").hidden = false;
      const d = root.querySelector("[data-done]"); d.disabled = false; d.focus();
      if (V.pass) { if (SFX.good) SFX.good(); } else SFX.bad();
    };
    requestAnimationFrame(tick);
    root.querySelector("[data-done]").addEventListener("click", () => {
      DV.tezOpen = false;
      if (done) { closeModal(); done(V); dvForce(); dvRefresh(); renderPanel(); saveGame(); return; }
      if (V.pass) dvDoDeclare(t, cb);
      else { closeModal(); DS.tez[t] = S.turn; DS.stab = clamp(DS.stab - 2, 0, 100); dvNews(`${dvGovName(t)}'ne karşı savaş tezkeresi Meclis'te reddedildi.`); dvRefresh(); saveGame(); }
    });
  }, false);
}
/* muhalefetteyken hükümetin tezkeresi: oyuncu partisinin oyunu belirler */
function dvOppTez() {
  const Q = DS.tezQ; if (!Q || dvCmd()) return;
  DV.tezOpen = true;
  setSpeed(0, true);
  const n = typeof seatsOf === "function" ? seatsOf("p") : 0;
  if (!n) { dvWhenFree(() => dvVoteModal(Q.t, Q.cb, null, dvGovTezDone)); return; }
  dvWhenFree(() => openModal(`<div class="modal-hero dv-hero-war"><div class="mi">${flagSVG(Q.t, 34) || icon("swords", 34)}</div><div><small>Meclis · savaş tezkeresi</small><h2>${esc(dvGovName(Q.t))}</h2></div></div>
  <div class="modal-body"><p style="margin:0 0 8px">Hükümet, ${esc(dvGovName(Q.t))}'ne karşı sınır ötesi harekât tezkeresini Meclis'e sundu. Gerekçe: ${esc(DV_CB[Q.cb].n.toLocaleLowerCase("tr"))}. Partinin ${n} milletvekili nasıl oy verecek?</p>
  <div class="choices"><button class="choice" data-v="y"><b>Kabul</b><small>Milliyetçi seçmen destekler; Kürt ve genç seçmen tepki gösterir.</small></button><button class="choice" data-v="n"><b>Ret</b><small>Barış yanlısı seçmen destekler; milliyetçiler tepki gösterir.</small></button><button class="choice" data-v="a"><b>Çekimser</b><small>Etkisi az; iki taraf da kararsız bulur.</small></button></div></div>`, (root) => {
    root.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", () => {
      const v = b.dataset.v; SFX.click();
      gstAdd("p", v === "y" ? { mil: 0.02, muh: 0.008, kur: -0.02, genc: -0.006 } : v === "n" ? { mil: -0.018, muh: -0.005, kur: 0.02, genc: 0.008, lai: 0.004 } : { mil: -0.005, kur: -0.003 });
      closeModal(); setTimeout(() => dvVoteModal(Q.t, Q.cb, v, dvGovTezDone), 260);
    }));
  }, false));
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
      ${AI.prov.length || AI.rep ? `<div class="dv-pt-ai"><b>${esc(dvGovName(t))}'nin şartları:</b> ${AI.prov.length ? `${AI.prov.map((p) => esc(dvPName(p))).join(", ")} bölgeleri` : ""}${AI.prov.length && AI.rep ? " ve " : ""}${AI.rep ? `${dvMoney(dvRepAmt(DS.me, AI.rep))} tazminat` : ""}. <button class="btn small" data-yield>Bu şartları kabul et</button></div>` : ""}`;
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
  dvRefresh(); saveGame();
}
/* yapay zekânın barış önerisi */
function dvShowOffer() {
  const O = DS.offer; if (!O) return;
  const w = DS.wars.find((x) => x.id === O.w); if (!w) { DS.offer = null; return; }
  if (document.querySelector(".modal-back:not(.closing)")) { setTimeout(dvShowOffer, 1500); return; }
  const t = dvWarLead(w), D = O.D;
  const gives = O.kind === "teslim";
  const terms = [];
  if (D.prov.length) terms.push(`${D.prov.length} bölge (${D.prov.slice(0, 4).map((p) => esc(dvPName(p))).join(", ")}${D.prov.length > 4 ? "…" : ""}) ${gives ? "bize bırakılır" : "onlara bırakılır"}`);
  if (D.rep) terms.push(`${dvMoney(dvRepAmt(gives ? t : DS.me, D.rep))} tazminat ${gives ? "alırız" : "öderiz"}`);
  if (!terms.length) terms.push("Savaş öncesi sınırlara dönülür (beyaz barış)");
  openModal(`<div class="modal-hero"><div class="mi">${flagSVG(t, 34) || icon("dove", 34)}</div><div><small>Barış önerisi</small><h2>${esc(dvGovName(t))}</h2></div></div>
  <div class="modal-body"><p style="margin:0 0 8px">${gives ? "Karşı taraf savaşı sona erdirmek istiyor ve şu şartları öneriyor:" : O.kind === "beyaz" ? "Uzayan savaşta karşı taraf masaya oturmayı öneriyor:" : "Karşı taraf üstünlüğünü kullanarak şu şartları öne sürüyor:"}</p><ul class="dv-terms">${terms.map((x) => `<li>${x}</li>`).join("")}</ul>
  <div class="dv-pt-h"><span>Savaş skoru</span>${dvScoreBar(dvScore(w))}</div></div>
  <div class="modal-foot"><button class="btn" data-no>Reddet</button><button class="btn primary" data-yes>Kabul et</button></div>`, (root) => {
    root.querySelector("[data-no]").addEventListener("click", () => { DS.offer = null; closeModal(); dvNews(`${dvGovName(t)}'nin barış önerisi reddedildi.`, "savas", t); });
    root.querySelector("[data-yes]").addEventListener("click", () => { DS.offer = null; closeModal(); dvPeaceDone(w, { ...D, to: t }, gives); });
  }, false);
}
/* yapay zekâ Türkiye'ye savaş açınca: başkomutan oyuncuysa zaman durur ve haber verilir */
function dvAlert(kind, c) {
  if (kind !== "war") return;
  dvForce();
  if (!dvCmd()) { toast(`${wName(c)} ile savaş başladı. Ordu hükümetin komutasında.`, "bad"); return; }
  setSpeed(0, true);
  dvWhenFree(() => openModal(`<div class="modal-hero dv-hero-war"><div class="mi">${flagSVG(c, 34) || icon("swords", 34)}</div><div><small>Savaş</small><h2>${esc(dvGovName(c))} savaş ilan etti</h2></div></div>
    <div class="modal-body"><p style="margin:0">Sınır anlaşmazlığı gerekçesiyle ${esc(dvGovName(c))} ülkemize savaş ilan etti. Birlikleri sınıra doğru ilerliyor. Ordu sekmesinden birliklerini sınıra gönder.</p></div>
    <div class="modal-foot"><button class="btn primary" data-ok>Ordu'ya git</button></div>`, (root) => root.querySelector("[data-ok]").addEventListener("click", () => { closeModal(); UI.tab = "ordu"; UI.dvt = "savas"; DV.nb = null; sheetForTab(); renderPanel(); }), false));
}
/* açık bir pencere, seçim ekranı ya da ay geçişi bitince göster */
function dvWhenFree(fn, n = 0) {
  const busy = document.querySelector(".modal-back:not(.closing)") || (typeof turnBusy !== "undefined" && turnBusy) || $("#scr-game").classList.contains("hidden");
  if (busy && n < 40) { setTimeout(() => dvWhenFree(fn, n + 1), 1200); return; }
  if (!busy) fn();
}
/* ---------- başkomutanlık ve Ordu sekmesi ---------- */
const DV_TAB = ["ordu", "Ordu", "shield"];
/* sekme çubuğu: Ordu sekmesi yalnız cumhurbaşkanıyken görünür */
function dvTabsSync() {
  DV.last.panel = "";
  const on = dvCmd(), i = TABS.findIndex(([k]) => k === "ordu");
  if (on !== i >= 0) {
    if (on) TABS.push(DV_TAB); else TABS.splice(i, 1);
    renderTabBar();
    if (!on) { if (UI.tab === "ordu") UI.tab = "dunya"; DV.selU = null; DV.sel = -1; DV.nb = null; DV.ghost = ""; }
  }
  const ops = dvOps(), scr = $("#scr-game"); if (scr) scr.toggleAttribute("data-ops", ops);
  // harekât görünümüne girip çıkınca komşu ülkelerin bölgeleri ve birlikler yeniden çizilir
  if (ops !== !!DV.opsWas) {
    DV.opsWas = ops;
    // Ordu açılınca harita Türkiye ve komşularına yaklaşır
    const far = ops && UI.lv === "world" && UI.wmap && UI.wmap.view.k < 2.4;
    if (ops && UI.lv !== "world" && !UI.mxHow) UI.mxHow = { dest: "ordu" };
    requestAnimationFrame(() => { DV.forceKey = null; dvLayers(); if (far) dvFocusHome(); if (UI.lv === "world" && typeof renderWorldLegend === "function") renderWorldLegend(); });
  }
  dvCmdCheck();
}
/* harekât haritasının göstergesi */
function dvLegendHTML() {
  const foes = [...dvEnemies(DS.me)].slice(0, 4);
  return `<div class="lg-t">Harekât haritası</div><div class="muted">Birliğe dokun, sonra hedef bölgeye dokun: birlik en kısa yoldan yürür</div><div class="lg-items" style="margin-top:5px"><span><i style="background:${DS.color}"></i>Türkiye</span>${foes.map((c) => `<span><i style="background:${dvColor(c)}"></i>${esc(wName(c))}</span>`).join("")}<span><i class="lg-h" style="--c:#b8322c"></i>İşgal altında</span></div>`;
}
/* komuta el değiştirince (seçim sonucu) bir kez haber verilir */
function dvCmdCheck() {
  if (!dvLive()) return;
  const on = dvCmd();
  if (DS.cmd === undefined) { DS.cmd = on; return; }
  if (DS.cmd === on) return;
  DS.cmd = on;
  if (!on) {
    dvNews("Türk Silahlı Kuvvetleri'nin komutası yeni cumhurbaşkanına geçti.", "ordu");
    toast("Ordu komutası yeni hükümete geçti.", "");
    return;
  }
  DS.tezQ = null;
  dvNews(`${S.presName || "Cumhurbaşkanı"} Türk Silahlı Kuvvetleri'nin başkomutanı oldu.`, "ordu");
  const nW = dvWarsOf(DS.me).length;
  dvWhenFree(() => openModal(`<div class="modal-hero"><div class="mi">${icon("shield", 34)}</div><div><small>Başkomutanlık</small><h2>Ordu artık senin emrinde</h2></div></div>
    <div class="modal-body"><p style="margin:0 0 8px">Cumhurbaşkanı olarak Türk Silahlı Kuvvetleri'nin başkomutanısın. Ordu sekmesinden birlikleri yönetir, tümen toplar, savaş ve barış kararlarını verirsin.</p><p class="muted" style="margin:0;font-size:13.5px">Ordunun bakımı devlet bütçesinden ödenir. Savaş için Meclis'ten tezkere çıkması gerekir; kayıplar ve savaş yorgunluğu anketlere yansır.${nW ? ` Ülke şu an ${nW} savaşta.` : ""}</p></div>
    <div class="modal-foot"><button class="btn" data-close>Sonra</button><button class="btn primary" data-ok>Ordu'ya git</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelector("[data-ok]").addEventListener("click", () => { closeModal(); UI.tab = "ordu"; UI.dvt = nW ? "savas" : "birlik"; sheetForTab(); renderPanel(); dvFocusHome(); });
  }));
}
/* ---------- gün ve ay ---------- */
function dvDay() {
  if (!dvLive()) return;
  dvDayArmy();
  dvDayBuild();
  if (UI.lv === "world" && UI.wmap) { if (DV.ownDirty) { dvDrawOwn(); dvForce(); } dvDrawUnits(); }
  if (dvOps()) dvPanelSoon();
}
/* Seçim oyununun ay sonunda (takvim orada ilerler) */
function dvMonth() {
  if (!dvLive()) return;
  dvMonthEco();
  dvMonthWar();
  DV.nbSet = new Set(dvNeighbors(DS.me));
  // muhalefetteyken ordu ve savaşlar hükümetin (yapay zekâ) kararıyla yürür
  if (!dvCmd()) { dvGovMonth(); if (DS.tezQ && !DV.tezOpen) dvOppTez(); }
  else if (DS.offer) dvWhenFree(dvShowOffer);
}

/* ---------- Seçim haritasında birlikler ---------- */
/* birliğe dokununca: harekât görünümünde seçilir; başkomutan kendi birliğine dokununca Ordu sekmesi açılır; değilse kısa bilgi */
function dvUnitTap(id) {
  if (!dvLive()) return;
  const u = dvUnit(id); if (!u) return;
  if (dvOps()) { dvMapSelect(null, 0, -1, id); return; }
  if (dvCmd() && u.o === DS.me) { UI.tab = "ordu"; UI.dvt = "birlik"; DV.selU = u.id; DV.sel = -1; SFX.click(); sheetForTab(); renderPanel(); dvDrawUnits(); return; }
  SFX.click();
  toast(`${u.nm} · ${dvK(u.n)} asker · ${dvUnitStatus(u)}`, "");
}
/* fareyle birliğin üstüne gelince bilgi kutusu; birlik yoksa Seçim'in kendi kutusu çalışır */
function dvUnitHover(e) {
  if (!dvLive() || !e || !e.target || !e.target.closest) return false;
  const ue = e.target.closest("[data-u]"), tip = $("#tip"); if (!ue || !tip) return false;
  if (e.pointerType && e.pointerType !== "mouse") return true;
  const u = dvUnit(+ue.dataset.u); if (!u) return false;
  const key = "u" + u.id + ":" + Math.round(u.n) + ":" + u.path.length;
  if (tip.dataset.id !== key) { tip.innerHTML = dvUnitTip(u); tip.dataset.id = key; }
  tip.classList.remove("hidden"); placeTip(tip, e.clientX, e.clientY);
  return true;
}
