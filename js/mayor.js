/* SANDIK — belediye başkanları: kişiler, yerel seçim öncesi aday belirleme, başkanların kendi yönetimi */

const MAYOR_TYPES = {
  teknokrat: { name: "Teknokrat", desc: "Bütçeyi iyi yönetir, altyapı ve ulaşıma önem verir.", st: { yon: [7, 9], hlk: [3, 6], dur: [6, 9], sad: [4, 7], hir: [2, 5] }, vote: 0, likes: ["altyapi", "ulasim", "akilli"] },
  yerel: { name: "Sevilen yerel isim", desc: "İlde herkes tanır ve sever; oy getirir.", st: { yon: [4, 7], hlk: [7, 10], dur: [4, 8], sad: [3, 7], hir: [4, 8] }, vote: 0.05, likes: ["park", "kres", "konut"] },
  sadik: { name: "Parti sadığı", desc: "Partinin çizgisinden çıkmaz, sorun çıkarmaz.", st: { yon: [4, 7], hlk: [4, 7], dur: [6, 9], sad: [8, 10], hir: [1, 4] }, vote: 0, likes: [] },
  genc: { name: "Genç aktivist", desc: "Gençlerde ve büyük şehirlerde heyecan yaratır; tecrübesi az.", st: { yon: [3, 6], hlk: [6, 9], dur: [7, 10], sad: [5, 8], hir: [6, 9] }, vote: 0.02, likes: ["kultur", "spor", "akilli"] },
  isinsani: { name: "İş insanı", desc: "Kaynak bulur, kasayı büyütür; dürüstlüğü tartışmalı.", st: { yon: [6, 9], hlk: [4, 7], dur: [2, 6], sad: [3, 6], hir: [5, 8] }, vote: 0.01, likes: ["konut", "ulasim"] },
};
const MAYOR_STATS = [["yon", "Yönetim"], ["hlk", "Halkla ilişkiler"], ["dur", "Dürüstlük"], ["sad", "Sadakat"], ["hir", "Hırs"]];
const MUN_DOCS = [
  { id: "serbest", name: "Başkanlara bırak", desc: "Her başkan kendi tarzına ve iline göre karar verir." },
  { id: "sosyal", name: "Sosyal belediyecilik", desc: "Memnuniyet önce; kasa izin verdikçe." },
  { id: "altyapi", name: "Altyapı", desc: "Yol, su, ulaşım: kalkınma önce." },
  { id: "kultur", name: "Kültür ve yeşil", desc: "Park, festival, gençlik." },
  { id: "tasarruf", name: "Tasarruf", desc: "Kasa dolsun, büyük projelere para birikin." },
];
const NOM_MONTHS = 8, DIR_MONTHS = 6;
const mayorType = (M) => MAYOR_TYPES[M.type] || MAYOR_TYPES.sadik;
const munIncome = (id) => TLB(0.25 + (PROVS[id].pop / 1000) * 1.0);
/* başkanın yönetim etkisi ve belediyenin bu ayki geliri */
const munEff = (M) => (M ? 0.9 + M.st.yon * 0.02 + (M.type === "isinsani" ? 0.05 : 0) : 1);
const munMonthly = (id) => munIncome(id) * munPol(S.prov[id]).bud * munEff(S.prov[id].may);
const myMuns = () => PLATES.filter((id) => S.prov[id].mayor === "p").sort((a, b) => PROVS[b].pop - PROVS[a].pop);
const munBusy = (id) => S.prov[id].builds.some((b) => b.by === "p" && PROJECTS.find((p) => p.id === b.k).tier === "bel");
const dirActive = (ps) => !!(ps.dir && S.turn < ps.dir.until);
const nomOpen = () => { const m = monthsTo(S.nextLocal); return m >= 0 && m <= NOM_MONTHS; };

function makeMayor(id, type, q = "orta") {
  const T = MAYOR_TYPES[type] || MAYOR_TYPES.sadik;
  const g = rngNext(S) < (type === "genc" ? 0.5 : 0.36) ? "k" : "e";
  const age = type === "genc" ? rndInt(S, 28, 36) : rndInt(S, 40, 64);
  const look = randomLook(g, () => rngNext(S));
  look.age = age; look.tie = PL().color;
  const st = {};
  for (const [k] of MAYOR_STATS) { const [a, b] = T.st[k]; st[k] = clamp(rndInt(S, a, b) + (q === "iyi" && k !== "hir" ? 1 : q === "zayif" && k !== "hir" ? -1 : 0), 1, 10); }
  S.mUid = (S.mUid || 0) + 1;
  return { uid: S.mUid, name: personName(g), g, age, look, type, st, home: id, since: null, manual: false, terms: 0 };
}
/* teşkilatın önereceği aday tipi: ilin yapısına göre */
function suggestType(id) {
  const st = PROVS[id], r = rngNext(S);
  if (st.metro) return r < 0.4 ? "teknokrat" : r < 0.75 ? "yerel" : r < 0.88 ? "genc" : "isinsani";
  if (st.tags.includes("U")) return r < 0.4 ? "genc" : r < 0.7 ? "yerel" : "teknokrat";
  return r < 0.45 ? "yerel" : r < 0.75 ? "sadik" : r < 0.9 ? "teknokrat" : "isinsani";
}
function defaultCand(id) {
  const ps = S.prov[id];
  if (ps.candPre) { const c = ps.candPre; ps.candPre = null; return c; }
  if (ps.mayor === "p" && ps.may) { // görevdeki başkan yeniden aday; karnesi zayıfsa teşkilat başka isim önerir
    if (karne(id).g > 2) return ps.may;
    addNews(`${PROVS[id].name} teşkilatı, karnesi zayıf olan ${ek(ps.may.name, "in")} yerine yeni aday önerdi.`, "secim", id);
  }
  return makeMayor(id, suggestType(id), ps.off >= 3 ? "iyi" : ps.off <= 1 ? "zayif" : "orta");
}
/* adayın o ildeki oy etkisi (çarpan) */
function candVote(c, id) {
  const T = mayorType(c), st = PROVS[id];
  let v = 1 + T.vote + (c.st.hlk - 5) * 0.015;
  if (c.type === "genc" && (st.metro || st.tags.includes("U"))) v += 0.04;
  const ps = S.prov[id];
  if (c.since && ps.mayor === "p" && ps.may && ps.may.uid === c.uid) v += 0.01 + (karne(id).score - 55) / 900; // görevdeki başkan: karnesine göre
  return clamp(v, 0.88, 1.3);
}
const fmtVote = (v) => { const p = Math.round((v - 1) * 100); return (p >= 0 ? "+%" : "−%") + Math.abs(p); };

/* eski kayıtlar ve yeni oyun için alanları kur (idempotent) */
function ensureMayors() {
  if (!S) return;
  if (!S.munDoc) S.munDoc = "serbest";
  if (!S.munLog) S.munLog = [];
  let fixed = 0;
  for (const id of PLATES) {
    const ps = S.prov[id];
    if (ps.mayor === "p" && !ps.may) {
      ps.may = makeMayor(id, suggestType(id));
      if (ps.mName) ps.may.name = ps.mName;
      ps.may.since = { y: S.date.y, m: S.date.m }; ps.may.terms = 1;
      ps.mName = ps.may.name; fixed++;
    }
    if (ps.mayor !== "p" && ps.may) ps.may = null;
  }
  if (fixed && S.turn > 0 && !S.mayNote) { S.mayNote = 1; addNews(`Belediyelerimizi artık başkanlar yönetiyor. İstediğin belediyede "Elle yönet" seçeneğiyle kontrolü alabilirsin.`, "parti"); }
}

/* her ay: aday belirleme ve başkanların kararları */
function mayorTurn() {
  ensureMayors();
  mayorPromises();
  if (nomOpen()) {
    let n = 0;
    for (const id of PLATES) { const ps = S.prov[id]; if (ps.off > 0 && !ps.cand) { ps.cand = defaultCand(id); n++; } }
    if (n && S.nomFor !== S.nextLocal.y) {
      S.nomFor = S.nextLocal.y;
      S.chain.push({ at: S.turn, id: "aday_belirleme", d: { n: candCount() } });
    } else if (n) addNews(`${n} ilde teşkilatlar yerel seçim adayını önerdi.`, "secim");
  }
}
const candCount = () => PLATES.filter((id) => S.prov[id].cand).length;
function munLog(id, k, v) { (S.munLog = S.munLog || []).unshift({ t: S.turn, id, k, v }); if (S.munLog.length > 160) S.munLog.length = 160; }

/* başkanın aylık etkisi ve kararları (gov.js govTurn içinden) */
function mayorMonth(id) {
  const ps = S.prov[id], M = ps.may;
  if (!M) return { eff: 1, hap: 0 };
  if (!M.manual) mayorDecide(id);
  return { eff: munEff(M), hap: (M.st.hlk - 5) * 0.06 };
}
function mayorPolicy(id) {
  const ps = S.prov[id], M = ps.may, inc = munIncome(id), doc = S.munDoc || "serbest";
  if (dirActive(ps)) return ps.dir.pol;
  if (doc !== "serbest") {
    if (doc === "sosyal" && ps.bud < inc) return "dengeli";
    if (doc === "tasarruf" && ps.hap < 40) return "dengeli";
    return doc;
  }
  if (ps.hap < 42) return ps.bud > inc * 2 ? "sosyal" : "dengeli";
  switch (M.type) {
    case "teknokrat": return ps.dev < 70 ? "altyapi" : "dengeli";
    case "yerel": return ps.bud > inc * 2 ? "sosyal" : "dengeli";
    case "genc": return "kultur";
    case "isinsani": return ps.bud < inc * 3 ? "tasarruf" : "altyapi";
    default: return PL().issues.some((k) => k === "cevre" || k === "genclik") ? "kultur" : "dengeli";
  }
}
function mayorProject(id) {
  const ps = S.prov[id], M = ps.may, T = mayorType(M), st = PROVS[id];
  const reserve = 0.6 + M.st.yon * 0.03;
  let best = null, bs = 0;
  for (const pr of PROJECTS) {
    if (pr.tier !== "bel" || !projectAvailable(pr, id).ok) continue;
    const c = projectCost(pr, id);
    if (c > ps.bud * reserve) continue;
    let s = ((pr.hap || 0) + pr.lg * 40) / c;
    if (st.issues.includes(pr.issue)) s *= 2;
    if (T.likes.includes(pr.id)) s *= 1.4;
    if (M.type === "sadik" && PL().issues.includes(pr.issue)) s *= 1.4;
    s *= rnd(S, 0.8, 1.2);
    if (s > bs) { bs = s; best = pr; }
  }
  return best;
}
function mayorDecide(id) {
  const ps = S.prov[id], M = ps.may, inc = munIncome(id);
  if (ps.dir && !dirActive(ps)) { ps.dir = null; munLog(id, "dirEnd", ""); }
  // sosyal talimat boş kasayla sürdürülemez
  if (dirActive(ps) && ps.dir.pol === "sosyal" && ps.bud < inc * 0.3) { ps.dir = null; munLog(id, "dirEnd", "kasa"); addNews(`${PROVS[id].name} Belediyesi'nin kasası boşaldı; sosyal belediyecilik talimatı askıya alındı.`, "uyari", id); }
  const crisis = ps.hap < 40 || ps.bud < inc * 0.4;
  if (crisis || (S.turn + id) % 3 === 0) {
    const want = mayorPolicy(id);
    if (want !== (ps.pol || "dengeli")) { ps.pol = want; munLog(id, "pol", want); }
  }
  if (!munBusy(id) && rngNext(S) < 0.3 + M.st.yon * 0.05) {
    const pr = mayorProject(id);
    if (pr && actProject(id, pr.id).ok) munLog(id, "proj", pr.id);
  }
}
/* seçim sonrası: kazanılan illere adayları başkan yap */
function installMayors(winners) {
  for (const id of PLATES) {
    const ps = S.prov[id];
    if (winners[id] === "p") {
      const c = ps.cand || defaultCand(id);
      const term = { hap0: Math.round(ps.hap), dev0: ps.dev, done: 0, scand: 0, t0: S.turn, mp: false, vekil: false };
      if (ps.may && ps.may.uid === c.uid) { ps.may.terms++; Object.assign(ps.may, term); }
      else { ps.may = { ...c, since: { y: S.date.y, m: S.date.m }, terms: 1, manual: false, ...term }; ps.hapH = []; ps.dir = null; }
      ps.mName = ps.may.name;
    } else { ps.may = null; ps.hapH = null; ps.dir = null; }
    ps.cand = null; ps.cAlt = null;
  }
}

/* ---------- Arayüz ---------- */
const pips5 = (v) => `<span class="pips sm">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? "on" : ""}"></i>`).join("")}</span>`;
function mayorTag(M) { return `<span class="mtype t-${M.type}">${mayorType(M).name}</span>`; }
function personRow(M, id, extra = "") {
  return `<span class="mava">${renderAvatar(M.look, { crop: "head", w: 48, h: 48, bg: PL().color, img: true })}</span><div class="mp-n"><b>${esc(M.name)} ${mayorTag(M)}</b><small>${M.age} yaşında${M.since ? ` · ${M.terms}. dönem` : ""}${extra}</small></div>`;
}
function statsBlock(M) {
  return `<div class="mstats">${MAYOR_STATS.map(([k, n]) => `<div><span>${n}</span>${pips5(M.st[k])}</div>`).join("")}</div>`;
}
/* il dosyası: belediye yönetimi kartının başkan bölümü */
function mayorSectionHTML(id) {
  const ps = S.prov[id], M = ps.may;
  if (!M) return "";
  const last = (S.munLog || []).filter((x) => x.id === id).slice(0, 3);
  const dir = dirActive(ps) && !M.manual ? `<div class="dir-line">${icon("pen", 16)}<span>Talimatın: <b>${MUN_POLICIES.find((p) => p.id === ps.dir.pol).name}</b> · ${ps.dir.until - S.turn} ay kaldı</span><button class="btn small ghost" data-a="dirClear" data-id="${id}">Kaldır</button></div>` : "";
  const k = karne(id);
  return `<div class="mayor-head">${personRow(M, id, `${M.vekil ? " · başkanvekili" : ""}${M.mp ? " · milletvekili adayı" : ""}`)}</div>${statsBlock(M)}
  <button class="kn-mini" data-a="mayCard" data-id="${id}">${gradeChip(k)}<span><b>Dönem karnesi</b><small>Puan ${Math.round(k.score)}/100 · terfi, görevden alma</small></span>${icon("chev", 18)}</button>
  <div class="seg" role="group" aria-label="Yönetim"><button class="${M.manual ? "" : "on"}" data-a="mayMode" data-v="auto">Başkan yönetsin</button><button class="${M.manual ? "on" : ""}" data-a="mayMode" data-v="manual">Elle yönet</button></div>
  <p class="muted" style="font-size:14px;margin:8px 0 0">${M.manual ? "Politikayı ve belediye projelerini sen seçiyorsun. Başkanın yetenekleri gelir ve memnuniyeti yine etkiler." : `Başkan politikayı ve belediye projelerini kendisi seçiyor. Parti ilkesi: <b>${MUN_DOCS.find((d) => d.id === S.munDoc).name}</b>.`}</p>${dir}
  ${last.length ? `<div class="mlog">${last.map((x) => `<div><small>${logDate(x.t)}</small>${logLine(x)}</div>`).join("")}</div>` : ""}`;
}
/* il dosyası: aday kartı (aday belirleme döneminde) */
function candCardHTML(id) {
  const ps = S.prov[id];
  if (!nomOpen()) return "";
  if (!ps.cand) return "";
  const c = ps.cand, inc = ps.may && ps.may.uid === c.uid;
  return `<div class="card"><h3>${icon("ballot")} Belediye başkan adayı</h3><div class="mayor-head">${personRow(c, id, ` · oy etkisi <b class="${candVote(c, id) >= 1 ? "up" : "down"}">${fmtVote(candVote(c, id))}</b>`)}</div>
  <p class="muted" style="font-size:14px;margin:6px 0 10px">${inc ? "Görevdeki başkanın yeniden aday. " : ""}${mayorType(c).desc} Yerel seçim ${fmtDate(S.nextLocal.y, S.nextLocal.m)}.</p>
  <div class="row-btns"><button class="btn small" data-a="candChg" data-id="${id}">Adayı değiştir</button><button class="btn small ghost" data-a="candList">Tüm adaylar</button></div></div>`;
}
function openCandChooser(id, back) {
  const ps = S.prov[id];
  if (!ps.cand) return;
  if (!ps.cAlt) {
    const used = new Set([ps.cand.type]);
    const types = Object.keys(MAYOR_TYPES).filter((t) => !used.has(t));
    const a = pick(S, types), b = pick(S, types.filter((t) => t !== a));
    ps.cAlt = [makeMayor(id, a, ps.off >= 3 ? "iyi" : "orta"), makeMayor(id, b, "orta")];
  }
  const list = [ps.cand, ...ps.cAlt.filter((x) => x.uid !== ps.cand.uid)];
  if (ps.may && ps.may.uid !== ps.cand.uid && !list.some((x) => x.uid === ps.may.uid)) list.push(ps.may);
  openModal(`<div class="modal-hero"><div class="mi">${icon("ballot", 34)}</div><div><small>${PROVS[id].name} · yerel seçim ${fmtDate(S.nextLocal.y, S.nextLocal.m)}</small><h2>Belediye başkan adayı</h2></div></div>
  <div class="modal-body"><div class="choices">${list.map((c, i) => `<button class="choice cand-pick ${c.uid === ps.cand.uid ? "cur" : ""}" data-u="${c.uid}">${personRow(c, id, `${ps.may && ps.may.uid === c.uid ? ` · görevdeki başkan, karne <b>${karne(id).name}</b>` : ""} · oy etkisi ${fmtVote(candVote(c, id))}`)}<div class="cp-more"><small class="muted">${mayorType(c).desc}</small>${statsBlock(c)}</div>${c.uid === ps.cand.uid ? `<span class="tag-cur">Şu anki aday</span>` : ""}</button>`).join("")}</div></div>
  <div class="modal-foot"><button class="btn" data-close>${back ? "Listeye dön" : "Kapat"}</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", () => { closeModal(); if (back) back(); });
    root.querySelectorAll("[data-u]").forEach((b) => b.addEventListener("click", () => {
      const c = list.find((x) => x.uid === +b.dataset.u);
      if (c && c.uid !== ps.cand.uid) { ps.cand = c; updateSupport(); toast(`${PROVS[id].name} adayı: ${c.name}.`, "ok"); SFX.click(); saveGame(); renderAll(); }
      closeModal(); if (back) back();
    }));
  });
}
function openCandList() {
  const ids = PLATES.filter((id) => S.prov[id].cand).sort((a, b) => PROVS[b].pop - PROVS[a].pop);
  openModal(`<div class="modal-hero"><div class="mi">${icon("ballot", 34)}</div><div><small>Yerel seçim · ${fmtDate(S.nextLocal.y, S.nextLocal.m)}</small><h2>Belediye başkan adayları</h2></div></div>
  <div class="modal-body"><p class="muted" style="font-size:14.5px">Teşkilatların ${ids.length} ilde aday önerdi. Önerileri olduğu gibi bırakabilir, önemsediğin illerde adayı değiştirebilirsin. Seçimi kazandığın illerde aday başkan olur ve belediyeyi o yönetir.</p>
  <div class="cand-list">${ids.map((id) => { const c = S.prov[id].cand; return `<div class="cand-row">${personRow(c, id, ` · <b>${esc(PROVS[id].name)}</b> · ${fmtVote(candVote(c, id))}`)}<button class="btn small ghost" data-id="${id}">Değiştir</button></div>`; }).join("") || `<div class="empty">Teşkilatın olan il yok.</div>`}</div></div>
  <div class="modal-foot"><button class="btn primary" data-close>Tamam</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => openCandChooser(+b.dataset.id, openCandList)));
  });
}
function munDocHTML() {
  const cur = MUN_DOCS.find((d) => d.id === S.munDoc);
  return `<h4>Parti belediyecilik ilkesi</h4><div class="chips doc">${MUN_DOCS.map((d) => `<button class="chip ${S.munDoc === d.id ? "on" : ""}" data-a="munDoc" data-v="${d.id}">${d.name}</button>`).join("")}</div><p class="muted doc-desc">${cur.desc}</p>`;
}
function mayorClick(a, b) {
  if (a === "mayMode") { const ps = S.prov[UI.sel]; if (ps && ps.may) { ps.may.manual = b.dataset.v === "manual"; if (ps.may.manual) ps.dir = null; toast(ps.may.manual ? `${PROVS[UI.sel].name} Belediyesi'ni sen yönetiyorsun.` : `${ps.may.name} belediyeyi yönetecek.`, "ok"); SFX.click(); renderPanel(); saveGame(); } return true; }
  if (a === "munDoc") { S.munDoc = b.dataset.v; toast(`Belediyecilik ilkesi: ${MUN_DOCS.find((d) => d.id === S.munDoc).name}.`, "ok"); SFX.click(); renderPanel(); saveGame(); return true; }
  if (a === "candChg") { openCandChooser(+b.dataset.id); return true; }
  if (a === "candList") { openCandList(); return true; }
  if (a === "munFix") { const id = +b.dataset.id; toast(munFix(id, b.dataset.v), "ok"); SFX.click(); renderPanel(); renderMap(); saveGame(); return true; }
  if (a === "dirClear") { const id = +b.dataset.id; munClearDir(id); toast(`${PROVS[id].name}: talimat kaldırıldı; karar yine başkanda.`, "ok"); SFX.click(); renderPanel(); saveGame(); return true; }
  if (a === "munRep") { openMunReport(); return true; }
  if (a === "mayCard") { openMayorCard(+b.dataset.id); return true; }
  if (a === "munBulk") { openMunBulk(b.dataset.f || ""); return true; }
  return false;
}

/* ---------- Talimat, dikkat isteyenler, aylık rapor, toplu yönetim ---------- */
const POL_SHORT = { dengeli: "Dengeli", sosyal: "Sosyal", altyapi: "Altyapı", kultur: "Kültür", tasarruf: "Tasarruf" };
const FIX_LBL = { sosyal: "Sosyal politika", dengeli: "Dengeli politika", tasarruf: "Tasarruf", auto: "Başkana bırak" };
const polName = (v) => (MUN_POLICIES.find((p) => p.id === v) || MUN_POLICIES[0]).name;
const logDate = (t) => { const d = turnDate(t); return fmtDate(d.y, d.m); };
const hapCol = (h) => (h >= 55 ? "var(--up)" : h < 40 ? "var(--down)" : "var(--warn)");
const lvlOf = (al) => (al.some((a) => a.lvl === "bad") ? "bad" : al.length ? "warn" : "");

function logLine(x) {
  const M = S.prov[x.id].may, who = M ? esc(M.name.split(" ")[0]) : "Belediye";
  const prj = (v) => (PROJECTS.find((p) => p.id === v) || { name: v }).name;
  switch (x.k) {
    case "pol": return `${who} ${polName(x.v)} politikasına geçti.`;
    case "proj": return `${who} ${prj(x.v)} projesini başlattı.`;
    case "done": return `${prj(x.v)} hizmete açıldı.`;
    case "dir": return `Talimatınla ${polName(x.v)} politikasına geçildi.`;
    case "dirEnd": return x.v === "kasa" ? "Kasa boşaldığı için talimat askıya alındı." : x.v === "kaldir" ? "Talimatını kaldırdın; karar yine başkanda." : "Talimatın süresi doldu; karar yine başkanda.";
  }
  return "";
}
/* politika talimatı: başkan yönetiyorsa DIR_MONTHS ay geçerli, elle yönetimde doğrudan politika */
function munDirective(id, pol) {
  const ps = S.prov[id];
  if (!ps.may || ps.may.manual) { ps.pol = pol; ps.dir = null; return `${PROVS[id].name}: ${polName(pol)} politikası.`; }
  ps.dir = { pol, until: S.turn + DIR_MONTHS };
  ps.pol = pol;
  munLog(id, "dir", pol);
  return `${PROVS[id].name}: ${DIR_MONTHS} ay ${polName(pol)} talimatı.`;
}
function munClearDir(id) {
  const ps = S.prov[id];
  if (!ps.dir) return false;
  ps.dir = null; munLog(id, "dirEnd", "kaldir");
  if (ps.may && !ps.may.manual) { const w = mayorPolicy(id); if (w !== (ps.pol || "dengeli")) { ps.pol = w; munLog(id, "pol", w); } }
  return true;
}
function munFix(id, v) {
  const ps = S.prov[id];
  if (v === "auto") { if (ps.may) ps.may.manual = false; return `${PROVS[id].name}: ${ps.may ? ps.may.name : "başkan"} yönetimi devraldı.`; }
  return munDirective(id, v);
}

/* belediyenin dikkat isteyen durumları */
function munAlerts(id) {
  const ps = S.prov[id], out = [];
  if (ps.mayor !== "p") return out;
  const inc = munIncome(id), hap = Math.round(ps.hap), mt = monthsTo(S.nextLocal), L = leaderOf(id);
  if (mt >= 0 && mt <= 12 && L.id !== "p") out.push({ k: "secim", lvl: "bad", t: `Seçime ${mt} ay var, ilde ${party(L.id).short} önde` });
  if (ps.scand != null && S.turn - ps.scand < 6) out.push({ k: "skandal", lvl: "bad", t: "Yolsuzluk iddiası gündemde" });
  const hFix = ps.bud >= inc * 1.5 ? "sosyal" : "dengeli";
  const h3 = ps.hapH && ps.hapH.length >= 4 ? ps.hapH[ps.hapH.length - 4] - ps.hap : 0;
  if (hap < 40) out.push({ k: "hap", lvl: "bad", t: `Memnuniyet çok düşük: %${hap}`, fix: hFix });
  else if (hap < 50) out.push({ k: "hap", lvl: "warn", t: `Memnuniyet düşük: %${hap}`, fix: hFix });
  else if (h3 >= 5) out.push({ k: "dus", lvl: "warn", t: `Memnuniyet 3 ayda ${Math.round(h3)} puan düştü`, fix: hFix });
  if (ps.bud < inc * 0.5) out.push({ k: "kasa", lvl: ps.bud < inc * 0.2 ? "bad" : "warn", t: `Kasa boşalıyor: ${fmtMoney(ps.bud)}`, fix: ps.hap < 50 ? "dengeli" : "tasarruf" });
  if (ps.may && ps.may.manual && !munBusy(id) && ps.bud > inc * 3) out.push({ k: "bos", lvl: "warn", t: `Kasada ${fmtMoney(ps.bud)} duruyor, proje yok`, fix: "auto" });
  // önerilen politika zaten uygulanıyorsa düğme gösterme
  for (const a of out) if (a.fix && a.fix !== "auto" && (ps.pol || "dengeli") === a.fix) delete a.fix;
  return out;
}
const fixBtn = (id, f) => `<button class="btn small ghost" data-a="munFix" data-id="${id}" data-v="${f}">${FIX_LBL[f]}</button>`;
function munAlertsHTML(id) {
  const al = munAlerts(id);
  if (!al.length) return "";
  return `<div class="alerts">${al.map((a) => `<div class="al ${a.lvl}">${icon("info", 17)}<span>${esc(a.t)}</span>${a.fix ? fixBtn(id, a.fix) : ""}</div>`).join("")}</div>`;
}

/* ay sonu raporu (govTurn sonunda) */
function munReport() {
  const ids = myMuns(), prev = S.munRep;
  if (!ids.length) { S.munRep = null; return; }
  const h = {}, d = {};
  let hs = 0, bs = 0, inc = 0, ds = 0, dn = 0;
  for (const id of ids) {
    const ps = S.prov[id];
    h[id] = Math.round(ps.hap * 10) / 10; hs += ps.hap; bs += ps.bud; inc += munMonthly(id);
    if (prev && prev.h && prev.h[id] != null) { d[id] = Math.round((ps.hap - prev.h[id]) * 10) / 10; ds += ps.hap - prev.h[id]; dn++; }
  }
  const log = (S.munLog || []).filter((x) => x.t === S.turn);
  const cnt = (k) => log.filter((x) => x.k === k).length;
  const al = ids.map((id) => munAlerts(id)).filter((a) => a.length).length;
  const badKeys = ids.flatMap((id) => munAlerts(id).filter((a) => a.lvl === "bad").map((a) => id + ":" + a.k));
  const was = new Set(prev && prev.badKeys ? prev.badKeys : []);
  S.munRep = { t: S.turn, y: S.date.y, m: S.date.m, n: ids.length, hap: hs / ids.length, hapD: dn ? ds / dn : 0, bud: bs, inc, h, d, proj: cnt("proj"), done: cnt("done"), pol: cnt("pol") + cnt("dir"), al, badKeys, newBad: badKeys.filter((k) => !was.has(k)) };
}
/* harita: memnuniyet rengi */
function hapFill(h) {
  const lo = "#c4473f", mid = "#e8c15a", hi = "#2f9c6c";
  return h < 52 ? mix(lo, mid, clamp((h - 25) / 27, 0, 1)) : mix(mid, hi, clamp((h - 52) / 28, 0, 1));
}
/* ay sonu: başkanların işlerini tek bildirimde topla, yeni sorunları haber ver */
function munTurnToasts(autoDone) {
  const R = S.munRep;
  if (!R || R.t !== S.turn - 1) return;
  const parts = [];
  if (R.proj) parts.push(`${R.proj} proje başladı`);
  if (autoDone) parts.push(`${autoDone} proje açıldı`);
  if (parts.length) toast(`Belediyeler: ${parts.join(", ")} · memnuniyet %${Math.round(R.hap)}`, "ok");
  if (R.newBad && R.newBad.length) {
    const ids = [...new Set(R.newBad.map((k) => +k.split(":")[0]))];
    toast(`Dikkat: ${ids.slice(0, 2).map((id) => PROVS[id].name).join(", ")}${ids.length > 2 ? ` ve ${ids.length - 2} belediye daha` : ""} ilgini bekliyor.`, "bad");
  }
}
const munBadKey = () => (S.munRep && S.munRep.badKeys ? S.munRep.badKeys.join(",") : "");

function munSmall(id) {
  const ps = S.prov[id], M = ps.may;
  return `${M ? `<span>${esc(M.name)}${M.manual ? " · elle" : ""}</span>` : ""}<span>${POL_SHORT[ps.pol || "dengeli"]}${dirActive(ps) && M && !M.manual ? " (talimat)" : ""} · ${fmtMoney(ps.bud)}</span>`;
}
/* Parti sekmesi: belediyelerimiz kartı */
function munOverviewHTML() {
  const ids = myMuns();
  if (!ids.length) return "";
  const R = S.munRep, al = {};
  ids.forEach((id) => (al[id] = munAlerts(id)));
  const rows = ids.filter((id) => al[id].length).sort((a, b) => (lvlOf(al[b]) === "bad") - (lvlOf(al[a]) === "bad") || PROVS[b].pop - PROVS[a].pop);
  const hap = ids.reduce((t, id) => t + S.prov[id].hap, 0) / ids.length, bud = ids.reduce((t, id) => t + S.prov[id].bud, 0);
  let h = `<div class="card mun-card"><h3>${icon("office")} Belediyelerimiz · ${ids.length}</h3>
  <div class="kv k3 mrep"><div><div class="k">Memnuniyet</div><div class="v" style="color:${hapCol(hap)}">%${Math.round(hap)}${R && R.hapD ? ` <small class="${R.hapD >= 0 ? "up" : "down"}">${R.hapD >= 0 ? "▲" : "▼"}${nfTR1.format(Math.abs(R.hapD))}</small>` : ""}</div></div><div><div class="k">Toplam kasa</div><div class="v">${fmtMoney(bud)}</div></div><div><div class="k">Geçen ay</div><div class="v">${R ? `${R.proj} proje` : "-"}</div></div></div>
  <div class="row-btns">${R ? `<button class="btn small ghost" data-a="munRep">${icon("news", 16)} ${MONTHS[R.m]} raporu</button>` : `<span class="muted" style="font-size:13.5px">İlk rapor ay sonunda hazırlanır.</span>`}<button class="btn small ghost" data-a="munBulk">${icon("users", 16)} Toplu yönetim</button></div>
  <h4>Dikkat isteyenler${rows.length ? " · " + rows.length : ""}</h4>`;
  if (rows.length) {
    h += `<div class="al-list">${rows.slice(0, 6).map((id) => { const a = al[id], f = a.find((x) => x.fix); return `<div class="al-row ${lvlOf(a)}"><button class="al-main" data-a="sel" data-dt="belediye" data-id="${id}"><i class="lv"></i><span><b>${esc(PROVS[id].name)}</b><small>${a.map((x) => esc(x.t)).join(" · ")}</small></span></button>${f ? fixBtn(id, f.fix) : ""}</div>`; }).join("")}</div>`;
    if (rows.length > 6) h += `<button class="btn small ghost more-al" data-a="munBulk" data-f="alert">+${rows.length - 6} belediye daha</button>`;
  } else h += `<p class="muted ok-line">${icon("check", 16)} Her şey yolunda; başkanlar işini yapıyor.</p>`;
  h += munDocHTML();
  h += `<h4>Belediyeler</h4><div class="muns">${ids.map((id) => { const ps = S.prov[id], lv = lvlOf(al[id]); return `<button class="mun ${lv ? "al-" + lv : ""}" data-a="sel" data-dt="belediye" data-id="${id}"><b>${esc(PROVS[id].name)}</b><small>${munSmall(id)}</small><span class="hap" style="color:${hapCol(ps.hap)}">%${Math.round(ps.hap)}</span></button>`; }).join("")}</div></div>`;
  return h;
}

function openMunReport() {
  const R = S.munRep;
  if (!R) return;
  const log = (S.munLog || []).filter((x) => x.t === R.t);
  const ids = Object.keys(R.d).map(Number).filter((id) => S.prov[id].mayor === "p");
  const up = ids.filter((id) => R.d[id] >= 0.5).sort((a, b) => R.d[b] - R.d[a]).slice(0, 3);
  const dn = ids.filter((id) => R.d[id] <= -0.5).sort((a, b) => R.d[a] - R.d[b]).slice(0, 3);
  const mv = (id) => `<div><span>${esc(PROVS[id].name)}</span><b class="${R.d[id] >= 0 ? "up" : "down"}">${R.d[id] >= 0 ? "+" : "−"}${nfTR1.format(Math.abs(R.d[id]))}</b><small>%${Math.round(R.h[id])}</small></div>`;
  const byProv = {};
  for (const x of log) (byProv[x.id] = byProv[x.id] || []).push(x);
  openModal(`<div class="modal-hero"><div class="mi">${icon("office", 34)}</div><div><small>${fmtDate(R.y, R.m)} · ${R.n} belediye</small><h2>Aylık belediye raporu</h2></div></div>
  <div class="modal-body">
  <div class="kv k3"><div><div class="k">Memnuniyet</div><div class="v" style="color:${hapCol(R.hap)}">%${Math.round(R.hap)} <small class="${R.hapD >= 0 ? "up" : "down"}">${R.hapD >= 0 ? "▲" : "▼"}${nfTR1.format(Math.abs(R.hapD))}</small></div></div><div><div class="k">Toplam kasa</div><div class="v">${fmtMoney(R.bud)}</div></div><div><div class="k">Aylık gelir</div><div class="v">${fmtMoney(R.inc)}</div></div><div><div class="k">Başlayan proje</div><div class="v">${R.proj}</div></div><div><div class="k">Açılan proje</div><div class="v">${R.done}</div></div><div><div class="k">Dikkat isteyen</div><div class="v" style="color:${R.al ? "var(--warn)" : "var(--up)"}">${R.al}</div></div></div>
  ${up.length || dn.length ? `<div class="movers">${up.length ? `<div><h4>Memnuniyeti artanlar</h4>${up.map(mv).join("")}</div>` : ""}${dn.length ? `<div><h4>Memnuniyeti düşenler</h4>${dn.map(mv).join("")}</div>` : ""}</div>` : ""}
  <h4>Bu ay neler oldu</h4>${log.length ? `<div class="rep-log">${Object.keys(byProv).map(Number).sort((a, b) => PROVS[b].pop - PROVS[a].pop).map((id) => `<div><b>${esc(PROVS[id].name)}</b>${byProv[id].slice().reverse().map((x) => `<span>${logLine(x)}</span>`).join("")}</div>`).join("")}</div>` : `<p class="muted">Bu ay yeni karar alınmadı; belediyeler mevcut politikalarıyla çalıştı.</p>`}
  </div>
  <div class="modal-foot"><button class="btn ghost" data-bulk>Toplu yönetim</button><button class="btn primary" data-close>Tamam</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelector("[data-bulk]").addEventListener("click", () => openMunBulk(R.al ? "alert" : ""));
  });
}

function openMunBulk(pre) {
  const ids = myMuns();
  if (!ids.length) return;
  const al = {};
  ids.forEach((id) => (al[id] = munAlerts(id)));
  const want = (f) => (id) => f === "all" || (f === "alert" && al[id].length > 0) || (f === "manual" && S.prov[id].may && S.prov[id].may.manual);
  openModal(`<div class="modal-hero"><div class="mi">${icon("users", 34)}</div><div><small>${ids.length} belediye</small><h2>Toplu yönetim</h2></div></div>
  <div class="modal-body">
  <div class="chips bulk-f"><button class="chip" data-f="all">Tümü</button><button class="chip" data-f="alert">Dikkat isteyenler</button><button class="chip" data-f="manual">Elle yönetilenler</button><button class="chip" data-f="none">Hiçbiri</button></div>
  <div class="bulk-list">${ids.map((id) => `<label class="bulk-row"><input type="checkbox" data-id="${id}"${pre && want(pre)(id) ? " checked" : ""}><span class="lv ${lvlOf(al[id])}"></span><span class="bn"><b>${esc(PROVS[id].name)}</b><small>${munSmall(id)}</small></span><span class="hap" style="color:${hapCol(S.prov[id].hap)}">%${Math.round(S.prov[id].hap)}</span></label>`).join("")}</div>
  <div class="bulk-act"><h4>Seçili <span class="bulk-n">0</span> belediyeye</h4>
  <small class="muted">Politika talimatı · başkan ${DIR_MONTHS} ay bu politikayla yönetir</small>
  <div class="chips">${MUN_POLICIES.map((p) => `<button class="chip" data-pol="${p.id}">${POL_SHORT[p.id]}</button>`).join("")}<button class="chip" data-pol="clear">Talimatı kaldır</button></div>
  <small class="muted">Yönetim</small>
  <div class="chips"><button class="chip" data-m="auto">Başkanlara bırak</button><button class="chip" data-m="manual">Elle yönet</button></div></div>
  </div>
  <div class="modal-foot"><button class="btn primary" data-close>Bitti</button></div>`, (root) => {
    const boxes = [...root.querySelectorAll(".bulk-list input")];
    const selected = () => boxes.filter((b) => b.checked).map((b) => +b.dataset.id);
    const sync = () => {
      const n = selected().length;
      root.querySelector(".bulk-n").textContent = n;
      root.querySelectorAll(".bulk-act .chip").forEach((c) => c.classList.toggle("off", !n));
    };
    const refresh = () => {
      for (const b of boxes) b.closest(".bulk-row").querySelector(".bn small").innerHTML = munSmall(+b.dataset.id);
      renderPanel(); renderMap(); saveGame();
    };
    boxes.forEach((b) => b.addEventListener("change", sync));
    root.querySelectorAll(".bulk-f [data-f]").forEach((c) => c.addEventListener("click", () => { const f = c.dataset.f, w = want(f); boxes.forEach((b) => (b.checked = f !== "none" && w(+b.dataset.id))); sync(); SFX.click(); }));
    root.querySelectorAll("[data-pol]").forEach((c) => c.addEventListener("click", () => {
      const sel = selected(); if (!sel.length) return;
      if (c.dataset.pol === "clear") { const n = sel.filter((id) => munClearDir(id)).length; toast(n ? `${n} belediyede talimat kaldırıldı.` : "Seçili belediyelerde talimat yok.", n ? "ok" : ""); }
      else { sel.forEach((id) => munDirective(id, c.dataset.pol)); toast(`${sel.length} belediye: ${polName(c.dataset.pol)}${sel.some((id) => !S.prov[id].may.manual) ? ` (${DIR_MONTHS} ay talimat)` : ""}.`, "ok"); }
      SFX.click(); refresh();
    }));
    root.querySelectorAll("[data-m]").forEach((c) => c.addEventListener("click", () => {
      const sel = selected(); if (!sel.length) return;
      const man = c.dataset.m === "manual";
      sel.forEach((id) => { const ps = S.prov[id]; if (ps.may) { ps.may.manual = man; if (man) ps.dir = null; } });
      toast(man ? `${sel.length} belediyeyi artık sen yönetiyorsun.` : `${sel.length} belediyeyi başkanlar yönetecek.`, "ok");
      SFX.click(); refresh();
    }));
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    sync();
  });
}

/* ---------- Olaylar ---------- */
EVENTS.push({
  id: "aday_belirleme", chain: true, w: 0, cond: () => nomOpen() && candCount() > 0, make: () => ({}),
  view: (d) => ({ icon: "ballot", title: "Yerel seçim adayları belirlendi", text: `Yerel seçime ${monthsTo(S.nextLocal)} ay kaldı. Teşkilatların ${d.n} ilde belediye başkan adayını önerdi. Seçimi kazandığın illerde bu adaylar başkan olacak ve belediyeyi yönetecek.`,
    choices: [{ t: "Aday listesini gözden geçir", sub: "Önemsediğin illerde adayı değiştir" }, { t: "Teşkilatların önerilerini onayla", sub: "Adayları sonra il sayfasından da değiştirebilirsin" }] }),
  apply: (d, i) => { if (i === 0 && typeof UI !== "undefined") UI.after = openCandList; return i === 0 ? "Aday listesi açılıyor." : "Teşkilatların önerdiği adaylar onaylandı."; },
});

/* ---------- Karne, terfi, görevden alma ---------- */
const GRADES = ["", "Zayıf", "Geçer", "Orta", "İyi", "Pekiyi"];
const MAYOR_BG = { teknokrat: "ekonomist", yerel: "muhtar", sadik: "sendikaci", genc: "akademisyen", isinsani: "isinsani" };
/* eski kayıtlardaki başkanlarda eksik dönem alanlarını tamamla */
function mayorMeta(id) {
  const ps = S.prov[id], M = ps && ps.may;
  if (!M) return null;
  if (M.hap0 == null) M.hap0 = Math.round(ps.hap);
  if (M.dev0 == null) M.dev0 = ps.dev;
  if (M.done == null) M.done = 0;
  if (M.scand == null) M.scand = 0;
  if (M.t0 == null) M.t0 = S.turn;
  return M;
}
/* dönem karnesi: memnuniyet, gidişat, projeler, kalkınma, kasa; skandallar not kırar */
function karne(id) {
  const ps = S.prov[id], M = mayorMeta(id);
  if (!M) return null;
  const months = Math.max(1, S.turn - M.t0), inc = munIncome(id), dh = ps.hap - M.hap0, dd = ps.dev - M.dev0;
  const parts = [
    { k: "Memnuniyet", v: clamp((ps.hap - 45) / 45, 0, 1) * 40, max: 40, t: `%${Math.round(ps.hap)}` },
    { k: "Gidişat", v: (clamp(dh / 20, -1, 1) + 1) * 10, max: 20, t: `${dh >= 0 ? "+" : "−"}${Math.abs(Math.round(dh))} puan, göreve gelişten beri` },
    { k: "Projeler", v: months < 5 && !M.done ? 10 : clamp(M.done / (months / 4), 0, 1) * 20, max: 20, t: `${M.done} proje hizmete açıldı` },
    { k: "Kalkınma", v: clamp(dd / 5, 0, 1) * 10, max: 10, t: `${dd >= 0 ? "+" : "−"}${nfTR1.format(Math.abs(dd))} puan` },
    { k: "Kasa", v: ps.bud >= inc ? 10 : ps.bud >= inc * 0.3 ? 5 : 0, max: 10, t: fmtMoney(ps.bud) },
  ];
  const score = clamp(parts.reduce((t, p) => t + p.v, 0) - M.scand * 12, 0, 100);
  const g = score >= 82 ? 5 : score >= 66 ? 4 : score >= 50 ? 3 : score >= 34 ? 2 : 1;
  return { score, g, name: GRADES[g], parts, months, scand: M.scand };
}
const gradeChip = (k) => `<span class="grade g${k.g}">${k.name}</span>`;

/* başkan ayrılınca belediye meclisi başkanvekili seçer */
function mayorVacate(id) {
  const ps = S.prov[id];
  const v = makeMayor(id, "sadik");
  ps.may = { ...v, since: { y: S.date.y, m: S.date.m }, terms: 1, vekil: true, hap0: Math.round(ps.hap), dev0: ps.dev, done: 0, scand: 0, t0: S.turn };
  ps.mName = ps.may.name; ps.dir = null;
  ps.hap = clamp(ps.hap - 2, 0, 100);
  return ps.may;
}
/* başkan belediyeyle birlikte ildeki en güçlü rakip partiye geçer */
function mayorDefect(id, to) {
  const ps = S.prov[id], M = ps.may;
  to = to && party(to) && party(to).ai ? to : S.parties.filter((x) => x.ai).sort((a, b) => (ps.sh[b.id] || 0) - (ps.sh[a.id] || 0))[0].id;
  ps.mayor = to; ps.may = null; ps.mName = M.name; ps.dir = null; ps.hapH = null; ps.cand = null; ps.cAlt = null;
  ps.lg.p -= 0.12; ps.lg[to] = (ps.lg[to] || 0) + 0.06;
  gainBrand(-0.012);
  addNews(`${PROVS[id].name} Belediye Başkanı ${M.name} partimizden istifa edip ${ek(party(to).short, "a")} geçti; belediye el değiştirdi.`, "uyari", id);
  return to;
}
function promoteCadre(id, role) {
  const ps = S.prov[id], M = ps.may, R = cadreRole(role), old = S.cadres[role];
  S.cadres[role] = { name: M.name, g: M.g, look: { ...M.look }, age: M.age, role, skill: clamp(Math.round(M.st.yon * 0.6 + M.st.hlk * 0.4), 1, 10), loy: M.st.sad, amb: M.st.hir, birth: id, bg: MAYOR_BG[M.type] || "muhtar", since: S.turn, rew: -99, fromMayor: id };
  if (old && old.amb >= 7) { S.dissent = clamp(S.dissent + 6, 0, 100); addNews(`Görevden alınan ${old.name} küskün: "Belediye başkanlarına yer açmak için bizi harcadılar."`, "parti"); }
  S.dissent = Math.max(0, S.dissent - (M.st.hir >= 7 ? 6 : 2));
  const v = mayorVacate(id);
  addNews(`${M.name}, ${PROVS[id].name} Belediye Başkanlığından ayrılıp ${R.name} oldu. Belediyeye başkanvekili ${v.name} seçildi.`, "parti", id);
  return `${M.name} artık ${R.name}. ${locSuffix(PROVS[id].name)} başkanvekili ${v.name} göreve başladı.`;
}
function promoteMinister(id, mid) {
  const M = S.prov[id].may, Mi = MINISTRIES.find((x) => x.id === mid);
  appointMinister(mid, { name: M.name, g: M.g, look: { ...M.look }, from: "p", comp: clamp(Math.round(M.st.yon * 0.7 + M.st.hlk * 0.3), 1, 10), loy: M.st.sad, since: S.turn });
  const v = mayorVacate(id);
  return `${M.name} ${Mi.name} Bakanı oldu. ${locSuffix(PROVS[id].name)} başkanvekili ${v.name} göreve başladı.`;
}
function forceResign(id) {
  const ps = S.prov[id], M = ps.may;
  gainBrand(-0.004); ps.lg.p -= 0.05;
  if (M.st.hir >= 7 && M.st.sad <= 5 && chance(0.45)) { const to = mayorDefect(id); return `${M.name} istifayı reddetti ve belediyeyle birlikte ${ek(party(to).short, "a")} geçti.`; }
  S.dissent = clamp(S.dissent + (M.st.sad >= 8 ? 4 : 2), 0, 100);
  const v = mayorVacate(id);
  addNews(`${PROVS[id].name} Belediye Başkanı ${M.name} istifa etti; belediye meclisi ${ek(v.name, "i")} başkanvekili seçti.`, "parti", id);
  return `${M.name} istifa etti. Başkanvekili ${v.name} göreve başladı.`;
}
/* milletvekili adaylığı: genel seçimden önceki 10 ay */
const mpOpen = () => { const m = monthsTo(S.nextPres); return m >= 0 && m <= 10; };
const mpBoost = (M) => 1.03 + M.st.hlk * 0.004;
function mayorsAfterGeneral() {
  for (const id of PLATES) {
    const ps = S.prov[id], M = ps.may;
    if (!M || !M.mp) continue;
    M.mp = false;
    if (ps.mayor !== "p") continue;
    if ((S.parliament.p || 0) > 0) { const v = mayorVacate(id); addNews(`${PROVS[id].name} Belediye Başkanı ${M.name} milletvekili oldu; belediyeye başkanvekili ${v.name} geçti.`, "secim", id); }
    else { ps.hap = clamp(ps.hap - 3, 0, 100); addNews(`Meclise giremeyen ${M.name}, ${PROVS[id].name} Belediyesi'ne geri döndü.`, "secim", id); }
  }
}
/* görev sözü tutulmazsa başkan küser (mayorTurn içinden) */
function mayorPromises() {
  for (const id of myMuns()) {
    const M = S.prov[id].may;
    if (M && M.promise != null && S.turn - M.promise >= 12) { M.promise = null; M.st.sad = Math.max(1, M.st.sad - 3); addNews(`${M.name}: "Genel merkez bana verdiği sözü unuttu."`, "parti", id); }
  }
}

/* başkan kartı: karne ve görev değişiklikleri */
function openMayorCard(id, view = "") {
  const ps = S.prov[id], M = mayorMeta(id);
  if (!M || ps.mayor !== "p") return;
  const k = karne(id), ap = S.ap >= 1;
  const acts = [
    { a: "cadre", t: "Parti yönetimine al", sub: "1 eylem · bir MYK koltuğuna geçer, belediyeye başkanvekili gelir", ok: ap },
    S.president === "p" && S.cabinet ? { a: "cab", t: "Kabineye al", sub: "1 eylem · bakan olur, belediyeye başkanvekili gelir", ok: ap } : null,
    M.mp ? { a: "mpOff", t: "Milletvekili adaylığından çek", sub: "Belediyede kalır", ok: true }
      : mpOpen() ? { a: "mp", t: "Milletvekili adayı yap", sub: `Genel seçimde ilde oy ${fmtVote(mpBoost(M))}; seçilirse belediyeden ayrılır`, ok: true } : null,
    { a: "resign", t: "İstifaya zorla", sub: `1 eylem · marka ve ilde destek biraz düşer${M.st.hir >= 7 && M.st.sad <= 5 ? "; hırslı ve sadakatsiz: belediyeyle birlikte partiden kopabilir" : ""}`, ok: ap },
  ].filter(Boolean);
  let body;
  if (view === "cadre") body = `<p class="muted">Hangi koltuğa geçsin? Şu anki kadro görevden alınır.</p><div class="choices">${CADRE_ROLES.map((r) => { const c = S.cadres[r.id]; return `<button class="choice" data-role="${r.id}"><b>${r.name}</b><small>Şu an ${esc(c.name)} · yetenek ${c.skill}${c.amb >= 7 ? " · hırslı, küsebilir" : ""}</small></button>`; }).join("")}</div>`;
  else if (view === "cab") body = `<p class="muted">Hangi bakanlığa? Yetkinliği ${clamp(Math.round(M.st.yon * 0.7 + M.st.hlk * 0.3), 1, 10)}, sadakati ${M.st.sad} olur.</p><div class="choices">${MINISTRIES.map((m) => { const x = S.cabinet[m.id]; return `<button class="choice" data-min="${m.id}"><b>${m.name}</b><small>Şu an ${esc(x.name)} · yetkinlik ${x.comp}</small></button>`; }).join("")}</div>`;
  else body = `<div class="mayor-head">${personRow(M, id)}</div>${statsBlock(M)}
  <div class="karne"><div class="kn-head">${gradeChip(k)}<span><b>Dönem karnesi</b><small>${k.months} aydır görevde · puan ${Math.round(k.score)}/100${k.scand ? ` · ${k.scand} skandal` : ""}</small></span></div>
  ${k.parts.map((p) => `<div class="kn-row"><span>${p.k}</span><i><b style="width:${(p.v / p.max) * 100}%"></b></i><small>${esc(p.t)}</small></div>`).join("")}
  <p class="muted kn-note">${k.g >= 4 ? "Yeniden aday olursa oy getirir." : k.g <= 2 ? "Yeniden aday olursa oy kaybettirir; teşkilat başka bir isim önerecek." : "Yeniden adaylıkta etkisi sınırlı."} Oy etkisi ${fmtVote(candVote(M, id))}.</p></div>
  <h4>Görev</h4><div class="choices">${acts.map((x) => `<button class="choice ${x.ok ? "" : "off"}" data-act="${x.a}"><b>${x.t}</b><small>${x.sub}</small></button>`).join("")}</div>`;
  openModal(`<div class="modal-hero"><div class="mi">${icon("office", 34)}</div><div><small>${PROVS[id].name} · ${M.vekil ? "Başkanvekili" : "Belediye başkanı"}</small><h2>${esc(M.name)}</h2></div></div>
  <div class="modal-body">${body}</div>
  <div class="modal-foot"><button class="btn" data-close>${view ? "Geri" : "Kapat"}</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", () => (view ? openMayorCard(id) : closeModal()));
    const done = (msg) => { closeModal(); toast(msg, "ok"); SFX.good(); renderAll(); saveGame(); };
    const needAP = () => { if (S.ap < 1) { toast("Eylem puanın kalmadı.", "bad"); SFX.bad(); return false; } S.ap -= 1; return true; };
    root.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
      const a = b.dataset.act;
      if (a === "cadre" || a === "cab") { if (S.ap < 1) { toast("Eylem puanın kalmadı.", "bad"); SFX.bad(); return; } openMayorCard(id, a); return; }
      if (a === "mp") { M.mp = true; done(`${M.name} milletvekili adayı. Genel seçimde ${locSuffix(PROVS[id].name)} oy getirecek.`); return; }
      if (a === "mpOff") { M.mp = false; done(`${M.name} belediyede kalacak.`); return; }
      if (a === "resign") { if (!needAP()) return; done(forceResign(id)); }
    }));
    root.querySelectorAll("[data-role]").forEach((b) => b.addEventListener("click", () => { if (!needAP()) return; done(promoteCadre(id, b.dataset.role)); }));
    root.querySelectorAll("[data-min]").forEach((b) => b.addEventListener("click", () => { if (!needAP()) return; done(promoteMinister(id, b.dataset.min)); }));
  });
}
/* kurultayda belediye başkanı rakip (party.js openKurultay bunu kullanır) */
function mayorRival(d) {
  const ps = S.prov[d.prov], M = ps && ps.may;
  if (!M || M.uid !== d.uid || ps.mayor !== "p") return null;
  return { name: M.name, g: M.g, look: M.look, age: M.age, role: "secim", skill: clamp(Math.round((M.st.yon + M.st.hlk) / 2), 1, 10), loy: M.st.sad, amb: M.st.hir, birth: d.prov, bg: MAYOR_BG[M.type] || "muhtar", prov: d.prov, title: `${PROVS[d.prov].name} Belediye Başkanı` };
}
/* kurultayı kaybeden başkan rakip */
function mayorLostKurultay(ch) {
  const ps = S.prov[ch.prov], M = ps.may;
  if (M.st.hir >= 8 && chance(0.5)) { const to = mayorDefect(ch.prov); return `${M.name} yenilgiyi kabullenemedi; belediyeyle birlikte ${ek(party(to).short, "a")} geçti.`; }
  M.st.sad = 6; M.st.hir = Math.max(1, M.st.hir - 2);
  return `${M.name} seni tebrik etti ve belediyesine döndü.`;
}

/* ---------- Başkan olayları ---------- */
const mayEligible = (f) => myMuns().filter((id) => { const ps = S.prov[id], M = mayorMeta(id); return M && S.turn - (M.evT == null ? -99 : M.evT) >= 12 && f(ps, M, id); });
const mayOk = (d) => { const ps = S.prov[d.id]; return !!(ps && ps.mayor === "p" && ps.may && ps.may.uid === d.uid); };
const IHALE = ["asfalt", "otobüs alımı", "kentsel dönüşüm", "park yapımı", "çöp toplama"];
EVENTS.push(
  {
    id: "ihale_skandali", w: 0.6, cond: () => mayEligible((ps, M) => M.st.dur <= 4 && S.turn - M.t0 >= 4).length > 0,
    make: () => { const id = mayEligible((ps, M) => M.st.dur <= 4 && S.turn - M.t0 >= 4).sort((a, b) => S.prov[a].may.st.dur - S.prov[b].may.st.dur)[0]; return id ? { id, uid: S.prov[id].may.uid, k: pick(S, IHALE) } : null; },
    view: (d) => { const M = S.prov[d.id].may || { name: "başkan" }; return { icon: "office", title: `${locSuffix(PROVS[d.id].name)} ihale skandalı`, text: `${PROVS[d.id].name} Belediyesi'nin ${d.k} ihalesini Başkan ${ek(M.name, "in")} yakın akrabasının şirketi aldı. Muhalefet belgeleri belediye meclisine taşıdı, savcılık inceleme başlattı.`,
      choices: [{ t: "Başkanı istifaya zorla", sub: "Marka +, ilde kısa süreli tepki" }, { t: "Müfettiş gönder", sub: `-${fmtTL(0.5)}, gerçek ortaya çıkar` }, { t: "Başkanının arkasında dur", sub: "Sadakat +, riskli" }] }; },
    apply: (d, i) => {
      if (!mayOk(d)) return "Gündem değişti.";
      const ps = S.prov[d.id], M = ps.may; M.evT = S.turn;
      if (i === 0) { gainBrand(0.012); ps.lg.p -= 0.04; S.dissent = clamp(S.dissent + 2, 0, 100); const v = mayorVacate(d.id); addNews(`İhale skandalının ardından ${M.name} istifa etti; ${locSuffix(PROVS[d.id].name)} başkanvekili ${v.name}.`, "parti", d.id); return `${M.name} istifa etti. Temiz siyaset mesajı karşılık buldu.`; }
      if (i === 1) {
        if (!evPay(0.5)) return "Hazine yetmedi.";
        if (chance(M.st.dur <= 3 ? 0.75 : 0.5)) { M.scand++; ps.scand = S.turn; gainBrand(-0.008); return "Müfettiş raporu usulsüzlüğü doğruladı. Başkanın karnesi zayıfladı; istifaya zorlamayı düşünebilirsin."; }
        ps.hap = clamp(ps.hap + 2, 0, 100); M.st.dur = Math.min(10, M.st.dur + 1); return "İddialar asılsız çıktı; başkan aklandı.";
      }
      M.st.sad = Math.min(10, M.st.sad + 1);
      if (chance(0.5)) return "Gündem değişti, iddialar unutuldu. Başkanın sana minnettar.";
      M.scand++; ps.scand = S.turn; gainBrand(-0.025); ps.lg.p -= 0.1; return "Yeni belgeler çıktı; skandal partiye sıçradı.";
    },
  },
  {
    id: "parti_degistirme", w: 0.5, cond: () => mayEligible((ps, M) => M.st.sad <= 4 && S.turn - M.t0 >= 3).length > 0,
    make: () => { const id = mayEligible((ps, M) => M.st.sad <= 4 && S.turn - M.t0 >= 3).sort((a, b) => S.prov[a].may.st.sad - S.prov[b].may.st.sad)[0], ps = S.prov[id]; if (!id) return null; const to = S.parties.filter((x) => x.ai).sort((a, b) => (ps.sh[b.id] || 0) - (ps.sh[a.id] || 0))[0].id; return { id, uid: ps.may.uid, to, c: Math.round((1 + PROVS[id].pop / 2500) * 10) / 10 }; },
    view: (d) => { const M = S.prov[d.id].may || { name: "Başkan" }; return { icon: "office", title: `${M.name} kapıyı aralık bıraktı`, text: `${PROVS[d.id].name} Belediye Başkanı ${M.name}, ${party(d.to).short} ile görüştüğünü basına sızdırdı: "Belediyeme genel merkezden destek gelmiyor." Belediyeyle birlikte geçmesi an meselesi.`,
      choices: [{ t: "İline kaynak sözü ver", sub: `-${fmtMoney(d.c)}, sadakat ++` }, { t: "Genel merkezde görev sözü ver", sub: "Sadakat +, sözü tutmazsan küser" }, { t: "Gidiyorsa gitsin", sub: "Belediyeyi kaybedebilirsin" }] }; },
    apply: (d, i) => {
      if (!mayOk(d)) return "Gündem değişti.";
      const ps = S.prov[d.id], M = ps.may; M.evT = S.turn;
      if (i === 0) { if (!evPay(d.c)) i = 2; else { ps.bud += TL(d.c) * 0.6; M.st.sad = Math.min(10, M.st.sad + 3); return `${M.name} geri adım attı: "Partimle yola devam."`; } }
      if (i === 1) { M.st.sad = Math.min(10, M.st.sad + 2); M.promise = S.turn; S.dissent = clamp(S.dissent + 2, 0, 100); return "Başkan ikna oldu. Bir yıl içinde ona görev vermezsen küsecek (başkan kartından terfi ettirebilirsin)."; }
      if (chance(0.55 + (4 - M.st.sad) * 0.08)) { const to = mayorDefect(d.id, d.to); return `${M.name} belediyeyle birlikte ${ek(party(to).short, "a")} geçti.`; }
      M.st.sad = Math.max(1, M.st.sad - 1); return `${M.name} blöf yapmış; görevine devam ediyor ama küskün.`;
    },
  },
  {
    id: "kurultay_rakibi", w: 0.45, cond: () => !!S.cadres && !chainHas("kurultay") && mayEligible((ps, M) => M.st.hir >= 7 && M.st.sad <= 6 && ps.hap >= 60 && S.turn - M.t0 >= 10).length > 0,
    make: () => { const l = mayEligible((ps, M) => M.st.hir >= 7 && M.st.sad <= 6 && ps.hap >= 60 && S.turn - M.t0 >= 10); if (!l.length) return null; const id = pick(S, l); return { id, uid: S.prov[id].may.uid }; },
    view: (d) => { const M = S.prov[d.id].may || { name: "Başkan" }; return { icon: "users", title: `${M.name} genel başkanlığa göz dikti`, text: `Belediyeciliğiyle öne çıkan ${PROVS[d.id].name} Belediye Başkanı ${M.name}, "Partimiz yeni bir soluk istiyor" dedi ve delegelerle tek tek görüşmeye başladı.`,
      choices: [{ t: "Parti yönetimine al", sub: "En zayıf MYK koltuğu ona; belediyeye başkanvekili gelir" }, { t: "Kurultayda karşıma çıksın", sub: "1–2 ay içinde olağanüstü kurultay" }, { t: "Kamuoyu önünde kına", sub: "Huzur bozulur, partiden kopabilir" }] }; },
    apply: (d, i) => {
      if (!mayOk(d)) return "Gündem değişti.";
      const ps = S.prov[d.id], M = ps.may; M.evT = S.turn;
      if (i === 0) { const role = CADRE_ROLES.map((r) => r.id).sort((a, b) => S.cadres[a].skill - S.cadres[b].skill)[0]; M.st.sad = Math.min(10, M.st.sad + 2); return promoteCadre(d.id, role); }
      if (i === 1) { schedule("kurultay", { prov: d.id, uid: d.uid, regular: false }, 1, 2); S.dissent = clamp(S.dissent + 4, 0, 100); return "Kurultay tarihi belirlendi. Delegelerin kalbini kazanmak için hazırlan."; }
      S.dissent = clamp(S.dissent + 6, 0, 100); M.st.sad = Math.max(1, M.st.sad - 2);
      if (chance(0.35)) { const to = mayorDefect(d.id); return `${M.name} kınamaya istifayla yanıt verdi ve ${ek(party(to).short, "a")} geçti.`; }
      M.st.hir = Math.max(1, M.st.hir - 1); return `${M.name} geri çekildi ama tabanda kırgınlık var.`;
    },
  },
  {
    id: "yukselen_yildiz", w: 0.55, cond: () => mayEligible((ps, M, id) => S.turn - M.t0 >= 10 && M.st.hlk >= 6 && karne(id).g >= 4).length > 0,
    make: () => { const l = mayEligible((ps, M, id) => S.turn - M.t0 >= 10 && M.st.hlk >= 6 && karne(id).g >= 4); if (!l.length) return null; const id = pick(S, l); return { id, uid: S.prov[id].may.uid }; },
    view: (d) => { const M = S.prov[d.id].may || { name: "Başkan" }; return { icon: "star", title: `Yükselen yıldız: ${M.name}`, text: `${PROVS[d.id].name} Belediye Başkanı ${M.name} ulusal basının gündeminde. Bir anket onu yılın en başarılı belediye başkanı seçti; televizyonlar röportaj için sıraya girdi.`,
      choices: [{ t: "Partinin vitrinine çıkar", sub: "Marka +, ama hırsı büyür" }, { t: "Terfi için değerlendir", sub: "Başkan kartını aç" }, { t: "Belediyesine odaklansın", sub: "İlde memnuniyet +, sadakat +" }] }; },
    apply: (d, i) => {
      if (!mayOk(d)) return "Gündem değişti.";
      const ps = S.prov[d.id], M = ps.may; M.evT = S.turn;
      if (i === 0) { gainBrand(0.02); for (const id of myMuns()) S.prov[id].lg.p += 0.02; M.st.hir = Math.min(10, M.st.hir + 1); return `${M.name} partinin yüzü oldu; belediyecilik başarın konuşuluyor.`; }
      if (i === 1) { gainBrand(0.006); UI.after = () => openMayorCard(d.id); return `${M.name} için görev seçeneklerine bakıyorsun.`; }
      ps.hap = clamp(ps.hap + 4, 0, 100); M.st.sad = Math.min(10, M.st.sad + 1); return `${M.name} "Önce hemşehrilerim" dedi; ilde memnuniyet arttı.`;
    },
  },
);

