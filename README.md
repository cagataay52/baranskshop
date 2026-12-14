# Sandık — Türkiye Siyaset Simülasyonu

Tarayıcıda çalışan, 81 ilin gerçek haritası üzerinde geçen bir siyaset strateji oyunu. Oyun Aralık 2026'daki
gerçek tabloyla başlar: gerçek partiler, genel başkanlar, Meclis sandalyeleri, belediyeler ve anketler.
Kurulum ve derleme gerekmez: `index.html` dosyasını açmanız yeterli (GitHub Pages ile de yayınlanabilir).

## Ayrıca: Bonservis (futbol menajerliği)

`menajer/` klasöründe ayrı bir oyun var: kendi menajerlik şirketini kurup Süper Lig ve Avrupa'nın beş büyük
liginde gerçek oyuncuları scout ekibinle bulduğun, temsil ettiğin ve transfer dönemlerinde kulüplerle pazarlık
ettiğin bir menajerlik oyunu. Ayrıntılar için `menajer/README.md`.

## Amaç: yol haritası

Oyunun amacı dört aşamalı bir yol haritasıdır:

1. **Partini kur:** 41 ilde teşkilatlan ve anketlerde %7 barajını aş.
2. **Belediyeleri kazan:** yerel seçimde en az 10 il belediyesi ve bir büyükşehir al.
3. **Cumhurbaşkanı ol:** aday gösterme hakkını kazan ve cumhurbaşkanlığı seçimini kazan.
4. **Türkiye'yi yönet:** Meclis'ten kanun geçir, ekonomiye güveni %55'e çıkar ve bir sonraki genel seçimde
   iktidarı koru.
   Cumhurbaşkanı olunca ordu da senin emrine girer: Ordu sekmesi açılır (aşağıda "Devleti yönetmek").

Üst çubuktaki yol haritası düğmesi (telefonda dört küçük çizgi) hangi aşamada olduğunu gösterir; dokununca
her aşamanın adımları, ilerleme çubukları, şu anki aşama için ipucu ve kısayollar açılır. Aynı kart Ülke
sekmesinde ve il seçilmemişken panelde de durur. Bir aşama bitince mühürlü bir kutlama penceresi açılır,
haberlere düşer; dört aşamanın hepsi bitince "Türkiye'yi yönettin" ekranı gelir ve oyun sürmeye devam eder.
Adımlar bir kez tutturulunca işaretli kalır. Gerçek bir partiyle başlarsan o partinin zaten geçtiği aşamalar
(örneğin 81 ildeki teşkilat, elindeki belediyeler ya da cumhurbaşkanlığı) tamamlanmış sayılır.

## Neler var?

- **Gerçek partiyle ya da kendi partinle başla:** AK Parti, CHP, YENİ (Yeni Parti), DEM Parti, MHP, İYİ Parti,
  Yeniden Refah ve Zafer Partisi gerçek genel başkanları, Meclis'teki sandalyeleri, üye sayıları, 2023 seçiminin
  il il sonuçları ve 2024 yerel seçiminden bugüne belediyeleriyle gelir (kayyum yönetimindeki ve bağımsız
  belediyeler dahil). Bir partinin başına geçersen o partinin durumundan başlarsın: iktidar partisi Hazine
  yardımı, cumhurbaşkanlığı ve Cumhur İttifakı ile; yeni kurulan YENİ ise az parayla ama yüksek anketle.
  İstersen eskisi gibi karakterini ve partini sıfırdan kurarsın; yeni parti %3 civarında başlar.
- **Gerçek seçim sistemi:** genel ve cumhurbaşkanlığı seçimi Mayıs 2028'de, yerel seçim Mart 2029'da. %7 ülke
  barajı, ittifak ortaklarının barajı birlikte aşması, YSK'nın 2023 sandalye dağılımıyla il il D'Hondt
  (İstanbul, Ankara, İzmir ve Bursa'nın seçim bölgeleri il düzeyinde birleşik). Cumhurbaşkanı adayı olmak
  için Anayasa'daki yollar: Meclis'te 20 milletvekili, son seçimde %5 ya da 100.000 imza. İki dönemini dolduran
  cumhurbaşkanı olağan seçimde aday olamaz; Meclis 360 oyla erken seçim kararı alırsa yeniden aday olabilir.
  Meclis sekmesinden erken seçim önergesi verilebilir, partiler kendi çıkarlarına göre oy verir.
- **Seçmen grupları ve tutumlar:** dindar muhafazakârlar, milliyetçiler, laik cumhuriyetçiler, Kürt seçmenler,
  gençler, emekliler, işçi ve memurlar, esnaf ve çiftçiler. Her ilde grupların ağırlığı farklıdır. Partin 8
  konuda tutum alır (asgari ücret, çözüm süreci, göç, laiklik, ekonomi programı, yargı, tarım, gençlik); her
  tutum bazı grupları yaklaştırır, bazılarını uzaklaştırır. Tutum değiştirmek eylem puanı ister, sık değiştirmek
  güvenilirliği düşürür. Anket sekmesinde her grubun içinde senin ve en güçlü partinin payı görünür.
- **Hamle yapan rakipler:** rakip partiler her ay bir seçmen grubunu hedefler, en çok çakıştıkları partiye
  yüklenir; seçim yaklaşınca ittifak kurar, iktidar vaat paketleri açıklar. Yükselen partilere milletvekili ve
  belediye başkanı geçebilir. Rakip hamleleri Anket sekmesinde ve ay sonu özetinde görünür.
- **Gerçekçi para:** tutarlar Türk lirasıyla ve milyon TL ölçeğinde; fiyatlar her ay enflasyonla artar. Partilerin
  ana geliri 2820 sayılı kanuna göre Hazine yardımıdır: %3'ü geçen partiler oy oranlarıyla pay alır, seçim
  yıllarında yardım katlanır, para her ocak ayında yatar. Üye aidatı ve bağışlar ek gelir sağlar. Belediye ve
  devlet bütçeleri parti kasasından çok daha büyüktür.
- **Karakter oluşturma:** cinsiyet, ten, yüz şekli, göz, kaş, burun, ağız, saç stili ve rengi (başörtüsü dahil),
  sakal/bıyık, gözlük, kıyafet, takım ve kravat rengi, yaş; 8 meslek geçmişi ve 4 yetenek.
- **Parti kurma:** ad, kısaltma, slogan, renkler (hazır paletler ya da serbest renk seçici).
- **Bayrak ve logo tasarımı:** 12 desen, 18 amblem, amblem konumu ve boyutu.
- **İdeoloji pusulası:** ekonomi, sosyal ve yönetim eksenleri; her ilin seçmen profili farklı.
- **81 il:** gerçek il sınırları, kaydırma/yakınlaştırma, 8 harita modu (siyasi, destek, son ayki değişim,
  fırsat illeri, belediyeler, memnuniyet, teşkilat, kalkınma), il arama. Engebeli iller gölgeli kabartmayla
  görünür. Fareyle bir ilin üstüne gelince (telefonda basılı tutunca) il kartı açılır: ilk üç parti, senin
  oyun ve son ayki değişimi, teşkilat, belediye, öncelik uyumu, süren inşaat ve bekleyen tören. İl dosyası üç alt sekmeye ayrılır (Kampanya · Yatırım ·
  Belediye); aşağı kaydırınca sekme çubuğu il adıyla birlikte üstte sabit kalır, dikkat isteyen sekmeler
  noktayla işaretlenir. Geniş ekranlarda yan panel genişler.
- **Tek harita: dünyadan ile:** dünya haritası ile Türkiye haritası birbirine bağlıdır. Türkiye haritasında
  uzaklaştırınca (fare tekerleği, iki parmak ya da − düğmesi) harita, Türkiye'nin ekrandaki yerini koruyarak
  dünya haritasına açılır; dünya haritasında Türkiye'ye yaklaşınca, Türkiye'ye ya da bir ile dokununca ya da
  aramada bir il seçince Türkiye haritasına iner ve il dosyası açılır. Yakınlaştırma düğmelerinin altındaki
  dünya ve Türkiye düğmeleri de iki harita arasında geçer. Geçişler kayarak yapılır, hareket azaltma
  açıksa hemen olur.
- **Bayraklar:** 237 ülke ve bölgenin bayrağı (KKTC ve AB dahil) dünya haritasında ülke adının üstünde,
  ülke dosyasında, ülke arama sonuçlarında, ilişki ve gurbetçi listelerinde, dünya gündemi haberlerinde ve
  diplomasi haber çizimlerinde görünür.
- **Dünya haritası:** Dünya sekmesi haritayı atlas tarzı bir dünya siyasi haritasına çevirir: Winkel Tripel
  izdüşümü, Natural Earth 1:10m verisi (Türkiye bakış açısıyla: KKTC ayrı gösterilir), 237 ülke ve bölge,
  Türkçe ülke ve başkent adları, büyük nehirler ve göller, okyanus ve deniz adları, kıyılarda su çizgileri,
  pusula gülü ve başlık kartuşu. Adlar yakınlığa göre büyür, küçülür ve üst üste binmez; kaydırma,
  yakınlaştırma ve ülke arama vardır. Altı görünüm var: **siyasi** (atlas renkleri; Türkiye'nin 81 ili o ilde
  önde olan partinin rengiyle boyanır, bir ile dokununca Türkiye haritasında il dosyası açılır), Türkiye ile
  **ilişkiler** (gergin → çok yakın), **kaynaklar** (seçilen kaynağı üreten ülkeler ve üretim bölgeleri),
  **anlaşmalar** (Türkiye ile yürürlükteki anlaşmalar), **gurbetçi seçmen** (kayıtlı seçmen yoğunluğu ve
  partinin oradaki desteği) ve **bloklar** (AB, NATO, Türk Devletleri Teşkilatı, Körfez, BRICS). Bir ülkeye
  dokununca ülke dosyası açılır: ilişki çubuğu, bloklar, ticaret ağırlığı, varsa çatışmaları, anlaşmalar,
  doğal kaynaklar, idari yapı, gurbetçi seçmenin parti tercihleri ve eylemler.
  - **Eyaletler ve iller:** 168 ülkenin 2.884 birinci düzey idari bölgesi (eyalet, il, bölge; Türkçe adlarla).
    Bir ülke ekranda yeterince büyüyünce iç sınırlar ve sığan bölge adları görünür; bir bölgeye dokununca
    bölge kartı açılır. Her ülkenin sınırları ayrı bir dosyadadır ve harita o ülkeye yaklaşınca yüklenir.
  - **Yurt dışı seçmeni:** yaklaşık 3,4 milyon kayıtlı seçmen (Almanya, Fransa ve Hollanda YSK'nın 2023
    sayılarıyla, diğer ülkeler yaklaşık). Her ülkedeki gurbetçi eğilimi farklıdır; oylar genel seçimde
    ulusal toplama eklenir, sandalye hesabında illere geçerli oy payları oranında dağıtılır. Seçim gecesinde
    "Yurt dışı ve gümrük oyları" kartı görünür.
  - **Eylemler:** gurbetçi mitingi (etkisi aylar içinde söner), kalıcı temsilcilik (aylık gideri var),
    hükümet dışındayken yurt dışı temasları; cumhurbaşkanıysan resmî ziyaret, müzakere masası ve sert
    diplomatik açıklama. Eylemde Ankara'dan hedef ülkeye uçuş yayı çizilir.
  - **Aylık dünya:** ilişkiler kendi dengesine döner, hükümet yapay zekâdaysa diplomasiyi o yürütür, rakip
    partiler de gurbette çalışır; ara sıra dünya gündemi (turizm, Körfez yatırımları…) ekonomiyi etkiler.
    Ticaret anlaşmaları ve iyi ilişkiler büyümeye katkı yapar. İlişki değerleri oyun için yaklaşık
    başlangıçlardır, ölçüm değildir.
- **Doğal kaynaklar:** 78 ülkenin gerçeğe yakın (yaklaşık 2024) üretimi: ham petrol, doğal gaz, kömür, altın,
  uranyum, demir cevheri, bakır, lityum, kobalt, nadir toprak elementleri, krom, bor ve buğday. Rusya ile
  Azerbaycan'ın gazı, Körfez'in petrolü, Şili'nin bakır ve lityumu, Kongo'nun kobaltı, Çin'in nadir
  toprakları, Türkiye'nin bor ve kromu gibi. Ülke dosyasında dünya sıralaması ve payı, Türkiye'nin o
  ülkeden aldığı petrol ve gaz payı görünür; Kaynaklar görünümünde üretim bölgeleri haritada simgelenir.
- **Dünya ekonomisi ve piyasalar:** dolar, euro, gram ve ons altın, Brent petrol, Avrupa doğal gazı (TTF),
  buğday, BIST 100 ve risk primi (CDS) her ay hareket eder; son üç yılın küçük grafiği ve aylık değişimiyle
  Ülke ve Dünya sekmelerinde, ay sonu özetinde görünür. TL; enflasyon, politika faizi (ekonomi politikasına
  göre), TCMB rezervi, enerji faturası ve risk primine göre değer kaybeder; rezerv eriyip risk primi
  yükselirse ani kur atakları olur. Enerji ve tahıl faturası enflasyona ve büyümeye yansır.
  - **Çatışmalar:** gerçekteki gerilim hatları (Rusya-Ukrayna, İsrail-İran, ABD-İran, Hindistan-Pakistan,
    Çin-Tayvan, Kore Yarımadası, Sırbistan-Kosova ve diğerleri) sakin, gerginlik, silahlı çatışma ve savaş
    arasında gider gelir. Savaş, o bölgedeki üreticilerin dünya payı kadar petrol, gaz ve buğday fiyatını,
    güvenli liman olarak altını ve riski yükseltir; Türkiye'ye yakın savaşlar turizmi, ticareti ve risk
    primini ayrıca etkiler. Cumhurbaşkanıysan iki tarafı İstanbul'da masaya oturtmayı deneyebilir (iki
    tarafla da ilişki gerekir) ya da AFAD ile insani yardım gönderebilirsin. Haberler tarafsız yazılır,
    kimseyi suçlamaz ve lider adı vermez.
  - **Dünya krizleri:** OPEC+ kararları, Kızıldeniz ve Hürmüz'de deniz trafiği, küresel bankacılık
    çalkantısı, ABD faiz kararları, kuraklık ve bol hasat, Çin'de yavaşlama, Avrupa'da durgunluk, sert ya da
    ılık kış gibi olaylar birkaç ay boyunca fiyatları ve Türkiye ekonomisini etkiler.
- **Diplomasi ve anlaşmalar:** cumhurbaşkanıysan bir ülkenin dosyasından müzakere masasını açarsın. Yedi
  anlaşma türü var: serbest ticaret (AB üyeleri için Gümrük Birliği'nin güncellenmesi), enerji ve tahıl
  tedariki, swap, yatırım, savunma sanayii işbirliği, vize serbestisi ve maden/kritik mineral ortaklığı. Süreyi, ürünü,
  hacmi, fiyatı (piyasaya endeksli ya da sabit) ve tavizi seçersin; kabul ihtimali ilişkiye, bloklara,
  karşı tarafın ihtiyacına ve tavize göre hesaplanır. Karşı taraf kabul edebilir, karşı teklif verebilir ya
  da reddedebilir; bazı anlaşmalar üçüncü ülkelerin tepkisini çeker. Sabit fiyatlı tedarik savaş ve
  krizlerde enerji faturasını korur, swap rezervi güçlendirir, yatırım devlet bütçesine kaynak getirir.
  Türkiye'nin bugün yürürlükteki serbest ticaret, vize ve savunma anlaşmalarıyla başlanır; hükümet yapay
  zekâdaysa yeni anlaşmaları o imzalar, süresi biten anlaşmalar sona erer.
- **Devlet bütçesi (cumhurbaşkanıyken):** trilyon TL ölçeğinde gelir ve gider: KDV, gelir vergisi, kurumlar
  vergisi ve ÖTV oranları; eğitim, sağlık, sosyal güvenlik ve yardımlar, savunma, altyapı ve tarım ve sanayi destekleri; faiz
  gideri, iç ve dış borç. Vergi değişikliği eylem puanı harcar ve Resmî Gazete'de yayımlanır; açık ve borç
  oranı büyüdükçe faiz ve risk primi artar, uzun süreli açık borç sarmalına döner. Harcamalar seçmen
  gruplarını, enflasyonu ve büyümeyi etkiler; altyapı harcaması devlet yatırım fonunu besler. Rakamlar
  yaklaşık başlangıç değerleridir, sonrası simülasyondur.
- **Canlı geri bildirim:** üst çubukta hazine, anket ve üye sayısı yeni değere sayarak ilerler; harcanan
  para eylem düğmesinden hazineye uçar, kullanılan eylem puanı söner, ildeki destek artışı balonla görünür.
  Telefonda eylemlerde ve seçim sonuçlarında kısa titreşim (menüden kapatılabilir).
- **Ay sonu özeti:** her ayın sonunda gazete manşeti, anket (küçük grafikle), hazine, sıralama, biten
  yatırımlar (buradan açılış törenine gidilebilir), belediye raporu, reklam harcaması, Meclis oylaması,
  başarımlar, gündem ve önümüzdeki ayın takvimi tek ekranda. Menüden kapatılabilir. Alt çubuktaki tarihe
  dokununca ay sonu tahmini açılır: kalan gün, kullanılmayan eylemler, tahmini gelir-gider ve reklam, ay
  sonundaki hazine, açılacak yatırımlar, dikkat isteyen belediyeler ve yaklaşan seçim.
- **Zaman akışı:** "Ayı bitir" düğmesi yok; zaman gün gün akar. Alt çubukta durdur / başlat düğmesi ve 1×, 2×,
  3×, 5× hız seçenekleri bulunur (1×'te bir gün 1,5 saniye, bir ay yaklaşık 45 saniye; 5×'te bir ay 9 saniye). Tarih gün olarak görünür,
  çubuğun üstündeki ince şerit ayın ne kadarının geçtiğini gösterir. Ay bitince rakipler hamle yapar, ay sonu
  özeti ve gündem olayları gelir. Bir pencere ya da karar ekranı açıkken zaman kendiliğinden bekler, sekme
  arka plana geçince durur. Ayın bitmesine beş gün kala kullanılmamış eylem puanı varsa kısa bir uyarı çıkar.
  Klavyede boşluk tuşu durdurur / başlatır, 1, 2, 3 ve 5 tuşları hızı seçer. Menüden "Her ay başında durdur" açılırsa
  her ay sonunda zaman kendiliğinden durur. Yatay telefonda düğmeler haritanın altında yüzen bir kapsülde,
  kitap açıkken kitabın üst çubuğunda durur.
- **Görünüm:** yatırımlar katmanına göre renklenir (parti rengi, belediye yeşili, devlet kırmızısı). Liderler
  duruma göre yüz ifadesi takınır (anket yükselince gülümser, seçim kaybında üzülür, gündemde düşünceli).
  Gündem olayları haber kanalı çerçevesinde, canlı yayın etiketi ve kayan haber bandıyla gelir. Açılış ekranı
  hareketlidir; kayıt yuvaları bayrak, lider, anket eğrisi ve makamla birer kart olarak görünür.
- **Büyük strateji görünümü:** harita bir atlas gibi çizilir: koyu deniz üzerinde ince dalgalar, kıyı
  boyunca sığ su şeridi, bej-gri komşu ülkeler, koyu kıyı çizgisi, büyük harfli il adları, komşu ülke ve deniz
  adları; seçili il altın renkli bir çizgiyle belirir. Arayüz haritanın üstünde yüzen yarı saydam cam
  kapsüllerden oluşur: üst çubukta parti ve kaynaklar, sağda (telefonda altta) cam panel, parti renginde
  zaman düğmesi. Yatay telefonda sekmeler haritanın üstünde yüzen bir cam dokta durur, harita dokun
  altından ekranın kenarına kadar uzanır. Menüden hava ve gece efektleri kapatılınca cam bulanıklığı da kapanır.
- **Kaydırmasız arayüz:** oyunda hiçbir panel, pencere ya da liste kaydırılmaz. İçerik biraz taşıyorsa yazılar
  ve çizimler orantılı olarak küçülür; çok taşıyorsa içerik sayfalara bölünür ve altta "‹ • • • ›" sayfa çubuğu
  belirir. Sayfa düğmeyle, fare tekerleğiyle ya da parmakla yukarı-aşağı kaydırma hareketiyle değişir. Başlıklar
  ve alt sekmeler her sayfada kalır, bir bölümün başlığı sayfa dibinde yalnız kalmaz, onay düğmeleri her zaman
  görünür. Ekran boyutu değişince, panel büyüyünce ya da içerik yenilenince sayfalar yeniden hesaplanır;
  öğretici bir düğmeyi gösterirken o düğmenin sayfası kendiliğinden açılır. Sayfalar bölüm bölüm kurulur:
  bir kart (ör. Meclis dağılımı ve partilerin listesi) sayfa ortasında ikiye bölünmez; gerekirse yeni sayfaya
  geçer ve yazıları biraz küçülerek tek sayfaya sığar. Yalnızca hiçbir sayfaya sığmayacak kadar uzun listeler
  bölünür.
- **Menü penceresi:** bir sekmeye dokununca açılan pencerenin üstünde sekmenin simgesi, adı ve o sayfadaki
  bölüm yazar; sağdaki "Bölümler" düğmesi sekmedeki bütün bölümlerin listesini açar, her bölümün yanında hangi
  sayfada olduğu görünür ve dokununca o sayfaya gidilir. Kısa bölümler aynı sayfada birlikte durur, boş sayfa
  kalmaz. Masaüstünde, dikey telefonda ve yatay telefonun kitap görünümünde aynı düzen kullanılır. Hiçbir yazı
  kutusundan ya da ekrandan taşmaz: uzun adlar alt satıra geçer, kısaltma yerine kartlar küçülür ya da sayfa
  eklenir.
- **Erişilebilirlik ve tema:** menüden renk körü desenleri (her parti haritada ayrı bir taramayla), üç yazı
  boyutu ve koyu / açık / sistem teması seçilir.
- **Eskitme efekti:** oyun hafifçe eskimiş bir kâğıt gibi görünür: ince kâğıt dokusu ve lifler, köşelerde hafif
  kararma ve sıcak bir ton; Türkiye ve dünya haritalarında ayrıca yer yer lekeler ve katlanma izleri (harita
  ile birlikte kayar). Doku bir kez tuvalde üretilir ve tıklamayı geçiren tek bir katmanda durur; menüden
  kapatılabilir.
- **Telefon:** panelde sola-sağa kaydırınca sekme değişir; ile basılı tutunca il kartı açılır; ekranın çift
  dokunmayla büyümesi engellenir.
- **Yatırımlar:** parti, belediye ve devlet katmanında 39 proje (gıda bankası, metro, hastane, teleferik,
  hızlı tren, liman, teknopark...). İllerin özellikleri (kıyı, turizm, tarım, sanayi, üniversite, sınır, dağ)
  hangi yatırımın yapılabileceğini belirler. Yatırımlar üç seviyeye büyür (kreş → kreş ağı → eğitim kampüsü),
  tamamlananlar her ay bakım gideri ister. Uyumlu iki yatırım aynı ilde buluşunca sinerji doğar (üniversite +
  teknopark = bilim vadisi, otoyol + organize sanayi = sanayi koridoru...). Biten yatırımın açılış törenine
  gidersen (1 eylem) kurdele kesme töreni ekranı açılır; ilde ve komşularında görünürlüğün artar.
- **Hareketli şehirler:** her ilin yordamsal şehir manzarası yatırımlarla değişir ve canlanır: tramvay ve
  elektrikli otobüs yürür, uçak kalkar, rüzgâr türbinleri döner, fabrika tüter, stadyum ışıkları yanar,
  gemi limana yanaşır, teleferik ve hızlı tren gider, ağaçlar sallanır. İnşaatlarda vinç çalışır, bina
  ilerledikçe yükselir. Haritada hızlı tren hatları istasyonları birbirine bağlar ve trenler hat boyunca gider;
  ay sonunda reklam panoları ve sosyal medya dalgaları belirir. Yeni reklam filmi dalgalanan bayrak, yazılan
  slogan ve seçim şarkısıyla izlenir. Efektler menüden kapatılabilir, sistemde "hareketi azalt" seçiliyse
  her şey durağan görünür.
- **Kampanya:** miting, kapı kapı, yerel reklam, il başkanlığı; ulusal TV, sosyal medya, kongre, bağış, imza.
- **Seçimler:** Milletvekili genel seçimi (600 sandalye, D'Hondt, %7 baraj), cumhurbaşkanlığı
  (gerekirse ikinci tur) ve yerel seçimler, il il açılan canlı seçim gecesi ekranıyla: sunucu yorumları,
  alt bant ve kayan sonuç yazısıyla TV stüdyosu havası.
- **Meclis:** 16 kanun teklifi, her biri resimli bir kart olarak gelir; kartta konu, etki rozetleri
  (bütçe, enflasyon, büyüme, halk desteği) ve ideoloji çubukları görünür.
  - **Tasarı masası:** teklif, maddeleri olan bir belgedir. Madde 1 kapsamı (dar, orta, geniş),
    Madde 2 finansmanı (bütçeden, yeni vergiyle, borçlanarak) belirler. Her seçim hem etkiyi hem
    hangi partinin destekleyeceğini değiştirir; imza ve mühürle Meclis'e sunulur.
  - **Canlı Meclis:** yarım daire salon, sen maddeleri değiştirdikçe sandalye sandalye yeniden boyanır.
    Bir partinin sıralarına dokununca liderinin yüz ifadesi ve neden evet ya da hayır dediği çıkar.
  - **Pazarlık:** görüş alışverişi, partinin illerine yatırım sözü, komisyonda değişiklik ya da baskı.
    Her pazarlığın bedeli ve reddedilme ihtimali vardır.
  - **Kürsü konuşması:** duygusal, rakamlarla ya da sert konuşma; salon alkışlar ya da homurdanır.
  - **Genel Kurul:** elektronik oylama panosu, partiler sırayla oy verir, tokmak iner, kabul ya da ret
    mührü basılır. Reddedilirse sokaktan tepkiler gelir.
  - **Resmî Gazete:** kabul edilen yasa numarası, tarihi ve maddeleriyle gazetede yayımlanır; Meclis
    sekmesindeki kitaplıktan eski sayılar açılabilir. Yanında halkın sesi: vatandaş yorumları.
  - **Etki dalgası:** yasa yürürlüğe girince etki Ankara'dan başlayıp ilgili illere haritada yayılır.
  Hükümet tasarılarında oyunu sen belirlersin; yasalar ekonomiyi her ay etkiler.
- **İttifak ve koalisyon:** ortak cumhurbaşkanı adayı, barajı birlikte aşma, seçim sonrası koalisyon
  pazarlığı; küçük ortak olunca bakanlık bütçesiyle devlet yatırımı. Partilerle ilişkiler oylarla değişir.
- **Cumhurbaşkanı olarak yönetim:** 7 bakanlıklı kabine (teknokrat, sadık kadro ya da ortak parti
  kontenjanı; yetkinlik ve sadakat), aylık bütçe dağılımı (yatırım, sosyal destek, kamu hizmeti, borç ödeme).
  Kabine oval bir toplantı masası olarak çizilir: başta sen, çevrede bakanlar; halka rengi yetkinliği,
  kırmızı ünlem düşük sadakati gösterir. Bir bakana dokununca değiştirme penceresi açılır.
- **Belediye başkanları:** yerel seçimden 8 ay önce teşkilatlar her ilde aday önerir (teknokrat, sevilen yerel
  isim, parti sadığı, genç aktivist, iş insanı; yönetim, halkla ilişkiler, dürüstlük, sadakat, hırs). Önerileri
  onaylayabilir ya da önemli illerde adayı değiştirebilirsin; aday oyu etkiler. Kazanılan illerde başkan
  belediyeyi kendisi yönetir: hizmet politikasını (dengeli, sosyal, altyapı, kültür ve yeşil, tasarruf) ve
  belediye projelerini ilin sorunlarına ve kendi tarzına göre seçer. Parti genelinde bir belediyecilik ilkesi
  belirlenebilir; istediğin ili "Elle yönet" ile kendin yönetirsin.
- **Belediye raporu ve toplu yönetim:** her ay belediye raporu (ortalama memnuniyet, kasa, başlayan ve açılan
  projeler, memnuniyeti artan ve düşen iller). "Dikkat isteyenler" listesi düşük memnuniyeti, boşalan kasayı,
  skandalı ve seçim riskini tek tıkla düzeltme önerisiyle gösterir. Başkana 6 aylık politika talimatı
  verilebilir; toplu yönetim penceresiyle birçok belediyeye aynı anda talimat ya da yönetim değişikliği
  uygulanır. Memnuniyet harita modu rakip belediyelerin zayıf olduğu illeri de gösterir.
- **Başkan karnesi ve kariyeri:** her başkanın dönem karnesi (memnuniyet, gidişat, projeler, kalkınma, kasa;
  skandallar not kırar) Pekiyi'den Zayıf'a not alır. İyi karne yeniden adaylıkta oy getirir, zayıf karneli
  başkanın yerine teşkilat yeni aday önerir. Başarılı başkanlar parti yönetimine ya da kabineye alınabilir,
  milletvekili adayı gösterilebilir; başarısızlar istifaya zorlanabilir (hırslı ve sadakatsiz olan belediyeyle
  birlikte partiden kopabilir). Başkan ayrılınca belediye meclisi başkanvekili seçer. Başkan olayları: ihale
  skandalı, parti değiştirme tehdidi, genel başkanlığa göz diken başkanla kurultay, yükselen yıldız.
- **Genel merkez binası:** parti büyüdükçe bina da büyür (mütevazı bina → genel merkez → kule). Pencerelerde
  parti yönetimi oturur; ışığın rengi sadakati, kırmızı ünlem hırsı gösterir, pencereye dokununca kadro
  kartına gidilir. Parti içi huzur düşünce kapının önünde "İstifa" pankartları belirir.
- **Parti içi siyaset:** 6 kişilik parti yönetimi (genel sekreter, sözcü, ekonomi kurmayı, seçim
  koordinatörü, gençlik kolları, medya koordinatörü); yetenek, sadakat ve hırs. Yenilgiler parti içi huzuru bozar, hırslı kadrolar
  olağanüstü kurultay ister. Delege oylamalı kurultay ekranı; kaybedersen yeni liderle devam, partiden ayrılıp
  yeni parti kurma ya da siyaseti bırakma. Liderler yaşlanır; sağlık sorunlarında halef seçilir. Kurultay
  salonunda kürsüler, pankart ve 240 delege koltuğu vardır; oylama sırasında koltuklar adayların rengine boyanır.
- **Tanıtım ekibi:** gelirin %10–40'ı otomatik reklam bütçesine ayrılır, eylem puanı harcanmaz. Seçim modu
  seçime 4 ay kala bütçeyi ikiye katlar. Para televizyon, sosyal medya, açık hava ve yerel radyo/gazete
  arasında hedefe göre (dengeli, kalelerimizi koru, kıl payı iller, yeni bölgeler) paylaştırılır; panolar
  haritada görünür. Kampanya filminin teması (umut, değişim, istikrar, ekonomi, gençlik) gündeme uydukça
  güçlenir, aylar geçtikçe seyirci sıkılır. Her ay reklam raporu ve ekibin önerileri; viral video, yayın
  cezası, karşı kampanya gibi reklam olayları.
- **Kampanya otobüsü:** her mitingde otobüs o ile gider; otobüsün bulunduğu ilde miting %40, komşu illerde
  %30 daha ucuz. Mitingler haritada kalabalık, bayrak ve konfeti animasyonuyla görünür.
- **Seçim şarkısı stüdyosu:** marş, halay, pop ya da türkü; tempo, ton, ezgi ve nakarat seçilir, Web Audio ile
  çalınır. Şarkı mitinglerde ve seçim zaferlerinde çalar.
- **Gece-gündüz ve hava:** harita yavaşça akşama döner, geceleri şehir ışıkları yanar; aya göre kar,
  yağmur, bulut ya da yaz sıcağı (menüden kapatılabilir).
- **Rakip lider kişilikleri:** sert üsluplu liderler senin güçlü olduğun illere yüklenir, temkinliler
  kalelerini ve teşkilatlarını korur, kitle odaklılar geniş kesimlere seslenip bol vaatle kampanya yapar.
  Kişilikler Anket sekmesindeki "Rakip liderler" kartında ve Meclis listesinde görünür.
- **Kariyer özeti:** anketteki yolculuğunun grafiği, önemli anlar zaman çizelgesi (seçimler, kurultaylar,
  başarımlar) ve istatistikler; özet panoya kopyalanabilir. Kariyer bittiğinde de bu ekran açılır.
- **Münazara stüdyosu:** iki kürsü, sunucu ve stüdyo seyircisi. Her sorudan sonra seyirci tepki verir
  (alkış, "sözünü kesti", rakibe fırsat), liderlerin yüz ifadesi değişir, iki renkli seyirci çubuğu kayar;
  seyircinin renkleri de tartıya göre değişir. Yayın sonunda kazanan kürsüde işaretlenir.
- **Ülke sekmesi:** ulusal eylemler (münazara, reklam, sosyal medya, kongre, bağış gecesi, imza kampanyası)
  çizimli kartlar olarak durur; maliyet ve bekleme süresi kartın üstünde, imza kartında 100.000'e kalan yol.
- **Haber:** Sandık Gazetesi manşeti fotoğraflı ana haber ve iki yan haberle çıkar; altta aylara göre
  gruplanan, renkli türleri olan gündem akışı ve başlık süzgeçleri (Meclis, Parti, Seçim, Ekonomi, Rakipler).
- **Seçim gecesi finali:** sayım sırasında "sandıkların %63'ü açıldı" sayacı ve açılan il sayısı. Kazanınca
  genel merkez balkonunda kollarını kaldırmış lider, bayraklı kalabalık, havai fişek ve konfeti; kaybedince
  zafer gecesi için hazırlanmış ama boş kalan salon: devrik sandalyeler, sönmüş balonlar, camda yağmur ve
  televizyonda kazanan. Yarışmadığın seçimde kazananın balkonu görünür.
- **Parti rengi:** ana düğmeler, seçili sekme, zaman düğmesi ve kart başlıklarındaki simgeler parti
  renginde (çok koyu ya da çok açık renkler temaya göre okunur hâle getirilir). Seçime üç ay ve daha az
  kala haritanın üstünde parti rengi, beyaz ve al flamalar sallanır; üst çubukta geri sayım rozeti yanar.
- **Ay geçişi:** ay bitince duvar takviminden eski ayın yaprağı koparılıp düşer, altından yeni ay çıkar.
- **Başarımlar vitrini:** cam dolapta raflar; madalyalar, kupalar, şehir anahtarları, tokmak, ferman,
  cumhurbaşkanlığı yıldızı. Kazanılanlar renkli ve parlar, diğerleri gölge olarak durur; dokununca altın
  plakada açıklaması ve kazanıldığı tarih görünür.
- **Haritada ilerleme:** kazanılan belediyelere parti bayrağı dikilir (yeni kazanılanlar dikilirken görünür),
  teşkilatlı illerde teşkilat seviyesi kadar katlı il binası, genel merkezde bayraklı büyük bina durur.
- **Liderin değişen görünüşü:** yaş ilerledikçe saç ve sakal ağarır; cumhurbaşkanı olunca koyu resmî takım ve
  ay yıldızlı rozet; anket düşüşü, borç ya da parti içi huzursuzluk olan aylarda yüzünde yorgunluk okunur.
  Parti sekmesindeki lider kartı bu değişimleri kısaca yazar.
- **Rakiplerin izleri:** ay geçerken rakip liderlerin o ay miting yaptığı illerde haritada kısa bir kalabalık
  belirir, kendi renkleriyle.
- **Özel günler:** 29 Ekim, 23 Nisan, 19 Mayıs, Ramazan ve Kurban bayramları, yılbaşı; haritanın üstünde
  bayraklar, çocuk uçurtmaları ya da yılbaşı ışıkları, takvim yaprağında o günün adı.
- **Mevsimler:** kara rengi mevsimle değişir: kışın karlı, baharda yeşil, yazın sarı, güzün kızıl.
- **Kriz havası:** deprem, skandal gibi büyük bir olayın yaşandığı ayda ya da ekonomi daralırken, enflasyon
  rekor kırarken, parti kasası eksideyken harita kenarlardan kararır ve üstte "SON DAKİKA" bandı akar
  (bant kapatılabilir); haritada krizin yaşandığı il işaretlenir. Durum düzelince hava da düzelir.
- **Ayın karikatürü:** gazetede ayın olayına göre çizilen karikatür: terazi, merdiven, pazar, halat çekme…
  liderler balonlarla konuşur.
- **Sosyal medya:** Haber sekmesinde telefon ekranı; vatandaşların paylaşımları, gündemdeki etiketler ve
  partinin hakkındaki olumlu ya da olumsuz havası. Paylaşımlar beğenilebilir.
- **Anı albümü:** seçim zaferleri, krizler, kanunlar, açılışlar polaroid fotoğraflar olarak birikir; sayfaları
  çevrilen bir albümde (kaydırma ve ok tuşlarıyla) gezilir.
- **Genel başkanlar galerisi:** partinin önceki genel başkanları, görev süreleri ve portreleriyle duvarda.
- **Hazine akışı:** Parti sekmesinde gelirler soldan kasaya, giderler kasadan sağa akan şeritler olarak
  çizilir; şeridin kalınlığı tutarla, kasadaki altın yığını paranla büyür. Son ayların neti küçük bir grafikte.
- **Seçim beyannamesi:** seçime altı ay kala açılan katlanır broşür; partinin önceliklerine göre vaatler.
  "81 ile dağıt" deyince broşürler havada uçuşur, öncelikleri tutan illerde haritada işaret yanar.
- **Ekran geçişleri:** sekmeler yana kayarak, pencereler küçülerek kapanır; ekranlar arasında perde açılır.
- **Paylaşım kartı:** kariyer özeti, seçim sonucu ya da kazanılan başarım için PNG kart; telefonda doğrudan
  paylaşılır, bilgisayarda indirilir.
- **Büyükşehir simgeleri:** harita yakınlaştırılınca 19 ilde o şehrin simgesi belirir: köprü, kale, saat
  kulesi, peri bacaları…
- **Öğretici:** ilk aylarda il seçmekten yatırım yapmaya adım adım yönlendirme (atlanabilir).
- **82 gündem olayı:** depremden asgari ücrete, kitap teklifinden imar skandalına; bazı kararlar
  aylar sonra yeni bir gelişmeyle geri döner (zincirleme olaylar). Her olay haber kanalı ekranında kendi
  çizimiyle gelir (sel, yangın, grev, kur şoku, stadyum, Meclis…; 40'a yakın sahne, yağmur, alev, duman,
  bayrak gibi hareketlerle). Karar verince ekranda seçtiğin yol ve etkisi (destek, hazine, eylem) görünür.
- **Performans:** harita katmanlara ayrılmıştır; trenler, gece ışıkları ve hava efektleri haritanın
  tamamını yeniden boyatmaz. 30 saniye dokunulmayınca ya da sekme arka plandayken bütün animasyonlar durur;
  ekran dışındaki sahneler boyanmaz. Listelerdeki küçük portreler bir kez resme çevrilip önbelleğe alınır,
  Meclis'in 600 sandalyesi renk başına tek şekil olarak çizilir. Haritayı kaydırırken ve yakınlaştırırken
  etiketler her karede yeniden çizilmez; dünya haritası hareket bitene kadar hazır bir görüntü olarak kayar.
  Trenler ekran kartında hareket eder, boştayken ana işlemciye yük bindirmez.
- **Grafik kalitesi (Menü › Ayarlar, açılış ekranında da var):** Çok düşük, Düşük, Orta, Yüksek ve Otomatik.
  Otomatik, cihazın işlemci ve belleğine bakarak seviye seçer; harita kaydırılırken kare süresi uzun kalırsa
  bir kademe düşürür ve haber verir. Düşük seviyelerde buzlu cam, eskitme, trenler, gece-gündüz, hava efektleri,
  kabartma ve sahne animasyonları sırayla kapanır. Tema, yazı boyutu, renk körü desenleri, ses, titreşim ve
  ay sonu özeti de aynı pencerededir.
- **Uygulama olarak kurulabilir (PWA):** telefonda ana ekrana eklenir, internet olmadan çalışır.
- **3 kayıt yuvası:** her ay otomatik kayıt; oyunu başka yuvaya kaydetme, kayıtları `.json` dosyası olarak
  dışa aktarma ve başka cihazda içe alma.
- **Telefon için ayrı düzen:** ince üst çubuk (hazine, eylem, anket), haritanın altında sürüklenerek
  açılıp kapanan panel, en altta sekmeler; harita modları açılır menüde, pencereler alttan açılır.
  Çift dokunmayla ya da iki parmakla sayfa büyümez (haritanın kendi yakınlaştırması çalışır).
  Ay çubuğu, sekmeler, Meclis, kanun masası, ay sonu özeti, kariyer ve tutumlar telefonda sıkılaşır;
  kanun masası ve ay sonu özeti kaydırmadan sığar. Kısa telefonlarda seçim gecesi ve parti kurma ekranında
  önizleme kısalır, sonuçlara ve forma yer açılır.
  Yatay telefonda harita bütün ekranı kaplar, sekmeler sağda dikey bir şeritte durur; bir sekmeye ya da ile
  dokununca panel haritanın ortasında iki sayfalı bir kitap gibi açılır (il dosyasında sahne ve özet sol
  sayfada, alt sekmeler sağ sayfada; oklarla ya da kaydırarak sayfa çevrilir, dışına dokununca kapanır).
  Kitap ekranın bütün yüksekliğini kullanır; para ve eylem puanı kitabın üst çubuğunda görünür. Ülke, Meclis,
  Parti, Anket ve Haber sekmelerinde içerik gerçek bir kitap gibi soldan sağa akar: bir kart iki sayfalık
  açılıma sığıyorsa açılımın başından başlar (ör. solda Meclis yarım dairesi, sağda bütün partiler).
  Dikey telefonda bu bilgi sekmeleri neredeyse tam ekran açılır; İl sekmesi haritayla birlikte yarım açılır.
  Dar ekranlarda kitap tek sayfa açılır. Pencereler iki sütuna geçer: kanun masasında Meclis ve
  teklif metni yan yana, olaylarda ve kürsüde çizim solda, seçenekler sağda; Genel Kurul, ay sonu özeti, yeni oyun
  ve seçim gecesi ekranları da yatay ekrana göre dizilir. Onay ve imza düğmeleri her zaman görünür.
- 3 zorluk seviyesi, masaüstü ve mobil uyumlu arayüz.

Partiler, genel başkanlar, sandalye sayıları, belediyeler ve anketler kamuya açık kaynaklardan Aralık 2026
itibarıyla alınmıştır. Oyun bir **simülasyondur**: oyundaki olaylar, sözler, kararlar ve sonuçlar kurgudur;
gerçek kişilerin görüşlerini ya da gelecekteki davranışlarını yansıtmaz. Rakip partilerin iddiaları ve sosyal
medya paylaşımları liderlerin ağzından değil, parti sözcüleri ve basın birimleri adına yazılır.

## Devleti yönetmek: ordu, savaş ve barış

Ayrı bir Devlet modu yoktur: aynı oyunda belediyeleri ve cumhurbaşkanlığını kazanıp ülkeyi yönetirsin. Haritadaki
bütün ülkelerin eyalet ve illeri oyunun başından beri gerçek birer bölge olarak yaşar; Türkiye'nin 81 ili de bu
bölgelerdendir. Savaş soyut bir cephe ve birlik oyunudur; sivillere yönelik eylem, vahşet ya da kitle imha silahı
yoktur, haberler tarafsız dille ve lider adı vermeden yazılır. Öteki ülkeler yalnızca "X Hükümeti" adıyla yer alır.

- **Komuta cumhurbaşkanlığıyla gelir:** cumhurbaşkanı sensen sekme çubuğuna **Ordu** sekmesi eklenir ve "Ordu artık
  senin emrinde" penceresi açılır. Seçimi kaybedersen komuta hükümete geçer, sekme kalkar ve haber düşer. Kayıt
  komutanın kim olduğunu saklar.
- **Muhalefetteyken:** ordu yapay zekâ hükümetinin elindedir. Hükümet asker toplar, gelen barış tekliflerini
  değerlendirir, birkaç ay sonra tazminatlı ya da beyaz barış arar ve ilişkisi çok kötü bir komşuya karşı Meclis'e
  tezkere sunabilir. O zaman partinin milletvekillerinin oyunu sen belirlersin (kabul, ret ya da çekimser); her
  seçimin seçmen gruplarında karşılığı vardır. Reddedilen tezkere hükümeti yıpratır.
- **Ordu sekmesi:** iki alt sekmesi vardır. **Birlikler** sekmesi seçili bölgeyi, ordunun özetini (asker, savunma
  fonu, aylık fon, insan gücü), asker toplamayı ve birlik listesini; **Savaş** sekmesi süren savaşları, savaş
  yorgunluğunu ve komşu ülkeleri gösterir. Haritada bir komşuya dokununca onun kartı açılır: savaş ilanı ve dış
  ilişkiler oradadır. Ordu sekmesine geçince harita Türkiye ve komşularına yakınlaşır, harita açıklaması harekât
  haritasına döner.
- **Bölgeler ve binalar:** her bölgenin sahibi ve denetleyeni, nüfusu, kalkınması, vergisi ve arazisi (ova, orman,
  tepelik, dağlık, çöl, tundra) vardır. Arazi savunmayı ve yürüyüş süresini etkiler. Komşuluklar kara sınırlarından,
  yakın kıyılar arasında da deniz bağlantılarından çıkarılır (`tools/build_komsu.js`). Fabrika, kışla, tahkimat ve
  altyapı zamanla yapılır ve aylık bakım ister.
- **Birlikler:** 10 binlik tümenler başkentte ya da kışlası olan bölgede 30 günde toplanır. Birliğin rozetine
  dokunup bir bölgeye dokununca birlik en kısa yoldan yürür. Birlikler bölünür, birleşir, terhis edilir; moral,
  ikmal ve insan gücü havuzu vardır. Düşman bölgesinde kalan birlik orayı kuşatır ve işgal eder.
- **Savaş ve Meclis:** gerekçe seçilir (toprakları geri alma, toprak talebi, saldırıya karşılık ya da gerekçesiz).
  Tezkere oylaması Meclis'in gerçek sandalyeleriyle yapılır: iktidar ve ortakları büyük ölçüde kabul eder, öteki
  partiler ideolojilerine göre oy verir, bağımsızlar da sayılır. Oylamadan sonra partilere göre kabul, ret ve
  çekimser oyları görünür.
- **Bütçe:** ordunun aylık ödeneği devlet bütçesinin savunma kaleminden gelir; bakım, binalar ve savaş sırasındaki
  %25 harekât gideri bu fondan ödenir. Fon eksiye düşerse hazineden ek bütçe çıkar ve borç artar. Bütçe kartında
  "Harekât" gideri ve ilhak edilen bölgelerin "İlhak gelirleri" ayrı satır olarak görünür; tazminatlar da hazineye
  girer ya da hazineden çıkar.
- **Piyasa:** Türkiye'nin taraf olduğu bir savaş başladığında dolar sıçrar, borsa düşer ve risk primi (CDS) artar.
  Savaş sürdükçe risk primi ve petrol fiyatı baskı altında kalır. Dünya sekmesindeki savaş kartında Türkiye'nin
  savaşları en üstte durur.
- **Anket:** savaşın ilk aylarında iktidara bayrak etrafında kenetlenme desteği gelir. Savaş yorgunluğu, kayıplar ve
  işgal altındaki iller desteği eritir; kazanılan muharebeler ve ilhaklar destek kazandırır. Etki seçmen gruplarına
  dağılır.
- **Barış masası:** bölge ilhakı, tazminat, bağlı yönetim kurma ve ilhak edilmiş ulusları serbest bırakma; her
  maddenin skor bedeli vardır, karşı taraf yalnızca kaldırabileceği bir anlaşmayı kabul eder. İlhak edilen bölgeler
  vergi ve insan gücü verir ama oy kullanmaz.
- **Yapay zekâ ülkeleri** ordularını cepheye yığar, zayıf bölgeleri hedef alır ve fırsat bulunca savaş açar.

Sonraki aşamalar (deniz ve hava kuvvetleri, ittifaklar, ticaret ve teknoloji gibi) henüz yoktur.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | Ekranlar ve betik sırası |
| `css/style.css` | Tüm stiller |
| `js/geo.js` | 81 ilin SVG sınırları (`tools/build_geo.py` ile üretildi) |
| `js/dunya-geo.js` | Dünya atlası: ülkeler, sınırlar, kıyılar, göller, nehirler, başkentler, deniz adları ve Türkiye'nin illeri; Winkel Tripel izdüşümü (`tools/build_world.js` ile Natural Earth 1:10m/1:50m verisinden üretildi) |
| `js/bayrak-veri.js` | 237 ülke ve bölgenin bayrağı, 3:2 SVG (`tools/build_flags.js` ile [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) paketinden üretildi; MIT lisansı `LICENSES/country-flag-icons.txt` içinde) |
| `js/dunya.js` | Dünya haritası, dünya ile Türkiye haritası arasındaki geçişler, bayraklar, dış ilişkiler, gurbetçi seçmen, yurt dışı eylemleri ve dünya gündemi |
| `js/bolge-index.js`, `js/bolge.js`, `js/bolge/` | Ülkelerin eyalet ve illeri: dizin oyunla gelir, her ülkenin sınırları `js/bolge/<ID>.js` dosyasından gerektiğinde yüklenir (`tools/build_regions.js` ile Natural Earth 1:10m idari bölgelerinden üretildi) |
| `js/kaynak.js`, `js/kaynak-nokta.js` | Ülkelerin doğal kaynakları, Türkiye'nin enerji ithalatı, Kaynaklar görünümü; üretim bölgelerinin harita noktaları (`tools/build_respt.js` ile üretilir) |
| `js/ekonomi.js` | Dünya piyasaları (döviz, altın, petrol, gaz, buğday, borsa, risk primi), çatışmalar ve dünya krizleri, TL ve TCMB rezervi, arabuluculuk ve insani yardım |
| `js/butce.js` | Devlet bütçesi: vergiler, harcamalar, faiz, borç ve açık |
| `js/diplomasi.js` | Anlaşma türleri, müzakere masası, karşı teklif ve tepkiler, yürürlükteki anlaşmalar ve Anlaşmalar görünümü |
| `js/hedef.js` | Yol haritası: dört aşama, adımlar, üst çubuk düğmesi, kart, pencere ve kutlamalar |
| `js/grafik.js` | Grafik kalitesi seviyeleri, cihaz algılama ve kare süresi izleme |
| `js/eskitme.js` | Eskitme efekti: kâğıt dokusu, köşe kararması, haritalarda leke ve katlanma izleri |
| `js/data.js` | İl verileri, kurgusal yedek partiler, projeler, görünüm seçenekleri |
| `js/gercek.js` | Gerçek başlangıç verileri: partiler ve genel başkanlar, 2023 il sonuçları, belediyeler, anketler, Hazine yardımı |
| `js/secmen.js` | Seçmen grupları, il il grup ağırlıkları, parti tutumları ve tutum ekranı |
| `js/strateji.js` | Hamle yapan rakipler, transferler, yapay zekâ ittifakları, erken seçim önergesi |
| `js/sim.js` | Oyun motoru: destek modeli, tur, ekonomi, seçimler, olaylar, kayıt |
| `js/events.js` | Ek gündem olayları ve zincirleme olaylar |
| `js/tutorial.js` | İlk aylar için öğretici |
| `js/politics.js`, `js/meclis.js` | Meclis, yasalar, ittifak ve koalisyon (motor ve arayüz) |
| `js/kanun.js` | Kanun kartları ve çizimleri, tasarı masası, canlı Meclis yarım dairesi, parti tutumları, pazarlık, kürsü konuşması |
| `js/genelkurul.js` | Genel Kurul oylama sahnesi, Resmî Gazete ve kitaplık, halkın sesi, haritada etki dalgası |
| `js/olay.js` | Gündem olaylarının haber sahneleri ve karar ekranı; Ülke kartlarındaki ve gazetedeki durağan çizimler |
| `js/basin.js` | Ayın karikatürü, sosyal medya telefonu, seçim beyannamesi broşürü |
| `js/gorsel.js` | Hazine akışı, kriz havası, özel günler, mevsimler, ekran geçişleri, büyükşehir simgeleri |
| `js/album.js` | Anı albümü, genel başkanlar galerisi, paylaşım kartı (PNG) |
| `js/gov.js` | Kabine ve kabine masası çizimi, belediye politikaları |
| `js/party.js` | Kadrolar, genel merkez binası, parti içi huzur, kurultay salonu, halef ve bölünme |
| `js/mayor.js` | Belediye başkanları: aday belirleme, otomatik yönetim, talimatlar, aylık rapor, toplu yönetim, karne, terfi ve başkan olayları |
| `js/media.js` | Tanıtım ekibi: otomatik reklam bütçesi, kanallar, hedefleme, kampanya filmi, reklam raporu ve olayları |
| `js/invest.js` | Yeni yatırımlar, il özellikleri, seviyeler, sinerjiler, bakım gideri ve açılış töreni |
| `js/anim.js` | Hızlı tren ağı, harita reklam efektleri, açılış töreni ekranı ve reklam filmi |
| `js/summary.js` | Ay sonu özeti ve ay sonu tahmini: ayın olaylarını toplar, manşet seçer, gelecek ayı tahmin eder |
| `js/feel.js` | Mikro geri bildirim: sayan sayılar, uçan para, eylem puanı animasyonu, titreşim |
| `js/prefs.js` | Görünüm ayarları: tema, yazı boyutu, renk körü desenleri |
| `js/fx.js`, `js/music.js` | Miting ve otobüs animasyonları, gece-gündüz ve hava, ay geçişi takvimi; seçim şarkısı stüdyosu |
| `js/meta.js` | Rakip lider kişilikleri, kariyer özeti, başarımlar vitrini, kayıt yuvaları ve dosyaya aktarma |
| `manifest.webmanifest`, `sw.js`, `icons/` | Kurulabilir uygulama ve çevrimdışı önbellek |
| `js/ui.js` | Oyun arayüzü ve paneller, münazara stüdyosu, gazete ve gündem akışı |
| `js/sayfa.js` | Kaydırmasız arayüz: taşan panel ve pencereleri küçültür ya da sayfalara böler, sayfa çubuğu ve hareketleri |
| `js/zaman.js` | Zaman akışı: gün gün ilerleyen takvim, durdur / 1× / 2× / 3× / 5× hız, bekleme kuralları, klavye kısayolları |
| `js/pencere.js` | Menü penceresi: başlık, bölüm listesi ve bölümler arası geçiş |
| `js/creator.js` | Karakter ve parti oluşturma |
| `js/komsu.js` | Bölge komşulukları, deniz bağlantıları ve arazi türleri (`tools/build_komsu.js` ile üretildi; gerektiğinde yüklenir) |
| `js/devlet-veri.js` | Devlet katmanı verileri: ülke ekonomileri, arazi, yönetim biçimleri, binalar, savaş gerekçeleri |
| `js/devlet.js` | Devlet katmanı: bölge sahipliği, savunma fonu ve bütçe bağlantısı, binalar, insan gücü, anket ve piyasa etkileri |
| `js/ordu.js` | Birlikler, yol bulma, yürüyüş, muharebe, kuşatma ve işgal, yapay zekâ orduları |
| `js/savas.js` | Savaş ilanı, gerçek sandalyelerle Meclis tezkeresi, savaş skoru ve yorgunluğu, barış masası, yapay zekâ hükümeti ve teklifleri |
| `js/devlet-ui.js` | Ordu sekmesi, harekât haritası, komuta devri, tezkere, savaş ve barış pencereleri |
| `js/election.js` | Seçim gecesi ekranları, sandık sayacı, zafer balkonu ve boş salon sahneleri |
| `js/avatar.js`, `js/flag.js`, `js/scene.js`, `js/map.js` | Çizim katmanları |

Önceki sürüm `legacy/cumhuriyet-v6.1.html` içinde duruyor.
