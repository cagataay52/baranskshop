/* SANDIK — Devlet modu: savaş ilanı, Meclis tezkeresi, savaş skoru ve barış masası.
   Savaş bir gerekçeyle açılır; demokraside Meclis'ten tezkere çıkması gerekir. Savaş skoru işgal edilen bölgelerin
   değeri, kazanılan muharebeler ve başkentin durumuyla hesaplanır (-100..100). Barış masasında skor kadar talep
   yapılabilir: işgal edilen bölgeler, tazminat, kukla hükümet ya da bir ulusu serbest bırakma. */

/* ---------- gerekçe ve koşullar ---------- */
function dvCBs(t) {
  const L = [];
  if (dvOwned(t).some((p) => DVK.base[p] === DS.me)) L.push("geri");
  if (Object.keys(DS.clm).some((k) => DS.clm[k] === 0 && dvOwner(+k) === t)) L.push("talep");
  if (DS.hostile && DS.hostile[t] !== undefined && S.turn - DS.hostile[t] <= 36) L.push("karsilik");
  L.push("yok");
  return L;
}
function dvCanDeclare(t) {
  if (!t || t === DS.me || !dvAlive(t)) return { ok: false, why: "Bu ülkeye savaş açılamaz." };
  if (DS.sub[t] === DS.me) return { ok: false, why: "Kukla hükümetine savaş açamazsın." };
  if (DS.sub[DS.me]) return { ok: false, why: "Bağımsız değilsin." };
  if (dvAtWar(DS.me, t)) return { ok: false, why: "Zaten savaştasınız." };
  if (DS.truce[t] !== undefined && DS.truce[t] > S.turn) return { ok: false, why: `Ateşkes sürüyor: ${DS.truce[t] - S.turn} ay.` };
  if (!dvNeighbors(DS.me).includes(t) && !Object.keys(DS.sub).some((c) => DS.sub[c] === DS.me && dvNeighbors(c).includes(t))) return { ok: false, why: "Sınırın ya da boğaz geçişin yok: kara ordusu ulaşamaz." };
  if (DV_GOV[DS.gov].tez && DS.tez[t] !== undefined && S.turn - DS.tez[t] < DV_TEZ_WAIT) return { ok: false, why: `Tezkere reddedildi; ${DV_TEZ_WAIT - (S.turn - DS.tez[t])} ay sonra yeniden sunulabilir.` };
  return { ok: true };
}
/* ordunun kâğıt üstündeki gücü (savaşta değilken yapay zekâ ordusu soyuttur) */
function dvArmyPow(c) {
  const us = DS.units.filter((u) => u.o === c);
  if (us.length) return us.reduce((t, u) => t + dvPower(u), 0);
  const A = DS.ai[c], mil = A && A.mil !== undefined ? A.mil : dvCS(c).mil;
  return mil * dvCS(c).q * (dvAlive(c) ? Math.min(1, dvValOf(c) / Math.max(0.1, dvValOf0(c))) : 0);
}
function dvValOf0(c) { const o = DVK.off[c]; if (o === undefined) return dvValOf(c) || 1; let v = 0; for (let i = 0; i < DVK.cnt[c]; i++) v += DVK.V[o + i]; return v || 1; }
function dvSidePow(c) { let t = dvArmyPow(c); for (const s in DS.sub) if (DS.sub[s] === c) t += dvArmyPow(s); return t; }
/* tezkerenin geçme olasılığı */
function dvTezOdds(t, cb) {
  const C = DV_CB[cb] || DV_CB.yok, r = dvRel(t), ratio = dvSidePow(DS.me) / Math.max(1, dvSidePow(t));
  return clamp(C.sup + (DS.stab - 50) / 250 - DS.ww / 160 + clamp((ratio - 1) * 0.08, -0.14, 0.14) + (r < -40 ? 0.08 : r > 40 ? -0.1 : 0), 0.03, 0.97);
}
/* Meclis oylaması: gerçek sandalyeler. Hükümet ve ortakları kabul eder; muhalefet partileri ideolojisine,
   savaşın gerekçesine ve kamuoyuna göre oy verir. mine: oyuncunun partisinin kararı (y / n / a) */
function dvVote(t, cb, mine) {
  const o = dvTezOdds(t, cb), gov = new Set([S.president, ...((S.coalition && S.coalition.gov === S.president && S.coalition.partners) || [])]);
  const rows = [];
  let yes = 0, no = 0, abs = 0;
  for (const P of S.parties) {
    const n = typeof seatsOf === "function" ? seatsOf(P.id) : 0; if (!n) continue;
    let sh, ab;
    if (P.id === "p" && mine) { sh = mine === "y" ? 0.97 : mine === "a" ? 0.03 : 0.02; ab = mine === "a" ? 0.92 : 0.02; }
    else if (gov.has(P.id)) { sh = 0.94 + Math.random() * 0.05; ab = 0.02; }
    else { sh = clamp(o - 0.3 + (P.ideo[1] || 0) * 0.45 + (P.ideo[2] || 0) * 0.25 + (Math.random() - 0.5) * 0.2, 0.01, 0.97); ab = 0.03 + Math.random() * 0.06; }
    const y = Math.round(n * sh), a = Math.min(n - y, Math.round(n * ab)), r = n - y - a;
    rows.push({ pid: P.id, y, n: r, a });
    yes += y; no += r; abs += a;
  }
  // bağımsızlar
  const nx = (S.parliament && S.parliament.x) || 0;
  if (nx) { const y = Math.round(nx * clamp(o + (Math.random() - 0.5) * 0.3, 0.05, 0.95)), a = Math.min(nx - y, Math.round(nx * 0.1)); rows.push({ pid: "x", y, n: nx - y - a, a }); yes += y; no += nx - y - a; abs += a; }
  return { yes, no, abs, pass: yes > no, rows: rows.sort((x, z) => z.y + z.n + z.a - (x.y + x.n + x.a)) };
}

/* ---------- savaş ilanı ---------- */
function dvWarSide(c) { const L = [c]; for (const s in DS.sub) if (DS.sub[s] === c && dvAlive(s)) L.push(s); return L; }
function dvStartWar(att, t, cb) {
  const a = dvWarSide(att), d = dvWarSide(t);
  const ov = DS.sub[t]; if (ov && ov !== att && dvAlive(ov) && !d.includes(ov)) d.push(ov);
  const w = { id: DS.wid++, a, d, cb, t0: S.turn, bs: 0, btl: 0, l: {}, tgt: t, att };
  DS.wars.push(w);
  // Türkiye savaşa girince piyasalar sarsılır
  if ((a.includes(DS.me) || d.includes(DS.me)) && typeof dvWarJolt === "function") dvWarJolt(dvArmyPow(att === DS.me ? t : att) / Math.max(1, dvArmyPow(DS.me)));
  for (const c of a.concat(d)) {
    if (c === DS.me) continue;
    const CS = dvCS(c), A = DS.ai[c] || (DS.ai[c] = {});
    if (A.mil === undefined) A.mil = CS.mil;
    A.mx = dvMpMax(c); if (A.mp === undefined) A.mp = A.mx * 0.5;
    A.ww = A.ww || 0;
    if (!DS.units.some((u) => u.o === c)) dvSpawnArmy(c, Math.max(2, A.mil * 0.85), dvEnemies(c));
  }
  return w;
}
function dvDeclare(t, cb) {
  const C = DV_CB[cb] || DV_CB.yok, gov = DV_GOV[DS.gov];
  const w = dvStartWar(DS.me, t, cb);
  DS.stab = clamp(DS.stab + C.stab - (gov.tez ? 0 : 5), 0, 100);
  dvRelAdd(t, -45);
  const nb = new Set(dvNeighbors(t));
  for (const c of nb) if (c !== DS.me) dvRelAdd(c, C.rel / 2 - (gov.tez ? 0 : 4));
  if (C.rel <= -20) for (const g of WORLD_GEO.countries) if (!nb.has(g.id) && g.id !== DS.me && g.id !== t) dvRelAdd(g.id, C.rel / 5);
  dvNews(`${dvGovName(t)}'ne savaş ilan edildi. Gerekçe: ${C.n.toLocaleLowerCase("tr")}.`, "savas", t);
  return w;
}
/* yapay zekânın oyuncuya savaş açması (ilişki çok kötü, güç üstünlüğü varsa; seyrek) */
function dvAIWarCheck() {
  if (S.turn < 6) return;
  for (const c of dvNeighbors(DS.me)) {
    if (c === DS.me || DS.sub[c] || dvAtWar(DS.me, c) || !dvAlive(c) || DV_PARENT[c]) continue;
    if (DS.truce[c] !== undefined && DS.truce[c] > S.turn) continue;
    if (dvRel(c) > -50 || dvWarsOf(c).length) continue;
    const ratio = dvSidePow(c) / Math.max(1, dvSidePow(DS.me));
    if (ratio < 1.3 || Math.random() > 0.02 + (ratio - 1.3) * 0.02) continue;
    DS.hostile = DS.hostile || {};
    DS.hostile[c] = S.turn;
    dvStartWar(c, DS.me, "sinir");
    dvNews(`${dvGovName(c)} sınır anlaşmazlığı gerekçesiyle savaş ilan etti.`, "savas", c);
    if (typeof dvAlert === "function") dvAlert("war", c);
    return;
  }
}

/* ---------- savaş skoru ---------- */
function dvSides(w) { const mine = w.a.includes(DS.me) ? w.a : w.d; return { mine, them: mine === w.a ? w.d : w.a }; }
function dvOccShare(owners, by) {
  let tot = 0, occ = 0;
  for (const c of owners) for (const p of dvOwned(c)) { tot += DVK.V[p]; if (by.includes(dvCtl(p))) occ += DVK.V[p]; }
  return tot ? occ / tot : 0;
}
function dvScore(w) {
  const { mine, them } = dvSides(w);
  const lead = them.includes(w.tgt) && w.tgt !== DS.me ? w.tgt : w.att !== DS.me ? w.att : them[0];
  let s = 75 * dvOccShare(them, mine) - 75 * dvOccShare(mine, them);
  const capT = DVK.capOf[lead], capM = DVK.capOf[DS.me];
  if (capT !== undefined && dvOwner(capT) === lead && mine.includes(dvCtl(capT))) s += 15;
  if (capM !== undefined && dvOwner(capM) === DS.me && them.includes(dvCtl(capM))) s -= 15;
  s += mine === w.a ? w.bs || 0 : -(w.bs || 0);
  return clamp(Math.round(s), -100, 100);
}
const dvWarLead = (w) => { const { them } = dvSides(w); return them.includes(w.tgt) && w.tgt !== DS.me ? w.tgt : w.att !== DS.me ? w.att : them[0]; };
const dvWarMonths = (w) => S.turn - w.t0;

/* ---------- barış masası ----------
   anlaşma: { prov: [il], rep: 0/10/20/30, pup: bool, rel: [ülke] } — talep eden taraf oyuncuysa "biz", değilse "onlar" */
function dvProvCost(p) { const o = dvOwner(p); return 1 + (75 * DVK.V[p]) / Math.max(0.1, dvValOf(o)); }
function dvPupCost(t) { return Math.round(45 + (20 * dvValOf(t)) / Math.max(0.1, dvValOf(t) + dvValOf(DS.me))); }
function dvReleasable(t) {
  const m = {};
  for (const p of dvOwned(t)) { const b = DVK.base[p]; if (b !== t && b !== DS.me && !DV_PARENT[b]) (m[b] || (m[b] = [])).push(p); }
  return m;
}
function dvRelCost(t, c) { const L = dvReleasable(t)[c] || []; return Math.round(8 + (75 * L.reduce((s, p) => s + DVK.V[p], 0)) / Math.max(0.1, dvValOf(t))); }
const dvRepAmt = (t, k) => +(dvGdpOf(t) * 0.02 * (k / 10)).toFixed(3);
function dvDealCost(w, D) {
  const t = dvWarLead(w);
  let c = 0;
  for (const p of D.prov || []) c += dvProvCost(p);
  c += D.rep || 0;
  if (D.pup) c += dvPupCost(t);
  for (const r of D.rel || []) c += dvRelCost(t, r);
  return Math.round(c);
}
/* yapay zekâ kabul eder mi (oyuncunun talebi) */
function dvAIAccepts(w, D) {
  const sc = dvScore(w), cost = dvDealCost(w, D), t = dvWarLead(w), A = DS.ai[t] || {}, mo = dvWarMonths(w);
  if (!cost) return sc >= -5 || mo >= 18 || (A.ww || 0) > 40;
  return cost <= Math.max(0, sc) + (A.ww || 0) / 8;
}
/* yapay zekânın şartları (oyuncu kaybediyorsa): işgal ettiği oyuncu bölgeleri, artarsa tazminat */
function dvAIDemand(w) {
  const sc = -dvScore(w), { mine, them } = dvSides(w), D = { prov: [], rep: 0, pup: false, rel: [], to: dvWarLead(w) };
  if (sc <= 0) return D;
  let left = sc;
  const occ = [];
  for (const c of mine) for (const p of dvOwned(c)) if (them.includes(dvCtl(p))) occ.push(p);
  occ.sort((p, q) => DVK.V[q] - DVK.V[p]);
  for (const p of occ) { const c = dvProvCost(p); if (c <= left && dvOwned(dvOwner(p)).length > 1) { D.prov.push(p); left -= c; } }
  if (left >= 10) D.rep = Math.min(30, Math.floor(left / 10) * 10);
  return D;
}

/* ---------- barışı uygula ---------- */
function dvSendHome(u) {
  if (dvAllied(u.o, dvCtl(u.p))) return true;
  // en yakın kendi bölgesi (komşuluk üzerinden genişleyerek)
  const seen = new Set([u.p]); let fr = [u.p];
  for (let k = 0; k < 60 && fr.length; k++) {
    const nx = [];
    for (const p of fr) for (const q of DVK.L[p].concat(DVK.SL[p])) {
      if (seen.has(q)) continue; seen.add(q);
      if (dvAllied(u.o, dvCtl(q))) { u.p = q; u.path = []; u.t = 0; return true; }
      nx.push(q);
    }
    fr = nx;
  }
  const own = dvOwned(u.o).find((q) => dvCtl(q) === u.o);
  if (own !== undefined) { u.p = own; u.path = []; return true; }
  return false;
}
/* winner: talepleri alan taraf ("me" ya da yapay zekâ). D.to: talebi kim alıyor */
function dvMakePeace(w, D, meGets) {
  const { mine, them } = dvSides(w), t = dvWarLead(w);
  const giver = meGets ? t : DS.me, taker = meGets ? DS.me : D.to || t;
  const taken = [];
  for (const p of D.prov || []) {
    const o = dvOwner(p);
    if (!(meGets ? them : mine).includes(o)) continue;
    dvSetOwner(p, taker);
    taken.push(p);
    if (taker === DS.me) DS.unr[p] = 55; else { delete DS.unr[p]; delete DS.bld[p]; delete DS.clm[p]; DS.bq = DS.bq.filter((q) => q.p !== p); }
  }
  if (D.rep) {
    const amt = dvRepAmt(giver, D.rep);
    dvTreasury(meGets ? amt : -amt);
  }
  if (D.pup && meGets) DS.sub[t] = DS.me;
  for (const r of D.rel || []) {
    const L = dvReleasable(t)[r] || [];
    for (const p of L) { dvSetOwner(p, r); delete DS.unr[p]; }
    dvRelAdd(r, 40);
    if (L.length) DS.ai[r] = { mil: dvCS(r).mil * 0.3, mp: 0, mx: 0, ww: 0 };
  }
  // savaş biter: işgaller sona erer, birlikler evine döner
  DS.wars.splice(DS.wars.indexOf(w), 1);
  for (let p = 0; p < DVK.n; p++) {
    const k = DS.ctl[p];
    if (k === undefined) continue;
    const o = dvOwner(p);
    if (!dvAtWar(o, k)) dvSetCtl(p, o);
  }
  for (const k in DS.sg) if (!dvAtWar(DS.sg[k].c, dvCtl(+k))) delete DS.sg[k];
  for (let i = DS.units.length - 1; i >= 0; i--) {
    const u = DS.units[i];
    if (u.o !== DS.me && !dvEnemies(u.o).size) {
      // yapay zekâ ordusu barışta soyuta döner; kayıplar ordusunun gücünde kalır
      continue;
    }
    if (!dvSendHome(u)) DS.units.splice(i, 1);
  }
  for (const c of mine.concat(them)) {
    if (c === DS.me || dvEnemies(c).size) continue;
    const left = DS.units.filter((u) => u.o === c).reduce((s, u) => s + u.n, 0);
    const A = DS.ai[c] || (DS.ai[c] = {});
    A.mil = Math.max(left, dvCS(c).mil * 0.25);
    DS.units = DS.units.filter((u) => u.o !== c);
  }
  for (const c of them) if (c !== DS.me) DS.truce[c] = S.turn + DV_TRUCE;
  for (const c of them) if (!dvAlive(c)) { delete DS.sub[c]; for (const s in DS.sub) if (DS.sub[s] === c) delete DS.sub[s]; }
  // dünyanın tepkisi: ilhak edilen toprak kadar
  if (meGets && taken.length) {
    const share = taken.reduce((s, p) => s + DVK.V[p], 0) / Math.max(0.1, dvValOf0(t));
    const nb = new Set(dvNeighbors(t).concat(dvNeighbors(DS.me)));
    for (const c of nb) if (c !== DS.me && c !== t) dvRelAdd(c, -(5 + share * 40));
    DS.stats.annex += taken.length;
    DS.ww = Math.max(0, DS.ww - 10);
  }
  DS.stats.peace++;
  const parts = [];
  if (taken.length) parts.push(`${taken.length} bölge ${meGets ? "topraklarımıza katıldı" : `${dvGovName(taker)}'ne bırakıldı`}`);
  if (D.rep) parts.push(`${dvMoney(dvRepAmt(giver, D.rep))} tazminat ${meGets ? "alındı" : "ödendi"}`);
  if (D.pup && meGets) parts.push(`${dvCName(t)}'de kukla hükümet kuruldu`);
  for (const r of D.rel || []) parts.push(`${dvCName(r)} bağımsızlığına kavuştu`);
  dvNews(`${dvGovName(t)} ile barış imzalandı${parts.length ? ": " + parts.join(", ") : " (beyaz barış)"}.`, "savas", t);
  DV.byOwner = null;
  return { taken, parts };
}

/* ---------- aylık savaş ---------- */
function dvMonthWar() {
  for (const c of dvAIAtWar()) {
    dvAIMonth(c);
    const A = DS.ai[c]; if (A) A.ww = clamp((A.ww || 0) + 1.6 + (dvOccShare([c], [...dvEnemies(c)]) * 12), 0, 100);
  }
  for (const c in DS.ai) if (!dvEnemies(c).size && DS.ai[c].mil !== undefined) { const m0 = dvCS(c).mil; DS.ai[c].mil = Math.min(m0, DS.ai[c].mil + m0 * 0.03); DS.ai[c].ww = Math.max(0, (DS.ai[c].ww || 0) - 4); }
  // yapay zekânın barış önerisi
  if (!DS.offer) for (const w of DS.wars) {
    const sc = dvScore(w), t = dvWarLead(w), A = DS.ai[t] || {}, mo = dvWarMonths(w);
    if (mo < 3) continue;
    // önde olan yapay zekâ şartlarını öne sürer; yorulmuşsa daha erken masaya gelir
    if ((-sc >= 30 || (-sc >= 12 && (mo >= 5 || (A.ww || 0) >= 40))) && Math.random() < 0.4) {
      const D = dvAIDemand(w);
      if (D.prov.length || D.rep) { DS.offer = { w: w.id, kind: "talep", D }; break; }
    }
    if (sc >= 30 && (A.ww || 0) >= 40 && Math.random() < 0.4) {
      const { mine, them } = dvSides(w), D = { prov: [], rep: 0, pup: false, rel: [] };
      let left = sc * 0.8;
      const occ = []; for (const c of them) for (const p of dvOwned(c)) if (mine.includes(dvCtl(p))) occ.push(p);
      occ.sort((p, q) => DVK.V[q] - DVK.V[p]);
      for (const p of occ) { const c = dvProvCost(p); if (c <= left && dvOwned(dvOwner(p)).length > 1) { D.prov.push(p); left -= c; } }
      if (D.prov.length) { DS.offer = { w: w.id, kind: "teslim", D }; break; }
    }
    if (Math.abs(sc) < 15 && (mo >= 12 || ((A.ww || 0) >= 50 && mo >= 6)) && Math.random() < 0.25) { DS.offer = { w: w.id, kind: "beyaz", D: { prov: [], rep: 0, pup: false, rel: [] } }; break; }
  }
  dvAIWarCheck();
}

/* ---------- muhalefet dönemi: hükümet (yapay zekâ) ordu ve savaşları yönetir ---------- */
function dvGovMonth() {
  const me = DS.me;
  // barış önerileri: ağır şartlar ancak savaş çok kötü giderse kabul edilir
  if (DS.offer) {
    const O = DS.offer, w = DS.wars.find((x) => x.id === O.w);
    DS.offer = null;
    if (w) {
      const t = dvWarLead(w);
      if (O.kind !== "talep" || dvScore(w) <= -45 || DS.ww >= 75) dvMakePeace(w, { ...O.D, to: t }, O.kind === "teslim");
      else dvNews(`Hükümet, ${dvGovName(t)}'nin barış şartlarını reddetti.`);
    }
  }
  // hükümet toprak istemez: önde ise tazminatla, uzayan savaşta beyaz barışla bitirmeye çalışır
  for (const w of dvWarsOf(me).slice()) {
    const sc = dvScore(w), mo = dvWarMonths(w);
    if (mo < 4 || Math.random() < 0.5) continue;
    let D = null;
    if (sc >= 25) { D = { prov: [], rep: Math.min(30, Math.floor(sc / 15) * 10), pup: false, rel: [] }; if (!dvAIAccepts(w, D)) D = null; }
    if (!D && (mo >= 8 || DS.ww >= 50)) { const W = { prov: [], rep: 0, pup: false, rel: [] }; if (dvAIAccepts(w, W)) D = W; }
    if (D) dvMakePeace(w, D, true);
  }
  // gergin bir komşuya karşı hükümet Meclis'e tezkere getirebilir; muhalefetteki oyuncu oyunu belirler
  if (!dvWarsOf(me).length && !DS.tezQ) dvGovTezCheck();
  // savaştaysa ve ordu yetmiyorsa başkentte tümen toplanır
  if (dvWarsOf(me).length && (DS.rec || []).length < 2) {
    const foe = [...dvEnemies(me)].reduce((t, c) => t + dvArmyPow(c), 0);
    if (dvArmyPow(me) < foe * 1.4) { const L = dvRecruitSpots(); if (L.length) dvRecruit(L.includes(DVK.capOf[me]) ? DVK.capOf[me] : L[0]); }
  }
}
/* hükümetin tezkere girişimi: ilişkisi çok kötü, gerekçesi olan bir komşu; seyrek */
function dvGovTezCheck() {
  if (S.turn < 8 || Math.random() > 0.05) return;
  const me = DS.me;
  const L = dvNeighbors(me).filter((c) => c !== me && dvAlive(c) && !DV_PARENT[c] && !DS.sub[c] && dvRel(c) <= -55 && dvCanDeclare(c).ok && dvCBs(c).some((k) => k !== "yok"));
  if (!L.length) return;
  const t = L[Math.floor(Math.random() * L.length)], cb = dvCBs(t).find((k) => k !== "yok");
  DS.tezQ = { t, cb };
  dvNews(`Hükümet, ${dvGovName(t)}'ne karşı sınır ötesi harekât tezkeresini Meclis'e sundu.`);
  if (typeof dvOppTez === "function") dvOppTez();
}
/* hükümetin tezkeresi oylandı: kabul edilirse hükümet savaşı başlatır */
function dvGovTezDone(V) {
  const Q = DS.tezQ; DS.tezQ = null; if (!Q) return;
  if (V.pass) { dvDeclare(Q.t, Q.cb); return; }
  DS.tez[Q.t] = S.turn;
  dvNews(`Hükümetin ${dvGovName(Q.t)} tezkeresi Meclis'te reddedildi.`);
  const g = party(S.president); if (g) g.brand = clamp(g.brand - 0.015, 0.15, 1.8);
}
