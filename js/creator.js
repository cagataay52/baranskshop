/* SANDIK — lider ve parti oluşturma sihirbazı */

/* adımlar başlangıç seçimine göre değişir: gerçek bir parti ya da yeni kurulan parti */
const CR_NEW_STEPS = [["kimlik", "Kimlik", crKimlik], ["gorunum", "Görünüm", crGorunum], ["parti", "Parti", crParti], ["bayrak", "Bayrak", crBayrak], ["ideoloji", "İdeoloji", crIdeoloji], ["basla", "Başla", crBasla]];
const CR_REAL_STEPS = [["gercek", "Parti", crGercek], ["basla", "Başla", crBaslaReal]];
const crSteps = () => (CR && CR.game === "devlet" ? DV_CR_STEPS : [["mod", "Başlangıç", crMod]].concat(CR && CR.mode === "real" ? CR_REAL_STEPS : CR_NEW_STEPS));
const NAMES_M = ["Murat", "Emre", "Kerem", "Can", "Barış", "Tolga", "Serkan", "Hakan", "Levent", "Mert", "Onur", "Cem", "Burak", "Volkan", "Oktay", "Ercan", "Tuncay", "Kaan", "Selçuk", "Umut", "Erdal", "Sinan", "Koray", "İlker", "Doğukan", "Halil", "Orhan", "Recep", "Taner", "Yiğit"];
const NAMES_F = ["Elif", "Zeynep", "Selin", "Defne", "Aylin", "Ece", "Pelin", "Ayşe", "Gizem", "Melis", "Nazlı", "Derya", "Esra", "Burcu", "Sevgi", "Tülay", "Gülşen", "Canan", "Hande", "Merve", "Özlem", "Sibel", "Filiz", "Damla", "İpek", "Nurcan", "Seda", "Yasemin", "Banu", "Leyla"];
const SURNAMES = ["Aksoy", "Kaya", "Şahin", "Çelik", "Öztürk", "Arslan", "Doğan", "Aydın", "Korkmaz", "Erdem", "Tekin", "Güneş", "Polat", "Karaca", "Uysal", "Tuna", "Yalın", "Akın", "Ergin", "Sarıkaya", "Bozkurt", "Yazıcı", "Kılıç", "Demirtaş", "Ateş", "Coşkun", "Özkan", "Kurt", "Başaran", "Tosun", "Uçar", "Aslan", "Turan", "Keskin", "Durmaz", "Akbaş", "Sezer", "Gündoğdu", "Altun", "Bilgin"];
const PARTY_IDEAS = ["Ortak Akıl Partisi", "Yarın Partisi", "Anadolu Atılım Partisi", "Çınar Partisi", "Umut Hareketi", "Emek ve Toprak Partisi", "Yeni Nesil Partisi", "Halk Meclisi Partisi"];
const STAT_BASE = 3, STAT_POINTS = 8;

let CR = null;

function rpick(a) { return a[Math.floor(Math.random() * a.length)]; }
const takenShort = (s) => REAL_PARTIES.some((a) => a.short.toLocaleUpperCase("tr") === s.toLocaleUpperCase("tr"));
function initials(name) {
  const words = name.split(/\s+/).filter((w) => w && !/^(ve|ile)$/i.test(w));
  let s = words.map((w) => w[0].toLocaleUpperCase("tr")).join("").slice(0, 5);
  // rakip kısaltmasıyla çakışmasın: ilk kelimenin iki harfini kullan
  if (takenShort(s) && words.length) s = (words[0].slice(0, 2) + words.slice(1).map((w) => w[0]).join("")).toLocaleUpperCase("tr").slice(0, 5);
  if (takenShort(s)) s = (s + "H").slice(0, 5);
  return s;
}

function newCreator() {
  const g = Math.random() < 0.5 ? "e" : "k";
  const look = randomLook(g);
  const pal = rpick(PARTY_PALETTES);
  const pname = rpick(PARTY_IDEAS);
  look.tie = pal[0];
  CR = {
    step: 0,
    leader: { name: `${rpick(g === "e" ? NAMES_M : NAMES_F)} ${rpick(SURNAMES)}`, gender: g, age: 46, birth: rpick([6, 34, 35, 16, 42, 61, 21, 27, 7, 38, 55, 44]), bg: rpick(BACKGROUNDS).id, alloc: { kar: 2, hit: 2, eko: 2, org: 2 }, look },
    party: { name: pname, short: initials(pname), slogan: "", hq: 6, color: pal[0], c2: pal[1], c3: pal[2], flag: { pattern: rpick(["duz", "yatay2", "kanton", "dalga", "capraz", "ucgen"]), emblem: rpick(["yildiz", "gunes", "lale", "zeytin", "kus", "agac", "mesale"]), emPos: "merkez", emSize: 1 }, ideo: [0, 0, 0], issues: ["ekonomi", "egitim", "adalet"] },
    difficulty: "normal", tutorial: "on", mode: "real", real: "yeni",
  };
}
function crStats() {
  const s = {};
  const bg = BACKGROUNDS.find((b) => b.id === CR.leader.bg);
  for (const st of STATS) s[st.id] = Math.min(10, STAT_BASE + CR.leader.alloc[st.id] + (bg.stat === st.id ? 2 : 0));
  return s;
}
function crPointsLeft() { return STAT_POINTS - Object.values(CR.leader.alloc).reduce((a, b) => a + b, 0); }
function crPartyObj() { const p = CR.party; return { name: p.name, short: p.short, color: p.color, c2: p.c2, c3: p.c3, flag: p.flag }; }

function openCreator() {
  newCreator();
  showScreen("scr-create");
  document.documentElement.style.setProperty("--party", CR.party.color);
  if (!openCreator.bound) bindCreator();
  renderCreator();
}

function bindCreator() {
  openCreator.bound = true;
  const side = $("#cr-body");
  $("#cr-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (!b) return; CR.step = +b.dataset.step; SFX.click(); renderCreator(); });
  $("#cr-back").addEventListener("click", () => { if (CR.step === 0) { showTitle(); return; } CR.step--; renderCreator(); });
  $("#cr-next").addEventListener("click", () => {
    if (CR.step < crSteps().length - 1) { CR.step++; SFX.click(); renderCreator(); return; }
    if (CR.game === "devlet") dvStartNew(); else if (CR.mode === "real") startRealGame(); else startNewGame();
  });
  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    const k = b.dataset.k, v = b.dataset.v;
    const L = CR.leader, P = CR.party, look = L.look;
    if (CR.game === "devlet" && dvCrClick(k, v)) { SFX.click(); renderCreator(); return; }
    switch (k) {
      case "gender": L.gender = v; look.gender = v; if (v === "k") { if (["kisa", "yan", "geri", "kelyan", "kel"].includes(look.hair)) look.hair = "bob"; look.fhair = "yok"; if (look.outfit === "takim") look.outfit = "blazer"; } else { if (["bob", "uzun", "topuz", "pixie"].includes(look.hair)) look.hair = "yan"; if (look.outfit === "blazer") look.outfit = "takim"; } break;
      case "bg": L.bg = v; break;
      case "stat+": if (crPointsLeft() > 0 && crStats()[v] < 10) L.alloc[v]++; break;
      case "stat-": if (L.alloc[v] > 0) L.alloc[v]--; break;
      case "rand": { const nl = randomLook(L.gender); nl.tie = look.tie; nl.age = L.age; L.look = nl; break; }
      case "pal": { const pal = PARTY_PALETTES[+v]; P.color = pal[0]; P.c2 = pal[1]; P.c3 = pal[2]; look.tie = pal[0]; break; }
      case "pattern": P.flag.pattern = v; break;
      case "emblem": P.flag.emblem = v; break;
      case "emPos": P.flag.emPos = v; break;
      case "issue": { const i = P.issues.indexOf(v); if (i >= 0) { if (P.issues.length > 1) P.issues.splice(i, 1); } else { P.issues.push(v); if (P.issues.length > 3) P.issues.shift(); } break; }
      case "diff": CR.difficulty = v; break;
      case "mode": CR.mode = v; break;
      case "real": CR.real = v; break;
      case "tut": CR.tutorial = v; break;
      case "pname": P.name = rpick(PARTY_IDEAS); P.short = initials(P.name); break;
      case "lname": L.name = `${rpick(L.gender === "e" ? NAMES_M : NAMES_F)} ${rpick(SURNAMES)}`; break;
      default:
        if (k.startsWith("look.")) { const f = k.slice(5); look[f] = ["skin", "hairC", "eyeC", "suit", "shirt", "brow", "nose"].includes(f) ? +v : v; }
    }
    SFX.click();
    renderCreator();
  });
  side.addEventListener("input", (e) => {
    const t = e.target, k = t.dataset.in; if (!k) return;
    const L = CR.leader, P = CR.party;
    if (k === "dvq") { CR.dv.q = t.value; dvCrResults(); return; }
    if (k === "lname") L.name = t.value;
    else if (k === "age") { L.age = +t.value; L.look.age = +t.value; $("#ageVal").textContent = t.value; }
    else if (k === "pname") { const auto = P.short === initials(P.name); P.name = t.value; if (auto) { P.short = initials(t.value); const si = $("#shortIn"); if (si) si.value = P.short; } }
    else if (k === "short") P.short = t.value.toLocaleUpperCase("tr").slice(0, 5);
    else if (k === "slogan") P.slogan = t.value;
    else if (k === "c1") { P.color = t.value; L.look.tie = t.value; }
    else if (k === "c2") P.c2 = t.value;
    else if (k === "c3") P.c3 = t.value;
    else if (k === "tie") L.look.tie = t.value;
    else if (k === "scarf") L.look.scarfC = t.value;
    else if (k === "emSize") P.flag.emSize = +t.value;
    else if (k.startsWith("ideo")) { P.ideo[+k.slice(4)] = +t.value / 100; updateIdeoInfo(); }
    renderPreview();
    if (["c1", "c2", "c3"].includes(k)) document.documentElement.style.setProperty("--party", P.color);
  });
  side.addEventListener("change", (e) => {
    const t = e.target, k = t.dataset.in; if (!k) return;
    if (k === "birth") CR.leader.birth = +t.value;
    if (k === "hq") CR.party.hq = +t.value;
    if (["c1", "c2", "c3", "tie", "scarf"].includes(k)) renderCreator();
    else renderPreview();
  });
}

function renderPreview() {
  if (CR.game === "devlet") { dvCrPreview(); return; }
  if (CR.mode === "real" && CR.step > 0) {
    const R = realDef(CR.real);
    document.documentElement.style.setProperty("--party", R.color);
    $("#cr-flag").innerHTML = renderFlag(R.flag, [R.color, R.c2, R.c3], { wave: true });
    $("#cr-portrait").innerHTML = renderAvatar({ ...R.leader.look, gender: R.leader.gender, age: R.leader.age, tie: R.color, gray: (R.leader.look.hairC ?? 1) < 6 && R.leader.age > 52 ? Math.round(clamp((R.leader.age - 52) / 24, 0, 0.9) * 20) / 20 : 0 }, { pin: { c1: R.color, c2: R.c2, emblem: R.flag.emblem }, w: 400, h: 460 });
    $("#cr-plate").innerHTML = `${renderLogo(R, 48)}<div><b>${esc(R.name)}</b><small>${esc(R.leader.name)} · ${esc(R.leader.title)}</small></div>`;
    return;
  }
  const P = CR.party, L = CR.leader;
  document.documentElement.style.setProperty("--party", P.color);
  $("#cr-flag").innerHTML = renderFlag(P.flag, [P.color, P.c2, P.c3], { wave: true });
  $("#cr-portrait").innerHTML = renderAvatar({ ...L.look, gender: L.gender, age: L.age }, { pin: { c1: P.color, c2: P.c2, emblem: P.flag.emblem }, w: 400, h: 460 });
  $("#cr-plate").innerHTML = `${renderLogo(crPartyObj(), 48)}<div><b>${esc(P.name || "Parti adı")}</b><small>${esc(L.name || "Lider")} · ${esc(P.short || "")}</small></div>`;
}

function renderCreator() {
  const steps = crSteps();
  CR.step = Math.min(CR.step, steps.length - 1);
  const dvg = CR.game === "devlet";
  const ttl = $("#cr-title"); if (ttl) ttl.textContent = dvg ? "Devlet" : CR.step === 0 ? "Yeni oyun" : CR.mode === "real" ? "Partini seç" : "Partini kur";
  $("#cr-steps").innerHTML = steps.map(([k, n], i) => `<button data-step="${i}" class="${i === CR.step ? "on" : ""}">${n}</button>`).join("");
  $("#cr-next").innerHTML = CR.step === steps.length - 1 ? `${dvg ? "Göreve başla" : CR.mode === "real" ? "Göreve başla" : "Partiyi kur"} ${icon("arrowR", 20)}` : `İleri ${icon("arrowR", 20)}`;
  $("#cr-back").textContent = CR.step === 0 ? "Ana menü" : "Geri";
  $("#scr-create").dataset.game = dvg ? "devlet" : "secim";
  const b = $("#cr-body");
  b.innerHTML = steps[CR.step][2]();
  if (steps[CR.step][0] === "ideoloji") updateIdeoInfo();
  if (dvg && steps[CR.step][0] === "ulke") dvCrResults();
  renderPreview();
}

const chipRow = (k, list, cur) => `<div class="chips">${list.map(([v, n]) => `<button class="chip ${String(cur) === String(v) ? "on" : ""}" data-k="${k}" data-v="${v}">${n}</button>`).join("")}</div>`;
const swatchRow = (k, colors, cur, names) => `<div class="swatches">${colors.map((c, i) => `<button class="sw ${cur === i ? "on" : ""}" style="background:${c}" data-k="${k}" data-v="${i}" title="${names ? names[i] : ""}" aria-label="${names ? names[i] : c}"></button>`).join("")}</div>`;
const provOptions = (cur) => PLATES.slice().sort((a, b) => PROVS[a].name.localeCompare(PROVS[b].name, "tr")).map((id) => `<option value="${id}" ${id === cur ? "selected" : ""}>${PROVS[id].name}</option>`).join("");
const colorInput = (k, val, label) => `<label class="sw custom" title="${label}" style="background:${val}"><input type="color" data-in="${k}" value="${val}" aria-label="${label}"></label>`;

function crKimlik() {
  const L = CR.leader, st = crStats(), left = crPointsLeft();
  return `
  <div class="field"><label for="lnameIn">Lider adı</label><div style="display:flex;gap:8px"><input class="inp" id="lnameIn" data-in="lname" value="${esc(L.name)}" maxlength="32" autocomplete="off"><button class="iconbtn" data-k="lname" title="Rastgele isim">${icon("dice")}</button></div></div>
  <div class="row2">
    <div class="field"><span class="lab">Cinsiyet</span>${chipRow("gender", [["e", "Erkek"], ["k", "Kadın"]], L.gender)}</div>
    <div class="field"><label for="ageIn">Yaş: <span id="ageVal">${L.age}</span></label><input type="range" id="ageIn" data-in="age" min="30" max="78" value="${L.age}"></div>
  </div>
  <div class="field"><label for="birthIn">Memleket <span class="hint">· burada ve komşu illerde ek destek</span></label><select class="inp" id="birthIn" data-in="birth">${provOptions(L.birth)}</select></div>
  <div class="field"><span class="lab">Meslek geçmişi</span><div class="bgcards">${BACKGROUNDS.map((b) => `<button class="bgcard ${L.bg === b.id ? "on" : ""}" data-k="bg" data-v="${b.id}"><b>${b.name}</b><small>+2 ${STATS.find((s) => s.id === b.stat).name}. ${b.perk}</small></button>`).join("")}</div></div>
  <div class="field"><span class="lab">Yetenekler <span class="hint">· ${left} puan kaldı</span></span>
  ${STATS.map((s) => `<div class="statrow"><div class="nm"><b>${s.name}</b><small>${s.desc}</small></div><div class="stepper"><button data-k="stat-" data-v="${s.id}" aria-label="${s.name} azalt">${icon("minus", 18)}</button><span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < st[s.id] ? "on" : ""}"></i>`).join("")}</span><button data-k="stat+" data-v="${s.id}" aria-label="${s.name} artır">${icon("plus", 18)}</button></div></div>`).join("")}</div>`;
}

function crGorunum() {
  const L = CR.leader, look = L.look;
  const hairs = HAIR_STYLES.filter(([k]) => L.gender === "k" ? !["kisa", "yan", "geri", "kelyan", "kel"].includes(k) : !["bob", "uzun", "topuz", "pixie", "basortusu"].includes(k));
  return `
  <div class="field" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="lab" style="margin:0">Görünümünü tasarla</span><button class="btn" data-k="rand">${icon("dice", 18)} Rastgele</button></div>
  <div class="field"><span class="lab">Ten rengi</span>${swatchRow("look.skin", SKIN_TONES, look.skin)}</div>
  <div class="field"><span class="lab">Yüz şekli</span>${chipRow("look.face", FACE_SHAPES, look.face)}</div>
  <div class="field"><span class="lab">Saç</span>${chipRow("look.hair", hairs, look.hair)}</div>
  ${look.hair === "basortusu" ? `<div class="field"><span class="lab">Başörtüsü rengi</span><div class="swatches">${["#7A2E3A", "#2F3B4C", "#E8DCCB", "#3C6E71", "#B5838D", "#1B1B1F"].map((c) => `<button class="sw ${look.scarfC === c ? "on" : ""}" style="background:${c}" data-k="look.scarfC" data-v="${c}" aria-label="${c}"></button>`).join("")}${colorInput("scarf", look.scarfC || "#7A2E3A", "Özel renk")}</div></div>` : `<div class="field"><span class="lab">Saç rengi</span>${swatchRow("look.hairC", HAIR_COLORS, look.hairC, HAIR_COLOR_NAMES)}</div>`}
  <div class="row2"><div class="field"><span class="lab">Kaşlar</span>${chipRow("look.brow", [[0, "İnce"], [1, "Orta"], [2, "Kalın"]], look.brow)}</div><div class="field"><span class="lab">Burun</span>${chipRow("look.nose", [[0, "Düz"], [1, "Kemerli"], [2, "Geniş"]], look.nose)}</div></div>
  <div class="field"><span class="lab">Gözler</span>${chipRow("look.eyes", EYE_SHAPES, look.eyes)}<div style="height:8px"></div>${swatchRow("look.eyeC", EYE_COLORS, look.eyeC, EYE_COLOR_NAMES)}</div>
  <div class="field"><span class="lab">İfade</span>${chipRow("look.mouth", MOUTHS, look.mouth)}</div>
  ${L.gender === "e" ? `<div class="field"><span class="lab">Sakal ve bıyık</span>${chipRow("look.fhair", FACIAL_HAIR, look.fhair)}</div>` : ""}
  <div class="field"><span class="lab">Gözlük</span>${chipRow("look.glasses", GLASSES, look.glasses)}</div>
  <div class="field"><span class="lab">Kıyafet</span>${chipRow("look.outfit", OUTFITS, look.outfit)}</div>
  <div class="field"><span class="lab">${look.outfit === "gomlek" ? "Gömlek" : "Ceket"} rengi</span>${look.outfit === "gomlek" ? swatchRow("look.shirt", SHIRT_COLORS, look.shirt, SHIRT_NAMES) : swatchRow("look.suit", SUIT_COLORS, look.suit, SUIT_NAMES)}</div>
  ${["takim", "acikyaka", "blazer", "balikci"].includes(look.outfit) ? `<div class="field"><span class="lab">${look.outfit === "balikci" ? "Kazak" : look.outfit === "blazer" ? "Bluz" : "Gömlek"} rengi</span>${swatchRow("look.shirt", SHIRT_COLORS, look.shirt, SHIRT_NAMES)}</div>` : ""}
  ${look.outfit === "takim" ? `<div class="field"><span class="lab">Kravat <span class="hint">· parti rengin varsayılan</span></span><div class="swatches">${[CR.party.color, CR.party.c2, "#1c2c5b", "#6b1e2c", "#2f4f3f", "#7a7f87"].map((c) => `<button class="sw ${look.tie === c ? "on" : ""}" style="background:${c}" data-k="look.tie" data-v="${c}" aria-label="${c}"></button>`).join("")}${colorInput("tie", look.tie, "Özel renk")}</div></div>` : ""}`;
}

function crParti() {
  const P = CR.party;
  const palIdx = PARTY_PALETTES.findIndex((p) => p[0] === P.color && p[1] === P.c2 && p[2] === P.c3);
  return `
  <div class="field"><label for="pnameIn">Parti adı</label><div style="display:flex;gap:8px"><input class="inp" id="pnameIn" data-in="pname" value="${esc(P.name)}" maxlength="40" autocomplete="off"><button class="iconbtn" data-k="pname" title="Öneri">${icon("dice")}</button></div></div>
  <div class="row2">
    <div class="field"><label for="shortIn">Kısaltma</label><input class="inp" id="shortIn" data-in="short" value="${esc(P.short)}" maxlength="5" autocomplete="off"></div>
    <div class="field"><label for="hqIn">Genel merkez</label><select class="inp" id="hqIn" data-in="hq">${provOptions(P.hq)}</select></div>
  </div>
  <div class="field"><label for="sloganIn">Slogan <span class="hint">· isteğe bağlı</span></label><input class="inp" id="sloganIn" data-in="slogan" value="${esc(P.slogan)}" maxlength="48" placeholder="Örneğin: Herkes için adalet" autocomplete="off"></div>
  <div class="field"><span class="lab">Renk paleti</span><div class="palettes">${PARTY_PALETTES.map((p, i) => `<button class="pal ${i === palIdx ? "on" : ""}" data-k="pal" data-v="${i}" aria-label="Palet ${i + 1}"><span style="background:${p[0]};flex:2"></span><span style="background:${p[1]}"></span><span style="background:${p[2]}"></span></button>`).join("")}</div></div>
  <div class="field"><span class="lab">Özel renkler <span class="hint">· ana, ikincil, amblem</span></span><div class="swatches">${colorInput("c1", P.color, "Ana renk")}${colorInput("c2", P.c2, "İkincil renk")}${colorInput("c3", P.c3, "Amblem rengi")}</div></div>
  <p class="muted" style="font-size:14px">Rakip partiler, senin rengine benzemeyen renkleri otomatik seçer.</p>`;
}

function crBayrak() {
  const P = CR.party, cols = [P.color, P.c2, P.c3];
  return `
  <div class="field"><span class="lab">Desen</span><div class="tiles">${FLAG_PATTERNS.map(([k, n]) => `<button class="tile ${P.flag.pattern === k ? "on" : ""}" data-k="pattern" data-v="${k}" title="${n}" aria-label="${n}">${renderFlag({ ...P.flag, pattern: k, emblem: "yok" }, cols, { round: 2 })}</button>`).join("")}</div></div>
  <div class="field"><span class="lab">Amblem</span><div class="tiles">${EMBLEMS.map(([k, n]) => `<button class="tile em ${P.flag.emblem === k ? "on" : ""}" data-k="emblem" data-v="${k}" title="${n}" aria-label="${n}" style="background:${P.color}">${k === "yok" ? `<span style="color:${readableOn(P.color)};font-size:13px;font-weight:700">Yok</span>` : `<svg viewBox="0 0 100 100">${emblemSVG(k, P.c3 === P.color ? readableOn(P.color) : P.c3)}</svg>`}</button>`).join("")}</div></div>
  <div class="row2"><div class="field"><span class="lab">Amblem konumu</span>${chipRow("emPos", [["merkez", "Merkez"], ["sol", "Sol"], ["kanton", "Köşe"]], P.flag.emPos)}</div>
  <div class="field"><label for="emSizeIn">Amblem boyutu</label><input type="range" id="emSizeIn" data-in="emSize" min="0.5" max="1.5" step="0.05" value="${P.flag.emSize}"></div></div>`;
}

const IDEO_AXES = [["Ekonomi", "Devletçi", "Serbest piyasa"], ["Toplum", "Özgürlükçü", "Muhafazakâr"], ["Yönetim", "Yerelci", "Merkeziyetçi"]];
function crIdeoloji() {
  const P = CR.party;
  return `
  ${IDEO_AXES.map(([t, a, b], i) => `<div class="ideo-row"><div class="t">${t}</div><input type="range" data-in="ideo${i}" min="-100" max="100" step="5" value="${Math.round(P.ideo[i] * 100)}" aria-label="${t}"><div class="ends"><span>${a}</span><span>${b}</span></div></div>`).join("")}
  <div class="row2" style="align-items:center"><div id="compass"></div><div id="ideoInfo" class="muted" style="font-size:15px"></div></div>
  <div class="field" style="margin-top:14px"><span class="lab">Program başlıkların <span class="hint">· en fazla 3; bu sorunları önemseyen illerde bonus</span></span><div class="chips">${Object.keys(ISSUES).map((k) => `<button class="chip ${P.issues.includes(k) ? "on" : ""}" data-k="issue" data-v="${k}">${ISSUES[k]}</button>`).join("")}</div></div>`;
}
function updateIdeoInfo() {
  const P = CR.party;
  const me = { ideo: P.ideo };
  const dist = (q) => Math.hypot(q.ideo[0] - P.ideo[0], q.ideo[1] - P.ideo[1], q.ideo[2] - P.ideo[2]);
  const near = REAL_PARTIES.slice().sort((a, b) => dist(a) - dist(b))[0];
  const regAff = REGIONS.map((r, ri) => {
    const ids = PLATES.filter((id) => PROVS[id].reg === ri);
    const v = ids.reduce((t, id) => t + affinity(me, PROVS[id]) * PROVS[id].pop, 0) / ids.reduce((t, id) => t + PROVS[id].pop, 0);
    return { r, v };
  }).sort((a, b) => b.v - a.v);
  const info = $("#ideoInfo");
  if (info) info.innerHTML = `<p style="margin:0 0 8px"><b style="color:var(--ink)">En yakın rakip:</b> ${near.name}. ${dist(near) < 0.5 ? "Aynı seçmen için yarışacaksınız." : "Arada fark var."}</p><p style="margin:0"><b style="color:var(--ink)">Güçlü olabileceğin bölgeler:</b> ${regAff.slice(0, 3).map((x) => x.r).join(", ")}.</p>`;
  const c = $("#compass");
  if (c) {
    const X = (v) => 50 + v * 42, Y = (v) => 50 + v * 42;
    c.innerHTML = `<svg class="compass" viewBox="-6 -9 112 126" role="img" aria-label="Siyasi pusula"><rect x="4" y="4" width="92" height="92" rx="8" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.15)"/><path d="M50,6 L50,94 M6,50 L94,50" stroke="rgba(255,255,255,.18)"/>
    <text x="50" y="0" text-anchor="middle" font-size="5.5" fill="#a7b8c3">Özgürlükçü</text><text x="50" y="104" text-anchor="middle" font-size="5.5" fill="#a7b8c3">Muhafazakâr</text><text x="4" y="113" font-size="5.5" fill="#a7b8c3">◀ Devletçi</text><text x="96" y="113" text-anchor="end" font-size="5.5" fill="#a7b8c3">Piyasa ▶</text>
    ${REAL_PARTIES.map((a) => `<circle cx="${X(a.ideo[0])}" cy="${Y(a.ideo[1])}" r="3.6" fill="${a.color}" stroke="#0b1a24" stroke-width=".8"/><text x="${X(a.ideo[0])}" y="${Y(a.ideo[1]) - 5}" text-anchor="middle" font-size="5" fill="#dfe8ec">${a.short}</text>`).join("")}
    <circle cx="${X(P.ideo[0])}" cy="${Y(P.ideo[1])}" r="5.5" fill="${P.color}" stroke="#fff" stroke-width="1.6"/></svg>`;
  }
}

function crBasla() {
  const L = CR.leader, P = CR.party, st = crStats();
  const errs = [];
  if (!L.name.trim()) errs.push("Lider adı boş olamaz.");
  if (!P.name.trim()) errs.push("Parti adı boş olamaz.");
  if (!P.short.trim()) errs.push("Kısaltma boş olamaz.");
  if (takenShort(P.short.trim())) errs.push(`${esc(P.short)} kısaltması bir rakip partide kullanılıyor.`);
  if (crPointsLeft() > 0) errs.push(`${crPointsLeft()} yetenek puanın daha var (Kimlik adımı).`);
  return `
  <div class="summary">
    <div class="line"><span>Lider</span><b>${esc(L.name)}, ${L.age}</b></div>
    <div class="line"><span>Geçmiş</span><b>${BACKGROUNDS.find((b) => b.id === L.bg).name}</b></div>
    <div class="line"><span>Memleket</span><b>${PROVS[L.birth].name}</b></div>
    <div class="line"><span>Parti</span><b>${esc(P.name)} (${esc(P.short)})</b></div>
    <div class="line"><span>Genel merkez</span><b>${PROVS[P.hq].name}</b></div>
    <div class="line"><span>Yetenekler</span><b>${STATS.map((s) => `${s.name} ${st[s.id]}`).join(" · ")}</b></div>
    <div class="line"><span>Program</span><b>${P.issues.map((k) => ISSUES[k]).join(", ")}</b></div>
  </div>
  <div class="field" style="margin-top:18px"><span class="lab">Zorluk</span>${chipRow("diff", Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name]), CR.difficulty)}</div>
  <div class="field"><span class="lab">Öğretici</span>${chipRow("tut", [["on", "İlk aylarda yol göster"], ["off", "Kapalı"]], CR.tutorial || "on")}</div>
  <p class="muted" style="font-size:15px">Oyun Ocak 2027'de, Aralık 2026'daki gerçek siyasi tabloyla başlar. Genel seçim ve cumhurbaşkanlığı seçimi Mayıs 2028, yerel seçim Mart 2029.</p>
  ${errs.length ? `<div class="lockline" style="color:var(--warn)">${icon("info", 16)}${errs.join(" ")}</div>` : ""}`;
}

/* ---------- Başlangıç seçimi ve gerçek partiler ---------- */
function crMod() {
  const logos = REAL_PARTIES.map((r) => `<span class="mc-logo">${renderLogo(r, 30)}</span>`).join("");
  return `
  <div class="mode-cards">
    <button class="mode-card ${CR.mode === "real" ? "on" : ""}" data-k="mode" data-v="real"><span class="mc-art">${logos}</span><b>Gerçek bir partinin başına geç</b><small>${REAL_AS_OF} tablosuyla başla: Meclis sandalyeleri, anketler, belediyeler, üye sayıları ve Hazine yardımı gerçek verilere dayanır.</small></button>
    <button class="mode-card ${CR.mode === "new" ? "on" : ""}" data-k="mode" data-v="new"><span class="mc-art">${renderFlag(CR.party.flag, [CR.party.color, CR.party.c2, CR.party.c3], { round: 4 })}</span><b>Kendi partini kur</b><small>Liderini ve partini tasarla. Sıfırdan teşkilat kur, 41 ilde örgütlen ve %7 barajını aş.</small></button>
  </div>
  <p class="muted cr-note">Gerçek siyasetçiler oyunda temsilî çizimlerle yer alır. Başlangıçtan sonraki olaylar, açıklamalar ve sonuçlar kurgudur; gerçek kişilerin görüşlerini yansıtmaz.</p>`;
}
const crMayors = (k) => Object.values(MAY_NOW).filter((v) => v === k).length;
function crHazine(k) {
  const pass = Object.values(REAL_2023).filter((v) => v >= 0.07).reduce((a, b) => a + b, 0);
  const v = REAL_2023[k] || 0;
  return v >= 0.03 ? (v / pass) * HAZINE_POOL_2027 : 0;
}
function crRealHint(r) {
  if (r.id === "akp") return "İktidar · Erdoğan iki dönemini doldurdu";
  if (r.poll >= 0.15) return "Ana muhalefet adayı";
  if (r.poll >= 0.07) return "Baraj sınırında";
  return "Zor · barajın altında";
}
function crGercek() {
  const R = realDef(CR.real);
  const card = (r) => `<button class="rp-card ${CR.real === r.id ? "on" : ""}" data-k="real" data-v="${r.id}" style="--pc:${r.color}">
    <span class="rp-top">${renderLogo(r, 36)}<span><b>${esc(r.short)}</b><small>${esc(r.leader.name)}</small></span></span>
    <span class="rp-kv"><span><em>Anket</em>${fmtPct(r.poll)}</span><span><em>Vekil</em>${r.seats}</span><span><em>Belediye</em>${crMayors(r.mayKey)}</span></span>
    <small class="rp-hint">${crRealHint(r)}</small></button>`;
  const hz = crHazine(R.id);
  return `
  <div class="rp-grid">${REAL_PARTIES.map(card).join("")}</div>
  <div class="rp-detail" style="--pc:${R.color}">
    <div class="rp-dh"><b>${esc(R.name)}</b><small>${esc(R.leader.title)}: ${esc(R.leader.name)}${R.leader.co ? ` ve ${esc(R.leader.co)}` : ""}</small></div>
    <p>${esc(R.blurb)}</p>
    <div class="kv k3 rp-dkv"><div><div class="k">Kayıtlı üye</div><div class="v sm">${fmtInt(R.members)}</div></div><div><div class="k">Hazine yardımı (2027)</div><div class="v sm">${hz ? fmtMoney(hz) : "Yok"}</div></div><div><div class="k">Kasadaki birikim</div><div class="v sm">${fmtMoney(R.reserve)}</div></div></div>
    ${hz ? "" : `<p class="muted rp-warn">${R.id === "yeni" ? "Son genel seçime girmediği için Hazine yardımı alamaz; bağış ve aidatla yaşar." : "Son genel seçimde %3'e ulaşamadığı için Hazine yardımı alamaz."}</p>`}
  </div>`;
}
function crBaslaReal() {
  const R = realDef(CR.real);
  return `
  <div class="summary">
    <div class="line"><span>Parti</span><b>${esc(R.name)}</b></div>
    <div class="line"><span>${esc(R.leader.title)}</span><b>${esc(R.leader.name)}${R.leader.co ? ` · ${esc(R.leader.co)}` : ""}</b></div>
    <div class="line"><span>Meclis</span><b>${R.seats} milletvekili / 600</b></div>
    <div class="line"><span>Anket ortalaması</span><b>${fmtPct(R.poll)}</b></div>
    <div class="line"><span>Belediyeler</span><b>${crMayors(R.mayKey)} il</b></div>
    <div class="line"><span>Program</span><b>${R.issues.map((k) => ISSUES[k]).join(", ")}</b></div>
  </div>
  <div class="field" style="margin-top:18px"><span class="lab">Zorluk <span class="hint">· rakiplerin ne kadar sert oynadığı</span></span>${chipRow("diff", Object.entries(DIFFICULTY).map(([k, d]) => [k, d.name]), CR.difficulty)}</div>
  <div class="field"><span class="lab">Öğretici</span>${chipRow("tut", [["on", "İlk aylarda yol göster"], ["off", "Kapalı"]], CR.tutorial || "on")}</div>
  <p class="muted" style="font-size:15px">Oyun Ocak 2027'de başlar. Cumhurbaşkanlığı ve milletvekili seçimi Mayıs 2028, yerel seçim Mart 2029. Meclis 360 oyla erken seçim kararı alabilir.</p>`;
}
function startRealGame() {
  newGame({ real: CR.real, difficulty: CR.difficulty, tutorial: CR.tutorial !== "off" });
  saveGame();
  SFX.fanfare();
  startGameUI();
  const P = PL(), G = party(S.president), ns = nationalShares();
  const goal = S.president === "p"
    ? `Cumhurbaşkanı ${esc(S.presLeader)} iki dönemini doldurdu. Olağan seçimde yeniden aday olamaz: ya Meclis'ten 360 oyla erken seçim kararı çıkarırsın ya da seçim yaklaşırken partiden bir aday belirlersin. Ekonomi ve enflasyon da senin sorumluluğunda.`
    : ns.p >= 0.15
    ? `Hedefin iktidar: ${esc(ek(G.short, "i"))} Mayıs 2028'de geçmek. Seçmen gruplarına tutumlarını belirle, ittifak kur ve cumhurbaşkanlığı ikinci turuna kal.`
    : `Hedefin %7 barajını aşmak: tek başına ya da bir ittifakla. Güçlü olduğun illere yatırım yap, seçmen gruplarına tutumlarını belirle.`;
  setTimeout(() => openModal(`<div class="modal-hero"><div class="mi">${renderLogo(P, 56)}</div><div><small>${fmtDate(S.date.y, S.date.m)} · ${esc(P.leader.title || "Genel Başkan")}</small><h2>${esc(P.leader.name)}</h2></div></div>
  <div class="modal-body"><p>${esc(P.name)} Meclis'te <b>${S.parliament.p || 0}</b> milletvekiliyle, anketlerde <b>${fmtPct(ns.p)}</b> ile. Kasada ${fmtMoney(S.money)} var${hazineYearly("p", 2028) ? `; seçim yılı olan 2028'de Hazine yardımı üç katına çıkacak` : ""}.</p><p>${goal}</p><p class="muted">Yol haritası: ${goalCount() ? `partinin geçtiği ${goalCount()} aşama tamamlanmış sayılır; ` : ""}sıradaki hedef <b>${esc(goalCurrent().n)}</b>.</p>${goalTrackHTML("gl-intro")}</div>
  <div class="modal-foot"><button class="btn" data-help>Nasıl oynanır?</button><button class="btn" data-goals>${icon("map", 16)} Yol haritası</button><button class="btn primary" data-close>Başla</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelector("[data-goals]").addEventListener("click", () => { closeModal(); openGoals(); });
    root.querySelector("[data-help]").addEventListener("click", () => { closeModal(); openHelp(); });
  }), 350);
}

function startNewGame() {
  const L = CR.leader, P = CR.party;
  if (takenShort(P.short.trim())) { toast("Bu kısaltma bir rakip partide kullanılıyor; Parti adımından değiştir.", "bad"); CR.step = 2; renderCreator(); return; }
  if (!L.name.trim() || !P.name.trim() || !P.short.trim()) { toast("Lütfen lider ve parti adını doldur.", "bad"); CR.step = !L.name.trim() ? 0 : 2; renderCreator(); return; }
  // harcanmamış puanları otomatik dağıt
  while (crPointsLeft() > 0) { const s = STATS.map((x) => x.id).find((id) => crStats()[id] < 10); if (!s) break; L.alloc[s]++; }
  newGame({
    difficulty: CR.difficulty, tutorial: CR.tutorial !== "off",
    leader: { name: L.name.trim(), gender: L.gender, age: L.age, birth: L.birth, bg: L.bg, stats: crStats(), look: { ...L.look, gender: L.gender, age: L.age } },
    party: { name: P.name.trim(), short: P.short.trim(), slogan: P.slogan.trim(), color: P.color, c2: P.c2, c3: P.c3, flag: { ...P.flag }, ideo: P.ideo.slice(), issues: P.issues.slice(), hq: P.hq },
  });
  saveGame();
  SFX.fanfare();
  startGameUI();
  setTimeout(() => openModal(`<div class="modal-hero"><div class="mi">${renderLogo(PL(), 56)}</div><div><small>${fmtDate(S.date.y, S.date.m)}</small><h2>${esc(PL().name)} kuruldu</h2></div></div>
  <div class="modal-body"><p>Genel merkezin ${PROVS[PL().hq].name}. Anketlerde ${fmtPct(nationalShares().p)} ile başlıyorsun. İktidarda ${esc(party(S.president).name)} var.</p><p>Yol haritan dört aşamalı: <b>partini kur</b>, <b>belediyeleri kazan</b>, <b>Cumhurbaşkanı ol</b> ve <b>Türkiye'yi yönet</b>. İlk hedefin 41 ilde teşkilat kurmak ve anketlerde %7 barajını aşmak. Haritadan bir il seç ve başla.</p>${goalTrackHTML("gl-intro")}</div>
  <div class="modal-foot"><button class="btn" data-help>Nasıl oynanır?</button><button class="btn" data-goals>${icon("map", 16)} Yol haritası</button><button class="btn primary" data-close>Başla</button></div>`, (root) => {
    root.querySelector("[data-close]").addEventListener("click", closeModal);
    root.querySelector("[data-goals]").addEventListener("click", () => { closeModal(); openGoals(); });
    root.querySelector("[data-help]").addEventListener("click", () => { closeModal(); openHelp(); });
  }), 350);
}
