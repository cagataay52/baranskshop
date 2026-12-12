/* SANDIK — menü penceresi.
   Bir sekme açılınca içeriğin başında sabit bir başlık durur: sekmenin simgesi ve adı, altında o sayfadaki
   bölümler, sağda "Bölümler" düğmesi. Düğme menüdeki bütün bölümleri (kart başlıklarını) sayfa numaralarıyla
   listeler; birine dokununca o bölümün sayfası açılır. Yatay telefonda başlık yerine kitap çubuğundaki
   düğme kullanılır. Başlık ve liste "pg-quiet" taşır: içleri değişince sayfalar yeniden hesaplanmaz. */

const MW_NAME = { il: "İller", ulke: "Ülke", meclis: "Meclis", parti: "Parti", anket: "Anketler", haber: "Haberler", dunya: "Dünya" };
const MW = { secs: [], box: null, open: false, tab: "" };

/* bir kartın başlığı: simge ve yalın ad ("Belediyelerimiz · 31" → "Belediyelerimiz") */
function mwTitleOf(k) {
  if (k.matches(".party-banner")) return { t: "Parti kimliği", ic: icon("flag") };
  if (k.matches(".paper")) return { t: "Gazete", ic: icon("news") };
  if (k.querySelector(":scope > .leader-card")) return { t: "Genel başkan", ic: icon("users") };
  const h = k.querySelector(":scope > h3, :scope > h2, :scope > .card-h h3, :scope > header h3");
  if (!h) return null;
  /* başlığın kendi yazısı; içindeki sayaç, rozet ve küçük notlar alınmaz */
  let t = [...h.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ");
  if (!t.trim()) { const c = h.cloneNode(true); c.querySelectorAll("small, .muted, .badge, .tier-key, button, svg").forEach((x) => x.remove()); t = c.textContent; }
  t = t.replace(/\s+/g, " ").trim().split(" · ")[0].trim();
  if (!t) return null;
  if (t.length > 30) t = t.slice(0, 29).replace(/\s+\S*$/, "") + "…";
  const sv = h.querySelector("svg.ic");
  return { t, ic: sv ? sv.outerHTML : icon("doc") };
}

/* bölümler: başlıklı her üst düzey parça bir bölüm başlatır; başlıksız parçalar öncekine eklenir */
function mwSections(el) {
  const out = [];
  for (const k of [...el.children]) {
    if (k.matches(".pg-pin, .pg-bar, .mw-toc, script, style, template") || k.classList.contains("hidden")) continue;
    const h = mwTitleOf(k);
    if (h) out.push({ root: k, t: h.t, ic: h.ic, pg: 0 });
  }
  return out;
}

/* il ve ülke dosyalarının kendi başlıkları ve alt sekmeleri var */
const mwSkip = () => (UI.tab === "il" && UI.sel) || (UI.tab === "dunya" && UI.wsel);

function mwHeadHTML(n) {
  const tab = TABS.find(([k]) => k === UI.tab) || TABS[0];
  return `<span class="mw-ic">${icon(tab[2], 18)}</span><div class="mw-t"><b>${esc(MW_NAME[UI.tab] || tab[1])}</b><small class="mw-cur" data-cur=""></small></div>
    <button type="button" class="mw-tb" aria-haspopup="dialog" aria-expanded="false" title="Bu menüdeki bölümler">${icon("list", 18, 2)}<span>Bölümler</span><i>${n}</i></button>`;
}
function mwTocHTML() {
  return `<div class="mw-th"><b>Bölümler</b><button type="button" class="mw-x" aria-label="Kapat">${icon("close", 16)}</button></div><div class="mw-tg">${MW.secs.map((s, i) => `<button type="button" data-mwi="${i}" data-pg=""><span class="mw-si">${s.ic}</span><span class="mw-sn">${esc(s.t)}</span></button>`).join("")}</div>`;
}

/* renderPanel içinden: içerik yazıldıktan hemen sonra (kitaplaştırmadan önce) */
function mwBuild(el) {
  MW.open = false; MW.box = null; MW.tab = UI.tab;
  el.classList.remove("mw-on");
  el.pgHook = null;
  const bb = document.querySelector("#bookBar .bb-toc"); if (bb) bb.hidden = true;
  if (mwSkip()) { MW.secs = []; return; }
  MW.secs = mwSections(el);
  if (MW.secs.length < 2) { MW.secs = []; return; }
  const book = typeof bookMode === "function" && bookMode();
  el.classList.add("pg-pack", "mw-on");
  if (!book) {
    const head = document.createElement("div");
    head.className = "mw-head pg-pin pg-quiet";
    head.innerHTML = mwHeadHTML(MW.secs.length);
    el.prepend(head);
  }
}
/* kitaplaştırmadan sonra: bölüm listesi ve sayfa kancası */
function mwAfter(el) {
  if (!MW.secs.length) return;
  const book = typeof bookMode === "function" && bookMode();
  const toc = document.createElement("div");
  toc.className = "mw-toc pg-pin pg-quiet"; toc.setAttribute("role", "dialog"); toc.setAttribute("aria-label", "Bölümler");
  toc.innerHTML = mwTocHTML();
  el.append(toc);
  const box = book ? el.querySelector(".bk-cols.flow") || el.querySelector(".bk-l") || el : el;
  if (box !== el) box.classList.add("pg-pack");
  MW.box = box;
  box.pgHook = (i) => mwSync(i);
  if (book) {
    const bb = document.querySelector("#bookBar .bb-toc");
    if (bb) { bb.hidden = false; bb.querySelector("i").textContent = MW.secs.length; }
  }
  mwSync(-1);
}

/* sayfa değişince: başlıktaki "bu sayfada" satırı ve listedeki işaretler */
function mwSync() {
  const box = MW.box; if (!box || !box.isConnected) return;
  const st = PG.state.get(box), paged = !!(st && st.bar), cur = st ? st.i : 0;
  const on = [];
  MW.secs.forEach((s, i) => {
    s.pg = paged ? pgPageOf(s.root, box) : 0;
    const here = !paged || s.pg === cur;
    if (here) on.push(s.t);
    const b = document.querySelector(`.mw-toc [data-mwi="${i}"]`);
    if (b) { b.classList.toggle("pg-here", here); b.dataset.pg = paged && s.pg >= 0 ? String(s.pg + 1) : ""; }
  });
  const c = document.querySelector("#panel .mw-cur");
  if (c) c.dataset.cur = !paged ? `${MW.secs.length} bölüm` : on.length ? on[0] + (on.length > 1 ? ` +${on.length - 1}` : "") : "";
}

function mwToggle(o) {
  const toc = document.querySelector("#panel .mw-toc"); if (!toc) return;
  MW.open = o == null ? !MW.open : o;
  if (MW.open) mwSync();
  toc.classList.toggle("pg-show", MW.open);
  if (MW.open) pgFit(toc);
  document.querySelectorAll(".mw-tb, #bookBar .bb-toc").forEach((b) => b.setAttribute("aria-expanded", MW.open ? "true" : "false"));
  if (MW.open) { const f = toc.querySelector(".pg-here") || toc.querySelector("[data-mwi]"); if (f) setTimeout(() => f.focus({ preventScroll: true }), 30); }
}

function mwGo(i) {
  const s = MW.secs[i]; if (!s || !s.root.isConnected) return;
  mwToggle(false);
  pgReveal(s.root);
  if (typeof SFX !== "undefined") SFX.click();
  s.root.classList.remove("pg-flash"); void s.root.offsetWidth; s.root.classList.add("pg-flash");
  setTimeout(() => s.root.classList.remove("pg-flash"), 1300);
}

function bindMW() {
  /* kitap çubuğunda da bir "Bölümler" düğmesi */
  const prev = document.querySelector("#bookBar .bb-tc") || document.querySelector("#bookBar [data-bk=prev]");
  if (prev && !document.querySelector("#bookBar .bb-toc")) prev.insertAdjacentHTML("beforebegin", `<button type="button" class="iconbtn bb-toc" hidden aria-haspopup="dialog" aria-expanded="false" title="Bu menüdeki bölümler">${icon("list", 18, 2)}<i></i></button>`);
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest(".mw-tb, #bookBar .bb-toc")) { SFX.click(); mwToggle(); return; }
    if (t.closest(".mw-toc .mw-x")) { SFX.click(); mwToggle(false); return; }
    const b = t.closest(".mw-toc [data-mwi]"); if (b) { mwGo(+b.dataset.mwi); return; }
    if (MW.open && !t.closest(".mw-toc")) mwToggle(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && MW.open) { e.stopPropagation(); mwToggle(false); } }, true);
}
