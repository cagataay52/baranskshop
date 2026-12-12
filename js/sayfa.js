/* SANDIK — kaydırmasız arayüz.
   Panel, kitap sayfası ve pencereler hiç kaydırılmaz. İçerik biraz taşıyorsa yazılar hafifçe küçülür;
   çok taşıyorsa içerik sayfalara bölünür. Sayfalar alttaki "‹ 1 / 3 ›" çubuğuyla, fare tekerleğiyle ya da
   parmakla yukarı-aşağı kaydırma hareketiyle değişir. Her ekranda kendiliğinden çalışır: içerik değişince,
   pencere açılınca ya da ekran boyutu değişince yeniden hesaplanır. */

const PG = {
  /* kaydırılabilen her kutu */
  BOX: ".panel, .bk-pg:not(.bk-flow), .bk-cols.flow, .modal, .modal-body, .cr-body, .el-res, .eot-pre, .bs-hall, .bs-doc, .mm-list, .search-res, .ph-scr, .st-body, .ts-r, .mw-toc",
  /* her sayfada görünen parçalar: başlık, alt sekmeler, alt düğmeler */
  PIN: ".modal-hero, .modal-foot, .dtabs, .bs-seg, .bs-top, .ph-bar, .sm-app, .ph-home, .pg-bar, .pg-pin",
  /* bölünmeyen parçalar */
  ATOM: "svg, canvas, img, video, button, input, select, textarea, label, figure, table, a, .scene, .avatar, .pg-atom",
  /* ara başlıklar: sayfanın dibinde tek başına kalmaz */
  HEAD: "h2, h3, h4, h5, .pg-head",
  /* yalnız küçültme ile sığdırılacak en düşük oran; daha fazlası gerekirse sayfalara bölünür */
  MINZ: 0.76,
  /* bir bölümün bölünmeden tek sayfada gösterilmesi için inilebilecek en düşük oran */
  SECZ: 0.66,
  /* kısa bir girişle sonraki bölüm aynı sayfada dursun diye sayfanın inebileceği oran */
  GLUEZ: 0.86,
  state: new WeakMap(), mem: new Map(), wmem: new WeakMap(), seen: new WeakSet(), zoom: new WeakMap(), parOf: new WeakMap(), psz: new WeakMap(), lt: new WeakMap(), rck: new WeakMap(),
  q: new Set(), roQ: new Set(), roP: new Set(), roT: 0,
};

const pgKids = (box) => [...box.children].filter((c) => !c.matches(PG.PIN));
const pgDepth = (el) => { let d = 0; for (let n = el; n; n = n.parentElement) d++; return d; };
function pgKey(box) {
  const k = box.closest("[data-pg-key]");
  return k ? k.dataset.pgKey + "|" + (k === box ? "" : String(box.className).replace(/\bpg-\S+/g, "").trim()) : null;
}
function pgRemember(box, i) { const k = pgKey(box); if (k) PG.mem.set(k, i); else PG.wmem.set(box, i); }
function pgRecall(box) { const k = pgKey(box); return (k ? PG.mem.get(k) : PG.wmem.get(box)) || 0; }

/* parçalara uygulanan küçültme; yazı boyutu tercihi (--fs) ile çarpılır */
/* wf verilirse parça bütünüyle (genişliğiyle birlikte) küçülür: tam genişlikteki resim ve sahneler de kısalır */
function pgSetZoom(el, z, wf) {
  if (!PG.zoom.has(el)) PG.zoom.set(el, { inl: el.style.zoom, base: parseFloat(getComputedStyle(el).zoom) || 1, w: el.style.width, ml: el.style.marginLeft, mr: el.style.marginRight });
  const o = PG.zoom.get(el);
  el.style.zoom = String(+(o.base * z).toFixed(4));
  if (wf && wf < 0.999) {
    const cs = getComputedStyle(el);
    if (!/inline/.test(cs.display) && cs.position !== "absolute" && cs.position !== "fixed") { el.style.width = (wf * 100).toFixed(2) + "%"; el.style.marginLeft = el.style.marginRight = "auto"; }
  } else if (o.w !== undefined) { el.style.width = o.w; el.style.marginLeft = o.ml; el.style.marginRight = o.mr; }
}
function pgClearZoom(el) { const o = PG.zoom.get(el); if (o) { el.style.zoom = o.inl; el.style.width = o.w; el.style.marginLeft = o.ml; el.style.marginRight = o.mr; PG.zoom.delete(el); } }

function pgReset(box) {
  const st = PG.state.get(box);
  if (st) {
    for (const el of st.vis.keys()) el.classList.remove("pg-off");
    for (const el of st.zoomed) pgClearZoom(el);
    if (st.bar && st.bar.parentNode) st.bar.remove();
    if (st.lock) box.style.height = st.lockPrev;
    PG.state.delete(box);
  }
  box.querySelectorAll(":scope > .pg-bar").forEach((b) => b.remove());
  box.classList.remove("pg-on", "pg-z", "pg-flex");
}

/* ölçerken giriş animasyonları (kayarak gelen satırlar) yerlerini şaşırtmasın: anlık olarak sonlarına alınır, ölçümden sonra kaldıkları yerden sürer */
function pgFreeze(box) {
  let list = [];
  try { list = box.getAnimations ? box.getAnimations({ subtree: true }) : []; } catch (e) {}
  /* kabın kendisi de açılırken eğilip büyüyor olabilir (kitap açılışı, pencere girişi) */
  try { for (let a = box.parentElement; a && a !== document.documentElement; a = a.parentElement) if (a.getAnimations) list = list.concat(a.getAnimations()); } catch (e) {}
  const saved = [];
  for (const a of list) {
    const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
    if (!t || !isFinite(t.endTime) || a.playState === "finished") continue;
    saved.push([a, a.currentTime, a.playState]);
    try { a.currentTime = t.endTime; } catch (e) {}
  }
  return () => { for (const [a, ct, ps] of saved) { try { a.currentTime = ct; if (ps === "running") a.play(); } catch (e) {} } };
}

/* kutuyu sığdırır: sığıyorsa dokunmaz, biraz taşıyorsa küçültür, çok taşıyorsa sayfalara böler */
function pgFit(box) {
  if (!box.isConnected) return;
  const thaw = pgFreeze(box);
  try { pgFit0(box); } finally { thaw(); }
  if (box.classList.contains("pg-box")) pgLater(box);
  if (box.pgHook) try { box.pgHook(-1); } catch (e) { console.warn(e); }
}
/* sayılar sayarak büyüyünce ya da geç gelen bir değişiklikle kutu sonradan taşarsa bir kez daha sığdır (döngüye girmeden) */
function pgLater(box) {
  clearTimeout(PG.lt.get(box));
  PG.lt.set(box, setTimeout(() => {
    if (!box.isConnected || box.scrollHeight <= box.clientHeight + 1) return;
    const now = Date.now(), o = PG.rck.get(box) || { n: 0, t: 0 };
    if (now - o.t > 5000) o.n = 0;
    if (o.n >= 2) return;
    o.n++; o.t = now; PG.rck.set(box, o);
    pgFit(box);
  }, 900));
}
/* kitap akışı: sütunlara akan içerik iki sayfalık açılımlara bölünür */
function pgFlowFit(cols) {
  const F = cols.querySelector(":scope > .bk-flow"); if (!F) return;
  const prev = PG.state.get(cols), keep = prev ? prev.i : pgRecall(cols);
  if (prev) for (const el of prev.zoomed) pgClearZoom(el);
  PG.state.delete(cols);
  F.querySelectorAll(":scope > .pg-sp").forEach((x) => x.remove());
  F.querySelectorAll(":scope > .pg-brk").forEach((x) => x.classList.remove("pg-brk"));
  cols.querySelectorAll(":scope > .pg-bar").forEach((b) => b.remove());
  cols.classList.remove("pg-on", "pg-box");
  if (!PG.seen.has(cols)) { PG.seen.add(cols); PG.ro && PG.ro.observe(cols); }
  if (!F.clientWidth || F.clientHeight < 40) return;
  /* çubuğun yerini baştan ayır: sayfa sayısı ona göre hesaplanır */
  const bar = pgMakeBar();
  cols.append(bar);
  const st = { flow: F, zoomed: [], n: 1, i: 0, bar, acc: 0, t: 0 };
  const cs = getComputedStyle(F), gap = parseFloat(cs.columnGap) || 0, pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
  const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
  F.scrollLeft = 0;
  /* sütundan uzun bölünmez parçalar (resim, sahne) sütuna sığacak kadar küçülür */
  const colH = F.clientHeight - pt - pb, top = F.getBoundingClientRect().top + pt;
  for (const k of [...F.children]) {
    const r = k.getBoundingClientRect();
    if (r.height > colH + 1 && (k.matches(PG.ATOM) || !k.children.length || k.matches(".dossier-head, .party-banner, .scene, .hemi"))) {
      const f = Math.max(0.35, Math.floor((colH - 2) / r.height * 1000) / 1000);
      pgSetZoom(k, f, f); st.zoomed.push(k);
    }
  }
  const W = F.clientWidth - pl - pr, stride = (W - gap) / 2 + gap;
  const left = F.getBoundingClientRect().left + pl;
  /* bir bölüm (kart) iki açılıma taşıyorsa ve bir açılıma sığabiliyorsa: açılımın başına alınır, gerekirse yazıları biraz küçülür */
  const colOf = (x) => Math.floor((x - left + 2) / stride);
  /* bölümün sütunlara dağılımı ve bölünmeden önceki gerçek yüksekliği (parçaların sütun dibine uzayan boşlukları sayılmaz) */
  const span = (k) => {
    let c0 = Infinity, c1 = -1;
    for (const r of k.getClientRects()) { if (!r.width || !r.height) continue; const c = colOf(r.left); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const kcs = getComputedStyle(k);
    let h = (parseFloat(kcs.paddingTop) || 0) + (parseFloat(kcs.paddingBottom) || 0);
    for (const c of k.children) { const ccs = getComputedStyle(c); if (ccs.position === "absolute" || ccs.display === "none") continue; for (const r of c.getClientRects()) h += r.height; h += (parseFloat(ccs.marginTop) || 0) + (parseFloat(ccs.marginBottom) || 0); }
    if (!k.children.length) h = k.getBoundingClientRect().height;
    return { c0, c1, h };
  };
  const toSpreadStart = (k) => {
    k.classList.add("pg-brk");
    for (let t = 0; t < 2; t++) {
      const sp = span(k); if (sp.c1 < 0 || sp.c0 % 2 === 0) return;
      const sp0 = document.createElement("div"); sp0.className = "pg-sp"; sp0.setAttribute("aria-hidden", "true");
      F.insertBefore(sp0, k);
    }
  };
  for (const k of [...F.children]) {
    if (k.classList.contains("pg-sp")) continue;
    let sp = span(k);
    if (sp.c1 < 0) continue;
    if (Math.floor(sp.c0 / 2) === Math.floor(sp.c1 / 2)) {
      /* aynı açılımda karşı sayfaya yalnız küçük bir artık (bir düğme, bir satır) taşıyorsa bölüm biraz küçülüp tek sayfada kalır */
      if (sp.c1 === sp.c0 + 1 && sp.h * 0.8 <= colH) {
        let tail = 0;
        for (const c of k.children) for (const r of c.getClientRects()) if (r.width && r.height && colOf(r.left) === sp.c1) tail += r.height;
        if (tail <= colH * 0.4) {
          let z = 1;
          for (let t = 0; t < 5; t++) {
            sp = span(k); if (sp.c0 === sp.c1) break;
            z = Math.floor(z * Math.min(0.97, (colH * 0.96) / Math.max(1, sp.h)) * 1000) / 1000;
            if (z < 0.8) { pgClearZoom(k); const i = st.zoomed.indexOf(k); if (i >= 0) st.zoomed.splice(i, 1); break; }
            pgSetZoom(k, z); if (!st.zoomed.includes(k)) st.zoomed.push(k);
          }
        }
      }
      continue;
    }
    if (sp.h * PG.SECZ > 2 * colH) {
      /* tek açılıma sığmayan uzun bölüm: yazılar biraz küçülünce belirgin şekilde daha az sayfa tutuyorsa küçülür (ızgaranın sütuna iki sırası girer) */
      const base = sp.c1 - sp.c0 + 1;
      if (base < 4) continue;
      let best = 1, bestN = base;
      for (const z of [0.88, 0.8, PG.MINZ, 0.7]) {
        pgSetZoom(k, z); const s2 = span(k), n = s2.c1 - s2.c0 + 1;
        if (n <= bestN - Math.max(2, Math.ceil(bestN * 0.2))) { best = z; bestN = n; }
      }
      if (best < 1) { pgSetZoom(k, best); st.zoomed.push(k); } else pgClearZoom(k);
      continue;
    }
    /* tek sütuna biraz küçülerek sığabiliyorsa yalnızca sonraki sütuna geçer (sağ sayfa boş kalmaz) */
    if (sp.h * PG.SECZ <= colH) {
      k.classList.add("pg-brk");
      let z = 1;
      for (let t = 0; t < 5; t++) {
        sp = span(k);
        if (sp.c0 === sp.c1) break;
        z = Math.floor(z * Math.min(0.96, (colH * 0.95) / Math.max(1, sp.h)) * 1000) / 1000;
        if (z < PG.SECZ) { pgSetZoom(k, PG.SECZ); if (!st.zoomed.includes(k)) st.zoomed.push(k); break; }
        pgSetZoom(k, z); if (!st.zoomed.includes(k)) st.zoomed.push(k);
      }
      continue;
    }
    toSpreadStart(k);
    let z = 1;
    for (let t = 0; t < 5; t++) {
      sp = span(k);
      if (Math.floor(sp.c0 / 2) === Math.floor(sp.c1 / 2)) break;
      z = Math.floor(z * Math.min(0.96, (2 * colH * 0.93) / Math.max(1, sp.h)) * 1000) / 1000;
      if (z < PG.SECZ) { pgSetZoom(k, PG.SECZ); if (!st.zoomed.includes(k)) st.zoomed.push(k); break; }
      pgSetZoom(k, z); if (!st.zoomed.includes(k)) st.zoomed.push(k);
    }
  }
  let maxR = 0;
  for (const k of F.querySelectorAll(":scope > *, :scope > * > *")) for (const r of k.getClientRects()) if (r.width > 0 && r.height > 0) maxR = Math.max(maxR, r.left - left);
  const nCol = Math.floor((maxR + 1) / stride) + 1;
  st.n = Math.max(1, Math.ceil(nCol / 2)); st.spread = W + gap; st.top = top;
  PG.state.set(cols, st);
  if (st.n < 2) { bar.remove(); st.bar = null; pgMeasured(cols, st); return; }
  cols.classList.add("pg-on", "pg-box");
  pgShow(cols, Math.min(keep, st.n - 1));
}
function pgMakeBar() {
  const bar = document.createElement("div");
  bar.className = "pg-bar"; bar.setAttribute("role", "navigation"); bar.setAttribute("aria-label", "Sayfalar");
  bar.innerHTML = `<button type="button" class="pg-b" data-pgd="-1" aria-label="Önceki sayfa"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><span class="pg-n" aria-live="polite"></span><button type="button" class="pg-b" data-pgd="1" aria-label="Sonraki sayfa"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>`;
  return bar;
}
function pgBarState(st, i) {
  const n = st.n;
  st.bar.querySelector(".pg-n").innerHTML = (n <= 7 ? Array.from({ length: n }, (_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("") : "") + `<b>${i + 1}</b><span>/ ${n}</span>`;
  st.bar.querySelector('[data-pgd="-1"]').disabled = i === 0;
  st.bar.querySelector('[data-pgd="1"]').disabled = i === n - 1;
  st.bar.classList.toggle("last", i === n - 1);
}

function pgFit0(box) {
  if (box.matches(".bk-cols.flow")) { pgFlowFit(box); return; }
  pgReset(box);
  if (!box.getClientRects().length || box.clientHeight < 40 || box.closest(".pg-off")) return;
  if (!PG.seen.has(box)) { PG.seen.add(box); PG.ro && PG.ro.observe(box); }
  /* kendisi kaydırmayan kutular (taşan süsler, oklar) dokunulmadan kalır */
  box.classList.remove("pg-box");
  if (!/auto|scroll|hidden/.test(getComputedStyle(box).overflowY) || box.scrollHeight <= box.clientHeight + 1) return;
  box.classList.add("pg-box");
  const st = { vis: new Map(), zoomed: [], atoms: [], atomOf: new Map(), n: 1, i: 0, bar: null, lock: false, lockPrev: "", acc: 0, t: 0 };
  PG.state.set(box, st);
  const H0 = box.clientHeight;
  st.h0 = H0;
  /* içeriğe göre boyu değişen kutular (pencereler) sayfa değişirken zıplamasın */
  if (!box.matches(".panel, .bk-pg") && !box.style.height) {
    st.lock = true; st.lockPrev = box.style.height; box.style.height = H0 + "px";
    /* boyu kilitli kutu kendisi büyüyemez: kabı büyüyünce (panel açılınca, ekran dönünce) yeniden ölçülsün */
    const par = box.parentElement;
    if (par && PG.ro) { PG.parOf.set(par, box); if (!PG.seen.has(par)) { PG.seen.add(par); PG.ro.observe(par); } }
  }
  const kids = pgKids(box);
  const fixedH = () => pgFixed(box);

  /* 1) hafif küçültme */
  let fixed = fixedH(), z = 1;
  const S0 = box.scrollHeight;
  for (let k = 0; k < 4; k++) {
    const S = box.scrollHeight;
    if (S <= H0 + 1) break;
    z *= Math.max(0.01, H0 - fixed - 4) / Math.max(1, S - fixed);
    z = Math.floor(z * 1000) / 1000;
    if (z < PG.MINZ) break;
    for (const c of kids) { pgSetZoom(c, z); if (!st.zoomed.includes(c)) st.zoomed.push(c); }
  }
  if (z >= PG.MINZ && box.scrollHeight <= H0 + 1) { box.classList.add("pg-z"); pgMeasured(box, st); return; }
  for (const c of st.zoomed) pgClearZoom(c);
  st.zoomed = [];
  /* yazı küçülünce kısalmayan (resimli) içerik: bütünüyle orantılı küçült */
  let f = Math.max(0.01, H0 - fixed - 4) / Math.max(1, S0 - fixed);
  for (let k = 0; k < 3 && f >= PG.MINZ; k++) {
    f = Math.floor(f * 1000) / 1000;
    for (const c of kids) { pgSetZoom(c, f, f); if (!st.zoomed.includes(c)) st.zoomed.push(c); }
    const S = box.scrollHeight;
    if (S <= H0 + 1) { box.classList.add("pg-z"); pgMeasured(box, st); return; }
    f *= Math.max(0.01, H0 - fixed - 4) / Math.max(1, S - fixed);
  }
  for (const c of st.zoomed) pgClearZoom(c);
  st.zoomed = [];

  /* 2) sayfalara böl */
  const bar = pgMakeBar();
  const foot = [...box.children].find((c) => c.matches(".modal-foot, .ph-home"));
  box.insertBefore(bar, foot || null);
  st.bar = bar;
  box.classList.add("pg-on");
  /* sayfa çubuğu ve alt düğmeler kutunun dibinde dursun */
  { const cs = getComputedStyle(box); if (cs.display === "block" || (/flex/.test(cs.display) && cs.flexDirection === "column")) box.classList.add("pg-flex"); }
  fixed = fixedH();
  const br = box.getBoundingClientRect(), s = box.offsetHeight ? br.height / box.offsetHeight : 1;
  /* içteki sabit parçalar (iç kutunun sekmeleri gibi): her sayfada görünür, yükseklikleri sayfadan düşülür */
  const deep = new Set([...box.querySelectorAll(PG.PIN)].filter((pn) => {
    /* yalnız kutunun hemen içindeki iç kutunun (pencere gövdesi) sabit parçaları */
    if (pn.parentElement === box || pn.classList.contains("pg-bar") || !pn.parentElement.matches(PG.BOX) || pn.parentElement.parentElement !== box) return false;
    for (let n = pn.parentElement; n && n !== box; n = n.parentElement) if (n.classList.contains("pg-on") || n.classList.contains("pg-off")) return false;
    const pcs = getComputedStyle(pn);
    return pcs.display !== "none" && pcs.position !== "absolute" && pcs.position !== "fixed";
  }));
  let deepH = 0;
  for (const pn of deep) { const pcs = getComputedStyle(pn); deepH += pn.getBoundingClientRect().height / s + (parseFloat(pcs.marginTop) || 0) + (parseFloat(pcs.marginBottom) || 0); }
  const H = H0 - fixed - 2 - deepH;
  if (H < 48) {
    /* kutu çok küçük: bölmek yerine hepsini küçült */
    bar.remove(); st.bar = null; box.classList.remove("pg-on", "pg-flex");
    pgShrink(box, st, kids, H0, fixed);
    pgMeasured(box, st);
    return;
  }

  /* küçük kutularda sayfalar da biraz sıkı dizilir: daha az sayfa */
  st.pz = H0 < 470 ? 0.9 : 1;
  if (st.pz < 1) for (const c of kids) { pgSetZoom(c, st.pz); st.zoomed.push(c); }

  /* parçaları sırayla sayfalara yerleştir; sığmayan bir kabın içine inilerek sayfanın kalan boşluğu doldurulur */
  const atoms = [];
  let page = 0, start = null, last = null;
  const meas = (el, cs) => {
    const r = el.getBoundingClientRect();
    return { el, rt: r.top / s, top: (r.top - (parseFloat(cs.marginTop) || 0)) / s, bot: (r.bottom + (parseFloat(cs.marginBottom) || 0)) / s, pg: 0 };
  };
  const flow = (el, cs) => cs.display !== "none" && cs.position !== "absolute" && cs.position !== "fixed";
  /* boyu içeriğinden bağımsız iç kutu (telefon ekranı gibi) ya da kendi sayfaları olan iç kutu bölünmez */
  const fixedBox = (el) => {
    if (!el.matches(PG.BOX)) return false;
    if (el.classList.contains("pg-on") || el.classList.contains("pg-z")) return true;
    const h = el.offsetHeight; if (h < 60) return false;
    el.classList.add("pg-probe"); const h2 = el.offsetHeight; el.classList.remove("pg-probe");
    return h2 >= h - 1;
  };
  const splittable = (el, cs) => !el.matches(PG.ATOM) && !/inline/.test(cs.display) && [...el.children].some((c) => flow(c, getComputedStyle(c))) && !fixedBox(el);
  const put = (a) => { a.pg = page; atoms.push(a); last = a; };
  const breaks = new Set(), glue = new Set(), kwn = new Set(), taken = new Set();
  /* menü pencerelerinde (pg-pack) sığmayan bölüm yeni sayfaya geçerken sayfanın kalan boşluğu
     sonraki küçük bölümlerle doldurulur: yarısı boş sayfa kalmaz */
  const pack = box.classList.contains("pg-pack");
  const fill = (el) => {
    if (!pack || el.parentElement !== box || !last || last.pg !== page) return;
    let room = H - (last.bot - start);
    if (room < H * 0.2) return;
    for (let j = kids.indexOf(el) + 1; j < kids.length && room >= 40; j++) {
      const c = kids[j];
      if (taken.has(c) || breaks.has(c) || glue.has(c) || c.matches(PG.HEAD)) continue;
      const ccs = getComputedStyle(c); if (!flow(c, ccs)) continue;
      const a = meas(c, ccs), h = a.bot - a.top;
      if (h > room) continue;
      taken.add(c); put(a); room -= h;
    }
  };
  const place = (el) => {
    if (el.matches(".pg-bar") || deep.has(el) || taken.has(el)) return;
    const cs = getComputedStyle(el);
    if (!flow(el, cs)) return;
    const a = meas(el, cs);
    if (start === null) start = a.top;
    if (breaks.has(el) && last && last.pg === page) { page++; start = a.top; put(a); return; }
    if (glue.has(el)) { put(a); return; }
    const sameRow = last && Math.abs(a.rt - last.rt) < 2;
    /* ara başlık sayfanın dibinde tek başına kalmaz: altındaki bölüm (bölünmeyecekse tamamı, yoksa ilk satırı) sığmıyorsa onunla birlikte sonraki sayfaya geçer */
    if (!sameRow && last && last.pg === page && a.bot - start <= H && el.matches(PG.HEAD)) {
      const nx = el.nextElementSibling, ncs = nx && getComputedStyle(nx);
      if (nx && flow(nx, ncs)) {
        const nr = nx.getBoundingClientRect(), nh = nr.height / s;
        const need = nh * PG.SECZ <= H * (st.pz || 1) || !splittable(nx, ncs) ? nh * PG.GLUEZ : Math.min(nh, 56);
        if (nr.top / s + need - start > H) { kwn.add(el); page++; start = a.top; put(a); return; }
      }
    }
    if (sameRow || a.bot - start <= H) { put(a); return; }
    const sp = splittable(el, cs);
    /* bir bölüm (kart, liste) biraz küçülerek tek sayfaya sığıyorsa bölünmez: yeni sayfaya geçer */
    if (!sp || (a.bot - a.top) * PG.SECZ <= H * (st.pz || 1)) {
      /* sayfada yalnız kısa bir giriş (başlık kartı) kaldıysa ve bölüm biraz küçülünce yanına sığıyorsa aynı sayfada kalır: yarısı boş sayfa olmaz */
      if (last && last.pg === page && !(last.bot - start < H * 0.4 && (a.bot - start) * PG.GLUEZ <= H)) { fill(el); page++; start = a.top; }
      put(a); return;
    }
    /* çok uzun bölüm: sayfanın kalan boşluğundan başlayarak parça parça dizilir; menü penceresinde kalan boşluk
       azsa bölüm yeni sayfada başlar, boşluk küçük bölümlerle dolar */
    const room = H - (a.top - start);
    if (last && (room <= 56 || (pack && el.parentElement === box && last.pg === page && room < H * 0.45))) { fill(el); page++; start = a.top; }
    for (const c of [...el.children]) place(c);
  };
  /* sabit parçalar (alt sekmeler, başlık) ölçerken akıştan çıkarılır; yükseklikleri zaten ayrıldı */
  const pins = [...box.children].filter((c) => c.matches(PG.PIN));
  pins.forEach((c) => c.classList.add("pg-off"));
  for (const c of kids) place(c);
  /* bir kabın yalnızca başı (başlık, etiket) sayfanın dibinde kaldıysa o baş da sonraki sayfaya geçer */
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (let i = 0; i < atoms.length - 1; i++) {
      const a = atoms[i], b = atoms[i + 1];
      if (b.pg === a.pg) continue;
      /* ara başlık altındakiyle birlikte bilerek sonraki sayfaya geçtiyse üstteki parça yerinde kalır */
      if (kwn.has(b.el)) continue;
      let c = a.el.parentElement; while (c && c !== box && !c.contains(b.el)) c = c.parentElement;
      if (!c || c === box) continue;
      let j = i; while (j > 0 && atoms[j - 1].pg === a.pg && c.contains(atoms[j - 1].el)) j--;
      const onPage = atoms.filter((x) => x.pg === a.pg).length;
      if (a.bot - atoms[j].top > H * 0.3) continue;
      if (i - j + 1 >= onPage) {
        /* sayfada yalnız bir başlık kaldıysa ardından geleni yanına al; sığmazsa sayfa biraz küçülür */
        if (!glue.has(b.el)) { glue.add(b.el); moved = true; }
        continue;
      }
      breaks.add(atoms[j].el); moved = true;
    }
    if (!moved) {
      /* birkaç satırlık bir artık kendi sayfasında kalmaz: önceki sayfa biraz küçülerek onu da alır */
      const ext = [];
      for (const x of atoms) { const e = ext[x.pg] || (ext[x.pg] = { t: Infinity, b: -Infinity }); e.t = Math.min(e.t, x.top); e.b = Math.max(e.b, x.bot); }
      for (let k = 1; k < ext.length; k++) {
        const e = ext[k], pv = ext[k - 1];
        if (!e || !pv || e.b - e.t >= H * 0.12 || (e.b - pv.t) * PG.GLUEZ > H) continue;
        for (const x of atoms) if (x.pg === k && !glue.has(x.el)) { glue.add(x.el); moved = true; }
      }
    }
    if (!moved) break;
    atoms.length = 0; page = 0; start = null; last = null; kwn.clear(); taken.clear();
    for (const c of kids) place(c);
  }
  pins.forEach((c) => c.classList.remove("pg-off"));
  st.n = atoms.length ? atoms[atoms.length - 1].pg + 1 : 1; st.atoms = atoms;
  if (deep.size) {
    const all = Array.from({ length: st.n }, (_, k) => k);
    for (const pn of deep) for (let n = pn; n && n !== box; n = n.parentElement) { let set = st.vis.get(n); if (!set) st.vis.set(n, (set = new Set())); all.forEach((k) => set.add(k)); }
  }
  for (const a of atoms) {
    st.atomOf.set(a.el, a.pg);
    for (let n = a.el; n && n !== box; n = n.parentElement) {
      let set = st.vis.get(n); if (!set) st.vis.set(n, (set = new Set()));
      set.add(a.pg);
    }
  }
  if (st.n < 2) {
    /* bölünemedi (tek uzun parça): küçült */
    bar.remove(); st.bar = null; box.classList.remove("pg-on", "pg-flex");
    pgShrink(box, st, kids, H0, fixedH());
    pgMeasured(box, st);
    return;
  }
  pgMeasured(box, st);
  pgShow(box, Math.min(pgRecall(box), st.n - 1));
}

/* her sayfada duran parçaların (başlık, alt düğmeler, sayfa çubuğu) ve iç boşlukların toplam yüksekliği */
function pgFixed(box) {
  const cs = getComputedStyle(box), br = box.getBoundingClientRect(), s = box.offsetHeight ? br.height / box.offsetHeight : 1;
  let f = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  for (const c of box.children) {
    if (!c.matches(PG.PIN)) continue;
    const ccs = getComputedStyle(c);
    if (ccs.display === "none" || ccs.position === "absolute" || ccs.position === "fixed") continue;
    /* çubuğun üst boşluğu esnek (auto) olabilir; ölçerken yalnızca asıl boşluğu say */
    const mt = c.classList.contains("pg-bar") ? Math.min(8, parseFloat(ccs.marginTop) || 0) : (parseFloat(ccs.marginTop) || 0);
    f += c.getBoundingClientRect().height / s + mt + (parseFloat(ccs.marginBottom) || 0);
  }
  return f;
}
/* tüm görünür parçaları kutuya sığacak kadar küçültür */
function pgShrink(box, st, kids, H0, fixed) {
  /* sayfanın o anki görünüşü bütünüyle (genişliğiyle) küçültülür; böylece resimler de kısalır */
  const vis = kids.filter((c) => !c.classList.contains("pg-off") && c !== st.bar);
  if (!vis.length) return;
  const pz = st.pz || 1;
  /* önce yalnız yazılar küçülür (genişlik korunur, satırlar yeniden dizilir) */
  let z = 1;
  for (let k = 0; k < 4 && box.scrollHeight > H0 + 1; k++) {
    z = Math.floor(z * (Math.max(1, H0 - fixed - 3) / Math.max(1, box.scrollHeight - fixed)) * 1000) / 1000;
    if (z * pz < PG.SECZ) break;
    for (const c of vis) { pgSetZoom(c, pz * z); if (!st.zoomed.includes(c)) st.zoomed.push(c); }
  }
  if (box.scrollHeight <= H0 + 1) return;
  for (const c of vis) pgSetZoom(c, pz);
  /* resimli içerik yazıyla kısalmaz: sayfa bütünüyle orantılı küçülür */
  let f = 1;
  for (let k = 0; k < 5 && box.scrollHeight > H0 + 1; k++) {
    f = Math.max(0.35 / pz, Math.floor(f * (Math.max(1, H0 - fixed) / Math.max(1, box.scrollHeight - fixed)) * 1000) / 1000);
    for (const c of vis) { pgSetZoom(c, pz * f, f); if (!st.zoomed.includes(c)) st.zoomed.push(c); }
    if (f <= 0.35 / pz) break;
  }
}
function pgMeasured(box, st) { st.w = box.clientWidth; st.h = box.clientHeight; }

function pgShow(box, i, dir) {
  const st = PG.state.get(box); if (!st || !st.bar) return;
  i = Math.max(0, Math.min(st.n - 1, i));
  st.i = i; pgRemember(box, i);
  if (st.flow) {
    st.flow.scrollLeft = Math.round(i * st.spread);
    pgBarState(st, i); pgMeasured(box, st);
    if (dir && !(typeof fxReduced === "function" && fxReduced()) && st.flow.animate) st.flow.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    if (box.pgHook) try { box.pgHook(i); } catch (e) { console.warn(e); }
    return;
  }
  for (const el of st.zoomed) pgClearZoom(el);
  st.zoomed = [];
  if (st.pz < 1) for (const c of pgKids(box)) if (c !== st.bar) { pgSetZoom(c, st.pz); st.zoomed.push(c); }
  for (const [el, set] of st.vis) el.classList.toggle("pg-off", !set.has(i));
  pgFitInner(box);
  /* güvenlik: sayfa yine de taşarsa o sayfayı biraz küçült */
  { const thaw = pgFreeze(box);
    try { if (box.scrollHeight > box.clientHeight + 1) pgShrink(box, st, pgKids(box), box.clientHeight, pgFixed(box)); } finally { thaw(); } }
  pgBarState(st, i);
  pgMeasured(box, st);
  if (box.pgHook) try { box.pgHook(i); } catch (e) { console.warn(e); }
  if (dir && !(typeof fxReduced === "function" && fxReduced())) {
    for (const k of pgKids(box)) if (!k.classList.contains("pg-off") && k.animate) k.animate([{ opacity: 0.25, transform: `translateY(${dir > 0 ? 10 : -10}px)` }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
  }
}
/* bu sayfada yeni görünen iç kutular (telefon ekranı gibi) beklemeden sayfalanır: yarım içerik bir an bile görünmesin */
function pgFitInner(box) {
  for (const nb of box.querySelectorAll(PG.BOX)) {
    if (!nb.getClientRects().length) continue;
    const st = PG.state.get(nb);
    if (st ? st.w === nb.clientWidth && st.h === nb.clientHeight : nb.scrollHeight <= nb.clientHeight + 1) continue;
    try { pgFit(nb); } catch (e) { console.warn(e); }
  }
}
function pgGo(box, d) {
  const st = box && PG.state.get(box); if (!st || !st.bar) return false;
  const j = st.i + d;
  if (j < 0 || j >= st.n) return false;
  pgShow(box, j, d);
  if (typeof SFX !== "undefined" && SFX.click) SFX.click();
  return true;
}
/* bir öğenin bulunduğu sayfaya geç (öğretici vurgusu, "göster" bağlantıları) */
function pgReveal(el) {
  for (let box = el.closest(".pg-on"); box; box = box.parentElement && box.parentElement.closest(".pg-on")) {
    const st = PG.state.get(box); if (!st) continue;
    if (st.flow) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(st.flow);
      const x = r.left - st.flow.getBoundingClientRect().left - (parseFloat(cs.paddingLeft) || 0) + st.flow.scrollLeft;
      const sp = Math.floor((x + 2) / st.spread);
      if (sp >= 0 && sp < st.n && sp !== st.i) pgShow(box, sp);
      continue;
    }
    let p = -1;
    for (let n = el; n && n !== box; n = n.parentElement) { const v = st.atomOf.get(n); if (v != null) { p = v; break; } }
    if (p < 0) for (const a of st.atoms) if (el.contains(a.el)) { p = a.pg; break; }
    if (p >= 0 && p !== st.i) pgShow(box, p);
  }
}
/* bir öğenin bulunduğu sayfa (en dıştaki sayfalı kutuda); sayfalama yoksa 0 */
function pgPageOf(el, box) {
  box = box || el.closest(".pg-on"); if (!box) return 0;
  const st = PG.state.get(box); if (!st || !st.bar) return 0;
  if (st.flow) {
    const r = el.getClientRects()[0]; if (!r) return -1;
    const cs = getComputedStyle(st.flow);
    const x = r.left - st.flow.getBoundingClientRect().left - (parseFloat(cs.paddingLeft) || 0) + st.flow.scrollLeft;
    return Math.max(0, Math.min(st.n - 1, Math.floor((x + 2) / st.spread)));
  }
  for (let n = el; n && n !== box; n = n.parentElement) { const v = st.atomOf.get(n); if (v != null) return v; }
  for (const a of st.atoms) if (el.contains(a.el)) return a.pg;
  return -1;
}
const pgSIV = Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView = function (o) { try { pgReveal(this); } catch (e) {} return pgSIV.call(this, o); };

/* yatayda taşan şeritler (üst çubuktaki göstergeler) kaydırılmaz, küçülür */
PG.HBOX = ".hud-stats";
function pgHFit(box) {
  if (!box.isConnected || !box.clientWidth) return;
  const kids = [...box.children];
  kids.forEach((c) => (c.style.zoom = ""));
  for (let k = 0; k < 3 && box.scrollWidth > box.clientWidth + 1; k++) {
    const cur = parseFloat(kids[0] && kids[0].style.zoom) || 1;
    const z = Math.max(0.55, Math.floor(cur * (box.clientWidth / box.scrollWidth) * 1000) / 1000);
    kids.forEach((c) => (c.style.zoom = String(z)));
  }
}
function pgHFitAll() { document.querySelectorAll(PG.HBOX).forEach(pgHFit); }

/* sıradaki kutuları en içtekinden başlayarak sığdır */
function pgFlush(set) {
  const list = [...set].filter((b) => b.isConnected);
  set.clear();
  list.sort((a, b) => pgDepth(b) - pgDepth(a));
  for (const b of list) { try { pgFit(b); } catch (e) { console.warn(e); } }
}
function pgQueueUp(el) { for (let b = el && el.closest(PG.BOX); b; b = b.parentElement && b.parentElement.closest(PG.BOX)) PG.q.add(b); }
function pgRefitAll() { pgHFitAll(); document.querySelectorAll(PG.BOX).forEach((b) => PG.q.add(b)); pgFlush(PG.q); }

const pgClassDiff = (a, b) => {
  const A = new Set(String(a || "").split(/\s+/).filter((x) => x && !x.startsWith("pg-"))), B = new Set(String(b || "").split(/\s+/).filter((x) => x && !x.startsWith("pg-")));
  if (A.size !== B.size) return true;
  for (const x of A) if (!B.has(x)) return true;
  return false;
};
PG.mo = new MutationObserver((recs) => {
  for (const r of recs) {
    const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
    if (!t || t.closest(".pg-bar, .pg-quiet")) continue;
    if (r.type === "attributes") {
      if (r.attributeName === "class" ? !pgClassDiff(r.oldValue, t.getAttribute("class")) : false) continue;
      if (t.closest(PG.BOX) || t.querySelector(PG.BOX)) { pgQueueUp(t); t.querySelectorAll && t.querySelectorAll(PG.BOX).forEach((b) => PG.q.add(b)); }
      continue;
    }
    const hb = t.closest(PG.HBOX); if (hb && !PG.hq) { PG.hq = true; queueMicrotask(() => { PG.hq = false; pgHFit(hb); }); }
    let rel = false;
    for (const n of r.addedNodes) if (n.nodeType === 1 && !n.classList.contains("pg-bar") && !n.classList.contains("pg-sp")) { rel = true; if (n.matches(PG.BOX)) PG.q.add(n); n.querySelectorAll(PG.BOX).forEach((b) => PG.q.add(b)); }
    for (const n of r.removedNodes) if (n.nodeType === 1 && !n.classList.contains("pg-bar") && !n.classList.contains("pg-sp")) rel = true;
    if (rel) pgQueueUp(t);
  }
  if (PG.q.size) pgFlush(PG.q);
});
PG.mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "open"], attributeOldValue: true });

/* boyut değişince (panel büyütüldü, ekran döndü) yeniden hesapla; sürüklerken bekle */
if (window.ResizeObserver) PG.ro = new ResizeObserver((ents) => {
  for (const e of ents) {
    const t = e.target, kid = PG.parOf.get(t);
    if (kid) {
      const sz = t.clientWidth + "x" + t.clientHeight, old = PG.psz.get(t); PG.psz.set(t, sz);
      if (old && old !== sz && kid.isConnected && PG.state.has(kid)) { PG.roQ.add(kid); PG.roP.add(kid); }
      if (!t.matches(PG.BOX)) continue;
    }
    const st = PG.state.get(t);
    if (st && st.w === t.clientWidth && st.h === t.clientHeight) continue;
    if (t.matches(PG.BOX)) PG.roQ.add(t);
  }
  if (!PG.roQ.size) return;
  clearTimeout(PG.roT);
  PG.roT = setTimeout(function run() {
    if (document.querySelector(".side.dragging")) { PG.roT = setTimeout(run, 120); return; }
    /* bu arada (geçiş bitince) zaten yeniden hesaplanmış kutular atlanır */
    for (const t of PG.roQ) { const st = PG.state.get(t); if (!PG.roP.has(t) && st && st.w === t.clientWidth && st.h === t.clientHeight) PG.roQ.delete(t); }
    PG.roP.clear();
    pgFlush(PG.roQ);
  }, 110);
});
/* panelin boyu geçişle değişip geri dönünce (yarım → tam) ara kare çizilmeyebilir: geçiş bitince boy farklıysa yeniden hesapla */
const pgTrEnd = (e) => {
  if (e.propertyName !== "height") return;
  const t = e.target; if (!t.matches || !t.matches(PG.BOX)) return;
  /* iptal edilen geçişte yeni geçiş hemen başlar: bir kare sonra bak */
  requestAnimationFrame(() => {
    if (!t.isConnected || (t.getAnimations && t.getAnimations().some((a) => a.transitionProperty === "height"))) return;
    const st = PG.state.get(t);
    if (st ? st.h0 === t.clientHeight : t.scrollHeight <= t.clientHeight + 1) return;
    PG.q.add(t); pgFlush(PG.q);
  });
};
document.addEventListener("transitionend", pgTrEnd);
document.addEventListener("transitioncancel", pgTrEnd);
let pgWinT = 0;
addEventListener("resize", () => { clearTimeout(pgWinT); pgWinT = setTimeout(pgRefitAll, 150); });
if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => pgRefitAll()); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => { clearTimeout(pgWinT); pgWinT = setTimeout(pgRefitAll, 60); }); }
/* resimler peş peşe yüklenince her biri için ayrı ayrı değil, kısa bir bekleyişten sonra bir kez yeniden hesaplanır */
let pgImgT = 0;
document.addEventListener("load", (e) => { if (e.target && e.target.tagName === "IMG") { pgQueueUp(e.target); clearTimeout(pgImgT); pgImgT = setTimeout(() => pgFlush(PG.q), 80); } }, true);

/* gezinme: düğmeler, tekerlek, parmakla yukarı-aşağı */
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest(".pg-bar [data-pgd]");
  if (!b) return;
  e.stopPropagation(); e.preventDefault();
  pgGo(b.closest(".pg-on"), +b.dataset.pgd);
}, true);
document.addEventListener("wheel", (e) => {
  const box = e.target.closest && e.target.closest(".pg-on"); if (!box) return;
  const st = PG.state.get(box); if (!st) return;
  const now = performance.now();
  if (now - st.t > 600) st.acc = 0;
  st.acc += e.deltaY; st.t2 = now;
  if (Math.abs(st.acc) > 70 && now - (st.flip || 0) > 380) { if (pgGo(box, st.acc > 0 ? 1 : -1)) st.flip = now; st.acc = 0; }
  st.t = now;
}, { passive: true });
let pgTouch = null;
document.addEventListener("touchstart", (e) => {
  const box = e.touches.length === 1 && e.target.closest && !e.target.closest("input, textarea, select, [data-noswipe]") && e.target.closest(".pg-on");
  pgTouch = box ? { box, x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null;
}, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!pgTouch) return;
  const c = e.changedTouches[0], dx = c.clientX - pgTouch.x, dy = c.clientY - pgTouch.y, dt = performance.now() - pgTouch.t, box = pgTouch.box;
  pgTouch = null;
  if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.5 && dt < 800) pgGo(box, dy < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener("touchcancel", () => (pgTouch = null), { passive: true });
