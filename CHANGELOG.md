# Sürüm Geçmişi

## v1.19.6 — 10 Aralık 2026
v1.19.5 kodunun ayrıntılı incelemesinden ve telefon günlüklerinden (30 Eki – 10 Ara)
çıkan düzeltmeler:
- **Akış önizlemesi oynatma sayılmıyor:** ana sayfa gibi akış sayfalarında
  kendiliğinden oynayan sessiz önizleme "video çalıyor" diye bildiriliyordu: servis ve bildirim
  başlıyor, ekran açık tutuluyor, uygulama arka plana atılınca önizleme oynamayı
  sürdürüyordu (günlükte 13, 76 ve 84 dakikalık örnekler). Artık yalnız izleme ve
  Shorts oynatıcısı ile sesli çalan video (mini oynatıcı) oynatma sayılır; ekran
  kapanınca ya da uygulama arka plana geçince önizleme duraklatılır.
- **Servis açık kalmıyor:** video öğesi "duraklatıldı" olayı göndermeden
  sıfırlanırsa uygulama videoyu çalıyor sanmayı sürdürüyordu (10 Ara: servis 42
  dakika açık kaldı). Artık 10 saniyelik durum sorgusu "çalmıyor" deyince de
  ekranı açık tutma bırakılır ve servis 5 dakika sonra durur.
- **Zamanlayıcı duraklatması korunuyor:** zamanlayıcı bir durum sorgusuyla aynı
  saniyede dolarsa (10'da 1) arkadan gelen eski "çalıyor" yanıtı duraklatmayı
  siliyordu; sonraki yenilemede ya da kurtarmada video sesli başlayabilirdi.
  Duraklatmadan ya da devam ettirmeden önce çıkmış yanıtlar artık yok sayılır;
  sayfada duran ama uygulamada kaybolan duraklatma yeniden kurulur. Aynı yarış
  kulaklık, telefon, bildirim ve kullanıcı duraklatmasında da (milisaniyelik
  pencerede) kapandı.
- **Duraklatılmış açılan sayfa:** sayfa betiği kurulurken YouTube'un kendi
  oynatması başlamışsa bu "kullanıcı oynattı" sayılıp duraklatma kalkıyordu.
  Dokunuş yoksa artık duraklatma korunur, başlayan oynatma durdurulur.
- **Kaldığı yerden devam:** duraklatılmış videoda konum 3 dakika sonra atılıyordu
  (konum değişmediği hâlde); kurtarma bu durumda önceki kurtarmanın adrese
  bıraktığı eski başlangıcı kullanıyordu (92. dakikada duraklatılan video 30.
  dakikadan açılabiliyordu). Duraklatılmış videoda konum artık eskimez;
  kullanılabilir konum yoksa adresteki eski başlangıç atılır.
- **Kurtarma adresi:** gerçekleşmeyen bir gezinme (ör. tarayıcıda açılan dış
  bağlantı) kurtarma adresi olabilirdi; gece kurtarmasında video yerine o
  sayfa açılırdı. Artık yalnız gerçekten açılan sayfa saklanır.
- **Kurtarma erken bırakılmıyor:** kurtarmadan 5 dakika sonra video başlamadıysa
  servis duruyor ve sayfa donduruluyordu; bekleyen bir yükleme ya da ağ denemesi
  olsa da (kalan denemeler derin uykuda duruyordu). Artık bekleyen kurtarma
  varken (duraklatma yoksa) servis her kesintide en çok 1 saat tutulur, sayfa dondurulmaz;
  yeniden deneme dondurulmuş sayfayı çözer. 12 hızlı denemeden (~49 dk) sonra
  vazgeçmek yerine 10 dakikada bir denenir; Wi-Fi bağlı kalıp internet geri
  gelince hemen denenir.
- **Sunucu hatası yalnız YouTube'da yeniden denenir:** 5xx / 429 ile dönen başka
  bir sayfa (ör. Google'ın "olağan dışı trafik" doğrulaması) doğrulamanın
  ortasında yeniden yüklenecekti.
- **Ölü oynatıcı bekçisi:** oynatıcı videonun oynatılamadığını bildiriyorsa
  (üyelere özel, giriş / yaş duvarı, kaldırılmış, başlamamış ön gösterim)
  "oynat" komutu ve yenileme yapılmaz. Ağ beklenirken yinelenen yenileme isteği
  artık yenileme hakkı harcamaz.
- **Akışta gizleme:** bir kanal gönderisinin kendi sayfası (`/post/…`)
  gizleniyor, yalnız yorumlar kalıyordu. Gizlenecek öğe videolarla aynı
  bölümdeyse artık yalnız öğenin kendisi gizlenir; videolar bölüme sonradan
  gelirse önceden gizlenen bölüm geri açılır.
- **Eski WebView (TV kutusu):** yönlendirme için sunulan ara belge "ön scriptsiz
  sayfa" sanılabiliyor, 1,5 saniye sonra o an açık olan sayfa (ör. Google
  girişinin bir adımı) yeniden yükleniyordu (v1.19.5'in yan etkisi).
- **TV:** yön ve Tamam tuşları kullanıcı etkinliği sayılır: bir duraklatmadan
  sonra kumandayla seçilen video geri duraklatılıyor, ikinci Tamam gerekiyordu.
- Testler: kararlar ayrı sınıflara alınıp JUnit ile sınandı (94 test); sayfa
  betiği için 4 yeni test dosyası (toplam 13).

## v1.19.5 — 10 Aralık 2026
- **Shorts izlerken sayfa kendiliğinden yenileniyordu:** boş sayfa bekçisi
  (v1.19.2) sayfayı yalnız `ytm-app` içindeki yazıya bakarak "çizilmemiş"
  sayıyordu; Shorts'ta oynatıcı ve yazılar o bölümün dışında olduğu için
  Shorts sayfası hep boş görünüyordu. Sayfa yüklendikten sonraki 30 saniye
  içinde Shorts açıksa sayfa 33 saniye arayla üç kez yenileniyordu. Artık
  sayfa yalnız iskelet hâlindeyse (yazı da yok, öğe de yok) boş sayılır.
- **Ön script artık WebView'in belge-başlangıcı betiği:** betik her sayfada
  WebView tarafından, sayfanın kodundan önce çalıştırılır. Önceden sayfa
  ikinci kez indirilip içine gömülüyordu; bu indirme takılınca sayfa ön
  scriptsiz açılıyor ve o oturumda reklamlar başlıyordu (her biri sessize
  alınıp birkaç saniyede geçiliyordu). Yeni yolda ayrı indirme yok; sayfayı
  WebView kendi ağıyla açıyor. Bunu desteklemeyen eski WebView'lerde eski yol
  yedek olarak kalır; orada ön scriptsiz açılan sayfa bir kez yeniden yüklenir.
- Yan etki: yeni yolda YouTube'un kendi güvenlik başlıkları (CSP, Trusted
  Types) yürürlükte; uygulamanın sayfa betiği buna uyduruldu.
- JS testleri tek komutla: `node app/src/test/js/run-all.js`.

## v1.19.4 — 3 Aralık 2026
- **Oynatma listesinde sıralama:** mobil YouTube sitesi kendi liste sayfasında
  video eklemeye ve kaldırmaya izin veriyor ama sıralamayı hiç sunmuyor.
  Kendi listende bir videonun ⋮ menüsüne dört seçenek eklendi: En üste taşı,
  Bir yukarı taşı, Bir aşağı taşı, En alta taşı. Taşıma YouTube'un kendi
  liste düzenleme isteğiyle yapılır; sonra sayfa yenilenir ve kaydırma konumu
  korunur. Olmazsa kısa bir uyarı çıkar.

## v1.19.3 — 26 Kasım 2026
Telefondaki 27 günlük günlüğün (30 Eki – 26 Kas) incelemesinden çıkan düzeltmeler:
- **Yenileme freni hatası:** takılma bekçisi tek bir takılmada 10 dakikalık
  3 yenileme hakkının üçünü birden harcıyordu; sonraki 10 dakikada sayfa
  kendini yenileyemezdi. Artık bir olay tek hak harcar.
- **Ölü oynatıcı bekçisi:** izleme sayfasında video hiç yüklenmeden kalırsa
  (ağ sorununda iki kez görüldü, sayfa kullanıcı dönene kadar sessiz kaldı)
  önce oynatıcıya "oynat" denir, 60 saniyede sayfa kaldığı saniyeden
  yenilenir. Aynı video için en çok 2 kez.
- **Bağlantı bekleniyor bildirimi:** sayfa açılırken YouTube belgesi gelmezse
  boş koyu ekran kalıyordu, günlüğe de neden yazılmıyordu. Artık 3 saniyede
  yenileme halkası, 6 saniyede 🛡 rozetinde "bağlanıyor…" ve uyarı çıkar,
  45 saniyede yükleme baştan denenir; belge isteğinin süresi ve takıldığı
  aşama (DNS / bağlantı / yanıt) günlüğe yazılır. Belgeyi kendimiz indirmeye
  12 saniye sınır kondu, sonra WebView'in kendi yüklemesine bırakılır.
- **Ön script yeniden denemesi:** bağlantı koptu türü hatalarda da (ör. ağ
  değişirken "connection abort") yeniden denenir; zaman aşımı ve sertifika
  hatası denenmez. Ana belge 5xx/429 ile dönerse sayfa yeniden denenir.
- **Bitmiş videoda kurtarma:** video bittikten sonra video motoru ölürse
  kurtarma son saniyeleri sesli yeniden çalıyordu; artık sayfa duraklatılmış
  açılır.
- **Oynatma listesinde yukarı kaydırma:** liste panelinde aşağı inildikten
  sonra yukarı kaydırmak "aşağı çek-yenile" sanılıp sayfayı yeniliyordu.
  Artık parmağın altındaki liste aşağı kaydırılmışsa hareket listeye kalır.
- **Kalite:** kilit ekranı birkaç saniye aydınlanıp sönünce kalite boşuna
  özgüne dönüp yeniden 144p'ye iniyordu; kilit ekranında özgüne dönüş 10
  saniye bekler (uygulama açılınca beklemez).
- **Günlük:** boş belgede (about:blank) betik artık kurulmuyor (yanlış "HATA"
  satırları); "kalite: 144p" satırı video başına bir kez; siyah ekran
  ölçümü ikinci ölçümle doğrulanıyor (yükleme anındaki yanlış alarm);
  otomatik geçişte sıradaki videonun kaç saniyede başladığı yazılıyor.

## v1.19.2 — 30 Ekim 2026
- **Akışta yalnız videolar:** ana sayfa ve diğer akışlardaki topluluk
  gönderileri, anketler, anket/geri bildirim kutuları, oyunlar (Playables) ve
  tanıtım bantları gizlenir; videolar ve Shorts kalır. Bir kanalın kendi
  Gönderiler sekmesine dokunulmaz.
- **Boş sayfa bekçisi:** YouTube'un 29 Ekim sürümüyle TV kutusunda sayfa bir
  süre bot denetimi (PoToken) adımında takılıp hiç çizilmedi (boş ekran).
  Sayfa 30 sn içinde çizilmezse son açılış adımı günlüğe yazılır ve sayfa
  yenilenir (10 dakikada en çok 3 kez).

## v1.19.1 — 30 Ekim 2026
TV'de kumandayla kullanırken çıkan sorunlar (kutu TV'ye bağlanınca):
- **Uygulamadan istemeden çıkma:** ana sayfada (ya da geçmişi olmayan bir
  sayfada) Geri'ye basınca uygulama kapanıyordu; kumandada bir fazla basmak
  çok kolay. Artık Geri sırasıyla tam ekranı / açık YouTube menüsünü kapatır,
  önceki sayfaya, sonra ana sayfaya döner; uygulamadan yalnız ana sayfada
  iki kez art arda basınca çıkılır ("Çıkmak için Geri'ye tekrar bas").
- **Kendiliğinden açılan alt yazı:** YouTube'un klavye kısayolları (C alt yazı,
  rakamlar videoyu %0-90'a atlatır, K/J/L/M/F...) kumandanın harf, rakam ve
  SUBTITLE tuşlarıyla tetikleniyordu; YouTube alt yazı bir kez açılınca bunu
  hatırlayıp her videoda açıyordu. TV'de bu kısayollar kapalı; alt yazı
  uygulamanın ayarına göre her videoda kapatılır (varsayılan kapalı).
  Menüdeki "Alt yazı" ya da kumandanın SUBTITLE tuşu açıp kapatır.
- **Fare kipi uyarısı:** birçok kumandada fare tuşu imleç kipine geçirir;
  o zaman yön tuşları imleç gezdirir, Tamam imlecin altına tıklar (alt yazı
  düğmesi, YouTube logosu...). Fare kipi algılanınca uyarı gösterilir.
- **Teşhis:** Geri kararları, kumandanın alışılmadık tuşları ve fare kipi
  günlüğe yazılır (GERI / KUMANDA satırları).

## v1.19 — 28 Ekim 2026
**Android TV kutusu (kumanda) + hız + koyu tema.** X96Q kutusunda denendi
(Android 10, 4 çekirdek 1,34 GHz, 2 GB, WebView 80).
- **Kumandayla gezinme:** kutu dokunmatik ekranı varmış gibi bildirdiği için
  yön tuşları sayfaya hiç gitmiyordu (odak 🛡 rozetinde kalıyordu). TV'de artık
  yön tuşları en yakın öğeye geçer, seçili öğe mavi çerçeveyle görünür, Tamam
  açar. Video kartları tek durak; açık menüde gezinme menünün içinde kalır.
  Sayfanın en üstünden yukarı basınca 🛡 rozeti seçilir (uygulama menüsü);
  kumandanın MENÜ tuşu da menüyü açar.
- **TV'de izleme:** video tam ekran açılır. Tamam oynat/duraklat, sol/sağ
  10 sn (basılı tutunca 30 sn) sarar, yukarı süreyi gösterir, aşağı ya da Geri
  tam ekrandan çıkar. Shorts'ta yukarı/aşağı önceki/sonraki kısa video.
  Kumandanın medya tuşları da oynatıcıya iletilir (kutuda denenmedi). Menüye Ara, Abonelikler, Geçmiş eklendi.
- **TV'de hız:** sayfadaki sürekli animasyonlar zayıf kutuda boşta bile
  işlemciyi %29 meşgul ediyordu; TV'de animasyonlar anlık yapılıyor (%9).
  Denetim döngüsü TV'de saniyede bir; akıştaki sessiz önizlemeler oynatılmıyor.
  TV'de video başlarken her açılışta araya giren boş pil izni ekranı ve 25 dk
  sonra ekran koruyucuya izin verme kapatıldı.
- **Daha hızlı açılış (tüm cihazlar):** sayfa HTML'i sıkıştırılmadan
  indiriliyordu (350 KB yerine 114 KB) ve tamamı inmeden WebView'e
  verilmiyordu. Artık sıkıştırılmış iner ve akarak verilir: kutuda ilk görüntü
  11,8 sn'den 6,4 sn'ye indi. Reklam listeleri açılışta düşük öncelikle işlenir.
- **Koyu tema (tüm cihazlar):** eski WebView'ler sistemin koyu tercihini
  sayfaya iletmiyor, YouTube açık temada kalıyordu. Uygulama YouTube'un tema
  tercihini koyuya ayarlar; YouTube'da açık temayı açıkça seçtiysen dokunmaz.
- **Shorts:** bağlantıyla açılan ilk kısa video sessiz başlıyordu; sesi açılır.

## v1.18.1 — 28 Ekim 2026
- **Google girişi uygulamada kalıyor:** giriş sonunda Google oturum çerezlerini
  ülke alan adları üzerinden dağıtıyor (ör. `accounts.google.by`,
  `google.com.tr`). Uygulama yalnız `google.com` ile bitenleri içeride
  tutuyordu; ötekiler Chrome'a gidiyor, giriş orada bitiyor ve youtube.com
  bağlantısı YouTube uygulamasını açıyordu (TV kutusunda görüldü). Artık
  Google'ın tüm ülke alan adları WebView'de kalıyor. Alan adı denetimi de
  sıkılaştı: `notyoutube.com` gibi adlar artık "youtube.com ile bitiyor"
  sayılmıyor (yeni test: `HostsTest`).

## v1.18 — 26 Ekim 2026
15–26 Ekim gece günlüklerinde bulunan sorunlar:
- **Takılma bekçisi artık gerçekten yeniliyor:** akış takılınca bekçi videoyu
  0,25 sn ileri "dürtüyordu"; bu atlamayı da ilerleme sayıp sayacını
  sıfırlıyordu, 2,5 dakikalık yenilemeye hiç varamıyordu. 24 Ekim'de reklamdan
  sonra yüklenemeyen bir video 58 dakika sessiz kaldı. Artık dürtme ilerleme
  sayılmıyor; takılı video 2,5 dakikada yenileniyor (yeni test:
  `app/src/test/js/inject-stall.test.js`).
- **Ön script yeniden deneniyor:** gece kurtarmasında ağ birkaç saniye geç
  gelince sayfa reklam temizleyici ön script olmadan açılıyordu (24 Ekim: DNS
  çözülemedi, 1 saat sonra bir reklam ve yukarıdaki takılma). Bağlantı
  kurulamazsa artık 2 sn arayla iki kez daha deneniyor.
- **Arka planda duraklatılmış sayfa donduruluyor:** video duraklatılmış ya da
  bitmiş, uygulama arka planda ve servis kapanmışken YouTube sayfası işlemci
  harcamayı sürdürüyordu (ölçüm: video motoru %5,4 + uygulama %12); Android 23
  Ekim'de uygulamayı iki kez "aşırı CPU" ile kapattı. Artık sayfa donduruluyor
  (ölçüm: ~%0); uygulamaya dönünce ya da video başlayınca çözülüyor.
- **Ekran kapalıyken daha seyrek denetim:** ekran kapalıyken ya da uygulama
  arka plandayken sayfadaki 300 ms'lik döngü ve görsel temizlik durdu,
  denetimleri saniyede bir Android tarafı yürütüyor. Kazanç küçük (video
  motorunda ~%1).
- **Bilinen, önlenemeyen:** MIUI/HyperOS ekran kapalıyken 10 dakikada %2'den
  fazla işlemci kullanan video motorunu öldürüyor ("ScreenOffCPUCheckKill";
  9 gecenin 8'inde, oynatmadan ~40-50 dk sonra; pil muafiyetine bakmıyor).
  Ekran kapalıyken çalarken video motoru ~%23 kullanıyor, çoğu YouTube'un
  kendi kodu ve video çözme; sayfa "görünür" tutulmazsa ses durduğu için bu
  düşürülemiyor. Kurtarma her seferinde 2-6 sn'de kaldığı yerden sesli sürdü.

## v1.17 — 13 Ekim 2026
- **Kurtarma freni ölü görünüm bırakmıyor (A9):** 2 dk içinde ikinci kez video
  motoru ölürse önceden kurtarma tamamen atlanıyor, ölü WebView ekranda kalıyordu
  (siyah sayfa; aşağı çekme de ölü sayfayı kullanıyordu). Artık ölü görünüm
  hemen yenisiyle değişir, fren yalnız sayfa yüklemesini kalan süre kadar
  geciktirir. Yüklenene kadar zemin koyu (gece beyaz parlama yok).
- **Kilitler (A10):** Wi-Fi kilidi Android 14+'da işlevsiz olduğu için yalnız
  Android 13 ve altında alınıyor; uyku kilidi 30 dk'da bir yenileniyor (10 saati
  aşan oturumlarda düşmesin).
- **MIUI pil mesajı (A11):** menüdeki "Arka plan çalma izni" artık "Zaten muaf"
  demekle kalmıyor: Xiaomi/HyperOS'un ayrıca gereken "Otomatik başlatma" ve
  "Pil tasarrufu: Kısıtlama yok" ayarlarını anlatıp ilgili ekranları açıyor.

## v1.16.1 — 13 Ekim 2026
- Gerçek gecede doğrulandı (12→13 Ekim): 04:17'de sistem video motorunu
  öldürdü; uygulama ekran kapalıyken kurtardı, video 30. dakikadan sürdü,
  sessiz başlayan video 4 sn içinde sesli hâle getirildi ve video sonuna kadar
  çaldı. Sabah 336 dk sonra açılışta ekran normaldi (SIYAH-TEST yok).
- Teşhis düzeltmesi: ekran birkaç saniye açılıp kapanınca siyah ekran ölçümü
  yüzeysiz pencerede "hata" yazıyordu (yanlış alarm); uygulama arka plandaysa
  ölçüm artık atlanır.

## v1.16 — 12 Ekim 2026
**Siyah ekran ve sessiz kurtarma — kök nedenleri bulundu.**
- **Siyah ekran ("ekranı kapatıp yarım saat sonra açınca"):** gece MIUI video
  motorunu öldürünce uygulama WebView'i yeniden kuruyordu; ses sürüyordu ama
  yeni WebView hiç yerleştirilmiyordu (0x0). Neden: aşağı-çek kabı
  (SwipeRefreshLayout) ilk çocuğunu bir kez kaydedip hep onu ölçüyor; eski
  WebView sökülüp yenisi eklenince yenisi hiç ölçülmüyordu. Ekranın kapalı
  olmasıyla ilgisi yoktu (ekran açıkken kurtarma da siyah bırakıyordu); v1.3 ve
  v1.7'deki "yüzey tekmeleme" bu yüzden çözememişti. Artık WebView kalıcı bir
  ara kapta; kurtarmada yalnız içi değişiyor. Telefonda yeniden üretildi ve
  düzeltmesi doğrulandı.
- **Kurtarmadan sonra sessiz çalma:** YouTube mobil sitesi dokunuşsuz baştan
  yüklenen izleme sayfasında videoyu sessiz başlatıyor (dokunuşla açılan sesli,
  aynı sayfa yenilenince sessiz). Uygulamanın tüm otomatik yenilemeleri
  (renderer kurtarması, takılma/reklam/hata yenilemesi, ağ yeniden denemesi,
  aşağı çek) bu yüzden geceleri sesi kesiyordu. Artık izleme sayfasında video,
  kullanıcı kısmadığı hâlde sessizse ses açılıyor.
- Teşhis: uygulama arka plandan dönünce WebView alanı piksel düzeyinde ölçülür;
  siyahsa günlüğe "SIYAH-TEST" yazılır. Arka planda kalma süresi ve bellek
  kırpmaları da günlükte (YASAM / BELLEK).

## v1.15 — 12 Ekim 2026
- **Ekran kapalıyken 144p:** ekran kapalıyken ya da uygulama arka plandayken
  video en düşük kaliteye iner. Ölçüm: ekran kapalıyken de 360p video saniyede
  ~30 kare çözülüyordu. Ekran açılınca (kilit ekranındayken, kilidi açmadan)
  kullanıcının kalite ayarı birebir geri yazılır; YouTube bu seçimi kalıcı
  sakladığı için özgün tercih ayrıca tutulur ve uygulama 144p'deyken öldürülse
  de sonraki açılışta düzeltilir. Menüden aç/kapa.
- **SponsorBlock:** sponsor, tanıtım ve "abone ol" bölümleri atlanır (yalnız
  "atla" türü). Gizlilik dostu: yalnız sha256 öneki gönderilir; 50 videoluk
  önbellek. Duraklatılmışken ve reklamda atlamaz; her bölüm bir kez. Menüden
  aç/kapa.
- Menü eylem listesine dönüştürüldü; ayarlar kalıcı.

## v1.14 — 12 Ekim 2026
**Uyandırmama, kesintisiz gece ve kontrol.** (Öneriler gerçek gece günlüğüyle
önceliklendirildi; iki tur çok ajanlı kod incelemesinden geçti.)
- **Telefon çalınca video durur**, görüşme bitince kaldığı yerden sürer. İzin
  gerekmez (Android ses modu izlenir). Görüşme sırasında zamanlayıcı dolar ya da
  kulaklık çıkarsa video sürdürülmez. Sınır: telefon sessiz/titreşimdeyken video
  zil sırasında değil, arama cevaplanınca durur.
- **Kulaklık çıkınca / Bluetooth kopunca video durur** (ses hoparlöre geçmez).
- **Sızan reklama anında tepki:** sessize alma/16x artık medya olayları ve
  oynatıcı gözlemcisiyle hemen; önceden ekran kapalıyken 1 sn'ye kadar tam ses
  çalabiliyordu (günlükte 9 gecede 4 sızıntı, hepsi 02-04 arası).
- **Duraklatma artık kalıcı:** zamanlayıcı/kulaklık/telefon/bildirim/kullanıcı
  duraklatması; YouTube autoplay'i, sıradaki video, sayfa yenilemesi ya da video
  motoru kurtarması videoyu kendiliğinden yeniden başlatamaz (ön script yeni
  sayfayı en baştan duraklatılmış açar). Dokunuş ya da Oynat kilidi kaldırır.
- **Kaldığın yerden devam:** kurtarma ve yenilemelerde video baştan değil son
  saniyeden sürer (günlükte 43. dk → 4. dk görülmüştü).
- **Zamanlayıcı:** "Bu video bitince dur" seçeneği; son 60 sn ses yavaşça kısılır;
  5 dk'dan uzun duraklatmada artık silinmez.
- **Bildirim + kilit ekranı:** dokununca uygulama açılır; Oynat/Duraklat, +15 dk,
  Durdur; başlık, kanal, kalan süre. Kulaklık tuşu FireTube'a gelir (MediaSession).
- **İnternet kesintisi:** hata sayfasında kalmaz; 30/60/120/300 sn aralıkla ve
  bağlantı gelince hemen yeniden dener; ağ yokken yenileme yapılmaz.
- **Ekran:** kilitlemeden uyunursa 25 dk dokunulmadığında ekranı açık tutmayı
  bırakır (ses sürer); dokununca/uygulamaya dönünce geri gelir.
- **Kara kutu:** açılışta önceki kapanma nedenleri (ApplicationExitInfo) ve
  WebView sürümü; servis/ön script/kurtarma freni/denetim hataları günlüğe.
- Düzeltmeler: servis başlarken sahte KURTARMA; kurtarmada tam ekran sistem
  çubukları; geri tuşuyla dönülen videonun kilitlenmemesi.

## v1.13 — 12 Ekim 2026
**İnceleme düzeltmeleri.**
- **Uyku zamanlayıcısı artık gerçekten durduruyor:** zamanlayıcının duraklatması
  "sistem duraklatması" sanılıp birkaç saniyede otomatik devam ettiriliyordu.
  Artık kullanıcı duraklatması sayılıyor; medya düğmeleriyle duraklatma da öyle.
- **Derin temizlik her zaman çalışıyor:** yalnız üst düzeyde bilinen alan varsa
  devreye giriyordu; artık yanıtta herhangi bir reklam anahtarı geçiyorsa tüm
  derinlikler temizleniyor (rules.json ve uBlock anahtarları gerçekten etkili).
- **Kurallar ilk sayfaya yetişiyor:** diskteki kurallar açılışta eşzamanlı
  yükleniyor; uzaktan gelen güncellemeler açık sayfaya anında itiliyor.
- **Oturum çerezleri korunuyor:** ana belge yanıtındaki Set-Cookie'ler artık
  kaydediliyor; yönlendirmeler yanlış adres altında sunulmuyor.
- **Güvenlik:** rules.json JSON olarak doğrulanıyor, sayfaya yalnız temiz
  anahtar dizisi gömülüyor; bozuk dosya önbelleğe yazılmıyor. allowBackup kapalı.
- **ABP ayrıştırıcı:** yol içeren ve siteye özgü kurallar artık bütün domaini
  engellemiyor; listeden çıkan domainler tazelemede kalkıyor.
- **Duraklatma sonrası sahte "akış takıldı":** duraklatılmış geçen süre takılma
  sayılıyordu; uzun duraklatmadan sonra devam edince video gereksizce
  dürtülüyordu (telefonda testte bulundu).
- Arama kutusu gibi öğelerin blur olayları artık yutulmuyor; tam ekranda
  yüzey tekmesi yapılmıyor.
- Kod: AdFilter / AppLog / Rules / FilterParser sınıflarına bölündü; birim
  testleri (JUnit + Node) ve Gradle wrapper eklendi.

## v1.12 — 11 Ekim 2026
**uBlock Origin topluluk anahtarlarına abone olundu.** uAssets quick-fixes
listesi (YouTube json-prune kurallarının toplulukça güncellendiği yer)
uygulama tarafından 24 saatte bir çekilir; anahtarlar sayfaya gömülüp derin
temizliğe eklenir. YouTube alan adı değiştirdiğinde uBlock topluluğu günler
içinde listeyi günceller — bizim uygulama kendini otomatik iyileştirir.

## v1.11 — 11 Ekim 2026
**ABP topluluk listeleri entegre edildi.** Uygulama artık Adblock Plus'ın
sürekli güncellenen listelerini doğrudan indiriyor (24 saat önbellek):
turkish-filters+easylist, easyprivacy, fanboy-social/notifications,
distraction-control, abp-filters-anti-cv. ||domain^ kurallarından domain
kümesi çıkarılır; @@ istisnaları uygulanır; video altyapısı domainleri
(googlevideo/youtube/ytimg...) koruma listesiyle asla engellenmez.
Kullanılacak listeler rules.json'dan (filterLists) yapılandırılabilir.

## v1.10 — 11 Ekim 2026
**Kurallar artık oturum içinde de 6 saatte bir tazeleniyor** (açılıştaki
çekime ek olarak). Uzun gece oturumlarında da kural güncellemeleri
kendiliğinden alınır.

## v1.9 — 11 Ekim 2026
**adb ile anında filtre güncelleme.** Kural önceliği sürüm numarasına göre:
adb ile itilen `rules.local.json` ↔ GitHub `rules.json` ↔ önbellek — en
yüksek sürüm kazanır. Yeni `update-filters.bat`: telefon takılıyken tek
komutla kuralları itip uygulamayı yeniden başlatır (`--reset` ile GitHub
kaynağına döner).

## v1.8 — 11 Ekim 2026
**ABP tarzı otomatik güncellenen kurallar (uzaktan kural sistemi).**
Masaüstü reklam engelleyicilerin "hiç sızıntı olmamasının" sırrı günlük
güncellenen liste ekosistemi; uygulamada kurallar APK içine donuk gömülüydü.
Artık: kurallar GitHub'daki rules.json'da tutulur; uygulama her açılışta
çeker (önbellek + yerleşik yedek ile). YouTube format değiştirdiğinde
sadece rules.json güncellenir — APK kurulmadan telefon kendini iyileştirir.
- Ağ desenleri (BLOCK_RE) çalışma anında derlenir
- Derin temizlik anahtarları sayfaya gömülür (window.__FIRE_RULES)

## v1.7 — 11 Ekim 2026
**Siyah ekran kök çözümü (ağır yüzey onarımı).** 5 günlük saha verisi
(1294 nabız ≈ 21 saat dinleme) çözümlemesi: gece MIUI video motorunu
öldürüyor (5 gece / 5 kez), otomatik kurtarma çalışıyor ama ekran KAPALIYKEN
kurulan yeni WebView çizim yüzeyini alamıyordu → uyanınca simsiyah ekran.
Artık ekran açıldığında / uygulamaya dönüşte / kurtarma sonrasında:
- WebView duraklat/destekle (compositor yüzeyi bırak-yeniden iste)
- Görünüm ağacından sök/yeniden tak (Android Surface yeniden oluşur)
- Görünürlük geçişi
Ayrıca renderer ölümünde crash/kill ayrımı günlüğe yazılıyor.

## v1.6 — 6 Ekim 2026
**uBlock seviyesinde derin reklam temizleme** (1-2 reklamın sızmaya devam
etmesi üzerine):
- Derin özyinelemeli temizleme: /youtubei/ yanıtlarının HER derinliğindeki
  reklam-şekilli anahtarlar sökülür (adSlots, adPods, adSegments, adSurvey,
  ssapConfig vb. 19 anahtar) — YouTube alan adları değiştirdiğinde de tutar.
- JSON.parse yaması: fetch dışı yollar (XHR vb.) da kapanır.
- Güvence süpürmesi: YouTube player verisini sonradan yeniden atarsa
  reklam alanları tur içinde tekrar silinir.
- Günlük çözümlemesi: sızmalar /youtubei/v1/player/ad_break uç noktasından
  geliyordu; artık o yanıtlar derinlemesine temizleniyor.

## v1.5 — 2 Ekim 2026
**Pre-injection: masaüstü eklentisi tekniğiyle kökten reklam engelleme.**
Ana HTML belgesi uygulama tarafından indirilip `<head>`'in başına script gömülür;
script YouTube'un kodundan ÖNCE çalışır ve oynatıcıya giden veriden reklam
alanlarını siler (`ytInitialPlayerResponse` setter tuzağı + `/youtubei/v1/player`
fetch sarmalayıcı — uBlock Origin'in json-prune alanları). Oynatıcı reklam
moduna hiç girmez → sıfır kesinti. Sessize-al/16x/seek güvencesi arkada kalır.
Canlı test: 7+ dakika boyunca sıfır reklam olayı (öncesinde 2-6 dk'da bir).

## v1.4 — 2 Ekim 2026
**Reklamları seek ile hızlı geçiş.** Reklam algılanınca indirilmiş verinin
sonuna atlanır (2 sn'de bir ileri). Canlı test: 12+30 saniyelik iki reklam
toplam 8 saniyede geçti.

## v1.3 — 2 Ekim 2026
- **Siyah ekran (WebView yüzey kaybı) düzeltmesi:** uygulama arka plandayken
  ölen çizim yüzeyi, ekran açıldığında/uygulamaya dönüşte/tam ekran çıkışında
  otomatik tekrlelenir (`kickWebViewSurface`). Önceden yalnızca süreç yeniden
  başlatınca düzeliyordu.
- **"Atla" düğmesi freni:** en fazla 2 sn'de bir tıklama (önceki tıklama
  fırtınası oynatıcıyı geriyordu).
- **FireTube adı ve ikonu** (FreeTube ad çakışması nedeniyle).

## v1.2 — 2 Ekim 2026
- **Reklam-medya URL engelleme hatası düzeltmesi:** reklamın video akışına boş
  yanıt döndürmek oynatıcıyı kilitliyordu (simsiyah ekran + sessizlik).
  Engelleme listesi yalnızca izleyici/reklam altyapısına daraltıldı.
- **Döngü freni:** otomatik sayfa yenilemeleri 10 dk'da en fazla 3 kez.
- **Kalıcı teşhis günlüğü:** `files/uyku.log` (nabız + olaylar; logcat silinse
  bile gece olan biten incelenebilir).
- **Autoplay'e saygı:** video bitince uygulama kendi başına sıradaki videoya
  geçmez (YouTube'un autoplay ayarı geçerli).

## v1.1 — 1 Ekim 2026
**Kendi kendine iyileşme:**
- Renderer çökmesi yakalanır, WebView sıfırdan kurulur, video kaldığı yerden devam eder.
- Donuk sayfa bekçisi (durum 2 dk gelmezse kurtarma).
- Akış takılması kurtarma (dürtme → sayfa yenileme).
- İlk oynatışta pil optimizasyonu muafiyeti isteği.

## v1.0 — 27 Eylül 2026
İlk sürüm:
- İki katmanlı reklam engelleme (ağ filtresi + oynatıcı: sessize al, 16x, otomatik atla)
- Ekran kapalıyken/kilitliyken kesintisiz ses (`KeepAliveWebView` + foreground servis)
- Video oynatmada dokunma gerekliliği kaldırıldı; otomatik devam; onay kutuları otomatik onaylanır
- Uyku zamanlayıcı (15-120 dk), aşağı-çek yenileme, tam ekran video, reklam sayacı
- Google girişi (WebView'de UA hilesi ile), MIUI pil dayanıklılığı
