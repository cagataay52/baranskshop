# Skor Ağı içerik editörü

Spor sayfası için Instagram ve TikTok gönderileri hazırlayan editör. Tek dosyadır (`index.html`) ve kurulum gerektirmeden tarayıcıda çalışır.

## Şablonlar (19)
- **Maç:** maç günü · ilk 11 (kadro, forma numaraları, yedekler) · anlık kart (gol, penaltı, kırmızı kart, ilk yarı, maç başladı, sakatlık, VAR, değişiklik) · maç sonucu (maçın oyuncusu isteğe bağlı) · maç istatistikleri · rakiple geçmiş (genel tablo, son 5 maç, iki takımın formu) · skor tahmini (boş tahmin, anket sonucu ya da kazanma ihtimali)
- **Lig:** haftanın sonuçları · maç takvimi · puan tablosu · gol krallığı · haftanın 11'i
- **Gündem:** son dakika · transfer (gerçekleşme ihtimali ölçeğiyle) · transfer özeti · söz · biliyor muydunuz / rekor · oyuncu karşılaştırma
- **Basketbol:** maç sonucu, çeyrek skorları ve öne çıkan oyuncular

## Özellikler
- Boyutlar: 1080×1350 (4:5 gönderi), 1080×1080 (kare), 1080×1920 (Hikâye / Reels / TikTok)
- **Hareketli video:** "Video indir" düğmesi gönderiyi 6, 10 ya da 15 saniyelik video olarak kaydeder. Logolar içeri kayar, skorlar sayarak artar, satırlar sırayla gelir. Chrome, Edge ve güncel Safari MP4 verir; MP4 kaydedemeyen tarayıcılar WebM verir. Kayıt sırasında sekmeyi açık tut.
- **Karusel:** haftanın sonuçları, maç takvimi, puan tablosu, gol krallığı ve transfer özeti istenen satır sayısında sayfalara bölünür. Kapak sayfası, sayfa noktaları ve "kaydır" işareti eklenir; hepsi tek ZIP olarak iner.
- **Toplu kart:** haftanın sonuçlarındaki her maç için ayrı maç sonucu kartı, maç takvimindeki her maç için ayrı maç günü kartı (ZIP).
- **Paylaş:** destekleyen telefonlarda görsel doğrudan Instagram, TikTok ya da WhatsApp'a gönderilir; açıklama metni panoya kopyalanır. Instagram'a bilgisayardan otomatik gönderim için Meta iş hesabı ve uygulama onayı gerekir; editör bunu yapmaz.
- **Taslaklar:** yarım kalan gönderiyi adıyla kaydet, sonra aç ya da sil (bu tarayıcıda saklanır).
- **Fotoğraf arka planı silme (deneysel):** fotoğraf alanındaki "Arka planı sil" düğmesi, oyuncuyu tarayıcının içinde arka plandan ayırır. İlk kullanımda yaklaşık 40 MB model indirilir. [@imgly/background-removal](https://github.com/imgly/background-removal-js) kütüphanesini kullanır; bu kütüphane AGPL lisanslıdır, ticari kullanımda lisans koşullarına bak. Claude içindeki sürümde çalışmaz.
- Renk temaları: Süper Lig, Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi, Premier Lig, La Liga, Serie A, Bundesliga, Ligue 1, A Milli Takım, Türkiye Kupası, Basketbol
- Gerçek logolar (toplam 77): 2026-27 Süper Lig'in 18 kulübü, 1. Lig'in 20 kulübü, bilinen 2. Lig kulüpleri (Adana Demirspor, Ankaragücü, Eskişehirspor, Altay vb.), büyük Avrupa kulüpleri ve A Milli Takım. Tarayıcı Wikipedia'dan yükler, Marka bölümünden kapatılabilir. Logo yüklenemezse takım renkleriyle arma çizilir.
- Takım adı Türkçe karakter olmadan ya da "FK, SK" gibi eklerle yazılsa da tanınır: "Corum FK", "Amed SK", "BB Erzurumspor", "Keciorengucu" doğru logoyu bulur.
- Kendi yüklediğin logo her zaman önce gelir ve bütün şablonlarda kullanılır.
- Bütün şablonlara isteğe bağlı arka plan fotoğrafı; fotoğrafın dikey konumu ve karartması ayarlanabilir. Transfer, son dakika, söz ve biliyor muydunuz kartlarında fotoğraf üstte durur ya da "Fotoğraf yerleşimi" ile tam arka plana alınır.
- Marka: sayfa adı, kullanıcı adı, alt bilgi, marka rengi, kendi logon
- Sağ üst etiket isteğe bağlı: "Sağ üst etiketi göster" kutucuğu kapatılınca görselde etiket çıkmaz.
- Gönderi verilerinden hazırlanan açıklama metni ve hashtag'ler (Kopyala düğmesi)
- Geri al (Ctrl+Z), örneğe dön, tarayıcıda otomatik kayıt
- PNG olarak dışa aktarma

## Canlı veri (API-Football)
Editörü normal bir tarayıcıda (GitHub Pages) açıp "Canlı veri" bölümüne API-Football anahtarını gir. Anahtar yalnızca o tarayıcıda saklanır.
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
