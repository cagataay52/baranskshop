/* SANDIK — Devlet modu: kara ordusu.
   Birlikler (kolordu ve tümenler) bin asker olarak sayılır. Bir birliğe dokunup bir bölgeye dokununca en kısa yoldan
   yürür; düşman birliğiyle aynı bölgeye girince muharebe başlar. Muharebe gücü: asker × nitelik × moral × ikmal;
   savunan taraf arazi ve tahkimattan yararlanır. Düşman birliği olmayan düşman bölgesinde birkaç gün kalan birlik
   orayı denetime alır (işgal). İkmal kendi bölgende tamdır; düşman topraklarında derinleştikçe azalır ve yıpratır.
   Sözcükler yansızdır: sivillere yönelik eylem, kitle imha silahı yoktur. */

/* ---------- taraflar ---------- */
function dvWarsOf(c) { return DS.wars.filter((w) => w.a.includes(c) || w.d.includes(c)); }
function dvAtWar(a, b) {
  if (a === b) return false;
  for (const w of DS.wars) if ((w.a.includes(a) && w.d.includes(b)) || (w.d.includes(a) && w.a.includes(b))) return true;
  return false;
}
function dvAllied(a, b) {
  if (a === b || DS.sub[a] === b || DS.sub[b] === a) return true;
  for (const w of DS.wars) if ((w.a.includes(a) && w.a.includes(b)) || (w.d.includes(a) && w.d.includes(b))) return true;
  return false;
}
function dvEnemies(c) { const s = new Set(); for (const w of dvWarsOf(c)) for (const x of w.a.includes(c) ? w.d : w.a) s.add(x); return s; }
/* birlik bu bölgeye girebilir mi: kendi ya da müttefik denetimi ya da savaştığı ülke */
const dvPass = (c, q) => { const k = dvCtl(q); return dvAllied(c, k) || dvAtWar(c, k) || dvAtWar(c, dvOwner(q)); };

/* ---------- birlik ---------- */
function dvUnitName(c) {
  DS.nm = DS.nm || {};
  DS.nm[c] = (DS.nm[c] || 0) + 1;
  return `${DS.nm[c]}. Kolordu`;
}
function dvMkUnit(c, p, n, nm) {
  const u = { id: DS.uid++, o: c, nm: nm || dvUnitName(c), n: +n.toFixed(2), m: +n.toFixed(2), mor: 1, p, path: [], t: 0, need: 0, rt: 0 };
  DS.units.push(u);
  return u;
}
const dvUnit = (id) => DS.units.find((u) => u.id === id);
const dvUnitsAt = (p) => DS.units.filter((u) => u.p === p);
const dvPower = (u) => u.n * dvCS(u.o).q * (0.3 + 0.7 * u.mor);

/* ordunun başlangıç dağılımı: başkent ve sınır bölgeleri (savaşta: düşmana bakan sınır) */
function dvSpawnArmy(c, totalK, front) {
  const prov = dvOwned(c).filter((p) => dvCtl(p) === c);
  if (!prov.length || totalK <= 0) return [];
  const nU = clamp(Math.round(totalK / 40), 1, c === DS.me ? 10 : 8), per = totalK / nU;
  const faces = (q) => { const o = dvCtl(q); return o !== c && !dvAllied(c, o) && (!front || front.has(o) || front.has(dvOwner(q))); };
  let border = prov.filter((p) => DVK.L[p].some(faces));
  if (!border.length) border = prov.filter((p) => DVK.SL[p].some(faces));
  border.sort((p, q) => DVK.V[q] - DVK.V[p]);
  const cap = prov.includes(DVK.capOf[c]) ? DVK.capOf[c] : prov.slice().sort((p, q) => DVK.V[q] - DVK.V[p])[0];
  const spots = [];
  const capShare = front ? 1 : 2;
  for (let i = 0; i < Math.min(capShare, nU); i++) spots.push(cap);
  for (let i = 0; spots.length < nU; i++) spots.push(border.length ? border[i % border.length] : cap);
  return spots.map((p) => dvMkUnit(c, p, per));
}

/* ---------- yol ---------- */
function dvStepDays(c, p, q, sea) {
  const km = dvDist(p, q) * 38.6;
  let d = (km / 46) * dvTer(q).mv * (sea ? 2.2 : 1);
  if (dvHas(q, "yol") && dvAllied(c, dvCtl(q))) d *= 0.75;
  return Math.max(1, Math.round(d));
}
/* küçük ikili yığın */
function dvHeap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(k, v) { a.push([k, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } },
    pop() { const t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { const x = 2 * i + 1, y = x + 1; let m = i; if (x < a.length && a[x][0] < a[m][0]) m = x; if (y < a.length && a[y][0] < a[m][0]) m = y; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return t; },
  };
}
/* c ülkesinin birliği için p'den erişilebilen bölgeler: gün cinsinden uzaklık ve önceki adım */
function dvReach(c, p0, maxD = 1e9, dst = -1) {
  const dist = new Map([[p0, 0]]), prev = new Map(), H = dvHeap();
  H.push(0, p0);
  while (H.size) {
    const [d, p] = H.pop();
    if (d > (dist.get(p) ?? Infinity)) continue;
    if (p === dst) break;
    const step = (q, sea) => {
      if (!dvPass(c, q)) return;
      const nd = d + dvStepDays(c, p, q, sea);
      if (nd > maxD || nd >= (dist.get(q) ?? Infinity)) return;
      dist.set(q, nd); prev.set(q, p); H.push(nd, q);
    };
    for (const q of DVK.L[p]) step(q, false);
    for (const q of DVK.SL[p]) step(q, true);
  }
  return { dist, prev };
}
function dvPathTo(c, p0, dst) {
  if (p0 === dst) return [];
  const { dist, prev } = dvReach(c, p0, 1e9, dst);
  if (!dist.has(dst)) return null;
  const path = [];
  for (let q = dst; q !== p0; q = prev.get(q)) path.unshift(q);
  return path;
}
const dvIsSea = (p, q) => !DVK.L[p].includes(q);
function dvOrder(u, dst, quiet) {
  if (u.rt > 0) return { ok: false, msg: "Birlik geri çekiliyor; birkaç gün toparlanması gerek." };
  const path = dvPathTo(u.o, u.p, dst);
  if (!path) return { ok: false, msg: "Oraya yol yok: yalnız kendi topraklarında ve savaştığın ülkelerde yürünebilir." };
  u.path = path; u.t = 0;
  u.need = path.length ? dvStepDays(u.o, u.p, path[0], dvIsSea(u.p, path[0])) : 0;
  const days = path.reduce((t, q, i) => t + dvStepDays(u.o, i ? path[i - 1] : u.p, q, dvIsSea(i ? path[i - 1] : u.p, q)), 0);
  return { ok: true, days, msg: quiet ? "" : `${u.nm} yola çıktı: ${dvPName(dst)} (${days} gün).` };
}
function dvEtaDays(u) {
  if (!u.path.length) return 0;
  let d = Math.max(0, u.need - u.t);
  for (let i = 1; i < u.path.length; i++) d += dvStepDays(u.o, u.path[i - 1], u.path[i], dvIsSea(u.path[i - 1], u.path[i]));
  return d;
}

/* ---------- ikmal ---------- */
function dvSupply(u) {
  const k = dvCtl(u.p);
  if (dvAllied(u.o, k)) return 1;
  if (DVK.L[u.p].some((q) => dvAllied(u.o, dvCtl(q)))) return 0.8;
  return 0.55;
}
const dvEngaged = (u) => DS.units.some((v) => v.p === u.p && dvAtWar(u.o, v.o));

/* ---------- günlük ordu ---------- */
DV.bat = {}; // süren muharebeler (yalnız oturum içi): il → {a, b, la, lb, d}
function dvDayArmy() {
  const me = DS.me;
  // eğitimdeki tümenler
  for (let i = (DS.rec || []).length - 1; i >= 0; i--) {
    const r = DS.rec[i];
    if (--r.d > 0) continue;
    DS.rec.splice(i, 1);
    const p = dvOwner(r.p) === me && dvCtl(r.p) === me ? r.p : dvOwned(me).find((q) => dvCtl(q) === me);
    if (p === undefined) continue;
    const u = dvMkUnit(me, p, r.n, r.nm);
    dvNews(`${u.nm} eğitimini tamamladı: ${dvPName(p)}.`, "ordu", me);
    if (typeof dvToast === "function") dvToast(`Yeni birlik hazır: ${u.nm}`, "ok");
  }
  // yürüyüş
  for (const u of DS.units) {
    if (u.rt > 0) u.rt--;
    if (!u.path.length) continue;
    const next = u.path[0];
    if (!dvPass(u.o, next)) { u.path = []; continue; }
    // muharebedeyken yürüyen birlik çekilir; moral kaybeder
    if (dvEngaged(u) && u.t === 0) u.mor = Math.max(0.05, u.mor - 0.08);
    if (++u.t < u.need) continue;
    u.p = u.path.shift(); u.t = 0;
    u.need = u.path.length ? dvStepDays(u.o, u.p, u.path[0], dvIsSea(u.p, u.path[0])) : 0;
    if (dvEngaged(u)) u.path = [];
  }
  // muharebeler
  const at = new Map();
  for (const u of DS.units) { let L = at.get(u.p); if (!L) at.set(u.p, (L = [])); L.push(u); }
  for (const [p, L] of at) if (L.length > 1 && L.some((u) => dvAtWar(L[0].o, u.o))) dvBattle(p, L);
  for (const p in DV.bat) if (!at.has(+p) || !(at.get(+p) || []).some((u) => dvAtWar(at.get(+p)[0].o, u.o))) dvBattleEnd(+p);
  // işgal
  const sieging = new Set();
  for (const [p, L] of at) {
    const live = L.filter((u) => u.n > 0.2 && !u.path.length);
    if (!live.length) continue;
    const c = live[0].o, k = dvCtl(p);
    if (!dvAtWar(c, k)) continue;
    if (L.some((u) => dvAtWar(c, u.o))) continue;
    const side = live.filter((u) => dvAllied(u.o, c)), n = side.reduce((t, u) => t + u.n, 0);
    const need = (4 + dvDevNow(p) / 12) * (dvHas(p, "kale") ? 2 : 1) * (DVK.t[p] === "d" ? 1.3 : 1) * clamp(14 / Math.max(1, n), 0.5, 2);
    const s = DS.sg[p] && DS.sg[p].c === c ? DS.sg[p] : (DS.sg[p] = { c, d: 0, n: +need.toFixed(1) });
    s.n = +need.toFixed(1); s.d++;
    sieging.add(p);
    if (s.d >= s.n) dvOccupy(p, c);
  }
  for (const k in DS.sg) if (!sieging.has(+k)) delete DS.sg[k];
  // ikmal, yıpranma, takviye, moral
  for (const u of DS.units) {
    const sup = dvSupply(u), eng = dvEngaged(u);
    const att = (1 - sup) * 0.004 + (sup < 1 ? dvTer(u.p).att : 0);
    if (att > 0) { const l = u.n * att; u.n -= l; dvLoss(u, l); }
    if (!eng) {
      u.mor = Math.min(u.o === me && DS.money < 0 ? 0.7 : 1, u.mor + 0.03 * sup);
      if (sup === 1 && u.n < u.m && !u.path.length) {
        const pool = u.o === me ? DS.mp : (DS.ai[u.o] || {}).mp || 0, add = Math.min(u.m - u.n, u.m * 0.015, pool);
        if (add > 0) { u.n += add; if (u.o === me) DS.mp -= add; else DS.ai[u.o].mp -= add; }
      }
    }
  }
  for (let i = DS.units.length - 1; i >= 0; i--) if (DS.units[i].n < 0.15) { const u = DS.units[i]; DS.units.splice(i, 1); if (u.o === me) { dvNews(`${u.nm} dağıldı.`, "ordu", me); if (DV.selU === u.id) DV.selU = null; } }
  // yapay zekâ iki günde bir
  if (S.day % 2 === 0) for (const c of dvAIAtWar()) dvAIThink(c);
}
function dvLoss(u, l) {
  if (u.o === DS.me) DS.loss += l;
  for (const w of dvWarsOf(u.o)) { w.l = w.l || {}; w.l[u.o] = +((w.l[u.o] || 0) + l).toFixed(2); }
}

/* ---------- muharebe ---------- */
function dvBattle(p, L) {
  const c0 = L[0].o;
  const A = L.filter((u) => dvAllied(u.o, c0)), B = L.filter((u) => dvAtWar(u.o, c0));
  if (!B.length) return;
  const k = dvCtl(p), defA = A.some((u) => dvAllied(u.o, k)), defB = !defA && B.some((u) => dvAllied(u.o, k));
  const sup = (u) => dvSupply(u);
  const pw = (X) => X.reduce((t, u) => t + dvPower(u) * sup(u), 0);
  const dm = dvTer(p).def * (dvHas(p, "kale") ? 1.4 : 1);
  let pa = pw(A), pb = pw(B);
  if (defA) pa *= dm; else if (defB) pb *= dm;
  const rnd = () => 0.85 + Math.random() * 0.3;
  const la = pb * 0.02 * rnd() * (pb > pa * 2.5 ? 1.35 : 1), lb = pa * 0.02 * rnd() * (pa > pb * 2.5 ? 1.35 : 1);
  const hit = (X, loss) => {
    const tot = X.reduce((t, u) => t + u.n, 0) || 1;
    for (const u of X) { const l = Math.min(u.n, (loss * u.n) / tot); u.n -= l; u.mor = Math.max(0, u.mor - (l / Math.max(0.5, u.n + l)) * 2.6 - 0.012); dvLoss(u, l); }
  };
  hit(A, la); hit(B, lb);
  const bt = DV.bat[p] || (DV.bat[p] = { a: c0, b: B[0].o, la: 0, lb: 0, d: 0, na: A.reduce((t, u) => t + u.n, 0) + la, nb: B.reduce((t, u) => t + u.n, 0) + lb });
  bt.la += la; bt.lb += lb; bt.d++;
  // dağılan ya da morali çöken birlik çekilir
  for (const u of L) if (u.mor < 0.15 || u.n < 0.3) dvRetreat(u);
  const leftA = L.filter((u) => u.p === p && dvAllied(u.o, c0) && u.n >= 0.15), leftB = L.filter((u) => u.p === p && dvAtWar(u.o, c0) && u.n >= 0.15);
  if (!leftA.length || !leftB.length) dvBattleEnd(p, leftA.length ? c0 : bt.b);
}
function dvBattleEnd(p, win) {
  const bt = DV.bat[p]; if (!bt) return;
  delete DV.bat[p];
  if (!win || bt.d < 1) return;
  const lose = win === bt.a ? bt.b : bt.a, wl = win === bt.a ? bt.la : bt.lb, ll = win === bt.a ? bt.lb : bt.la;
  // savaş skoru: kazanan tarafa, düşman kaybıyla orantılı
  for (const w of DS.wars) {
    const sa = w.a.some((x) => dvAllied(x, win)) && w.d.some((x) => dvAllied(x, lose)), sd = w.d.some((x) => dvAllied(x, win)) && w.a.some((x) => dvAllied(x, lose));
    if (!sa && !sd) continue;
    const pts = clamp(1 + (ll / Math.max(8, bt.na + bt.nb)) * 30, 1, 7);
    w.bs = clamp((w.bs || 0) + (sa ? pts : -pts), -25, 25);
    w.btl = (w.btl || 0) + 1;
  }
  const meWin = dvAllied(win, DS.me), meIn = meWin || dvAllied(lose, DS.me);
  if (!meIn) return;
  if (meWin) DS.stats.won++; else DS.stats.lost++;
  const men = (k) => (k < 1 ? fmtInt(Math.max(0, Math.round(k * 1000))) : dvK(k));
  const txt = `${dvPName(p)} muharebesi: ${meWin ? `${dvGovName(lose)} birlikleri geri çekildi` : `birliklerimiz geri çekildi`}. Kayıplar: bizim ${men(meWin ? wl : ll)}, karşı taraf ${men(meWin ? ll : wl)} asker.`;
  // küçük çatışmalar haber akışını doldurmaz
  if (wl + ll >= 1.5 || !meWin) dvNews(txt, "savas", meWin ? lose : win);
  if (typeof dvToast === "function") dvToast(meWin ? `Muharebe kazanıldı: ${dvPName(p)}` : `Muharebe kaybedildi: ${dvPName(p)}`, meWin ? "ok" : "bad");
  if (typeof dvFx === "function") dvFx("battle", p, meWin);
}
function dvRetreat(u) {
  const ok = (q) => dvPass(u.o, q) && !DS.units.some((v) => v.p === q && dvAtWar(u.o, v.o));
  const own = DVK.L[u.p].filter((q) => ok(q) && dvAllied(u.o, dvCtl(q)));
  const any = DVK.L[u.p].concat(DVK.SL[u.p]).filter(ok);
  const pick = (own.length ? own : any).sort((p, q) => dvSupplyAt(u.o, q) - dvSupplyAt(u.o, p) || DVK.V[q] - DVK.V[p])[0];
  if (pick === undefined || u.n < 0.3) {
    if (u.o === DS.me) dvNews(`${u.nm} çekilecek yer bulamadı ve dağıldı.`, "ordu", DS.me);
    u.n = 0; return;
  }
  u.p = pick; u.path = []; u.t = 0; u.rt = 4; u.mor = Math.max(u.mor, 0.1);
}
function dvSupplyAt(c, q) { return dvAllied(c, dvCtl(q)) ? 2 : DVK.L[q].some((r) => dvAllied(c, dvCtl(r))) ? 1 : 0; }

/* ---------- işgal ---------- */
function dvOccupy(p, c) {
  const o = dvOwner(p), prevCtl = dvCtl(p);
  const nc = dvAllied(o, c) ? o : c;
  dvSetCtl(p, nc);
  const meGain = dvAllied(nc, DS.me), meLose = dvAllied(prevCtl, DS.me) && !meGain;
  const cap = DVK.capOf[o] === p;
  if (meGain) {
    dvNews(o === DS.me ? `${dvPName(p)} yeniden denetimimizde.` : `${dvPName(p)} (${dvCName(o)}) denetimimize geçti.${cap ? " Başkent düştü." : ""}`, "savas", o);
    if (typeof dvToast === "function") dvToast(o === DS.me ? `Geri alındı: ${dvPName(p)}` : `Denetime alındı: ${dvPName(p)}`, "ok");
  } else if (meLose) {
    dvNews(`${dvPName(p)} ${dvGovName(nc)} denetimine geçti.${cap && o === DS.me ? " Başkentimiz düştü!" : ""}`, "savas", nc);
    if (typeof dvToast === "function") dvToast(`Kaybedildi: ${dvPName(p)}`, "bad");
  }
  if (typeof dvFx === "function") dvFx("occupy", p, meGain);
}

/* ---------- asker toplama, bölme, birleştirme ---------- */
function dvRecruitSpots() { return dvOwned(DS.me).filter((p) => dvCtl(p) === DS.me && (dvHas(p, "kisla") || p === DVK.capOf[DS.me])); }
const dvRecCost = () => DV_DIV * DS.uc * 10;
function dvRecruit(p) {
  if (dvOwner(p) !== DS.me || dvCtl(p) !== DS.me) return { ok: false, msg: "Bölge senin denetiminde değil." };
  if (!dvHas(p, "kisla") && p !== DVK.capOf[DS.me]) return { ok: false, msg: "Asker yalnız başkentte ve kışlası olan bölgelerde toplanır." };
  if (DS.mp < DV_DIV) return { ok: false, msg: "İnsan gücü yetmiyor." };
  const c = dvRecCost();
  if (DS.money < c) return { ok: false, msg: "Hazinede yeterli para yok." };
  DS.money = +(DS.money - c).toFixed(4); DS.mp -= DV_DIV;
  DS.rec = DS.rec || [];
  DS.rec.push({ p, n: DV_DIV, d: DV_TRAIN, nm: dvUnitName(DS.me).replace("Kolordu", "Tümen") });
  return { ok: true, msg: `${dvPName(p)}: ${DV_DIV} bin kişilik tümen eğitime başladı (${DV_TRAIN} gün).` };
}
function dvSplit(u) {
  if (u.n < 4) return { ok: false, msg: "Bölünemeyecek kadar küçük." };
  if (dvEngaged(u)) return { ok: false, msg: "Muharebedeyken bölünemez." };
  const h = u.n / 2;
  u.n = +h.toFixed(2); u.m = +(u.m / 2).toFixed(2);
  const v = dvMkUnit(u.o, u.p, h); v.m = u.m; v.mor = u.mor;
  return { ok: true, msg: `${u.nm} ikiye bölündü.`, u: v };
}
function dvMerge(u) {
  const others = DS.units.filter((v) => v !== u && v.o === u.o && v.p === u.p && !v.path.length);
  if (!others.length) return { ok: false, msg: "Aynı bölgede birleşecek başka birlik yok." };
  for (const v of others) { u.mor = (u.mor * u.n + v.mor * v.n) / (u.n + v.n); u.n += v.n; u.m += v.m; DS.units.splice(DS.units.indexOf(v), 1); }
  u.path = [];
  return { ok: true, msg: `${others.length + 1} birlik ${u.nm} altında birleşti.` };
}
function dvDisband(u) {
  if (dvEngaged(u)) return { ok: false, msg: "Muharebedeyken terhis edilemez." };
  DS.mp = Math.min(dvMpMax(), DS.mp + u.n * 0.8);
  DS.units.splice(DS.units.indexOf(u), 1);
  return { ok: true, msg: `${u.nm} terhis edildi; askerlerin çoğu yedeğe döndü.` };
}

/* ---------- yapay zekâ ---------- */
/* savaştaki yapay zekâ ülkeleri; oyuncu başkomutan değilse Türkiye'yi de hükümet yönetir */
function dvAIAtWar() { const gov = !dvCmd(), s = new Set(); for (const w of DS.wars) for (const c of w.a.concat(w.d)) if (c !== DS.me || gov) s.add(c); return [...s]; }
function dvAIThink(c) {
  const en = dvEnemies(c); if (!en.size) return;
  const my = DS.units.filter((u) => u.o === c), foe = DS.units.filter((u) => en.has(u.o) || [...en].some((e) => dvAllied(e, u.o) && dvAtWar(c, u.o)));
  if (!my.length) return;
  const sum = (X) => X.reduce((t, u) => t + dvPower(u), 0);
  const aggressive = sum(my) > sum(foe) * 1.25;
  const foeAt = new Map(); for (const u of foe) foeAt.set(u.p, (foeAt.get(u.p) || 0) + dvPower(u));
  const goal = new Map(); for (const u of my) if (u.path.length) { const g = u.path[u.path.length - 1]; goal.set(g, (goal.get(g) || 0) + 1); }
  const vAvg = dvValOf(c) / Math.max(1, dvOwned(c).length);
  for (const u of my) {
    if (u.rt > 0 || dvEngaged(u)) continue;
    if (u.path.length && Math.random() < 0.75) continue;
    const { dist, prev } = dvReach(c, u.p, 45);
    const myP = dvPower(u), cand = [];
    for (const [p, d] of dist) {
      let s = -d * 0.7;
      const fp = foeAt.get(p) || 0;
      if (fp) {
        // savunan taraf arazi ve tahkimattan yararlanır
        const tm = dvTer(p).def * (dvHas(p, "kale") ? 1.4 : 1), dm = dvAllied(c, dvCtl(p)) ? tm : 1 / tm;
        const r = (myP * dm) / fp;
        s += r > 1.15 ? 38 + Math.min(20, r * 6) : -90;
      } else if (dvOwner(p) === c && dvCtl(p) !== c) s += 30 + (DVK.V[p] / vAvg) * 4;
      else if (aggressive && en.has(dvCtl(p))) s += 16 + Math.min(12, (DVK.V[p] / vAvg) * 3);
      else if (dvCtl(p) === c && DVK.L[p].some((q) => foeAt.has(q))) s += 12;
      else if (p === DVK.capOf[c] && dvCtl(p) === c && foe.length) s += 6;
      if (p === u.p) s += 3;
      s -= (goal.get(p) || 0) * 10;
      cand.push([p, s]);
    }
    // en iyi hedeflerden, yolu güçlü bir düşman birliğinin üstünden geçmeyen ilki seçilir
    cand.sort((a, b) => b[1] - a[1]);
    let best = u.p, path = [];
    for (const [p] of cand.slice(0, 8)) {
      if (p === u.p) break;
      const pt = []; for (let q = p; q !== u.p; q = prev.get(q)) pt.unshift(q);
      if (pt.slice(0, -1).some((q) => (foeAt.get(q) || 0) > myP * 0.6)) continue;
      best = p; path = pt; break;
    }
    if (best === u.p) { u.path = []; continue; }
    u.path = path; u.t = 0; u.need = dvStepDays(c, u.p, path[0], dvIsSea(u.p, path[0]));
    goal.set(best, (goal.get(best) || 0) + 1);
  }
}
/* yapay zekâ ülkesi savaşta her ay takviye toplar */
function dvAIMonth(c) {
  const A = DS.ai[c]; if (!A || !dvAlive(c)) return;
  A.mp = Math.min(A.mx || 0, (A.mp || 0) + (dvPopOf(c) / 1e6) * 0.1);
  if (!dvEnemies(c).size) return;
  const have = DS.units.filter((u) => u.o === c).reduce((t, u) => t + u.n, 0);
  if (A.mp < 8 || have > (A.mil || 10) * 1.3) return;
  const safe = dvOwned(c).filter((p) => dvCtl(p) === c && !DS.units.some((u) => u.p === p && dvAtWar(c, u.o)));
  if (!safe.length) return;
  const p = safe.includes(DVK.capOf[c]) ? DVK.capOf[c] : safe.sort((x, y) => DVK.V[y] - DVK.V[x])[0];
  const n = Math.min(A.mp, Math.max(10, (A.mil || 10) * 0.15));
  A.mp -= n;
  dvMkUnit(c, p, n);
}
