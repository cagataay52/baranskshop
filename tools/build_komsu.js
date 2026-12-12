#!/usr/bin/env node
/* Builds js/komsu.js: the province graph of the Devlet (state) mode.

   Every country is split into provinces: the admin-1 regions of js/bolge/<ID>.js, Turkey's 81 provinces
   (WORLD_GEO.tr.provs) and, for countries without a region file, the country itself as one province.
   For each province the tool writes its label point, area, terrain and whether it holds the capital,
   and for the graph: land neighbours (borders that touch) and short sea crossings (straits under ~25 km).

   Terrain comes from the province's label point in longitude/latitude (Winkel Tripel inverted) tested
   against a hand-made list of mountain, desert, forest and tundra zones; Turkey's provinces are set one by one.

   Tools: npm i d3-geo d3-geo-projection   (the same projection as tools/build_world.js)
   usage: node tools/build_komsu.js js/komsu.js
*/
const fs = require("fs");
const path = require("path");
const { geoWinkel3 } = require("d3-geo-projection");

const ROOT = path.join(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "js/komsu.js");

/* ---------- veriyi yükle ---------- */
global.window = global;
eval(fs.readFileSync(path.join(ROOT, "js/dunya-geo.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/bolge-index.js"), "utf8").replace(/^const /m, "global."));
const G = global.WORLD_GEO, IDX = global.BOLGE_INDEX;
const BOLGE = {};
global.BOLGE_YUKLE = (cid, d) => (BOLGE[cid] = d);
for (const cid of Object.keys(IDX)) eval(fs.readFileSync(path.join(ROOT, `js/bolge/${cid}.js`), "utf8"));
const PROVS = (() => { const t = fs.readFileSync(path.join(ROOT, "js/geo.js"), "utf8"); const m = {}; const re = /\{"id":(\d+),"name":"([^"]+)"/g; let x; while ((x = re.exec(t))) m[+x[1]] = x[2]; return m; })();

/* izdüşüm: tools/build_world.js ile aynı; dikey kaydırma Ankara'nın yerinden ölçülür */
const proj = geoWinkel3().rotate([-G.lon0, 0]).precision(0.45);
proj.fitWidth(G.w, { type: "Sphere" });
const DY = G.tr.ankara[1] - proj([32.8597, 39.9334])[1];
const toLL = (x, y) => proj.invert([x, y - DY]);

/* ---------- yol çözümleme ---------- */
function rings(d) {
  const out = []; let cur = null, x = 0, y = 0, cmd = "M", want = 0, nx = 0;
  const re = /([MmLlz])|(-?\d*\.?\d+(?:e-?\d+)?)/g; let m;
  while ((m = re.exec(d))) {
    if (m[1]) { cmd = m[1]; if (cmd === "z") { if (cur && cur.length > 1) out.push(cur); cur = null; } want = 0; continue; }
    const v = +m[2];
    if (!want) { nx = v; want = 1; continue; }
    want = 0;
    if (cmd === "M" || cmd === "L") { x = nx; y = v; } else { x += nx; y += v; }
    if (cmd === "M" || cmd === "m") { if (cur && cur.length > 1) out.push(cur); cur = [[x, y]]; cmd = cmd === "M" ? "L" : "l"; }
    else (cur || (cur = [[x, y]])).push([x, y]);
  }
  if (cur && cur.length > 1) out.push(cur);
  return out;
}
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a / 2; };
function inRings(rs, x, y) {
  let c = false;
  for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/* ---------- iller ---------- */
const P = [];
const countries = G.countries.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
const KM = 38.6; // harita biriminin ekvatordaki yaklaşık km karşılığı (alan tahmini için)
for (const c of countries) {
  if (c.id === "TUR") {
    const byId = {}; for (const p of G.tr.provs) byId[p.id] = p;
    for (let pl = 1; pl <= 81; pl++) {
      const p = byId[pl], rs = rings(p.d);
      let A = 0, sx = 0, sy = 0, n = 0;
      for (const r of rs) { A += Math.abs(ringArea(r)); for (const q of r) { sx += q[0]; sy += q[1]; n++; } }
      // etiket noktası: en büyük halkanın ağırlık merkezi
      const big = rs.slice().sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0];
      let cx = 0, cy = 0, aa = 0;
      for (let i = 0, j = big.length - 1; i < big.length; j = i++) { const f = big[j][0] * big[i][1] - big[i][0] * big[j][1]; aa += f; cx += (big[j][0] + big[i][0]) * f; cy += (big[j][1] + big[i][1]) * f; }
      cx /= 3 * aa; cy /= 3 * aa;
      P.push({ c: "TUR", i: pl - 1, n: PROVS[pl] || "İl " + pl, x: cx, y: cy, a: Math.round(A * KM * KM * 0.78), rs });
    }
    continue;
  }
  const B = BOLGE[c.id];
  if (B) { B.r.forEach((r, i) => P.push({ c: c.id, i, n: r[0] || `${B.t[r[1]]} ${i + 1}`, x: r[2], y: r[3], a: r[5], rs: rings(r[4]) })); continue; }
  const rs = c.d ? rings(c.d) : [];
  let A = 0; for (const r of rs) A += Math.abs(ringArea(r));
  P.push({ c: c.id, i: 0, n: c.n, x: c.x, y: c.y, a: Math.max(1, Math.round(A * KM * KM)), rs, dot: !c.d });
}
console.error("provinces", P.length);

/* ---------- başkent ---------- */
for (const c of countries) {
  if (!c.cap) continue;
  const list = P.filter((p) => p.c === c.id);
  let best = list.find((p) => inRings(p.rs, c.cap[0], c.cap[1]));
  if (!best) best = list.slice().sort((p, q) => Math.hypot(p.x - c.cap[0], p.y - c.cap[1]) - Math.hypot(q.x - c.cap[0], q.y - c.cap[1]))[0];
  if (best) best.cap = 1;
}
for (const c of countries) { const list = P.filter((p) => p.c === c.id); if (!list.some((p) => p.cap)) list.sort((p, q) => q.a - p.a)[0].cap = 1; }

/* ---------- komşuluk ---------- */
const CELL = 1;
const grid = new Map();
const key = (gx, gy) => gx * 100003 + gy;
P.forEach((p, pi) => {
  for (const r of p.rs) for (let k = 0; k < r.length; k++) {
    const a = r[k], b = r[(k + 1) % r.length];
    const gx0 = Math.floor(Math.min(a[0], b[0]) / CELL), gx1 = Math.floor(Math.max(a[0], b[0]) / CELL);
    const gy0 = Math.floor(Math.min(a[1], b[1]) / CELL), gy1 = Math.floor(Math.max(a[1], b[1]) / CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
      const kk = key(gx, gy); let L = grid.get(kk); if (!L) grid.set(kk, (L = [])); L.push(pi, a[0], a[1], b[0], b[1]);
    }
  }
});
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
const land = new Map(), sea = new Map();
const pk = (a, b) => (a < b ? a * 10000 + b : b * 10000 + a);
const SEA = 0.62; // ~24 km
P.forEach((p, pi) => {
  const tolFor = (qi) => { const q = P[qi]; return q.c === p.c ? 0.22 : p.c === "TUR" || q.c === "TUR" ? 0.5 : 0.4; };
  for (const r of p.rs) for (const [x, y] of r) {
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
    const near = new Map();
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const L = grid.get(key(gx + ox, gy + oy)); if (!L) continue;
      for (let k = 0; k < L.length; k += 5) {
        const qi = L[k]; if (qi === pi) continue;
        const d = segDist(x, y, L[k + 1], L[k + 2], L[k + 3], L[k + 4]);
        if (!near.has(qi) || d < near.get(qi)) near.set(qi, d);
      }
    }
    for (const [qi, d] of near) {
      const kk = pk(pi, qi);
      if (d <= tolFor(qi)) land.set(kk, (land.get(kk) || 0) + 1);
      else if (d <= SEA) sea.set(kk, Math.min(sea.get(kk) ?? 9, d));
    }
  }
});
const adj = P.map(() => new Set()), adjS = P.map(() => new Set());
/* yalnız adalardan oluşan bölgeler kıyıya çok yakın olsa da başka ülkeye kara yoluyla bağlanmaz */
const ISLES = new Set(["GRC:Kuzey Ege", "GRC:Güney Ege"]);
const isle = (i) => ISLES.has(P[i].c + ":" + P[i].n);
for (const [kk, n] of land) {
  const a = Math.floor(kk / 10000), b = kk % 10000;
  if (P[a].c !== P[b].c && (isle(a) || isle(b))) { sea.set(kk, 0); continue; }
  if (n >= (P[a].c === "TUR" && P[b].c !== "TUR" || P[b].c === "TUR" && P[a].c !== "TUR" ? 3 : 2)) { adj[a].add(b); adj[b].add(a); }
}
for (const [kk] of sea) { const a = Math.floor(kk / 10000), b = kk % 10000; if (!adj[a].has(b)) { adjS[a].add(b); adjS[b].add(a); } }
// nokta olarak çizilen minik ülkeler: en yakın bölgeye deniz yoluyla bağlanır
P.forEach((p, pi) => {
  if (adj[pi].size || adjS[pi].size) return;
  let best = -1, bd = 3;
  P.forEach((q, qi) => { if (qi === pi) return; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = qi; } });
  if (best >= 0) { adjS[pi].add(best); adjS[best].add(pi); }
});

/* ---------- arazi ----------
   o: ova, f: orman, t: tepelik, d: dağlık, c: çöl, u: tundra. Kutu: [batı, güney, doğu, kuzey]; ilk eşleşen kazanır. */
const ZONES = [
  ["c", [-118, 31, -108, 37]], ["c", [-71.5, -27, -68, -18]],
  ["d", [5.5, 44, 16, 47.8]], ["d", [-1.8, 42, 3, 43.2]], ["d", [18.5, 45, 27, 49.5]], ["d", [14.5, 40, 23.2, 45]], ["d", [20, 37, 24, 41.2]],
  ["d", [38, 40.6, 49, 43.8]], ["d", [44, 27, 58, 37.5]], ["d", [49, 35.5, 56, 37.3]], ["d", [61, 33, 75, 38.5]], ["d", [72, 27.5, 100, 38]],
  ["d", [67, 38, 88, 45]], ["d", [85, 46, 95, 52]], ["d", [35, 6, 43, 15]], ["d", [-9, 30.5, 3, 36.5]], ["d", [38, 13, 45.5, 21]],
  ["d", [5, 59, 13.5, 70]], ["d", [-79, -5, -73, 8]], ["d", [-78, -16, -69, -5]], ["d", [-69.7, -22, -65, -14]], ["d", [-72, -40, -67.5, -22]],
  ["d", [-74.5, -55, -70.5, -40]], ["d", [-125, 35, -104, 60]], ["d", [-108, 17, -97, 27]], ["d", [93, 18, 106, 28]], ["d", [130, -10, 151, -2]],
  ["d", [135, 33, 141, 39]], ["d", [-152, 60, -140, 68]],
  ["t", [-85, 34, -75, 44]], ["t", [-6.5, 56.5, -3, 58.7]], ["t", [9, 38, 18.5, 44.5]], ["t", [-8.5, 37, 0, 43]],
  ["t", [126, 34, 130, 38.5]], ["t", [129, 31, 146, 45.5]], ["t", [103, 21, 121, 30]], ["t", [-50, -25, -38, -10]], ["t", [43, -26, 50, -13]],
  ["t", [27, -30, 32, -22]], ["t", [29, -16, 37, -1]], ["t", [-75, 18, -68, 20]],
  ["c", [-17.5, 16.5, 33.5, 30.5]], ["c", [34, 15, 60, 32]], ["c", [37, 31, 43, 35.5]], ["c", [53, 28, 61.5, 35]], ["c", [69, 24, 75, 29]],
  ["c", [76, 36, 92, 42.5]], ["c", [95, 39.5, 112, 45]], ["c", [52, 37, 66, 45]], ["c", [117, -32, 141, -20]], ["c", [12, -28, 25, -18]],
  ["c", [41, 0, 51.5, 11]], ["c", [-70, -46, -65, -38]], ["c", [60, 25, 66, 31]],
  ["f", [12, 58, 32, 70]], ["f", [-15, 64, -12, 67]],
  ["u", [-180, 64, 180, 90]],
  ["f", [25, 52, 180, 64]], ["f", [-140, 48, -55, 64]], ["f", [-80, -15, -45, 5]], ["f", [-75, -5, -62, 8]], ["f", [9, -8, 31, 5]],
  ["f", [-13, 4, 10, 8]], ["f", [95, -10, 155, 20]], ["f", [-92, 7, -77, 18]], ["f", [-95, 30, -67, 48]], ["f", [21, 54, 28.5, 60]],
  ["f", [130, 42, 142, 52]],
];
// Türkiye: il il (plaka → arazi); verilmeyenler tepelik
const TR_T = {
  30: "d", 73: "d", 65: "d", 13: "d", 49: "d", 12: "d", 62: "d", 25: "d", 4: "d", 8: "d", 53: "d", 69: "d", 29: "d", 24: "d", 56: "d", 36: "d", 75: "d",
  46: "d", 33: "d", 7: "d", 32: "d", 51: "d", 48: "d", 16: "d", 61: "d",
  76: "o", 21: "o", 63: "o", 79: "o", 1: "o", 42: "o", 68: "o", 40: "o", 71: "o", 6: "o", 26: "o", 9: "o", 45: "o", 22: "o", 59: "o", 34: "o", 54: "o",
  39: "f", 14: "f", 81: "f", 67: "f", 74: "f", 78: "f", 37: "f", 57: "f", 52: "f", 28: "f",
};
const terrainOf = (p) => {
  if (p.c === "TUR") return TR_T[p.i + 1] || "t";
  const ll = toLL(p.x, p.y); if (!ll) return "o";
  const [lo, la] = ll;
  for (const [t, [w, s, e, n]] of ZONES) if (lo >= w && lo <= e && la >= s && la <= n) return t;
  if (la < -50) return "u";
  return "o";
};

/* ---------- çıktı ---------- */
const cs = [];
let last = null;
P.forEach((p, k) => { if (p.c !== last) { cs.push([p.c, k, 0]); last = p.c; } cs[cs.length - 1][2]++; });
const r1 = (v) => Math.round(v * 10) / 10;
const ter = P.map(terrainOf).join("");
const caps = P.map((p, k) => (p.cap ? k : -1)).filter((k) => k >= 0);
const enc = (sets) => sets.map((s) => [...s].sort((a, b) => a - b).map((v) => v.toString(36)).join(",")).join(";");
const cnt = {}; for (const t of ter) cnt[t] = (cnt[t] || 0) + 1;
let edges = 0, sedges = 0; adj.forEach((s) => (edges += s.size)); adjS.forEach((s) => (sedges += s.size));
console.error("terrain", cnt, "land edges", edges / 2, "sea edges", sedges / 2, "isolated", adj.filter((s, i) => !s.size && !adjS[i].size).length);
const data = {
  c: cs.map(([c, k, n]) => `${c}:${k.toString(36)}:${n}`).join(" "),
  n: P.map((p) => p.n).join("|"),
  x: P.map((p) => r1(p.x)), y: P.map((p) => r1(p.y)), a: P.map((p) => Math.max(1, Math.round(p.a))),
  t: ter, cap: caps, l: enc(adj), s: enc(adjS),
};
const js = `/* generated by tools/build_komsu.js — do not edit by hand. Devlet modunun il grafiği (Natural Earth bölgeleri, Türkiye'nin 81 ili).
   c: "ÜLKE:ilk sıra(36'lık):il sayısı", n: adlar (|), x/y: etiket noktası, a: alan km², t: arazi (o ova, f orman, t tepelik, d dağlık, c çöl, u tundra),
   cap: başkent illeri, l: kara komşuları, s: deniz geçişleri (her il için 36'lık sıra numaraları; il başına ";") */
window.KOMSU=${JSON.stringify(data)};
`;
fs.writeFileSync(OUT, js);
console.error("wrote", OUT, (js.length / 1024).toFixed(0) + " KB");
