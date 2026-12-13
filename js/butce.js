/* SANDIK — Merkezî yönetim bütçesi: vergiler, harcama kalemleri, faiz ve borç.
   Rakamlar 2027 bütçesi ölçeğinde yaklaşıktır (trilyon TL, Ocak 2027 fiyatları; GSYH ≈ 88 trilyon TL).
   Gelirler fiyat düzeyi ve reel büyümeyle, harcamalar seçilen düzeyle ölçeklenir; açık borca eklenir.
   Dövizli borç kurla birlikte büyür, TL borcun faizi politika faizine yavaşça uyar.
   Cumhurbaşkanı oyuncuysa vergi oranlarını ve harcama düzeylerini o belirler; değilse hükümet varsayılan bütçeyi uygular. */

const FISC_TAX = [
  { id: "kdv", n: "KDV", d: "Katma değer vergisi; fiyatlara hemen yansır", def: 20, min: 10, max: 26, base: 5.6, pct: true },
  { id: "gv", n: "Gelir vergisi", d: "Ücretlilerin ve serbest meslek gelirinin vergisi", def: 0, min: -3, max: 3, base: 4.0 },
  { id: "kv", n: "Kurumlar vergisi", d: "Şirket kârlarının vergisi; yüksekse yatırım yavaşlar", def: 25, min: 15, max: 35, base: 2.4, pct: true },
  { id: "otv", n: "ÖTV", d: "Akaryakıt, otomobil, tütün ve alkol", def: 0, min: -3, max: 3, base: 3.3 },
];
const FISC_LVL = ["Çok düşük", "Düşük", "İndirimli", "Bugünkü", "Artırılmış", "Yüksek", "Çok yüksek"];
const FISC_REV_FIX = [{ id: "diger", n: "Diğer vergiler", base: 1.9 }, { id: "vdisi", n: "Vergi dışı gelirler", base: 2.3 }];
const FISC_SP = [
  { id: "egitim", n: "Eğitim", ic: "cap", base: 2.9, d: "Bütün illerde itibar; gençler" },
  { id: "saglik", n: "Sağlık", ic: "cross", base: 1.4, d: "Bütün illerde itibar; emekliler" },
  { id: "sosyal", n: "Sosyal güvenlik ve yardımlar", ic: "hand", base: 4.6, d: "Hükümete onay; emekliler ve ücretliler, enflasyon +" },
  { id: "savunma", n: "Savunma ve güvenlik", ic: "shield", base: 2.9, d: "Milliyetçiler; ordunun aylık ödeneği" },
  { id: "altyapi", n: "Altyapı ve yatırım", ic: "crane", base: 2.2, d: "Büyüme; il projeleri için devlet yatırım fonu" },
  { id: "destek", n: "Tarım ve sanayi destekleri", ic: "wheat", base: 1.1, d: "Esnaf ve çiftçiler; tarım illeri" },
];
const FISC_FIX = [{ id: "yerel", n: "Yerel yönetim payları", base: 2.0 }, { id: "genel", n: "Genel kamu hizmetleri", base: 2.5 }];
const FISC0 = { gdp: 88, debtTL: 12.6, debtFX: 170, rTL: 20, rFX: 6 }; // trilyon TL; dövizli borç milyar $; faiz %
const FISC_SP_MIN = 60, FISC_SP_MAX = 150, FISC_SP_STEP = 5;
const FISC_FUND = 0.055; // altyapı kaleminin il projeleri fonuna aktarılan payı
const TN = (x) => x * 1e6; // trilyon TL → oyun parası (milyon TL)

function ensureFisc() {
  if (!S) return null;
  const F = S.fisc || (S.fisc = { tax: {}, sp: {}, debtTL: FISC0.debtTL * PXv(), debtFX: FISC0.debtFX, rTL: FISC0.rTL, ri: 1, h: [], yr: null, ytd: { rev: 0, sp: 0, int: 0 } });
  for (const t of FISC_TAX) if (F.tax[t.id] === undefined) F.tax[t.id] = t.def;
  for (const s of FISC_SP) if (F.sp[s.id] === undefined) F.sp[s.id] = 100;
  if (F.p0 === undefined) F.p0 = fiscFlows(F).pdefR;
  return F;
}
const usdNow = () => (S.mkt && S.mkt.v ? S.mkt.v.usd : MKT0.usd * Math.pow(PXv(), 0.85));
/* yıllık akışlar (trilyon TL, cari fiyatlarla) */
function fiscFlows(F = S.fisc) {
  const e = S.eco, nom = PXv() * F.ri, cyc = 1 + (e.g - 3) * 0.01;
  const T = F.tax;
  const rev = {
    kdv: 5.6 * (T.kdv / 20) * (1 - 0.012 * (T.kdv - 20)) * nom * cyc,
    gv: 4.0 * (1 + 0.1 * T.gv) * nom * cyc,
    kv: 2.4 * (T.kv / 25) * (1 - 0.01 * (T.kv - 25)) * nom * (1 + (e.g - 3) * 0.03),
    otv: 3.3 * (1 + 0.1 * T.otv) * nom,
    diger: 1.9 * nom * cyc, vdisi: 2.3 * nom,
  };
  const taxRev = rev.kdv + rev.gv + rev.kv + rev.otv + rev.diger, taxBase = 17.2 * nom;
  const sp = {};
  for (const s of FISC_SP) sp[s.id] = s.base * (F.sp[s.id] / 100) * nom;
  sp.yerel = 2.0 * nom * (taxRev / taxBase);
  sp.genel = 2.5 * nom;
  const usd = usdNow(), debtFXtl = F.debtFX * usd / 1000;
  sp.faiz = F.debtTL * F.rTL / 100 + debtFXtl * FISC0.rFX / 100;
  // devlet katmanı: savaşta harekât gideri, ilhak edilen bölgelerin vergisi
  const dv = typeof dvFiscLink === "function" ? dvFiscLink() : null;
  if (dv) { if (dv.war > 0) sp.harekat = dv.war; if (dv.ilhak > 0) rev.ilhak = dv.ilhak; }
  const R = Object.values(rev).reduce((a, b) => a + b, 0), G = Object.values(sp).reduce((a, b) => a + b, 0);
  const gdp = FISC0.gdp * nom, debt = F.debtTL + debtFXtl;
  return { rev, sp, R, G, def: G - R, gdp, debt, debtFXtl, defR: ((G - R) / gdp) * 100, pdefR: ((G - sp.faiz - R) / gdp) * 100, debtR: (debt / gdp) * 100 };
}
/* risk primine maliye etkisi (baz puan) */
function fiscRisk() {
  if (!S || !S.fisc) return 0;
  const f = fiscFlows();
  return Math.max(0, f.debtR - 30) * 3 + Math.max(0, f.defR - 4) * 18;
}

function fiscTurn() {
  const F = ensureFisc(); if (!F) return;
  const e = S.eco, me = S.president === "p";
  // yapay zekâ hükümeti varsayılan bütçeye döner
  if (!me && S.turn % 3 === 0) {
    for (const t of FISC_TAX) if (F.tax[t.id] !== t.def) F.tax[t.id] += Math.sign(t.def - F.tax[t.id]);
    for (const s of FISC_SP) if (F.sp[s.id] !== 100) F.sp[s.id] += Math.sign(100 - F.sp[s.id]) * FISC_SP_STEP;
  }
  const f = fiscFlows(F), m = (x) => x / 12;
  // borç ve faiz
  F.debtTL = Math.max(0, F.debtTL + m(f.def));
  F.rTL += (policyRateSafe() - F.rTL) * 0.04;
  F.ri *= Math.pow(1 + e.g / 100, 1 / 12);
  F.ytd.rev += m(f.R); F.ytd.sp += m(f.G); F.ytd.int += m(f.sp.faiz);
  (F.dh = F.dh || []).push(+f.defR.toFixed(2)); if (F.dh.length > 25) F.dh.shift();
  // makro etkiler: faiz dışı açık başlangıçtakinden büyükse talep artar (enflasyon ve kısa vadeli büyüme)
  const dd = f.pdefR - F.p0;
  e.inf += dd * 0.035; e.g += dd * 0.02;
  if (me) {
    const s = (k) => F.sp[k] / 100, T = F.tax;
    // devlet yatırım fonu: altyapı kaleminin bir kısmı il projelerine
    S.stateBud = Math.max(0, S.stateBud + TN(m(f.sp.altyapi)) * FISC_FUND - stateUpkeep());
    for (const id of PLATES) S.prov[id].lg.p += 0.0007 * s("egitim") + 0.0007 * s("saglik");
    e.boost += 0.006 * (s("sosyal") - 1) - 0.0015 * T.gv - 0.0008 * (T.kdv - 20) - 0.001 * T.otv;
    e.inf += 0.15 * (s("sosyal") - 1) + 0.05 * (s("altyapi") - 1);
    e.g += 0.1 * (s("altyapi") - 1) + 0.015 * (s("savunma") - 1) + 0.03 * (s("destek") - 1) - 0.008 * (T.kv - 25);
    gstAdd("p", { genc: 0.002 * (s("egitim") - 1), emk: 0.0015 * (s("saglik") - 1) + 0.003 * (s("sosyal") - 1), ucr: 0.002 * (s("sosyal") - 1) - 0.002 * T.gv, mil: 0.003 * (s("savunma") - 1), esn: 0.003 * (s("destek") - 1) - 0.0006 * (T.kv - 25) });
    if (s("destek") !== 1) lgWhere((id, st) => (st.issues.includes("tarim") ? 1 : 0), 0.0004 * (s("destek") - 1));
  }
  // yıl sonu
  if (S.date.m === 11) {
    const y = S.date.y, r = F.ytd, def = r.sp - r.rev, gdp = f.gdp;
    F.h.push({ y, rev: +r.rev.toFixed(3), sp: +r.sp.toFixed(3), int: +r.int.toFixed(3), defR: +((def / gdp) * 100).toFixed(2), debtR: +f.debtR.toFixed(1) });
    if (F.h.length > 12) F.h.shift();
    addNews(`${y} bütçesi ${def >= 0 ? `${fmtMoney(TN(def))} açıkla` : `${fmtMoney(TN(-def))} fazlayla`} kapandı (GSYH'nin %${nfTR1.format(Math.abs(def / gdp) * 100)}'i). Borcun millî gelire oranı %${nfTR1.format(f.debtR)}.`, "ekonomi");
    F.ytd = { rev: 0, sp: 0, int: 0 };
  }
}
const policyRateSafe = () => (typeof policyRate === "function" ? policyRate() : S.eco.inf + 3);

/* ---------- Kararlar ---------- */
function fiscTax(id, dir) {
  const F = ensureFisc(), t = FISC_TAX.find((x) => x.id === id);
  if (!t || S.president !== "p") return { ok: false, msg: "" };
  const cur = F.tax[id], nv = clamp(cur + dir, t.min, t.max);
  if (nv === cur) return { ok: false, msg: dir > 0 ? "Bu vergi en yüksek düzeyde." : "Bu vergi en düşük düzeyde." };
  if (S.ap < 1) return { ok: false, msg: "Vergi düzenlemesi için 1 eylem puanı gerekir." };
  S.ap -= 1; F.tax[id] = nv;
  const e = S.eco, d = nv - cur;
  if (id === "kdv") { e.inf += 0.5 * d; e.boost -= 0.008 * d; gstAdd("p", { emk: -0.006 * d, ucr: -0.006 * d, esn: -0.004 * d }); }
  if (id === "otv") { e.inf += 0.7 * d; e.boost -= 0.008 * d; gstAdd("p", { genc: -0.004 * d, esn: -0.004 * d }); }
  if (id === "gv") { e.boost -= 0.01 * d; gstAdd("p", { ucr: -0.012 * d }); }
  if (id === "kv") { gstAdd("p", { esn: -0.006 * d }); }
  const was = fiscTaxTxt(t, cur), now = fiscTaxTxt(t, nv);
  addNews(`Resmî Gazete: ${t.n} ${t.pct ? `oranı ${was}'den ${now}'e ${d > 0 ? "çıkarıldı" : "indirildi"}` : `${d > 0 ? "artırıldı" : "indirildi"} (${now.toLocaleLowerCase("tr")})`}.`, "iktidar");
  return { ok: true, msg: `${t.n}: ${now}` };
}
const fiscTaxTxt = (t, v) => (t.pct ? `%${v}` : FISC_LVL[v + 3]);
function fiscSpend(id, dir) {
  const F = ensureFisc(); if (S.president !== "p" || F.sp[id] === undefined) return false;
  const nv = clamp(F.sp[id] + dir * FISC_SP_STEP, FISC_SP_MIN, FISC_SP_MAX);
  if (nv === F.sp[id]) return false;
  F.sp[id] = nv; return true;
}

/* ---------- Arayüz ---------- */
const fmtTn = (x) => fmtMoney(TN(x));
const FISC_COL = { kdv: "#5b8def", gv: "#3fb68b", kv: "#e0a23b", otv: "#c3628f", diger: "#8a8fa3", vdisi: "#b6a98a", egitim: "#4f9fd6", saglik: "#e06666", sosyal: "#e0a23b", savunma: "#6f7d55", altyapi: "#c47a3a", destek: "#8fb34a", yerel: "#8a8fa3", genel: "#a7a29a", faiz: "#7a3b3b", harekat: "#b8322c", ilhak: "#d4b26a" };
function fiscBar(parts, total, max) {
  return `<div class="fs-bar" style="width:${Math.max(8, (total / max) * 100).toFixed(1)}%">${parts.map(([k, v, n]) => `<i style="flex:${v.toFixed(3)};background:${FISC_COL[k]}" title="${esc(n)}: ${fmtTn(v)}"></i>`).join("")}</div>`;
}
function fiscCardHTML() {
  const F = ensureFisc(); if (!F) return "";
  const f = fiscFlows(F), me = S.president === "p", max = Math.max(f.R, f.G);
  const revP = [...FISC_TAX.map((t) => [t.id, f.rev[t.id], t.n]), ...FISC_REV_FIX.map((t) => [t.id, f.rev[t.id], t.n])];
  const spP = [...FISC_SP.map((s) => [s.id, f.sp[s.id], s.n]), ...FISC_FIX.map((s) => [s.id, f.sp[s.id], s.n]), ["faiz", f.sp.faiz, "Faiz"]];
  if (f.rev.ilhak) revP.push(["ilhak", f.rev.ilhak, "İlhak edilen bölgeler"]);
  if (f.sp.harekat) spP.push(["harekat", f.sp.harekat, "Harekât giderleri"]);
  const dvL = (f.sp.harekat ? `harekât giderleri ${fmtTn(f.sp.harekat)}` : "") + (f.rev.ilhak ? `${f.sp.harekat ? " · " : ""}ilhak edilen bölgelerin vergisi ${fmtTn(f.rev.ilhak)}` : "");
  const defC = f.defR > 4.5 ? "bad" : f.defR < 2.5 ? "good" : "";
  let h = `<div class="card fs-card"><h3>${icon("bank")} Devlet bütçesi <small class="muted">${S.date.y} · yıllık</small></h3>
  <div class="fs-kpi"><div><small>Gelir</small><b class="num">${fmtTn(f.R)}</b></div><div><small>Gider</small><b class="num">${fmtTn(f.G)}</b></div><div class="${defC}"><small>${f.def >= 0 ? "Açık" : "Fazla"}</small><b class="num">%${nfTR1.format(Math.abs(f.defR))}</b><small>GSYH</small></div><div class="${f.debtR > 40 ? "bad" : ""}"><small>Borç</small><b class="num">%${nfTR1.format(f.debtR)}</b><small>GSYH</small></div></div>
  ${f.defR > 6 || f.debtR > 50 ? `<div class="fs-warn">${icon("info", 16)}<span><b>Borç sarmalı riski.</b> Açık ve borç yükseldikçe faiz gideri büyüyor, risk primi ve kur baskısı artıyor. Harcamaları kıs ya da vergileri artır.</span></div>` : ""}
  <div class="fs-bars"><div class="fs-bl"><span>Gelir</span>${fiscBar(revP, f.R, max)}</div><div class="fs-bl"><span>Gider</span>${fiscBar(spP, f.G, max)}</div></div>`;
  if (!me) {
    h += `<p class="muted" style="margin:8px 0 0;font-size:13.5px">Bütçeyi hükümet yönetiyor · faiz gideri yıllık ${fmtTn(f.sp.faiz)}${dvL ? ` · ${dvL}` : ""}. Cumhurbaşkanı olursan vergileri ve harcamaları sen belirlersin.</p></div>`;
    return h;
  }
  const ctl = (a, id, can) => `<div class="bud-ctl"><button class="iconbtn sm ${can[0] ? "" : "off"}" data-a="${a}" data-c="${id}" data-d="-1" aria-label="Azalt">${icon("minus", 16)}</button><button class="iconbtn sm ${can[1] ? "" : "off"}" data-a="${a}" data-c="${id}" data-d="1" aria-label="Artır">${icon("plus", 16)}</button></div>`;
  h += `<h4>Vergiler <small class="muted">her değişiklik 1 eylem</small></h4><div class="fs-rows">${FISC_TAX.map((t) => `<div class="fs-row"><span class="fs-sw" style="background:${FISC_COL[t.id]}"></span><div class="mp-n"><b>${t.n} · ${fiscTaxTxt(t, F.tax[t.id])}</b><small>${t.d} · ${fmtTn(f.rev[t.id])}</small></div>${ctl("ftax", t.id, [F.tax[t.id] > t.min && S.ap >= 1, F.tax[t.id] < t.max && S.ap >= 1])}</div>`).join("")}</div>`;
  h += `<h4>Harcamalar <small class="muted">bugünkü düzeye göre</small></h4><div class="fs-rows">${FISC_SP.map((s) => { const p = F.sp[s.id]; return `<div class="fs-row"><span class="fs-sw" style="background:${FISC_COL[s.id]}"></span><div class="mp-n"><b>${s.n} · %${p}</b><small>${s.d} · ${fmtTn(f.sp[s.id])}</small></div>${ctl("fsp", s.id, [p > FISC_SP_MIN, p < FISC_SP_MAX])}<span class="fs-lv"><i style="width:${((p - FISC_SP_MIN) / (FISC_SP_MAX - FISC_SP_MIN) * 100).toFixed(0)}%"></i><em style="left:${((100 - FISC_SP_MIN) / (FISC_SP_MAX - FISC_SP_MIN) * 100).toFixed(0)}%"></em></span></div>`; }).join("")}</div>`;
  h += `<p class="muted fs-note">Sabit kalemler: yerel yönetim payı ${fmtTn(f.sp.yerel)} · genel kamu hizmetleri ${fmtTn(f.sp.genel)} · faiz ${fmtTn(f.sp.faiz)} (TL borçta %${nfTR1.format(F.rTL)}) · dövizli borç ${fmtBn(F.debtFX)}${dvL ? ` · ${dvL}` : ""}</p>
  <div class="fs-fund">${icon("crane", 16)}<span>Devlet yatırım fonu <b class="num">${fmtMoney(S.stateBud)}</b><small>Altyapı kaleminden her ay ${fmtMoney(TN(f.sp.altyapi / 12) * FISC_FUND)} aktarılır, tamamlanan yatırımların bakımı (${fmtMoney(stateUpkeep())}) düşülür.</small></span></div></div>`;
  return h;
}
function fiscClick(a, b) {
  if (a === "ftax") { const r = fiscTax(b.dataset.c, +b.dataset.d); if (r.ok) { toast(r.msg, "ok"); SFX.click(); } else if (r.msg) { toast(r.msg, "bad"); SFX.bad(); } renderAll(); saveGame(); return true; }
  if (a === "fsp") { if (fiscSpend(b.dataset.c, +b.dataset.d)) SFX.click(); renderPanel(); saveGame(); return true; }
  return false;
}
