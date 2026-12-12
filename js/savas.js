/* SANDIK — Devlet modu: savaş ilanı, Meclis tezkeresi, savaş skoru ve barış masası.
   Savaş bir gerekçeyle açılır; demokraside Meclis'ten tezkere çıkması gerekir. Savaş skoru işgal edilen bölgelerin
   değeri, kazanılan muharebeler ve başkentin durumuyla hesaplanır (-100..100). Barış masasında skor kadar talep
   yapılabilir: işgal edilen bölgeler, tazminat, kukla hükümet ya da bir ulusu serbest bırakma. */

/* ---------- gerekçe ve koşullar ---------- */
function dvCBs(t) {
  const L = [];
  if (dvOwned(t).some((p) => DVK.base[p] === S.me)) L.push("geri");
  if (Object.keys(S.clm).some((k) => S.clm[k] === 0 && dvOwner(+k) === t)) L.push("talep");
  if (S.hostile && S.hostile[t] !== undefined && S.turn - S.hostile[t] <= 36) L.push("karsilik");
  L.push("yok");
  return L;
}
function dvCanDeclare(t) {
  if (!t || t === S.me || !dvAlive(t)) return { ok: false, why: "Bu ülkeye savaş açılamaz." };
  if (S.sub[t] === S.me) return { ok: false, why: "Kukla hükümetine savaş açamazsın." };
  if (S.sub[S.me]) return { ok: false, why: "Bağımsız değilsin." };
  if (dvAtWar(S.me, t)) return { ok: false, why: "Zaten savaştasınız." };
  if (S.truce[t] !== undefined && S.truce[t] > S.turn) return { ok: false, why: `Ateşkes sürüyor: ${S.truce[t] - S.turn} ay.` };
  if (!dvNeighbors(S.me).includes(t) && !Object.keys(S.sub).some((c) => S.sub[c] === S.me && dvNeighbors(c).includes(t))) return { ok: false, why: "Sınırın ya da boğaz geçişin yok: kara ordusu ulaşamaz." };
  if (DV_GOV[S.gov].tez && S.tez[t] !== undefined && S.turn - S.tez[t] < DV_TEZ_WAIT) return { ok: false, why: `Tezkere reddedildi; ${DV_TEZ_WAIT - (S.turn - S.tez[t])} ay sonra yeniden sunulabilir.` };
  return { ok: true };
}
/* ordunun kâğıt üstündeki gücü (savaşta değilken yapay zekâ ordusu soyuttur) */
function dvArmyPow(c) {
  const us = S.units.filter((u) => u.o === c);
  if (us.length) return us.reduce((t, u) => t + dvPower(u), 0);
  const A = S.ai[c], mil = A && A.mil !== undefined ? A.mil : dvCS(c).mil;
  return mil * dvCS(c).q * (dvAlive(c) ? Math.min(1, dvValOf(c) / Math.max(0.1, dvValOf0(c))) : 0);
}
function dvValOf0(c) { const o = DVK.off[c]; if (o === undefined) return dvValOf(c) || 1; let v = 0; for (let i = 0; i < DVK.cnt[c]; i++) v += DVK.V[o + i]; return v || 1; }
function dvSidePow(c) { let t = dvArmyPow(c); for (const s in S.sub) if (S.sub[s] === c) t += dvArmyPow(s); return t; }
/* tezkerenin geçme olasılığı */
function dvTezOdds(t, cb) {
  const C = DV_CB[cb] || DV_CB.yok, r = dvRel(t), ratio = dvSidePow(S.me) / Math.max(1, dvSidePow(t));
  return clamp(C.sup + (S.stab - 50) / 250 - S.ww / 160 + clamp((ratio - 1) * 0.08, -0.14, 0.14) + (r < -40 ? 0.08 : r > 40 ? -0.1 : 0), 0.03, 0.97);
}
/* Meclis oylaması: 600 sandalye */
function dvVote(t, cb) {
  const o = dvTezOdds(t, cb), abs = 0.03 + Math.random() * 0.05;
  const yesSh = clamp(o + (Math.random() - 0.5) * 0.16, 0.02, 0.98);
  const yes = Math.round(600 * (1 - abs) * yesSh), ab = Math.round(600 * abs), no = 600 - yes - ab;
  return { yes, no, abs: ab, pass: yes > no };
}

/* ---------- savaş ilanı ---------- */
function dvWarSide(c) { const L = [c]; for (const s in S.sub) if (S.sub[s] === c && dvAlive(s)) L.push(s); return L; }
function dvStartWar(att, t, cb) {
  const a = dvWarSide(att), d = dvWarSide(t);
  const ov = S.sub[t]; if (ov && ov !== att && dvAlive(ov) && !d.includes(ov)) d.push(ov);
  const w = { id: S.wid++, a, d, cb, t0: S.turn, bs: 0, btl: 0, l: {}, tgt: t, att };
  S.wars.push(w);
  for (const c of a.concat(d)) {
    if (c === S.me) continue;
    const CS = dvCS(c), A = S.ai[c] || (S.ai[c] = {});
    if (A.mil === undefined) A.mil = CS.mil;
    A.mx = dvMpMax(c); if (A.mp === undefined) A.mp = A.mx * 0.5;
    A.ww = A.ww || 0;
    if (!S.units.some((u) => u.o === c)) dvSpawnArmy(c, Math.max(2, A.mil * 0.85), dvEnemies(c));
  }
  return w;
}
function dvDeclare(t, cb) {
  const C = DV_CB[cb] || DV_CB.yok, gov = DV_GOV[S.gov];
  const w = dvStartWar(S.me, t, cb);
  S.stab = clamp(S.stab + C.stab - (gov.tez ? 0 : 5), 0, 100);
  dvRelAdd(t, -45);
  const nb = new Set(dvNeighbors(t));
  for (const c of nb) if (c !== S.me) dvRelAdd(c, C.rel / 2 - (gov.tez ? 0 : 4));
  if (C.rel <= -20) for (const g of WORLD_GEO.countries) if (!nb.has(g.id) && g.id !== S.me && g.id !== t) dvRelAdd(g.id, C.rel / 5);
  dvNews(`${dvGovName(t)}'ne savaş ilan edildi. Gerekçe: ${C.n.toLocaleLowerCase("tr")}.`, "savas", t);
  return w;
}
/* yapay zekânın oyuncuya savaş açması (ilişki çok kötü, güç üstünlüğü varsa; seyrek) */
function dvAIWarCheck() {
  if (S.turn < 6) return;
  for (const c of dvNeighbors(S.me)) {
    if (c === S.me || S.sub[c] || dvAtWar(S.me, c) || !dvAlive(c) || DV_PARENT[c]) continue;
    if (S.truce[c] !== undefined && S.truce[c] > S.turn) continue;
    if (dvRel(c) > -50 || dvWarsOf(c).length) continue;
    const ratio = dvSidePow(c) / Math.max(1, dvSidePow(S.me));
    if (ratio < 1.3 || Math.random() > 0.02 + (ratio - 1.3) * 0.02) continue;
    S.hostile = S.hostile || {};
    S.hostile[c] = S.turn;
    dvStartWar(c, S.me, "sinir");
    dvNews(`${dvGovName(c)} sınır anlaşmazlığı gerekçesiyle savaş ilan etti.`, "savas", c);
    if (typeof dvAlert === "function") dvAlert("war", c);
    return;
  }
}

/* ---------- savaş skoru ---------- */
function dvSides(w) { const mine = w.a.includes(S.me) ? w.a : w.d; return { mine, them: mine === w.a ? w.d : w.a }; }
function dvOccShare(owners, by) {
  let tot = 0, occ = 0;
  for (const c of owners) for (const p of dvOwned(c)) { tot += DVK.V[p]; if (by.includes(dvCtl(p))) occ += DVK.V[p]; }
  return tot ? occ / tot : 0;
}
function dvScore(w) {
  const { mine, them } = dvSides(w);
  const lead = them.includes(w.tgt) && w.tgt !== S.me ? w.tgt : w.att !== S.me ? w.att : them[0];
  let s = 75 * dvOccShare(them, mine) - 75 * dvOccShare(mine, them);
  const capT = DVK.capOf[lead], capM = DVK.capOf[S.me];
  if (capT !== undefined && dvOwner(capT) === lead && mine.includes(dvCtl(capT))) s += 15;
  if (capM !== undefined && dvOwner(capM) === S.me && them.includes(dvCtl(capM))) s -= 15;
  s += mine === w.a ? w.bs || 0 : -(w.bs || 0);
  return clamp(Math.round(s), -100, 100);
}
const dvWarLead = (w) => { const { them } = dvSides(w); return them.includes(w.tgt) && w.tgt !== S.me ? w.tgt : w.att !== S.me ? w.att : them[0]; };
const dvWarMonths = (w) => S.turn - w.t0;

/* ---------- barış masası ----------
   anlaşma: { prov: [il], rep: 0/10/20/30, pup: bool, rel: [ülke] } — talep eden taraf oyuncuysa "biz", değilse "onlar" */
function dvProvCost(p) { const o = dvOwner(p); return 1 + (75 * DVK.V[p]) / Math.max(0.1, dvValOf(o)); }
function dvPupCost(t) { return Math.round(45 + (20 * dvValOf(t)) / Math.max(0.1, dvValOf(t) + dvValOf(S.me))); }
function dvReleasable(t) {
  const m = {};
  for (const p of dvOwned(t)) { const b = DVK.base[p]; if (b !== t && b !== S.me && !DV_PARENT[b]) (m[b] || (m[b] = [])).push(p); }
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
  const sc = dvScore(w), cost = dvDealCost(w, D), t = dvWarLead(w), A = S.ai[t] || {}, mo = dvWarMonths(w);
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
  const giver = meGets ? t : S.me, taker = meGets ? S.me : D.to || t;
  const taken = [];
  for (const p of D.prov || []) {
    const o = dvOwner(p);
    if (!(meGets ? them : mine).includes(o)) continue;
    dvSetOwner(p, taker);
    taken.push(p);
    if (taker === S.me) S.unr[p] = 55; else { delete S.unr[p]; delete S.bld[p]; delete S.clm[p]; S.bq = S.bq.filter((q) => q.p !== p); }
  }
  if (D.rep) {
    const amt = dvRepAmt(giver, D.rep);
    if (meGets) S.money = +(S.money + amt).toFixed(4); else S.money = +(S.money - amt).toFixed(4);
  }
  if (D.pup && meGets) S.sub[t] = S.me;
  for (const r of D.rel || []) {
    const L = dvReleasable(t)[r] || [];
    for (const p of L) { dvSetOwner(p, r); delete S.unr[p]; }
    dvRelAdd(r, 40);
    if (L.length) S.ai[r] = { mil: dvCS(r).mil * 0.3, mp: 0, mx: 0, ww: 0 };
  }
  // savaş biter: işgaller sona erer, birlikler evine döner
  S.wars.splice(S.wars.indexOf(w), 1);
  for (let p = 0; p < DVK.n; p++) {
    const k = S.ctl[p];
    if (k === undefined) continue;
    const o = dvOwner(p);
    if (!dvAtWar(o, k)) dvSetCtl(p, o);
  }
  for (const k in S.sg) if (!dvAtWar(S.sg[k].c, dvCtl(+k))) delete S.sg[k];
  for (let i = S.units.length - 1; i >= 0; i--) {
    const u = S.units[i];
    if (u.o !== S.me && !dvEnemies(u.o).size) {
      // yapay zekâ ordusu barışta soyuta döner; kayıplar ordusunun gücünde kalır
      continue;
    }
    if (!dvSendHome(u)) S.units.splice(i, 1);
  }
  for (const c of mine.concat(them)) {
    if (c === S.me || dvEnemies(c).size) continue;
    const left = S.units.filter((u) => u.o === c).reduce((s, u) => s + u.n, 0);
    const A = S.ai[c] || (S.ai[c] = {});
    A.mil = Math.max(left, dvCS(c).mil * 0.25);
    S.units = S.units.filter((u) => u.o !== c);
  }
  for (const c of them) if (c !== S.me) S.truce[c] = S.turn + DV_TRUCE;
  for (const c of them) if (!dvAlive(c)) { delete S.sub[c]; for (const s in S.sub) if (S.sub[s] === c) delete S.sub[s]; }
  // dünyanın tepkisi: ilhak edilen toprak kadar
  if (meGets && taken.length) {
    const share = taken.reduce((s, p) => s + DVK.V[p], 0) / Math.max(0.1, dvValOf0(t));
    const nb = new Set(dvNeighbors(t).concat(dvNeighbors(S.me)));
    for (const c of nb) if (c !== S.me && c !== t) dvRelAdd(c, -(5 + share * 40));
    S.stats.annex += taken.length;
    S.ww = Math.max(0, S.ww - 10);
  }
  S.stats.peace++;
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
    const A = S.ai[c]; if (A) A.ww = clamp((A.ww || 0) + 1.6 + (dvOccShare([c], [...dvEnemies(c)]) * 12), 0, 100);
  }
  for (const c in S.ai) if (!dvEnemies(c).size && S.ai[c].mil !== undefined) { const m0 = dvCS(c).mil; S.ai[c].mil = Math.min(m0, S.ai[c].mil + m0 * 0.03); S.ai[c].ww = Math.max(0, (S.ai[c].ww || 0) - 4); }
  // yapay zekânın barış önerisi
  if (!S.offer) for (const w of S.wars) {
    const sc = dvScore(w), t = dvWarLead(w), A = S.ai[t] || {}, mo = dvWarMonths(w);
    if (mo < 3) continue;
    // önde olan yapay zekâ şartlarını öne sürer; yorulmuşsa daha erken masaya gelir
    if ((-sc >= 30 || (-sc >= 12 && (mo >= 5 || (A.ww || 0) >= 40))) && Math.random() < 0.4) {
      const D = dvAIDemand(w);
      if (D.prov.length || D.rep) { S.offer = { w: w.id, kind: "talep", D }; break; }
    }
    if (sc >= 30 && (A.ww || 0) >= 40 && Math.random() < 0.4) {
      const { mine, them } = dvSides(w), D = { prov: [], rep: 0, pup: false, rel: [] };
      let left = sc * 0.8;
      const occ = []; for (const c of them) for (const p of dvOwned(c)) if (mine.includes(dvCtl(p))) occ.push(p);
      occ.sort((p, q) => DVK.V[q] - DVK.V[p]);
      for (const p of occ) { const c = dvProvCost(p); if (c <= left && dvOwned(dvOwner(p)).length > 1) { D.prov.push(p); left -= c; } }
      if (D.prov.length) { S.offer = { w: w.id, kind: "teslim", D }; break; }
    }
    if (Math.abs(sc) < 15 && (mo >= 12 || ((A.ww || 0) >= 50 && mo >= 6)) && Math.random() < 0.25) { S.offer = { w: w.id, kind: "beyaz", D: { prov: [], rep: 0, pup: false, rel: [] } }; break; }
  }
  dvAIWarCheck();
}
