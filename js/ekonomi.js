/* SANDIK — Dünya ekonomisi: piyasalar (döviz, altın, petrol, doğal gaz, buğday, borsa, risk primi),
   ülkeler arası çatışmalar ve küresel krizler.
   Başlangıç fiyatları Ocak 2027 için yaklaşık değerlerdir; sonrası oyunun kendi simülasyonudur, tahmin değildir.
   Emtia fiyatları, çatışmaya giren ülkelerin dünya üretimindeki payına (js/kaynak.js) göre oynar.
   Türkiye'ye bağlantılar: enerji ve tahıl ithalat faturası, kurun fiyatlara geçişi, rezervler, risk primi.
   Çatışmalar tarafsız dille anlatılır: suç ya da sorumluluk atfedilmez, lider adı geçmez. */

const MKT = {
  usd: { n: "Dolar", sub: "USD/TRY", pre: "₺", dp: 2, ic: "lira" },
  eur: { n: "Euro", sub: "EUR/TRY", pre: "₺", dp: 2, ic: "lira" },
  gram: { n: "Gram altın", sub: "₺/gram", pre: "₺", dp: 0, ic: "gold" },
  xau: { n: "Ons altın", sub: "$/ons", pre: "$", dp: 0, ic: "gold" },
  brent: { n: "Brent petrol", sub: "$/varil", pre: "$", dp: 1, ic: "barrel" },
  gaz: { n: "Doğal gaz", sub: "TTF, €/MWh", pre: "€", dp: 1, ic: "flame" },
  bugday: { n: "Buğday", sub: "$/ton", pre: "$", dp: 0, ic: "wheat" },
  bist: { n: "BIST 100", sub: "puan", pre: "", dp: 0, ic: "trend" },
  cds: { n: "Risk primi", sub: "CDS, baz puan", pre: "", dp: 0, ic: "shield", inv: true },
};
const MKT_ORDER = ["usd", "eur", "gram", "xau", "brent", "gaz", "bugday", "bist", "cds"];
/* Ocak 2027 için yaklaşık başlangıçlar */
const MKT0 = { usd: 49.8, eurusd: 1.17, xau: 4500, brent: 62, gaz: 30, bugday: 225, bist: 13000, cds: 240 };
const OZ_G = 31.1035;
const TR_RES0 = { fx: 105, ton: 560 }; // TCMB brüt rezervi: döviz (milyar $) ve altın (ton), yaklaşık
const TR_BUGDAY_ITH = 9; // milyon ton/yıl buğday ithalatı (un ihracatı için), yaklaşık
const ECO_SPREAD = { sikilastirma: 8, denge: 3, genisleme: -4 }; // politika faizinin enflasyonun üstündeki payı

/* ---------- Çatışma noktaları ----------
   a, b: taraflar. lv0: başlangıç düzeyi (0 sakin, 1 gerginlik, 2 çatışma, 3 savaş).
   hot: tırmanma eğilimi. dis: tarafların üretiminin ne kadarının aksayabileceği (0–1).
   w: küresel risk ağırlığı. gw: dünya büyümesine etkisi. tr: Türkiye'ye yakınlık (göç, turizm, güvenlik).
   hz: Hürmüz Boğazı'nı tehdit eder. eu: Avrupa ekonomisini etkiler. m: haritada işaretlenecek ülkeler.
   th: çatışmanın yaşandığı, üretimi aksayabilecek ülkeler (yoksa iki taraf da). */
const WX_CONF = [
  { id: "rus_ukr", a: "RUS", b: "UKR", n: "Rusya–Ukrayna", lv0: 3, hot: 0.8, slow: 0.5, dis: 0.35, w: 0.3, gw: 0.02, tr: 1, eu: 1, m: ["UKR"] },
  { id: "isr_irn", a: "ISR", b: "IRN", n: "İsrail–İran", lv0: 1, hot: 1.1, dis: 0.7, w: 0.35, gw: 0.03, tr: 1, hz: 1 },
  { id: "usa_irn", a: "USA", b: "IRN", n: "ABD–İran", lv0: 1, hot: 0.7, dis: 0.9, w: 0.4, gw: 0.05, tr: 0.8, hz: 1.4, m: ["IRN"], th: ["IRN"] },
  { id: "isr_psx", a: "ISR", b: "PSX", n: "İsrail–Filistin", lv0: 1, hot: 1.3, dis: 0, w: 0.12, gw: 0, tr: 0.6 },
  { id: "isr_lbn", a: "ISR", b: "LBN", n: "İsrail–Lübnan", lv0: 1, hot: 0.9, dis: 0, w: 0.1, gw: 0, tr: 0.5 },
  { id: "ind_pak", a: "IND", b: "PAK", n: "Hindistan–Pakistan", lv0: 1, hot: 0.8, dis: 0.3, w: 0.3, gw: 0.02, tr: 0.2 },
  { id: "chn_twn", a: "CHN", b: "TWN", n: "Tayvan Boğazı", lv0: 1, hot: 0.3, dis: 0.2, w: 0.8, gw: 0.12, tr: 0.1, m: ["TWN"], th: ["TWN"] },
  { id: "kor_prk", a: "KOR", b: "PRK", n: "Kore Yarımadası", lv0: 1, hot: 0.35, dis: 0, w: 0.4, gw: 0.05, tr: 0 },
  { id: "srb_kos", a: "SRB", b: "KOS", n: "Sırbistan–Kosova", lv0: 1, hot: 0.45, dis: 0, w: 0.08, gw: 0, tr: 0.3, eu: 0.3 },
  { id: "ven_guy", a: "VEN", b: "GUY", n: "Esequibo (Venezuela–Guyana)", lv0: 1, hot: 0.45, dis: 0.5, w: 0.08, gw: 0, tr: 0, m: ["GUY"] },
  { id: "eth_eri", a: "ETH", b: "ERI", n: "Etiyopya–Eritre", lv0: 1, hot: 0.55, dis: 0, w: 0.06, gw: 0, tr: 0 },
];
/* buğday ihracatındaki dünya payı (yaklaşık): tahıl şoku üretimden çok ihracata bağlıdır */
const WHEAT_X = { RUS: 0.21, CAN: 0.12, AUS: 0.1, USA: 0.1, UKR: 0.08, FRA: 0.07, ARG: 0.06, KAZ: 0.04, ROU: 0.03, DEU: 0.03 };
const WX_LV = ["Sakin", "Gerginlik", "Silahlı çatışma", "Savaş"];
const WX_SEV = [0, 0.12, 0.45, 1];
/* Küresel krizler: fx piyasa şokları (oran), tg Türkiye büyümesine aylık etki, d süre aralığı (ay), x birbirini dışlayan */
const WX_CRISES = [
  { id: "opec_k", n: "OPEC+ üretimi kıstı: petrol fiyatları yükseliyor", s: "OPEC+ kesintisi", fx: { brent: 0.14 }, d: [5, 9], w: 1, x: "opec_a" },
  { id: "opec_a", n: "OPEC+ üretimi artırdı: petrol fiyatları geriliyor", s: "OPEC+ arz artışı", fx: { brent: -0.13 }, d: [5, 9], w: 1, x: "opec_k" },
  { id: "kizil", n: "Kızıldeniz'de gemi trafiği aksadı: navlun fiyatları yükseldi", s: "Kızıldeniz'de aksama", fx: { brent: 0.04, risk: 0.08 }, tg: -0.035, d: [3, 6], w: 0.6 },
  { id: "hurmuz", n: "Hürmüz Boğazı'nda tanker trafiği aksadı", s: "Hürmüz'de aksama", fx: { brent: 0.22, gaz: 0.15, risk: 0.25 }, tg: -0.03, d: [1, 3], w: 0 },
  { id: "banka", n: "Küresel bankacılıkta çalkantı: yatırımcılar güvenli limanlara yöneldi", s: "Bankacılık çalkantısı", fx: { xau: 0.1, risk: 0.35, brent: -0.06 }, tg: -0.06, d: [2, 4], w: 0.45 },
  { id: "fed_i", n: "ABD Merkez Bankası faiz indirdi: gelişen piyasalara para girişi hızlandı", s: "ABD'de faiz indirimi", fx: { xau: 0.05, risk: -0.12, eurusd: 0.02 }, d: [4, 7], w: 0.9, x: "fed_a" },
  { id: "fed_a", n: "ABD'de faiz beklentileri yükseldi: gelişen piyasalardan çıkış var", s: "ABD'de faiz artışı beklentisi", fx: { xau: -0.05, risk: 0.15, eurusd: -0.02 }, d: [3, 6], w: 0.7, x: "fed_i" },
  { id: "kurak", n: "Kuraklık küresel tahıl rekoltesini düşürdü", s: "Kuraklık", fx: { bugday: 0.22 }, d: [5, 9], w: 0.6, x: "hasat" },
  { id: "hasat", n: "Bol hasat: tahıl fiyatları geriledi", s: "Bol hasat", fx: { bugday: -0.13 }, d: [4, 8], w: 0.7, x: "kurak" },
  { id: "cin", n: "Çin ekonomisi yavaşladı: emtia talebi zayıfladı", s: "Çin'de yavaşlama", fx: { brent: -0.1, risk: 0.06 }, tg: -0.03, d: [5, 9], w: 0.6 },
  { id: "ab_dur", n: "Avrupa'da durgunluk: ihracat siparişleri azaldı", s: "Avrupa'da durgunluk", fx: { gaz: -0.08, eurusd: -0.03 }, tg: -0.09, d: [5, 10], w: 0.55 },
  { id: "kis", n: "Avrupa'da sert kış: gaz depoları hızla boşalıyor", s: "Sert kış", fx: { gaz: 0.35 }, d: [2, 3], w: 0.9, mon: [10, 11, 0, 1], x: "ilik" },
  { id: "ilik", n: "Ilık kış: Avrupa'da gaz depoları dolu", s: "Ilık kış", fx: { gaz: -0.15 }, d: [2, 4], w: 0.8, mon: [11, 0, 1], x: "kis" },
  { id: "tekno", n: "Küresel borsalarda yükseliş: risk iştahı arttı", s: "Risk iştahı", fx: { risk: -0.08 }, tg: 0.02, d: [4, 8], w: 0.5 },
];

/* ---------- Durum ---------- */
const wxConf = (id) => WX_CONF.find((c) => c.id === id);
function ensureWx() {
  const X = S.wx || (S.wx = { c: {}, cr: [] });
  X.c = X.c || {}; X.cr = X.cr || [];
  for (const C of WX_CONF) if (!X.c[C.id]) X.c[C.id] = { lv: C.lv0, t: S.turn, med: -99, aid: -99 };
  return X;
}
const wxLv = (id) => (S.wx && S.wx.c[id] ? S.wx.c[id].lv : (wxConf(id) || {}).lv0 || 0);
/* bir ülkenin taraf olduğu, sakin olmayan çatışmalar */
function wxOf(cid) { return WX_CONF.filter((C) => (C.a === cid || C.b === cid) && wxLv(C.id) > 0).sort((x, y) => wxLv(y.id) - wxLv(x.id)); }
const wxShare = (cid, k) => { const v = (KAYNAK[cid] || {})[k]; return v ? v[0] / RES[k].w : 0; };

/* çatışma ve krizlerin piyasa şokları; Türkiye etkileri de buradan hesaplanır */
function wxShocks() {
  const sh = { brent: 0, gaz: 0, bugday: 0, xau: 0, risk: 0.2, eurusd: 0, gw: 0, near: 0, trade: 0, tg: 0 };
  for (const C of WX_CONF) {
    const lv = wxLv(C.id), s = WX_SEV[lv]; if (!s) continue;
    for (const cid of C.th || [C.a, C.b]) {
      sh.brent += s * C.dis * wxShare(cid, "petrol") * 2.2;
      sh.gaz += s * C.dis * wxShare(cid, "gaz") * 2.5;
      sh.bugday += s * Math.max(C.dis, 0.35) * (WHEAT_X[cid] || 0) * 1.2;
    }
    for (const cid of [C.a, C.b]) sh.trade += s * ((W_KEY[cid] || {}).tr || 0);
    if (C.hz) { sh.brent += s * 0.1 * C.hz; sh.gaz += s * 0.08 * C.hz; }
    if (C.eu) sh.eurusd -= s * 0.03 * C.eu;
    sh.xau += s * C.w * 0.14;
    sh.risk += s * C.w;
    sh.gw += s * C.gw;
    sh.near += s * C.tr;
  }
  for (const x of (S.wx && S.wx.cr) || []) {
    const K = WX_CRISES.find((c) => c.id === x.id); if (!K) continue;
    for (const k in K.fx) sh[k] = (sh[k] || 0) + K.fx[k];
    sh.tg += K.tg || 0;
  }
  // Türkiye'nin kendi savaşları (devlet katmanı)
  const tw = typeof dvWarShock === "function" ? dvWarShock() : null;
  if (tw) { sh.risk += tw.risk; sh.brent += tw.brent; sh.near += tw.near; }
  sh.risk = Math.max(0.05, sh.risk);
  return sh;
}

/* ---------- Piyasalar ---------- */
function policyRate() {
  const e = S.eco, pol = S.president === "p" ? e.policy : "denge";
  return Math.max(0, e.inf + (ECO_SPREAD[pol] || 3));
}
/* doğal gazın Türkiye'ye maliyeti ($/1000 m³): yarısı spot (TTF), yarısı petrole endeksli kontratlar */
const gasUSD = (v) => 0.55 * v.gaz * 10.5 * v.eurusd + 0.45 * v.brent * 5.5;
const trResAmt = (k) => ((KAYNAK.TUR || {})[k] || [0])[0];
/* tedarik anlaşmaları (js/diplomasi.js) ithalatın bir kısmını indirimli ya da sabit fiyata bağlar */
function hedged(r, mkt) {
  const list = typeof agSupply === "function" ? agSupply(r) : [];
  let cov = 0, cost = 0;
  for (const s of list) { const v = Math.min(s.vol, 0.9 - cov); if (v <= 0) break; cov += v; cost += v * (s.fix || mkt) * (1 - s.disc); }
  return { p: mkt * (1 - cov) + cost, cov };
}
/* Türkiye'nin enerji ve tahıl ithalat faturası (milyar $/yıl) */
function trEnergy(v = S.mkt.v) {
  const oilImp = TR_ENERJI.petrol.tuk - trResAmt("petrol"), gasImp = TR_ENERJI.gaz.tuk - trResAmt("gaz");
  const o = hedged("petrol", v.brent), g = hedged("gaz", gasUSD(v)), w = hedged("bugday", v.bugday);
  const oil = oilImp * 1000 * 365 * o.p / 1e9 * 1.55; // ham petrol ve ürünler
  const gas = gasImp * 1e6 * g.p / 1e9;
  const wheat = TR_BUGDAY_ITH * w.p / 1000;
  const other = 7; // kömür ve diğer
  return { oil, gas, wheat, other, energy: oil + gas + other, total: oil + gas + other + wheat, cov: { petrol: o.cov, gaz: g.cov, bugday: w.cov }, gp: gasUSD(v) };
}
/* enerji faturasının "normal" düzeyi: başlangıç faturası, temel fiyatların yavaş artışıyla birlikte */
const billRef = (M = S.mkt) => M.k0.bill * Math.exp(0.0015 * (S.turn - (M.f0.t || 0)));
const mktResTotal = (M = S.mkt) => M.res.fx + M.res.ton * 32150.7 * M.v.xau / 1e9 + (typeof agSwapTotal === "function" ? agSwapTotal() : 0);

function ensureMkt() {
  if (!S) return null;
  ensureWx();
  if (S.mkt && S.mkt.v) return S.mkt;
  const v = { usd: MKT0.usd, eurusd: MKT0.eurusd, xau: MKT0.xau, brent: MKT0.brent, gaz: MKT0.gaz, bugday: MKT0.bugday, bist: MKT0.bist, cds: MKT0.cds };
  // fiyatlar 2027 başından sonra başlıyorsa (eski kayıt) kur ve borsa fiyat düzeyiyle ölçeklenir
  const px = PXv();
  v.usd *= Math.pow(px, 0.85); v.bist *= px;
  v.eur = v.usd * v.eurusd; v.gram = v.xau * v.usd / OZ_G;
  const sh = wxShocks();
  const M = S.mkt = { v, h: {}, res: { fx: TR_RES0.fx, ton: TR_RES0.ton }, t: S.turn,
    // temel değerler: şoklar ayıklandıktan sonra kalan fiyat; şoklar kalkınca fiyat buraya döner
    f: { brent: v.brent / (1 + sh.brent), gaz: v.gaz / (1 + sh.gaz), bugday: v.bugday / (1 + sh.bugday), xau: v.xau / (1 + sh.xau), eurusd: v.eurusd - sh.eurusd },
    f0: {}, k0: {} };
  M.f0 = { ...M.f, t: S.turn };
  const en = trEnergy(v);
  M.k0 = { risk: sh.risk, gw: sh.gw, near: sh.near, trade: sh.trade, bill: en.total };
  M.lastBill = en.total;
  M.cdsB = 0; M.cdsB = v.cds - cdsTarget(M, sh);
  for (const k of MKT_ORDER) M.h[k] = [v[k]];
  M.hT = [S.turn];
  return M;
}
function cdsTarget(M, sh) {
  const e = S.eco, pol = S.president === "p" ? e.policy : "denge";
  const fis = typeof fiscRisk === "function" ? fiscRisk() : 0;
  return (M.cdsB || 0) + 300 * sh.risk + Math.max(0, e.inf - 20) * 3 + Math.max(0, 160 - mktResTotal(M)) * 1.4 + (pol === "genisleme" ? 45 : pol === "sikilastirma" ? -25 : 0) + fis;
}
/* ani kur sıçraması (olaylar ve rezerv krizi için) */
function mktJump(k, pct) {
  const M = ensureMkt(); if (!M) return;
  M.v[k] *= 1 + pct;
  if (k === "usd") { M.v.eur = M.v.usd * M.v.eurusd; M.v.gram = M.v.xau * M.v.usd / OZ_G; M.jump = (M.jump || 0) + pct; }
}

function mktTurn(sh) {
  const M = ensureMkt(), v = M.v, f = M.f, e = S.eco, prev = { ...v };
  const mon = S.date.m, age = S.turn - (M.f0.t || 0);
  // emtialar: temel değer yavaşça kayar, fiyat şoklu hedefe doğru gider
  const DRIFT = { brent: 0.0015, gaz: 0.0015, bugday: 0.0015, xau: 0.003 }, VOL = { brent: 0.055, gaz: 0.085, bugday: 0.04, xau: 0.028 };
  for (const k of ["brent", "gaz", "bugday", "xau"]) {
    const anchor = M.f0[k] * Math.exp(DRIFT[k] * age);
    f[k] = Math.exp(Math.log(f[k]) + 0.05 * (Math.log(anchor) - Math.log(f[k])) + gauss(S) * 0.012);
    let tgt = f[k] * Math.max(0.3, 1 + (sh[k] || 0));
    if (k === "gaz") tgt *= [1.1, 1.08, 1, 0.97, 0.95, 0.95, 0.96, 0.97, 0.99, 1.02, 1.06, 1.1][mon];
    v[k] = Math.exp(Math.log(v[k]) + 0.4 * (Math.log(tgt) - Math.log(v[k])) + gauss(S) * VOL[k]);
  }
  v.eurusd = clamp(v.eurusd + (f.eurusd + sh.eurusd - v.eurusd) * 0.25 + gauss(S) * 0.012, 0.85, 1.5);
  // Türk lirası: enflasyon farkı kadar kayar; reel faiz, küresel risk, enerji faturası ve rezervler hızı değiştirir
  const en = trEnergy(v), rate = policyRate(), real = rate - e.inf, res = mktResTotal(M);
  const expct = Math.max(0, e.inf - 2.5) / 12 / 100; // ABD enflasyonuyla fark kadar
  const dr = sh.risk - M.k0.risk; // risk artışı kuru, azalışı daha az etkiler
  let dep = expct - real * 0.00025 + dr * (dr > 0 ? 0.01 : 0.004) + (en.total - billRef(M)) * 0.0004 + Math.max(0, 95 - res) * 0.0003 + Math.max(-60, v.cds - MKT0.cds) * 0.00002 + gauss(S) * 0.006;
  // rezervler azaldıysa ve risk primi yüksekse ani sıçrama ihtimali
  if ((res < 70 || v.cds > 520) && rngNext(S) < 0.1) { const j = rnd(S, 0.06, 0.14); dep += j; addNews(`Kurda sert yükseliş: dolar bir haftada %${Math.round(j * 100)} değer kazandı. Rezervlerin azalması piyasayı tedirgin ediyor.`, "ekonomi"); }
  dep = clamp(dep, -0.04, 0.3);
  v.usd *= 1 + dep;
  // kurun fiyatlara geçişi: beklenenin üstündeki değer kaybı enflasyonu artırır (olay sıçramaları ayrıca işlenir)
  const ex = dep - expct;
  e.inf += ex > 0 ? ex * 100 * 0.45 : ex * 100 * 0.15;
  M.jump = 0;
  v.eur = v.usd * v.eurusd;
  v.gram = v.xau * v.usd / OZ_G;
  // rezervler
  M.res.fx = Math.max(12, M.res.fx + (TR_RES0.fx - M.res.fx) * 0.03 + real * 0.08 - (en.total - billRef(M)) / 24 - dr * (dr > 0 ? 4 : 2) + gauss(S) * 1.2);
  // risk primi ve borsa
  const cdsP = v.cds;
  v.cds = clamp(v.cds + (cdsTarget(M, sh) - v.cds) * 0.25 + gauss(S) * 8, 110, 1400);
  v.bist = Math.max(500, v.bist * (1 + (e.inf / 12) / 100 + 0.004 + (e.g - 3) * 0.002 - (v.cds - cdsP) * 0.0004 - real * 0.0004 + gauss(S) * 0.035));
  // geçmiş
  for (const k of MKT_ORDER) { const a = M.h[k] || (M.h[k] = []); a.push(+v[k].toPrecision(6)); if (a.length > 37) a.shift(); }
  M.hT.push(S.turn); if (M.hT.length > 37) M.hT.shift();
  M.prev = prev; M.t = S.turn;
  return en;
}

/* ---------- Türkiye'ye etkiler ---------- */
function trLink(sh, en) {
  const M = S.mkt, e = S.eco, k0 = M.k0;
  // ithalat faturası değişimi: enerji ve gıda fiyatlarına geçer (stok tamponu varsa yarısı)
  const buf = M.buf && S.turn < M.buf ? 0.5 : 1;
  const dBill = en.energy - (M.lastEn == null ? en.energy : M.lastEn);
  const pw = M.prev ? (M.v.bugday - M.prev.bugday) / M.prev.bugday : 0;
  e.inf += (dBill * 0.35 + pw * (1 - en.cov.bugday) * 3) * buf;
  M.lastEn = en.energy; M.lastBill = en.total;
  // büyüme: pahalı enerji, küresel risk, dünya ekonomisi, ticaret ortaklarındaki çatışmalar
  e.g += -0.006 * (en.total - billRef(M)) - 0.06 * (sh.risk - k0.risk) - (sh.gw - k0.gw) - 0.006 * (sh.trade - k0.trade) - 0.02 * (sh.near - k0.near) + sh.tg;
  // komşu bölgelerdeki çatışmalar: göç ve güvenlik kaygısı hükümete yansır
  e.boost -= 0.0015 * Math.max(0, sh.near - k0.near);
}

/* ---------- Çatışmalar ve krizler ---------- */
const WX_NEWS = {
  "0>1": (C) => `${C.n}: taraflar arasında gerginlik yeniden tırmanıyor.`,
  "1>2": (C) => `${C.n} hattında silahlı çatışmalar başladı; piyasalarda tedirginlik var.`,
  "2>3": (C) => `${C.n}: çatışmalar savaşa dönüştü.`,
  "3>2": (C) => `${C.n}: cephede çatışmalar azaldı, taraflar ateşkesi görüşüyor.`,
  "2>1": (C) => `${C.n}: taraflar ateşkes ilan etti.`,
  "1>0": (C) => `${C.n}: taraflar arasındaki gerginlik yatıştı.`,
};
function wxMarketsTxt(C) {
  const out = [], th = C.th || [C.a, C.b], sum = (f) => th.reduce((t, c) => t + f(c), 0);
  if (C.dis * sum((c) => wxShare(c, "petrol")) > 0.01 || C.hz) out.push("petrol");
  if (C.dis * sum((c) => wxShare(c, "gaz")) > 0.01 || C.hz) out.push("doğal gaz");
  if (sum((c) => WHEAT_X[c] || 0) > 0.05) out.push("buğday");
  if (C.w >= 0.2) out.push("altın");
  return out;
}
function wxSet(C, lv, quiet) {
  const st = S.wx.c[C.id], from = st.lv;
  if (lv === from) return;
  st.lv = lv; st.t = S.turn;
  if (quiet) return;
  const key = `${from}>${lv}`, f = WX_NEWS[key];
  if (f) {
    let t = f(C);
    if (lv > from && lv >= 2) { const mk = wxMarketsTxt(C); if (mk.length) t += ` ${mk.map((x, i) => (i ? x : x[0].toLocaleUpperCase("tr") + x.slice(1))).join(", ").replace(/, ([^,]*)$/, " ve $1")} fiyatları yükselişte.`; }
    addNews(t, "dunya");
  }
  // Türkiye'ye yakın bir savaş başladıysa ve hükümet oyuncudaysa karar anı
  if (lv === 3 && from < 3 && S.president === "p" && (C.tr >= 0.5 || ((W_KEY[C.a] || {}).tr || 0) + ((W_KEY[C.b] || {}).tr || 0) >= 3) && !S.chain.some((x) => x.id === "wx_savas")) S.chain.push({ at: S.turn + 1, id: "wx_savas", d: { c: C.id } });
}
function wxTurn() {
  const X = ensureWx(), sh0 = wxShocks();
  const wars = () => WX_CONF.filter((C) => wxLv(C.id) === 3).length, hot = () => WX_CONF.filter((C) => wxLv(C.id) >= 2).length;
  for (const C of WX_CONF) {
    const st = X.c[C.id], lv = st.lv, r = rngNext(S), calm = S.turn - st.med < 4 ? 0.5 : 1; // yakın zamanda arabuluculuk yapıldıysa tırmanma yavaşlar
    if (S.turn - st.t < 2) continue; // her düzey en az iki ay sürer
    if (lv === 0) { if (r < 0.03 * C.hot) wxSet(C, 1); }
    else if (lv === 1) { if (r < 0.013 * C.hot * (1 + (sh0.risk - 0.3) * 0.3) * calm && hot() < 4) wxSet(C, 2); else if (r > 1 - 0.025) wxSet(C, 0); }
    else if (lv === 2) { if (r < 0.09 * C.hot * calm && wars() < 2) wxSet(C, 3); else if (r > 1 - 0.13) wxSet(C, 1); }
    else if (r < 0.045 * (C.slow || 1)) wxSet(C, 2);
  }
  // krizler: süresi dolanlar biter, ara sıra yenisi başlar
  X.cr = X.cr.filter((x) => { if (S.turn < x.end) return true; const K = WX_CRISES.find((c) => c.id === x.id); if (K && K.id !== "hurmuz") addNews(`${K.s} sona erdi; piyasalar normale dönüyor.`, "dunya"); return false; });
  const act = (id) => X.cr.some((x) => x.id === id);
  // Hürmüz: İran'ın taraf olduğu çatışmalar tırmandıkça
  const hz = Math.max(...WX_CONF.filter((C) => C.hz).map((C) => wxLv(C.id)));
  if (hz >= 2 && !act("hurmuz") && rngNext(S) < 0.12 * (hz - 1)) { const K = WX_CRISES.find((c) => c.id === "hurmuz"); X.cr.push({ id: K.id, end: S.turn + rndInt(S, K.d[0], K.d[1]) }); addNews(K.n + "; petrol ve gaz fiyatları sıçradı.", "dunya"); }
  if (S.turn > 0 && X.cr.length < 3 && rngNext(S) < 0.13) {
    const pool = WX_CRISES.filter((K) => K.w > 0 && !act(K.id) && !(K.x && act(K.x)) && (!K.mon || K.mon.includes(S.date.m)));
    const tw = pool.reduce((t, K) => t + K.w, 0);
    let u = rngNext(S) * tw;
    const K = pool.find((x) => (u -= x.w) <= 0);
    if (K) { X.cr.push({ id: K.id, end: S.turn + rndInt(S, K.d[0], K.d[1]) }); addNews(K.n + ".", "dunya"); }
  }
  // hükümet yapay zekâdaysa ara sıra arabuluculuk girişimi (haberde kişi adı geçmez)
  if (S.president !== "p" && rngNext(S) < 0.06) {
    const c = WX_CONF.filter((C) => wxLv(C.id) >= 2 && wRel(C.a) >= 15 && wRel(C.b) >= 15);
    if (c.length) {
      const C = c[Math.floor(rngNext(S) * c.length)], st = X.c[C.id];
      st.med = S.turn;
      if (rngNext(S) < 0.22) { wxSet(C, st.lv - 1, true); addNews(`Türkiye'nin arabuluculuğuyla ${C.n} heyetleri İstanbul'da bir araya geldi; ${st.lv === 2 ? "ateşkes sağlandı" : "gerginliği azaltacak adımlarda uzlaşıldı"}.`, "dunya"); }
      else addNews(`Türkiye, ${C.n} tarafları arasında arabuluculuk teklifinde bulundu.`, "dunya");
    }
  }
}

/* her ay: çatışmalar → piyasalar → Türkiye */
function worldEcoTurn() {
  if (!S) return;
  ensureMkt();
  wxTurn();
  const sh = wxShocks();
  const en = mktTurn(sh);
  trLink(sh, en);
}

/* ---------- Arabuluculuk ve insani yardım ---------- */
const WX_MED_AP = 3, WX_AID_AP = 1;
const wxAidCost = () => TLD(6);
function wxMedCheck(C) {
  if (S.president !== "p") return "Cumhurbaşkanı olunca";
  const st = S.wx.c[C.id];
  if (st.lv < 2) return "Çatışma yok";
  if (wRel(C.a) < 15 || wRel(C.b) < 15) return "İki tarafla ilişki 15+ olmalı";
  if (S.turn - st.med < 6) return `${6 - (S.turn - st.med)} ay bekle`;
  if (S.ap < WX_MED_AP) return "Eylem puanı yetmiyor";
  return "";
}
function wxMedChance(C) {
  const st = S.wx.c[C.id], kar = PL().leader.stats.kar, minRel = Math.min(wRel(C.a), wRel(C.b));
  return clamp(0.16 + (kar - 5) * 0.03 + (minRel - 15) / 220 + (st.lv === 2 ? 0.12 : 0) - C.w * 0.18 + (PL().brand - 0.6) * 0.1, 0.05, 0.62);
}
function wxMediate(id) {
  ensureWx();
  const C = wxConf(id); if (!C) return { ok: false, msg: "" };
  const why = wxMedCheck(C); if (why) return { ok: false, msg: why + "." };
  const st = S.wx.c[C.id];
  S.ap -= WX_MED_AP; st.med = S.turn;
  const W = ensureWorld();
  if (rngNext(S) < wxMedChance(C)) {
    const war = st.lv === 3;
    wxSet(C, st.lv - 1, true);
    for (const cid of [C.a, C.b]) W.rel[cid] = clamp(wRel(cid) + 8, -100, 100);
    gainBrand(0.03); S.eco.boost += 0.012;
    addNews(`İstanbul'daki görüşmelerin ardından ${C.n} tarafları ${war ? "ateşkeste uzlaştı" : "çatışmaları durdurma kararı aldı"}. Türkiye'nin arabuluculuğu dünya basınında geniş yer buldu.`, "dunya");
    return { ok: true, msg: war ? "Ateşkes sağlandı! İki tarafla ilişki ve itibarın arttı." : "Çatışmalar durdu; arabuluculuğun takdir topladı.", fx: "fly" };
  }
  for (const cid of [C.a, C.b]) W.rel[cid] = clamp(wRel(cid) + 2, -100, 100);
  gainBrand(0.004);
  addNews(`${C.n} tarafları İstanbul'da görüştü; ateşkes için uzlaşı sağlanamadı.`, "dunya");
  return { ok: true, msg: "Görüşmelerden sonuç çıkmadı ama çaban takdir gördü.", fx: "fly", soft: true };
}
function wxAid(cid) {
  ensureWx();
  const C = wxOf(cid).find((x) => wxLv(x.id) >= 2); if (!C || S.president !== "p") return { ok: false, msg: "İnsani yardım şu an yapılamaz." };
  const key = C.id + ":" + cid, X = S.wx;
  X.aidT = X.aidT || {};
  if (X.aidT[key] !== undefined && S.turn - X.aidT[key] < 6) return { ok: false, msg: `${6 - (S.turn - X.aidT[key])} ay sonra yeniden gönderilebilir.` };
  const c = wxAidCost();
  if (S.stateBud < c) return { ok: false, msg: "Devlet bütçesinde yeterli kaynak yok." };
  if (S.ap < WX_AID_AP) return { ok: false, msg: "Eylem puanın yetmiyor." };
  S.stateBud -= c; S.ap -= WX_AID_AP; X.aidT[key] = S.turn;
  const W = ensureWorld();
  W.rel[cid] = clamp(wRel(cid) + 6, -100, 100);
  gainBrand(0.008);
  gstAdd("p", { muh: 0.012, genc: 0.004 });
  addNews(`Türkiye'den ${ek(wName(cid), "a")} insani yardım: AFAD koordinasyonunda gıda, ilaç ve barınma malzemesi gönderildi.`, "dunya");
  return { ok: true, msg: `${wName(cid)} ile ilişki 6 puan arttı.`, fx: "fly" };
}

/* ---------- Komşuda savaş: karar ---------- */
EVENTS.push({
  id: "wx_savas", chain: true, w: 0, cond: (d) => S.president === "p" && !!wxConf(d.c) && wxLv(d.c) === 3, make: () => ({}),
  view: (d) => { const C = wxConf(d.c); return { icon: "swords", title: `${C.n} savaşı ve Türkiye`, text: `${C.n} hattında çatışmalar savaşa dönüştü. Enerji fiyatları oynak, bölgeden göç ihtimali konuşuluyor. Kabine Ankara'nın tutumunu bekliyor.`,
    choices: [{ t: "Tarafsız kal, arabuluculuk teklif et", sub: "İki tarafla ilişki +, itibar +; arabuluculuk hemen açılır" }, { t: "Enerji stoklarını ve sınır güvenliğini güçlendir", sub: `-${fmtMoney(TLD(15))} devlet bütçesi; 8 ay boyunca fiyat şoklarının yarısı emilir` }, { t: "Sakin kal, piyasaları rahatlat", sub: "Etkisi sınırlı" }] }; },
  apply: (d, i) => {
    const C = wxConf(d.c), W = ensureWorld(), M = ensureMkt();
    if (i === 0) { for (const cid of [C.a, C.b]) W.rel[cid] = clamp(wRel(cid) + 4, -100, 100); S.wx.c[C.id].med = -99; gainBrand(0.012); return "Ankara'nın tarafsız tutumu iki başkentte de olumlu karşılandı. Dünya sekmesinden arabuluculuk yapabilirsin."; }
    if (i === 1) { if (S.stateBud >= TLD(15)) { S.stateBud -= TLD(15); M.buf = S.turn + 8; S.eco.boost += 0.01; gstAdd("p", { mil: 0.015 }); return "Stratejik stoklar dolduruldu; fiyat şoklarının yarısı emilecek."; } S.eco.boost -= 0.005; return "Bütçe yetmedi; önlemler kâğıt üzerinde kaldı."; }
    if (rngNext(S) < 0.5) { S.eco.boost += 0.004; return "Açıklaman piyasaları biraz sakinleştirdi."; } return "Piyasalar açıklamaya fazla tepki vermedi.";
  },
});

/* ---------- Biçim ---------- */
const MKT_NF = {};
function mktFmt(k, v, short) {
  const d = MKT[k], dp = short && v >= 1000 ? 0 : d.dp;
  const nf = MKT_NF[dp] || (MKT_NF[dp] = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: dp, maximumFractionDigits: dp }));
  return d.pre + nf.format(v);
}
function mktChg(k, n = 1) {
  const h = S.mkt && S.mkt.h[k]; if (!h || h.length < 2) return 0;
  const a = h[Math.max(0, h.length - 1 - n)], b = h[h.length - 1];
  return a ? (b - a) / a : 0;
}
function chgHTML(k, n = 1) {
  const c = mktChg(k, n), up = c >= 0, good = MKT[k].inv || k === "usd" || k === "eur" ? !up : up;
  if (Math.abs(c) < 0.0005) return `<em class="mk-ch flat">%0,0</em>`;
  return `<em class="mk-ch ${good ? "good" : "bad"}">${up ? "▲" : "▼"} %${nfTR1.format(Math.abs(c) * 100)}</em>`;
}
function sparkSVG(pts, cls = "") {
  if (!pts || pts.length < 2) return `<svg class="mk-sp ${cls}" viewBox="0 0 60 18" aria-hidden="true"></svg>`;
  const W = 60, H = 18, lo = Math.min(...pts), hi = Math.max(...pts), sp = Math.max(hi - lo, Math.abs(hi) * 0.002 || 1);
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * W, H - 2 - ((v - lo) / sp) * (H - 4)]);
  const d = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  return `<svg class="mk-sp ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${W} ${H}L0 ${H}Z" class="mk-sa"/><path d="${d}" class="mk-sl" vector-effect="non-scaling-stroke"/></svg>`;
}
function mktTile(k) {
  const M = S.mkt, c = mktChg(k, 1), up = c >= 0, good = MKT[k].inv || k === "usd" || k === "eur" ? !up : up;
  return `<div class="mk-t ${Math.abs(c) < 0.0005 ? "" : good ? "good" : "bad"}" title="${esc(MKT[k].n)} · ${esc(MKT[k].sub)}"><div class="mk-n">${icon(MKT[k].ic, 13)}<span>${esc(MKT[k].n)}</span></div><b class="num">${mktFmt(k, M.v[k], true)}</b><div class="mk-s"><small>${esc(MKT[k].sub)}</small>${chgHTML(k)}</div>${sparkSVG(M.h[k].slice(-13))}</div>`;
}
const fmtBn = (x) => `$${nfTR1.format(x)} milyar`;

/* ---------- Arayüz ---------- */
function mktCardHTML(where = "dunya") {
  const M = ensureMkt(); if (!M) return "";
  const keys = where === "ulke" ? ["usd", "eur", "gram", "brent", "bist", "cds"] : MKT_ORDER;
  const en = trEnergy(), dB = en.total - billRef(M), res = mktResTotal(M), rate = policyRate();
  return `<div class="card mk-card"><h3>${icon("chart")} Piyasalar <small class="muted">${fmtDate(S.date.y, S.date.m)}</small></h3><div class="mk-grid">${keys.map(mktTile).join("")}</div>
  <div class="mk-tr"><div><small>Politika faizi</small><b class="num">%${nfTR1.format(rate)}</b></div><div><small>TCMB rezervi</small><b class="num">${fmtBn(res)}</b></div><div class="mk-imp"><small>Enerji ve tahıl ithalatı · yıllık</small><b class="num">${fmtBn(en.total)}<em class="${dB > 0.5 ? "bad" : dB < -0.5 ? "good" : ""}">${Math.abs(dB) >= 0.5 ? ` ${dB > 0 ? "+" : "−"}${nfTR1.format(Math.abs(dB))}` : ""}</em></b></div></div>
  <p class="muted mk-src">Yaklaşık başlangıç değerleri · sonrası simülasyon</p></div>`;
}
function wxCardHTML() {
  ensureWx();
  const list = WX_CONF.filter((C) => wxLv(C.id) > 0).sort((a, b) => wxLv(b.id) - wxLv(a.id) || b.w - a.w);
  const cr = S.wx.cr.map((x) => ({ x, K: WX_CRISES.find((c) => c.id === x.id) })).filter((o) => o.K);
  const row = (C) => { const lv = wxLv(C.id), mk = lv >= 2 ? wxMarketsTxt(C) : []; return `<button class="wx-row lv${lv}" data-a="wsel" data-id="${C.m ? C.m[0] : C.a}"><span class="wx-fl">${flagSVG(C.a, 13)}${flagSVG(C.b, 13)}</span><span class="wx-t"><b>${esc(C.n)}</b>${mk.length ? `<small>${mk.join(" · ")}</small>` : ""}</span><span class="wx-lv">${WX_LV[lv]}</span></button>`; };
  // Türkiye'nin kendi savaşları (devlet katmanı): başkomutan Ordu sekmesine gider
  const tw = typeof dvLive === "function" && dvLive() ? dvWarsOf(DS.me) : [];
  const trow = (w) => { const t = dvWarLead(w), sc = dvScore(w); return `<button class="wx-row lv3" data-a="${dvCmd() ? "dvt" : "wsel"}" data-k="savas" data-id="${t}"><span class="wx-fl">${flagSVG("TUR", 13)}${flagSVG(t, 13)}</span><span class="wx-t"><b>Türkiye – ${esc(wName(t))}</b><small>${dvWarMonths(w)} ay · savaş skoru ${sc > 0 ? "+" : ""}${sc} · ${dvCmd() ? "Ordu sekmesinden yönet" : "ordu hükümetin komutasında"}</small></span><span class="wx-lv">${WX_LV[3]}</span></button>`; };
  return `<div class="card wx-card"><h3>${icon("swords")} Çatışmalar ve krizler</h3><div class="wx-list">${tw.map(trow).join("")}${list.filter((C) => wxLv(C.id) >= 2).map(row).join("") || (tw.length ? "" : `<p class="muted" style="margin:0">Şu an süren bir savaş ya da silahlı çatışma yok.</p>`)}</div>
  ${list.some((C) => wxLv(C.id) === 1) ? `<details class="wx-more"><summary>Gerginlik noktaları (${list.filter((C) => wxLv(C.id) === 1).length})</summary><div class="wx-list">${list.filter((C) => wxLv(C.id) === 1).map(row).join("")}</div></details>` : ""}
  ${cr.length ? `<h4>Küresel gelişmeler</h4><div class="wx-cr">${cr.map((o) => `<span class="chip">${icon(o.K.fx.brent ? "barrel" : o.K.fx.gaz ? "flame" : o.K.fx.bugday ? "wheat" : o.K.fx.xau ? "gold" : "globe", 13)}${esc(o.K.s)}<em class="num">${Math.max(1, o.x.end - S.turn)} ay</em></span>`).join("")}</div>` : ""}</div>`;
}
/* ülke dosyasında: o ülkenin taraf olduğu çatışma */
function wxCountryCardHTML(cid) {
  ensureWx();
  const list = wxOf(cid); if (!list.length) return "";
  return list.map((C) => {
    const lv = wxLv(C.id), other = C.a === cid ? C.b : C.a, mk = wxMarketsTxt(C);
    let acts = "";
    if (lv >= 2 && S.president === "p") {
      const why = wxMedCheck(C), ch = why ? 0 : wxMedChance(C);
      const aidCd = S.wx.aidT && S.wx.aidT[C.id + ":" + cid] !== undefined && S.turn - S.wx.aidT[C.id + ":" + cid] < 6 ? 6 - (S.turn - S.wx.aidT[C.id + ":" + cid]) : 0;
      const aidOff = aidCd || S.stateBud < wxAidCost() || S.ap < WX_AID_AP;
      acts = `<div class="w-acts"><button class="w-act ${why ? "off" : ""}" data-a="wxmed" data-id="${C.id}"><span class="wa-ic">${icon("dove", 20)}</span><span class="wa-t"><b>Arabuluculuk</b><small>İki tarafı İstanbul'da masaya oturt. ${why ? "" : `Başarı ihtimali yaklaşık %${Math.round(ch * 100)}.`}</small></span><span class="wa-c">${why ? `<em>${esc(why)}</em>` : `<i>${icon("bolt", 13)}${WX_MED_AP}</i>`}</span></button>
      <button class="w-act ${aidOff ? "off" : ""}" data-a="wxaid" data-id="${cid}"><span class="wa-ic">${icon("cross", 20)}</span><span class="wa-t"><b>İnsani yardım</b><small>AFAD ile gıda, ilaç ve barınma malzemesi gönder: ${esc(wName(cid))} ile ilişki +6.</small></span><span class="wa-c">${aidCd ? `<em>${aidCd} ay bekle</em>` : `<i>${icon("coin", 13)}${fmtMoney(wxAidCost())}</i><i>${icon("bolt", 13)}${WX_AID_AP}</i>`}</span></button></div>`;
    }
    return `<div class="card wx-cc lv${lv}"><h3>${icon("swords")} ${esc(C.n)} <span class="wx-lv">${WX_LV[lv]}</span></h3>
      <p class="muted" style="margin:0 0 6px;font-size:13.5px">Karşı taraf: ${flagSVG(other, 12)} ${esc(wName(other))} · ${Math.max(1, S.turn - S.wx.c[C.id].t)} aydır bu düzeyde${mk.length && lv >= 2 ? ` · Etkilenen piyasalar: ${mk.join(", ")}` : ""}.</p>
      <div class="wx-meter">${[1, 2, 3].map((i) => `<i class="${i <= lv ? "on" : ""}"></i>`).join("")}</div>${acts}</div>`;
  }).join("");
}
/* haritada savaş ve çatışma işaretleri */
function warMarkers() {
  if (!S || !S.wx) return [];
  const out = [];
  for (const C of WX_CONF) {
    const lv = wxLv(C.id); if (lv < 2) continue;
    for (const cid of C.m || [C.a, C.b]) out.push({ id: cid, kind: "war", lv });
  }
  return out;
}
/* ay sonu özeti için tek satır */
function mktSumHTML() {
  const M = S.mkt; if (!M || !M.h.usd || M.h.usd.length < 2) return "";
  const ks = ["usd", "gram", "brent", "bist"];
  return `<div class="mk-sum">${ks.map((k) => `<span>${icon(MKT[k].ic, 13)}<b>${esc(MKT[k].n)}</b> <span class="num">${mktFmt(k, M.v[k], true)}</span>${chgHTML(k)}</span>`).join("")}</div>`;
}
function ecoClick(a, b) {
  if (a === "wxmed" || a === "wxaid") {
    const r = a === "wxmed" ? wxMediate(b.dataset.id) : wxAid(b.dataset.id);
    if (r.ok) { toast(r.msg, r.soft ? "" : "ok"); r.soft ? SFX.click() : SFX.good && SFX.good(); if (r.fx === "fly" && UI.wmap) UI.wmap.fly(a === "wxaid" ? b.dataset.id : wxConf(b.dataset.id).m ? wxConf(b.dataset.id).m[0] : wxConf(b.dataset.id).b, "#ffffff"); }
    else { toast(r.msg, "bad"); SFX.bad(); }
    renderAll(); saveGame();
    return true;
  }
  return false;
}
