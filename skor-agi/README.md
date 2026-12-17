# Skor Ağı içerik editörü

Spor sayfası için Instagram ve TikTok gönderileri hazırlayan editör. Asıl dosya `index.html`'dir ve kurulum gerektirmeden tarayıcıda çalışır; yanındaki `manifest.json`, `sw.js` ve `ikon/` ana ekrana ekleme içindir.

## Giriş
Sayfa açılınca kullanıcı adı ve şifre ister. Kullanıcı adları ve şifre dosyada açık yazmaz; yalnızca SHA-256 özetleri durur (`GIRIS_OZET`). "Bu cihazda beni hatırla" işaretliyse giriş o tarayıcıda kalır, değilse sekme kapanınca biter. Üst çubuktaki **Çıkış** düğmesi oturumu kapatır; taslaklar ve ayarlar silinmez. Beş yanlış denemeden sonra 30 saniye beklenir.

Bu kapı yalnızca sayfaya rastgele girenleri durdurur. GitHub Pages herkese açık bir sunucudur: dosya indirilip tarayıcı araçlarıyla kapı aşılabilir. Gerçek koruma için sayfa, sunucu tarafında giriş isteyen bir yerde barındırılmalıdır (örneğin gizli depo ve Cloudflare Pages ile Cloudflare Access).

Kullanıcı ya da şifre değiştirmek için tarayıcı konsolunda özeti hesaplayıp `GIRIS_OZET` listesine yazın:
```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("skoragi|kullanici|sifre"))
  .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
```
Kullanıcı adı küçük harfle ve Türkçe karakterler sadeleştirilerek yazılır (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u).

## Ana ekrana ekleme (Android ve iPhone)
- Telefonda giriş yapınca altta "Skor Ağı'nı ana ekrana ekle" şeridi çıkar. Kapatılırsa 30 gün gösterilmez; üst çubuktaki telefon simgeli düğme her zaman durur.
- **Android** (Chrome, Edge, Samsung İnternet): **Ekle**'ye basınca tarayıcının kendi yükleme penceresi açılır. Açılmazsa menüden nasıl ekleneceği gösterilir.
- **iPhone ve iPad:** Apple sitelerin kendiliğinden eklemesine izin vermez; **Paylaş → Ana Ekrana Ekle** adımları resimli gösterilir. Ana ekrandaki uygulama Safari'den ayrı saklar: orada bir kez giriş gerekir, Safari'deki taslaklar taşınmaz.
- **Instagram ve TikTok'un içindeki tarayıcı** ana ekrana ekleyemez; önce sayfayı tarayıcıda açma adımı gösterilir.
- **Bilgisayar:** Chrome ve Edge'de üst çubukta **Uygulamayı yükle** düğmesi çıkar.
- Ana ekrandan açılınca adres çubuğu olmadan, tam ekran açılır. İnternet yoksa son açılan sürüm açılır (canlı veri, logolar ve yazı tipleri için internet gerekir).
- Dosyalar: `manifest.json` (ad, renkler, simgeler), `ikon/` (simgeler), `sw.js` (her açılışta önce yeni sürümü alır, yalnızca bu klasördeki dosyaları saklar).

## Şablonlar (25)
- **Maç:** maç günü · kadroda olmayacaklar (sakat, cezalı, şüpheli oyuncular) · ilk 11 (kadro, forma numaraları, yedekler) · anlık kart (gol, penaltı, kırmızı kart, ilk yarı, maç başladı, sakatlık, VAR, değişiklik) · maç sonucu (maçın oyuncusu isteğe bağlı) · maç istatistikleri · rakiple geçmiş (genel tablo, son 5 maç, iki takımın formu) · skor tahmini (boş tahmin, anket sonucu ya da kazanma ihtimali)
- **Lig:** haftanın sonuçları · maç takvimi · puan tablosu · zirve yarışı (puan farkı, form, sıradaki maçlar) · gol krallığı · haftanın 11'i · haftanın golü anketi (oylama ya da sonuç)
- **Kupa · Avrupa:** kupa ağacı (Türkiye Kupası, Şampiyonlar Ligi eleme turları; penaltı ve rövanş skorları) · UEFA ülke puanı (sıralama ve haftalık katkı)
- **Gündem:** son dakika · transfer (gerçekleşme ihtimali ölçeğiyle) · transfer özeti · söz · biliyor muydunuz / rekor · oyuncu karşılaştırma · oyuncu sezon kartı (büyük rakamlar ve çubuklar)
- **Basketbol:** maç sonucu, çeyrek skorları ve öne çıkan oyuncular

## Özellikler
- Boyutlar: 1080×1350 (4:5 gönderi), 1080×1080 (kare), 1080×1920 (Hikâye / Reels / TikTok)
- **Hareketli video:** "Video indir" düğmesi gönderiyi 6, 10 ya da 15 saniyelik video olarak kaydeder. Logolar içeri kayar, skorlar sayarak artar, satırlar sırayla gelir. Chrome, Edge ve güncel Safari MP4 verir; MP4 kaydedemeyen tarayıcılar WebM verir. Kayıt sırasında sekmeyi açık tut.
- **Videoya ses:** "Videoya ses ekle" ile kendi müziğini ya da tribün sesini seç; başlangıç saniyesini ayarla. Ses videoya karışır, sonunda yavaşça kısılır, kısa dosyalar başa sarar. Dosya yalnızca açık sayfada durur, kaydedilmez. Telifli müzik Instagram'da sessize alınabilir; kendi kaydını ya da telifsiz ses kullan.
- **Maç paketi:** maç sonucu, istatistik ya da anlık kart sekmesindeyken "Maç paketi (ZIP)" tek tıkla sonuç kartı, istatistik kartı, her gol için o anki skorla ayrı gol kartı ve ilk 11 kartını üretir; açıklama metinleri de `aciklamalar.txt` olarak pakete girer. İstatistik ve ilk 11 örnek veride kaldıysa ya da ilk 11'in takımı bu maçın değilse pakete eklenmez.
- **Karusel:** haftanın sonuçları, maç takvimi, puan tablosu, gol krallığı ve transfer özeti istenen satır sayısında sayfalara bölünür. Kapak sayfası, sayfa noktaları ve "kaydır" işareti eklenir; hepsi tek ZIP olarak iner.
- **Toplu kart:** haftanın sonuçlarındaki her maç için ayrı maç sonucu kartı, maç takvimindeki her maç için ayrı maç günü kartı (ZIP).
- **Paylaş:** destekleyen telefonlarda görsel doğrudan Instagram, TikTok ya da WhatsApp'a gönderilir; açıklama metni panoya kopyalanır. Instagram'a bilgisayardan otomatik gönderim için Meta iş hesabı ve uygulama onayı gerekir; editör bunu yapmaz.
- **Taslaklar:** yarım kalan gönderiyi adıyla kaydet, sonra aç ya da sil (bu tarayıcıda saklanır).
- **Fotoğraf arka planı silme (deneysel):** fotoğraf alanındaki "Arka planı sil" düğmesi, oyuncuyu tarayıcının içinde arka plandan ayırır. İlk kullanımda yaklaşık 40 MB model indirilir. [@imgly/background-removal](https://github.com/imgly/background-removal-js) kütüphanesini kullanır; bu kütüphane AGPL lisanslıdır, ticari kullanımda lisans koşullarına bak. Claude içindeki sürümde çalışmaz.
- **Hazır zeminler:** stadyum ışıkları, çim dokusu, saha çizgileri, tribün ışıltısı. Kodla çizilir, telif sorunu yoktur; fotoğraf seçilmemişse kullanılır.
- **Lige göre puan tablosu bölgeleri:** Süper Lig, TFF 1. Lig, Premier Lig, La Liga, Serie A, Bundesliga, Ligue 1 ve UEFA lig aşaması (1-8 son 16, 9-24 play-off, 25-36 elendi) şablonları renkli bölgeleri ve açıklamayı doldurur; sonra elle değiştirilebilir. Kupa şampiyonu ilk dörtte bitirirse Avrupa bölgeleri kayabilir; bunu elle düzelt.
- **Hikâye çıkartma alanı:** 9:16 boyutunda içerik yukarı ya da aşağı kayar, Instagram anket veya soru çıkartması için boşluk kalır. Kesikli çerçeve yalnızca önizlemede görünür, görsele çıkmaz.
- **Filigran:** köşede ya da çapraz tekrar eden hafif kullanıcı adı veya logo; görünürlüğü ayarlanabilir.
- Renk temaları (listede üç grup):
  - **Genel:** Skor Ağı (turuncu-siyah) ve **Açık (beyaz)**. Açık temada zemin beyaz, yazılar ve çizgiler koyu olur; fotoğraf, hazır zemin ve filigran da buna uyar.
  - **Turnuva:** Süper Lig, Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi, Premier Lig, La Liga, Serie A, Bundesliga, Ligue 1, A Milli Takım, Türkiye Kupası, Basketbol.
  - **Kulüp:** Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor ve **Özel renkler**. Kulüp teması seçilince sağ üst etiket kulübün adıyla başlar. Özel renklerde zemin ve vurgu rengini kendin seçersin (ör. kendi takımının renkleri); seçim kaydedilir ve taslaklarla birlikte saklanır.
- Gerçek logolar (toplam 77): 2026-27 Süper Lig'in 18 kulübü, 1. Lig'in 20 kulübü, bilinen 2. Lig kulüpleri (Adana Demirspor, Ankaragücü, Eskişehirspor, Altay vb.), büyük Avrupa kulüpleri ve A Milli Takım. Tarayıcı Wikipedia'dan yükler, Marka bölümünden kapatılabilir. Logo yüklenemezse takım renkleriyle arma çizilir.
- Takım adı Türkçe karakter olmadan ya da "FK, SK" gibi eklerle yazılsa da tanınır: "Corum FK", "Amed SK", "BB Erzurumspor", "Keciorengucu" doğru logoyu bulur.
- Kendi yüklediğin logo her zaman önce gelir ve bütün şablonlarda kullanılır.
- Bütün şablonlara isteğe bağlı arka plan fotoğrafı; fotoğrafın dikey konumu ve karartması ayarlanabilir. Transfer, son dakika, söz ve biliyor muydunuz kartlarında fotoğraf üstte durur ya da "Fotoğraf yerleşimi" ile tam arka plana alınır.
- Marka: sayfa adı, kullanıcı adı, alt bilgi, marka rengi, kendi logon
- Sağ üst etiket isteğe bağlı: "Sağ üst etiketi göster" kutucuğu kapatılınca görselde etiket çıkmaz.
- Gönderi verilerinden hazırlanan açıklama metni ve hashtag'ler (Kopyala düğmesi)
- Geri al (Ctrl+Z), örneğe dön, tarayıcıda otomatik kayıt
- PNG olarak dışa aktarma

## Canlı veri: TFF (Süper Lig ve 1. Lig)
"Canlı veri" bölümünde kaynak varsayılan olarak **TFF**'dir; anahtar gerekmez ve güncel sezonu verir. Tek tuşla dolanlar:
- Puan tablosu (bölge renkleriyle), haftanın sonuçları (günlere ayrılmış), sıradaki haftanın programı (gün ve saatiyle)
- Gol krallığı (ilk 10), zirve yarışı (ilk 4, son 5 maçlık form, sıradaki 3 maç, kalan hafta)
- Maç günü ve skor tahmini: bu haftanın maçlarından birini seç; takımlar, tarih, saat ve stadyum dolar
- Maç sonucu: son oynanan maçlardan birini seç; skor, ilk yarı skoru, goller (dakika, penaltı, kendi kalesine) ve stadyum dolar

Nasıl çalışır:
- GitHub'daki "TFF verisi" işi (`.github/workflows/tff-veri.yml`) Türkiye saatiyle 09.00 - 01.00 arası yarım saatte bir TFF'nin sitesini okur ve `skor-agi/veri/tff.json` dosyasına yazar. Veri değişmediyse dosyaya dokunmaz. Hemen güncellemek için GitHub'da Actions → TFF verisi → Run workflow.
- Okuyan betik `skor-agi/veri/tff-cek.mjs`. İlk çalışmada yaklaşık 40 sayfa, sonraki her çalışmada genelde 4 sayfa okur; biten maçların ayrıntısını bir kez alır.
- Yalnızca bilgi alınır (skor, puan, tarih, gol atan, stadyum); TFF'nin fotoğraf, logo ve yazıları alınmaz. TFF'nin telif notu siteyi kişisel ve ticari olmayan kullanıma açıyor.
- Oyuncu adları TFF'deki resmî tam addan kısaltılır ("MASON WILL JOHN GREENWOOD" → "M. Greenwood"); arada düzeltmek gerekebilir. Sponsorlu takım adları ("TÜMOSAN KONYASPOR") editördeki adlara çevrilir.
- TFF istatistik, ilk 11 dizilişi, anlık olay ve oyuncu puanı yayımlamaz; bu şablonlar için kaynağı API-Football yap ya da elle doldur. Yayın kanalı da TFF'de yok, elle eklenir.
- TFF sitesinin düzeni değişirse iş hata verir ve son veri olduğu gibi kalır; o zaman betiğin güncellenmesi gerekir.

## Canlı veri (API-Football)
Diğer ligler için "Canlı veri" bölümünde kaynağı API-Football yap ve anahtarını gir. Anahtar yalnızca o tarayıcıda saklanır.
- Puan tablosu: Avrupa ve küme düşme bölgeleriyle birlikte
- Son haftanın sonuçları, sıradaki haftanın programı (İstanbul saatiyle)
- Gol krallığı
- Maç sonucu ve istatistikler: listeden maçı seç; skor, ilk yarı, goller (penaltı ve kendi kalesine dahil), istatistikler ve maçın oyuncusu dolar
- Maç günü: tarih, saat ve stadyum dolar (yayın kanalını elle yaz)
- İlk 11: maçı seç; iki takımın dizilişi, ilk 11'i, yedekleri ve teknik direktörü gelir (kadrolar genelde maçtan yaklaşık 1 saat önce açıklanır)
- Anlık kart: maçı seç, sonra gol, kırmızı kart, VAR, başlama ya da ilk yarı olayını seç; dakika, oyuncu, asist ve o anki skor dolar
- Rakiple geçmiş: iki takımın bütün karşılaşmalarından genel tablo, gol toplamı ve son 5 maç; bu sezonki son 5 maçtan form
- Skor tahmini: maç bilgileri ve API-Football'un kazanma ihtimalleri
- Haftanın 11'i: son haftanın oyuncu puanlarından 4-3-3 kurulur
- Takım logoları API'den gelir ve bütün şablonlarda kullanılır

Ücretsiz plan yalnızca 2022-2024 sezonlarını açar ve dakikada 10 istekle sınırlıdır; editör dakikada en fazla 8 istek gönderir. Plan bir özelliği kapsamıyorsa API'nin mesajı editörde gösterilir.

## Son dakika haberleri (RSS)
Son dakika şablonunda "Son haberleri getir" düğmesi bir RSS akışındaki haberleri listeler (varsayılan NTV Spor; adresi değiştirebilirsin). Seçtiğin haberin başlığı, özeti, saati, kaynağı ve varsa fotoğrafı dolar. Akış rss2json.com üzerinden okunur, anahtar gerekmez.

Claude içindeki sürüm dış sitelere bağlanamadığı için canlı veri, RSS ve arka plan silme orada çalışmaz; bunlar için GitHub Pages adresini kullan.

Takım logoları kulüplerin tescilli markalarıdır. Resmî logoları ve haber fotoğraflarını yalnızca kullanma hakkın varsa paylaş.
