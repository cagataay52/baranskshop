/* SANDIK — ay sonu özeti: ayın olaylarını tek ekranda toplar (anket, hazine, yatırımlar, belediyeler,
   reklam, meclis, gündem, önümüzdeki ay). Kapatınca sıradaki olay açılır. Menüden kapatılabilir. */

const sumEnabled = () => { try { return localStorage.getItem("sandik_sum") !== "0"; } catch (e) { return true; } };
function setSumEnabled(on) { try { localStorage.setItem("sandik_sum", on ? "1" : "0"); } catch (e) {} }

const SUM_KIND_RANK = ["secim", "iktidar", "parti", "meclis", "medya", "yatirim", "rakip", "miting", "ekonomi", "uyari", "anket", "genel"];
/* onEndTurn: endTurn'den önce ve sonra toplananlar */
function collectTurn(res, pre, ach, autoDone) {
  const idx = pre.newsTop ? S.news.indexOf(pre.newsTop) : -1;
  const news = S.news.slice(0, idx >= 0 ? idx : 8);
  return {
    y: pre.y, m: pre.m, before: pre.share, after: S.polls[S.polls.length - 1].s.p, money0: pre.money,
    built: res.report.built.slice(), autoDone, bill: res.report.bill || null, news, ach: ach.map((a) => a.name),
    syn: (S.synNew || []).slice(),
    ad: S.adRep && S.adRep.t === S.turn - 1 ? S.adRep : null,
    mun: S.munRep && S.munRep.t === S.turn - 1 ? S.munRep : null,
  };
}

function sumSpark(n = 13) {
  const pts = S.polls.slice(-n).map((p) => p.s.p || 0);
  if (pts.length < 2) return "";
  const W = 120, H = 34, lo = Math.min(...pts), hi = Math.max(...pts), sp = Math.max(hi - lo, 0.004);
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, H - 3 - ((v - lo) / sp) * (H - 8)]);
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0], c = up ? "var(--up)" : "var(--down)", last = xy[xy.length - 1];
  return `<svg class="ts-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${line} L${W},${H} L0,${H} Z" fill="${up ? "rgba(61,220,151,.14)" : "rgba(229,72,77,.14)"}"/><path d="${line}" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.6" fill="${c}"/></svg>`;
}
function sumRank() {
  const ns = nationalShares(), ids = Object.keys(ns).filter((k) => ns[k] > 0).sort((a, b) => ns[b] - ns[a]);
  const rank = ids.indexOf("p") + 1, lead = ids[0];
  const provs = PLATES.filter((id) => leaderOf(id).id === "p").length;
  return { rank, lead, gap: lead === "p" ? (ns.p - ns[ids[1]]) : ns[lead] - ns.p, provs };
}
function sumHeadline(D) {
  const pick = D.news.filter((n) => n.kind !== "basarim").sort((a, b) => SUM_KIND_RANK.indexOf(a.kind) - SUM_KIND_RANK.indexOf(b.kind))[0];
  return pick ? pick.txt : "Siyasette sakin bir ay: gözler önümüzdeki gelişmelerde.";
}
function sumItems(D) {
  const it = [], P = PL(), rl = ribbonList();
  for (const b of D.built) {
    const pr = projById(b.k), may = S.prov[b.id].may;
    if (pr.tier === "bel" && may && !may.manual) continue;
    const lvl = (S.prov[b.id].done[pr.id] || 1) - 1, ri = rl.findIndex((r) => r.id === b.id && r.k === b.k);
    it.push({ ic: pr.icon, c: "#f5c400", t: `${PROVS[b.id].name}: ${projName(pr, lvl)} tamamlandı`, s: ri >= 0 ? "Açılış töreni yapabilirsin" : "Hizmete açıldı", btn: ri >= 0 ? `<button class="btn small ${S.ap >= 1 ? "" : "off"}" data-rb="${ri}">${icon("scissors", 14)} Tören</button>` : "" });
  }
  if (D.autoDone) it.push({ ic: "office", c: P.color, t: `Belediye başkanların ${D.autoDone} yatırımı açtı`, s: "Ayrıntılar belediye raporunda" });
  for (const x of D.syn) { const s = SYNERGIES.find((y) => y.id === x.s); if (s) it.push({ ic: "link", c: "#f5c400", t: `Sinerji: ${PROVS[x.id].name} artık bir ${s.name.toLocaleLowerCase("tr")}`, s: s.desc }); }
  if (D.mun) {
    const R = D.mun, parts = [];
    if (R.proj) parts.push(`${R.proj} proje başladı`);
    parts.push(`ortalama memnuniyet %${Math.round(R.hap)}`);
    it.push({ ic: "office", c: "#4f8cff", t: `Belediyeler: ${parts.join(", ")}`, s: R.newBad && R.newBad.length ? "" : "Başkanlar işini yapıyor" });
    if (R.newBad && R.newBad.length) {
      const ids = [...new Set(R.newBad.map((k) => +k.split(":")[0]))];
      it.push({ ic: "info", c: "#e5484d", bad: true, t: `${ids.slice(0, 3).map((id) => PROVS[id].name).join(", ")}${ids.length > 3 ? ` ve ${ids.length - 3} belediye daha` : ""} ilgini bekliyor`, s: "Parti sekmesindeki belediyeler kartına bak", btn: `<button class="btn small ghost" data-go="parti">Belediyeler</button>` });
    }
  }
  if (D.ad) {
    if (D.ad.noMoney) it.push({ ic: "megaphone", c: "#e5484d", bad: true, t: "Tanıtım ekibi reklam veremedi", s: "Hazinede para kalmadı" });
    else if (D.ad.spend) it.push({ ic: "megaphone", c: "#ff5fa2", t: `Tanıtım ekibi ${fmtMoney(D.ad.spend)} harcadı`, s: `Tahmini erişim ${Math.round(D.ad.reach)} milyon${D.ad.targets.length ? ` · ${D.ad.targets.length} ilde pano` : ""}` });
  }
  if (D.bill) it.push({ ic: "scale", c: D.bill.t.pass ? "#3ddc97" : "#e5484d", t: `Meclis: ${D.bill.law.name} ${D.bill.t.pass ? "kabul edildi" : "reddedildi"}`, s: `${D.bill.t.evet} evet · ${D.bill.t.hayir} hayır` });
  // rakiplerin bu ayki büyük hamleleri: ittifak, transfer, vaat paketi ve sana yönelik kampanya
  const rm = (S.rmoves || []).filter((x) => x.t === S.turn - 1 && (x.foe === "p" || ["hand", "users", "office", "coin"].includes(x.ic))).slice(0, 2);
  for (const x of rm) { const R = party(x.p); if (R) it.push({ ic: x.ic, c: R.color, bad: x.foe === "p", t: x.txt, s: x.foe === "p" ? "Rakip sana yükleniyor" : "Rakip hamlesi" }); }
  for (const a of D.ach) it.push({ ic: "trophy", c: "#ffc857", t: `Başarım: ${a}`, s: "Kariyer özetine eklendi" });
  return it;
}
function sumNewsHTML(D) {
  const skip = new Set(["yatirim", "basarim"]);
  const L = D.news.filter((n) => !skip.has(n.kind)).slice(0, 4);
  if (!L.length) return "";
  return `<h4>Gündem</h4><div class="ts-news">${L.map((n) => `<div class="k-${n.kind}"><span class="ni">${icon(NEWS_ICONS[n.kind] || "news", 15)}</span><span>${esc(n.txt)}</span></div>`).join("")}</div>`;
}
function sumNextHTML() {
  const chips = [];
  const mp = monthsTo(S.nextPres), ml = monthsTo(S.nextLocal);
  chips.push(`<span class="${mp <= 3 ? "hot" : ""}">${icon("ballot", 14)} Genel seçim: ${mp} ay</span>`);
  chips.push(`<span class="${ml <= 3 ? "hot" : ""}">${icon("office", 14)} Yerel seçim: ${ml} ay</span>`);
  if (S.nextKurultay) { const mk = monthsTo(S.nextKurultay); if (mk <= 6) chips.push(`<span class="${mk <= 2 ? "hot" : ""}">${icon("users", 14)} Kurultay: ${mk} ay</span>`); }
  const rb = ribbonList().length; if (rb) chips.push(`<span>${icon("scissors", 14)} Bekleyen tören: ${rb}</span>`);
  chips.push(`<span>${icon("bolt", 14)} ${S.ap} eylem puanı</span>`);
  return `<h4>Önümüzdeki ay</h4><div class="ts-next">${chips.join("")}</div>`;
}
function turnSummaryHTML(D) {
  const P = PL(), d = D.after - D.before, R = sumRank(), fin = S.fin || { net: 0 };
  const items = sumItems(D);
  const gapTxt = R.lead === "p" ? `Farkın ${nfTR1.format(R.gap * 100)} puan` : `${esc(party(R.lead).short)} ile fark ${nfTR1.format(R.gap * 100)}`;
  return `<div class="ts"><div class="ts-l">
  <div class="ts-paper"><div class="mast"><b>SANDIK GAZETESİ</b><span>${MONTHS[D.m]} ${D.y} · ay sonu</span></div><div class="ts-lead"><h2>${esc(sumHeadline(D))}</h2><figure>${renderAvatar(leaderLook(P), { crop: "head", w: 74, h: 74, bg: P.color, mood: d >= 0.002 ? "mutlu" : d <= -0.002 ? "uzgun" : null })}<figcaption>${esc(P.leader.name)}</figcaption></figure></div></div>
  <div class="ts-stats">
    <div class="ts-stat"><small>Anket</small><div class="v num"><span class="n">${fmtPct(D.after)}</span> ${Math.abs(d) < 0.0005 ? `<em class="flat">= 0,0</em>` : `<em class="${d >= 0 ? "up" : "down"}">${d >= 0 ? "▲" : "▼"} ${nfTR1.format(Math.abs(d * 100))}</em>`}</div>${sumSpark()}</div>
    <div class="ts-stat"><small>Hazine</small><div class="v num"><span class="n">${fmtMoney(S.money)}</span></div><span class="ts-sub ${fin.net >= 0 ? "up" : "down"}">${fin.net >= 0 ? "+" : "−"}${nfTR1.format(Math.abs(fin.net))} Mn bu ay</span></div>
    <div class="ts-stat"><small>Sıralama</small><div class="v num">${R.rank}. parti</div><span class="ts-sub">${gapTxt}${R.provs ? ` · ${R.provs} ilde önde` : ""}</span></div>
  </div>${typeof mktSumHTML === "function" ? mktSumHTML() : ""}</div><div class="ts-r">
  <h4>Bu ay</h4>${items.length ? `<div class="ts-items">${items.map((x) => `<div class="ts-item ${x.bad ? "bad" : ""}"><span class="ti" style="--c:${x.c}">${icon(x.ic, 17)}</span><div class="mp-n"><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</div>${x.btn || ""}</div>`).join("")}</div>` : `<p class="muted ts-calm">Sahada sakin bir ay geçti. Eylem puanlarını yeni hamlelere ayırabilirsin.</p>`}
  ${sumNewsHTML(D)}
  ${sumNextHTML()}
  </div></div>`;
}
function openTurnSummary(D) {
  UI.sumData = D;
  const ev = !!S.pendingEvent;
  openModal(`<div class="modal-body ts-body">${turnSummaryHTML(D)}</div>
  <div class="modal-foot ts-foot"><button class="linkbtn" data-off>Bu özeti gösterme</button><button class="btn primary" data-next>${ev ? `${icon("news", 16)} Gündeme geç` : "Devam"}</button></div>`, (root) => {
    root.classList.add("ts-modal");
    if (!D.shown) { const n = root.querySelectorAll(".ts-stat .n"); countUp(n[0], D.before, D.after, fmtPct, 1000); countUp(n[1], D.money0, S.money, fmtMoney, 1000); D.shown = true; }
    root.querySelector("[data-next]").addEventListener("click", sumContinue);
    root.querySelector("[data-off]").addEventListener("click", () => { setSumEnabled(false); toast("Ay sonu özeti kapandı. Menüden yeniden açabilirsin.", "ok"); sumContinue(); });
    root.querySelectorAll("[data-rb]").forEach((b) => b.addEventListener("click", () => {
      const r = actRibbon(+b.dataset.rb);
      if (!r.ok) { toast(r.msg, "bad"); SFX.bad(); return; }
      UI.map.pulse(r.r.id, PL().color);
      renderAll(); saveGame();
      UI.afterCer = () => openTurnSummary(UI.sumData);
      playRibbon(r.r, true);
    }));
    root.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
      UI.tab = b.dataset.go; UI.sel = null; UI.map.select(null);
      if (sheetMode()) sheetForTab(); else if (bookMode()) setBook(true);
      renderAll(); sumContinue();
    }));
  }, false);
}
function sumContinue() {
  closeModal();
  UI.sumData = null;
  if (S.pendingEvent) setTimeout(showEvent, 250);
}
/* özet kapalıyken eski bildirim akışı */
function turnToasts(D) {
  for (const b of D.built) {
    const pr = projById(b.k), may = S.prov[b.id].may;
    if (pr.tier === "bel" && may && !may.manual) continue;
    toast(`${PROVS[b.id].name}: ${projName(pr, (S.prov[b.id].done[pr.id] || 1) - 1)} tamamlandı.`, "ok");
  }
  munTurnToasts(D.autoDone);
  investTurnToasts();
  if (D.bill) toast(`Meclis: ${D.bill.law.name} ${D.bill.t.pass ? "kabul edildi" : "reddedildi"}.`, D.bill.t.pass ? "ok" : "");
  toast(`${fmtDate(S.date.y, S.date.m)} · Anket ${fmtPct(D.after)} (${D.after >= D.before ? "+" : ""}${nfTR1.format((D.after - D.before) * 100)})`, D.after >= D.before ? "ok" : "bad");
  D.ach.forEach((x) => toast(`Başarım: ${x}`, "ok"));
}

/* ---------- Ay sonu tahmini: tarihe dokununca açılır ---------- */
function forecastMonth() {
  const fin = monthFin(true), inc = fin.aidat + fin.bagis + fin.hazine, out = fin.gider + fin.bakim;
  let ad = typeof adBudget === "function" ? adBudget(inc, S.money + fin.net) : 0; // tanıtım ekibi bu ayın gelirinden pay alır
  if (ad < 0.05) ad = 0;
  const done = [];
  for (const id of PLATES) {
    const ps = S.prov[id];
    for (const b of ps.builds) if (b.by === "p" && b.left <= 1) { const pr = projById(b.k); if (pr) done.push({ id, n: projName(pr, ps.done[pr.id] || 0), tier: pr.tier }); }
    if (ps.offP && !ps.off) done.push({ id, n: "İl başkanlığı", tier: "parti" });
  }
  const alerts = typeof munAlerts === "function" ? myMuns().filter((id) => munAlerts(id).some((a) => a.lvl === "bad")).length : 0;
  const el = monthsTo(S.nextPres) <= monthsTo(S.nextLocal) ? { n: "Genel seçim", d: S.nextPres } : { n: "Yerel seçim", d: S.nextLocal };
  return { inc, out, ad, net: fin.net - ad, done, alerts, el: { n: el.n, m: monthsTo(el.d) - 1 } };
}
function eotPreviewHTML() {
  const left = monthDays(S.date.y, S.date.m) - timeDay();
  const F = forecastMonth(), nx = S.date.m === 11 ? { y: S.date.y + 1, m: 0 } : { y: S.date.y, m: S.date.m + 1 };
  const sg = (v) => (v >= 0 ? "+" : "−") + fmtMoney(Math.abs(v));
  const items = [];
  const shown = F.done.slice(0, 3);
  for (const d of shown) items.push(`<li class="t-${d.tier}">${icon("crane", 16)}<span><b>${esc(PROVS[d.id].name)}</b> · ${esc(d.n)} açılacak</span></li>`);
  if (F.done.length > 3) items.push(`<li>${icon("plus", 16)}<span>ve ${F.done.length - 3} yatırım daha</span></li>`);
  if (F.alerts) items.push(`<li class="warn">${icon("office", 16)}<span>${F.alerts} belediye dikkat istiyor</span></li>`);
  if (F.el.m >= 0 && F.el.m <= 2) items.push(`<li class="warn">${icon("ballot", 16)}<span>${F.el.m === 0 ? `${F.el.n} gelecek ay` : `${F.el.n}: ${F.el.m + 1} ay kaldı`}</span></li>`);
  return `<header><div><small>Ay sonu tahmini · ${left === 0 ? "bugün" : `${left} gün kaldı`}</small><b>Sırada ${fmtDate(nx.y, nx.m)}</b></div><button class="x" data-eot="x" aria-label="Kapat">${icon("close", 18)}</button></header>
  <div class="eot-ap"><span class="ap-dots">${Array.from({ length: S.apMax }, (_, i) => `<i class="${i < S.ap ? "on" : ""}"></i>`).join("")}</span><span>${S.ap ? `<b>${S.ap} eylem puanın</b> duruyor; gelecek aya geçmez.` : "Bu ayın bütün eylemleri yapıldı."}</span></div>
  <div class="eot-fin"><div><small>Gelir</small><b class="up">${sg(F.inc)}</b></div><div><small>Gider</small><b class="down">${sg(-F.out)}</b></div>${F.ad > 0 ? `<div><small>Reklam</small><b class="down">${sg(-F.ad)}</b></div>` : ""}</div>
  <div class="eot-tot"><span>Ay sonunda hazine</span><b>≈ ${fmtMoney(S.money + F.net)}</b><em class="${F.net >= 0 ? "up" : "down"}">${sg(F.net)}</em></div>
  ${items.length ? `<ul class="eot-list">${items.join("")}</ul>` : ""}
  <footer><button class="btn ghost" data-eot="x">Kapat</button><button class="btn primary" data-eot="go">${TM.spd ? `${icon("pause", 16, 2.2)} Zamanı durdur` : `${icon("play", 16, 2.2)} Zamanı başlat`}</button></footer>`;
}
function eotOpen() { return !!document.getElementById("eotPre"); }
function showEotPreview() {
  hideEotPreview(true);
  const el = document.createElement("div");
  el.id = "eotPre"; el.className = "eot-pre"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ay sonu tahmini");
  el.innerHTML = eotPreviewHTML();
  document.querySelector("#scr-game .turnbar").appendChild(el);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-eot]"); if (!b) return;
    if (b.dataset.eot === "go") { hideEotPreview(); timeToggle(); }
    else { SFX.click(); hideEotPreview(); }
  });
  buzz(18);
}
function hideEotPreview(keep) {
  const el = document.getElementById("eotPre");
  if (el) el.remove();
}
/* dışarı dokununca ya da Esc ile kapanır */
document.addEventListener("pointerdown", (e) => { if (eotOpen() && !e.target.closest("#eotPre, #tclock, #tbInfo")) hideEotPreview(); }, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && eotOpen()) hideEotPreview(); });
