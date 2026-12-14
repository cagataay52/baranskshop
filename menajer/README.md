# Bonservis — futbol menajerliği

Tarayıcıda çalışan bir futbol menajerliği (oyuncu temsilciliği) oyunu. Kendi menajerlik şirketini kurarsın;
Süper Lig, Premier League, LaLiga, Serie A, Bundesliga ve Ligue 1'deki 114 gerçek kulüpte, gerçek
oyuncularla oynarsın. Kurulum gerekmez: `menajer/index.html` dosyasını açman yeterli.

## Nasıl oynanır

- **Şirketini kur:** adını ve merkez ofisini seç. Merkezdeki lig ilk scoutunun en iyi bildiği ligdir.
  İki genç müşteri, bir scout ve €250 bin kasayla başlarsın.
- **Scout ekibi:** scoutlara bölge ver (bir lig, 21 yaş altı gençler, serbest oyuncular ya da izleme listen).
  İzlenen oyuncunun güç ve potansiyel aralığı daralır; iyi scout yüksek potansiyelli oyuncuyu daha çabuk bulur.
  Raporlar A–D notuyla gelir.
- **Temsil et:** menajeri olmayan ya da rakip ajansla sözleşmesinin son yılındaki oyunculara teklif götür.
  Komisyon oranı, imza parası ve süreyle oynayarak oyuncunun tepkisini canlı görürsün. Yıldızlar ancak
  itibarı yüksek bir menajerle çalışır.
- **Transfer dönemleri:** yaz (Temmuz–Ağustos) ve kış (Ocak). Kulüpler müşterilerine teklif yapar; sen de
  müşterini istediğin kulüplere tanıtırsın. Maaşı ve kendi payını kaydırıp pazarlık edersin. Kulübün sabrı
  biter ya da satıcı kulübün beklentisi karşılanmazsa transfer olmaz. Serbest oyuncular her zaman imzalayabilir.
- **Sözleşmeler:** sözleşmesi bitmek üzere olan müşterin için kulüpten yeni sözleşme iste; kendi menajerlik
  sözleşmeni de zamanında uzat, yoksa oyuncu başka ajansa gider.
- **Para:** gelir, müşterilerinin maaşından aldığın komisyon ile transfer ve yenilemelerden aldığın paydır.
  Ofis kirası ve scout maaşları her hafta çıkar. Kasa €150 bin eksiye düşerse şirket iflas eder.
- **Dünya yaşar:** bütün liglerde maçlar oynanır, puan durumu ve gol krallığı oluşur, oyuncular gelişir ve
  yaşlanır, kulüpler kendi aralarında transfer yapar, altyapılardan yeni oyuncular çıkar, rakip ajanslar
  menajersiz yetenekleri kapar.

Oyun her hafta tarayıcıya otomatik kaydedilir.

## Mobil

Oyun önce telefon için tasarlandı: altta menü (Masa, Müşteri, Haftayı oynat, Teklif, Daha), tam ekran oyuncu sayfası, tablolar yerine kartlar. Tarayıcıda "Ana ekrana ekle" ile uygulama gibi kurulur (manifest + service worker, çevrimdışı açılır).

## Logolar

Kulüp armaları (114 kulübün hepsi, Wikipedia kaynaklı) `logolar/<lig>-<kod>.png` dosyalarından gelir (ör. `logolar/tr-gs.png`) ve `js/logolar.js` içindeki listeye yazılır. Dosyası olmayan kulüp için renklerinden çizilmiş bir kalkan gösterilir. Armalar kulüplerin tescilli markalarıdır; kişisel kullanım dışında dağıtmayın.

## Veri notu

Kadrolar 2025/26 sezonu bilgisine dayanır; güç puanları oyun için verilmiş tahminlerdir. Kadroları
tamamlayan yedek ve altyapı oyuncularının bir kısmı ile rakip menajerlik şirketleri kurgusaldır.

## Dosyalar

- `js/veri/*.js` — lig lig kulüpler ve oyuncular (`Ad|Mevki|Yaş|Güç|Uyruk`)
- `js/temel.js` — mevkiler, uyruklar, isim havuzları, yardımcılar
- `js/motor.js` — simülasyon: maçlar, gelişim, scout, transfer piyasası, pazarlık, sezon döngüsü
- `js/arayuz.js` — ekranlar ve etkileşimler
