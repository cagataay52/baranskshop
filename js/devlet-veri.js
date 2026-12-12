/* SANDIK — Devlet modu: ülke verileri ve oyun kuralları.
   GSYİH milyar dolar (2025 için yaklaşık, IMF tahminlerinden yuvarlanmış), muvazzaf asker bin kişi (yaklaşık,
   kamuya açık kaynaklardan yuvarlanmış). Listede olmayan ülkelerde nüfus ve kıtaya göre tahmin yapılır.
   Bu sayılar yalnız başlangıç dengesini kurar; oyun içi her şey kurgudur. */

const DV_ECO_RAW = `USA:29000:1330 CHN:19000:2035 DEU:4700:180 JPN:4200:247 IND:4100:1475 GBR:3600:141 FRA:3200:203 ITA:2400:161
CAN:2300:63 BRA:2300:367 RUS:2100:1150 KOR:1800:500 AUS:1800:58 MEX:1900:216 ESP:1800:122 IDN:1450:400 TUR:1400:355 NLD:1200:34
SAU:1100:257 CHE:950:20 POL:900:165 TWN:800:170 BEL:650:23 SWE:600:15 ARG:600:72 IRL:570:8 ISR:540:170 ARE:550:63 AUT:530:22
NOR:500:25 THA:540:360 SGP:520:51 PHL:470:145 VNM:470:450 BGD:470:163 IRN:420:610 MYS:440:113 DNK:420:15 NGA:250:143 EGY:350:440
ZAF:410:70 COL:380:295 HKG:400:0 CHL:340:68 ROU:380:70 CZE:340:27 PAK:380:650 FIN:300:24 PRT:300:27 KAZ:290:40 PER:290:81
IRQ:270:190 GRC:250:140 NZL:260:9 QAT:220:16 DZA:270:140 HUN:220:30 UKR:190:250 KWT:160:17 MAR:160:196 ETH:150:160 SVK:140:17
ECU:125:40 DOM:125:56 KEN:125:24 OMN:110:42 AGO:100:107 GTM:115:18 BGR:110:37 LUX:90:1 UZB:115:50 VEN:100:123 CRI:95:0 HRV:90:15
PAN:90:0 SRB:90:28 LTU:85:23 CIV:90:27 TZA:85:27 TKM:80:37 AZE:75:65 JOR:55:100 LKA:85:200 MMR:65:400 BLR:75:48 SVN:70:7 URY:80:21
GHA:80:16 COD:75:135 LBY:50:30 TUN:55:36 BOL:50:34 UGA:55:45 CMR:55:25 BHR:47:8 NPL:44:95 PRY:45:14 LVA:45:7 EST:42:7 LBN:30:60
SLV:35:25 HND:37:15 CYP:35:12 KHM:50:124 ZMB:28:15 SEN:33:14 ISL:33:0 GEO:33:21 PNG:32:4 BIH:30:10 ZWE:35:29 TTO:28:4 AFG:17:150
SDN:50:100 ARM:25:45 ALB:26:7 MLT:25:2 MOZ:22:11 MNG:23:10 MKD:16:8 MDA:18:5 NAM:14:10 KGZ:15:11 TJK:14:9 MDG:17:13 NIC:19:12
BWA:20:9 LAO:15:29 SYR:20:150 YEM:20:40 PRK:20:1280 CYN:5:9 SOM:12:15 PSX:15:0 KOS:11:3 MNE:8:2 CUB:110:49 JAM:20:6 HTI:25:1
GAB:20:5 MLI:22:21 BFA:22:11 NER:19:33 TCD:18:33 GIN:24:10 BEN:21:12 RWA:14:33 SDS:7:150 ERI:2:200 MRT:11:16 SLE:8:9 LBR:5:2
TGO:10:9 BDI:3:30 MWI:11:11 FJI:6:4 BTN:3:8 SWZ:5:3 LSO:2:2 GMB:2:1 GNB:2:4 CAF:3:9 COG:15:10 GNQ:12:1 DJI:4:10 BRT:0:0
GUY:25:3 SUR:4:2 BLZ:3:1 BHS:15:1 BRB:6:1 TLS:2:2 SLB:2:0 VUT:1:0 BRN:16:7 MDV:7:4 KNA:1:0 LCA:3:0 VCT:1:0 GRD:1:0 ATG:2:0
DMA:1:0 TON:1:0 WSM:1:0 KIR:0.3:0 FSM:0.5:0 MHL:0.3:0 PLW:0.3:0 NRU:0.2:0 TUV:0.1:0 STP:0.7:0 COM:1.4:0 CPV:2.5:1 SYC:2:0
MUS:15:0 AND:4:0 MCO:9:0 LIE:7:0 SMR:2:0 VAT:0.3:0 GRL:3:0`;
const DV_ECO = {};
DV_ECO_RAW.split(/\s+/).forEach((s) => { const [c, g, m] = s.split(":"); if (c) DV_ECO[c] = [+g, +m]; });
/* kıtaya göre kişi başı gelir tahmini (dolar) — listede olmayanlar için */
const DV_PC = { Africa: 1700, Asia: 4500, Europe: 22000, "North America": 9000, "South America": 7000, Oceania: 5000 };

/* bağlı topraklar oyunda bağlı oldukları devletindir */
const DV_PARENT = {
  ABW: "NLD", CUW: "NLD", SXM: "NLD", AIA: "GBR", BMU: "GBR", CYM: "GBR", FLK: "GBR", GGY: "GBR", GIB: "GBR", IMN: "GBR", IOT: "GBR",
  JEY: "GBR", MSR: "GBR", PCN: "GBR", SGS: "GBR", SHN: "GBR", TCA: "GBR", VGB: "GBR", ASM: "USA", GUM: "USA", MNP: "USA", PRI: "USA",
  VIR: "USA", FRO: "DNK", GRL: "DNK", HKG: "CHN", MAC: "CHN", MAF: "FRA", NCL: "FRA", PYF: "FRA", SPM: "FRA", WLF: "FRA", ATF: "FRA",
  NFK: "AUS", COK: "NZL", NIU: "NZL", ALD: "FIN", BRI: "BRA",
};

/* arazi: savunma çarpanı, yürüyüş süresi çarpanı, günlük yıpranma (ikmalsizken eklenen), kalkınma etkisi, harita rengi */
const DV_TER = {
  o: { n: "Ova", def: 1, mv: 1, att: 0, dev: 2, pop: 1.25, c: "#c9d49a" },
  f: { n: "Orman", def: 1.25, mv: 1.3, att: 0.001, dev: 0, pop: 0.75, c: "#6f9a5b" },
  t: { n: "Tepelik", def: 1.2, mv: 1.2, att: 0, dev: 0, pop: 0.9, c: "#bba774" },
  d: { n: "Dağlık", def: 1.55, mv: 1.6, att: 0.002, dev: -5, pop: 0.55, c: "#8f7d68" },
  c: { n: "Çöl", def: 1.05, mv: 1.25, att: 0.004, dev: -6, pop: 0.22, c: "#e2cb8c" },
  u: { n: "Tundra", def: 1.1, mv: 1.45, att: 0.004, dev: -8, pop: 0.12, c: "#c8d5da" },
};

/* yönetim biçimi */
const DV_GOV = {
  demokrasi: { n: "Parlamenter demokrasi", d: "Savaş ilanı için Meclis tezkeresi gerekir. İstikrar ve vergi verimi daha yüksektir.", stab: 6, tax: 1.05, tez: true },
  otoriter: { n: "Güçlü merkezî yönetim", d: "Savaşa Meclis'e sormadan girersin; ama her savaş istikrarı ve dış ilişkileri daha çok sarsar.", stab: -4, tax: 0.95, tez: false },
};
/* vergi oranı: GSYİH'nin dönemlik bütçeye ayrılan payı ve istikrar etkisi */
const DV_TAX = {
  dusuk: { n: "Düşük", r: 0.032, stab: 7 },
  normal: { n: "Normal", r: 0.04, stab: 0 },
  yuksek: { n: "Yüksek", r: 0.052, stab: -9 },
};

/* binalar: maliyet çarpanı (ülke büyüklüğüne göre ölçeklenir), yapım günü, aylık bakım (maliyetin oranı) */
const DV_BLD = {
  fab: { n: "Fabrika", ic: "factory", d: "Bölgenin vergi geliri %50 artar, kalkınma +4.", cost: (p) => 0.05 * DV_CF() + dvTax0(p) * 22, days: 180, up: 0.004 },
  kisla: { n: "Kışla", ic: "shield", d: "Burada asker toplanabilir; ülkenin insan gücü artışı hızlanır.", cost: () => 0.22 * DV_CF(), days: 90, up: 0.01 },
  kale: { n: "Tahkimat", ic: "office", d: "Savunma 1,4 kat; işgal iki kat uzun sürer.", cost: () => 0.35 * DV_CF(), days: 150, up: 0.008 },
  yol: { n: "Altyapı", ic: "road", d: "Kalkınma +6, birlikler buradan daha hızlı geçer, ikmal güçlenir.", cost: (p) => 0.04 * DV_CF() + dvTax0(p) * 14, days: 120, up: 0.003 },
};
const DV_BLD_ORDER = ["fab", "kisla", "kale", "yol"];

/* savaş gerekçeleri: Meclis desteği, istikrar ve ilişki etkisi, savaş yorgunluğu çarpanı */
const DV_CB = {
  geri: { n: "Toprakları geri alma", d: "Bir zamanlar senin olan bölgeleri geri istiyorsun.", sup: 0.74, stab: 0, rel: -4, ww: 0.8 },
  talep: { n: "Toprak talebi", d: "Hazırladığın toprak talebine dayanır.", sup: 0.56, stab: -3, rel: -8, ww: 1 },
  karsilik: { n: "Saldırıya karşılık", d: "Sana ya da bağlı yönetimine savaş açan ülkeye karşı.", sup: 0.85, stab: 0, rel: 0, ww: 0.6 },
  yok: { n: "Gerekçesiz savaş", d: "Hiçbir hukuki dayanağı yok: Meclis ve dünya sert tepki verir.", sup: 0.24, stab: -14, rel: -22, ww: 1.5 },
};

/* asker toplama: tümen büyüklüğü (bin), eğitim süresi (gün) */
const DV_DIV = 10, DV_TRAIN = 30;
/* ateşkes süresi (ay) ve yeni tezkere için bekleme (ay) */
const DV_TRUCE = 60, DV_TEZ_WAIT = 3;
/* oyunun başladığı tarih */
const DV_START = { y: 2027, m: 0 };

/* oyuncunun renk seçenekleri */
const DV_COLORS = ["#c8443c", "#2f5fb3", "#2e8b57", "#d08a1e", "#7d3fa3", "#16838f", "#b03a6e", "#5a6b2f"];
