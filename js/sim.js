/* SANDIK — oyun durumu ve simülasyon motoru */

let S = null;

const DIFFICULTY = {
  kolay: { name: "Kolay", money: 1.5, brand: 0.42, ai: 0.8 },
  normal: { name: "Normal", money: 1.0, brand: 0.32, ai: 1.0 },
  zor: { name: "Zor", money: 0.7, brand: 0.24, ai: 1.2 },
};

/* ---------- Para ölçeği ----------
   Bütün tutarlar milyon TL (cari fiyatlarla). Oyun Ocak 2027 fiyatlarıyla başlar; S.px aylık enflasyonla büyür.
   Sabitler üç ölçekte yazılır: parti (TL), belediye (TLB) ve merkezi bütçe (TLD). */
const PXv = () => (S && S.px) || 1;
const TL = (x) => x * 4 * PXv();
const TLB = (x) => x * 60 * PXv();
const TLD = (x) => x * 500 * PXv();

/* Meclis sandalyelerinin illere dağılımı: YSK'nın 2023 dağılımı (toplam 600).
   İstanbul, Ankara, İzmir ve Bursa'nın seçim bölgeleri il düzeyinde birleştirilmiştir. */
const SEATS = (function () {
  const out = {};
  for (const id of PLATES) out[id] = R23[id][7];
  return out;
})();

const party = (pid) => S.parties.find((p) => p.id === pid);
const PL = () => party("p");
const allIds = () => S.parties.map((p) => p.id);

/* ---------- Kurulum ----------
   setup.real: gerçek bir partiyi yönet ("akp", "yeni"...); yoksa yeni parti kurulur.
   Her iki durumda da rakipler, Meclis, belediyeler ve cumhurbaşkanı Aralık 2026'daki gerçek durumdan başlar. */
function newGame(setup) {
  const diff = DIFFICULTY[setup.difficulty] || DIFFICULTY.normal;
  const R = setup.real ? realDef(setup.real) : null;
  const bg = BACKGROUNDS.find((b) => b.id === (R ? R.leader.bg : setup.leader.bg)) || BACKGROUNDS[0];
  S = {
    v: 2, rng: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
    date: { y: 2027, m: 0 }, turn: 0, difficulty: setup.difficulty, diffAI: diff.ai, px: 1, hz: { pool: HAZINE_POOL_2027, y: 2027 },
    parties: [], prov: {},
    money: 0, ap: 0, apMax: 0, members: 1800, sigs: 0,
    stateBud: 0, president: "akp", presName: "", presSince: { y: 2023, m: 5 }, presTerms: 2,
    parliament: {}, lastGeneral: {}, lastLocal: {},
    eco: { g: 3.4, inf: 30.1, un: 8.6, policy: "denge", appr: 0.5, boost: 0 },
    nextPres: { y: 2028, m: 4 }, nextLocal: { y: 2029, m: 2 },
    polls: [], news: [], history: [], ach: {}, cd: {}, fin: null, pendingEvent: null,
    stats: { rallies: 0, projects: 0 }, lastBagis: -9, scandalRisk: 0, alliance: null, blocs: [],
    tut: setup.tutorial ? { s: 0 } : null, chain: [], evLog: {},
    budget: { yatirim: 40, sosyal: 25, hizmet: 25, borc: 10 }, cabinet: null,
  };
  // oyuncu partisi
  if (R) {
    S.parties.push({
      id: "p", ai: false, real: R.id, name: R.name, short: R.short, color: R.color, c2: R.c2, c3: R.c3,
      flag: { ...R.flag }, ideo: R.ideo.slice(), issues: R.issues.slice(), brand: R.brand, base: R.brand, hq: 6, slogan: "",
      leader: { ...R.leader, real: true, stats: { ...R.leader.stats }, look: { ...R.leader.look, gender: R.leader.gender, age: R.leader.age, tie: R.color } },
    });
  } else {
    const pp = setup.party;
    S.parties.push({
      id: "p", ai: false, name: pp.name, short: pp.short, color: pp.color, c2: pp.c2, c3: pp.c3,
      flag: pp.flag, ideo: pp.ideo.slice(), issues: pp.issues.slice(), brand: diff.brand, base: diff.brand, hq: pp.hq,
      slogan: pp.slogan || "",
      leader: { name: setup.leader.name, gender: setup.leader.gender, age: setup.leader.age, birth: setup.leader.birth, bg: setup.leader.bg, stats: { ...setup.leader.stats }, look: { ...setup.leader.look } },
    });
  }
  const pc = PL().color;
  // rakipler — yeni partinin rengine çok yakın olanlar yedek renge geçer
  const used = [pc], origs = REAL_PARTIES.map((a) => a.color);
  for (const a of REAL_PARTIES) {
    if (R && a.id === R.id) continue;
    let col = a.color;
    if (!R && colorDist(pc, col) < 120) {
      col = RIVAL_COLOR_POOL.find((c) => colorDist(c, pc) >= 140 && used.every((u) => colorDist(u, c) >= 110) && origs.every((o) => o === a.color || colorDist(o, c) >= 110)) || col;
    }
    used.push(col);
    S.parties.push({
      id: a.id, ai: true, real: a.id, name: a.name, short: a.short, color: col, c2: a.c2, c3: a.c3, flag: { ...a.flag },
      ideo: a.ideo.slice(), issues: a.issues.slice(), brand: a.brand, base: a.brand, org: a.org,
      leader: { ...a.leader, real: true, stats: { ...a.leader.stats }, look: { ...a.leader.look, gender: a.leader.gender, age: a.leader.age, tie: col } },
    });
  }
  S.money = TL(42) * diff.money * bg.money;
  S.ap = S.apMax = apMaxFor();
  // il durumları
  const tg = realTargets();
  for (const id of PLATES) {
    const st = PROVS[id];
    const ps = { dev: st.dev0, hap: 48 + rnd(S, -8, 12), mayor: null, org: {}, gw: {}, lg: {}, sh: {}, off: 0, offP: 0, orgB: 0, builds: [], done: {}, ral: [], ad: -9, bud: 0, cal: {} };
    for (const P of S.parties) {
      ps.gw[P.id] = 0; ps.lg[P.id] = 0;
      if (P.ai) {
        const aff = affinity(P, st), w = tg[id][P.id] || 0;
        ps.org[P.id] = clamp(P.org * (0.45 + 0.55 * aff + 1.2 * w) * rnd(S, 0.9, 1.1), 0.04, 0.95);
      } else ps.org[P.id] = 0;
    }
    S.prov[id] = ps;
    // gerçek parti: 81 ilde teşkilat, güçlü olduğu yerde daha büyük
    if (R) { ps.off = clamp(1 + Math.round((tg[id][R.id] || 0) / 0.07), 1, 5); syncPlayerOrg(id); }
  }
  if (R) {
    S.members = R.members;
    S.memLegacy = R.members; // üyelik tabanı yavaş yavaş anketteki güce yaklaşır
  } else {
    const hq = S.prov[setup.party.hq];
    hq.off = 1; syncPlayerOrg(setup.party.hq);
    S.prov[setup.leader.birth].gw.p += 0.35;
    hq.gw.p += 0.2;
  }
  setupRealWorld(R ? R.id : null);
  ensureVoterGroups();
  // il il 2023 sonuçları ve güncel anketle uyumlu başlangıç desteği
  calibrateSupport(tg, !R);
  if (!R) {
    // yeni parti ülke genelinde yaklaşık %3 ile başlar (zorluğa göre); diğer partiler kalan paya göre yeniden ayarlanır
    const want = (0.03 * diff.brand) / DIFFICULTY.normal.brand;
    for (let it = 0; it < 3; it++) {
      updateSupport();
      const f = Math.pow(want / Math.max(1e-4, nationalShares().p), 1 / 1.3);
      for (const id of PLATES) S.prov[id].cal.p = (S.prov[id].cal.p || 1) * f;
      calibrateSupport(tg, true);
    }
  }
  updateEco(true);
  updateSupport();
  recordPoll();
  initPolitics(S);
  if (S.president === "p") { S.cabinet = newCabinet(); S.coalition = { gov: "p", partners: ["mhp"] }; S.stateBud = TLD(60); }
  else S.coalition = { gov: S.president, partners: [R && R.id === "mhp" ? "p" : "mhp"] };
  ensureParty();
  if (R) {
    S.money = hazineYearly("p", 2027) + R.reserve;
    S.fin = null;
    S.hz.paid = 2027;
  }
  S.news = [];
  const ns = nationalShares(), top = Object.keys(ns).sort((a, b) => ns[b] - ns[a]);
  if (R) addNews(`${R.leader.name} liderliğindeki ${R.short} için yeni dönem başlıyor. Mecliste ${R.seats} milletvekili, ${mayorCount()} il belediyesi.`, "parti");
  else addNews(`${PL().name} kuruldu. Genel merkez ${PROVS[PL().hq].name}, genel başkan ${PL().leader.name}.`, "parti");
  addNews(`Kasım anket ortalaması: ${top.slice(0, 3).map((k) => `${party(k).short} ${fmtPct(ns[k])}`).join(", ")}. Genel seçim Mayıs 2028'de.`, "anket");
  addNews(`Meclis aritmetiği: Cumhur İttifakı ${seatsOf(gameId("akp")) + seatsOf(gameId("mhp"))} sandalye. Erken seçim kararı için 360 oy gerekiyor.`, "meclis");
  // Devlet katmanı: bölgeler, Türk Silahlı Kuvvetleri ve dünya ülkeleri
  S.dv = typeof dvNewWorld === "function" && typeof KOMSU !== "undefined" ? dvNewWorld() : null;
  return S;
}

function apMaxFor() {
  const st = PL().leader.stats;
  const sick = PL().leader.hp !== undefined && PL().leader.hp < 40 ? 1 : 0;
  return 4 + (st.org >= 6 ? 1 : 0) + (st.org >= 9 ? 1 : 0) + (S.president === "p" ? 1 : 0) - sick;
}

/* ---------- Destek modeli ---------- */
function affinity(P, st) {
  const L = st.lean, w = st.w;
  let d2 = 0;
  for (let i = 0; i < 3; i++) d2 += w[i] * (P.ideo[i] - L[i]) ** 2;
  return Math.exp(-d2 / 0.8);
}
function leaderFactor(P) { return statFactor(P.leader.stats); }
function statFactor(s) { return 0.86 + ((s.kar * 0.6 + s.hit * 0.4) / 10) * 0.28; }
function appeal(P, id, opt = {}) {
  const ps = S.prov[id], st = PROVS[id];
  const sub = opt.pres && S.presSub ? S.presSub[P.id] : null; // görev süresi dolan cumhurbaşkanının yerine aday
  let a = affinity(P, st);
  a *= Math.pow(0.12 + (ps.org[P.id] || 0), 0.75);
  a *= Math.exp(clamp((ps.gw[P.id] || 0) + (ps.lg[P.id] || 0), -1.2, 2.4));
  a *= P.brand;
  if (ps.cal && ps.cal[P.id]) a *= ps.cal[P.id];
  a *= groupBoost(P, id);
  let im = 1;
  for (const is of st.issues) if (P.issues.includes(is)) im += 0.07;
  a *= im;
  const birth = sub ? null : P.leader.birth;
  if (birth === id) a *= 1.35;
  else if (birth && st.nb.includes(birth)) a *= 1.08;
  if (P.hq === id) a *= 1.1;
  if (ps.mayor === P.id) a *= 0.8 + (ps.hap / 100) * 0.45;
  if (P.id === "p" && ps.cand && !opt.pres && !opt.gen) a *= candVote(ps.cand, id);
  if (P.id === "p" && opt.gen && ps.mayor === "p" && ps.may && ps.may.mp) a *= mpBoost(ps.may); // milletvekili adayı başkan
  if (S.president === P.id) a *= 0.72 + S.eco.appr * 0.56;
  if (P.id === "p" && inCoalition("p")) a *= 0.86 + S.eco.appr * 0.28;
  const age = sub ? sub.age : P.leader.age;
  if (age > 72) a *= 1 - Math.min(0.12, (age - 72) * 0.01);
  const lf = sub ? statFactor(sub.stats) : leaderFactor(P);
  a *= opt.pres ? lf * lf * lf : lf;
  return a;
}
/* ittifaklar: oyuncunun ittifakı ve yapay zekâ blokları tek listede */
function blocsAll() {
  const out = (S.blocs || []).filter((b) => b.mem.every((m) => party(m)));
  if (S.alliance) out.push({ name: S.alliance.name || "İttifak", lead: allianceLead(), mem: ["p", S.alliance.with], mine: true });
  return out;
}
const blocOf = (pid) => blocsAll().find((b) => b.mem.includes(pid)) || null;
function sharesIn(id, ids, opt = {}) {
  // cumhurbaşkanlığında ittifakın destekçi partileri aday çıkarmaz; seçmenlerinin çoğu ortak adaya gider
  const moves = [];
  if (opt.pres) for (const b of blocsAll()) if (ids.includes(b.lead)) for (const m of b.mem) if (m !== b.lead && !ids.includes(m)) moves.push([m, b.lead]);
  const list = moves.length ? ids.concat(moves.map((x) => x[0])) : ids;
  const vals = list.map((pid) => Math.pow(Math.max(1e-6, appeal(party(pid), id, opt)), 1.3));
  const tot = vals.reduce((a, b) => a + b, 0);
  const out = {};
  list.forEach((pid, i) => (out[pid] = vals[i] / tot));
  for (const [sup, cand] of moves) {
    const t = out[sup]; delete out[sup];
    out[cand] += t * 0.75;
    const rest = ids.filter((k) => k !== cand), rs = rest.reduce((a, k) => a + out[k], 0) || 1;
    for (const k of rest) out[k] += (t * 0.25 * out[k]) / rs;
  }
  return out;
}
function updateSupport() {
  const ids = allIds();
  for (const id of PLATES) S.prov[id].sh = sharesIn(id, ids);
}
function nationalShares(get = (id) => S.prov[id].sh) {
  const out = {};
  for (const P of S.parties) out[P.id] = 0;
  for (const id of PLATES) {
    const sh = get(id), w = PROVS[id].pop / TOTAL_POP;
    for (const k in sh) out[k] = (out[k] || 0) + sh[k] * w;
  }
  return out;
}
function syncPlayerOrg(id) {
  const ps = S.prov[id];
  ps.org.p = clamp(ps.off * 0.15 + ps.orgB, 0, 0.95);
}
function leaderOf(id) {
  const sh = S.prov[id].sh;
  let best = null, b = -1, second = 0;
  for (const k in sh) { if (sh[k] > b) { second = b; b = sh[k]; best = k; } else if (sh[k] > second) second = sh[k]; }
  return { id: best, share: b, margin: b - Math.max(0, second) };
}
function officeCount() { return PLATES.filter((id) => S.prov[id].off > 0).length; }
function mayorCount(pid = "p") { return PLATES.filter((id) => S.prov[id].mayor === pid).length; }
function isCampaign() { return monthsTo(S.nextPres) <= 3 || monthsTo(S.nextLocal) <= 3; }
function monthsTo(d) { return monthsBetween(S.date, d); }

/* ---------- Maliyetler ---------- */
const bgIs = (id) => PL().leader.bg === id;
function costRally(id) { return TL(0.8 + (PROVS[id].pop / 1000) * 0.35) * busDiscount(id); }
function costDoor(id) { return TL(0.3 + (PROVS[id].pop / 1000) * 0.12); }
function costAd(id) { return TL(0.5 + (PROVS[id].pop / 1000) * 0.25) * (bgIs("gazeteci") ? 0.75 : 1); }
function costOffice(id, lvl) { return TL(0.5 + (PROVS[id].pop / 1000) * 0.3) * lvl * (2 - cadreMult("sekreter", 0.03)); }
const TIER_SCALE = { parti: TL, bel: TLB, dev: TLD };
function costProject(pr, id) { return (TIER_SCALE[pr.tier] || TL)(pr.base + pr.per * (PROVS[id].pop / 1000)); }
/* sıradaki seçim ve beyanname durumu: "open" | "done" | "early" */
function nextElection() { return monthsTo(S.nextPres) <= monthsTo(S.nextLocal) ? { k: "genel", d: S.nextPres } : { k: "yerel", d: S.nextLocal }; }
const electionKey = () => { const e = nextElection(); return `${e.k}-${e.d.y}-${e.d.m}`; };
function manifestoState() { const e = nextElection(), m = monthsTo(e.d); if (S.manifesto === electionKey()) return "done"; return m >= 0 && m <= 6 ? "open" : "early"; }
function costNational(a) { return TL(a.cost) * (a.id === "reklam" || a.id === "sosyal" ? (bgIs("gazeteci") ? 0.75 : 1) : 1); }

/* ---------- Oyuncu eylemleri ---------- */
function canPay(cost, ap = 0) { return S.money >= cost - 1e-9 && S.ap >= ap; }

function actRally(id) {
  const c = costRally(id);
  if (!canPay(c, 1)) return { ok: false, msg: S.ap < 1 ? "Eylem puanın kalmadı." : "Hazinede yeterli para yok." };
  S.money -= c; S.ap -= 1; S.bus = id;
  const ps = S.prov[id], st = PROVS[id];
  const recent = ps.ral.filter((t) => S.turn - t < 3).length;
  const fatigue = Math.pow(0.6, recent);
  const kar = PL().leader.stats.kar;
  const eff = 0.24 * (0.7 + kar * 0.06) * fatigue * (isCampaign() ? 1.3 : 1) * cadreMult("secim", 0.03) * (PL().song ? 1.04 : 1);
  ps.gw.p += eff;
  for (const n of st.nb) S.prov[n].gw.p += eff * 0.25;
  ps.ral.push(S.turn);
  gainBrand((0.004 + 0.012 * Math.min(1, st.pop / 4000)) * fatigue);
  S.stats.rallies++;
  updateSupport();
  addNews(`${PL().leader.name}, ${locSuffix(st.name)} kalabalık bir miting düzenledi.`, "miting", id);
  return { ok: true, msg: fatigue < 0.9 ? `Miting yapıldı. Aynı ile peş peşe gitmek etkiyi azaltıyor.` : `Miting büyük ilgi gördü.`, fx: "rally" };
}
function actDoor(id) {
  const c = costDoor(id);
  if (!canPay(c, 1)) return { ok: false, msg: S.ap < 1 ? "Eylem puanın kalmadı." : "Hazinede yeterli para yok." };
  S.money -= c; S.ap -= 1;
  const ps = S.prov[id];
  const m = (bgIs("muhtar") ? 2 : 1) * (ps.off > 0 ? 1.4 : 1) * cadreMult("secim", 0.03);
  ps.gw.p += 0.1 * m;
  ps.orgB = Math.min(0.2, ps.orgB + 0.025 * m);
  syncPlayerOrg(id);
  updateSupport();
  return { ok: true, msg: "Gönüllüler mahalle mahalle dolaştı. Teşkilat güçlendi." };
}
function actAd(id) {
  const ps = S.prov[id];
  if (ps.ad === S.turn) return { ok: false, msg: "Bu ay bu ilde zaten reklam var." };
  const c = costAd(id);
  if (!canPay(c)) return { ok: false, msg: "Hazinede yeterli para yok." };
  S.money -= c; ps.ad = S.turn;
  ps.gw.p += 0.13;
  updateSupport();
  return { ok: true, msg: "Billboard ve yerel TV reklamları yayında." };
}
function actOffice(id) {
  const ps = S.prov[id];
  if (ps.offP) return { ok: false, msg: "Teşkilat çalışması zaten sürüyor." };
  if (ps.off >= 5) return { ok: false, msg: "Teşkilat en üst seviyede." };
  const c = costOffice(id, ps.off + 1);
  if (!canPay(c)) return { ok: false, msg: "Hazinede yeterli para yok." };
  S.money -= c; ps.offP = 1;
  return { ok: true, msg: ps.off === 0 ? `${PROVS[id].name} il başkanlığı gelecek ay açılıyor.` : `Teşkilat ${ps.off + 1}. seviyeye büyütülüyor.` };
}
function projectAvailable(pr, id) {
  const ps = S.prov[id];
  if (pr.tier === "bel" && ps.mayor !== "p") return { ok: false, why: "Belediye sizde değil" };
  if (pr.tier === "dev" && S.president !== "p" && !inCoalition("p")) return { ok: false, why: "Cumhurbaşkanlığı gerekir" };
  if (!projNeedOk(pr, id)) return { ok: false, why: NEEDS[pr.need].why };
  if (ps.builds.some((b) => b.k === pr.id)) return { ok: false, why: "Yapım sürüyor" };
  const done = ps.done[pr.id] || 0;
  if (!pr.repeat && done >= (pr.once ? 1 : 3)) return { ok: false, why: "Tamamlandı" };
  return { ok: true };
}
function projectCost(pr, id) {
  const done = S.prov[id].done[pr.id] || 0;
  return costProject(pr, id) * (1 + (pr.repeat ? 0.25 : 0.5) * done);
}
function wallet(pr, id) {
  if (pr.tier === "bel") return { get: () => S.prov[id].bud, take: (v) => (S.prov[id].bud -= v), name: "belediye bütçesi" };
  if (pr.tier === "dev" && S.president !== "p") return { get: () => S.minBud, take: (v) => (S.minBud -= v), name: "bakanlık bütçesi" };
  if (pr.tier === "dev") return { get: () => S.stateBud, take: (v) => (S.stateBud -= v), name: "devlet bütçesi" };
  return { get: () => S.money, take: (v) => (S.money -= v), name: "parti hazinesi" };
}
function actProject(id, pid) {
  const pr = PROJECTS.find((p) => p.id === pid);
  const av = projectAvailable(pr, id);
  if (!av.ok) return { ok: false, msg: av.why };
  const c = projectCost(pr, id), w = wallet(pr, id);
  if (w.get() < c) return { ok: false, msg: `Yetersiz ${w.name}.` };
  w.take(c);
  const lvl = S.prov[id].done[pr.id] || 0;
  S.prov[id].builds.push({ k: pr.id, left: pr.months, by: "p", tot: pr.months });
  S.stats.projects++;
  if (pr.months <= 0) tickBuilds(id);
  return { ok: true, msg: `${projName(pr, lvl)} başladı: ${pr.months} ay sonra hizmette.` };
}
function projectMult(pr) {
  let m = 1;
  if (pr.issue === "saglik" && bgIs("doktor")) m *= 1.3;
  if (pr.issue === "egitim" && bgIs("akademisyen")) m *= 1.3;
  if (PL().issues.includes(pr.issue)) m *= 1.15;
  return m;
}
function completeProject(id, b) {
  const pr = PROJECTS.find((p) => p.id === b.k), ps = S.prov[id], st = PROVS[id];
  const lvl = ps.done[pr.id] || 0;
  const m = (b.by === "p" ? projectMult(pr) : 1) * (pr.repeat ? 1 : lvMult(lvl));
  const issueHit = st.issues.includes(pr.issue) ? 1.35 : 1;
  // belediye projeleri sık açılır: her biri daha küçük itibar getirir; aynı ilde biriken itibar doyar
  const cur = ps.lg[b.by] || 0, sat = cur > 0 ? Math.exp(-cur / 0.6) : 1;
  ps.lg[b.by] = cur + pr.lg * m * issueHit * (pr.tier === "bel" ? 0.35 : 1) * sat;
  if (pr.gw) ps.gw[b.by] += pr.gw * m;
  ps.hap = clamp(ps.hap + (pr.hap || 0) * m, 0, 100);
  ps.dev = clamp(ps.dev + (pr.dev || 0), 0, 100);
  ps.done[pr.id] = (ps.done[pr.id] || 0) + 1;
  if (pr.tier === "dev") { S.eco.boost += 0.025; for (const n of st.nb) S.prov[n].lg[b.by] = (S.prov[n].lg[b.by] || 0) + pr.lg * 0.25; }
  if (b.by === "p") addNews(`${st.name}: ${projName(pr, lvl)} hizmete açıldı.`, "yatirim", id);
  if (b.by === "p" && pr.tier === "bel" && ps.mayor === "p") { munLog(id, "done", pr.id); if (ps.may) ps.may.done = (ps.may.done || 0) + 1; }
  investDone(id, b, pr, lvl);
}
function tickBuilds(id) {
  const ps = S.prov[id];
  for (const b of ps.builds) b.left--;
  const fin = ps.builds.filter((b) => b.left <= 0);
  ps.builds = ps.builds.filter((b) => b.left > 0);
  for (const b of fin) completeProject(id, b);
  return fin;
}

/* Ulusal eylemler */
function actNational(aid, extra) {
  const a = NATIONAL_ACTIONS.find((x) => x.id === aid);
  const c = costNational(a);
  if (a.cooldown && S.cd[aid] && S.turn < S.cd[aid]) return { ok: false, msg: `Tekrar için ${S.cd[aid] - S.turn} ay beklemelisin.` };
  if (!canPay(c, a.ap)) return { ok: false, msg: S.ap < a.ap ? "Eylem puanın yetmiyor." : "Hazinede yeterli para yok." };
  const P = PL();
  if (aid === "tv") {
    // sonuç münazara ekranından gelir (extra.score -1..+1)
    S.ap -= a.ap;
    const sc = extra ? extra.score : 0;
    gainBrand(sc > 0 ? (0.03 + sc * 0.06) * cadreMult("sozcu") : sc * 0.05);
    updateSupport();
    addNews(sc > 0.2 ? `${P.leader.name} canlı yayında rakiplerini köşeye sıkıştırdı.` : sc < -0.2 ? `${P.leader.name} canlı yayında zor anlar yaşadı.` : `${P.leader.name} canlı yayında partisinin programını anlattı.`, "medya");
    return { ok: true, msg: sc > 0.2 ? "Münazara zaferi! Marka değerin yükseldi." : sc < -0.2 ? "Kötü bir gece. Seyirci ikna olmadı." : "Dengeli bir performans." };
  }
  S.money -= c; S.ap -= a.ap;
  if (a.cooldown) S.cd[aid] = S.turn + a.cooldown;
  let msg = "";
  if (aid === "reklam") {
    gainBrand(0.045 * cadreMult("sozcu"));
    for (const id of PLATES) S.prov[id].gw.p += 0.035;
    msg = "Reklam filmin tüm kanallarda yayında.";
  } else if (aid === "sosyal") {
    gainBrand(0.022 * cadreMult("sozcu"));
    for (const id of PLATES) if (PROVS[id].metro || PROVS[id].tags.includes("E")) S.prov[id].gw.p += 0.06 * cadreMult("genclik");
    msg = "Etiketin gündemin ilk sırasına yerleşti.";
  } else if (aid === "kongre") {
    gainBrand(0.07);
    for (const id of PLATES) if (S.prov[id].off > 0) { S.prov[id].orgB = Math.min(0.2, S.prov[id].orgB + 0.03); syncPlayerOrg(id); }
    msg = "Salon tıklım tıklım. Teşkilat coştu.";
    addNews(`${P.name} büyük kongresini topladı; ${P.leader.name} yeni dönem hedeflerini açıkladı.`, "parti");
  } else if (aid === "bagis") {
    const since = S.turn - S.lastBagis;
    const dim = since < 3 ? 0.6 : 1;
    const g = TL(3 + P.leader.stats.eko * 0.55 + nationalShares().p * 45) * dim * (bgIs("ekonomist") ? 1.2 : 1) * cadreMult("ekonomi");
    S.money += g; S.lastBagis = S.turn;
    msg = `Bağış gecesinden ${fmtMoney(g)} toplandı.`;
  } else if (aid === "beyanname") {
    const ok = manifestoState();
    if (ok !== "open") { S.money += c; S.ap += a.ap; return { ok: false, msg: ok === "done" ? "Bu seçim için beyanname zaten dağıtıldı." : "Beyanname seçime 6 ay kala açıklanabilir." }; }
    S.manifesto = electionKey();
    gainBrand(0.025 * cadreMult("sozcu"));
    lgWhere((id, st) => 0.25 + st.issues.filter((k) => P.issues.includes(k)).length * 0.6, 0.03);
    addNews(`${P.short} seçim beyannamesini açıkladı${P.slogan ? `: “${P.slogan}”` : ""}. Broşürler 81 ilde dağıtılıyor.`, "parti");
    if (typeof addMemory === "function") addMemory("parti", "Seçim beyannamesi açıklandı");
    msg = "Beyanname 81 ilde kapı kapı dağıtılıyor.";
  } else if (aid === "imza") {
    const g = Math.round((55000 + rndInt(S, 0, 50000) + officeCount() * 900) * cadreMult("genclik"));
    S.sigs += g;
    msg = `${fmtInt(g)} imza toplandı. Toplam ${fmtInt(S.sigs)}.`;
  }
  updateSupport();
  return { ok: true, msg };
}

/* Marka kazancı: yükseldikçe azalan getiri */
function gainBrand(x, P = PL()) {
  if (x > 0) x *= clamp((1.75 - P.brand) / 1.25, 0.08, 1);
  P.brand = clamp(P.brand + x, 0.08, 1.8);
}

function setEcoPolicy(id) { if (S.president === "p") S.eco.policy = id; }

/* ---------- Adaylık ve seçime giriş koşulları ---------- */
/* Anayasa md. 101: Meclis grubu (20 milletvekili), son genel seçimde tek başına ya da birlikte %5, veya 100 bin seçmen imzası.
   İki dönem görev yapan cumhurbaşkanı yeniden aday olamaz; ikinci döneminde Meclis erken seçim kararı alırsa olabilir. */
/* Anayasa md. 101: Meclis grubu olan parti, son seçimde %5 alan parti ya da 100.000 seçmen imzası (üyeler de imza verebilir) */
function presEligible() { return Math.max(S.sigs, S.members) >= 100000 || (S.parliament.p || 0) >= 20 || (S.lastGeneral.p || 0) >= 0.05; }
function aiPresEligible(k) { return seatsOf(k) >= 20 || (S.lastGeneral[k] || 0) >= 0.05 || (S.polls.length && (S.polls[S.polls.length - 1].s[k] || 0) >= 0.03); }
const termLimited = (pid) => pid === S.president && S.presTerms >= 2 && !S.earlyParl && (!S.presLeader || party(pid).leader.name === S.presLeader);
function generalEligible() { return officeCount() >= 41; }

/* ---------- Ay sonu ---------- */
/* aylık parti bütçesi; pending: bu ay açılacak il başkanlıklarını da say (ay sonu tahmini) */
function monthFin(pending = false) {
  const P = PL(), ns = nationalShares();
  const offLv = PLATES.reduce((t, id) => t + S.prov[id].off + (pending && S.prov[id].offP ? 1 : 0), 0);
  // üye aidatı: üye sayısı büyüdükçe düzenli ödeyenlerin oranı düşer
  const coll = 1 / (1 + S.members / 200000);
  const fin = {
    aidat: S.members * 0.0001 * coll * PXv(),
    bagis: TL((1.2 + ns.p * 100 * 0.55) * (bgIs("ekonomist") ? 1.2 : 1) * (1 + P.leader.stats.eko * 0.03) * cadreMult("ekonomi", 0.03)),
    hazine: 0, // ocak ayında tek seferde ödenir (endTurn)
    gider: TL(0.3 + offLv * 0.025 + (S.parliament.p || 0) * 0.02) + (S.members * 0.000016 * PXv()) / (1 + S.members / 500000),
    bakim: partyUpkeep() + (typeof worldUpkeep === "function" ? worldUpkeep() : 0),
  };
  fin.net = fin.aidat + fin.bagis + fin.hazine - fin.gider - fin.bakim;
  return fin;
}
/* yeni yıl: Hazine yardımı havuzu bütçe gelirleriyle (enflasyon + büyüme) büyür, partilere ocakta ödenir */
function newYearMoney() {
  const hz = S.hz || (S.hz = { pool: HAZINE_POOL_2027, y: 2027 });
  if (hz.y < S.date.y) { hz.pool *= (1 + S.eco.inf / 100) * (1 + Math.max(0, S.eco.g) / 100); hz.y = S.date.y; }
  if (hz.paid === S.date.y) return 0;
  hz.paid = S.date.y;
  const h = hazineYearly("p", S.date.y);
  if (h > 0) {
    S.money += h;
    const m = hazineMult(S.date.y);
    addNews(`Hazine yardımı hesaba geçti: ${fmtMoney(h)}${m > 1 ? ` (seçim yılı, ${m} kat)` : ""}.`, "parti");
  }
  return h;
}
function endTurn() {
  const report = { built: [], events: [] };
  const P = PL();
  // ay başındaki il destekleri: haritadaki "Değişim" modu ve il kartı için
  S.prevSh = {};
  for (const id of PLATES) S.prevSh[id] = +S.prov[id].sh.p.toFixed(4);
  // inşaatlar ve teşkilat açılışları
  for (const id of PLATES) {
    const ps = S.prov[id];
    const fin = tickBuilds(id);
    for (const b of fin) if (b.by === "p") report.built.push({ id, k: b.k });
    if (ps.offP) { ps.offP = 0; ps.off++; syncPlayerOrg(id); if (ps.off === 1) addNews(`${P.short} ${PROVS[id].name} il başkanlığı açıldı.`, "parti", id); }
  }
  // finans
  const fin = monthFin();
  S.money += fin.net; S.fin = fin;
  govTurn();
  adTurn();
  if (typeof recordFinHist === "function") recordFinHist(S.fin.net);

  // sönümleme ve memnuniyet
  for (const id of PLATES) {
    const ps = S.prov[id];
    for (const k in ps.gw) ps.gw[k] *= 0.92;
    // kalıcı itibar da yıllar içinde söner (yarı ömür ~3 yıl); belediye ve hükümet hizmeti sürdükçe yenilenir
    for (const k in ps.lg) ps.lg[k] *= 0.975;
    if (ps.mayor !== "p") ps.hap = clamp(ps.hap + (58 - ps.hap) * 0.03 + rnd(S, -1.4, 1.6), 10, 92);
    if (ps.off === 0 && ps.orgB > 0) { ps.orgB = Math.max(0, ps.orgB - 0.004); syncPlayerOrg(id); }
    ps.ral = ps.ral.filter((t) => S.turn - t < 6);
  }
  P.brand = clamp(P.brand + (P.base - P.brand) * 0.03, 0.08, 1.8);
  P.base = clamp(P.base + (P.brand - P.base) * 0.012, 0.2, 1.2);

  aiTurn();
  rivalTurn();
  if (typeof worldTurn === "function") worldTurn();
  if (typeof worldEcoTurn === "function") worldEcoTurn();
  gstDecay();
  const pol = politicsTurn();
  if (pol.bill) report.bill = pol.bill;
  updateEco();
  // üyeler
  // gerçek partilerin kayıtlı üye tabanı (memLegacy) yavaş yavaş anketteki güce göre şekillenir
  if (S.memLegacy) S.memLegacy *= 0.997;
  const tgt = PLATES.reduce((t, id) => t + PROVS[id].pop * 1000 * S.prov[id].sh.p * 0.035 * (0.35 + S.prov[id].org.p), 0) * (bgIs("sendikaci") ? 1.3 : 1) * cadreMult("sekreter", 0.03) + (S.memLegacy || 0);
  S.members = Math.max(500, S.members + (tgt - S.members) * (S.memLegacy ? 0.04 : 0.12));
  // fiyatlar
  S.px = PXv() * Math.pow(1 + S.eco.inf / 100, 1 / 12);

  // takvim
  S.turn++;
  S.date.m++;
  const newYear = S.date.m > 11;
  if (newYear) { S.date.m = 0; S.date.y++; P.leader.age++; S.parties.forEach((x) => x.ai && x.leader.age++); const h = newYearMoney(); if (h) { fin.hazine = h; fin.net += h; } }
  partyTurn(newYear);
  mayorTurn();
  S.apMax = apMaxFor();
  S.ap = S.apMax;
  // Devlet katmanı: bölgeler, ordular ve savaşlar (dünya)
  if (typeof dvMonth === "function") dvMonth();

  updateSupport();
  recordPoll();
  trackCareer();
  genNews();

  // seçim
  let election = null;
  if (S.date.y === S.nextPres.y && S.date.m === S.nextPres.m) election = "genel";
  else if (S.date.y === S.nextLocal.y && S.date.m === S.nextLocal.m) election = "yerel";
  const mp = monthsTo(S.nextPres), ml = monthsTo(S.nextLocal);
  if (!election) {
    if (mp === 3 || ml === 3) addNews(`Seçime 3 ay kaldı. Kampanya dönemi başladı: mitingler %30 daha etkili.`, "secim");
    if (mp === 6 && !generalEligible()) addNews(`Uyarı: genel seçime girmek için en az 41 ilde teşkilat gerekiyor (şu an ${officeCount()}).`, "uyari");
  }
  // olay: önce vakti gelen zincirleme olay, yoksa rastgele gündem
  if (!election && S.turn > 1) {
    let c = null;
    for (let ci; !c && (ci = S.chain.findIndex((x) => x.at <= S.turn)) >= 0; ) {
      const x = S.chain.splice(ci, 1)[0], ev = EVENTS.find((e) => e.id === x.id);
      if (ev && ev.cond(x.d)) c = x; // koşulu bozulan zincir olayı sessizce düşer
    }
    if (c) S.pendingEvent = { id: c.id, d: c.d };
    else if (rngNext(S) < 0.45) { const ev = pickEvent(); if (ev) S.pendingEvent = ev; }
  }
  checkAchievements();
  return { report, election, fin };
}

/* Yapay zekâ partileri */
function aiTurn() {
  const camp = isCampaign();
  S.rr = []; // bu ay rakip liderlerin kendi katıldığı mitingler (haritada görünür)
  for (const P of S.parties) {
    if (!P.ai) continue;
    const pz = persOf(P);
    P.brand = clamp(P.brand + (P.base - P.brand) * 0.03 + gauss(S) * 0.012 * S.diffAI * pz.noise + (P.leader.pers === "populist" && camp ? 0.003 : 0), 0.15, 1.8);
    const n = Math.round((3 + (P.base > 0.9 ? 2 : 0)) * (camp ? 2 : 1) * S.diffAI * pz.rally);
    for (let i = 0; i < n; i++) {
      const id = weightedPick(S, PLATES, (pid) => Math.pow(PROVS[pid].pop, 0.7) * (0.2 + affinity(P, PROVS[pid])) * (S.prov[pid].sh[P.id] > 0.12 ? 1.5 : 0.6) * persWeight(P, pid));
      const e = rnd(S, 0.08, 0.16) * S.diffAI;
      S.prov[id].gw[P.id] += e;
      if (P.leader.pers === "agresif" && S.prov[id].sh.p > 0.08) S.prov[id].gw.p -= e * 0.25; // karşı kampanya
      for (const nb of PROVS[id].nb) S.prov[nb].gw[P.id] += e * 0.2;
      if (i === 0) S.rr.push({ p: P.id, id });
      if (i === 0 && rngNext(S) < 0.35) addNews(`${P.short} lideri ${P.leader.name} ${locSuffix(PROVS[id].name)} miting yaptı.`, "rakip", id);
    }
    if (P.leader.pers === "temkinli") for (const id of PLATES) { const ps = S.prov[id]; if (ps.sh[P.id] > 0.2) ps.org[P.id] = Math.min(0.95, ps.org[P.id] + 0.0015); }
    // belediye hizmetleri
    for (const id of PLATES) {
      const ps = S.prov[id];
      if (ps.mayor === P.id) {
        ps.lg[P.id] += 0.006 * (0.4 + ps.hap / 100); // belediye hizmeti: oyuncunun belediyeleriyle benzer ölçekte
        if (rngNext(S) < 0.06) ps.hap = clamp(ps.hap + 3, 0, 95);
      }
    }
  }
  // iktidar yatırımları
  if (S.president !== "p") {
    const P = party(S.president);
    if (P && rngNext(S) < 0.55) {
      const id = weightedPick(S, PLATES, (pid) => Math.pow(PROVS[pid].pop, 0.5) * (S.prov[pid].sh[P.id] > 0.3 ? 1.6 : 1));
      const pr = pick(S, PROJECTS.filter((x) => x.tier === "dev" && !x.once && projNeedOk(x, id) && !S.prov[id].builds.some((b) => b.k === x.id)));
      if (pr) {
        S.prov[id].builds.push({ k: pr.id, left: rndInt(S, 4, 9), by: P.id, tot: 9 });
        if (rngNext(S) < 0.5) addNews(`Hükümet ${PROVS[id].name} için ${projName(pr, S.prov[id].done[pr.id] || 0).toLocaleLowerCase("tr")} yatırımını açıkladı.`, "iktidar", id);
      }
    }
  }
}

function updateEco(init) {
  const e = S.eco;
  if (!init) {
    let pol = ECO_POLICIES.find((p) => p.id === (S.president === "p" ? e.policy : "denge"));
    const ekoSkill = S.president === "p" ? (PL().leader.stats.eko + hazineSkill()) / 2 : party(S.president).leader.stats.eko;
    const lw = S.laws ? lawEcoSum() : { dg: 0, di: 0, du: 0 };
    e.g = clamp(e.g + (3 - e.g) * 0.08 + gauss(S) * 0.35 + pol.dg + lw.dg + (ekoSkill - 5) * 0.01 + (typeof worldEcoBonus === "function" ? worldEcoBonus() : 0), -6, 9);
    e.inf = clamp(e.inf + (24 - e.inf) * 0.03 + gauss(S) * 1.1 + pol.di + lw.di * 4 - (ekoSkill - 5) * 0.04, 3, 120);
    e.un = clamp(e.un + (9 - e.un) * 0.05 + gauss(S) * 0.12 + pol.du + lw.du - e.g * 0.006, 4, 22);
    e.boost *= 0.94;
  }
  e.appr = clamp(0.5 + (e.g - 3) * 0.035 - (e.inf - 25) * 0.0055 - (e.un - 9) * 0.03 + e.boost, 0.12, 0.88);
}

function recordPoll() {
  const ns = nationalShares();
  const noisy = {};
  let t = 0;
  for (const k in ns) { noisy[k] = Math.max(0.001, ns[k] * (1 + gauss(S) * 0.035)); t += noisy[k]; }
  for (const k in noisy) noisy[k] /= t;
  S.polls.push({ t: S.turn, y: S.date.y, m: S.date.m, s: noisy });
  if (S.polls.length > 140) S.polls.shift();
}

function addNews(txt, kind = "genel", id = null) {
  S.news.unshift({ t: S.turn, y: S.date.y, m: S.date.m, txt, kind, id });
  if (S.news.length > 80) S.news.length = 80;
}
function genNews() {
  const e = S.eco;
  if (S.turn % 3 === 0) addNews(`TÜİK: yıllık enflasyon ${nfTR1.format(e.inf)}, büyüme ${nfTR1.format(e.g)}, işsizlik ${nfTR1.format(e.un)}.`, "ekonomi");
  const p = S.polls[S.polls.length - 1], q = S.polls[S.polls.length - 2];
  if (p && q) {
    const d = p.s.p - q.s.p;
    if (Math.abs(d) > 0.004) addNews(`Son anket: ${PL().short} ${fmtPct(p.s.p)} (${d > 0 ? "+" : ""}${nfTR1.format(d * 100)} puan).`, "anket");
  }
}

/* ---------- Seçim hesapları ---------- */
function noisyShares(id, ids, opt, quiet) {
  const sh = sharesIn(id, ids, opt);
  if (quiet) return sh;
  let t = 0;
  for (const k in sh) { sh[k] *= Math.exp(gauss(S) * 0.07); t += sh[k]; }
  for (const k in sh) sh[k] /= t;
  return sh;
}
function turnout(id) { return clamp(0.84 + rnd(S, -0.05, 0.04) - (PROVS[id].dev0 < 45 ? 0.05 : 0), 0.6, 0.93); }

function simulateGeneral(ids, quiet) {
  const prov = {}, votes = {};
  ids.forEach((k) => (votes[k] = 0));
  let total = 0;
  for (const id of PLATES) {
    const sh = noisyShares(id, ids, { gen: true }, quiet);
    const v = PROVS[id].pop * 1000 * 0.72 * turnout(id);
    prov[id] = sh;
    for (const k in sh) votes[k] += sh[k] * v;
    total += v;
  }
  // yurt dışı ve gümrük oyları: ulusal toplama eklenir; sandalye hesabında illere geçerli oy payları oranında dağıtılır
  const dom = total, gv = typeof gurbetVotes === "function" && S.world ? gurbetVotes(ids, quiet) : null;
  if (gv) { for (const k of ids) votes[k] += gv.votes[k] || 0; total += gv.total; }
  const gw = gv ? gv.total / dom : 0, gsh = {};
  if (gv) for (const k of ids) gsh[k] = (gv.votes[k] || 0) / (gv.total || 1);
  const nat = {};
  for (const k in votes) nat[k] = votes[k] / total;
  // %7 barajı: ittifaktaki partiler barajı ittifakın toplam oyuyla aşar; sandalyeler partilere kendi oylarıyla dağılır
  const bl = blocsAll(), allyTot = (k) => { const b = bl.find((x) => x.mem.includes(k)); return b ? b.mem.reduce((t, m) => t + (ids.includes(m) ? nat[m] || 0 : 0), 0) : nat[k]; };
  const pass = ids.filter((k) => nat[k] >= 0.07 || allyTot(k) >= 0.07);
  const seats = {};
  ids.forEach((k) => (seats[k] = 0));
  const seatsBy = {};
  for (const id of PLATES) {
    const n = SEATS[id], q = pass.map((k) => ({ k, v: (prov[id][k] || 0) + gw * (gsh[k] || 0), s: 0 }));
    seatsBy[id] = {};
    for (let i = 0; i < n; i++) {
      q.sort((a, b) => b.v / (b.s + 1) - a.v / (a.s + 1));
      q[0].s++;
    }
    for (const x of q) { seats[x.k] += x.s; if (x.s) seatsBy[id][x.k] = x.s; }
  }
  if (gv && !quiet && S.world) S.world.gv = { t: S.turn, k: "genel", sh: gsh, n: Math.round(gv.total) };
  return { prov, nat, seats, seatsBy, total, pass, gurbet: gv ? gsh : null };
}

function presCandidates() {
  const ns = nationalShares();
  const sup = new Set();
  for (const b of blocsAll()) for (const m of b.mem) if (m !== b.lead) sup.add(m);
  const ai = S.parties.filter((p) => p.ai && !p.gone && !sup.has(p.id) && aiPresEligible(p.id)).sort((a, b) => ns[b.id] - ns[a.id]);
  const list = ai.filter((p) => ns[p.id] >= 0.025).slice(0, 4).map((p) => p.id);
  for (const b of blocsAll()) if (b.lead !== "p" && !list.includes(b.lead) && party(b.lead)) list.push(b.lead);
  if (list.length < 2) list.push(...ai.slice(0, 2).map((p) => p.id).filter((x) => !list.includes(x)));
  if (presEligible() && !sup.has("p")) list.unshift("p");
  preparePresSubs(list);
  return list;
}
/* aday ismi ve görünüşü (görev süresi dolan cumhurbaşkanının partisi başka bir adayla girer) */
const candOf = (k) => (S.presSub && S.presSub[k]) || null;
const candName = (k) => (candOf(k) ? candOf(k).name : party(k).leader.name);
const candLook = (k) => (candOf(k) ? { ...candOf(k).look } : leaderLook(party(k)));
function preparePresSubs(list) {
  S.presSub = S.presSub || {};
  for (const k of Object.keys(S.presSub)) if (!termLimited(k)) delete S.presSub[k];
  for (const k of list) {
    if (!termLimited(k) || S.presSub[k]) continue;
    if (k === "p") {
      const c = S.cadres && Object.values(S.cadres).sort((a, b) => b.skill + b.amb - (a.skill + a.amb))[0];
      if (c) S.presSub.p = { name: c.name, gender: c.g, age: c.age, look: { ...c.look }, stats: { kar: clamp(c.skill, 4, 8), hit: clamp(c.skill - 1, 4, 8), eko: 5, org: 6 } };
    } else {
      const g = rngNext(S) < 0.3 ? "k" : "e", look = randomLook(g, () => rngNext(S)), age = rndInt(S, 50, 64);
      look.age = age; look.tie = party(k).color;
      S.presSub[k] = { name: personName(g), gender: g, age, look, stats: { kar: rndInt(S, 6, 8), hit: rndInt(S, 6, 8), eko: 5, org: 7 } };
    }
  }
}

function simulatePres(ids) {
  const prov = {};
  const votes = {};
  ids.forEach((k) => (votes[k] = 0));
  let total = 0;
  for (const id of PLATES) {
    const sh = noisyShares(id, ids, { pres: true });
    const v = PROVS[id].pop * 1000 * 0.72 * turnout(id);
    prov[id] = sh;
    for (const k in sh) votes[k] += sh[k] * v;
    total += v;
  }
  // yurt dışı oyları ulusal toplama eklenir
  const gv = typeof gurbetVotes === "function" && S.world ? gurbetVotes(ids, false, true) : null;
  if (gv) { for (const k of ids) votes[k] += gv.votes[k] || 0; total += gv.total; S.world.gv = { t: S.turn, k: "cb", sh: Object.fromEntries(ids.map((k) => [k, (gv.votes[k] || 0) / gv.total])), n: Math.round(gv.total) }; }
  const nat = {};
  for (const k in votes) nat[k] = votes[k] / total;
  return { prov, nat, total };
}

function simulateLocal(ids, quiet) {
  const prov = {}, winners = {}, count = {};
  for (const id of PLATES) {
    const ps = S.prov[id];
    const cand = ids.filter((k) => (k === "p" ? ps.off > 0 : (ps.org[k] || 0) > 0.12 || (ps.sh[k] || 0) > 0.05));
    const sh = noisyShares(id, cand.length ? cand : ids, {}, quiet);
    prov[id] = sh;
    let best = null, b = -1;
    for (const k in sh) if (sh[k] > b) { b = sh[k]; best = k; }
    winners[id] = best;
    count[best] = (count[best] || 0) + 1;
  }
  return { prov, winners, count };
}

/* Seçimi oyun durumuna uygula */
function applyGeneral(gen, pres1, pres2) {
  const prevShare = S.lastGeneral.p || 0, prevSeats = S.parliament.p || 0;
  S.parliament = gen.seats;
  S.lastGeneral = gen.nat;
  const final = pres2 || pres1;
  const win = Object.keys(final.nat).sort((a, b) => final.nat[b] - final.nat[a])[0];
  const prev = S.president, subWin = candOf(win);
  S.president = win;
  S.presName = candName(win);
  S.presSince = { ...S.date };
  // aynı kişi yeniden seçilirse dönem sayısı artar; yeni bir isim (aday ya da yeni lider) ilk dönemine başlar
  S.presTerms = prev === win && !subWin && S.presLeader === party(win).leader.name ? S.presTerms + 1 : 1;
  S.presLeader = subWin ? subWin.name : party(win).leader.name;
  S.earlyParl = false;
  S.presSub = {};
  if (typeof goalAfterGeneral === "function") goalAfterGeneral(prev, win);
  if (win === "p") {
    gainBrand(0.1); PL().base = Math.max(PL().base, 0.6);
    S.stateBud += TLD(60);
  } else if (prev === "p") {
    gainBrand(-(0.05));
  }
  S.nextPres = { y: S.date.y + 5, m: S.date.m };
  S.govBill = null; S.nextGovBill = S.turn + 3;
  const wasPartner = inCoalition("p");
  if (win === "p") { if (prev !== "p" || !S.cabinet) S.cabinet = newCabinet(); S.coalition = { gov: "p", partners: [] }; if (seatsOf("p") < 301) S.pendingEvent = { id: "koalisyon_kur", d: {} }; }
  else { S.cabinet = null; formCoalitionAI(false); }
  if (wasPartner && !inCoalition("p") && !(S.pendingEvent && S.pendingEvent.id === "koalisyon_teklif")) S.minBud = 0;
  S.history.push({ type: "genel", y: S.date.y, m: S.date.m, nat: gen.nat, seats: gen.seats, pres1: pres1.nat, pres2: pres2 ? pres2.nat : null, win });
  for (const P of S.parties) if (P.ai) P.base = clamp(P.base * 0.85 + P.brand * 0.15, 0.3, 1.4);
  addNews(`${S.date.y} seçimlerinin galibi ${S.presName} (${party(win).short}). Mecliste ${party(win).short} ${gen.seats[win] || 0} sandalye.`, "secim");
  if (subWin) addNews(`${party(win).short} genel başkanı ${party(win).leader.name} partinin başında kalıyor; Cumhurbaşkanı ${subWin.name}.`, "secim");
  // iki dönem sınırı
  if (S.president === "p" && S.presTerms >= 2) addNews(`Anayasa gereği ${S.presName} bir sonraki olağan seçimde aday olamayacak. Meclis erken seçim kararı alırsa olabilir.`, "uyari");
  mayorsAfterGeneral();
  partyAfterGeneral(prevShare, prevSeats, gen, win);
}
function applyLocal(loc) {
  const prevMay = mayorCount();
  for (const id of PLATES) {
    const ps = S.prov[id], w = loc.winners[id];
    ps.mayX = null;
    if (ps.mayor !== w) { ps.mayor = w; ps.hap = clamp(ps.hap * 0.6 + 50 * 0.4, 0, 100); if (w === "p") { ps.bud = TLB(0.5 + PROVS[id].pop / 1000); ps.pol = "dengeli"; } }
  }
  installMayors(loc.winners);
  S.lastLocal = loc.count;
  S.nextLocal = { y: S.date.y + 5, m: S.date.m };
  const ns = {};
  for (const k of allIds()) ns[k] = 0;
  for (const id of PLATES) for (const k in loc.prov[id]) ns[k] += loc.prov[id][k] * PROVS[id].pop / TOTAL_POP;
  S.history.push({ type: "yerel", y: S.date.y, m: S.date.m, count: loc.count, nat: ns, metros: [...METROS].reduce((o, id) => ((o[id] = loc.winners[id]), o), {}) });
  if ((loc.count.p || 0) > 0) gainBrand(0.03 + (loc.count.p || 0) * 0.002);
  partyAfterLocal(prevMay, mayorCount());
  addNews(`Yerel seçim sonuçları: ${Object.keys(loc.count).sort((a, b) => loc.count[b] - loc.count[a]).map((k) => `${party(k).short} ${loc.count[k]} il`).join(", ")}.`, "secim");
}

/* ---------- Başarımlar ---------- */
const ACHIEVEMENTS = [
  { id: "ilk_il", name: "İlk teşkilat", desc: "Genel merkez dışında bir ilde teşkilat kur.", test: () => officeCount() >= 2 },
  { id: "on_il", name: "Anadolu'ya açıl", desc: "10 ilde teşkilat kur.", test: () => officeCount() >= 10 },
  { id: "kirkbir", name: "Seçime girme hakkı", desc: "41 ilde teşkilatlan.", test: () => officeCount() >= 41 },
  { id: "seksenbir", name: "81 il", desc: "Her ilde teşkilatın olsun.", test: () => officeCount() >= 81 },
  { id: "yuzbin", name: "Yüz bin üye", desc: "100.000 üyeye ulaş.", test: () => S.members >= 100000 },
  { id: "bes", name: "Barajın yarısı", desc: "Anketlerde %5'i geç.", test: () => nationalShares().p >= 0.05 },
  { id: "baraj", name: "Barajı aş", desc: "Anketlerde %7'yi geç.", test: () => nationalShares().p >= 0.07 },
  { id: "yirmi", name: "Ana muhalefet adayı", desc: "Anketlerde %20'yi geç.", test: () => nationalShares().p >= 0.2 },
  { id: "birinci", name: "Birinci parti", desc: "Anketlerde zirveye yerleş.", test: () => { const n = nationalShares(); return Object.keys(n).every((k) => n.p >= n[k]); } },
  { id: "belediye", name: "İlk belediye", desc: "Bir il belediyesini kazan.", test: () => mayorCount() >= 1 },
  { id: "buyuksehir", name: "Büyükşehir", desc: "Bir büyükşehir belediyesini kazan.", test: () => [...METROS].some((id) => S.prov[id].mayor === "p") },
  { id: "uc_buyuk", name: "Üç büyükler", desc: "İstanbul, Ankara ve İzmir'i kazan.", test: () => [34, 6, 35].every((id) => S.prov[id].mayor === "p") },
  { id: "grup", name: "Meclis grubu", desc: "Mecliste 20 sandalyeye ulaş.", test: () => (S.parliament.p || 0) >= 20 },
  { id: "cogunluk", name: "Meclis çoğunluğu", desc: "Mecliste 301 sandalye kazan.", test: () => (S.parliament.p || 0) >= 301 },
  { id: "cb", name: "Cumhurbaşkanı", desc: "Cumhurbaşkanlığı seçimini kazan.", test: () => S.president === "p" },
  { id: "yasa", name: "Yasa koyucu", desc: "Kendi kanun teklifini Meclis'ten geçir.", test: () => (S.laws || []).some((x) => x.by === "p") },
  { id: "ittifak", name: "İttifak", desc: "Bir partiyle seçim ittifakı kur.", test: () => !!S.alliance },
  { id: "koalisyon", name: "Hükümet ortağı", desc: "Koalisyon hükümetinde yer al.", test: () => S.president === "p" ? !!(S.coalition && S.coalition.partners.length) : inCoalition("p") },
  { id: "yatirimci", name: "Yatırımcı", desc: "10 proje tamamla.", test: () => PLATES.reduce((t, id) => t + Object.values(S.prov[id].done).reduce((a, b) => a + b, 0), 0) >= 10 },
];
function checkAchievements() {
  const got = [];
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id] && a.test()) { S.ach[a.id] = S.turn; got.push(a); addNews(`Başarım: ${a.name}.`, "basarim"); }
  if (typeof checkGoals === "function") checkGoals(); // yol haritası aşamaları
  return got;
}

/* ---------- Olaylar ---------- */
const EVENTS = [
  {
    id: "bagisci", w: 1, cond: () => true,
    make: () => ({ amt: Math.round(TL(rnd(S, 8, 22))) }),
    view: (d) => ({ icon: "coin", title: "Cömert bir bağışçı", text: `Tanınmış bir iş insanı partine ${fmtMoney(d.amt)} bağış yapmak istiyor. Karşılığında bazı ihalelerde "anlayış" beklediğini ima ediyor.`,
      choices: [{ t: "Kabul et", sub: `+${fmtMoney(d.amt)}, ileride skandal riski` }, { t: "Şeffaf şartlarla kabul et", sub: `+${fmtMoney(d.amt / 2)}, marka +` }, { t: "Reddet", sub: "Marka ++" }] }),
    apply: (d, i) => {
      if (i === 0) { S.money += d.amt; S.scandalRisk += 1; if (rngNext(S) < 0.55) schedule("bagisci_ifsa", { amt: d.amt }, 5, 10); return "Bağış hesaba geçti. Umarım kimse duymaz."; }
      if (i === 1) { S.money += d.amt / 2; gainBrand(0.012); return "Bağışçının adı açıklandı, şartlar reddedildi."; }
      gainBrand(0.022); return "Basın, reddedilen bağışı manşet yaptı.";
    },
  },
  {
    id: "sel", w: 1, cond: () => true,
    make: () => ({ id: pick(S, PLATES.filter((id) => PROVS[id].tags.includes("S") || PROVS[id].reg === 4)) }),
    view: (d) => ({ icon: "drop", title: `${PROVS[d.id].name}: sel felaketi`, text: `Şiddetli yağışlar ${locSuffix(PROVS[d.id].name)} sele yol açtı. Yüzlerce aile evsiz kaldı.`,
      choices: [{ t: "Yardım tırları gönder", sub: `-${fmtTL(1 + PROVS[d.id].pop / 1000)}, ilde büyük destek` }, { t: "Bölgeye git", sub: "1 eylem puanı, ilde destek" }, { t: "Taziye mesajı yayınla", sub: "Küçük etki" }] }),
    apply: (d, i) => {
      const ps = S.prov[d.id];
      if (i === 0) { const c = TL(1 + PROVS[d.id].pop / 1000); if (S.money < c) return "Hazine yetmedi; yalnızca mesaj yayınlandı."; S.money -= c; ps.gw.p += 0.45; ps.lg.p += 0.05; gainBrand(0.015); return "Yardım tırları bölgeye ulaştı."; }
      if (i === 1) { if (S.ap < 1) { ps.gw.p += 0.05; return "Programın dolu olduğu için gidemedin."; } S.ap -= 1; ps.gw.p += 0.3; return "Afetzedelerle birlikteydin."; }
      ps.gw.p += 0.04; return "Mesajın paylaşıldı.";
    },
  },
  {
    id: "grev", w: 0.8, cond: () => true,
    make: () => ({ id: pick(S, PLATES.filter((id) => PROVS[id].tags.includes("I"))) }),
    view: (d) => ({ icon: "factory", title: `${PROVS[d.id].name}: metal işçileri grevde`, text: `${locSuffix(PROVS[d.id].name)} binlerce metal işçisi düşük ücret zammına karşı greve çıktı. Kameralar senin tavrını bekliyor.`,
      choices: [{ t: "Grevi açıkça destekle", sub: "Sanayi illerinde destek, piyasacı illerde tepki" }, { t: "Arabulucu ol", sub: "İlde destek" }, { t: "Yorum yapma", sub: "Etkisiz" }] }),
    apply: (d, i) => {
      if (i === 0) { for (const id of PLATES) { const st = PROVS[id]; if (st.tags.includes("I")) S.prov[id].gw.p += st.lean[0] < 0.2 ? 0.16 : -0.06; } S.prov[d.id].gw.p += 0.2; return "İşçiler alkışladı, iş dünyası tedirgin."; }
      if (i === 1) { S.prov[d.id].gw.p += 0.2; gainBrand(0.01); return "Taraflar masaya oturdu."; }
      S.prov[d.id].gw.p -= 0.04; return "Sessizliğin dikkat çekti.";
    },
  },
  {
    id: "transfer", w: 0.9, cond: () => nationalShares().p > 0.03,
    make: () => {
      const rivals = S.parties.filter((p) => p.ai);
      const R = pick(S, rivals);
      const id = weightedPick(S, PLATES, (pid) => S.prov[pid].org[R.id] * PROVS[pid].pop);
      return { r: R.id, id };
    },
    view: (d) => ({ icon: "users", title: "Transfer teklifi", text: `${party(d.r).short} ${PROVS[d.id].name} il başkanı, ekibiyle birlikte partine katılmak istiyor.`,
      choices: [{ t: "Rozetini tak", sub: "İlde teşkilat +, rakip zayıflar" }, { t: "Kapımız kapalı", sub: "İlkeli duruş, marka +" }] }),
    apply: (d, i) => {
      const ps = S.prov[d.id];
      if (i === 0) { ps.orgB = Math.min(0.25, ps.orgB + 0.12); syncPlayerOrg(d.id); ps.org[d.r] = Math.max(0.03, ps.org[d.r] - 0.1); ps.gw.p += 0.1; return "Katılım töreni ana haberlerde."; }
      gainBrand(0.012); return "Tabanın bu kararı sevdi.";
    },
  },
  {
    id: "skandal", w: 0.7, cond: () => S.scandalRisk > 0 || officeCount() > 8,
    make: () => ({ id: pick(S, PLATES.filter((id) => S.prov[id].off > 0)) }),
    view: (d) => ({ icon: "news", title: "Yolsuzluk iddiası", text: `Bir gazete, ${PROVS[d.id].name} teşkilatından bir yöneticinin ihale usulsüzlüğüne karıştığını yazdı.`,
      choices: [{ t: "Görevden al", sub: "İlde teşkilat -, marka +" }, { t: "Arkasında dur", sub: "Riskli" }, { t: "Sessiz kal", sub: "Marka -" }] }),
    apply: (d, i) => {
      const ps = S.prov[d.id], red = bgIs("avukat") ? 0.6 : 1;
      S.scandalRisk = Math.max(0, S.scandalRisk - 1);
      if (i === 0) { ps.orgB = Math.max(0, ps.orgB - 0.05); syncPlayerOrg(d.id); gainBrand(0.01); return "Hızlı karar kamuoyunda karşılık buldu."; }
      if (i === 1) { if (rngNext(S) < 0.5) { gainBrand(-(0.07 * red)); return "Belgeler ortaya çıktı. Ağır hasar."; } gainBrand(0.01); return "İddialar asılsız çıktı."; }
      gainBrand(-(0.035 * red)); return "Sessizlik suçu kabul gibi algılandı.";
    },
  },
  {
    id: "viral", w: 0.8, cond: () => true,
    make: () => ({}),
    view: () => ({ icon: "phone", title: "Viral oldun", text: `Bir pazar yerinde esnafla sohbetin sosyal medyada milyonlarca kez izlendi.`,
      choices: [{ t: "Röportaj turuna çık", sub: "1 eylem puanı, marka ++" }, { t: "Teşekkür paylaşımı", sub: "Marka +" }] }),
    apply: (d, i) => {
      if (i === 0 && S.ap >= 1) { S.ap -= 1; gainBrand(0.05); return "Bütün kanallar seni konuşuyor."; }
      gainBrand(0.022); return "Paylaşımın da yayıldı.";
    },
  },
  {
    id: "ogrenci", w: 0.7, cond: () => true,
    make: () => ({}),
    view: () => ({ icon: "cap", title: "Barınma eylemi", text: `Büyükşehirlerde üniversite öğrencileri yüksek kiralar ve yurt yetersizliği nedeniyle parklarda sabahlıyor.`,
      choices: [{ t: "Eyleme destek ver", sub: "Gençlerde destek, muhafazakâr illerde tepki" }, { t: "Yurt kampanyası başlat", sub: `-${fmtTL(2.5)}, kalıcı itibar` }, { t: "Uzak dur", sub: "Etkisiz" }] }),
    apply: (d, i) => {
      if (i === 0) { for (const id of PLATES) { const st = PROVS[id]; if (st.tags.includes("E") || st.metro) S.prov[id].gw.p += st.lean[1] < 0.3 ? 0.14 : -0.04; } return "Gençler sana sahip çıktı."; }
      if (i === 1) { if (S.money < TL(2.5)) return "Hazine yetmedi."; S.money -= TL(2.5); for (const id of PLATES) if (PROVS[id].tags.includes("E")) S.prov[id].lg.p += 0.06; return "Kampanya 3.000 öğrenciye yatak sağladı."; }
      return "Gündem değişti.";
    },
  },
  {
    id: "ciftci", w: 0.7, cond: () => true,
    make: () => ({}),
    view: () => ({ icon: "wheat", title: "Çiftçi tepkisi", text: `Mazot ve gübre fiyatlarına tepki gösteren üreticiler traktörlerle yolları kapattı.`,
      choices: [{ t: "Traktör mitingine katıl", sub: "1 eylem puanı, tarım illerinde destek" }, { t: "Tarım raporu yayınla", sub: "Küçük kalıcı itibar" }, { t: "Hükümeti eleştir", sub: "Marka +" }] }),
    apply: (d, i) => {
      const farms = PLATES.filter((id) => PROVS[id].tags.includes("T"));
      if (i === 0) { if (S.ap < 1) return "Eylem puanın kalmadığı için katılamadın."; S.ap -= 1; farms.forEach((id) => (S.prov[id].gw.p += 0.12)); return "Üreticilerle omuz omuzaydın."; }
      if (i === 1) { farms.forEach((id) => (S.prov[id].lg.p += 0.025)); return "Rapor ziraat odalarında ilgi gördü."; }
      gainBrand(0.012); return "Açıklaman manşetlerde.";
    },
  },
  {
    id: "yangin", w: 0.6, cond: () => S.date.m >= 5 && S.date.m <= 8,
    make: () => ({ id: pick(S, PLATES.filter((id) => PROVS[id].tags.includes("U") || [7, 48, 9, 35, 33].includes(id))) }),
    view: (d) => ({ icon: "tree", title: `${PROVS[d.id].name}: orman yangını`, text: `${locSuffix(PROVS[d.id].name)} çıkan orman yangını üç gündür sürüyor.`,
      choices: [{ t: "Gönüllü ekip gönder", sub: `-${fmtTL(1.5)}, ilde destek` }, { t: "Fidan kampanyası", sub: `-${fmtTL(3)}, kalıcı itibar` }, { t: "Dayanışma mesajı", sub: "Küçük etki" }] }),
    apply: (d, i) => {
      const ps = S.prov[d.id];
      if (i === 0) { if (S.money < TL(1.5)) return "Hazine yetmedi."; S.money -= TL(1.5); ps.gw.p += 0.35; return "Gönüllülerin söndürme çalışmalarına katıldı."; }
      if (i === 1) { if (S.money < TL(3)) return "Hazine yetmedi."; S.money -= TL(3); ps.lg.p += 0.16; gainBrand(0.01); return "Bir milyon fidan sözü verildi."; }
      ps.gw.p += 0.03; return "Mesajın paylaşıldı.";
    },
  },
  {
    id: "kur", w: 0.6, cond: () => true,
    make: () => ({}),
    view: () => S.president === "p"
      ? ({ icon: "chart", title: "Kur şoku", text: "Döviz kuru bir haftada %12 yükseldi. Piyasalar hükümetin adımını bekliyor.",
        choices: [{ t: "Faizi artır", sub: "Kur kısmen geri döner, büyüme yavaşlar" }, { t: "Rezerv sat", sub: "TCMB rezervinden 12 milyar dolar" }, { t: "Müdahale etme", sub: "Enflasyon artar" }] })
      : ({ icon: "chart", title: "Kur şoku", text: "Döviz kuru bir haftada %12 yükseldi. Muhalefet olarak ne yapacaksın?",
        choices: [{ t: "Hükümeti sert eleştir", sub: "Marka +" }, { t: "Çözüm paketi açıkla", sub: "Ekonomi becerine bağlı" }] }),
    apply: (d, i) => {
      const e = S.eco, M = typeof ensureMkt === "function" ? ensureMkt() : null;
      if (M) mktJump("usd", 0.12);
      if (S.president === "p") {
        if (i === 0) { if (M) mktJump("usd", -0.05); e.inf += 1; e.g -= 0.6; return "Piyasalar sakinleşti, büyüme yavaşladı."; }
        if (i === 1) { if (M && M.res.fx > 25) { M.res.fx -= 12; mktJump("usd", -0.07); e.inf += 1.5; return "TCMB 12 milyar dolar rezerv sattı; kur dengelendi."; } e.inf += 4; return "Rezervler yetmedi, kur tırmanıyor."; }
        e.inf += 4.5; e.g -= 0.3; return "Fiyatlar hızla yükseliyor.";
      }
      e.inf += 3; e.g -= 0.4;
      if (i === 0) { gainBrand(0.015); return "Sert açıklaman yankı uyandırdı."; }
      const sk = PL().leader.stats.eko; gainBrand(sk >= 6 ? 0.03 : 0.008); return sk >= 6 ? "Ekonomistler paketini övdü." : "Paket yeterince ikna edici bulunmadı.";
    },
  },
  {
    id: "ittifak", w: 0.8, cond: () => !S.alliance && monthsTo(S.nextPres) <= 10 && monthsTo(S.nextPres) > 1,
    make: () => {
      const ns = nationalShares();
      const cand = S.parties.filter((p) => p.ai && ns[p.id] < 0.12 && ns[p.id] < ns.p * 2.5);
      if (!cand.length) return null;
      const P = PL();
      const R = cand.sort((a, b) => affinity(b, { lean: P.ideo, w: [1, 1, 1] }) - affinity(a, { lean: P.ideo, w: [1, 1, 1] }))[0];
      return { r: R.id };
    },
    view: (d) => ({ icon: "hand", title: "İttifak teklifi", text: `${party(d.r).name} cumhurbaşkanlığı seçiminde aday çıkarmayıp seni desteklemeyi teklif ediyor. Karşılığında programına ${ISSUES[party(d.r).issues[0]].toLowerCase()} başlığını eklemeni istiyor.`,
      choices: [{ t: "İttifakı kabul et", sub: "Ortağın seçmeninin çoğu sana; Meclis barajı birlikte aşılır" }, { t: "Tek başına yürü", sub: "Bağımsızlık" }] }),
    apply: (d, i) => {
      if (i === 0) {
        S.alliance = { with: d.r, lead: "p", since: S.turn };
        relAdd(d.r, 0.2);
        const is = party(d.r).issues[0];
        if (!PL().issues.includes(is)) { PL().issues.push(is); if (PL().issues.length > 4) PL().issues.shift(); }
        addNews(`${PL().short} ile ${party(d.r).short} seçim ittifakı kurdu.`, "parti");
        return "İttifak protokolü imzalandı.";
      }
      return "Yola tek başına devam ediyorsun.";
    },
  },
  {
    id: "borc", w: 1, cond: () => mayorCount() > 0,
    make: () => ({ id: pick(S, PLATES.filter((id) => S.prov[id].mayor === "p")) }),
    view: (d) => ({ icon: "office", title: `${PROVS[d.id].name} Belediyesi'nde borç krizi`, text: `Önceki yönetimden kalan borçlar nedeniyle ${PROVS[d.id].name} Belediyesi'nde maaşlar gecikebilir.`,
      choices: [{ t: "Parti kasasından destek", sub: `-${fmtTL(1 + PROVS[d.id].pop / 2000)}, memnuniyet +` }, { t: "Kemer sık", sub: "Memnuniyet -" }, { t: "Eski yönetimi suçla", sub: "Marka +, memnuniyet -" }] }),
    apply: (d, i) => {
      const ps = S.prov[d.id];
      if (i === 0) { const c = TL(1 + PROVS[d.id].pop / 2000); if (S.money < c) { ps.hap -= 4; return "Hazine yetmedi."; } S.money -= c; ps.hap = clamp(ps.hap + 4, 0, 100); return "Maaşlar zamanında ödendi."; }
      if (i === 1) { ps.hap -= 6; ps.bud += TLB(1); return "Harcamalar kısıldı."; }
      gainBrand(0.01); ps.hap -= 3; return "Tartışma büyüdü.";
    },
  },
  {
    id: "hemsehri", w: 0.6, cond: () => PL().leader.birth !== 34,
    make: () => ({}),
    view: () => ({ icon: "users", title: "Hemşehri gecesi", text: `İstanbul'daki ${PROVS[PL().leader.birth].name}lılar Derneği seni yıllık gecesine onur konuğu olarak çağırıyor.`,
      choices: [{ t: "Katıl", sub: "İstanbul ve memleketinde destek" }, { t: "Teşekkür et, katılma", sub: "Etkisiz" }] }),
    apply: (d, i) => {
      if (i === 0) { S.prov[34].gw.p += 0.07; S.prov[PL().leader.birth].gw.p += 0.12; return "Gece boyunca halay çekildi."; }
      return "Mesajın okundu.";
    },
  },
];

function pickEvent() {
  const pool = EVENTS.filter((e) => !e.chain && e.cond());
  if (!pool.length) return null;
  // yakın zamanda yaşanan olaylar seyrek tekrarlansın
  const ev = weightedPick(S, pool, (e) => e.w * (S.evLog[e.id] !== undefined && S.turn - S.evLog[e.id] < 14 ? 0.06 : 1));
  const data = ev.make();
  if (data === null) return null;
  S.evLog[ev.id] = S.turn;
  return { id: ev.id, d: data };
}
function eventView(pe) { const ev = EVENTS.find((e) => e.id === pe.id); return ev.view(pe.d); }
function eventApply(pe, i) {
  const ev = EVENTS.find((e) => e.id === pe.id);
  const r = ev.apply(pe.d, i);
  for (const id of PLATES) syncPlayerOrg(id);
  updateSupport();
  return r;
}

/* ---------- Kayıt ---------- */
const SAVE_KEY = "sandik_save_v1";
const SLOT_KEYS = [SAVE_KEY, SAVE_KEY + "_2", SAVE_KEY + "_3"];
const SAVE = { slot: 0 };
function saveGame() {
  try {
    S.savedAt = Date.now(); S.slot = SAVE.slot;
    // Devlet katmanı bölge numaralarıyla değil kalıcı anahtarlarla yazılır
    const d = S.dv && typeof dvPack === "function" && !S.dv.pk ? { ...S, dv: dvPack(S.dv) } : S;
    localStorage.setItem(SLOT_KEYS[SAVE.slot], JSON.stringify(d)); return true;
  } catch (e) { return false; }
}
function readSlot(i) {
  try { const t = localStorage.getItem(SLOT_KEYS[i]); if (!t) return null; const d = JSON.parse(t); if (d && (d.v === 1 || d.v === 2) && Array.isArray(d.parties)) return d; } catch (e) {}
  return null;
}
function latestSlot() { let best = -1, t = -1; for (let i = 0; i < SLOT_KEYS.length; i++) { const d = readSlot(i); if (d && (d.savedAt || 1) > t) { t = d.savedAt || 1; best = i; } } return best; }
function freeSlot() { for (let i = 0; i < SLOT_KEYS.length; i++) if (!readSlot(i)) return i; return -1; }
function loadGame(i = latestSlot()) {
  if (i < 0) return null;
  const d = readSlot(i); if (!d) return null;
  SAVE.slot = i;
  return migrateSave(d);
}
/* Eski kayıtlara yeni alanları ekle */
function migrateSave(d) {
  if (!Array.isArray(d.chain)) d.chain = [];
  if (!d.evLog) d.evLog = {};
  if (d.tut === undefined) d.tut = null;
  initPolitics(d);
  if (!d.budget) d.budget = { yatirim: 40, sosyal: 25, hizmet: 25, borc: 10 };
  if (d.cabinet === undefined) d.cabinet = null;
  for (const P of d.parties) if (P.ai && !P.leader.pers) { const a = AI_PARTIES.find((x) => x.id === P.id); P.leader.pers = a ? a.leader.pers : "temkinli"; }
  // 2. sürüm: paralar milyon TL'ye (Ocak 2027 fiyatı) taşındı; seçim takvimi ve ittifak blokları
  if (!d.px) {
    d.px = 1;
    d.money *= 4; d.stateBud = (d.stateBud || 0) * 500; d.minBud = (d.minBud || 0) * 500;
    for (const id in d.prov) d.prov[id].bud = (d.prov[id].bud || 0) * 60;
    if (d.fin) for (const k in d.fin) if (typeof d.fin[k] === "number") d.fin[k] *= 4;
  }
  if (!d.hz) d.hz = { pool: HAZINE_POOL_2027, y: d.date.y, paid: d.date.y };
  if (!d.blocs) d.blocs = [];
  if (d.presLeader === undefined) { const P = d.parties.find((x) => x.id === d.president); d.presLeader = P ? P.leader.name : ""; }
  if (d.parliament && d.parliament.x === undefined) d.parliament.x = 0;
  // seçmen grupları: tutumlar eklenince il desteği kaymasın diye mevcut oy oranlarına göre ayarla
  if (d.parties.some((P) => !P.stance)) {
    const old = S; S = d;
    try {
      const ids = allIds(), tg = {};
      for (const id of PLATES) tg[id] = sharesIn(id, ids);
      ensureVoterGroups();
      calibrateSupport(tg, false);
    } finally { S = old; }
  }
  if (!d.rmoves) d.rmoves = [];
  // Devlet katmanı: paketli durum açılır; eski kayıtta yeni dünya kurulur
  if (typeof dvLoad === "function") dvLoad(d);
  d.v = 2;
  return d;
}
function hasSave() { return latestSlot() >= 0; }
function deleteSave(i = SAVE.slot) { try { localStorage.removeItem(SLOT_KEYS[i]); } catch (e) {} }
