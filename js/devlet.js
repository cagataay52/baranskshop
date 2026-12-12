/* SANDIK — Devlet modu: il grafiği, ülke ve il verileri, oyun durumu, aylık ekonomi, kayıt.
   Bir ülkeyi yönetirsin: bölgeler (eyalet, il, oblast…) sahiplik ve denetim değiştirebilir, ordular yürür, savaşlar
   barış masasında biter. Diğer ülkeler "X Hükümeti" olarak anılır; liderler kurgusaldır. Türkiye'nin illeri ve dünyanın
   birinci düzey idari bölgeleri il grafiğini oluşturur (js/komsu.js, tools/build_komsu.js ile üretilir). */

const DV_SAVE_KEY = "sandik_devlet_v1";
const DVK = { ok: false, wait: [] };
const DV = { byOwner: null, cf: 1, sel: -1, selU: null, mapMode: "siyasi" };
const dvOn = () => !!(typeof S !== "undefined" && S && S.mode === "devlet");

/* il grafiği yalnız Devlet modunda yüklenir */
function dvNeed(cb) {
  if (typeof KOMSU !== "undefined") { dvGraph(); cb && cb(); return; }
  DVK.wait.push(cb);
  if (DVK.loading) return;
  DVK.loading = true;
  const s = document.createElement("script");
  s.src = "js/komsu.js"; s.async = true;
  s.onload = () => { s.remove(); dvGraph(); const w = DVK.wait.splice(0); w.forEach((f) => f && f()); };
  s.onerror = () => { s.remove(); DVK.loading = false; DVK.wait.length = 0; toast("Harita verisi yüklenemedi.", "bad"); };
  document.head.append(s);
}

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
const dvOwner = (p) => (S.own && S.own[p]) || DVK.base[p];
const dvCtl = (p) => (S.ctl && S.ctl[p]) || dvOwner(p);
/* sahiplik ya da denetim değişince harita katmanı yeniden çizilir (DV.ownDirty) */
function dvSetOwner(p, c) { if (c === DVK.base[p]) delete S.own[p]; else S.own[p] = c; delete S.ctl[p]; delete S.sg[p]; DV.byOwner = null; DV.ownDirty = true; }
function dvSetCtl(p, c) { if (c === dvOwner(p)) delete S.ctl[p]; else S.ctl[p] = c; delete S.sg[p]; DV.ownDirty = true; }
function dvOwned(cid) {
  if (!DV.byOwner) {
    DV.byOwner = {};
    for (let p = 0; p < DVK.n; p++) { const o = dvOwner(p); (DV.byOwner[o] || (DV.byOwner[o] = [])).push(p); }
  }
  return DV.byOwner[cid] || [];
}
const dvAlive = (cid) => dvOwned(cid).length > 0;
const dvMe = () => S.me;
const dvIsMe = (c) => c === S.me;
/* görünen ad: oyuncunun ülkesi kendi adıyla, diğerleri "X Hükümeti" */
const dvCName = (cid) => (typeof wName === "function" ? wName(cid) : cid);
const dvGovName = (cid) => `${dvCName(cid)} Hükümeti`;
function dvColor(cid) {
  if (cid === S.me) return S.color;
  if (S.sub[cid] === S.me) return mix(S.color, "#f3ead6", 0.48);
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
function dvRel(cid) { if (S.rel[cid] !== undefined) return S.rel[cid]; return DV.nbSet && DV.nbSet.has(cid) ? 0 : 10; }
function dvRelAdd(cid, d) { if (cid === S.me) return; S.rel[cid] = clamp(Math.round(dvRel(cid) + d), -100, 100); }
const dvRelLabel = (r) => (r >= 60 ? "Dost" : r >= 25 ? "İyi" : r >= -10 ? "Normal" : r >= -45 ? "Soğuk" : "Düşmanca");

/* ---------- il durumu ---------- */
const dvBld = (p) => (S.bld[p] || "").split(",").filter(Boolean);
const dvHas = (p, k) => dvBld(p).includes(k);
const dvUnrest = (p) => S.unr[p] || 0;
function dvDevNow(p) { return clamp(DVK.dev[p] + (dvHas(p, "fab") ? 4 : 0) + (dvHas(p, "yol") ? 6 : 0) + (S.devb[p] || 0), 1, 100); }
function dvStabMul() { return 0.7 + S.stab / 200; }
/* ilin sahibine bu ay bıraktığı vergi */
function dvTaxNow(p) {
  if (dvCtl(p) !== dvOwner(p)) return 0;
  const tx = DV_TAX[S.tax] || DV_TAX.normal, gov = DV_GOV[S.gov] || DV_GOV.demokrasi;
  const dv = dvDevNow(p) / Math.max(1, DVK.dev[p]);
  return dvTax0(p) * (tx.r / 0.04) * gov.tax * dvStabMul() * (1 - dvUnrest(p) / 140) * (dvHas(p, "fab") ? 1.5 : 1) * dv;
}
/* insan gücü: azami havuz ve aylık artış (bin kişi) */
function dvMpMax(cid = S.me) { return (dvPopOf(cid) / 1000) * 0.015; }
function dvMpGain() {
  let k = 0; for (const p of dvOwned(S.me)) if (dvHas(p, "kisla") && dvCtl(p) === S.me) k++;
  return (dvPopOf(S.me) / 1e6) * 0.12 * (1 + Math.min(0.6, k * 0.05)) * (0.5 + S.stab / 100);
}

/* ---------- yeni oyun ---------- */
function dvNewState(o) {
  const CS = dvCS(o.cid);
  const st = {
    mode: "devlet", dv: 1, me: o.cid, gov: o.gov || "demokrasi", color: o.color || DV_COLORS[0], leader: o.leader,
    date: { ...DV_START }, day: 1, turn: 0, money: 0, tax: "normal", stab: 62, ww: 0, mp: 0,
    own: {}, ctl: {}, unr: {}, bld: {}, devb: {}, bq: [], clm: {}, sg: {},
    units: [], uid: 1, wars: [], truce: {}, rel: {}, sub: {}, ai: {}, tez: {}, cd: {},
    news: [], fin: null, uc: 0, loss: 0, stats: { won: 0, lost: 0, annex: 0, peace: 0 }, wid: 1, offer: null,
  };
  return st;
}
/* başlangıç: hazine, insan gücü, birlik maliyeti ve ordunun dağılımı */
function dvSetup() {
  DV.byOwner = null;
  const CS = dvCS(S.me), gdp = dvGdpOf(S.me);
  DV.cf = clamp(gdp / 1400, 0.02, 25);
  S.uc = (gdp * 0.02) / 12 / Math.max(CS.mil, 5);
  S.money = +((gdp * 0.04) / 12 * 6).toFixed(2);
  S.mp = Math.round(dvMpMax() * 0.5);
  DV.nbSet = new Set(dvNeighbors(S.me));
  dvSpawnArmy(S.me, Math.max(CS.mil, 8), null);
  dvNews(`${S.leader.name} devlet başkanı olarak göreve başladı.`, "ulke", S.me);
  S.fin = dvFinCalc();
}

/* ---------- ay sonu ekonomisi ---------- */
/* bir aylık gelir ve gider (hazineye dokunmadan) */
function dvFinCalc() {
  const me = S.me;
  let tax = 0, up = 0, bldUp = 0, trib = 0;
  for (const p of dvOwned(me)) {
    tax += dvTaxNow(p);
    for (const k of dvBld(p)) bldUp += DV_BLD[k].cost(p) * DV_BLD[k].up;
  }
  for (const u of S.units) if (u.o === me) up += u.n * S.uc;
  for (const c in S.sub) if (S.sub[c] === me && dvAlive(c)) { let t = 0; for (const p of dvOwned(c)) if (dvCtl(p) === c) t += dvTax0(p); trib += t * 0.15; }
  const war = dvWarsOf(me).length > 0 ? up * 0.25 : 0;
  const inc = tax + trib, exp = up + bldUp + war;
  return { tax, trib, up, bld: bldUp, war, inc, exp, net: inc - exp };
}
function dvMonthEco() {
  const me = S.me, tx = DV_TAX[S.tax] || DV_TAX.normal, gov = DV_GOV[S.gov] || DV_GOV.demokrasi;
  DV.cf = clamp(dvGdpOf(me) / 1400, 0.02, 25);
  const atWar = dvWarsOf(me).length > 0;
  S.fin = dvFinCalc();
  S.money = +(S.money + S.fin.net).toFixed(4);
  // insan gücü
  S.mp = Math.min(dvMpMax(), S.mp + dvMpGain());
  // huzursuzluk: yeni katılan iller zamanla sakinleşir; birlik bulunan iller daha hızlı
  const here = new Set(S.units.filter((u) => u.o === me).map((u) => u.p));
  let annexU = 0, annexN = 0;
  for (const k in S.unr) {
    const p = +k, v = S.unr[k] - (here.has(p) ? 4.5 : 2.5);
    if (v <= 0 || dvOwner(p) !== me) delete S.unr[k]; else { S.unr[k] = +v.toFixed(1); annexU += v; annexN++; }
  }
  // savaş yorgunluğu
  const mine = dvOwned(me), occ = mine.filter((p) => dvCtl(p) !== me).length / Math.max(1, mine.length);
  const army = Math.max(10, S.units.filter((u) => u.o === me).reduce((t, u) => t + u.n, 0));
  if (atWar) {
    const cbw = Math.max(...dvWarsOf(me).map((w) => (DV_CB[w.cb] || DV_CB.talep).ww));
    S.ww = clamp(S.ww + 1.1 * cbw + (S.loss / army) * 55 + occ * 9, 0, 100);
  } else S.ww = clamp(S.ww - 4, 0, 100);
  S.loss = 0;
  // istikrar
  const target = 56 + gov.stab + tx.stab - S.ww * 0.45 - (annexN ? (annexU / annexN) * 0.18 : 0) - occ * 30 - (S.money < 0 ? 12 : 0);
  S.stab = clamp(S.stab + (target - S.stab) * 0.2 + (Math.random() - 0.5) * 1.2, 0, 100);
  if (S.money < 0) dvNews("Hazine açık veriyor: borçlanma istikrarı sarsıyor.", "ulke", me);
  // ilişkiler yavaşça olağana döner
  for (const c in S.rel) { const base = DV.nbSet && DV.nbSet.has(c) ? 0 : 10, r = S.rel[c]; if (r !== base) S.rel[c] = r + Math.sign(base - r) * Math.min(1, Math.abs(base - r)); }
}

/* ---------- yapım ve talep (günlük) ---------- */
function dvBuild(p, k) {
  const B = DV_BLD[k];
  if (!B || dvOwner(p) !== S.me) return { ok: false, msg: "Yalnız kendi bölgende inşa edebilirsin." };
  if (dvCtl(p) !== S.me) return { ok: false, msg: "Bölge işgal altında." };
  if (dvHas(p, k) || S.bq.some((q) => q.p === p && q.k === k)) return { ok: false, msg: `${B.n} zaten var ya da yapılıyor.` };
  const c = B.cost(p);
  if (S.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  S.money = +(S.money - c).toFixed(4);
  S.bq.push({ p, k, d: B.days });
  return { ok: true, msg: `${dvPName(p)}: ${B.n} yapımı başladı (${Math.round(B.days / 30)} ay).` };
}
function dvDayBuild() {
  for (let i = S.bq.length - 1; i >= 0; i--) {
    const q = S.bq[i];
    if (dvOwner(q.p) !== S.me) { S.bq.splice(i, 1); continue; }
    if (dvCtl(q.p) !== S.me) continue;
    if (--q.d <= 0) {
      S.bq.splice(i, 1);
      S.bld[q.p] = dvBld(q.p).concat(q.k).join(",");
      dvNews(`${dvPName(q.p)}: ${DV_BLD[q.k].n} tamamlandı.`, "ulke", S.me);
      if (typeof dvToast === "function") dvToast(`${DV_BLD[q.k].n} tamamlandı: ${dvPName(q.p)}`, "ok");
    }
  }
  for (const k in S.clm) {
    if (S.clm[k] > 0 && --S.clm[k] === 0) {
      const p = +k;
      dvNews(`${dvPName(p)} için toprak talebi hazır. Artık ${dvGovName(dvOwner(p))}'ne karşı gerekçen var.`, "savas", dvOwner(p));
      if (typeof dvToast === "function") dvToast(`Toprak talebi hazır: ${dvPName(p)}`, "ok");
    }
  }
}
/* toprak talebi: komşu ülkenin sınır bölgesi için; 3 ay sürer, ilişkiyi bozar */
function dvClaimable(p) {
  const o = dvOwner(p);
  if (o === S.me || S.sub[o] === S.me || S.clm[p] !== undefined) return false;
  return DVK.L[p].concat(DVK.SL[p]).some((q) => dvOwner(q) === S.me);
}
function dvClaim(p) {
  if (!dvClaimable(p)) return { ok: false, msg: "Yalnız sınır komşusu bölgeler için talep hazırlanabilir." };
  const c = 0.06 * DV_CF();
  if (S.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  S.money = +(S.money - c).toFixed(4);
  S.clm[p] = 90;
  dvRelAdd(dvOwner(p), -12);
  return { ok: true, msg: `${dvPName(p)} için toprak talebi hazırlanıyor (3 ay).` };
}
/* ilişkileri geliştir: 6 ayda bir */
function dvImprove(cid) {
  const k = "rel:" + cid, t = S.cd[k];
  if (t !== undefined && S.turn - t < 6) return { ok: false, msg: `${6 - (S.turn - t)} ay sonra yeniden denenebilir.` };
  if (dvAtWar(S.me, cid)) return { ok: false, msg: "Savaştayken olmaz." };
  const c = 0.04 * DV_CF();
  if (S.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  S.money = +(S.money - c).toFixed(4); S.cd[k] = S.turn;
  dvRelAdd(cid, 12);
  return { ok: true, msg: `${dvGovName(cid)} ile ilişkiler gelişti.` };
}

/* ---------- haber ---------- */
function dvNews(txt, kind = "ulke", cid = null) {
  S.news.unshift({ t: S.turn, d: S.day, txt, kind, c: cid });
  if (S.news.length > 60) S.news.length = 60;
}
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

/* ---------- kayıt ---------- */
function dvPack() {
  const mapK = (o) => { const r = {}; for (const k in o) r[dvKey(+k)] = o[k]; return r; };
  const d = { ...S, own: mapK(S.own), ctl: mapK(S.ctl), unr: mapK(S.unr), bld: mapK(S.bld), devb: mapK(S.devb), clm: mapK(S.clm), sg: mapK(S.sg) };
  d.bq = S.bq.map((q) => ({ ...q, p: dvKey(q.p) }));
  d.units = S.units.map((u) => ({ ...u, p: dvKey(u.p), path: u.path.map(dvKey) }));
  d.savedAt = Date.now();
  return d;
}
function dvUnpack(d) {
  const mapK = (o) => { const r = {}; for (const k in o || {}) { const p = dvIdx(k); if (p >= 0) r[p] = o[k]; } return r; };
  const st = { ...d, own: mapK(d.own), ctl: mapK(d.ctl), unr: mapK(d.unr), bld: mapK(d.bld), devb: mapK(d.devb), clm: mapK(d.clm), sg: mapK(d.sg) };
  st.bq = (d.bq || []).map((q) => ({ ...q, p: dvIdx(q.p) })).filter((q) => q.p >= 0);
  st.units = (d.units || []).map((u) => ({ ...u, p: dvIdx(u.p), path: (u.path || []).map(dvIdx).filter((p) => p >= 0) })).filter((u) => u.p >= 0);
  for (const k of ["wars", "news"]) if (!Array.isArray(st[k])) st[k] = [];
  for (const k of ["truce", "rel", "sub", "ai", "tez", "cd"]) if (!st[k]) st[k] = {};
  if (!st.stats) st.stats = { won: 0, lost: 0, annex: 0, peace: 0 };
  return st;
}
function dvSave() {
  if (!dvOn() || !DVK.ok) return false;
  try { localStorage.setItem(DV_SAVE_KEY, JSON.stringify(dvPack())); return true; } catch (e) { return false; }
}
function dvReadSave() {
  try { const t = localStorage.getItem(DV_SAVE_KEY); if (!t) return null; const d = JSON.parse(t); if (d && d.mode === "devlet" && d.me) return d; } catch (e) {}
  return null;
}
function dvDeleteSave() { try { localStorage.removeItem(DV_SAVE_KEY); } catch (e) {} }
