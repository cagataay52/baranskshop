/* SANDIK — Devlet katmanı: il grafiği, ülke ve il verileri, durum, aylık ekonomi, kayıt.
   Seçim oyununun içinde dünya canlıdır: bölgeler (eyalet, il, oblast…) sahiplik ve denetim değiştirebilir, ordular
   yürür, savaşlar barış masasında biter. Türk Silahlı Kuvvetlerine Cumhurbaşkanı komuta eder. Diğer ülkeler
   "X Hükümeti" olarak anılır. Türkiye'nin illeri ve dünyanın birinci düzey idari bölgeleri il grafiğini oluşturur
   (js/komsu.js, tools/build_komsu.js ile üretilir).
   Durum Seçim kaydının içinde S.dv olarak durur; bu dosyalar ona DS adıyla erişir. Takvim (S.turn, S.date, S.day)
   ortaktır. */

const DVK = { ok: false };
const DV = { byOwner: null, cf: 1, sel: -1, selU: null, bat: {}, last: {} };
/* Devlet durumu: Seçim oyunundaki S.dv */
let DS = null;
function dvBind() {
  const d = (typeof S !== "undefined" && S && S.dv) || null;
  if (d !== DS) { DS = d; dvCacheReset(); }
  return DS;
}
/* başka bir oyuna geçilince önbellekler bağlanan duruma göre yenilenir */
function dvCacheReset() {
  DV.byOwner = null; DV.bat = {}; DV.selU = null; DV.sel = -1; DV.last = {}; DV.ownDirty = true; DV.forceKey = null; DV.ghost = "";
  if (DS && DVK.ok) { DV.nbSet = new Set(dvNeighbors(DS.me)); DV.cf = clamp(dvGdpOf(DS.me) / 1400, 0.02, 25); }
}
const dvLive = () => !!(dvBind() && DVK.ok);
/* başkomutan: cumhurbaşkanı oyuncuysa Türk Silahlı Kuvvetleri onun emrindedir; değilse hükümet (yapay zekâ) yönetir */
const dvCmd = () => dvLive() && S.president === "p";

/* ---------- il grafiği ---------- */
function dvGraph() {
  if (DVK.ok || typeof KOMSU === "undefined") return DVK.ok;
  const K = KOMSU, n = K.x.length;
  Object.assign(DVK, { n, name: K.n.split("|"), x: K.x, y: K.y, a: K.a, t: K.t, cof: new Array(n), off: {}, cnt: {}, cids: [] });
  for (const s of K.c.split(" ")) {
    const [c, k, m] = s.split(":"), o = parseInt(k, 36);
    DVK.off[c] = o; DVK.cnt[c] = +m; DVK.cids.push(c);
    for (let i = 0; i < +m; i++) DVK.cof[o + i] = c;
  }
  const dec = (s) => s.split(";").map((x) => (x ? x.split(",").map((v) => parseInt(v, 36)) : []));
  DVK.L = dec(K.l); DVK.SL = dec(K.s);
  DVK.capOf = {}; for (const p of K.cap) DVK.capOf[DVK.cof[p]] = p;
  DVK.isCap = new Set(K.cap);
  DVK.base = DVK.cof.map((c) => DV_PARENT[c] || c);
  dvStatics();
  DVK.ok = true;
  return true;
}
const dvKey = (p) => `${DVK.cof[p]}:${p - DVK.off[DVK.cof[p]]}`;
const dvIdx = (k) => { const i = k.lastIndexOf(":"), c = k.slice(0, i), o = DVK.off[c]; return o === undefined ? -1 : o + +k.slice(i + 1); };
const dvTrP = (plate) => DVK.off.TUR + plate - 1;
const dvNb = (p) => DVK.L[p];
const dvSea = (p) => DVK.SL[p];
const dvTer = (p) => DV_TER[DVK.t[p]] || DV_TER.o;
/* il adı: Türkiye'nin illeri, ülke tek bölgeyse ülke adı */
const dvPName = (p) => DVK.name[p] || "Bölge";
const dvDist = (p, q) => Math.hypot(DVK.x[p] - DVK.x[q], DVK.y[p] - DVK.y[q]);

/* ---------- ülke ve il verileri (değişmez) ---------- */
const DVC = {};
function dvCS(cid) {
  if (DVC[cid]) return DVC[cid];
  const g = (typeof wGeo === "function" && wGeo(cid)) || {}, e = DV_ECO[cid], pop = Math.max(1000, g.pop || 1000);
  let gdp, mil;
  if (e) { gdp = e[0]; mil = e[1]; } else { gdp = (pop * (DV_PC[g.c] || 3000)) / 1e9; mil = clamp((pop / 1e6) * 1.6, 0, 300); }
  if (DV_PARENT[cid]) mil = 0;
  const pc = (gdp * 1e9) / pop, dev = clamp(Math.round(30 * Math.log10(Math.max(pc, 320) / 300)), 4, 92);
  return (DVC[cid] = { pop, gdp: Math.max(0.05, gdp), mil, pc, dev, q: 0.55 + dev / 110 });
}
function dvHash(p) { let h = (p + 1) * 2654435761; h ^= h >>> 15; return ((h >>> 0) % 1000) / 1000; }
const DV_RES_V = { petrol: 0.0256, gaz: 0.25, komur: 0.1, altin: 0.145, uranyum: 0.00015, demir: 0.1, bakir: 0.009, lityum: 0.00002, kobalt: 0.00003, nadir: 0.00001, krom: 0.0003, bor: 0.0005, bugday: 0.25 };
function dvStatics() {
  const n = DVK.n;
  DVK.pop = new Float64Array(n); DVK.dev = new Float32Array(n); DVK.gdp = new Float64Array(n); DVK.rv = new Float64Array(n); DVK.V = new Float64Array(n);
  DVK.res = new Array(n).fill(null);
  for (const c of DVK.cids) {
    const o = DVK.off[c], m = DVK.cnt[c], CS = dvCS(c);
    const w = [];
    let sw = 0;
    for (let i = 0; i < m; i++) {
      const p = o + i, T = dvTer(p);
      let wi;
      if (c === "TUR" && typeof PROVS !== "undefined" && PROVS[i + 1]) wi = PROVS[i + 1].pop;
      else wi = Math.sqrt(Math.max(1, DVK.a[p])) * T.pop * (DVK.isCap.has(p) ? 3 : 1) * (0.85 + dvHash(p) * 0.3);
      w.push(wi); sw += wi;
    }
    let sg = 0;
    for (let i = 0; i < m; i++) {
      const p = o + i, T = dvTer(p);
      DVK.pop[p] = (CS.pop * w[i]) / (sw || 1);
      DVK.dev[p] = c === "TUR" && typeof PROVS !== "undefined" && PROVS[i + 1] ? PROVS[i + 1].dev0 : clamp(Math.round(CS.dev + (DVK.isCap.has(p) ? 10 : 0) + T.dev + (dvHash(p + 7) - 0.5) * 8), 3, 97);
      sg += DVK.pop[p] * Math.pow(DVK.dev[p] / 50, 1.6);
    }
    for (let i = 0; i < m; i++) { const p = o + i; DVK.gdp[p] = (CS.gdp * DVK.pop[p] * Math.pow(DVK.dev[p] / 50, 1.6)) / (sg || 1); }
    const K = typeof KAYNAK !== "undefined" ? KAYNAK[c] : null;
    if (K) for (const k in K) {
      const regs = (K[k][1] || []).map((nm) => { for (let i = 0; i < m; i++) if (DVK.name[o + i] === nm) return o + i; return -1; }).filter((p) => p >= 0);
      const v = (K[k][0] || 0) * (DV_RES_V[k] || 0);
      for (const p of regs) { (DVK.res[p] || (DVK.res[p] = [])).push(k); DVK.rv[p] += v / regs.length; }
    }
    for (let i = 0; i < m; i++) { const p = o + i; DVK.V[p] = DVK.gdp[p] + DVK.rv[p] + (DVK.pop[p] / 1e6) * 1.5 + 0.2; }
  }
}
/* "normal" vergiyle ilin aylık geliri (milyar $) */
const dvTax0 = (p) => (DVK.gdp[p] * 0.04 + DVK.rv[p] * 0.12) / 12;
const DV_CF = () => DV.cf || 1;

/* ---------- durum ---------- */
const dvOwner = (p) => (DS.own && DS.own[p]) || DVK.base[p];
const dvCtl = (p) => (DS.ctl && DS.ctl[p]) || dvOwner(p);
/* sahiplik ya da denetim değişince harita katmanı yeniden çizilir (DV.ownDirty) */
function dvSetOwner(p, c) { if (c === DVK.base[p]) delete DS.own[p]; else DS.own[p] = c; delete DS.ctl[p]; delete DS.sg[p]; DV.byOwner = null; DV.ownDirty = true; }
function dvSetCtl(p, c) { if (c === dvOwner(p)) delete DS.ctl[p]; else DS.ctl[p] = c; delete DS.sg[p]; DV.ownDirty = true; }
function dvOwned(cid) {
  if (!DV.byOwner) {
    DV.byOwner = {};
    for (let p = 0; p < DVK.n; p++) { const o = dvOwner(p); (DV.byOwner[o] || (DV.byOwner[o] = [])).push(p); }
  }
  return DV.byOwner[cid] || [];
}
const dvAlive = (cid) => dvOwned(cid).length > 0;
const dvMe = () => DS.me;
const dvIsMe = (c) => c === DS.me;
/* görünen ad: oyuncunun ülkesi kendi adıyla, diğerleri "X Hükümeti" */
const dvCName = (cid) => (typeof wName === "function" ? wName(cid) : cid);
const dvGovName = (cid) => `${dvCName(cid)} Hükümeti`;
function dvColor(cid) {
  if (cid === DS.me) return DS.color;
  if (DS.sub[cid] === DS.me) return mix(DS.color, "#f3ead6", 0.48);
  const g = typeof wGeo === "function" ? wGeo(cid) : null;
  return W_PAL[(((g && g.m) || 1) - 1) % W_PAL.length];
}
/* ülkenin il sayısı ve toplam değeri (sahip olduğu iller) */
function dvValOf(cid) { let v = 0; for (const p of dvOwned(cid)) v += DVK.V[p]; return v; }
function dvGdpOf(cid) { let v = 0; for (const p of dvOwned(cid)) v += DVK.gdp[p]; return v; }
function dvPopOf(cid) { let v = 0; for (const p of dvOwned(cid)) v += DVK.pop[p]; return v; }

/* ülke komşuları (sahip olunan illere göre; kara ve boğaz) */
function dvNeighbors(cid, seaToo = true) {
  const out = new Set();
  for (const p of dvOwned(cid)) {
    for (const q of DVK.L[p]) { const o = dvOwner(q); if (o !== cid) out.add(o); }
    if (seaToo) for (const q of DVK.SL[p]) { const o = dvOwner(q); if (o !== cid) out.add(o); }
  }
  return [...out];
}

/* ilişkiler: -100..100; komşular 0, diğerleri +10 ile başlar */
function dvRel(cid) { if (DS.rel[cid] !== undefined) return DS.rel[cid]; return DV.nbSet && DV.nbSet.has(cid) ? 0 : 10; }
function dvRelAdd(cid, d) { if (cid === DS.me) return; DS.rel[cid] = clamp(Math.round(dvRel(cid) + d), -100, 100); }
const dvRelLabel = (r) => (r >= 60 ? "Dost" : r >= 25 ? "İyi" : r >= -10 ? "Normal" : r >= -45 ? "Soğuk" : "Düşmanca");

/* ---------- il durumu ---------- */
const dvBld = (p) => (DS.bld[p] || "").split(",").filter(Boolean);
const dvHas = (p, k) => dvBld(p).includes(k);
const dvUnrest = (p) => DS.unr[p] || 0;
function dvDevNow(p) { return clamp(DVK.dev[p] + (dvHas(p, "fab") ? 4 : 0) + (dvHas(p, "yol") ? 6 : 0) + (DS.devb[p] || 0), 1, 100); }
function dvStabMul() { return 0.7 + DS.stab / 200; }
/* ilin sahibine bu ay bıraktığı vergi */
function dvTaxNow(p) {
  if (dvCtl(p) !== dvOwner(p)) return 0;
  const tx = DV_TAX[DS.tax] || DV_TAX.normal, gov = DV_GOV[DS.gov] || DV_GOV.demokrasi;
  const dv = dvDevNow(p) / Math.max(1, DVK.dev[p]);
  return dvTax0(p) * (tx.r / 0.04) * gov.tax * dvStabMul() * (1 - dvUnrest(p) / 140) * (dvHas(p, "fab") ? 1.5 : 1) * dv;
}
/* insan gücü: azami havuz ve aylık artış (bin kişi) */
function dvMpMax(cid = DS.me) { return (dvPopOf(cid) / 1000) * 0.015; }
function dvMpGain() {
  let k = 0; for (const p of dvOwned(DS.me)) if (dvHas(p, "kisla") && dvCtl(p) === DS.me) k++;
  return (dvPopOf(DS.me) / 1e6) * 0.12 * (1 + Math.min(0.6, k * 0.05)) * (0.5 + DS.stab / 100);
}

/* ---------- yeni dünya ----------
   Seçim oyunu başlarken (ya da eski bir kayıt açılırken) kurulur: Türkiye barışta, ordusu sınırlara ve
   başkente dağılmış. Türkiye'nin rengi dünya haritasındaki rengidir. */
function dvNewWorld() {
  dvGraph();
  const st = {
    me: "TUR", gov: "demokrasi", color: typeof W_TR_FILL !== "undefined" ? W_TR_FILL : DV_COLORS[0],
    money: 0, tax: "normal", stab: 62, ww: 0, mp: 0,
    own: {}, ctl: {}, unr: {}, bld: {}, devb: {}, bq: [], clm: {}, sg: {},
    units: [], uid: 1, wars: [], truce: {}, rel: {}, sub: {}, ai: {}, tez: {}, cd: {},
    fin: null, uc: 0, loss: 0, stats: { won: 0, lost: 0, annex: 0, peace: 0 }, wid: 1, offer: null,
  };
  const old = DS; DS = st; DV.byOwner = null;
  try { dvSetup(); } finally { DS = old; dvCacheReset(); }
  return st;
}
/* başlangıç: hazine, insan gücü, birlik maliyeti ve ordunun dağılımı */
function dvSetup() {
  DV.byOwner = null;
  const CS = dvCS(DS.me), gdp = dvGdpOf(DS.me);
  DV.cf = clamp(gdp / 1400, 0.02, 25);
  DS.uc = (gdp * 0.02) / 12 / Math.max(CS.mil, 5);
  // savunma fonu: birkaç aylık ödenekle başlar
  DS.money = +((gdp * 0.02) / 12 * 4).toFixed(2);
  DS.mp = Math.round(dvMpMax() * 0.5);
  DV.nbSet = new Set(dvNeighbors(DS.me));
  dvSpawnArmy(DS.me, Math.max(CS.mil, 8), null);
  DS.fin = dvFinCalc();
}

/* ---------- ay sonu ekonomisi ---------- */
/* bir aylık gelir ve gider (hazineye dokunmadan) */
/* aylık savunma hesabı (milyar $). Türkiye'nin kendi illerinin vergisi devlet bütçesindedir; ordu, devlet
   bütçesindeki savunma kaleminden ödenek alır. İlhak edilen bölgelerin vergisi ve harekât giderleri
   devlet bütçesine gelir ve gider olarak yazılır (butce.js). */
function dvFinCalc() {
  const me = DS.me;
  let ann = 0, up = 0, bldUp = 0, trib = 0;
  for (const p of dvOwned(me)) {
    if (DVK.cof[p] !== me) ann += dvTaxNow(p);
    for (const k of dvBld(p)) bldUp += DV_BLD[k].cost(p) * DV_BLD[k].up;
  }
  for (const u of DS.units) if (u.o === me) up += u.n * DS.uc;
  for (const c in DS.sub) if (DS.sub[c] === me && dvAlive(c)) { let t = 0; for (const p of dvOwned(c)) if (dvCtl(p) === c) t += dvTax0(p); trib += t * 0.15; }
  const war = dvWarsOf(me).length > 0 ? up * 0.25 : 0, allot = dvAllot();
  const inc = allot + trib, exp = up + bldUp;
  return { allot, ann, trib, up, bld: bldUp, war, inc, exp, net: inc - exp };
}
/* savunma kaleminin Silahlı Kuvvetler'e ayrılan payı: aylık milyar $ */
const DV_ALLOT = 0.62;
function dvAllot() {
  const F = typeof ensureFisc === "function" && typeof S !== "undefined" && S && S.eco ? ensureFisc() : null;
  if (!F || typeof fiscFlows !== "function") return (dvGdpOf(DS.me) * 0.02) / 12 * 1.25;
  return (fiscFlows(F).sp.savunma * DV_ALLOT * 1000) / 12 / Math.max(1, usdNow());
}
/* devlet bütçesine yazılanlar (yıllık trilyon TL): harekât gideri ve ilhak edilen bölgelerin vergisi */
function dvFiscLink() {
  const d = typeof S !== "undefined" && S && S.dv; if (!d || d.pk || !d.fin) return null;
  const k = (bn) => (bn * 12 * usdNow()) / 1000;
  return { war: k(d.fin.war || 0), ilhak: k(d.fin.ann || 0) };
}
/* hazineye giren (+) ya da hazineden çıkan (−) tutar, milyar $: TL borç stokuna yazılır */
function dvTreasury(bn) {
  const F = typeof ensureFisc === "function" ? ensureFisc() : null;
  if (!F) { DS.money = +(DS.money + bn).toFixed(4); return; }
  F.debtTL = Math.max(0, F.debtTL - (bn * usdNow()) / 1000);
}
function dvMonthEco() {
  const me = DS.me, tx = DV_TAX[DS.tax] || DV_TAX.normal, gov = DV_GOV[DS.gov] || DV_GOV.demokrasi;
  DV.cf = clamp(dvGdpOf(me) / 1400, 0.02, 25);
  const atWar = dvWarsOf(me).length > 0;
  DS.fin = dvFinCalc();
  DS.money = +(DS.money + DS.fin.net).toFixed(4);
  // insan gücü
  DS.mp = Math.min(dvMpMax(), DS.mp + dvMpGain());
  // huzursuzluk: yeni katılan iller zamanla sakinleşir; birlik bulunan iller daha hızlı
  const here = new Set(DS.units.filter((u) => u.o === me).map((u) => u.p));
  let annexU = 0, annexN = 0;
  for (const k in DS.unr) {
    const p = +k, v = DS.unr[k] - (here.has(p) ? 4.5 : 2.5);
    if (v <= 0 || dvOwner(p) !== me) delete DS.unr[k]; else { DS.unr[k] = +v.toFixed(1); annexU += v; annexN++; }
  }
  // savaş yorgunluğu
  const mine = dvOwned(me), occ = mine.filter((p) => dvCtl(p) !== me).length / Math.max(1, mine.length);
  const army = Math.max(10, DS.units.filter((u) => u.o === me).reduce((t, u) => t + u.n, 0));
  if (atWar) {
    const cbw = Math.max(...dvWarsOf(me).map((w) => (DV_CB[w.cb] || DV_CB.talep).ww));
    DS.ww = clamp(DS.ww + 1.1 * cbw + (DS.loss / army) * 55 + occ * 9, 0, 100);
  } else DS.ww = clamp(DS.ww - 4, 0, 100);
  DS.loss = 0;
  // istikrar
  const target = 56 + gov.stab + tx.stab - DS.ww * 0.45 - (annexN ? (annexU / annexN) * 0.18 : 0) - occ * 30 - (DS.money < 0 ? 12 : 0);
  DS.stab = clamp(DS.stab + (target - DS.stab) * 0.2 + (Math.random() - 0.5) * 1.2, 0, 100);
  dvPolitics();
  // savunma fonu eksiye düşerse açık ek bütçeyle (borçlanarak) kapatılır
  if (DS.money < 0) { dvTreasury(DS.money); dvNews(`Savunma fonundaki ${dvMoney(-DS.money)} açık ek bütçeyle kapatıldı.`); DS.money = 0; }
  // ilişkiler yavaşça olağana döner
  for (const c in DS.rel) { const base = DV.nbSet && DV.nbSet.has(c) ? 0 : 10, r = DS.rel[c]; if (r !== base) DS.rel[c] = r + Math.sign(base - r) * Math.min(1, Math.abs(base - r)); }
}

/* ---------- savaşın iç siyasete etkisi ----------
   Savaşın ilk aylarında hükümete destek artar (bayrak etrafında kenetlenme); savaş uzadıkça yorgunluk,
   kayıplar ve kaybedilen iller hükümet partisinin desteğini düşürür. Kazanılan muharebeler ve ilhaklar
   milliyetçi seçmende karşılık bulur. */
function dvPolitics() {
  const gov = typeof party === "function" && party(S.president); if (!gov) return;
  const st = DS.stats, last = DS.pst || { won: st.won, lost: st.lost, annex: st.annex };
  const dw = st.won - last.won, dl = st.lost - last.lost, da = st.annex - last.annex;
  DS.pst = { won: st.won, lost: st.lost, annex: st.annex };
  const ws = dvWarsOf(DS.me);
  let b = 0;
  if (ws.length) {
    const mo = Math.max(...ws.map(dvWarMonths));
    if (mo <= 2) b += 0.01;
    b -= DS.ww * 0.0003;
  }
  b += clamp(dw * 0.003 - dl * 0.004, -0.02, 0.02) + Math.min(0.03, da * 0.005);
  const occ = dvOwned(DS.me).filter((p) => DVK.cof[p] === DS.me && dvCtl(p) !== DS.me).length;
  b -= Math.min(0.03, occ * 0.002);
  DS.pol = +b.toFixed(4);
  if (!b && !dw && !da) return;
  gov.brand = clamp(gov.brand + b, 0.15, 1.8);
  if (typeof gstAdd === "function") gstAdd(gov.id, { mil: clamp(dw * 0.002 + da * 0.004 - dl * 0.002, -0.02, 0.03), genc: ws.length ? -DS.ww * 0.0001 : 0, kur: ws.length ? -0.002 : 0 });
}
/* Türkiye savaştayken piyasalara şok (ekonomi.js wxShocks): risk primi, kur, petrol, büyüme */
function dvWarShock() {
  if (!dvLive()) return null;
  const ws = dvWarsOf(DS.me); if (!ws.length) return null;
  let risk = 0, brent = 0, near = 0;
  const myP = Math.max(1, dvArmyPow(DS.me));
  for (const w of ws) {
    for (const c of dvSides(w).them) {
      const big = clamp(dvArmyPow(c) / myP, 0.2, 2);
      risk += 0.2 + 0.25 * big;
      brent += (typeof wxShare === "function" ? wxShare(c, "petrol") : 0) * 1.5;
    }
    near += 0.5;
  }
  const occ = dvOwned(DS.me).filter((p) => DVK.cof[p] === DS.me && dvCtl(p) !== DS.me).length;
  return { risk: Math.min(2, risk + occ * 0.05), brent: Math.min(0.6, brent), near: Math.min(2, near + occ * 0.1) };
}
/* savaş başlarken ani piyasa tepkisi */
function dvWarJolt(big) {
  if (typeof mktJump !== "function" || typeof ensureMkt !== "function" || !ensureMkt()) return;
  const j = 0.015 + 0.025 * clamp(big, 0.2, 2) / 2;
  mktJump("usd", j);
  S.mkt.v.bist *= 1 - j * 2;
  S.mkt.v.cds = Math.min(1400, S.mkt.v.cds + 40 + 60 * clamp(big, 0.2, 2));
}

/* ---------- yapım ve talep (günlük) ---------- */
function dvBuild(p, k) {
  const B = DV_BLD[k];
  if (!B || dvOwner(p) !== DS.me) return { ok: false, msg: "Yalnız kendi bölgende inşa edebilirsin." };
  if (dvCtl(p) !== DS.me) return { ok: false, msg: "Bölge işgal altında." };
  if (dvHas(p, k) || DS.bq.some((q) => q.p === p && q.k === k)) return { ok: false, msg: `${B.n} zaten var ya da yapılıyor.` };
  const c = B.cost(p);
  if (DS.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  DS.money = +(DS.money - c).toFixed(4);
  DS.bq.push({ p, k, d: B.days });
  return { ok: true, msg: `${dvPName(p)}: ${B.n} yapımı başladı (${Math.round(B.days / 30)} ay).` };
}
function dvDayBuild() {
  for (let i = DS.bq.length - 1; i >= 0; i--) {
    const q = DS.bq[i];
    if (dvOwner(q.p) !== DS.me) { DS.bq.splice(i, 1); continue; }
    if (dvCtl(q.p) !== DS.me) continue;
    if (--q.d <= 0) {
      DS.bq.splice(i, 1);
      DS.bld[q.p] = dvBld(q.p).concat(q.k).join(",");
      dvNews(`${dvPName(q.p)}: ${DV_BLD[q.k].n} tamamlandı.`, "ulke", DS.me);
      if (typeof dvToast === "function") dvToast(`${DV_BLD[q.k].n} tamamlandı: ${dvPName(q.p)}`, "ok");
    }
  }
  for (const k in DS.clm) {
    if (DS.clm[k] > 0 && --DS.clm[k] === 0) {
      const p = +k;
      dvNews(`${dvPName(p)} için toprak talebi hazır. Artık ${dvGovName(dvOwner(p))}'ne karşı gerekçen var.`, "savas", dvOwner(p));
      if (typeof dvToast === "function") dvToast(`Toprak talebi hazır: ${dvPName(p)}`, "ok");
    }
  }
}
/* toprak talebi: komşu ülkenin sınır bölgesi için; 3 ay sürer, ilişkiyi bozar */
function dvClaimable(p) {
  const o = dvOwner(p);
  if (o === DS.me || DS.sub[o] === DS.me || DS.clm[p] !== undefined) return false;
  return DVK.L[p].concat(DVK.SL[p]).some((q) => dvOwner(q) === DS.me);
}
function dvClaim(p) {
  if (!dvClaimable(p)) return { ok: false, msg: "Yalnız sınır komşusu bölgeler için talep hazırlanabilir." };
  const c = 0.06 * DV_CF();
  if (DS.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  DS.money = +(DS.money - c).toFixed(4);
  DS.clm[p] = 90;
  dvRelAdd(dvOwner(p), -12);
  return { ok: true, msg: `${dvPName(p)} için toprak talebi hazırlanıyor (3 ay).` };
}
/* ilişkileri geliştir: 6 ayda bir */
function dvImprove(cid) {
  const k = "rel:" + cid, t = DS.cd[k];
  if (t !== undefined && S.turn - t < 6) return { ok: false, msg: `${6 - (S.turn - t)} ay sonra yeniden denenebilir.` };
  if (dvAtWar(DS.me, cid)) return { ok: false, msg: "Savaştayken olmaz." };
  const c = 0.04 * DV_CF();
  if (DS.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  DS.money = +(DS.money - c).toFixed(4); DS.cd[k] = S.turn;
  dvRelAdd(cid, 12);
  return { ok: true, msg: `${dvGovName(cid)} ile ilişkiler gelişti.` };
}

/* ---------- haber ---------- */
/* Devlet haberleri Seçim oyununun gündemine "Dünya" haberi olarak düşer */
function dvNews(txt) { if (typeof addNews === "function" && S && S.news) addNews(txt, "dunya"); }
function dvFmtDate(t, d) { const y = DV_START.y + Math.floor((DV_START.m + t) / 12), m = (DV_START.m + t) % 12; return `${d ? d + " " : ""}${MONTHS[m]} ${y}`; }

/* ---------- para ---------- */
function dvMoney(v, sign) {
  const a = Math.abs(v), s = v < 0 ? "−" : sign && v > 0 ? "+" : "";
  if (a >= 100) return `${s}${fmtInt(a)} mr $`;
  if (a >= 1) return `${s}${nfTR1.format(a)} mr $`;
  if (a >= 0.001) return `${s}${fmtInt(a * 1000)} mn $`;
  return `${s}0 $`;
}
const dvK = (k) => (k >= 1000 ? `${nfTR1.format(k / 1000)} Mn` : k >= 10 ? `${fmtInt(k)} bin` : `${nfTR1.format(Math.max(0, k))} bin`);

/* ---------- kayıt ----------
   Bölge numaraları il grafiği yeniden üretilince değişebilir; kayıtta "ÜLKE:sıra" anahtarları kullanılır. */
function dvPack(ds) {
  const mapK = (o) => { const r = {}; for (const k in o) r[dvKey(+k)] = o[k]; return r; };
  const d = { ...ds, pk: 1, own: mapK(ds.own), ctl: mapK(ds.ctl), unr: mapK(ds.unr), bld: mapK(ds.bld), devb: mapK(ds.devb), clm: mapK(ds.clm), sg: mapK(ds.sg) };
  d.bq = ds.bq.map((q) => ({ ...q, p: dvKey(q.p) }));
  d.units = ds.units.map((u) => ({ ...u, p: dvKey(u.p), path: u.path.map(dvKey) }));
  return d;
}
function dvUnpack(d) {
  dvGraph();
  const mapK = (o) => { const r = {}; for (const k in o || {}) { const p = dvIdx(k); if (p >= 0) r[p] = o[k]; } return r; };
  const st = { ...d, own: mapK(d.own), ctl: mapK(d.ctl), unr: mapK(d.unr), bld: mapK(d.bld), devb: mapK(d.devb), clm: mapK(d.clm), sg: mapK(d.sg) };
  delete st.pk;
  st.bq = (d.bq || []).map((q) => ({ ...q, p: dvIdx(q.p) })).filter((q) => q.p >= 0);
  st.units = (d.units || []).map((u) => ({ ...u, p: dvIdx(u.p), path: (u.path || []).map(dvIdx).filter((p) => p >= 0) })).filter((u) => u.p >= 0);
  if (!Array.isArray(st.wars)) st.wars = [];
  for (const k of ["truce", "rel", "sub", "ai", "tez", "cd"]) if (!st[k]) st[k] = {};
  if (!st.stats) st.stats = { won: 0, lost: 0, annex: 0, peace: 0 };
  return st;
}
/* Seçim kaydı açılırken: paketli Devlet durumu açılır, hiç yoksa (eski kayıt) yeni dünya kurulur */
function dvLoad(d) {
  if (typeof KOMSU === "undefined") return;
  d.dv = d.dv && d.dv.pk ? dvUnpack(d.dv) : d.dv && Array.isArray(d.dv.units) ? d.dv : dvNewWorld();
}
/* ayrı Devlet modunun eski kaydı artık kullanılmaz */
function dvDropOldSave() { try { localStorage.removeItem("sandik_devlet_v1"); } catch (e) {} }
