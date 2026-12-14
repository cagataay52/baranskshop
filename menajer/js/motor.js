/* Bonservis — oyun motoru */
"use strict";
let G = null;
const KAYIT = "bonservis-kayit-v1";
const ILK_SEZON = 2026;
const LIG_BASLA = 6;
const SEZON_SONU = 46;
const OFIS = [
  { ad: "Ev ofisi", kap: 5, kira: 400, bedel: 0 },
  { ad: "Küçük büro", kap: 10, kira: 2500, bedel: 60000 },
  { ad: "Plaza katı", kap: 20, kira: 9000, bedel: 350000 },
  { ad: "Genel merkez", kap: 40, kira: 25000, bedel: 1500000 },
];
const BOLGE = { tr: "Süper Lig", en: "Premier League", es: "LaLiga", it: "Serie A", de: "Bundesliga", fr: "Ligue 1", genc: "Genç yetenekler (21 yaş altı)", serbest: "Serbest oyuncular", liste: "İzleme listem" };
const HEDEF_KADRO = { GK: 3, CB: 5, RB: 2, LB: 2, DM: 2, CM: 3, AM: 2, RW: 2, LW: 2, ST: 3 };

/* ---------- temel sorgular ---------- */
const aw = () => (G.season - ILK_SEZON) * 52 + G.week;
const tarih = (a) => haftaTarih(ILK_SEZON + Math.floor(a / 52), a % 52);
function pencere(w = G.week) { w = ((w % 52) + 52) % 52; if (w <= 8) return "yaz"; if (w >= 26 && w <= 30) return "kis"; return null; }
function pencereKalan() {
  const w = G.week;
  if (w <= 8) return 8 - w + 1;
  if (w >= 26 && w <= 30) return 30 - w + 1;
  return 0;
}
const takim = (id) => G.t[id];
const oyuncu = (id) => G.p[id];
const ajansAd = (ag) => ag === 1 ? G.ag.ad : ag >= 2 ? G.rv[ag - 2].ad : "Menajeri yok";
const musteriler = () => G.p.filter((p) => p.ag === 1 && !p.ret);
const grup = (pos) => MEVKI[pos].g;

function kadro(tid) {
  if (!G._idx) idxKur();
  return G._idx[tid] || [];
}
function idxKur() {
  G._idx = {};
  for (const p of G.p) if (!p.ret && p.t >= 0) (G._idx[p.t] = G._idx[p.t] || []).push(p.id);
  G._xi = {}; G._str = {};
}
function kirliIdx() { G._idx = null; G._xi = {}; G._str = {}; }

function deger(p) {
  let v = 1e6 * Math.exp((p.ovr - 60) / 6.2);
  const a = p.age;
  const yf = a <= 21 ? 1.1 : a <= 27 ? 1 : a === 28 ? 0.9 : a === 29 ? 0.8 : a === 30 ? 0.68 : a === 31 ? 0.55 : a === 32 ? 0.44 : a === 33 ? 0.33 : a === 34 ? 0.24 : 0.15;
  v *= yf;
  if (a <= 23) v *= 1 + Math.max(0, p.pot - p.ovr) * 0.035;
  if (p.t >= 0 && p.ce - G.season <= 1) v *= 0.78;
  if (p.inj > 4) v *= 0.9;
  return v < 1e6 ? Math.round(v / 25e3) * 25e3 : Math.round(v / 1e5) * 1e5;
}
function maasBeklenti(p, tid) {
  const t = G.t[tid];
  const v = 2500 * Math.exp((p.ovr - 60) / 6.8) * LIG_MAAS[t.lg] * (0.6 + t.rep / 100 * 0.8);
  return Math.max(500, Math.round(v / 50) * 50);
}
function butceHesap(lg, rep) { return Math.round(LIG_PARA[lg] * Math.pow(rep / 100, 3) * 220e6 * rf(0.85, 1.15) / 1e5) * 1e5; }

/* ---------- dünya kurulumu ---------- */
function isimUret(nat) {
  let k = HAVUZ_ULKE[nat];
  if (!k) k = AF_NAT.includes(nat) ? "AF" : "EN";
  const [a, s] = ISIM[k];
  const A = a.split(" "), S = k === "NL" ? s.split(/ (?=[A-Zd])/) : s.split(" ");
  return sec(A) + " " + sec(S);
}
function rastgeleUyruk(ligNat) {
  const r = R();
  if (r < 0.62) return ligNat;
  if (r < 0.72) return "BR";
  if (r < 0.86) return sec(AF_NAT);
  return sec(["ES", "FR", "PT", "NL", "AR", "DE", "IT", "EN", "TR"]);
}
function ekle(o) {
  const p = Object.assign({ id: G.p.length, t: -1, w: 0, ce: 0, ag: 0, ae: 0, fee: 0, hap: 60, kn: 5, apps: 0, gl: 0, as: 0, rt: 0, inj: 0, real: 0, ret: 0, kar: [], mood: rf(-1, 1), sad: -99 }, o);
  G.p.push(p);
  return p;
}
function potHesap(age, ovr) {
  let p = ovr + Math.max(0, 25 - age) * 1.8;
  if (age <= 21) p += ri(0, 3);
  return Math.min(95, Math.round(p));
}
function uretOyuncu(nat, pos, age, seviye, tid) {
  let ovr = seviye - ri(2, 12) - (age < 20 ? ri(3, 8) : 0);
  ovr = kis(ovr, 44, 84);
  let pot;
  if (age <= 21) pot = ovr + ri(4, 17) + (R() < 0.07 ? ri(6, 14) : 0);
  else pot = ovr + Math.max(0, 24 - age) * 1.5 + ri(0, 3);
  return ekle({ n: isimUret(nat), pos, age, ovr, pot: Math.min(94, Math.round(pot)), nat, t: tid });
}
function gencYas() { const r = R(); return r < 0.35 ? ri(17, 20) : r < 0.75 ? ri(21, 26) : ri(27, 32); }

function dunyaKur(o) {
  G = {
    v: 1, season: ILK_SEZON, week: 0,
    ag: { ad: o.ajans, sahip: o.sahip, us: o.us, cash: o.zor ? 120000 : 250000, rep: 12, ofis: 0, top: 0, trs: 0, enb: 0, sk: 0 },
    t: [], p: [], rv: RAKIPLER.map((r) => ({ ad: r.ad, rep: r.rep })),
    sc: [], scHavuz: [], rap: [], liste: [], tek: [], sun: [], in: [], led: [], hist: [], bas: {}, fx: {}, ozet: null, son: null, msgId: 1, tekId: 1,
  };
  for (const L of LIGLER) {
    for (const row of L.takimlar) {
      const [kod, ad, kisa, c1, c2, rep, txt] = row;
      const tid = G.t.length;
      G.t.push({ id: tid, kod, n: ad, s: kisa, lg: L.id, c1, c2, rep, bud: butceHesap(L.id, rep), st: [0, 0, 0, 0, 0, 0, 0], frm: "" });
      for (const s of txt.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
        const [n, pos, age, ovr, nat] = s.split("|");
        ekle({ n, pos, age: +age, ovr: +ovr, pot: potHesap(+age, +ovr), nat, t: tid, real: 1 });
      }
    }
  }
  // eksik mevkileri kurgusal oyuncularla tamamla
  for (const t of G.t) {
    const L = LIGLER.find((l) => l.id === t.lg);
    const say = {};
    for (const p of G.p) if (p.t === t.id) say[p.pos] = (say[p.pos] || 0) + 1;
    const sev = 52 + t.rep * 0.25;
    for (const pos of MEVKI_SIRA) for (let i = say[pos] || 0; i < HEDEF_KADRO[pos]; i++) uretOyuncu(rastgeleUyruk(L.nat), pos, gencYas(), sev, t.id);
  }
  // serbest oyuncular
  for (let i = 0; i < 80; i++) {
    const L = sec(LIGLER);
    uretOyuncu(rastgeleUyruk(L.nat), sec(MEVKI_SIRA), ri(18, 33), ri(60, 76), -1);
  }
  // maaş, sözleşme, menajer, bilgi
  const usLig = o.us;
  for (const p of G.p) {
    if (p.t >= 0) {
      p.w = Math.round(maasBeklenti(p, p.t) * rf(0.8, 1.15) / 50) * 50;
      p.ce = G.season + (p.real ? ri(1, 5) : ri(1, 4));
    }
    if (p.real) {
      if (R() < 0.93) {
        const lim = p.ovr >= 83 ? 4 : p.ovr >= 76 ? 8 : G.rv.length;
        p.ag = 2 + ri(0, lim - 1);
        p.ae = G.season + ri(1, 3);
      }
      p.kn = kis(Math.round(35 + (p.ovr - 65) * 2.6), 15, 86);
    } else {
      if (R() < (p.age <= 20 ? 0.25 : 0.5)) { p.ag = 2 + ri(4, G.rv.length - 1); p.ae = G.season + ri(1, 3); }
      p.kn = 4;
    }
    if (p.t >= 0 && G.t[p.t].lg === usLig) p.kn = Math.min(90, p.kn + 15);
  }
  // başlangıç müşterileri
  const kucuk = G.t.filter((t) => t.lg === usLig).sort((a, b) => a.rep - b.rep).slice(0, 8);
  for (let i = 0; i < 2; i++) {
    const t = sec(kucuk);
    const L = LIGLER.find((l) => l.id === usLig);
    const p = ekle({ n: isimUret(L.nat), pos: sec(["CB", "CM", "RW", "ST", "LB", "AM"]), age: ri(18, 20), ovr: ri(58, 63), pot: ri(73, 80), nat: L.nat, t: t.id });
    p.w = maasBeklenti(p, t.id); p.ce = G.season + ri(2, 3);
    p.ag = 1; p.fee = 10; p.ae = G.season + 2; p.kn = 100; p.hap = 68;
  }
  // ilk scout
  G.sc.push(yeniScout(usLig, 7));
  scoutHavuzu();
  fiksturKur();
  idxKur();
  mesaj("mesaj", "Şirket kuruldu", `${G.ag.ad} kapılarını açtı. Elinde iki genç müşteri ve bir scout var. Yaz transfer dönemi açık: scout raporlarını izle, temsil edeceğin oyuncuları bul, kulüplere tanıt.`);
  mesaj("mesaj", "Nasıl oynanır", "Her hafta \"Haftayı oynat\" düğmesine bas. Scoutların oyuncu izler, kulüpler müşterilerine teklif yapar, maçlar oynanır. Gelirin müşterilerinin maaşından aldığın komisyon ve transferlerden aldığın menajerlik payıdır. Ofis kirası ve scout maaşları her hafta kasadan çıkar.");
  kaydet();
}

/* ---------- scoutlar ---------- */
function yeniScout(bolge, beceri) {
  const nat = sec(["TR", "TR", "EN", "ES", "IT", "DE", "FR", "BR", "PT"]);
  const s = beceri || kis(Math.round(rf(3, 19)), 1, 20);
  return { id: hash(R() * 1e9) % 1e6, n: isimUret(nat), nat, sk: s, b: bolge || sec(["tr", "en", "es", "it", "de", "fr", "genc"]), w: Math.round((500 + s * s * 12) / 50) * 50, uz: sec(["tr", "en", "es", "it", "de", "fr", "genc"]) };
}
function scoutHavuzu() { G.scHavuz = Array.from({ length: 5 }, () => yeniScout()); }
function scoutAl(i) {
  const s = G.scHavuz[i];
  if (!s) return "Aday bulunamadı.";
  const bedel = s.w * 4;
  if (G.sc.length >= 2 + G.ag.ofis * 2) return "Ofisin bu kadar scout taşıyamıyor. Ofisi büyüt.";
  if (G.ag.cash < bedel) return "Kasada imza parası için yeterli para yok.";
  G.ag.cash -= bedel;
  s.b = s.uz;
  G.sc.push(s);
  G.scHavuz.splice(i, 1);
  defter("Scout imza parası", -bedel);
  return null;
}
function scoutCikar(id) { G.sc = G.sc.filter((s) => s.id !== id); }

function bolgeOyunculari(b) {
  if (b === "liste") return G.liste.map(oyuncu).filter((p) => p && !p.ret && p.ag !== 1);
  if (b === "genc") return G.p.filter((p) => !p.ret && p.ag !== 1 && p.age <= 21);
  if (b === "serbest") return G.p.filter((p) => !p.ret && p.ag !== 1 && p.t < 0);
  return G.p.filter((p) => !p.ret && p.ag !== 1 && p.t >= 0 && G.t[p.t].lg === b);
}
function scoutHafta() {
  let yeni = 0;
  for (const s of G.sc) {
    const aday = bolgeOyunculari(s.b);
    if (!aday.length) continue;
    const n = 3 + Math.floor(s.sk / 4);
    const us = 0.4 + s.sk / 18;
    for (let i = 0; i < n; i++) {
      // iyi scout potansiyeli yüksek oyuncuları daha sık fark eder
      let best = null, bw = -1;
      for (let k = 0; k < 6; k++) {
        const p = sec(aday);
        const w = Math.pow(Math.max(1, p.pot - 50), us) * rf(0.5, 1.5) * (p.kn >= 95 ? 0.2 : 1);
        if (w > bw) { bw = w; best = p; }
      }
      const p = best;
      const once = p.kn;
      p.kn = Math.min(100, p.kn + 8 + s.sk * 1.6);
      if (once < 55 && p.kn >= 55 && (p.pot >= 72 || p.ovr >= 72)) {
        G.rap = G.rap.filter((r) => r.pid !== p.id);
        G.rap.unshift({ pid: p.id, a: aw(), s: s.n, sk: s.sk });
        yeni++;
      }
    }
  }
  G.rap = G.rap.slice(0, 80);
  if (yeni) mesaj("scout", `${yeni} yeni scout raporu`, "Scoutların bu hafta dikkat çeken oyuncular buldu. Scout sekmesinden raporları incele.");
}

/* Bilgi düzeyine göre tahmini güç aralığı */
function tahmin(p, alan) {
  if (p.ag === 1 || p.kn >= 96) { const v = Math.round(p[alan]); return [v, v]; }
  const err = Math.round((100 - p.kn) / (alan === "pot" ? 8 : 12));
  const sapma = (hash(p.id * 7 + (alan === "pot" ? 3 : 1)) % (2 * err + 1)) - err;
  const v = Math.round(p[alan]);
  return [kis(v + sapma - err, 30, 99), kis(v + sapma + err, 30, 99)];
}
function raporNotu(p) {
  const [a, b] = tahmin(p, "pot");
  const m = (a + b) / 2;
  return m >= 86 ? "A" : m >= 81 ? "B" : m >= 76 ? "C" : "D";
}

/* ---------- maçlar ---------- */
function fiksturKur() {
  G.fx = {};
  for (const L of LIGLER) {
    const ids = G.t.filter((t) => t.lg === L.id).map((t) => t.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = ri(0, i); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const n = ids.length, tur = [];
    const arr = ids.slice();
    for (let r = 0; r < n - 1; r++) {
      const m = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i], b = arr[n - 1 - i];
        m.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
      tur.push(m);
      arr.splice(1, 0, arr.pop());
    }
    G.fx[L.id] = tur.concat(tur.map((m) => m.map(([a, b]) => [b, a])));
  }
}
const SLOT = ["GK", "CB", "CB", "ST", "AM", "DM", "CM", "RW", "LW", "RB", "LB"];
function uyum(pos, slot) {
  if (pos === slot) return 0;
  if (pos === "GK" || slot === "GK") return 40;
  if (grup(pos) === grup(slot)) return (slot === "CB" && pos !== "CB") || (pos === "CB") ? 5 : 3;
  return 10;
}
function ilk11(tid) {
  if (G._xi && G._xi[tid]) return G._xi[tid];
  const sq = kadro(tid).map(oyuncu).filter((p) => p.inj === 0);
  const al = new Set(), xi = [];
  for (const slot of SLOT) {
    let b = null, bs = -1e9;
    for (const p of sq) {
      if (al.has(p.id)) continue;
      const s = p.ovr - uyum(p.pos, slot);
      if (s > bs) { bs = s; b = p; }
    }
    if (b) { al.add(b.id); xi.push(b.id); }
  }
  G._xi[tid] = xi;
  G._str[tid] = xi.length ? xi.reduce((s, id) => s + G.p[id].ovr, 0) / xi.length - (11 - xi.length) * 3 : 40;
  return xi;
}
function guc(tid) { ilk11(tid); return G._str[tid]; }
function poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; }
function agirlikSec(ps, f) {
  let top = 0; const w = ps.map((p) => { const x = f(p); top += x; return x; });
  let r = R() * top;
  for (let i = 0; i < ps.length; i++) { r -= w[i]; if (r <= 0) return ps[i]; }
  return ps[ps.length - 1];
}
const GOL_W = { GK: 0, CB: 0.5, RB: 0.6, LB: 0.6, DM: 1, CM: 2, AM: 4, RW: 5, LW: 5, ST: 7.5 };
const ASIST_W = { GK: 0.05, CB: 0.4, RB: 1.5, LB: 1.5, DM: 1, CM: 2.5, AM: 4.5, RW: 4, LW: 4, ST: 2.5 };
function macOyna(h, a) {
  const xh = ilk11(h).map(oyuncu), xa = ilk11(a).map(oyuncu);
  const sh = guc(h), sa = guc(a);
  const lh = kis(1.32 * Math.exp((sh - sa + 1.5) / 18), 0.25, 3.6), la = kis(1.32 * Math.exp((sa - sh - 1.5) / 18), 0.2, 3.4);
  const gh = poisson(lh), ga = poisson(la);
  const taraf = (xi, g, yen, str) => {
    const gol = {}, as = {};
    for (let i = 0; i < g; i++) {
      const sc = agirlikSec(xi, (p) => GOL_W[p.pos] * Math.pow(p.ovr / 70, 3));
      gol[sc.id] = (gol[sc.id] || 0) + 1;
      if (R() < 0.75) {
        const ad = agirlikSec(xi.filter((p) => p !== sc), (p) => ASIST_W[p.pos] * Math.pow(p.ovr / 70, 3));
        if (ad) as[ad.id] = (as[ad.id] || 0) + 1;
      }
    }
    const sonuc = g > yen ? 0.4 : g < yen ? -0.35 : 0;
    for (const p of xi) {
      p.apps++;
      p.gl += gol[p.id] || 0; p.as += as[p.id] || 0;
      let r = 6.4 + sonuc + (gol[p.id] || 0) * 0.9 + (as[p.id] || 0) * 0.5 + (p.ovr - str) / 15 + gauss() * 0.45;
      if (p.pos === "GK" && yen === 0) r += 0.6;
      if (grup(p.pos) === "DF" && yen === 0) r += 0.3;
      p.rt += kis(r, 4.5, 10);
      if (R() < 0.006) { p.inj = ri(1, 8); if (p.ag === 1) mesaj("mesaj", `${p.n} sakatlandı`, `${p.n} maçta sakatlandı, yaklaşık ${p.inj} hafta forma giyemeyecek.`, p.id); }
    }
  };
  taraf(xh, gh, ga, sh); taraf(xa, ga, gh, sa);
  const st = (t, f, k) => { const s = G.t[t].st; s[0]++; s[4] += f; s[5] += k; if (f > k) { s[1]++; s[6] += 3; } else if (f === k) { s[2]++; s[6]++; } else s[3]++; G.t[t].frm = (G.t[t].frm + (f > k ? "G" : f === k ? "B" : "M")).slice(-5); };
  st(h, gh, ga); st(a, ga, gh);
  return [gh, ga];
}
function ligHaftasi() {
  const r = G.week - LIG_BASLA;
  const sonuc = [];
  for (const L of LIGLER) {
    const fx = G.fx[L.id];
    if (r < 0 || r >= fx.length) continue;
    for (const [h, a] of fx[r]) { const [x, y] = macOyna(h, a); sonuc.push({ lg: L.id, h, a, x, y }); }
  }
  G.son = sonuc;
}
function puanDurumu(lg) {
  return G.t.filter((t) => t.lg === lg).sort((a, b) => b.st[6] - a.st[6] || (b.st[4] - b.st[5]) - (a.st[4] - a.st[5]) || b.st[4] - a.st[4] || a.n.localeCompare(b.n, "tr"));
}

/* ---------- gelişim ---------- */
function gelisim() {
  for (const p of G.p) {
    if (p.ret) continue;
    const tm = p.t >= 0 ? G.t[p.t].st[0] : 0;
    const oyn = p.t < 0 ? 0.15 : tm < 3 ? 0.55 : kis(p.apps / tm, 0, 1);
    const gap = Math.max(0, p.pot - p.ovr);
    let d;
    if (p.age <= 23) d = gap * (0.016 + 0.024 * oyn) + gauss() * 0.15;
    else if (p.age <= 27) d = gap * (0.012 + 0.012 * oyn) + gauss() * 0.15;
    else if (p.age <= 30) d = gauss() * 0.2 - 0.05;
    else if (p.age <= 32) d = -0.25 + gauss() * 0.2;
    else d = -0.55 + gauss() * 0.25;
    if (p.age <= 21 && R() < 0.15) p.pot = kis(p.pot + gauss() * 1.2, 40, 96);
    p.ovr = kis(Math.round((p.ovr + d) * 10) / 10, 35, 95);
    if (p.ovr > p.pot) p.pot = Math.round(p.ovr);
  }
}

/* ---------- mesajlar ve defter ---------- */
function mesaj(tip, b, m, pid, oid) {
  G.in.unshift({ id: G.msgId++, a: aw(), tip, b, m, pid: pid ?? null, oid: oid ?? null, ok: 0 });
  if (G.in.length > 160) G.in.length = 160;
}
function defter(ne, tutar) {
  let h = G.led[0];
  if (!h || h.a !== aw()) { h = { a: aw(), gel: 0, gid: 0, k: [] }; G.led.unshift(h); if (G.led.length > 60) G.led.length = 60; }
  if (tutar >= 0) h.gel += tutar; else h.gid -= tutar;
  h.k.push([ne, tutar]);
}

/* ---------- itibar ve sıralama ---------- */
function ajansDegerleri() {
  const top = new Array(G.rv.length + 2).fill(0), say = new Array(G.rv.length + 2).fill(0);
  for (const p of G.p) if (!p.ret && p.ag > 0) { top[p.ag] += deger(p); say[p.ag]++; }
  const liste = [{ ag: 1, ad: G.ag.ad, v: top[1], n: say[1], biz: 1 }];
  G.rv.forEach((r, i) => liste.push({ ag: i + 2, ad: r.ad, v: top[i + 2], n: say[i + 2] }));
  return liste.sort((a, b) => b.v - a.v);
}
function itibarGuncelle() {
  const v = musteriler().reduce((s, p) => s + deger(p), 0);
  const hedef = kis(10 + 18 * Math.log10(1 + v / 1e6), 5, 92);
  G.ag.rep = kis(G.ag.rep + (hedef - G.ag.rep) * 0.015, 1, 100);
}
function itibarEkle(x) { G.ag.rep = kis(G.ag.rep + x * (1 - G.ag.rep / 125), 1, 100); }

/* ---------- temsil (oyuncuyla anlaşma) ---------- */
function ihtiyacItibar(p) { return kis((p.ovr - 58) * 2.6 + Math.max(0, p.pot - p.ovr) * 0.5, 0, 100); }
function temsilEngel(p, yenileme) {
  if (p.ret) return "Oyuncu futbolu bıraktı.";
  if (!yenileme && p.ag === 1) return "Zaten müşterin.";
  if (!yenileme && p.ag > 1 && p.ae > G.season + 1) return `${ajansAd(p.ag)} ile sözleşmesi ${p.ae} yazına kadar sürüyor. Son yılına girmeden görüşmeye yanaşmaz.`;
  if (!yenileme && musteriler().length >= OFIS[G.ag.ofis].kap) return `Ofisin en fazla ${OFIS[G.ag.ofis].kap} müşteri taşıyabilir. Ajans sekmesinden ofisi büyüt.`;
  if (aw() - p.sad < 4) return "Kısa süre önce seni geri çevirdi. Birkaç hafta beklemen gerek.";
  return null;
}
function temsilSkor(p, fee, bonus, yil, yenileme) {
  const need = ihtiyacItibar(p);
  let s;
  if (yenileme) s = (p.hap - 50) / 12 + (G.ag.rep - need) / 16 + 0.8;
  else s = (G.ag.rep - need) / 9;
  s += (10 - fee) * 0.32;
  s += Math.min(3, bonus / Math.max(15000, p.w * 12) * 1.5);
  s += yil === 1 ? 0.25 : yil === 3 ? -0.25 : 0;
  if (!yenileme && p.ag > 1) s -= 0.6;
  if (p.t < 0) s += 1.2;
  if (p.kn >= 60) s += 0.35;
  s += p.mood * 0.3;
  return s;
}
function istekEtiketi(s) { return s > 2 ? ["Çok sıcak bakıyor", "iyi"] : s > 0.7 ? ["İkna olmaya yakın", "iyi"] : s > -0.4 ? ["Kararsız", "orta"] : s > -1.6 ? ["Soğuk", "kotu"] : ["Hiç ilgilenmiyor", "kotu"]; }
function temsilTeklif(pid, fee, bonus, yil, yenileme) {
  const p = oyuncu(pid);
  const e = temsilEngel(p, yenileme);
  if (e) return { ok: false, m: e };
  if (bonus > G.ag.cash) return { ok: false, m: "Kasada bu imza parası yok." };
  const gurultu = ((hash(p.id * 31 + Math.floor(aw() / 6)) % 1000) / 1000 - 0.5) * 1.6;
  const s = temsilSkor(p, fee, bonus, yil, yenileme) + gurultu;
  if (s <= 0) {
    p.sad = aw();
    if (yenileme) p.hap -= 4;
    return { ok: false, m: yenileme ? `${p.n} bu şartlarla devam etmek istemiyor. Birkaç hafta sonra tekrar dene; sözleşmen bitmeden anlaşmalısın.` : `${p.n} teklifini geri çevirdi. Komisyonu düşürmek, imza parası vermek ya da itibarını artırmak işe yarayabilir.` };
  }
  G.ag.cash -= bonus;
  if (bonus) defter(`${p.n} imza parası`, -bonus);
  const eskiAg = p.ag;
  p.ag = 1; p.fee = fee; p.ae = G.season + yil; p.kn = 100;
  p.hap = kis(p.hap + 10, 55, 90);
  G.liste = G.liste.filter((x) => x !== p.id);
  if (!yenileme) {
    itibarEkle(Math.min(3, deger(p) / 2e7 + 0.3));
    mesaj("mesaj", `${p.n} artık müşterin`, `${p.n} ${yil} yıllık menajerlik sözleşmesi imzaladı. Komisyon: maaşının %${fee}.${eskiAg > 1 ? " Önceki menajeri " + ajansAd(eskiAg) + "." : ""}`, p.id);
    basariKontrol();
  } else mesaj("mesaj", `${p.n} sözleşmesini uzattı`, `${p.n} seninle ${yil} yıl daha devam edecek.`, p.id);
  return { ok: true, m: yenileme ? `${p.n} sözleşmesini uzattı.` : `${p.n} ile anlaştın.` };
}
function birak(pid) {
  const p = oyuncu(pid);
  p.ag = 0; p.ae = 0; p.fee = 0;
  G.tek = G.tek.filter((o) => o.pid !== pid);
  itibarEkle(-1.5);
  mesaj("mesaj", `${p.n} ile yollar ayrıldı`, "Menajerlik sözleşmesini feshettin.", pid);
}

/* ---------- kulüp ilgisi ve teklifler ---------- */
function ilk11Mi(p) { return p.t >= 0 && ilk11(p.t).includes(p.id); }
function zayifHalka(tid, g) {
  const xi = ilk11(tid).map(oyuncu).filter((x) => grup(x.pos) === g);
  if (!xi.length) return 40;
  return Math.min(...xi.map((x) => x.ovr));
}
function baslarMi(p, tid) { return p.ovr >= zayifHalka(tid, grup(p.pos)) - 1; }
function satisFiyati(p) {
  if (p.t < 0) return 0;
  let k = ilk11Mi(p) ? 1.3 : 1.05;
  if (p.ce <= G.season + 1) k *= 0.75;
  if (p.age <= 21 && p.pot - p.ovr >= 8) k *= 1.15;
  return Math.round(deger(p) * k / 1e5) * 1e5;
}
function oyuncuIstegi(p, tid, ucret) {
  const t = G.t[tid], cur = p.t >= 0 ? G.t[p.t] : null;
  let s = (t.rep - (cur ? cur.rep : 40)) / 6;
  s += cur ? kis((ucret / Math.max(500, p.w) - 1) * 4, -4, 4) : 2;
  s += baslarMi(p, tid) ? 1 : -1.5;
  if (cur && !ilk11Mi(p)) s += 1;
  s += (50 - p.hap) / 25;
  if (cur && cur.lg === "tr" && t.lg !== "tr") s += 0.5;
  s += p.mood * 0.5;
  return s;
}
function oyuncuIstekEtiketi(s) { return s > 2 ? ["Bu transferi çok istiyor", "iyi"] : s > 0.5 ? ["Sıcak bakıyor", "iyi"] : s > -0.5 ? ["Kararsız", "orta"] : ["Gitmek istemiyor", "kotu"]; }

function kulupIlgisi(p, tid) {
  const t = G.t[tid];
  if (p.t === tid) return { s: -9, m: "Zaten bu kulübün oyuncusu." };
  const zh = zayifHalka(tid, grup(p.pos));
  const ort = guc(tid);
  let s = (p.ovr - zh) / 2;
  const genc = p.age <= 21 && p.pot >= ort + 2;
  if (genc) s += 3;
  if (!genc && ort > p.ovr + 5) return { s: -5, m: `${t.n}: "Oyuncu şu an seviyemizin altında."` };
  if (p.t >= 0 && satisFiyati(p) > t.bud * 1.1) return { s: -5, m: `${t.n}: "Bu bonservisi karşılayacak bütçemiz yok."` };
  if (p.age >= 33 && t.rep > 70) s -= 2;
  s += (G.ag.rep - 40) / 25 + gauss() * 1.2;
  if (s <= 0.5) return { s, m: `${t.n}: "Bu mevkide şu an ihtiyacımız yok."` };
  return { s, m: null };
}
function teklifOlustur(p, tid, tur) {
  const t = G.t[tid];
  const v = deger(p);
  const serbest = p.t < 0;
  const ucret = Math.round(maasBeklenti(p, tid) * rf(0.88, 1.08) / 50) * 50;
  const fee = serbest ? 0 : Math.round(Math.min(t.bud, v * rf(0.8, 1.12)) / 1e5) * 1e5;
  const o = {
    id: G.tekId++, pid: p.id, tid, tur: tur || "transfer", fee, w: ucret, yil: ri(2, 5),
    agf: Math.round(serbest ? ucret * rf(4, 9) : fee * rf(0.03, 0.055)),
    lim: { fee: Math.round(Math.min(t.bud, v * rf(1.05, 1.45))), w: Math.round(ucret * rf(1.1, 1.38)), agf: Math.round(serbest ? ucret * rf(10, 20) : Math.max(fee, v) * rf(0.07, 0.12)) },
    pat: rf(1.5, 3.5), son: aw() + 2, durum: "acik", tur2: 0,
  };
  if (tur === "yenile") {
    o.fee = 0; o.w = Math.round(Math.max(p.w, maasBeklenti(p, tid) * rf(0.95, 1.08)) / 50) * 50; o.yil = ri(2, 4);
    o.agf = Math.round(o.w * rf(3, 6)); o.lim = { fee: 0, w: Math.round(Math.max(p.w * 1.08, maasBeklenti(p, tid) * rf(1.1, 1.3))), agf: Math.round(o.w * rf(8, 14)) };
    o.son = aw() + 3;
  }
  G.tek.push(o);
  return o;
}
function teklifUret() {
  const pen = pencere(G.week + 1);
  for (const p of musteriler()) {
    const acik = G.tek.filter((o) => o.pid === p.id && o.durum === "acik" && o.tur === "transfer").length;
    if (acik >= 3) continue;
    if (!pen && p.t >= 0) continue;
    const form = p.apps ? (p.gl + p.as * 0.6) / p.apps : 0;
    let sans = (p.t < 0 ? 0.3 : 0.09) + form * 0.15 + Math.max(0, p.pot - p.ovr) / 160 + (p.hap < 35 ? 0.05 : 0) + G.ag.rep / 600;
    if (pen === "kis") sans *= 0.7;
    if (R() > sans) continue;
    const adaylar = G.t.filter((t) => t.id !== p.t && t.bud >= (p.t < 0 ? 0 : deger(p) * 0.85) && kulupIlgisi(p, t.id).s > 0.5);
    if (!adaylar.length) continue;
    const t = agirlikSec(adaylar, (t) => Math.pow(t.rep, 1.5));
    const o = teklifOlustur(p, t.id);
    mesaj("teklif", `${t.n}, ${p.n} için teklif yaptı`, `${t.n} ${o.fee ? para(o.fee) + " bonservis, " : ""}haftalık ${para(o.w)} maaş ve ${o.yil} yıllık sözleşme öneriyor. Menajerlik payı: ${para(o.agf)}.`, p.id, o.id);
  }
}
function tanit(pid, tids) {
  const p = oyuncu(pid);
  if (!pencere() && p.t >= 0) return "Transfer dönemi kapalı. Sözleşmeli oyuncular yalnızca transfer dönemlerinde tanıtılabilir; serbest oyuncular her zaman.";
  let n = 0;
  for (const tid of tids) {
    if (G.sun.some((s) => s.pid === pid && s.tid === tid)) continue;
    G.sun.push({ pid, tid, a: aw(), d: 0 });
    n++;
  }
  return n ? null : "Bu kulüplere zaten tanıttın.";
}
function sunumSonuclari() {
  for (const s of G.sun) {
    if (s.d || s.a > aw()) continue;
    s.d = 1;
    const p = oyuncu(s.pid);
    if (!p || p.ag !== 1) continue;
    if (!pencere(G.week + 1) && p.t >= 0) { mesaj("mesaj", `${G.t[s.tid].n} dönüş yapmadı`, "Transfer dönemi kapandığı için görüşme askıya alındı.", p.id); continue; }
    const r = kulupIlgisi(p, s.tid);
    if (r.s > 0.5) {
      const o = teklifOlustur(p, s.tid);
      mesaj("teklif", `${G.t[s.tid].n} ilgilendi: ${p.n}`, `Tanıtımın işe yaradı. ${G.t[s.tid].n} ${o.fee ? para(o.fee) + " bonservis ve " : ""}haftalık ${para(o.w)} maaş öneriyor.`, p.id, o.id);
    } else mesaj("mesaj", `${G.t[s.tid].n} ilgilenmedi`, `${p.n} için: ${r.m}`, p.id);
  }
  G.sun = G.sun.filter((s) => !s.d || aw() - s.a < 12);
}
function yenilemeIste(pid) {
  const p = oyuncu(pid);
  if (p.t < 0) return "Oyuncunun kulübü yok.";
  if (p.ce - G.season > 2) return "Sözleşmesinin bitmesine daha çok var; kulüp şimdi masaya oturmak istemiyor.";
  if (G.tek.some((o) => o.pid === pid && o.tur === "yenile" && o.durum === "acik")) return "Masada zaten bir yenileme teklifi var.";
  if (aw() - (p.yenA ?? -99) < 6) return "Kulüp yakın zamanda görüştü. Birkaç hafta sonra tekrar dene.";
  p.yenA = aw();
  const t = G.t[p.t];
  const ister = ilk11Mi(p) || (p.age <= 23 && p.pot >= guc(p.t)) || p.ovr >= guc(p.t) - 2;
  if (!ister || p.age >= 34) { mesaj("mesaj", `${t.n} yeni sözleşme düşünmüyor`, `${t.n}, ${p.n} için şu an yeni sözleşme önermiyor. Oyuncuya yeni kulüp bulmak gerekebilir.`, pid); return null; }
  const o = teklifOlustur(p, p.t, "yenile");
  mesaj("teklif", `${t.n} yeni sözleşme önerdi`, `${p.n} için haftalık ${para(o.w)} ve ${o.yil} yıl. Menajerlik payı: ${para(o.agf)}.`, pid, o.id);
  return null;
}

/* Pazarlık: kullanıcı maaş ve menajer payı ister */
function pazarlik(oid, w, agf) {
  const o = G.tek.find((x) => x.id === oid);
  if (!o || o.durum !== "acik") return { m: "Teklif artık geçerli değil." };
  const t = G.t[o.tid];
  o.tur2++;
  if (w <= o.lim.w && agf <= o.lim.agf) {
    o.w = Math.round(w); o.agf = Math.round(agf);
    return { m: `${t.n} şartlarını kabul etti. Şimdi anlaşmayı onaylayabilirsin.`, k: "iyi" };
  }
  const r = Math.max(w / o.lim.w, agf / Math.max(1, o.lim.agf));
  o.pat -= (r - 1) * 4 + 0.6;
  if (o.pat <= 0) {
    o.durum = "geri";
    mesaj("mesaj", `${t.n} masadan kalktı`, `${oyuncu(o.pid).n} için yaptığın talepler fazla bulundu, ${t.n} teklifini geri çekti.`, o.pid);
    return { m: `${t.n} taleplerini aşırı buldu ve teklifini geri çekti.`, k: "kotu" };
  }
  if (r < 1.25) {
    o.w = Math.min(Math.round(w), o.lim.w); o.agf = Math.min(Math.round(agf), o.lim.agf); o.son = Math.max(o.son, aw() + 1);
    return { m: `${t.n} son teklifini yaptı: haftalık ${para(o.w)}, menajerlik payı ${para(o.agf)}. Daha fazlasına çıkmayacaklar.`, k: "orta" };
  }
  o.w = Math.round(o.w + (o.lim.w - o.w) * 0.5); o.agf = Math.round(o.agf + (o.lim.agf - o.agf) * 0.5);
  return { m: `${t.n} karşı teklif yaptı: haftalık ${para(o.w)}, menajerlik payı ${para(o.agf)}.`, k: "orta" };
}
function teklifKabul(oid) {
  const o = G.tek.find((x) => x.id === oid);
  if (!o || o.durum !== "acik") return { m: "Teklif artık geçerli değil.", k: "kotu" };
  const p = oyuncu(o.pid), t = G.t[o.tid];
  if (o.tur === "yenile") {
    if (o.w < p.w * 0.97) { o.durum = "red"; p.hap -= 5; return { m: `${p.n} maaşının düşmesini kabul etmedi.`, k: "kotu" }; }
    const fark = o.w - p.w;
    p.w = o.w; p.ce = G.season + o.yil; p.hap = kis(p.hap + (fark > 0 ? 10 : 3), 0, 100);
    G.ag.cash += o.agf; G.ag.top += o.agf; defter(`${p.n} sözleşme yenileme payı`, o.agf);
    o.durum = "tamam";
    mesaj("mesaj", `${p.n} sözleşme imzaladı`, `${t.n} ile ${G.season + o.yil} yazına kadar uzattı. Haftalık ${para(o.w)}. Kasana ${para(o.agf)} girdi.`, p.id);
    return { m: `İmzalar atıldı. Kasaya ${para(o.agf)} girdi.`, k: "iyi" };
  }
  if (p.t >= 0 && !pencere()) { o.durum = "geri"; return { m: "Transfer dönemi kapandı.", k: "kotu" }; }
  const ist = oyuncuIstegi(p, o.tid, o.w);
  if (ist < -0.5) { o.durum = "red"; return { m: `${p.n} ${t.n} transferini istemedi. Maaşı artırmayı ya da başka kulüp bulmayı dene.`, k: "kotu" }; }
  let fee = o.fee;
  if (p.t >= 0) {
    const ask = satisFiyati(p);
    if (o.lim.fee < ask) { o.durum = "red"; mesaj("mesaj", `${G.t[p.t].n} satmadı`, `${G.t[p.t].n}, ${p.n} için ${t.n} teklifini yetersiz buldu.`, p.id); return { m: `${G.t[p.t].n} teklifi yetersiz buldu, ${t.n} daha fazlasını ödemeye yanaşmadı. Transfer olmadı.`, k: "kotu" }; }
    fee = Math.max(o.fee, ask);
  }
  transferYap(p, o.tid, fee, o.w, o.yil, o.agf, true);
  o.durum = "tamam";
  return { m: `Transfer tamam! ${p.n} artık ${t.n} oyuncusu. Kasaya ${para(o.agf)} girdi.`, k: "iyi" };
}
function teklifRed(oid) { const o = G.tek.find((x) => x.id === oid); if (o) o.durum = "red"; }

function transferYap(p, tid, fee, w, yil, agf, biz) {
  const eski = p.t;
  if (eski >= 0) G.t[eski].bud += Math.round(fee * 0.85);
  G.t[tid].bud -= fee;
  p.t = tid; p.w = w; p.ce = G.season + yil; p.tA = aw();
  p.hap = kis(p.hap + 12, 0, 100);
  G.hist.unshift({ a: aw(), pid: p.id, f: eski, to: tid, fee, biz: biz ? 1 : 0 });
  if (G.hist.length > 400) G.hist.length = 400;
  G.tek.forEach((o) => { if (o.pid === p.id && o.durum === "acik") o.durum = "gecersiz"; });
  kirliIdx();
  if (biz) {
    G.ag.cash += agf; G.ag.top += agf; G.ag.trs++; G.ag.enb = Math.max(G.ag.enb, fee);
    defter(`${p.n} transfer payı`, agf);
    itibarEkle(Math.min(7, fee / 1e7 + 0.8));
    mesaj("mesaj", `${p.n}, ${G.t[tid].n}'a transfer oldu`, `${eski >= 0 ? G.t[eski].n + "'dan " : "Serbest olarak "}${G.t[tid].n}'a. ${fee ? "Bonservis " + para(fee) + ". " : ""}Haftalık maaş ${para(w)}. Senin payın ${para(agf)}.`, p.id);
    basariKontrol();
  } else if (fee >= 25e6) {
    mesaj("haber", `${p.n} → ${G.t[tid].n}`, `${eski >= 0 ? G.t[eski].n : "Serbest"} → ${G.t[tid].n}, ${para(fee)}.`, p.id);
  }
}

/* ---------- yapay zekâ transferleri ---------- */
function aiTransferleri(n) {
  const hepsi = G.p.filter((p) => !p.ret && p.ag !== 1 && p.age <= 32);
  for (let i = 0; i < n; i++) {
    const al = agirlikSec(G.t, (t) => Math.max(1, t.bud / 1e6) * (t.rep / 50));
    if (al.bud < 1e6) continue;
    const xi = ilk11(al.id).map(oyuncu);
    if (!xi.length) continue;
    const zayif = xi.reduce((a, b) => (b.ovr < a.ovr ? b : a));
    let en = null, es = -1;
    for (let k = 0; k < 160; k++) {
      const p = sec(hepsi);
      if (p.t === al.id || grup(p.pos) !== grup(zayif.pos) || p.ovr < zayif.ovr + 3 || p.ret || aw() - (p.tA ?? -99) < 40) continue;
      if (p.t >= 0 && (G.t[p.t].rep > al.rep + 6 || (G.t[p.t].rep >= al.rep - 2 && ilk11Mi(p)))) continue;
      const fee = p.t < 0 ? 0 : satisFiyati(p);
      if (fee > al.bud) continue;
      const s = (p.ovr - zayif.ovr) / Math.max(1, fee / 1e6 + 2) + (p.pos === zayif.pos ? 1 : 0);
      if (s > es) { es = s; en = p; }
    }
    if (!en) continue;
    if (oyuncuIstegi(en, al.id, maasBeklenti(en, al.id)) < -0.5) continue;
    const fee = en.t < 0 ? 0 : Math.round(satisFiyati(en) * rf(1, 1.2) / 1e5) * 1e5;
    transferYap(en, al.id, Math.min(fee, al.bud), maasBeklenti(en, al.id), ri(2, 5), 0, false);
    hepsi.splice(hepsi.indexOf(en), 1);
  }
}
function kadroDuzenle() {
  idxKur();
  for (const t of G.t) {
    let sq = kadro(t.id).map(oyuncu);
    if (sq.length > 30) {
      sq.sort((a, b) => a.ovr - a.age * 0.2 - (b.ovr - b.age * 0.2));
      for (const p of sq.slice(0, sq.length - 28)) {
        if (p.ag === 1) continue;
        p.t = -1; p.w = 0; p.ce = 0;
      }
    }
    sq = G.p.filter((p) => p.t === t.id && !p.ret);
    const say = {};
    for (const p of sq) say[p.pos] = (say[p.pos] || 0) + 1;
    for (const pos of MEVKI_SIRA) {
      const eksik = Math.max(0, Math.min(HEDEF_KADRO[pos], 2) - (say[pos] || 0));
      for (let i = 0; i < eksik; i++) {
        const serbest = G.p.filter((p) => !p.ret && p.t < 0 && p.pos === pos && p.ag !== 1).sort((a, b) => b.ovr - a.ovr)[0];
        if (serbest && serbest.ovr >= 52 + t.rep * 0.2) { serbest.t = t.id; serbest.w = maasBeklenti(serbest, t.id); serbest.ce = G.season + ri(1, 3); }
        else { const p = uretOyuncu(rastgeleUyruk(LIGLER.find((l) => l.id === t.lg).nat), pos, ri(17, 19), 50 + t.rep * 0.25, t.id); p.w = maasBeklenti(p, t.id); p.ce = G.season + 3; }
      }
    }
  }
  kirliIdx();
}

/* ---------- müşteri mutluluğu ---------- */
function mutluluk() {
  for (const p of musteriler()) {
    let hedef;
    if (p.t < 0) hedef = 20;
    else {
      const tm = G.t[p.t].st[0];
      const oran = tm < 2 ? (ilk11Mi(p) ? 0.9 : 0.4) : p.apps / tm;
      hedef = 45 + (oran - 0.5) * 60 + (p.w > maasBeklenti(p, p.t) ? 6 : -4);
    }
    p.hap = kis(p.hap + (hedef - p.hap) * 0.08, 0, 100);
    if (p.hap < 28 && R() < 0.08) mesaj("mesaj", `${p.n} mutsuz`, p.t < 0 ? `${p.n} hâlâ kulüpsüz ve sabrı tükeniyor. Ona bir kulüp bul.` : `${p.n} süre alamıyor. Senden bir sonraki transfer döneminde kulüp bulmanı bekliyor.`, p.id);
  }
}

/* ---------- rakip ajanslar ---------- */
function rakipHafta() {
  for (const p of G.p) {
    if (p.ret || p.ag !== 0) continue;
    let c = 0.0015 + (p.pot >= 80 ? 0.008 : 0) + (p.ovr >= 74 ? 0.008 : 0) + (p.pot >= 86 ? 0.01 : 0);
    if (R() > c) continue;
    p.ag = 2 + ri(0, G.rv.length - 1); p.ae = G.season + ri(2, 3);
    if (G.liste.includes(p.id)) mesaj("haber", `${p.n} rakibe gitti`, `İzleme listendeki ${p.n}, ${ajansAd(p.ag)} ile anlaştı.`, p.id);
  }
}

/* ---------- haftalık döngü ---------- */
function haftaIlerle() {
  if (G.bitti) return;
  G._xi = {}; G._str = {};
  if (!G._idx) idxKur();
  const pen = pencere();
  // maçlar
  if (G.week >= LIG_BASLA) ligHaftasi(); else G.son = null;
  for (const p of G.p) if (p.inj > 0) p.inj--;
  // transfer piyasası
  if (pen) { aiTransferleri(pen === "yaz" ? 10 : 4); G._xi = {}; G._str = {}; }
  teklifUret();
  sunumSonuclari();
  scoutHafta();
  rakipHafta();
  mutluluk();
  if (G.week % 4 === 0) gelisim();
  if (G.week % 8 === 4) scoutHavuzu();
  // kulüp yenileme teklifleri
  if (G.week === 30 || G.week === 40) {
    for (const p of musteriler()) if (p.t >= 0 && p.ce === G.season + 1 && R() < 0.7) yenilemeIste(p.id);
  }
  if (G.week === 40) for (const p of musteriler()) if (p.ae === G.season + 1) mesaj("mesaj", `${p.n}: menajerlik sözleşmesi bitiyor`, `${p.n} ile sözleşmen bu yaz bitiyor. Oyuncu sayfasından uzatmazsan başka ajansa gidebilir.`, p.id);
  // finans
  let gel = 0;
  for (const p of musteriler()) if (p.t >= 0) gel += p.w * p.fee / 100;
  gel = Math.round(gel);
  if (gel) { G.ag.cash += gel; G.ag.top += gel; defter("Maaş komisyonları", gel); }
  const kira = OFIS[G.ag.ofis].kira;
  G.ag.cash -= kira; defter("Ofis kirası", -kira);
  const scm = G.sc.reduce((s, x) => s + x.w, 0);
  if (scm) { G.ag.cash -= scm; defter("Scout maaşları", -scm); }
  // süresi dolan teklifler
  const kapan = !pencere(G.week + 1);
  for (const o of G.tek) if (o.durum === "acik" && (o.son <= aw() || (kapan && o.tur === "transfer" && oyuncu(o.pid).t >= 0))) o.durum = "sure";
  G.tek = G.tek.filter((o) => o.durum === "acik" || aw() - o.son < 6).slice(-120);
  if (pen && !pencere(G.week + 1)) { kadroDuzenle(); mesaj("haber", "Transfer dönemi kapandı", "Kulüpler kadrolarını tamamladı. Serbest oyuncularla anlaşmalar sürebilir."); }
  if (!pen && pencere(G.week + 1)) mesaj("haber", "Ara transfer dönemi açılıyor", "Önümüzdeki hafta kış transfer dönemi açılıyor. Müşterilerini kulüplere tanıtmaya hazırlan.");
  itibarGuncelle();
  basariKontrol();
  if (G.week === SEZON_SONU) sezonSonu();
  G.week++;
  if (G.week >= 52) yeniSezon();
  if (G.ag.cash < -150000) { G.bitti = 1; mesaj("finans", "İflas", "Kasa eksiye düştü ve borçlar ödenemez hale geldi. Şirket kapandı."); }
  else if (G.ag.cash < 0) mesaj("finans", "Kasa ekside", "Kasa eksiye düştü. Scout çıkar ya da masraf kıs; €150 binlik borçta şirket iflas eder.");
  kaydet();
}

function sezonSonu() {
  const satir = [];
  for (const L of LIGLER) {
    const pd = puanDurumu(L.id);
    const krl = G.p.filter((p) => !p.ret && p.t >= 0 && G.t[p.t].lg === L.id).sort((a, b) => b.gl - a.gl)[0];
    satir.push(`${L.ad}: şampiyon ${pd[0].n}${krl ? ", gol kralı " + krl.n + " (" + krl.gl + ")" : ""}.`);
    pd.forEach((t, i) => { const bek = puanDurumu(L.id).length / 2; t.rep = kis(t.rep + (bek - i) * 0.25 + (i === 0 ? 2 : 0), 30, 99); });
  }
  mesaj("haber", `${G.season}/${String(G.season + 1).slice(2)} sezonu bitti`, satir.join(" "));
  const yildiz = musteriler().filter((p) => p.apps >= 10).sort((a, b) => b.rt / b.apps - a.rt / a.apps)[0];
  if (yildiz) mesaj("mesaj", "Sezonun müşterisi", `${yildiz.n} sezonu ${(yildiz.rt / yildiz.apps).toFixed(2)} ortalama, ${yildiz.gl} gol ve ${yildiz.as} asistle bitirdi.`, yildiz.id);
}
function yeniSezon() {
  G.week = 0; G.season++;
  const S = G.season;
  for (const p of G.p) {
    if (p.ret) continue;
    p.kar.push([S - 1, p.t, p.apps, p.gl, p.as, p.apps ? Math.round(p.rt / p.apps * 100) / 100 : 0]);
    if (p.kar.length > 12) p.kar.shift();
    p.apps = 0; p.gl = 0; p.as = 0; p.rt = 0;
    p.age++;
    // emeklilik
    if ((p.age >= 35 && R() < (p.age - 34) * 0.22 && p.ovr < 82) || p.age >= 39 || (p.t < 0 && p.age >= 33 && R() < 0.5)) {
      p.ret = 1;
      if (p.ag === 1) mesaj("mesaj", `${p.n} futbolu bıraktı`, `${p.n} ${p.age} yaşında kariyerini noktaladı.`, p.id);
      p.t = -1; continue;
    }
    // kulüp sözleşmeleri
    if (p.t >= 0 && p.ce <= S) {
      const t = G.t[p.t];
      const ister = p.ovr >= guc(p.t) - 3 || (p.age <= 24 && p.pot >= guc(p.t)) ? 0.95 : 0.55;
      if (p.ag !== 1 && R() < ister && p.age < 34) { p.ce = S + ri(1, 4); p.w = maasBeklenti(p, p.t); }
      else {
        if (p.ag === 1) mesaj("mesaj", `${p.n} serbest kaldı`, `${t.n} ile sözleşmesi bitti. Artık serbest oyuncu; ona her an kulüp bulabilirsin.`, p.id);
        p.t = -1; p.w = 0; p.ce = 0;
      }
    }
    // menajerlik sözleşmeleri
    if (p.ag >= 1 && p.ae <= S) {
      if (p.ag === 1) {
        p.ag = R() < 0.6 ? 2 + ri(0, G.rv.length - 1) : 0; p.ae = p.ag ? S + ri(1, 3) : 0; p.fee = 0;
        mesaj("mesaj", `${p.n} ayrıldı`, `Menajerlik sözleşmesi bitti ve uzatılmadı. ${p.ag ? ajansAd(p.ag) + " ile anlaştı." : "Şu an menajeri yok."}`, p.id);
      } else if (R() < 0.6) p.ae = S + ri(1, 3);
      else { p.ag = 0; p.ae = 0; }
    }
    p.kn = Math.max(4, p.kn - (p.ag === 1 ? 0 : 6));
  }
  // altyapıdan gelenler
  for (const t of G.t) {
    const L = LIGLER.find((l) => l.id === t.lg);
    for (let i = 0; i < 2; i++) {
      const pos = sec(MEVKI_SIRA.filter((x) => x !== "GK").concat(i ? [] : ["GK"]));
      const p = ekle({ n: isimUret(R() < 0.8 ? L.nat : rastgeleUyruk(L.nat)), pos, age: ri(16, 17), ovr: Math.round(kis(40 + t.rep * 0.18 + gauss() * 4, 40, 66)), pot: 0, nat: L.nat, t: t.id });
      p.pot = Math.min(95, Math.round(p.ovr + rf(10, 24) + (R() < 0.05 ? rf(6, 12) : 0)));
      p.w = maasBeklenti(p, t.id); p.ce = S + 3;
      if (R() < 0.15) { p.ag = 2 + ri(4, G.rv.length - 1); p.ae = S + 2; }
    }
    t.st = [0, 0, 0, 0, 0, 0, 0]; t.frm = "";
    t.bud = Math.round((butceHesap(t.lg, t.rep) + Math.max(0, t.bud) * 0.3) / 1e5) * 1e5;
  }
  // emekli oyuncuları sadeleştir (kayıt boyutu için)
  G.p.forEach((p, i) => { if (p.ret && p.pos) G.p[i] = { id: p.id, n: p.n, nat: p.nat, ret: 1, ag: 0, t: -1, age: p.age, ovr: p.ovr, pot: p.ovr, kar: [] }; });
  G.liste = G.liste.filter((id) => !G.p[id].ret);
  kadroDuzenle();
  fiksturKur();
  G.tek = G.tek.filter((o) => o.durum === "acik");
  mesaj("haber", `${S}/${String(S + 1).slice(2)} sezonu başladı`, "Yaz transfer dönemi açıldı. Kulüplerin bütçeleri yenilendi, altyapılardan yeni oyuncular çıktı.");
}

/* ---------- ofis ---------- */
function ofisBuyut() {
  const n = OFIS[G.ag.ofis + 1];
  if (!n) return "Zaten en büyük ofistesin.";
  if (G.ag.cash < n.bedel) return "Kasada yeterli para yok.";
  G.ag.cash -= n.bedel; G.ag.ofis++;
  defter("Ofis taşınma", -n.bedel);
  itibarEkle(2);
  mesaj("mesaj", `Yeni ofis: ${n.ad}`, `Artık ${n.kap} müşteri ve ${2 + G.ag.ofis * 2} scout taşıyabilirsin. Haftalık kira ${para(n.kira)}.`);
  return null;
}

/* ---------- başarılar ---------- */
const BASARI = [
  ["ilk", "İlk imza", "Kendi bulduğun ilk oyuncuyla anlaş.", () => musteriler().length >= 3],
  ["trf", "İlk transfer", "Bir müşterini yeni kulübüne götür.", () => G.ag.trs >= 1],
  ["b20", "Büyük iş", "€20 milyon üstü bir transfer yap.", () => G.ag.enb >= 20e6],
  ["b60", "Manşetlik", "€60 milyon üstü bir transfer yap.", () => G.ag.enb >= 60e6],
  ["m10", "Kalabalık masa", "10 müşteriye ulaş.", () => musteriler().length >= 10],
  ["mil", "İlk milyon", "Toplam €1 milyon kazan.", () => G.ag.top >= 1e6],
  ["r50", "Tanınan isim", "İtibarı 50'ye çıkar.", () => G.ag.rep >= 50],
  ["r80", "Sektörün ağır topu", "İtibarı 80'e çıkar.", () => G.ag.rep >= 80],
  ["dev", "Dört büyükler", "Galatasaray, Fenerbahçe, Beşiktaş ya da Trabzonspor'da bir müşterin olsun.", () => musteriler().some((p) => p.t >= 0 && ["gs", "fb", "bjk", "ts"].includes(G.t[p.t].kod) && G.t[p.t].lg === "tr")],
  ["dev2", "Devler liginde", "İtibarı 90 üstü bir kulüpte müşterin olsun.", () => musteriler().some((p) => p.t >= 0 && G.t[p.t].rep >= 90)],
  ["wk", "Harika çocuk", "21 yaş altı, gücü 80+ bir müşterin olsun.", () => musteriler().some((p) => p.age <= 21 && p.ovr >= 80)],
  ["t5", "İlk beş", "Ajans sıralamasında ilk 5'e gir.", () => ajansDegerleri().findIndex((x) => x.biz) < 5],
  ["t1", "Zirve", "Ajans sıralamasında birinci ol.", () => ajansDegerleri()[0].biz === 1],
];
function basariKontrol() {
  for (const [k, ad, , f] of BASARI) {
    if (G.bas[k]) continue;
    let ok = false;
    try { ok = f(); } catch (e) { ok = false; }
    if (ok) { G.bas[k] = aw(); itibarEkle(1); mesaj("basari", `Başarı: ${ad}`, "Sektörde adın biraz daha duyuldu."); }
  }
}

/* ---------- kayıt ---------- */
function kaydet() {
  try { localStorage.setItem(KAYIT, JSON.stringify(G, (k, v) => (k[0] === "_" ? undefined : v))); return true; } catch (e) { return false; }
}
function yukle() {
  try {
    const s = localStorage.getItem(KAYIT);
    if (!s) return false;
    G = JSON.parse(s);
    if (!G || G.v !== 1) { G = null; return false; }
    idxKur();
    return true;
  } catch (e) { G = null; return false; }
}
function kayitSil() { try { localStorage.removeItem(KAYIT); } catch (e) {} }
