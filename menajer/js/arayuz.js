/* Bonservis — arayüz */
"use strict";
{
const $ = (s, r = document) => r.querySelector(s);
const ana = $("#ana");
const LG = Object.fromEntries(LIGLER.map((l) => [l.id, l]));
const GORUNUM = [["masa", "Masa"], ["musteriler", "Müşteriler"], ["teklifler", "Teklifler"], ["scout", "Scout"], ["oyuncular", "Oyuncu ara"], ["ligler", "Ligler"], ["ajans", "Ajans"]];
const U = {
  oy: { q: "", lg: "", pos: "", yas: "", st: "", s: "pot", y: -1, sf: 0 },
  mus: { s: "deg", y: -1 },
  lig: "tr", ligS: "puan",
  yanit: {}, acik: null,
};

/* ---------- küçük parçalar ---------- */
function arma(t, sz = 18) {
  const lk = t.lg + "-" + t.kod;
  if (window.LOGO && LOGO.has(lk)) return `<img class="arma" src="logolar/${lk}.png" width="${sz}" height="${sz}" alt="" loading="lazy" decoding="async">`;
  const h = t.id % 3;
  const d = h === 0 ? `<rect x="9.5" y="0" width="5" height="28" fill="${t.c2}"/>` : h === 1 ? `<rect x="0" y="0" width="12" height="28" fill="${t.c2}"/>` : `<rect x="0" y="9" width="24" height="6" fill="${t.c2}"/>`;
  const yol = "M2 2h20v12c0 7-5 10.5-10 12C7 24.5 2 21 2 14z";
  return `<svg class="arma" width="${sz}" height="${Math.round(sz * 28 / 24)}" viewBox="0 0 24 28" aria-hidden="true"><clipPath id="ar${t.id}"><path d="${yol}"/></clipPath><g clip-path="url(#ar${t.id})"><rect width="24" height="28" fill="${t.c1}"/>${d}</g><path d="${yol}" fill="none" stroke="rgba(128,128,128,.7)"/></svg>`;
}
function rkSinif(m) { return m >= 85 ? "r85" : m >= 80 ? "r80" : m >= 75 ? "r75" : m >= 70 ? "r70" : m >= 65 ? "r65" : ""; }
function rk(p, alan = "ovr") {
  const [a, b] = tahmin(p, alan);
  return `<span class="rk ${rkSinif((a + b) / 2)}${a !== b ? " ar" : ""}">${a === b ? a : a + "–" + b}</span>`;
}
const orta = (p, alan) => { const [a, b] = tahmin(p, alan); return (a + b) / 2; };
const mv = (pos) => `<span class="mv ${MEVKI[pos].g}">${MEVKI[pos].k}</span>`;
function agTag(p) {
  if (p.ag === 1) return `<span class="ag biz">Senin müşterin</span>`;
  if (p.ag === 0) return `<span class="ag yok">Menajeri yok</span>`;
  const bit = p.ae <= G.season + 1;
  return `<span class="ag${bit ? " bit" : ""}">${esc(G.rv[p.ag - 2].ad)}${bit ? " · son yılı" : ""}</span>`;
}
const kulup = (p, sz) => p.t >= 0 ? `<button class="bag oy" data-t="${p.t}">${arma(G.t[p.t], sz)}<span>${esc(G.t[p.t].n)}</span></button>` : `<span class="mut">Serbest</span>`;
const oyAd = (p) => `<span class="oy"><b>${esc(p.n)}</b><small>${esc(p.nat)}</small></span>`;
function oyKart(p, ek = "", on = "") {
  const kl = p.t >= 0 ? `${arma(G.t[p.t], 16)}<span>${esc(G.t[p.t].n)}</span>` : "<span>Serbest</span>";
  return `<li class="${p.ag === 1 ? "biz" : ""}" data-p="${p.id}">${on || mv(p.pos)}<div class="kk"><b>${esc(p.n)}</b><small>${kl}<span>· ${p.age} yaş · ${para(deger(p))}</span></small>${ek}</div><div class="kr">${rk(p)}${rk(p, "pot")}</div></li>`;
}
const kartlar = (l, f = (p) => oyKart(p)) => `<ul class="kartlar mob-goster">${l.map(f).join("")}</ul>`;
function mutlu(h) { const c = h >= 60 ? "" : h >= 35 ? "o" : "k"; return `<span class="mutlu" title="Mutluluk ${Math.round(h)}"><i class="${c}" style="width:${Math.round(h)}%"></i></span>`; }
const adim = (x) => x > 2e6 ? 50000 : x > 2e5 ? 5000 : x > 2e4 ? 500 : 50;
const tarihK = (a) => tarihYaz(tarih(a));
function th(tab, key, ad, cls = "") {
  const st = U[tab];
  const on = st.s === key;
  return `<th class="${cls}${on ? " on" : ""}${on && st.y === 1 ? " yuk" : ""}" data-act="sirala" data-tab="${tab}" data-s="${key}">${ad}</th>`;
}
function tost(m, k = "") {
  const d = document.createElement("div");
  d.className = k; d.textContent = m;
  const k2 = $("#tost");
  k2.appendChild(d);
  const mob = matchMedia("(max-width: 860px)").matches;
  while (k2.children.length > (mob ? 1 : 2)) k2.firstChild.remove();
  setTimeout(() => d.remove(), mob ? 2600 : 3800);
}
function sahaSvg(cls = "") {
  const dots = [[300, 720], [150, 600], [250, 620], [350, 620], [450, 600], [200, 470], [300, 500], [400, 470], [150, 320], [300, 290], [450, 320]];
  return `<svg class="${cls}" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="#fff" stroke-width="3" opacity=".75"><rect x="40" y="40" width="520" height="720"/><line x1="40" y1="400" x2="560" y2="400"/><circle cx="300" cy="400" r="70"/><rect x="170" y="40" width="260" height="110"/><rect x="230" y="40" width="140" height="44"/><rect x="170" y="650" width="260" height="110"/><rect x="230" y="716" width="140" height="44"/><path d="M245 150a60 60 0 0 0 110 0M245 650a60 60 0 0 1 110 0"/></g>
  <g fill="#fff">${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11"/>`).join("")}</g>
  <circle cx="300" cy="290" r="34" fill="none" stroke="#111" stroke-width="3" stroke-dasharray="7 6"/>
  <path d="M300 256 C 330 180, 420 150, 520 120" fill="none" stroke="#111" stroke-width="3" stroke-dasharray="9 7"/>
  <g transform="translate(386 72)"><rect width="190" height="62" fill="#111"/><text x="12" y="26" fill="#fff" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="22">Rapor: A</text><text x="12" y="50" fill="#ff5a5a" font-family="Barlow, sans-serif" font-weight="600" font-size="15">19 yaş · OOS · pot. 84–89</text></g>
  </svg>`;
}

/* ---------- üst bant ve menü ---------- */
function bantCiz() {
  const pen = pencere();
  const sira = ajansDegerleri().findIndex((x) => x.biz) + 1;
  $("#bantOrta").innerHTML = `
    <div class="bo"><small class="gizle-k">${esc(G.ag.ad)}</small><b>${tarihYaz(tarih(aw()))}</b></div>
    <span class="pen-tag gizle-k${pen ? " acik" : ""}">${pen ? `Transfer dönemi açık · ${pencereKalan()} hafta` : "Transfer dönemi kapalı"}</span>
    <div class="bo"><small>Kasa</small><b class="${G.ag.cash < 0 ? "eksi" : ""}">${para(G.ag.cash)}</b></div>
    <div class="bo gizle-m"><small>İtibar</small><b>${Math.round(G.ag.rep)}</b></div>
    <div class="bo gizle-m"><small>Sıra</small><b>${sira}.</b></div>`;
  $("#oynat").disabled = !!G.bitti;
}
function navCiz() {
  const tek = G.tek.filter((o) => o.durum === "acik").length;
  const ok = G.in.filter((m) => !m.ok).length;
  $("#nav").innerHTML = GORUNUM.map(([k, ad]) => {
    const r = k === "teklifler" && tek ? tek : k === "masa" && ok ? ok : 0;
    return `<a href="#${k}" class="${U.v === k ? "on" : ""}">${ad}${r ? `<span class="rozet">${r}</span>` : ""}</a>`;
  }).join("");
}

const IK = {
  masa: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  musteriler: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  teklifler: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  daha: '<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/>',
};
const DAHA = ["scout", "oyuncular", "ligler", "ajans"];
function altCiz() {
  const tek = G.tek.filter((o) => o.durum === "acik").length;
  const ok = G.in.filter((m) => !m.ok).length;
  const a = (k, ad, r) => `<a href="#${k}" class="${U.v === k ? "on" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>${ad}${r ? `<span class="rz">${r > 99 ? "99+" : r}</span>` : ""}</a>`;
  $("#alt").innerHTML = a("masa", "Masa", ok) + a("musteriler", "Müşteri", 0) +
    `<button class="oyn" type="button" data-act="oynat"${G.bitti ? " disabled" : ""}><span class="d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg></span>Haftayı oynat</button>` +
    a("teklifler", "Teklif", tek) +
    `<a href="#daha" data-act="daha" class="${DAHA.includes(U.v) ? "on" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK.daha}</svg>${DAHA.includes(U.v) ? esc(GORUNUM.find((g) => g[0] === U.v)[1]) : "Daha"}</a>`;
}
function dahaModal() {
  modal(`<header><h2>Menü</h2></header><div class="modal-govde"><div class="daha">${GORUNUM.filter((g) => DAHA.includes(g[0])).map(([k, ad]) => `<a href="#${k}" class="${U.v === k ? "on" : ""}" data-act="mkapat">${ad}${k === "scout" && G.rap.length && G.rap[0].a >= aw() - 1 ? '<span class="rozet">yeni</span>' : ""}</a>`).join("")}</div><button class="dg" data-act="mkapat">Kapat</button></div>`);
}

/* ---------- masa ---------- */
function masa() {
  const m = musteriler();
  const gecen = G.led.find((h) => h.a === aw() - 1);
  const kom = Math.round(m.reduce((s, p) => s + (p.t >= 0 ? p.w * p.fee / 100 : 0), 0));
  const gider = OFIS[G.ag.ofis].kira + G.sc.reduce((s, x) => s + x.w, 0);
  const sira = ajansDegerleri().findIndex((x) => x.biz) + 1;
  const pen = pencere();
  const sonrakiPen = G.week < 26 ? tarihYaz(tarih(aw() + 26 - G.week), true) : tarihYaz(tarih(aw() + 52 - G.week), true);
  const ligH = G.week - LIG_BASLA + 1;
  const tek = G.tek.filter((o) => o.durum === "acik");
  return `
  <section class="durum">${sahaSvg("saha")}
    <div><h1>${tarihYaz(tarih(aw()), true)}</h1>
    <p>${G.season}/${String(G.season + 1).slice(2)} sezonu · ${ligH >= 1 && ligH <= 38 ? `liglerde ${ligH}. hafta` : G.week < LIG_BASLA ? "ligler başlamadı" : "ligler bitti"} · ${pen ? `<b style="color:#fff">${pen === "yaz" ? "Yaz" : "Kış"} transfer dönemi açık, ${pencereKalan()} hafta kaldı</b>` : `bir sonraki transfer dönemi ${sonrakiPen}`}</p></div>
  </section>
  <section class="rakamlar">
    <div class="rakam"><small>Kasa</small><b class="${G.ag.cash < 0 ? "kotu" : ""}">${para(G.ag.cash)}</b></div>
    <div class="rakam"><small>Geçen hafta</small><b class="${gecen && gecen.gel - gecen.gid < 0 ? "kotu" : "iyi"}">${gecen ? (gecen.gel - gecen.gid >= 0 ? "+" : "") + para(gecen.gel - gecen.gid) : "—"}</b></div>
    <div class="rakam"><small>Haftalık komisyon</small><b>${para(kom)}</b><span class="mut">gider ${para(gider)}</span></div>
    <div class="rakam"><small>İtibar</small><b>${Math.round(G.ag.rep)}<span class="mut"> / 100</span></b></div>
    <div class="rakam"><small>Müşteri</small><b>${m.length}<span class="mut"> / ${OFIS[G.ag.ofis].kap}</span></b></div>
    <div class="rakam"><small>Ajans sırası</small><b>${sira}.<span class="mut"> / ${G.rv.length + 1}</span></b></div>
  </section>
  <div class="ikili">
    <section class="kutu"><header><h2>Gelen kutusu</h2>${G.in.some((x) => !x.ok) ? `<button class="bag mut" data-act="hepsiOkundu">${G.in.filter((x) => !x.ok).length} okunmamış · hepsini okundu say</button>` : `<span class="mut">hepsi okundu</span>`}</header>
      <ul class="posta">${G.in.slice(0, 40).map((x) => `<li class="${x.ok ? "okundu" : ""}"><button data-act="msg" data-id="${x.id}"><i class="${x.tip}"></i><span><b>${esc(x.b)}</b><p>${esc(x.m)}</p></span><time>${tarihK(x.a)}</time></button></li>`).join("") || `<li class="bos">Henüz mesaj yok.</li>`}</ul>
    </section>
    <div>
      <section class="kutu"><header><h2>Masadaki teklifler</h2><a href="#teklifler" class="mut">Tümü</a></header>
        ${tek.length ? `<table><tbody>${tek.slice(0, 6).map((o) => { const p = oyuncu(o.pid), t = takim(o.tid); return `<tr class="tik" data-act="git" data-h="teklifler"><td><span class="oy">${arma(t)}<b>${esc(t.n)}</b></span></td><td>${esc(p.n)}</td><td class="n">${o.tur === "yenile" ? "Yenileme" : o.fee ? para(o.fee) : "Serbest"}</td></tr>`; }).join("")}</tbody></table>` : `<p class="bos">${pen ? "Şu an açık teklif yok. Müşterilerini kulüplere tanıtmayı dene." : "Transfer dönemi dışında yalnızca serbest oyuncular ve sözleşme yenilemeleri için teklif gelir."}</p>`}
      </section>
      <section class="kutu"><header><h2>Müşterilerin</h2><a href="#musteriler" class="mut">Tümü</a></header>
        ${m.length ? `<table><tbody>${m.slice().sort((a, b) => deger(b) - deger(a)).slice(0, 8).map((p) => `<tr class="tik" data-p="${p.id}"><td>${oyAd(p)}</td><td>${kulup(p)}</td><td class="n">${rk(p)}</td><td class="n">${mutlu(p.hap)}</td></tr>`).join("")}</tbody></table>` : `<p class="bos">Hiç müşterin yok. Oyuncu ara ya da scout raporlarına bak.</p>`}
      </section>
      <section class="kutu"><header><h2>Son transferler</h2><span class="mut">tüm ligler</span></header>
        ${G.hist.length ? `<table><tbody>${G.hist.slice(0, 8).map((h) => { const p = oyuncu(h.pid); return `<tr class="tik${h.biz ? " biz-satir" : ""}" data-p="${p.id}"><td><b>${esc(p.n)}</b></td><td>${arma(G.t[h.to])} ${esc(G.t[h.to].s)}</td><td class="n">${h.fee ? para(h.fee) : "bedelsiz"}</td></tr>`; }).join("")}</tbody></table>` : `<p class="bos">Transfer dönemi ilerledikçe kulüplerin hamleleri burada görünür.</p>`}
      </section>
    </div>
  </div>`;
}

/* ---------- müşteriler ---------- */
function musterilerV() {
  const m = musteriler();
  const st = U.mus;
  const key = { ad: (p) => p.n, yas: (p) => p.age, ovr: (p) => p.ovr, pot: (p) => p.pot, deg: (p) => deger(p), maas: (p) => p.w, kom: (p) => p.t >= 0 ? p.w * p.fee : 0, ce: (p) => p.ce || 0, ae: (p) => p.ae, hap: (p) => p.hap, kul: (p) => p.t >= 0 ? G.t[p.t].n : "" }[st.s];
  m.sort((a, b) => { const x = key(a), y = key(b); return (typeof x === "string" ? x.localeCompare(y, "tr") : x - y) * -st.y; });
  const top = m.reduce((s, p) => s + deger(p), 0);
  const kom = m.reduce((s, p) => s + (p.t >= 0 ? p.w * p.fee / 100 : 0), 0);
  return `<div class="bas"><div><h1>Müşterilerin</h1><p>${m.length} oyuncu · toplam piyasa değeri ${para(top)} · haftalık komisyon ${para(kom)}</p></div>
    <div class="dgler"><a class="dg" href="#oyuncular">Oyuncu ara</a></div></div>
  <section class="kutu">${m.length ? kartlar(m, (p) => oyKart(p, `<small>${mutlu(p.hap)}<span>${p.t >= 0 ? "· " + para(p.w * p.fee / 100) + "/hf · söz. " + p.ce : "· kulüp arıyor"}</span></small>`)) + `<div class="tablo-k mob-gizle"><table><thead><tr>${th("mus", "ad", "Oyuncu")}<th>Mevki</th>${th("mus", "yas", "Yaş", "n")}${th("mus", "kul", "Kulüp")}${th("mus", "ovr", "Güç", "n")}${th("mus", "pot", "Pot.", "n")}${th("mus", "deg", "Değer", "n")}${th("mus", "maas", "Maaş/hf", "n gizle-k")}${th("mus", "kom", "Komisyon", "n gizle-k")}${th("mus", "ce", "Kulüp söz.", "n gizle-k")}${th("mus", "ae", "Bizimle", "n gizle-k")}<th class="n gizle-k">Sezon</th>${th("mus", "hap", "Mutluluk", "n")}</tr></thead><tbody>
    ${m.map((p) => `<tr class="tik" data-p="${p.id}"><td>${oyAd(p)}</td><td>${mv(p.pos)}</td><td class="n">${p.age}</td><td>${kulup(p)}</td><td class="n">${rk(p)}</td><td class="n">${rk(p, "pot")}</td><td class="n">${para(deger(p))}</td><td class="n gizle-k">${p.t >= 0 ? para(p.w) : "—"}</td><td class="n gizle-k">${p.t >= 0 ? para(p.w * p.fee / 100) + ` <span class="mut">%${p.fee}</span>` : "—"}</td><td class="n gizle-k ${p.t >= 0 && p.ce <= G.season + 1 ? "orta" : ""}">${p.t >= 0 ? p.ce : "—"}</td><td class="n gizle-k ${p.ae <= G.season + 1 ? "orta" : ""}">${p.ae}</td><td class="n gizle-k">${p.apps} m · ${p.gl} g · ${p.as} a</td><td class="n">${mutlu(p.hap)}</td></tr>`).join("")}
  </tbody></table></div>` : `<p class="bos">Henüz müşterin yok.</p>`}</section>`;
}

/* ---------- teklifler ---------- */
function teklifKart(o) {
  const p = oyuncu(o.pid), t = takim(o.tid);
  const yen = o.tur === "yenile";
  const ist = yen ? null : oyuncuIstekEtiketi(oyuncuIstegi(p, o.tid, o.w));
  const ask = !yen && p.t >= 0 ? satisFiyati(p) : 0;
  const wMax = Math.round(o.w * 1.8 / adim(o.w)) * adim(o.w), aMax = Math.round(Math.max(o.agf * 3, 20000) / adim(o.agf)) * adim(o.agf);
  const y = U.yanit[o.id];
  return `<article class="teklif${yen ? " yenile" : ""}" id="tk${o.id}">
    <header>${arma(t, 34)}<div><h3>${esc(t.n)}</h3><div class="mut">${yen ? "Sözleşme yenileme" : "Transfer teklifi"} · <button class="bag" data-p="${p.id}"><b>${esc(p.n)}</b></button> ${mv(p.pos)} ${p.age} yaş · ${esc(LG[t.lg].ad)}</div></div>
    <div class="sag">Son gün<br><b>${tarihK(o.son)}</b></div></header>
    <div class="sartlar">
      <div><small>Bonservis</small><b>${o.fee ? para(o.fee) : "—"}</b><em>${yen ? "aynı kulüp" : p.t >= 0 ? "değeri " + para(deger(p)) : "serbest oyuncu"}</em></div>
      <div><small>Haftalık maaş</small><b>${para(o.w)}</b><em>şu an ${p.t >= 0 ? para(p.w) : "kulüpsüz"}</em></div>
      <div><small>Süre</small><b>${o.yil} yıl</b><em>${G.season + o.yil} yazına kadar</em></div>
      <div><small>Menajerlik payın</small><b>${para(o.agf)}</b><em>+ haftalık ${para(o.w * p.fee / 100)} komisyon</em></div>
    </div>
    <div class="taraflar">${ist ? `<span>Oyuncu: <b class="${ist[1]}">${ist[0]}</b></span>` : `<span>Oyuncu: <b class="${o.w >= p.w ? "iyi" : "kotu"}">${o.w >= p.w ? "Maaş artışına sıcak bakar" : "Maaşının düşmesini istemez"}</b></span>`}
      ${ask ? `<span class="mut">${esc(G.t[p.t].n)} beklentisi: ${para(ask * 0.9)}–${para(ask * 1.1)}</span>` : ""}
      <span class="mut">Pazarlık turu: ${o.tur2}</span></div>
    <div class="paz">
      <div class="kaydir"><label for="w${o.id}">İstediğin maaş <b id="wv${o.id}">${para(o.w)}</b></label><input type="range" id="w${o.id}" min="${o.w}" max="${Math.max(wMax, o.w + adim(o.w))}" step="${adim(o.w)}" value="${o.w}" data-rng="wv${o.id}"></div>
      <div class="kaydir"><label for="a${o.id}">İstediğin pay <b id="av${o.id}">${para(o.agf)}</b></label><input type="range" id="a${o.id}" min="${o.agf}" max="${Math.max(aMax, o.agf + adim(o.agf))}" step="${adim(o.agf)}" value="${o.agf}" data-rng="av${o.id}"></div>
      <div class="dgler"><button class="dg" data-act="paz" data-o="${o.id}">Pazarlık et</button><button class="dg ana" data-act="kabul" data-o="${o.id}">Kabul et</button><button class="dg sil" data-act="red" data-o="${o.id}">Reddet</button></div>
    </div>
    ${y ? `<p class="yanit ${y.k || ""}">${esc(y.m)}</p>` : ""}
  </article>`;
}
function tekliflerV() {
  const ac = G.tek.filter((o) => o.durum === "acik").sort((a, b) => a.son - b.son);
  const sun = G.sun.slice().reverse().slice(0, 30);
  const biz = G.hist.filter((h) => h.biz);
  return `<div class="bas"><div><h1>Teklifler</h1><p>Kulüplerin müşterilerin için yaptığı teklifler. Maaşı ve kendi payını kaydırıp pazarlık et; kulübün sabrı sınırsız değil. Satıcı kulübün beklentisi karşılanmazsa transfer olmaz.</p></div></div>
  ${ac.length ? ac.map(teklifKart).join("") : `<section class="kutu"><p class="bos">${pencere() ? "Açık teklif yok. Müşterinin sayfasından \"Kulüplere tanıt\" ile ilgi topla." : "Transfer dönemi kapalı. Serbest müşterilerini her zaman tanıtabilir, sözleşmesi bitmek üzere olanlar için yenileme isteyebilirsin."}</p></section>`}
  <div class="ikili">
    <section class="kutu"><header><h2>Tanıtımların</h2><span class="mut">kulüpler bir hafta içinde döner</span></header>
      ${sun.length ? `<table><tbody>${sun.map((s) => { const p = oyuncu(s.pid), t = takim(s.tid); return `<tr class="tik" data-p="${p.id}"><td>${esc(p.n)}</td><td><span class="oy">${arma(t)}${esc(t.n)}</span></td><td class="n mut">${s.d ? "yanıt geldi" : "bekleniyor"}</td></tr>`; }).join("")}</tbody></table>` : `<p class="bos">Henüz kimseyi tanıtmadın.</p>`}
    </section>
    <section class="kutu"><header><h2>Yaptığın transferler</h2><span class="mut">${biz.length}</span></header>
      ${biz.length ? `<table><tbody>${biz.map((h) => { const p = oyuncu(h.pid); return `<tr class="tik" data-p="${p.id}"><td>${esc(p.n)}</td><td class="mut">${h.f >= 0 ? esc(G.t[h.f].s) : "serbest"} → <b>${esc(G.t[h.to].n)}</b></td><td class="n">${h.fee ? para(h.fee) : "bedelsiz"}</td><td class="n mut">${tarihK(h.a)}</td></tr>`; }).join("")}</tbody></table>` : `<p class="bos">İlk transferini bekliyoruz.</p>`}
    </section>
  </div>`;
}

/* ---------- scout ---------- */
const pip = (s) => `<span class="num"><b>${s}</b><span class="mut">/20</span></span>`;
function scoutV() {
  const kap = 2 + G.ag.ofis * 2;
  const rap = G.rap.map((r) => ({ r, p: oyuncu(r.pid) })).filter((x) => x.p && !x.p.ret);
  const liste = G.liste.map(oyuncu).filter((p) => p && !p.ret);
  const bolgeSec = (s) => `<select data-act="bolge" data-id="${s.id}" aria-label="Görev">${Object.entries(BOLGE).map(([k, v]) => `<option value="${k}"${s.b === k ? " selected" : ""}>${v}</option>`).join("")}</select>`;
  return `<div class="bas"><div><h1>Scout</h1><p>Scoutların görev verdiğin bölgede oyuncu izler. İzlenen oyuncunun güç ve potansiyel aralığı daralır; iyi scout potansiyeli yüksek oyuncuyu daha çabuk fark eder.</p></div></div>
  <div class="ikili">
    <section class="kutu"><header><h2>Scout ekibin</h2><span class="mut">${G.sc.length} / ${kap}</span></header>
      ${G.sc.length ? `<div class="tablo-k"><table><thead><tr><th>Ad</th><th class="n">Beceri</th><th>Görev</th><th class="n">Maaş/hf</th><th></th></tr></thead><tbody>${G.sc.map((s) => `<tr><td>${esc(s.n)} <span class="bayrak">${s.nat}</span></td><td class="n">${pip(s.sk)}</td><td class="alan">${bolgeSec(s)}</td><td class="n">${para(s.w)}</td><td class="n"><button class="dg kucuk sil" data-act="scoutCik" data-id="${s.id}">Çıkar</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="bos">Scoutun yok. Aşağıdan birini işe al.</p>`}
    </section>
    <section class="kutu"><header><h2>İş arayan scoutlar</h2><span class="mut">liste her iki ayda yenilenir</span></header>
      <div class="tablo-k"><table><thead><tr><th>Ad</th><th class="n">Beceri</th><th>Uzmanlık</th><th class="n">Maaş/hf</th><th></th></tr></thead><tbody>${G.scHavuz.map((s, i) => `<tr><td>${esc(s.n)} <span class="bayrak">${s.nat}</span></td><td class="n">${pip(s.sk)}</td><td>${BOLGE[s.uz]}</td><td class="n">${para(s.w)}</td><td class="n"><button class="dg kucuk" data-act="scoutAl" data-i="${i}" title="İmza parası ${para(s.w * 4)}">İşe al</button></td></tr>`).join("")}</tbody></table></div>
      <p class="ic mut" style="margin:0;font-size:14px">İşe alırken dört haftalık maaşı imza parası olarak ödersin.</p>
    </section>
  </div>
  <section class="kutu"><header><h2>Raporlar</h2><span class="mut">son ${rap.length}</span></header>
    ${rap.length ? kartlar(rap.map((x) => x.p), (p) => oyKart(p, `<small>${agTag(p)}</small>`, `<span class="not ${raporNotu(p)}">${raporNotu(p)}</span>`)) + `<div class="tablo-k mob-gizle"><table><thead><tr><th class="k">Not</th><th>Oyuncu</th><th>Mevki</th><th class="n">Yaş</th><th>Kulüp</th><th class="n">Güç</th><th class="n">Pot.</th><th class="gizle-k">Menajer</th><th class="n gizle-k">Rapor</th></tr></thead><tbody>
    ${rap.map(({ r, p }) => `<tr class="tik" data-p="${p.id}"><td class="k"><span class="not ${raporNotu(p)}">${raporNotu(p)}</span></td><td>${oyAd(p)}</td><td>${mv(p.pos)}</td><td class="n">${p.age}</td><td>${kulup(p)}</td><td class="n">${rk(p)}</td><td class="n">${rk(p, "pot")}</td><td class="gizle-k">${agTag(p)}</td><td class="n gizle-k mut">${tarihK(r.a)} · ${esc(r.s.split(" ")[1] || r.s)}</td></tr>`).join("")}
    </tbody></table></div>` : `<p class="bos">Henüz rapor yok. Haftayı oynattıkça scoutların rapor yollar.</p>`}
  </section>
  <section class="kutu"><header><h2>İzleme listen</h2><span class="mut">"İzleme listem" görevli scout bu oyuncuları izler</span></header>
    ${liste.length ? kartlar(liste, (p) => oyKart(p, `<small>${agTag(p)}<span>· bilgi %${Math.round(p.kn)}</span></small>`)) + `<div class="tablo-k mob-gizle"><table><thead><tr><th>Oyuncu</th><th>Mevki</th><th class="n">Yaş</th><th>Kulüp</th><th class="n">Güç</th><th class="n">Pot.</th><th class="n gizle-k">Bilgi</th><th>Menajer</th></tr></thead><tbody>${liste.map((p) => `<tr class="tik" data-p="${p.id}"><td>${oyAd(p)}</td><td>${mv(p.pos)}</td><td class="n">${p.age}</td><td>${kulup(p)}</td><td class="n">${rk(p)}</td><td class="n">${rk(p, "pot")}</td><td class="n gizle-k">%${Math.round(p.kn)}</td><td>${agTag(p)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="bos">Listen boş. Bir oyuncunun sayfasından ekleyebilirsin.</p>`}
  </section>`;
}

/* ---------- oyuncu ara ---------- */
function oyuncularV() {
  const f = U.oy;
  const q = f.q.trim().toLocaleLowerCase("tr");
  let l = G.p.filter((p) => !p.ret && p.pos);
  if (q) l = l.filter((p) => p.n.toLocaleLowerCase("tr").includes(q) || (p.t >= 0 && G.t[p.t].n.toLocaleLowerCase("tr").includes(q)));
  if (f.lg) l = l.filter((p) => f.lg === "serbest" ? p.t < 0 : p.t >= 0 && G.t[p.t].lg === f.lg);
  if (f.pos) l = l.filter((p) => p.pos === f.pos || MEVKI[p.pos].g === f.pos);
  if (f.yas) l = l.filter((p) => p.age <= +f.yas);
  if (f.st === "yok") l = l.filter((p) => p.ag === 0);
  else if (f.st === "bit") l = l.filter((p) => p.ag === 0 || (p.ag > 1 && p.ae <= G.season + 1));
  else if (f.st === "biz") l = l.filter((p) => p.ag === 1);
  else if (f.st === "rakip") l = l.filter((p) => p.ag > 1);
  else if (f.st === "liste") l = l.filter((p) => G.liste.includes(p.id));
  const key = { ad: (p) => p.n, yas: (p) => p.age, ovr: (p) => orta(p, "ovr"), pot: (p) => orta(p, "pot"), deg: (p) => deger(p), kn: (p) => p.kn, kul: (p) => p.t >= 0 ? G.t[p.t].n : "" }[f.s];
  l.sort((a, b) => { const x = key(a), y = key(b); return (typeof x === "string" ? x.localeCompare(y, "tr") : x - y) * -f.y; });
  const N = 50, sf = Math.min(f.sf, Math.max(0, Math.ceil(l.length / N) - 1));
  f.sf = sf;
  const sayfa = l.slice(sf * N, sf * N + N);
  const sel = (id, ad, ops, v) => `<label>${ad}<select data-act="filtre" data-k="${id}">${ops.map(([k, a]) => `<option value="${k}"${v === k ? " selected" : ""}>${a}</option>`).join("")}</select></label>`;
  return `<div class="bas"><div><h1>Oyuncu ara</h1><p>${G.p.filter((p) => !p.ret && p.pos).length} oyuncu. Aralıklı puanlar tahmindir; scoutların izledikçe netleşir.</p></div></div>
  <section class="kutu">
    <div class="filtre">
      <label>Ad ya da kulüp<input type="search" id="oyAra" value="${esc(f.q)}" placeholder="ör. Kenan Yıldız" autocomplete="off"></label>
      ${sel("lg", "Lig", [["", "Hepsi"], ...LIGLER.map((x) => [x.id, x.ad]), ["serbest", "Serbest oyuncular"]], f.lg)}
      ${sel("pos", "Mevki", [["", "Hepsi"], ["KL", "Kaleci"], ["DF", "Defans"], ["OS", "Orta saha"], ["FV", "Forvet"], ...MEVKI_SIRA.map((m) => [m, MEVKI[m].ad])], f.pos)}
      ${sel("yas", "Yaş", [["", "Hepsi"], ["19", "19 ve altı"], ["21", "21 ve altı"], ["23", "23 ve altı"], ["27", "27 ve altı"]], f.yas)}
      ${sel("st", "Menajer durumu", [["", "Hepsi"], ["yok", "Menajeri yok"], ["bit", "Görüşmeye açık"], ["rakip", "Rakip ajansta"], ["biz", "Senin müşterilerin"], ["liste", "İzleme listen"]], f.st)}
    </div>
    ${kartlar(sayfa, (p) => oyKart(p, `<small>${agTag(p)}</small>`))}
    <div class="tablo-k mob-gizle"><table><thead><tr>${th("oy", "ad", "Oyuncu")}<th>Mevki</th>${th("oy", "yas", "Yaş", "n")}${th("oy", "kul", "Kulüp")}${th("oy", "ovr", "Güç", "n")}${th("oy", "pot", "Pot.", "n")}${th("oy", "deg", "Değer", "n")}${th("oy", "kn", "Bilgi", "n gizle-k")}<th class="gizle-k">Menajer</th></tr></thead><tbody>
    ${sayfa.map((p) => `<tr class="tik${p.ag === 1 ? " biz-satir" : ""}" data-p="${p.id}"><td>${oyAd(p)}</td><td>${mv(p.pos)}</td><td class="n">${p.age}</td><td>${kulup(p)}</td><td class="n">${rk(p)}</td><td class="n">${rk(p, "pot")}</td><td class="n">${para(deger(p))}</td><td class="n gizle-k">%${Math.round(p.kn)}</td><td class="gizle-k">${agTag(p)}</td></tr>`).join("") || `<tr><td colspan="9" class="bos">Bu filtreyle oyuncu yok.</td></tr>`}
    </tbody></table></div>
    <div class="sayfala"><span>${l.length} oyuncu · sayfa ${sf + 1} / ${Math.max(1, Math.ceil(l.length / N))}</span><span class="dgler"><button class="dg kucuk" data-act="sf" data-d="-1"${sf === 0 ? " disabled" : ""}>Önceki</button><button class="dg kucuk" data-act="sf" data-d="1"${(sf + 1) * N >= l.length ? " disabled" : ""}>Sonraki</button></span></div>
  </section>`;
}

/* ---------- ligler ---------- */
function liglerV() {
  const lg = U.lig;
  const pd = puanDurumu(lg);
  const oy = G.p.filter((p) => !p.ret && p.t >= 0 && G.t[p.t].lg === lg);
  const kral = oy.slice().sort((a, b) => b.gl - a.gl || b.as - a.as).slice(0, 15);
  const asist = oy.slice().sort((a, b) => b.as - a.as || b.gl - a.gl).slice(0, 10);
  const son = (G.son || []).filter((m) => m.lg === lg);
  const trf = G.hist.filter((h) => G.t[h.to].lg === lg || (h.f >= 0 && G.t[h.f].lg === lg)).slice(0, 25);
  return `<div class="bas"><div><h1>${esc(LG[lg].ad)}</h1><p>${esc(LG[lg].ulke)} · ${pd.length} takım · ${G.season}/${String(G.season + 1).slice(2)}</p></div></div>
  <div class="sekme">${LIGLER.map((l) => `<button class="${l.id === lg ? "on" : ""}" data-act="lig" data-l="${l.id}">${esc(l.ad)}</button>`).join("")}</div>
  <div class="ikili" style="margin-top:18px">
    <section class="kutu"><header><h2>Puan durumu</h2></header><div class="tablo-k"><table><thead><tr><th class="n">#</th><th>Takım</th><th class="n">O</th><th class="n">G</th><th class="n">B</th><th class="n">M</th><th class="n gizle-k">A</th><th class="n gizle-k">Y</th><th class="n">Av</th><th class="n">P</th><th class="gizle-k">Form</th></tr></thead><tbody>
      ${pd.map((t, i) => { const s = t.st; const biz = musteriler().some((p) => p.t === t.id); return `<tr class="tik${biz ? " biz-satir" : ""}" data-t="${t.id}"><td class="n">${i + 1}</td><td><span class="oy">${arma(t)}<b>${esc(t.n)}</b></span></td><td class="n">${s[0]}</td><td class="n">${s[1]}</td><td class="n">${s[2]}</td><td class="n">${s[3]}</td><td class="n gizle-k">${s[4]}</td><td class="n gizle-k">${s[5]}</td><td class="n">${s[4] - s[5]}</td><td class="n"><b>${s[6]}</b></td><td class="gizle-k mut num">${t.frm.split("").join(" ")}</td></tr>`; }).join("")}
    </tbody></table></div></section>
    <div>
      <section class="kutu"><header><h2>Gol krallığı</h2></header><table><tbody>${kral.map((p, i) => `<tr class="tik${p.ag === 1 ? " biz-satir" : ""}" data-p="${p.id}"><td class="n mut">${i + 1}</td><td><b>${esc(p.n)}</b></td><td>${arma(G.t[p.t])} ${esc(G.t[p.t].s)}</td><td class="n"><b>${p.gl}</b></td></tr>`).join("")}</tbody></table></section>
      <section class="kutu"><header><h2>Asist</h2></header><table><tbody>${asist.map((p, i) => `<tr class="tik${p.ag === 1 ? " biz-satir" : ""}" data-p="${p.id}"><td class="n mut">${i + 1}</td><td><b>${esc(p.n)}</b></td><td>${arma(G.t[p.t])} ${esc(G.t[p.t].s)}</td><td class="n"><b>${p.as}</b></td></tr>`).join("")}</tbody></table></section>
      ${son.length ? `<section class="kutu"><header><h2>Son hafta</h2></header><div style="padding:6px 0">${son.map((m) => `<div class="sonuc"><span>${esc(G.t[m.h].n)}</span><b>${m.x} – ${m.y}</b><span>${esc(G.t[m.a].n)}</span></div>`).join("")}</div></section>` : ""}
    </div>
  </div>
  <section class="kutu"><header><h2>Ligdeki transferler</h2></header>${trf.length ? `<div class="tablo-k"><table><tbody>${trf.map((h) => { const p = oyuncu(h.pid); return `<tr class="tik${h.biz ? " biz-satir" : ""}" data-p="${p.id}"><td><b>${esc(p.n)}</b></td><td class="mut">${h.f >= 0 ? esc(G.t[h.f].n) : "serbest"}</td><td>→ ${esc(G.t[h.to].n)}</td><td class="n">${h.fee ? para(h.fee) : "bedelsiz"}</td><td class="n mut gizle-k">${tarihK(h.a)}</td></tr>`; }).join("")}</tbody></table></div>` : `<p class="bos">Bu sezon henüz transfer yok.</p>`}</section>`;
}

/* ---------- ajans ---------- */
function ajansV() {
  const o = OFIS[G.ag.ofis], n = OFIS[G.ag.ofis + 1];
  const led = G.led.slice(0, 12);
  const mx = Math.max(1, ...led.map((h) => Math.max(h.gel, h.gid)));
  const sir = ajansDegerleri();
  const gecen = G.led.find((h) => h.a === aw() - 1);
  return `<div class="bas"><div><h1>${esc(G.ag.ad)}</h1><p>${G.ag.sahip ? esc(G.ag.sahip) + " · " : ""}merkez ${esc(LG[G.ag.us].ulke)} · toplam kazanç ${para(G.ag.top)} · ${G.ag.trs} transfer${G.ag.enb ? " · en büyüğü " + para(G.ag.enb) : ""}</p></div></div>
  <div class="uclu">
    <section class="kutu"><header><h2>Ofis</h2></header><div class="ic">
      <p style="margin:0 0 6px"><b style="font:700 28px/1 var(--d)">${o.ad}</b></p>
      <p class="mut" style="margin:0 0 14px">${o.kap} müşteri · ${2 + G.ag.ofis * 2} scout · haftalık kira ${para(o.kira)}</p>
      ${n ? `<p style="margin:0 0 10px">Sonraki: <b>${n.ad}</b> — ${n.kap} müşteri, ${4 + G.ag.ofis * 2} scout, kira ${para(n.kira)}/hf.</p><button class="dg ana" data-act="ofis"${G.ag.cash < n.bedel ? " disabled" : ""}>Taşın · ${para(n.bedel)}</button>` : `<p class="mut">En büyük ofistesin.</p>`}
    </div></section>
    <section class="kutu"><header><h2>Geçen hafta</h2></header>${gecen ? `<table><tbody>${gecen.k.map(([ne, t]) => `<tr><td>${esc(ne)}</td><td class="n ${t < 0 ? "kotu" : "iyi"}">${t > 0 ? "+" : ""}${para(t)}</td></tr>`).join("")}<tr><td><b>Net</b></td><td class="n"><b>${para(gecen.gel - gecen.gid)}</b></td></tr></tbody></table>` : `<p class="bos">İlk haftayı oynat.</p>`}</section>
    <section class="kutu"><header><h2>Son 12 hafta</h2><span class="mut"><span class="iyi">gelir</span> · <span class="kotu">gider</span></span></header><div style="padding:8px 0">
      ${led.length ? led.map((h) => `<div class="bar-satir"><span class="mut">${tarihK(h.a).replace(/ \d{4}$/, "")}</span><span class="bar-ic"><i style="width:${(h.gel / mx * 100).toFixed(1)}%"></i><i class="g" style="width:${(h.gid / mx * 100).toFixed(1)}%"></i></span><span class="n num ${h.gel - h.gid < 0 ? "kotu" : ""}">${para(h.gel - h.gid)}</span></div>`).join("") : `<p class="bos">Veri yok.</p>`}
    </div></section>
  </div>
  <div class="ikili">
    <section class="kutu"><header><h2>Ajans sıralaması</h2><span class="mut">temsil edilen oyuncuların toplam değeri</span></header><table><thead><tr><th class="n">#</th><th>Ajans</th><th class="n">Oyuncu</th><th class="n">Toplam değer</th></tr></thead><tbody>
      ${sir.map((a, i) => `<tr class="${a.biz ? "biz-satir" : ""}"><td class="n">${i + 1}</td><td>${a.biz ? `<b>${esc(a.ad)}</b>` : esc(a.ad)}</td><td class="n">${a.n}</td><td class="n">${para(a.v)}</td></tr>`).join("")}
    </tbody></table></section>
    <div>
      <section class="kutu"><header><h2>Başarılar</h2><span class="mut">${Object.keys(G.bas).length} / ${BASARI.length}</span></header>
        ${BASARI.map(([k, ad, ac]) => `<div class="basari${G.bas[k] != null ? " ok" : ""}"><i></i><div><b>${ad}</b><p>${ac}${G.bas[k] != null ? " · " + tarihK(G.bas[k]) : ""}</p></div></div>`).join("")}
      </section>
      <section class="kutu"><header><h2>Oyun</h2></header><div class="ic">
        <p class="mut" style="margin:0 0 12px">Oyun her hafta bu tarayıcıya otomatik kaydedilir.</p>
        <button class="dg sil" data-act="yeniOyun">Yeni oyun başlat</button>
      </div></section>
    </div>
  </div>`;
}

/* ---------- oyuncu çekmecesi ---------- */
function cizgi(a, b) {
  const l = (a - 40) / 59 * 100, w = Math.max(1.6, (b - a) / 59 * 100);
  return `<div class="cizgi"><i style="left:${kis(l, 0, 98).toFixed(1)}%;width:${w.toFixed(1)}%"></i></div>`;
}
function oyuncuAc(id) {
  const p = oyuncu(id);
  if (!p) return;
  U.acik = { tur: "p", id };
  if (p.ret) return cekmece(`<div class="ck-bas"><button class="kapat" data-act="kapat" aria-label="Kapat">×</button><h2>${esc(p.n)}</h2><p>Futbolu bıraktı.</p></div>`);
  const biz = p.ag === 1;
  const [o1, o2] = tahmin(p, "ovr"), [p1, p2] = tahmin(p, "pot");
  const t = p.t >= 0 ? takim(p.t) : null;
  const acik = G.tek.filter((o) => o.pid === p.id && o.durum === "acik");
  const engel = biz ? null : temsilEngel(p);
  const listede = G.liste.includes(p.id);
  let eylem = "";
  if (biz) {
    const tanitOk = pencere() || p.t < 0;
    eylem = `<div class="dgler"><button class="dg ana" data-act="tanit" data-id="${p.id}"${tanitOk ? "" : " disabled"}>Kulüplere tanıt</button>
      ${p.t >= 0 ? `<button class="dg" data-act="yenile" data-id="${p.id}">Kulüpten yeni sözleşme iste</button>` : ""}
      ${p.ae <= G.season + 1 ? `<button class="dg" data-act="uzat" data-id="${p.id}">Menajerlik sözleşmesini uzat</button>` : ""}
      <button class="dg sil" data-act="birak" data-id="${p.id}">Yollarını ayır</button></div>
      ${tanitOk ? "" : `<p class="mut" style="margin:10px 0 0;font-size:14px">Sözleşmeli oyuncuları yalnızca transfer dönemlerinde tanıtabilirsin.</p>`}`;
  } else {
    eylem = `<div class="dgler"><button class="dg ana" data-act="temsil" data-id="${p.id}"${engel ? " disabled" : ""}>Temsil teklifi yap</button>
      <button class="dg" data-act="liste" data-id="${p.id}">${listede ? "İzleme listesinden çıkar" : "İzleme listesine ekle"}</button></div>
      ${engel ? `<p class="mut" style="margin:10px 0 0;font-size:14px">${esc(engel)}</p>` : ""}`;
  }
  const ort = p.apps ? (p.rt / p.apps).toFixed(2) : "—";
  cekmece(`<div class="ck-bas"><button class="kapat" data-act="kapat" aria-label="Kapat">×</button>
    <h2>${esc(p.n)}</h2>
    <p>${mv(p.pos)} <span>${MEVKI[p.pos].ad}</span><span>${p.age} yaş</span><span>${esc(ULKE[p.nat] || p.nat)}</span></p>
    <p>${t ? `<button class="bag oy" data-t="${t.id}">${arma(t, 20)}<span>${esc(t.n)}</span></button><span>${esc(LG[t.lg].ad)}</span>` : "<span>Serbest oyuncu</span>"} ${agTag(p)}</p></div>
  <div class="guc-blok"><div><small>Güç</small><b class="num">${o1 === o2 ? o1 : o1 + "–" + o2}</b>${cizgi(o1, o2)}</div><div><small>Potansiyel</small><b class="num">${p1 === p2 ? p1 : p1 + "–" + p2}</b>${cizgi(p1, p2)}</div></div>
  <div class="bilgi">
    <div><small>Piyasa değeri</small><b>${para(deger(p))}</b></div>
    <div><small>Haftalık maaş</small><b>${t ? para(p.w) : "—"}</b></div>
    <div><small>Kulüp sözleşmesi</small><b>${t ? p.ce + " yazına kadar" : "Yok"}</b></div>
    <div><small>${biz ? "Bizimle sözleşme" : "Menajerlik sözleşmesi"}</small><b>${p.ag ? p.ae + " yazına kadar" : "Yok"}${biz ? ` · %${p.fee}` : ""}</b></div>
    <div><small>${biz ? "Mutluluk" : "Hakkındaki bilgimiz"}</small><b>${biz ? mutlu(p.hap) + " " + Math.round(p.hap) : "%" + Math.round(p.kn)}</b></div>
    <div><small>Bu sezon</small><b>${p.apps} maç · ${p.gl} gol · ${p.as} asist · ${ort}</b></div>
    ${p.inj ? `<div><small>Sakatlık</small><b class="kotu">${p.inj} hafta</b></div>` : ""}
    ${biz && t ? `<div><small>Haftalık komisyonun</small><b>${para(p.w * p.fee / 100)}</b></div>` : ""}
  </div>
  <div class="ck-bolum"><h3>Ne yapacaksın?</h3>${eylem}</div>
  ${acik.length ? `<div class="ck-bolum"><h3>Masadaki teklifler</h3><table><tbody>${acik.map((o) => `<tr class="tik" data-act="git" data-h="teklifler"><td><span class="oy">${arma(takim(o.tid))}<b>${esc(takim(o.tid).n)}</b></span></td><td class="n">${o.tur === "yenile" ? "Yenileme" : o.fee ? para(o.fee) : "Serbest"}</td><td class="n">${para(o.w)}/hf</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${p.kar && p.kar.length ? `<div class="ck-bolum"><h3>Geçmiş sezonlar</h3><table><thead><tr><th>Sezon</th><th>Kulüp</th><th class="n">Maç</th><th class="n">Gol</th><th class="n">Asist</th><th class="n">Ort.</th></tr></thead><tbody>${p.kar.slice().reverse().map(([s, tid, a, g, as, r]) => `<tr><td>${s}/${String(s + 1).slice(2)}</td><td>${tid >= 0 ? esc(G.t[tid].n) : "Serbest"}</td><td class="n">${a}</td><td class="n">${g}</td><td class="n">${as}</td><td class="n">${r || "—"}</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${!biz && p.kn < 96 ? `<div class="ck-bolum mut" style="font-size:14px">Puanlar tahmindir. Oyuncuyu izleme listene ekleyip bir scoutu "İzleme listem" görevine verirsen aralık daralır.</div>` : ""}`);
}
function kulupAc(id) {
  const t = takim(id);
  U.acik = { tur: "t", id };
  const pd = puanDurumu(t.lg);
  const sq = kadro(id).map(oyuncu).sort((a, b) => MEVKI_SIRA.indexOf(a.pos) - MEVKI_SIRA.indexOf(b.pos) || b.ovr - a.ovr);
  const xi = ilk11(id);
  cekmece(`<div class="ck-bas" style="border-bottom:5px solid ${t.c1}"><button class="kapat" data-act="kapat" aria-label="Kapat">×</button>
    <h2 style="display:flex;gap:12px;align-items:center">${arma(t, 40)}${esc(t.n)}</h2>
    <p><span>${esc(LG[t.lg].ad)}</span><span>${pd.indexOf(t) + 1}. sırada · ${t.st[6]} puan</span></p></div>
  <div class="bilgi">
    <div><small>Kulüp itibarı</small><b>${Math.round(t.rep)}</b></div>
    <div><small>Transfer bütçesi</small><b class="${t.bud < 0 ? "kotu" : ""}">${para(t.bud)}</b></div>
    <div><small>İlk 11 ortalaması</small><b>${guc(id).toFixed(1)}</b></div>
    <div><small>Kadro</small><b>${sq.length} oyuncu</b></div>
  </div>
  <div class="ck-bolum"><h3>Kadro</h3>${kartlar(sq, (p) => oyKart(p, `<small>${xi.includes(p.id) ? "<span>ilk 11 ·</span>" : ""}${agTag(p)}</small>`))}<table class="mob-gizle"><thead><tr><th>Oyuncu</th><th>Mevki</th><th class="n">Yaş</th><th class="n">Güç</th><th class="n">Pot.</th><th class="gizle-k">Menajer</th></tr></thead><tbody>
    ${sq.map((p) => `<tr class="tik${p.ag === 1 ? " biz-satir" : ""}" data-p="${p.id}"><td><span class="oy"><b>${esc(p.n)}</b>${xi.includes(p.id) ? `<small>ilk 11</small>` : ""}</span></td><td>${mv(p.pos)}</td><td class="n">${p.age}</td><td class="n">${rk(p)}</td><td class="n">${rk(p, "pot")}</td><td class="gizle-k">${agTag(p)}</td></tr>`).join("")}
  </tbody></table></div>`);
}
function cekmece(html) {
  const c = $("#cekmece");
  c.innerHTML = html;
  c.hidden = false; $("#perde").hidden = false;
  c.scrollTop = 0;
  c.querySelector(".kapat")?.focus({ preventScroll: true });
}
function cekmeceKapat() { $("#cekmece").hidden = true; $("#perde").hidden = true; U.acik = null; }
function cekmeceTazele() {
  if (!U.acik || $("#cekmece").hidden) return;
  const y = $("#cekmece").scrollTop;
  if (U.acik.tur === "p") oyuncuAc(U.acik.id); else kulupAc(U.acik.id);
  $("#cekmece").scrollTop = y;
}

/* ---------- modallar ---------- */
function modal(html) { $("#modalIc").innerHTML = html; $("#modal").hidden = false; $("#modalIc").querySelector("button, input")?.focus(); }
function modalKapat() { $("#modal").hidden = true; }
function temsilModal(pid, yenileme) {
  const p = oyuncu(pid);
  const st = { fee: yenileme ? p.fee : 10, bonus: 0, yil: 2 };
  const bmax = Math.max(0, Math.min(G.ag.cash, Math.max(50000, Math.round(p.w * 26 / 1000) * 1000)));
  const bad = bmax > 200000 ? 5000 : 1000;
  const need = Math.round(ihtiyacItibar(p));
  const ciz = () => {
    const s = temsilSkor(p, st.fee, st.bonus, st.yil, yenileme);
    const [e, k] = istekEtiketi(s);
    $("#tpTepki").className = "tepki " + k; $("#tpTepki").textContent = e;
    $("#tpFee").textContent = "%" + st.fee; $("#tpBon").textContent = para(st.bonus);
    $("#tpKom").textContent = p.t >= 0 ? `Haftalık komisyonun: ${para(p.w * st.fee / 100)}` : "Kulübü olmadığı için şu an komisyon yok.";
    document.querySelectorAll("#tpYil button").forEach((b) => b.classList.toggle("on", +b.dataset.v === st.yil));
  };
  modal(`<header><h2>${yenileme ? "Sözleşmeyi uzat" : "Temsil teklifi"}: ${esc(p.n)}</h2><p>${yenileme ? `Mutluluğu ${Math.round(p.hap)}. Mutsuz müşteriler kolay ikna olmaz.` : `Bu oyuncu yaklaşık ${need} itibarlı bir menajer bekliyor; senin itibarın ${Math.round(G.ag.rep)}.`}</p></header>
  <div class="modal-govde">
    <div class="kaydir"><label for="tpF">Komisyon (maaşından) <b id="tpFee"></b></label><input type="range" id="tpF" min="3" max="20" step="1" value="${st.fee}"><div class="mut" id="tpKom" style="font-size:14px"></div></div>
    <div class="kaydir"><label for="tpB">İmza parası <b id="tpBon"></b></label><input type="range" id="tpB" min="0" max="${bmax}" step="${bad}" value="0"${bmax ? "" : " disabled"}></div>
    <div><div class="mut" style="font-size:14px;margin-bottom:4px">Süre</div><div class="secim" id="tpYil"><button type="button" data-v="1">1 yıl</button><button type="button" data-v="2">2 yıl</button><button type="button" data-v="3">3 yıl</button></div></div>
    <div class="tepki" id="tpTepki"></div>
    <div class="dgler"><button class="dg ana" id="tpGit">${yenileme ? "Uzatmayı öner" : "Teklifi götür"}</button><button class="dg" data-act="mkapat">Vazgeç</button></div>
  </div>`);
  $("#tpF").oninput = (e) => { st.fee = +e.target.value; ciz(); };
  $("#tpB").oninput = (e) => { st.bonus = +e.target.value; ciz(); };
  $("#tpYil").onclick = (e) => { const b = e.target.closest("button"); if (b) { st.yil = +b.dataset.v; ciz(); } };
  $("#tpGit").onclick = () => {
    const r = temsilTeklif(pid, st.fee, st.bonus, st.yil, yenileme);
    modalKapat();
    tost(r.m, r.ok ? "iyi" : "kotu");
    hepsi();
  };
  ciz();
}
function tanitModal(pid) {
  const p = oyuncu(pid);
  const st = { lg: "", sec: new Set() };
  const ciz = () => {
    const l = G.t.filter((t) => t.id !== p.t && (!st.lg || t.lg === st.lg)).map((t) => ({ t, uy: baslarMi(p, t.id), but: p.t < 0 || t.bud >= satisFiyati(p) * 0.9, gon: G.sun.some((s) => s.pid === pid && s.tid === t.id) }))
      .sort((a, b) => (b.uy + b.but) - (a.uy + a.but) || b.t.rep - a.t.rep);
    $("#tnList").innerHTML = l.map(({ t, uy, but, gon }) => `<label><input type="checkbox" value="${t.id}"${st.sec.has(t.id) ? " checked" : ""}${gon ? " disabled" : ""}>${arma(t, 20)}<span><b>${esc(t.n)}</b><br><small>${esc(LG[t.lg].ad)} · itibar ${Math.round(t.rep)} · bütçe ${para(t.bud)}</small></span><small class="${gon ? "mut" : uy && but ? "iyi" : uy ? "orta" : "mut"}">${gon ? "tanıtıldı" : uy && but ? "ihtiyacı var" : uy ? "bütçe dar" : "kadro güçlü"}</small></label>`).join("");
    $("#tnGit").textContent = `Seçilenlere tanıt (${st.sec.size})`;
    $("#tnGit").disabled = !st.sec.size;
  };
  modal(`<header><h2>Kulüplere tanıt: ${esc(p.n)}</h2><p>En fazla 5 kulüp seç. Kulüpler bir hafta içinde ya teklifle ya da gerekçeyle döner. ${p.t >= 0 ? `Satış beklentisi yaklaşık ${para(satisFiyati(p))}.` : "Serbest oyuncu: bonservis yok."}</p></header>
  <div class="modal-govde">
    <div class="alan"><select id="tnLg" aria-label="Lig"><option value="">Tüm ligler</option>${LIGLER.map((l) => `<option value="${l.id}">${esc(l.ad)}</option>`).join("")}</select></div>
    <div class="klist" id="tnList"></div>
    <div class="dgler"><button class="dg ana" id="tnGit"></button><button class="dg" data-act="mkapat">Vazgeç</button></div>
  </div>`);
  $("#tnLg").onchange = (e) => { st.lg = e.target.value; ciz(); };
  $("#tnList").onchange = (e) => {
    const id = +e.target.value;
    if (e.target.checked) { if (st.sec.size >= 5) { e.target.checked = false; tost("En fazla 5 kulüp seçebilirsin.", "orta"); return; } st.sec.add(id); } else st.sec.delete(id);
    $("#tnGit").textContent = `Seçilenlere tanıt (${st.sec.size})`; $("#tnGit").disabled = !st.sec.size;
  };
  $("#tnGit").onclick = () => {
    const h = tanit(pid, [...st.sec]);
    modalKapat();
    tost(h || `${p.n} ${st.sec.size} kulübe tanıtıldı. Yanıtlar haftaya.`, h ? "kotu" : "iyi");
    hepsi();
  };
  ciz();
}
function onay(baslik, metin, dugme, f) {
  modal(`<header><h2>${esc(baslik)}</h2><p>${esc(metin)}</p></header><div class="modal-govde"><div class="dgler"><button class="dg sil" id="onayEvet">${esc(dugme)}</button><button class="dg" data-act="mkapat">Vazgeç</button></div></div>`);
  $("#onayEvet").onclick = () => { modalKapat(); f(); };
}

/* ---------- çizim ---------- */
const VIEWS = { masa, musteriler: musterilerV, teklifler: tekliflerV, scout: scoutV, oyuncular: oyuncularV, ligler: liglerV, ajans: ajansV };
function hepsi(kaydir) {
  if (!G) return;
  const h = location.hash.slice(1);
  U.v = VIEWS[h] ? h : "masa";
  bantCiz(); navCiz(); altCiz();
  const odak = document.activeElement && document.activeElement.id === "oyAra" ? document.activeElement.selectionStart : null;
  ana.innerHTML = VIEWS[U.v]();
  if (odak != null) { const i = $("#oyAra"); i.focus(); i.setSelectionRange(odak, odak); }
  if (kaydir) window.scrollTo(0, 0);
  cekmeceTazele();
}

/* ---------- olaylar ---------- */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act],[data-t],[data-p]");
  if (!el) return;
  const a = el.dataset.act;
  if (a) {
    if (el.tagName === "SELECT") return;
    const d = el.dataset;
    switch (a) {
      case "kapat": return cekmeceKapat();
      case "mkapat": modalKapat(); if (el.tagName !== "A") return; return;
      case "daha": e.preventDefault(); return dahaModal();
      case "oynat": return oynat();
      case "git": cekmeceKapat(); location.hash = "#" + d.h; return;
      case "msg": {
        const m = G.in.find((x) => x.id === +d.id);
        if (!m) return;
        m.ok = 1; navCiz(); el.parentElement.classList.add("okundu");
        if (m.oid && G.tek.some((o) => o.id === m.oid && o.durum === "acik")) { location.hash = "#teklifler"; setTimeout(() => document.getElementById("tk" + m.oid)?.scrollIntoView({ block: "start" }), 30); }
        else if (m.pid != null) oyuncuAc(m.pid);
        return;
      }
      case "hepsiOkundu": G.in.forEach((m) => (m.ok = 1)); kaydet(); return hepsi();
      case "sirala": { const st = U[d.tab]; if (st.s === d.s) st.y = -st.y; else { st.s = d.s; st.y = d.s === "ad" || d.s === "kul" ? 1 : -1; } if (U.oy) U.oy.sf = 0; return hepsi(); }
      case "sf": U.oy.sf += +d.d; hepsi(); return window.scrollTo(0, 0);
      case "lig": U.lig = d.l; return hepsi();
      case "paz": case "kabul": case "red": {
        const id = +d.o;
        let r;
        if (a === "paz") r = pazarlik(id, +$("#w" + id).value, +$("#a" + id).value);
        else if (a === "kabul") r = teklifKabul(id);
        else { teklifRed(id); r = { m: "Teklifi reddettin.", k: "" }; }
        U.yanit[id] = r;
        kaydet();
        if (a !== "paz" || G.tek.find((o) => o.id === id).durum !== "acik") tost(r.m, r.k);
        return hepsi();
      }
      case "temsil": return temsilModal(+d.id, false);
      case "uzat": return temsilModal(+d.id, true);
      case "tanit": return tanitModal(+d.id);
      case "yenile": { const h = yenilemeIste(+d.id); kaydet(); tost(h || "Kulüple görüştün. Yanıt gelen kutunda.", h ? "orta" : ""); return hepsi(); }
      case "birak": { const p = oyuncu(+d.id); return onay(`${p.n} ile yollarını ayır`, "Sözleşmeyi feshedersen oyuncu ajansından ayrılır ve itibarın biraz düşer.", "Feshet", () => { birak(p.id); kaydet(); hepsi(); }); }
      case "liste": { const id = +d.id; if (G.liste.includes(id)) G.liste = G.liste.filter((x) => x !== id); else G.liste.push(id); kaydet(); return hepsi(); }
      case "scoutAl": { const h = scoutAl(+d.i); kaydet(); tost(h || "Yeni scout ekibe katıldı.", h ? "kotu" : "iyi"); return hepsi(); }
      case "scoutCik": { const s = G.sc.find((x) => x.id === +d.id); return onay(`${s.n} işten çıkarılsın mı?`, "Scout ekipten ayrılır, maaşı kasadan çıkmaz.", "Çıkar", () => { scoutCikar(s.id); kaydet(); hepsi(); }); }
      case "ofis": { const h = ofisBuyut(); kaydet(); tost(h || "Yeni ofise taşındın.", h ? "kotu" : "iyi"); return hepsi(); }
      case "yeniOyun": return onay("Yeni oyun", "Mevcut şirketin silinir. Bu geri alınamaz.", "Sil ve yeniden başla", () => { kayitSil(); G = null; cekmeceKapat(); giris(false); });
      case "devam": return basla();
    }
    return;
  }
  if (el.dataset.t) return kulupAc(+el.dataset.t);
  if (el.dataset.p) return oyuncuAc(+el.dataset.p);
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.act === "filtre") { U.oy[el.dataset.k] = el.value; U.oy.sf = 0; hepsi(); }
  if (el.dataset.act === "bolge") { const s = G.sc.find((x) => x.id === +el.dataset.id); if (s) { s.b = el.value; kaydet(); tost(`${s.n} artık ${BOLGE[s.b]} bölgesinde.`); } }
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "oyAra") { U.oy.q = el.value; U.oy.sf = 0; hepsi(); }
  if (el.dataset.rng) $("#" + el.dataset.rng).textContent = para(+el.value);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!$("#modal").hidden) modalKapat(); else cekmeceKapat(); }
});
$("#perde").addEventListener("click", cekmeceKapat);
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") modalKapat(); });
window.addEventListener("hashchange", () => { if (G) hepsi(true); });
$("#oynat").addEventListener("click", () => oynat());
function oynat() {
  if (!G || G.bitti || oynuyor) return;
  oynuyor = true;
  const once = { cash: G.ag.cash, msg: G.msgId, trs: G.ag.trs };
  const b = $("#oynat"); b.disabled = true;
  setTimeout(() => {
    haftaIlerle();
    const yeni = G.in.filter((m) => m.id >= once.msg);
    const tek = yeni.filter((m) => m.tip === "teklif").length;
    const net = G.ag.cash - once.cash;
    const parca = [`Kasa ${net >= 0 ? "+" : ""}${para(net)}`];
    if (tek) parca.push(`${tek} yeni teklif`);
    const sc = yeni.find((m) => m.tip === "scout");
    if (sc) parca.push(sc.b.replace(" yeni scout raporu", " scout raporu"));
    const diger = yeni.length - tek - (sc ? 1 : 0);
    if (diger > 0) parca.push(`${diger} mesaj`);
    tost(parca.join(" · "), net < 0 ? "" : "iyi");
    if (G.bitti) onay("Şirket iflas etti", "Kasa €150 binden fazla eksiye düştü. Yeni bir şirketle baştan başlayabilirsin.", "Yeni oyun", () => { kayitSil(); G = null; giris(false); });
    oynuyor = false;
    hepsi();
  }, 10);
}
let oynuyor = false;

/* ---------- giriş ---------- */
function giris(devamVar) {
  $("#app").hidden = true;
  const g = $("#giris"); g.hidden = false;
  const st = { us: "tr", zor: 0 };
  g.innerHTML = `<div class="giris-sol">
    <h1>Bonservis<span>menajerlik</span></h1>
    <p class="alt">Kendi menajerlik şirketini kur. Süper Lig ve Avrupa'nın beş büyük liginde, gerçek kulüplerdeki gerçek oyuncuları scout ekibinle bul, temsil et, transfer dönemlerinde kulüplerle masaya otur.</p>
    ${devamVar ? `<div class="dgler"><button class="dg ana" data-act="devam">Kaldığın yerden devam et</button></div><p class="mut" style="margin:0">ya da yeni bir şirket kur:</p>` : ""}
    <form id="yeniForm">
      <label>Şirketinin adı<input type="text" id="fAjans" maxlength="40" value="Kuzey Menajerlik" required></label>
      <label>Senin adın<input type="text" id="fSahip" maxlength="40" placeholder="İsteğe bağlı"></label>
      <div><label>Merkez ofisin · ilk scoutun bu ligi iyi tanır</label><div class="secim" id="fUs">${LIGLER.map((l) => `<button type="button" data-v="${l.id}" class="${l.id === "tr" ? "on" : ""}">${esc(l.ad)}</button>`).join("")}</div></div>
      <div><label>Zorluk</label><div class="secim" id="fZor"><button type="button" data-v="0" class="on">Normal · €250 bin kasa</button><button type="button" data-v="1">Zor · €120 bin kasa</button></div></div>
      <button class="dg ana" type="submit">Şirketi kur</button>
    </form>
    <small class="dip">Kadrolar 2025/26 sezonu bilgilerine dayanır, güç puanları oyun için verilmiş tahminlerdir. Kadroları tamamlayan yedek ve altyapı oyuncularının bir kısmı kurgusaldır. Rakip menajerlik şirketleri kurgusaldır.</small>
  </div><div class="giris-sag">${sahaSvg()}</div>`;
  $("#fUs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.us = b.dataset.v; $("#fUs").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); };
  $("#fZor").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.zor = +b.dataset.v; $("#fZor").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); };
  $("#yeniForm").onsubmit = (e) => {
    e.preventDefault();
    const ad = $("#fAjans").value.trim() || "Kuzey Menajerlik";
    dunyaKur({ ajans: ad, sahip: $("#fSahip").value.trim(), us: st.us, zor: st.zor });
    location.hash = "#masa";
    basla();
  };
}
function basla() {
  $("#giris").hidden = true; $("#app").hidden = false;
  hepsi(true);
}
if (yukle()) giris(true); else giris(false);
}
