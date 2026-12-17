// TFF'nin herkese açık sayfalarından Süper Lig ve 1. Lig verisini okur, aynı klasördeki tff.json'a yazar.
// Yalnızca bilgi alınır (skor, puan, tarih, gol atan); TFF'nin fotoğraf, logo ve yazıları alınmaz.
// GitHub Actions ile otomatik çalışır (.github/workflows/tff-veri.yml). Elle çalıştırmak için: node skor-agi/veri/tff-cek.mjs
import { readFile, writeFile } from "node:fs/promises";

const KOK = "https://www.tff.org/";
const LIGLER = {
  superlig: { ad: "Süper Lig", sayfa: 198, gol: 821 },
  birlig: { ad: "1. Lig", sayfa: 142, gol: 822 },
};
const DOSYA = new URL("./tff.json", import.meta.url);
const UA = "Mozilla/5.0 (compatible; veri-okuyucu/1.0)";
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let istek = 0;

async function getir(yol) {
  for (let i = 0; ; i++) {
    try {
      istek++;
      const r = await fetch(KOK + yol, { headers: { "user-agent": UA, "accept-language": "tr-TR,tr;q=0.9" }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const cs = (r.headers.get("content-type") || "").match(/charset=([\w-]+)/i)?.[1] || "windows-1254";
      const s = new TextDecoder(cs).decode(new Uint8Array(await r.arrayBuffer()));
      await bekle(1200); // siteyi yormamak için istekler arasında kısa bekleme
      return s;
    } catch (e) {
      if (i >= 2) throw new Error(`${yol}: ${e.message}`);
      await bekle(4000 * (i + 1));
    }
  }
}

const VARLIK = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const ac = (s) => String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, k) => (k[0] === "#" ? String.fromCodePoint(k[1] === "x" || k[1] === "X" ? parseInt(k.slice(2), 16) : +k.slice(1)) : VARLIK[k.toLowerCase()] ?? m));
const metin = (h) => ac(String(h ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const deger = (h, id) => { const m = h.match(new RegExp(`_${id}"[^>]*>([\\s\\S]*?)</(?:span|a)>`)); return m ? metin(m[1]) : ""; };
const hepsi = (h, desen) => [...h.matchAll(new RegExp(`_${desen}"[^>]*>([\\s\\S]*?)</(?:span|a)>`, "g"))].map((m) => metin(m[1]));
const sayi = (x) => (/^-?\d+$/.test(String(x).trim()) ? +x : null);

// Oyuncu adları TFF'de büyük harfle ve tam haliyle yazılır: "MILAN SKRINIAR" -> "Milan Skriniar", kısa: "M. Skriniar"
// TFF adları büyük harfle yazar; adda İ, Ğ, Ş, Ö, Ü yoksa I'nın ı mı i mi olduğu anlaşılmaz.
// Sık Türkçe adlar ve soyadlar bu listeden tanınır, geri kalanlar yabancı ad sayılır (MILAN -> Milan).
const TR_SOZ = new Set(("ABDULLAH AHMET AHMED ALPER ARDA ATA ATAKAN AYHAN AYKUT BARAN BATUHAN BERAT BERK BERKAN BERKAY BORA BURAK BURHAN CAFER CAN CEM CENK DORUK DORUKHAN " +
  "EGE EMRAH EMRE ENES ENSAR ERAY ERCAN ERDEM EREN ERHAN ERKAN EVREN FERHAT FURKAN HAKAN HAMZA HARUN HASAN KAAN KAZIM KEREM KORAY KUTLU MAHMUT MEHMET MERT METEHAN " +
  "MUHAMMED MUHAMMET MURAT MUSTAFA NAZIM OKAN OKAY ONUR ORHAN ORKUN OSMAN OZAN RAMAZAN RECEP RIDVAN SAMET SEFA SERCAN SERDAR SERKAN TAHA TALHA TARIK TAYFUR TAYLAN " +
  "TOLGA TUNA TUNAHAN UMUT VOLKAN YAVUZ YUNUS YUSUF ZAFER YILMAZ AYDIN BAYINDIR YAZICI ALTIN ARIK SARI KARA YILDIZ AKIN KILIÇ ELMALI KAPLAN ÇAKIR").split(" "));
// TFF'deki resmî tam adı bilinen adından çok farklı olanlar
const AD_DUZELT = { "MOHAMED SALAH HAMED MAHROUS GHALY": ["Mohamed Salah", "M. Salah"], "EDERSON SANTANA DE MORAES": ["Ederson", "Ederson"] };
function duzAd(s) {
  s = String(s || "").trim(); if (!s) return "";
  if (AD_DUZELT[s]) return AD_DUZELT[s][0];
  const tr = /[İĞŞÖÜ]/.test(s) || s.split(/\s+/).some((w) => TR_SOZ.has(w));
  const kucuk = (w) => (tr ? w.toLocaleLowerCase("tr-TR") : w.replace(/İ/g, "i").toLowerCase());
  const buyuk = (c) => (tr ? c.toLocaleUpperCase("tr-TR") : c.toUpperCase());
  // kesme işaretinden sonra yalnızca tek harfli önekte büyük harf: N'Golo, ama Sabi'a
  return s.split(/\s+/).map((w) => kucuk(w).split(/([-'’])/).map((p, i, a) => (!p || /[-'’]/.test(p) || (i > 1 && a[i - 1] !== "-" && a[i - 2].length > 1) ? p : buyuk(p[0]) + p.slice(1))).join("")).join(" ");
}
function kisaAd(s) { if (AD_DUZELT[String(s || "").trim()]) return AD_DUZELT[String(s).trim()][1]; const w = duzAd(s).split(" ").filter(Boolean); return w.length < 2 ? w.join("") : `${w[0][0]}. ${w[w.length - 1]}`; }

function puanTablosu(s) {
  const out = [];
  const parca = s.split(/(?=<a[^>]+grvACetvel_ctl\d+_lnkTakim")/).slice(1);
  for (const p of parca) {
    const ad = p.match(/_lnkTakim"[^>]*>([^<]*)<\/a>/); if (!ad) continue;
    const t = metin(ad[1]).match(/^(\d+)\.\s*(.+)$/); if (!t) continue;
    const sayilar = [...p.slice(0, p.indexOf("</tr>") > 0 ? p.indexOf("</tr>") : undefined).matchAll(/grvACetvel_ctl\d+_\w+"[^>]*>([^<]*)<\/span>/g)].map((m) => sayi(metin(m[1])));
    if (sayilar.length < 8 || sayilar.slice(0, 8).some((x) => x == null)) continue;
    const [o, g, b, m, a, y, av, pu] = sayilar;
    out.push({ s: +t[1], t: t[2].trim(), o, g, b, m, a, y, av, p: pu });
  }
  return out;
}

function haftaninMaclari(s) {
  const out = [];
  const parca = s.split(/(?=<div id="[^"]*dtlHaftaninMaclari_ctl\d+_ayrt1")/).slice(1);
  for (const p of parca) {
    const id = p.match(/mac[Ii]d=(\d+)/)?.[1]; if (!id) continue;
    out.push({ id: +id, tarih: deger(p, "lblTarih"), saat: deger(p, "lblSaat"), ev: deger(p, "Label4"), dep: deger(p, "Label1"), es: sayi(deger(p, "Label5")), ds: sayi(deger(p, "Label6")) });
  }
  return out;
}

function fiksturListesi(s) {
  const i = s.indexOf("fiksturListesiTable"); if (i < 0) return [];
  const govde = s.slice(i), haftalar = [];
  const bas = [...govde.matchAll(/class="belirginYazi"[^>]*>\s*(\d+)\.Hafta\s*</g)];
  bas.forEach((b, k) => {
    const blok = govde.slice(b.index, k + 1 < bas.length ? bas[k + 1].index : undefined);
    const maclar = [...blok.matchAll(/kulup[Ii]d=\d+"[^>]*>([^<]+)<\/a>\s*<\/td>\s*<td[^>]*>\s*<a href="[^"]*mac[Ii]d=(\d+)"[^>]*>([^<]*)<\/a>\s*<\/td>\s*<td[^>]*>\s*<a href="[^"]*kulup[Ii]d=\d+"[^>]*>([^<]+)<\/a>/g)].map((m) => {
      const sk = metin(m[3]).match(/^(\d+)\s*-\s*(\d+)$/);
      return { id: +m[2], ev: metin(m[1]), dep: metin(m[4]), es: sk ? +sk[1] : null, ds: sk ? +sk[2] : null };
    });
    haftalar[+b[1] - 1] = maclar;
  });
  for (let k = 0; k < haftalar.length; k++) haftalar[k] = haftalar[k] || [];
  return haftalar;
}

function golKralligi(s) {
  const ad = hepsi(s, "rptGolKralligi_ctl\\d+_lblOyuncu"), kl = hepsi(s, "rptGolKralligi_ctl\\d+_lblKulup"), gl = hepsi(s, "rptGolKralligi_ctl\\d+_lblGolSayisi");
  return ad.map((a, i) => ({ ad: duzAd(a), kisa: kisaAd(a), takim: kl[i] || "", gol: sayi(gl[i]) ?? 0 })).filter((x) => x.ad && x.gol > 0).slice(0, 25);
}

function macDetay(s) {
  const skor = [...s.matchAll(/class="MacDetaySayi">\s*<span[^>]*>([^<]*)<\/span>/g)].map((m) => sayi(metin(m[1])));
  const [tarih, saat] = deger(s, "dtMacBilgisi_lblTarih").split(/\s*-\s*/);
  const hakem = hepsi(s, "MacBilgiDisplay1_dtMacBilgisi_rpt_ctl\\d+_lnkHakem").find((h) => /\(Hakem\)/.test(h));
  const gol = [1, 2].map((t) => hepsi(s, `grdTakim${t}_rptGoller_ctl\\d+_lblGol`).map((g) => {
    const m = g.match(/^(.*?),\s*(\d+(?:\s*\+\s*\d+)?)\.?\s*dk\.?\s*(?:\((\w)\))?/i); if (!m) return null;
    return { ad: duzAd(m[1]), kisa: kisaAd(m[1]), dk: m[2].replace(/\s+/g, ""), tip: (m[3] || "F").toUpperCase() };
  }).filter((g) => g && g.tip !== "S"));
  // kendi kalesine atılan goller bazen golü atan oyuncunun takımı altında yazılır: skorla tutmuyorsa yer değiştir
  if (skor[0] != null && skor[1] != null && (gol[0].length !== skor[0] || gol[1].length !== skor[1])) {
    const k0 = gol[0].filter((g) => g.tip === "K"), k1 = gol[1].filter((g) => g.tip === "K");
    const a = [...gol[0].filter((g) => g.tip !== "K"), ...k1], b = [...gol[1].filter((g) => g.tip !== "K"), ...k0];
    if (a.length === skor[0] && b.length === skor[1]) { gol[0] = a; gol[1] = b; }
  }
  const dkSira = (x) => { const [a, b] = String(x.dk).split("+"); return +a + (+b || 0) / 100; };
  gol.forEach((l) => l.sort((x, y) => dkSira(x) - dkSira(y)));
  const kirmizi = [1, 2].map((t) => {
    const parca = s.split(new RegExp(`(?=<img id="[^"]*grdTakim${t}_rptKartlar_ctl\\d+_k")`)).slice(1);
    return parca.map((p) => ({ alt: p.match(/alt="([^"]*)"/)?.[1] || "", ad: deger(p, `rptKartlar_ctl\\d+_lblKart`), dk: deger(p, `rptKartlar_ctl\\d+_d`).replace(/\.?\s*dk\.?/i, "") }))
      .filter((k) => /kırmızı|kirmizi|çift|cift/i.test(ac(k.alt)) && k.ad).map((k) => ({ ad: duzAd(k.ad), kisa: kisaAd(k.ad), dk: k.dk }));
  });
  return { tarih: tarih || "", saat: saat || "", stad: duzAdStad(deger(s, "dtMacBilgisi_lnkStad")), hakem: hakem ? duzAd(hakem.replace(/\(.*\)\s*$/, "")) : "", es: skor[0] ?? null, ds: skor[1] ?? null, gol, kirmizi };
}
// "GAZİANTEP STADYUMU - GAZİANTEP - ŞEHİTKAMİL" -> "Gaziantep Stadyumu"; kısaltmalar (FB, GS) büyük kalır
const STAD_YABANCI = new Set(["CHOBANI"]);
function duzAdStad(s) { return String(s || "").split(/\s+-\s+/)[0].replace(/\s*-\s*$/, "").trim().split(/\s+/).map((w) => (w === "VE" ? "ve" : w.length <= 2 ? w : STAD_YABANCI.has(w) ? w[0] + w.slice(1).toLowerCase() : w.toLocaleLowerCase("tr-TR").replace(/^./, (c) => c.toLocaleUpperCase("tr-TR")))).join(" "); }

// "18.12.2026" + "20:00" (Türkiye saati) -> zaman damgası
function zaman(tarih, saat) {
  const t = String(tarih || "").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (!t) return null;
  const s = String(saat || "").match(/(\d{1,2}):(\d{2})/);
  return Date.UTC(+t[3], +t[2] - 1, +t[1], (s ? +s[1] : 12) - 3, s ? +s[2] : 0);
}

async function ligCek(anahtar, lig, eski) {
  const s = await getir(`default.aspx?pageID=${lig.sayfa}`);
  const tablo = puanTablosu(s), program = haftaninMaclari(s), haftalar = fiksturListesi(s);
  if (tablo.length < 10) throw new Error(`${lig.ad}: puan tablosu okunamadı (sayfa yapısı değişmiş olabilir).`);
  if (!haftalar.length) throw new Error(`${lig.ad}: fikstür listesi okunamadı.`);
  const buHafta = sayi(s.match(/hs_Tab\d+"[^>]*>\s*<span class="wrap"><span class="innerWrap">\s*(\d+)\.Hafta/)?.[1]) ?? null;
  const sezon = s.match(/(\d{4}-\d{4}) Sezonu/)?.[1] || "";
  // haftanın maçlarındaki güncel skorları fikstüre de işle
  for (const m of program) for (const h of haftalar) for (const f of h) if (f.id === m.id && m.es != null && m.ds != null) { f.es = m.es; f.ds = m.ds; }
  const sonOynanan = haftalar.reduce((son, h, i) => (h.some((f) => f.es != null) ? i + 1 : son), 0);
  let gol = eski?.gol || [];
  try { gol = golKralligi(await getir(`default.aspx?pageID=${lig.gol}`)); } catch (e) { console.warn(`${lig.ad} gol krallığı alınamadı: ${e.message}`); }

  // maç ayrıntıları: son oynanan hafta ve bu haftanın maçları (önceden alınanlar yeniden çekilmez)
  const simdi = Date.now(), eskiMac = eski?.maclar || {}, maclar = {};
  const hedef = new Map();
  for (const n of new Set([sonOynanan, buHafta].filter(Boolean))) for (const f of haftalar[n - 1] || []) hedef.set(f.id, f);
  for (const m of program) hedef.set(m.id, { ...hedef.get(m.id), ...m });
  for (const [id, f] of hedef) {
    const e = eskiMac[id], oynandi = f.es != null && f.ds != null;
    const bas = e ? zaman(e.tarih, e.saat) : zaman(f.tarih, f.saat);
    const bitti = oynandi && bas != null && simdi > bas + 150 * 60000;
    let gerek = !e || (bitti && !e.tam) || (!oynandi && simdi - (e.alindi || 0) > 12 * 3600000) || (oynandi && !bitti && simdi - (e.alindi || 0) > 20 * 60000);
    if (!oynandi && bas != null && bas - simdi > 8 * 86400000 && e) gerek = false;
    if (!gerek) { maclar[id] = e; continue; }
    try {
      const d = macDetay(await getir(`Default.aspx?pageId=29&macId=${id}`)), b2 = zaman(d.tarih, d.saat);
      maclar[id] = { ...d, tam: d.es != null && d.ds != null && b2 != null && simdi > b2 + 150 * 60000, alindi: simdi };
    } catch (err) { console.warn(`Maç ${id} ayrıntısı alınamadı: ${err.message}`); if (e) maclar[id] = e; }
  }
  return { ad: lig.ad, sezon, buHafta, sonOynanan, tablo, program, haftalar, gol, maclar };
}

const eski = await readFile(DOSYA, "utf8").then(JSON.parse).catch(() => null);
const yeni = { kaynak: "tff.org", guncel: eski?.guncel || null, ligler: {} };
let hata = 0;
for (const [k, lig] of Object.entries(LIGLER)) {
  try { yeni.ligler[k] = await ligCek(k, lig, eski?.ligler?.[k]); }
  catch (e) { hata++; console.error(e.message); if (eski?.ligler?.[k]) yeni.ligler[k] = eski.ligler[k]; }
}
if (hata === Object.keys(LIGLER).length) { console.error("Hiçbir lig okunamadı; dosya değiştirilmedi."); process.exit(1); }
// "alindi" zamanları her çalışmada değişir; asıl veri değişmediyse dosyaya dokunma
const ozet = (j) => JSON.stringify(j?.ligler || {}, (k, v) => (k === "alindi" ? undefined : v));
if (eski && ozet(eski) === ozet(yeni)) { console.log(`Değişiklik yok (${istek} istek).`); process.exit(0); }
yeni.guncel = new Date().toISOString();
await writeFile(DOSYA, JSON.stringify(yeni) + "\n");
for (const [k, l] of Object.entries(yeni.ligler)) console.log(`${l.ad}: ${l.tablo.length} takım, ${l.haftalar.length} hafta, son oynanan ${l.sonOynanan}. hafta, bu hafta ${l.buHafta}, ${Object.keys(l.maclar).length} maç ayrıntısı, ${l.gol.length} golcü`);
console.log(`Kaydedildi (${istek} istek).`);
