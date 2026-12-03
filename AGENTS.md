Şu an: v1.19.4 telefonda kurulu, push edildi | Son yapılan: 1.19.3 + 1.19.4 commit + push (70d29c1) | Sıradaki: kullanıcı listede sıralamayı kullansın; B5 geçiş sessizliği izleniyor; TV kutusuna 1.19.4 kurulmadı; GitHub Release istenirse

# FireTube — plan

Derleme: `tools/gradle-9.8.0/bin/gradle assembleRelease --offline -q` (ya da `./gradlew assembleRelease`). GRADLE_USER_HOME=Y:\cache\gradle (26 Eki bir kez çevrimiçi dolduruldu)
Testler: `:app:testDebugUnitTest` + `node app/src/test/js/preinject.test.js` + `node app/src/test/js/inject-stall.test.js`
Öneri kaynağı: docs/oneriler.md (A*/B* kodları oradan)

## v1.13 (Faz 1–4) ✅ (ayrıntı: docs/done-phases.md)
İnceleme düzeltmeleri, AdFilter/AppLog/Rules/FilterParser, testler, wrapper; telefonda ve elle doğrulandı; 49f4190 push edildi.

# v1.14 — uyandırmama + kesintisiz gece + kontrol ✅ kodlandı (ayrıntı: docs/done-phases.md)
Faz 5–7 özellikleri + 2 tur inceleme düzeltmeleri; derleme/testler geçti; v1.14 telefonda kurulu.
- [x] 8.2 Kullanıcının elle denemesi: [x] gerçek arama (21:45 günlükte doğrulandı); [x] kulaklık çıkarma (kullanıcı denedi); [x] kilit ekranı kartı düğmeleri görünüyor (kullanıcı); [x] internet kesip açma (21:49 'AG: bağlantı yok' ×2, çalma sürdü); denenmedi (düşük risk): bildirime dokununca açılma, 25 dk ekran bırakma, uzun kesintide hata sayfası yeniden denemesi
- [x] 8.3 Commit + push: faaeb74 (seodoktorum-blip hesabıyla)

# v1.15 — düşük kalite + SponsorBlock ✅ kodlandı (ayrıntı: docs/done-phases.md)
Ekran kapalıyken/arka planda 144p (özgün ayar birebir geri), SponsorBlock (sha256 öneki); 21 JUnit + Node testi; telefonda doğrulandı; v1.15 kurulu.
- [x] Commit + push (seodoktorum-blip hesabıyla)

# v1.16 — siyah ekran + sessiz kurtarma ✅ (ayrıntı: docs/done-phases.md)
Kök neden 1: SwipeRefreshLayout eski WebView'i ölçüyordu (kurtarmada yeni WebView 0x0) → kalıcı kap. Kök neden 2: dokunuşsuz yüklemede YouTube sessiz başlatıyor → ses açma. Telefonda yeniden üretildi + doğrulandı.
- [x] Commit + push (seodoktorum-blip hesabıyla)
- [x] Gerçek gece doğrulandı (13 Eki 04:17 kurtarma: sesli devam, sabah ekran normal). v1.16.1: ekran kısa açılıp kapanınca ölçüm yanlış alarmı düzeltildi
- [x] v1.16.1 commit + push (seodoktorum-blip hesabıyla)

# v1.17 — kurtarma freni, kilitler, MIUI mesajı (13 Eki 2026)
- [x] A9: renderer ölünce fren olsa da ölü WebView hemen yenisiyle değişsin; fren yalnız sayfa yüklemesini geciktirsin
- [x] A10: Wi-Fi kilidi yalnız Android 13 ve altında (14+'da işlevsiz); uyku kilidi 30 dk'da bir yenilensin; README/yorumlar
- [x] A11: menüdeki pil seçeneği MIUI'nin ayrı ayarlarını (Kısıtlama yok, Otomatik başlatma) anlatsın ve ilgili ekranı açsın
- [x] Derleme + telefonda doğrulama + CHANGELOG
- [x] Commit + push (seodoktorum-blip hesabıyla)

# v1.18 — gece sağlamlığı (26 Eki 2026, kaynak: 26 Eki günlük kontrolü)
- [x] 1. Takılma bekçisi: dürtme ilerleme sayılmasın → 150 sn'de yenileme gerçekten olsun (inject.js handleBufferStall). Test: inject-stall.test.js (eski kodla başarısız: 8 dürtme, yenileme yok; yenisiyle 151. sn). Telefonda taklit güvenilmez (hız 0 → YouTube sayfayı kendi yeniledi)
- [x] 2. Ön script: bağlantı hatasında kısa arayla yeniden deneme (A8'in hafif hâli; rewriteHtml → rewriteHtmlOnce, 3 deneme/2 sn/25 sn bütçe)
- [x] 3. Ekran kapalıyken CPU: renderer CPU'sunu ölç (önce/sonra), denetimleri seyrelt
  - [x] Ölçüm (26 Eki, ekran kapalı, 144p, yağmur videosu): renderer %24-26 (CrRendererMain %11,5, Media %6,6), uygulama %43-54 (ana iş parçacığı %14, MediaCodec %7). JS profili: çoğu YouTube (base.js, ytmweb); bizimki küçük pay
  - Neden yüksek: KeepAliveWebView pencereyi hep görünür sayıyor (bilinçli: gizlenince ses durur) → Chromium arka plan iyileştirmelerini (video izi kapatma, zamanlayıcı kısma) yapmıyor. Bu yüzden MIUI öldürmesi tamamen önlenemeyebilir; kurtarma (1, 2) asıl güvence
  - [x] Kod: ekran kapalı/arka planda 300 ms döngü ve görsel temizlik durur (__uykuBackground; Android tiki sürer, servis yoksa 5 sn'de yedek tur)
  - [x] Önce/sonra (aynı oturum, 120 sn): renderer %23,2 → %22,9 (CrRendererMain %12,1 → %10,9). Kazanç ~%1; MIUI öldürmesi önlenemez, kabul edildi
- [x] 4. Servis durunca ve arka plandayken WebView'i dondur (maybeFreezeWeb/unfreezeWeb, günlükte DONDURMA). Telefonda: duraklatılmış+servis açık renderer %5,4/uygulama %12 → donunca ~%0/%0,1; ekran açılınca 'çözüldü', sayfa normal, dokunuşla oynatma çalıştı
- [x] 5. Derleme + testler + telefonda doğrulama + CHANGELOG/README/oneriler(A8 durumu) + sürüm 1.18 (versionCode 19)
- [x] 6. Commit + push: e8786f4 (seodoktorum-blip hesabıyla)

# v1.18.1 — TV kutusu kurulumu (28 Eki 2026)
- [x] X96Q TV kutusu (192.168.8.7:5555, Android 10, armeabi-v7a, WebView 80) kuruldu. Kutu saati 2020'deydi → SSL hatası; kullanıcı otomatik saati açtı
- [x] Giriş sonunda accounts.google.by Chrome'a gidiyor → YouTube TV açılıyordu. Hosts.stayInApp: Google ülke alan adları içeride; HostsTest (3). 1.18.1 (versionCode 20) kutuya kuruldu
- [x] Kullanıcı kutuda girişi yaptı (SAPISID var); telefona 1.18.1 henüz kurulmadı
- [x] Commit + push — v1.19 ile birlikte (b77d1a1)

# v1.19 — Android TV kutusu (28 Eki 2026; X96Q: 4 çekirdek 1,34 GHz, 2 GB, WebView 80, UI_MODE_TYPE_TELEVISION, touchscreen=true bildiriyor)
Bulgular: kumanda tuşları sayfaya gitmiyor (Android odağı 🛡 rozetinde; WebView'in kendi uzamsal gezinmesi touchscreen=true yüzünden kapalı). Koyu tema: WebView 80 prefers-color-scheme vermiyor; PREF çerezine f6=400 eklenince mweb koyu (CDP ile doğrulandı). Yavaşlık: cihaz boşta, darboğaz WebView 80 + zayıf SoC.
- [x] 1. Koyu tema: YtPref.withDarkTheme (f6 |= 0x400; açık tema 0x80000 seçildiyse dokunmaz), açılışta + her onPageFinished; tüm cihazlar; YtPrefTest (3). Kutuda doğrulandı (çerez yokken koyuya geçti)
- [x] 2. TV kipi (UiModeManager TELEVISION, isTv): WebView odak alır (kick sonrası da); JS uzamsal gezinme: kartlar tek durak (TV_CARDS), seçim çerçevesi ayrı kutu (#uyku-odak-kutu; outline video altında kalıyordu), sabit çubuklar yalnız yukarı/aşağıda, gizlenen sabit şerit atlanır, açık menüde gezinme içeride; izleme sayfası CSS tam ekran (html.uyku-tam), Tamam oynat/duraklat, sol/sağ ±10 sn (basılı 30), yukarı süre, aşağı/Geri çıkış, ekran üstü süre göstergesi; Shorts'ta yukarı/aşağı önceki/sonraki; en üstten yukarı → 🛡 rozeti (mavi), MENÜ tuşu menü; medya tuşları; menüye Ara/Abonelikler/Geçmiş; TV'de 25 dk ekran bırakma ve pil izni (boş taslak ekran, video başında duraklat/sürdür yaptırıyordu) kapalı; rozet üst çubukta
- [x] 3. Performans: TV'de CSS animasyonları anlık (boşta %29,3 → %9,4), döngü 1 sn, akış önizlemeleri engelli; tüm cihazlar: HTML gzip + akış (Accept-Encoding identity kaldırıldı, <head> sonrası akarak; HtmlHead + HtmlHeadTest 4): HTML 4,5 → 2,5 sn, DOM 6,0 → 3,4 sn, ilk boyama 11,8 → 6,4 sn; listeler düşük öncelikli iş parçacığında. Oynatma: ~%200 (2/4 çekirdek, YouTube JS + video çizimi), kare kaybı %0,5; video açılışı ilk ~10 sn, sonra ~7 sn (oynatıcı hazırlığı CPU'ya bağlı). WebView güncellemesi Play Store oturumu gerektiriyor (kullanıcıya bırakıldı)
- [x] Shorts: ilk (bağlantıyla açılan) kısa video sessiz başlıyordu → checkAutoMuted Shorts'ta da
- [x] 4. Derleme + testler (JUnit 31, JS 2) + kutuda baştan sona deneme + CHANGELOG/README + sürüm 1.19 (versionCode 21)
- [x] WebView güncellemesi denendi (kullanıcı Play'e giriş yaptı): kurulamıyor — kutudaki WebView 80 üretici anahtarıyla imzalı ("signatures do not match", Play hata 6000); sağlayıcı listesinde yalnız com.google.android.webview var (Beta/Dev yok). Root olmadan güncellenemez
- [x] 5. Telefonda doğrulama (28 Eki): ön script aktif, oturum açık, TV kipi kapalı, koyu tema (f6=40000000 → 40000400, diğer bitler korundu), ana sayfa HTML 2,2 sn / ilk boyama 2,3 sn, izleme sayfası HTML 1,8 sn, video sesli oynadı
- [x] 6. Commit + push: b77d1a1 (seodoktorum-blip hesabıyla)

# v1.19.1 — TV'de kullanım sorunları (30 Eki 2026; kullanıcı: "sürekli app'dan çıkıyor, alt yazı kendiliğinden açılıyor, videodan çıkıp ana sayfaya geliyor")
Bulgular (kutu yeniden başlamış, logcat yok; uyku.log): her kapanış ACILIS + "arka plana geçti" + "SERVIS: durdu" (çökme değil, finish = kök sayfada Geri). Kutuda IR düzenleri: MOUSE, DEL, rakamlar, SUBTITLE tuşları; sunxi-ir.kl 31→C. YouTube kısayolları (c, 0-9) + yapışkan alt yazı tercihi.
- [x] TV Geri: JS önce (tam ekran / açık menünün kapat düğmesi) → goBack → geçmiş yoksa ana sayfa → ana sayfada 2,5 sn içinde iki kez = çıkış (Toast). Kutuda: 4 basış uygulamada kaldı, iki hızlı basış çıktı. Kararlar günlükte (GERI)
- [x] YouTube kısayolları TV'de kapalı: preinject'te YouTube'dan önce kayıtlı keydown kapısı (__uykuTv gömülür), tek karakter + Home/End/F/Subtitle engellenir; yön/Tamam inject tvKey'e (stopImmediatePropagation). Kutuda: C ve 5 etkisiz
- [x] Alt yazı: TV ayarı (tvCaptions, varsayılan kapalı) her videoda uygulanır (isSubtitlesOn/toggleSubtitles, video başına 3 deneme); menü "Alt yazı" + KEYCODE_CAPTIONS. Kutuda (TED iG9CE55wbtY, 64 iz): YouTube'un açması 1 sn'de kapandı, SUBTITLE aç/kapat çalıştı
- [x] Fare kipi: SOURCE_MOUSE olayında uyarı (dakikada bir) + günlük; alışılmadık tuşlar günlüğe (KUMANDA)
- [x] 1.19.1 (versionCode 22) kutuya kuruldu; telefon etkilenmez (hepsi TV'ye bağlı)
- [ ] Kullanıcı TV'de denesin → v1.19.2'de izleniyor
- [x] Commit + push → v1.19.2 ile birlikte (caf48e9)

# v1.19.2 — akışta yalnız videolar + boş sayfa bekçisi (30 Eki 2026)
- [x] hideNonVideo (inject, tüm cihazlar, ön plan döngüsü): gönderi/anket/anket kutusu/oyun/tanıtım bileşenleri üst düzey akış öğesiyle gizlenir; /posts, /community hariç. Kutuda yapay gönderi+anket gizlendi, 4 gerçek öğe kaldı
- [x] Bulgu: 30 Eki ~20:09-20:18 kutuda tam yüklemeler boş kaldı — ytcsi pot_ist'te takılı (PoToken), JS hatası yok, istek engeli yok, setTimeout/rAF çalışıyor; GenerateIT başarılı. Ön scriptsiz de aynı; yeni süreçte (20:21) ve sonrasında yeniden üretilemedi (YouTube 2.20261029.11.00 geçişi). ytAtR denemesi etkisiz → geri alındı
- [x] Açılış bekçisi: 30 sn'de ytm-app metni yoksa son ytcsi adımıyla UYARI + uykuReload. Normal sayfada sessiz
- [x] 1.19.2 (versionCode 23) kutuya kuruldu; testler geçti
- [ ] Kullanıcı TV'de denesin (1.19.1 + 1.19.2); günlükte GERI / KUMANDA / "çizilmedi" satırları izlensin
- [x] Commit + push — 1.19.1 + 1.19.2 birlikte (caf48e9, seodoktorum-blip hesabıyla)

# GitHub açıklamaları (6 Kas 2026)
- [x] README baştan düzenlendi: yeni özellikler (v1.14–v1.19.2), TV bölümü, üç katmanlı reklam anlatımı, mimari tablosu (Hosts, HtmlHead, YtPref, SponsorBlock), İngilizce bölüm eşitlendi. Depo tanımı TV'yi de içeriyor
- [x] Düzeltilen iddialar: WebView güncellemesinin hız etkisi ölçülmedi (kesin ifade kaldırıldı); medya tuşları kutuda denenmedi (README + CHANGELOG'da yazıyor)
- [ ] TV'de medya tuşları denensin (MediaSession yalnız oynat/duraklat karşılıyor; ileri/geri etkinliğe önce gelirse çalışır)
- [x] GitHub Release v1.19.2 yayınlandı (6 Kas, Latest, app-release.apk, etiket bffac49; imza v1.12 ile aynı, indirilen APK sha256 yerelle aynı). Not v1.13–v1.19.2'yi kapsar, TR+EN, test durumu yazılı. v1.13–v1.19.1 için ayrı etiket yok

# v1.19.3 adayları — 26 Kas telefon günlük kontrolü (30 Eki 00:41 → 26 Kas 17:16, 5117 satır; telefon v1.19, WebView 157, Android 16)
Sağlam: çökme/ANR yok; ~38 saat çalma, reklam sızıntısı 0; 38 açılışın 30'unda sayfa 1-6 sn'de hazır (kalan 8: 5'i 20 Kas olayı, 2'si ağ hatasından sonra 15-20 sn, 1'ini kullanıcı 1 sn'de kapattı); 11 MIUI renderer öldürmesinin hepsi 2-4 sn'de kurtarıldı (10'u aynı konumdan sesli devam, 1'i video bittikten sonra); takılma bekçisi 3 kez devreye girdi (hepsi ağ), toparladı.
- [ ] 1. HATA (doğrulandı): uykuReload mandalsız — takılma bekçisi yenileme gelene kadar her turda çağırıyor, tek olay 10 dk/3 freninin 3 hakkını da tüketiyor (30 Eki 01:43:26-27 üç aynı satır; gerçek işlevlerle benzetim 3/3). Sonraki 10 dk'da hiçbir otomatik yenileme yapılamaz
- [ ] 2. Ölü oynatıcı bekçisi yok: /watch'ta video hiç yüklenmemiş (DURAKLADI t=0/0 rs=0, kullanıcı duraklatması değil) kalınca handleStall/autoStart (rs>=2 ister) ve handleBufferStall (duraklıyı atlar) devreye girmiyor. 11 Kas 03:03-03:07 (kullanıcı dönene kadar), 14 Kas 01:31-01:33 (kullanıcı uygulamayı kapattı); ikisi de ağ sorunlu anlar
- [ ] 3. Açılışta belge gelmezse boş koyu ekran, mesaj yok, günlükte iz yok: 20 Kas 04:18-04:21 beş açılış (GitHub kuralları her seferinde 1 sn'de geldi, YouTube belgesi gelmedi; UYARI/AG satırı yok). Telefonun Wi-Fi kaydı: 04:18:30 Wi-Fi kapatıldı, 04:20:13-18 uçak kipi, 04:20:50 Wi-Fi açıldı, doğrulama 04:22 → 04:26 gecikti; 04:35 normal → ağ kaynaklı görünüyor (kesin değil). Yapılacak: belge indirmeye toplam süre sınırı + WebView'e bırakma, "bağlantı bekleniyor" bildirimi, belge isteğinin süresi/sonucu günlüğe, boş belgeye (about:blank) inject yapılmaması (3 'HATA kalite: localStorage' satırı buradan; olası tetikleyici: bekleyen ilk gezinmede aşağı çek-yenile)
- [ ] 4. Ön script yeniden denemesi SocketException'ı kapsamıyor (14 Kas 01:33:18 "Software caused connection abort, 1 deneme"; o sefer WebView'in kendi yüklemesi de başarısız olduğu için sayfa 4 sn sonra ön scriptli açıldı)
- [ ] 5. İncelenecek (canlı deneme gerek; 26 Kas'ta telefon kullanımdaydı): otomatik geçiş sessizliği. Normal ~8 sn (2-14; 26 geçiş); uygulamanın dokunuşsuz yenilemesinden (gece kurtarması) sonra 13-33 sn (19/19 geçiş; hep "kalite → +10 sn kalite → +1 sn ses açıldı"); 16 Kas akşamı 8 geçişte YouTube başlatmadı, autoStart başlattı (31 sn'ye kadar). Süreler nabız konumlarından tahmin (±2 sn)
- [ ] 6. Küçük: video bittikten sonra renderer ölürse kurtarma son ~4 sn'yi sesli yeniden çalıyor (24 Kas 05:42) → bitmişse duraklatılmış açılsın
- [ ] 7. Küçük: SIYAH-TEST yanlış alarmları (koyu temada yüklenen sayfa 24 Kas 18:35; 2 sn içinde arka plana geçince PixelCopy istisnası 23 Kas); "kalite: 144p" oynatıcı boşken 10 sn'de bir yazılıyor; ekran kısa açılınca kalite gidip geliyor (122 dönüşün 89'u 10 sn içinde geri alındı; etkisi ölçülmedi)
Ham günlük + çözümleme betikleri: Y:\tmp\firetube-log-1126, Y:\tmp\firetube-scripts-1126

# v1.19.3 — plan (26 Kas 2026; "B" = yukarıdaki bulgu numarası). Her mantık değişikliği önce başarısız testle
Faz 1 — sayfa tarafı (inject.js; testler: app/src/test/js, tam betiği sahte sayfada çalıştıran harness)
- [x] 1.1 uykuReload mandalı: tek olay = tek hak/tek satır/tek yönlendirme; "sınır doldu" satırı dakikada bir; ağ yokken tek dinleyici; yönlendirme gerçekleşmezse mandal 3 dk'da kalkar (B1). Test: inject-reload.test.js (eski kodla 9 satır / 3 hak)
- [x] 1.2 Ölü oynatıcı bekçisi (handleDeadPlayer): /watch'ta video yüklenmemiş + kullanıcı duraklatması yok → 8 ve 20 sn'de oynat komutu, 60 sn'de yenileme (video başına en çok 2; son dokunuş < 30 sn ise bekle) (B2). Test: inject-dead.test.js
- [x] 1.3 Yenilemede süre bilinmiyorsa son içerik konumundan devam; başka videonun konumu taşınmaz (B2)
- [x] 1.4 Boş belgede (about:blank / hata sayfası) betik kurulmaz, tek satır yazar (B3). Test: inject-misc.test.js
- [x] 1.5 "kalite: 144p" satırı video başına bir kez (B7)
- [x] 1.6 (ek) Teşhis satırı: otomatik geçişte sıradaki videonun kaç sn sonra başladığı ("geçiş: … sn") — B5 için gerçek veri
Yeni test altyapısı: app/src/test/js/harness.js — inject.js'in tamamını sahte sayfada (vm) çalıştırır; saat/video/oynatıcı/olaylar testten yönetilir
Faz 2 — Android tarafı (saf mantık JUnit ile; WebView yapıştırması cihazda doğrulanır)
- [x] 2.1 Belge indirme: FetchPolicy (yeniden denenecek hata sınıfları; zaman aşımı/sertifika hariç) + Bounded (toplam 12 sn, süre dolunca bağlantı kapatılır → WebView'e bırakılır); DNS/bağlantı/yanıt aşaması + süre + HTTP kodu günlüğe (B3, B4). JUnit: FetchPolicyTest 7, BoundedTest 4
- [x] 2.2 Belge gecikince: 3 sn yenileme halkası, 6 sn rozet "⏳ bağlanıyor…" + Toast + günlük, 45 sn'de yeniden deneme (en çok 12); onReceivedHttpError 5xx/429 → yeniden dene; belge gelince docArrived (ön script + inject) / doUpdateVisitedHistory kaldırır (B3)
- [x] 2.3 Bitmiş videoda kurtarma (Recovery.openPaused ≥40 sn): sayfa t= olmadan, duraklatılmış ("video bitti") açılır (B6). JUnit: RecoveryTest 3
- [x] 2.4 Kalite (QualityMode): kilit ekranında özgüne dönüş 10 sn bekler; uygulama önde ise hemen (B7). JUnit: QualityModeTest 9
- [x] 2.5 SIYAH-TEST: siyahsa 6 sn sonra ikinci ölçüm, yalnız ikisi de siyahsa yazılır; yüzey yok istisnası sessiz (B7)
- [x] 2.6 (kullanıcı, 26 Kas) Oynatma listesinde yukarı kaydırma sayfayı yeniliyordu (SwipeRefresh yalnız belge kaydırmasına bakıyor). inject touchstart'ta parmağın altındaki iç kayan alanın durumunu bildirir (touchScroll 0/1/2); 2 ise yenileme hareketi bırakılır. Test: inject-scroll.test.js. Kullanıcı denemesi bekleniyor
Faz 3 — sürüm
- [x] 3.1 Testler: JUnit 54, JS 6 dosya geçti; derleme; 1.19.3 (versionCode 24), imza v1.12 ile aynı; CHANGELOG/README
- [x] 3.2 Emülatörde (firetube_test AVD, Y:\android\avd; WebView 133): normal açılışta bildirim yok, gsm hızında 6 sn'de "bekleniyor" + IPv6 bağlantı zaman aşımı günlüğe yazıldı. Telefonda: açılış normal, ön script aktif, video dışı gizleme gerçek gönderiyle çalıştı; yanıtsız belge (m.youtube.com:81): 6 sn rozet+halka, 12 sn UYARI (aşama: bağlantı), 45 sn'de yeniden deneme ×2, normale dönünce "0.3 sn sonra geldi" + "yeniden yüklendi"
- Denenmedi (cihazda üretilemedi): ölü oynatıcı bekçisi ve bitmiş videoda kurtarma (yalnız birim/JS testleri)
Faz 4 — geçiş sessizliği (B5): 1.19.3 "geçiş: … sn" satırı yazıyor → bir gecelik günlükten sonra karar

# v1.19.4 — oynatma listesinde sıralama (3 Ara 2026; kullanıcı: "videoların yerini değiştiremiyorum, ekleyemiyorum, silemiyorum")
- [x] Telefonda incelendi: liste sayfasında satırın ⋮ menüsünden ekleme ("Oynatma listesine kaydet") ve silme ("… listesinden kaldır") ÇALIŞIYOR (gerçek dokunuşla denendi, geri alındı; edit_playlist 200). İzleme sayfasındaki liste panelinde mweb hiç öğe menüsü sunmuyor. Sıralama mweb'de yok (ytInitialData'da taşıma eylemi yok)
- [x] inject: plMenu (⋮ menüsüne YouTube'un kendi öğesinden kopyalanan 4 seçenek, simgesiz; menü yüksekliği büyütülür), plFetchRows (browse VL<liste>, devam sayfaları), plPlan (ACTION_MOVE_VIDEO_BEFORE/AFTER), ytApi (SAPISIDHASH/1P/3P + _u + X-Goog-PageId: sayfanın kendi istek biçimi; yalnız 403 veren sade biçim yetmedi), başarıda yenile + kaydırma konumu; Bridge.toast. Test: inject-playlist.test.js
- [x] 1.19.4 (versionCode 25) telefonda: "now" listesinde geçici videoyla "En alta taşı" gerçek dokunuşla çalıştı; listeler eski hâline getirildi ("gece"ye dokunulmadı)
- [x] Commit + push: 70d29c1 (1.19.3 + 1.19.4 birlikte, seodoktorum-blip hesabıyla)
- Denenmedi: 100'den uzun liste (devam sayfaları), TV kumandasıyla menü, sıralama "Manuel" dışındayken
- 1.19.3 haftası günlüğü (26 Kas → 3 Ara, 2068 satır): UYARI/HATA/AG 0; 8 renderer öldürmesi hepsi kaldığı yerden; "video yüklenmedi — oynat komutu" 6 kez (hepsi kurtarmadan sonraki geçişlerde, yenilemeye gerek kalmadı); geçiş süreleri 2,2,3,6,9,9,10,10,10,16,17 sn (2'si sessiz)

## Açık işler
- [ ] `./gradlew` ilk çalıştırmada Gradle 9.8.0 dağıtımını indirir (yerelde denenmedi)
- Bilinçli bırakılan: release `debuggable=true` (run-as günlük + update-filters.bat için)
- Kalan öneri (docs/oneriler.md): A8 — günlükte 'ön script eklenemedi' görülürse. (A4 duraklatma kilidiyle büyük ölçüde çözüldü; A9/A10/A11/B4/B7 yapıldı)
- Günlük kontrolü 15 Eki (13 Eki 09:37 → 15 Eki 10:08, 803 satır): HATA/UYARI/SIYAH-TEST 0, reklam sızıntısı 0, AG 0. 1 renderer ölümü (15 Eki 02:38, video bittikten 10 sn sonra) → kurtarma doğru. Kapanmalar: çoğu SwipeUpClean (kullanıcı), 1 DUSUK_BELLEK (arka planda), WebView 153→155 güncellemesi. Gece autoplay'de YouTube her yeni videoyu sessiz+duraklatılmış başlatıyor; checkAutoMuted + autoStart her seferinde düzeltti (00:44–01:25 kesintisiz). Kulaklık çıkınca duraklatma çalıştı (01:25).
- Günlük kontrolü 26 Eki (15 Eki 10:08 → 26 Eki 12:05, 2252 satır, telefona kablosuz adb 192.168.8.2): HATA/SIYAH 0; telefon (21 Eki) ve kulaklık duraklatması doğru. Bulunan sorunlar (v1.18 adayları):
  - [x] (v1.18 madde 1) Takılma bekçisi kendi dürtmesini ilerleme sanıyor: `currentTime = pos + 0.25` > 0,2 eşiği → sayaç sıfırlanıyor, 150 sn yenilemesine hiç varılmıyor. 24 Eki 04:04–05:02 58 dk sessizlik (reklamdan sonra sıradaki video rs=0, süre 0). Düzeltme: dürtmeden sonra lastPos = yeni konum
  - [x] (v1.18 madde 2) A8 tetiklendi: 24 Eki 03:02 kurtarmada DNS çözülemedi (UnknownHost, 12 sn) → ön scriptsiz sayfa → 04:02 reklam → yukarıdaki takılma. WebView 2 sn sonra sayfayı açabildi → önce basit çözüm: bağlantı hatasında birkaç sn arayla 2-3 yeniden deneme
  - [x] (v1.18 madde 3: ölçüldü, önlenemiyor, kabul edildi) MIUI `ScreenOffCPUCheckKill` (ekran kapalı 10 dk'da ~%7 CPU, sınır %2) her gece ~40-50 dk sonra renderer'ı öldürüyor (9 gecenin 8'i; 15 Eki 02:38 da buymuş). Uygulama pil muafiyetinde (deviceidle user whitelist, RUN_ANY_IN_BACKGROUND allow) ama bu denetim muafiyete bakmıyor. Kurtarma her seferinde 2-6 sn'de sesli devam etti. Ekran kapalıyken renderer CPU'su ölçülüp saniyelik kontroller seyreltilebilir
  - [x] (v1.18 madde 4) Küçük: duraklatılmış/biten sayfa arka planda CPU yakıyor → 23 Eki 2 kez EXCESSIVE CPU ile kapatıldı (5 dk'da %12). Servis durunca ve arka plandaysa WebView dondurulabilir
  - Not: ana sayfada önizlemeler duraklayınca "kullanıcı duraklattı" günlük gürültüsü (145 satır), zararsız
