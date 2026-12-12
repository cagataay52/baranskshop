/* SANDIK — yardımcılar: rastgelelik, biçimlendirme, renk, ikonlar */

/* Kayıt edilebilir tohumlu rastgele sayı üreteci (mulberry32). Durum S.rng içinde tutulur. */
function rngNext(S) {
  let t = (S.rng = (S.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rnd(S, a = 0, b = 1) { return a + (b - a) * rngNext(S); }
function rndInt(S, a, b) { return Math.floor(rnd(S, a, b + 1)); }
function pick(S, arr) { return arr[Math.floor(rngNext(S) * arr.length)]; }
function gauss(S) { let u = 0, v = 0; while (u === 0) u = rngNext(S); v = rngNext(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function weightedPick(S, items, wfn) {
  let tot = 0; const ws = items.map((it) => { const w = Math.max(0, wfn(it)); tot += w; return w; });
  let r = rngNext(S) * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* Biçimlendirme (Türkçe) */
const nfTR1 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nfTR0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
function fmtPct(x, d = 1) { return "%" + (d === 1 ? nfTR1.format(x * 100) : nfTR0.format(x * 100)); }
function fmtMoney(mn) {
  if (Math.abs(mn) >= 1e6) return "₺" + nfTR1.format(mn / 1e6) + " Tn";
  if (Math.abs(mn) >= 1000) return "₺" + nfTR1.format(mn / 1000) + " Mr";
  return "₺" + nfTR1.format(mn) + " Mn";
}
/* parti ölçeğindeki sabit tutarlar (Ocak 2027 fiyatı × enflasyon) */
const fmtTL = (x) => fmtMoney(TL(x));
function fmtInt(n) { return nfTR0.format(Math.round(n)); }
function fmtPop(k) { return k >= 1000 ? nfTR1.format(k / 1000) + " milyon" : nfTR0.format(k) + " bin"; }
function fmtDate(y, m) { return MONTHS[m] + " " + y; }
// Sayıya ek: numEk(2027,"da") → "2027'de", numEk(2023,"dan") → "2023'ten". Okunuştaki son sözcüğe göre.
function numEk(n, k) {
  const U = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"], T = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
  const a = Math.abs(Math.round(n)), w = a % 10 ? U[a % 10] : a % 100 ? T[Math.floor(a / 10) % 10] : a % 1000 ? "yüz" : a ? "bin" : "sıfır";
  return n + ek(w, k).slice(w.length);
}
// Tarihe ek: dateEk(2027,6,"da") → "Temmuz 2027'de"
function dateEk(y, m, k) { return MONTHS[m] + " " + numEk(y, k); }
function monthsBetween(a, b) { return (b.y - a.y) * 12 + (b.m - a.m); }

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
// Türkçe ad ekleri: "İstanbul'da", "Van'da", "Ankara'ya"
function locSuffix(name) {
  const v = name.match(/[aeıioöuüAEIİOÖUÜ](?=[^aeıioöuüAEIİOÖUÜ]*$)/);
  const back = v && "aıouAIOU".includes(v[0]);
  const hard = /[fsthçşkp]$/i.test(name);
  return name + "'" + (hard ? "t" : "d") + (back ? "a" : "e");
}

// Kişi adı ve kısaltmalara ek: ek("YP","a") → "YP'ye", ek("Selim Kaya","i") → "Selim Kaya'yı"
function ek(w, k) {
  const caps = /^[A-ZÇĞİÖŞÜ]{2,6}$/.test(w);
  let v, endV, hard;
  if (caps) { const L = w[w.length - 1]; v = "AIOUEİÖÜ".includes(L) ? L.toLocaleLowerCase("tr") : "e"; endV = true; hard = false; }
  else { const m = w.match(/[aeıioöuüAEIİOÖUÜ](?=[^aeıioöuüAEIİOÖUÜ]*$)/); v = m ? m[0].toLocaleLowerCase("tr") : "e"; endV = /[aeıioöuü]$/i.test(w); hard = /[fsthçşkp]$/i.test(w); }
  const back = "aıou".includes(v), round = "oöuü".includes(v);
  const a2 = back ? "a" : "e", i4 = back ? (round ? "u" : "ı") : (round ? "ü" : "i");
  const s = { a: (endV ? "y" : "") + a2, i: (endV ? "y" : "") + i4, in: (endV ? "n" : "") + i4 + "n", da: (hard ? "t" : "d") + a2, dan: (hard ? "t" : "d") + a2 + "n", li: "l" + i4 }[k];
  return w + "'" + s;
}

/* Renk yardımcıları */
function hexToRgb(h) {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) { return "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join(""); }
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
function shade(hex, amt) { return amt >= 0 ? mix(hex, "#ffffff", amt) : mix(hex, "#000000", -amt); }
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function readableOn(hex) { return luminance(hex) > 0.42 ? "#111418" : "#ffffff"; }
function colorDist(a, b) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const rm = (A[0] + B[0]) / 2;
  const dr = A[0] - B[0], dg = A[1] - B[1], db = A[2] - B[2];
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

let _uid = 0;
function uid(p = "u") { return p + (++_uid).toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

/* İkon seti — 24'lük ızgara, çizgi tabanlı */
const ICONS = {
  megaphone: "M3 10v4h3l7 4V6L6 10H3zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10",
  office: "M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 8h2M14 8h2M8 12h2M14 12h2M2 21h20",
  door: "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18M14 12h.01",
  billboard: "M3 4h18v10H3zM8 14v7M16 14v7M6 8h7M6 11h10",
  cap: "M2 9l10-5 10 5-10 5L2 9zM6 11v5c3 2 9 2 12 0v-5M22 9v6",
  bowl: "M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5",
  cross: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  music: "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  shop: "M3 9l2-5h14l2 5M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v8h14v-8M10 21v-5h4v5",
  spark: "M12 2l2.2 6.3L21 9l-5.3 4.1L17.5 20 12 16.3 6.5 20l1.8-6.9L3 9l6.8-.7z",
  wheat: "M12 22V8M12 8c-2-1-3-3-3-5 2 0 3 2 3 5zM12 8c2-1 3-3 3-5-2 0-3 2-3 5zM12 13c-2.5-.5-4-2.5-4-4.5 2.5.3 4 2 4 4.5zM12 13c2.5-.5 4-2.5 4-4.5-2.5.3-4 2-4 4.5zM12 18c-2.5-.5-4-2.5-4-4.5 2.5.3 4 2 4 4.5zM12 18c2.5-.5 4-2.5 4-4.5-2.5.3-4 2-4 4.5z",
  tree: "M12 22v-6M7 16h10a4 4 0 0 0 1-7.9A6 6 0 0 0 6.5 7 4.5 4.5 0 0 0 7 16z",
  baby: "M9 12h.01M15 12h.01M10 16c1 .7 3 .7 4 0M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 4c-1 1.5-1 3 1 4",
  drop: "M12 2.7l5.7 7.1a7 7 0 1 1-11.4 0z",
  home: "M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6",
  train: "M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M8 15h.01M16 15h.01M8 18l-2 3M16 18l2 3",
  theater: "M3 4h10v6a5 5 0 0 1-10 0zM6 7h.01M10 7h.01M6 11c1 1 3 1 4 0M13 9h8v5a5 5 0 0 1-9.6 1.8M15 12h.01M19 12h.01M15.5 16c1-.8 2.5-.8 3 0",
  ball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7l4 3-1.5 4.5h-5L8 10zM12 3v4M16 10l4.5-1.5M14.5 14.5l2.5 4M9.5 14.5L7 18.5M8 10L3.5 8.5",
  chip: "M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  factory: "M2 21V11l6 4v-4l6 4V5h3l1 6h4v10zM6 21v-3M11 21v-3M16 21v-3",
  road: "M8 3L4 21M16 3l4 18M12 4v3M12 10v3M12 16v4",
  dam: "M3 4c2 0 2 2 4 2s2-2 4-2M3 8c2 0 2 2 4 2s2-2 4-2M13 3h4l4 18H9zM2 21h20",
  cloud: "M7 19h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 10 4.5 4.5 0 0 0 7 19z",
  rain: "M7 15h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 6 4.5 4.5 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3",
  snow: "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  plane: "M10 18l-2 4h3l3-4M21 3c-1-1-3 0-4 1l-3 3-8-2-2 2 6 4-3 3-3-.5-1.5 1.5 4 2 2 4 1.5-1.5L8 18l3-3 4 6 2-2-2-8 3-3c1-1 2-3 1-4z",
  tv: "M3 6h18v12H3zM8 21h8M12 18v3M8 2l4 4 4-4",
  phone: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
  flag: "M5 22V3M5 4h12l-2 4 2 4H5",
  coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .8-3 2s1.2 1.6 3 2 3 .8 3 2-1.2 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2",
  pen: "M16 3l5 5L8 21H3v-5zM13 6l5 5",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M18 14.5a6 6 0 0 1 4 5.5v1",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  chart: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
  news: "M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-4 0M7 8h7M7 12h7M7 16h4",
  map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c-2.6 2.6-3.8 5.6-3.8 9s1.2 6.4 3.8 9M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9",
  star: "M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.1l1.4-7L2 9.3l7-.8z",
  crown: "M3 18h18M4 16L2 7l5.5 4L12 4l4.5 7L22 7l-2 9z",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  reset: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
  sound: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  mute: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6",
  play: "M7 4l13 8-13 8z",
  pause: "M8 5v14M16 5v14",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  check: "M4 12l5 5L20 6",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  ballot: "M4 10h16v11H4zM8 10l2-7h7l-2 7M9 15h6",
  crane: "M5 21V5h2v16M3 21h8M7 5h13M7 5l4-3M18 5v5M17 10h2v3h-2zM7 9l4-4",
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  chev: "M9 6l6 6-6 6",
  arrowR: "M5 12h14M13 6l6 6-6 6",
  arrowL: "M19 12H5M11 6l-6 6 6 6",
  dice: "M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
  hand: "M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 12V8.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3 15.5a1.5 1.5 0 0 1 2.5-1.6L7 16",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6",
  scale: "M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z",
  menu: "M4 6h16M4 12h16M4 18h16",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  flame: "M12 2c1 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5.5.5 2 1.5 3 2.5 3 0-2.5-1-4.5 0-7.5z",
  barrel: "M7 3h10l1 3v12l-1 3H7l-1-3V6zM6 8h12M6 16h12",
  gold: "M3 20l2-5h6l2 5zM11 20l2-5h6l2 5zM7 13l2-5h6l2 5z",
  swords: "M4 4l9 9M4 4h4M4 4v4M20 4l-9 9M20 4h-4M20 4v4M7 15l-3 3 2 2 3-3M17 15l3 3-2 2-3-3M9.5 14.5l1-1M14.5 14.5l-1-1",
  ship: "M3 16l2 5h14l2-5zM5 16V10h14v6M9 10V6h6v4M12 3v3",
  bank: "M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18",
  doc: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h6",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  gem: "M6 3h12l3 6-9 12L3 9zM3 9h18M9.5 3L12 21M14.5 3L12 21",
  wave: "M2 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  passport: "M6 3h12v18H6zM12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 17h6",
  fish: "M3 12c3-4 8-5 12-3l5-3v12l-5-3c-4 2-9 1-12-3zM14 11h.01",
  atom: "M12 12h.01M12 3c4 0 4 18 0 18S8 3 12 3zM4.2 7.5c2-3.5 17.6 5.5 15.6 9s-17.6-5.5-15.6-9zM4.2 16.5c-2-3.5 13.6-12.5 15.6-9s-13.6 12.5-15.6 9z",
  pin: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  lira: "M9 3v17c5 0 9-3 9-8M5 10l9-3.5M5 14.5l9-3.5",
  coal: "M3 19l2.5-6 5-2.5 4.5 2 3 2.5 3 4zM8 13l2 6M14 12.5l-1.5 6.5M17.5 15l1 4",
  pick: "M4 9c3.5-4 12.5-4 16 0-4-1.5-12-1.5-16 0zM12 6.5L6 21M12 6.5l1.5 3",
  battery: "M8 4h8v17H8zM10.5 2h3v2M13 9l-2.5 4h3L11 17",
  magnet: "M5 3h4v9a3 3 0 0 0 6 0V3h4v9a7 7 0 0 1-14 0zM5 7h4M15 7h4",
  oilrig: "M6 21L10 4h4l4 17M8 13h8M7.2 17h9.6M10 4l4 9M14 4l-4 9M3 21h18",
  handshake: "M2 11l4-4 4 2 3-2 3 1 3-1 3 4-6 6-3-1-2 2-3-2-2-1zM9 9l3 3M12 15l2 2",
  dove: "M3 14c4 0 6-2 8-6 1-2 3-3 5-3l2 2 3 0-3 2c0 6-4 10-10 10-2 0-4-1-5-2l3-1c-2-.5-3-1-3-2z",
};
function icon(name, size = 20, sw = 1.8) {
  const d = ICONS[name] || ICONS.info;
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

/* Basit ses efektleri (WebAudio). Sadece tıklamayla başlatılır. */
const SFX = {
  ctx: null, on: true,
  init() {
    if (this.ctx || this.failed) return;
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); } catch (e) { this.ctx = null; }
    if (!this.ctx) this.failed = true;
  },
  tone(freq, dur = 0.08, type = "sine", vol = 0.06, when = 0) {
    if (!this.on) return; this.init(); const c = this.ctx; if (!c) return;
    try {
      const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  },
  click() { this.tone(660, 0.05, "triangle", 0.04); },
  coin() { this.tone(988, 0.07, "square", 0.03); this.tone(1319, 0.12, "square", 0.03, 0.07); },
  good() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.14, "triangle", 0.05, i * 0.08)); },
  bad() { [330, 262].forEach((f, i) => this.tone(f, 0.18, "sawtooth", 0.03, i * 0.12)); },
  tick() { this.tone(1200, 0.02, "square", 0.015); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.06, i * 0.13)); },
};
