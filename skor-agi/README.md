# Skor Ağı içerik editörü

Spor sayfası için Instagram ve TikTok gönderileri hazırlayan editör. Tek dosyadır (`index.html`) ve kurulum gerektirmeden tarayıcıda çalışır.

## Şablonlar
Maç sonucu · maç istatistikleri · maç günü · transfer · son dakika · söz · maç takvimi · haftanın sonuçları · puan tablosu · gol krallığı

## Özellikler
- Boyutlar: 1080×1350 (4:5 gönderi), 1080×1080 (kare), 1080×1920 (Hikâye / Reels / TikTok)
- Renk temaları: Süper Lig, Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi, Premier Lig, La Liga, Serie A, Bundesliga, Ligue 1, A Milli Takım, Türkiye Kupası, Basketbol
- 18 Süper Lig kulübü, büyük Avrupa kulüpleri ve A Milli Takım (toplam 46) için gerçek logolar: tarayıcı Wikipedia'dan yükler, Marka bölümünden kapatılabilir. Logo yüklenemezse takım renkleriyle arma çizilir.
- Kendi yüklediğin logo her zaman önce gelir ve bütün şablonlarda kullanılır.
- Arka plan ve oyuncu fotoğrafı; fotoğrafın konumu ve karartması ayarlanabilir
- Marka: sayfa adı, kullanıcı adı, alt bilgi, marka rengi, kendi logon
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
- Haftanın 11'i: son haftanın oyuncu puanlarından 4-3-3 kurulur
- Takım logoları API'den gelir ve bütün şablonlarda kullanılır

Ücretsiz plan güncel sezonu kapsamayabilir; öyleyse API'nin mesajı editörde aynen gösterilir. Claude içindeki sürüm dış sitelere bağlanamadığı için canlı veri orada çalışmaz.

Takım armaları takım renkleriyle çizilir. Resmî logoları yalnızca kullanma hakkın varsa yükle.
