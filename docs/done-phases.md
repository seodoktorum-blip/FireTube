# Biten fazlar (arşiv)

## Faz 1 — Kritik mantık hataları (12 Eki 2026)
- [x] 1.1 Uyku zamanlayıcı duraklatması 3 sn içinde geri alınıyordu (autoStart/handleStall "sistem duraklatması" sanıyordu).
  - inject.js: `window.__uykuPause()` → userPause=true + pause; reklam sırasında da userPause'a saygı.
  - PlaybackService: zamanlayıcı bitince `__uykuPause` çağırır.
  - preinject.js: mediaSession pause/stop işleyicileri sarılır → `__uykuUserPauseAt`; inject.js bunu kullanıcı duraklatması sayar.
- [x] 1.2 deepPrune `hasAds` üst-düzey kapısına takılıyordu → artık metinde herhangi bir AD_KEY geçiyorsa (KEY_RE ön eleme) derin temizlik; fetch + JSON.parse + ytInitialPlayerResponse aynı `prune()`'u kullanır. Derinlik 7→10. `playerAds` anahtarı eklendi (rules.json v3).
  - Node ile sahte sayfa testinde doğrulandı (iç içe anahtar, setter, JSON.parse, canlı anahtar güncelleme, mediaSession).
- [x] 1.3 Soğuk açılışta kurallar ilk sayfaya yetişmiyordu → `applyStoredRules()` onCreate'te eşzamanlı (yerel+önbellek kurallar, `ubo-keys.json`); uzak kurallar/uBO anahtarları gelince `pushKeysToPage()` → `window.__fireSetKeys`.
- [x] 1.4 rewriteHtml: Set-Cookie'ler CookieManager'a yazılır; yönlendirme izlenmez, 3xx → `location.replace` belgesi (10 sn/6 yönlendirme freni).
- (2.1 de burada yapıldı) Yeni `Rules.java`: org.json ile ayrıştırma/doğrulama; geçersiz uzak dosya önbelleğe yazılmaz; sayfaya yalnız doğrulanmış anahtar dizisi gömülür; sürüm seçimi önbelleği de karşılaştırır (3.1).

## Faz 2 — Güvenlik ve sağlamlık (12 Eki 2026)
- [x] 2.1 Uzak kurallar org.json ile doğrulanır (Rules.java, Faz 1.3 ile birlikte).
- [x] 2.2 inject.js görünürlük taklidi yalnız `e.target === window/document` olan blur/visibilitychange/pagehide'ı yutar; input blur'ları serbest.
- [x] 2.3 `kickWebViewSurface` tam ekranda (customView != null) hiçbir şey yapmaz; tam ekran çıkışında zaten çağrılıyor.
- [x] 2.4 Köprü `log` mesajı 300 karakterle sınırlı; manifest `allowBackup=false`. Release `debuggable` bilinçli olarak kaldı (run-as ile günlük + update-filters.bat buna bağlı).
- [x] 2.5 uBO quick-fixes: `!` yorum satırları atlanır; yalnız reklam-şekilli anahtarlar (`AD_SHAPED_KEY`) alınır. Gerçek listede görülen `legacyImportant` (uBO seçeneği) artık anahtar sayılmıyor.

## Faz 3 — Küçük düzeltmeler (12 Eki 2026)
- [x] 3.1 Sürüm seçimi önbelleği de karşılaştırır, günlükte gerçek sürüm (`Rules.best`).
- [x] 3.2 Filtre kümeleri her tazelemede sıfırdan kurulur (hiç liste yoksa eskisi korunur); önbellek adı URL özetinden (`FilterParser.cacheName`); listeden çıkan eski dosyalar silinir; indirme önce `.tmp`'ye yapılıp yerine taşınır, başarısız indirmede bayat önbellek kullanılır.
- [x] 3.3 Yeni `FilterParser.java` (Android'siz): yol/joker içeren kurallar (`||x.com/ads/`) ve `domain=`, `popup`, `~third-party` vb. seçenekli kurallar alınmaz; kozmetik satırlar atlanır; güvenli sonek denetimi `equals || endsWith("."+safe)`.
  - Gerçek listelerle denendi: easyprivacy + turkish-filters+easylist → 93.858 domain, 153 istisna; doubleclick/google-analytics engelli, googlevideo/ytimg serbest; uBO → [adPlacements, playerAds, adSlots].
- [x] 3.4 Menüdeki yedek sürüm adı "1.5" → "?".
- [x] 3.5 README mimari tablosu: Rules, FilterParser, preinject.js, rules.json eklendi.

## Faz 4 — Kod kalitesi (12 Eki 2026)
- [x] 4.1 MainActivity 961→671 satır: `AdFilter` (kurallar/listeler/uBO, `shouldBlock`, `bootScript`, `setKeysScript`), `AppLog` (kalıcı günlük; PlaybackService doğrudan kullanır), `Rules`, `FilterParser`. uBO indirmesi başarısızsa bayat önbellek kullanılır.
- [x] 4.2 Birim testleri: `FilterParserTest` (12), `RulesTest` (5) — `./gradlew :app:testDebugUnitTest` (AGP 9'da release unit test görevi yok). `app/src/test/js/preinject.test.js` (Node). Test bağımlılıkları: junit 4.13.2, org.json 20240303.
- [x] 4.3 Gradle wrapper 9.8.0 (`gradlew`, `gradlew.bat`, `gradle/wrapper/`). README kurulum/test komutları güncellendi.
- Sürüm v1.13 (versionCode 13), CHANGELOG girdisi eklendi.

## Telefonda doğrulama (12 Eki 2026, Xiaomi 2406APNFAG, Android 16)
DevTools (adb forward → webview_devtools_remote_<pid>) ile sayfada JS çalıştırılarak:
- Soğuk açılış: ilk sayfa "anahtarlar: 20 (uzak=19, uBlock=3)"; ilk açılışta uBO anahtarları sayfaya canlı itildi.
- Zamanlayıcı: kontrol testi — düz `video.pause()` 2 sn içinde otomatik devam ediyordu (eski hata); `__uykuPause()` sonrası 90 sn DURAKLADI [KULLANICI-DURDURDU] kaldı; play ile normal devam.
- Blur: input blur'u ulaşıyor, window blur yutuluyor, document.hidden=false.
- Ekran kapalı 40 sn: çalmaya devam etti.
- Testte bulunan ek hata düzeltildi: handleBufferStall duraklatılmış süreyi takılma sayıyordu (devamda sahte "akış takıldı — dürtülüyor"); 55 sn duraklat→devam ile doğrulandı.

## v1.14 — Faz 5–8 (12 Eki 2026)
Kaynak: docs/oneriler.md (A*/B*), gerçek v1.12 günlüğüyle önceliklendirildi.
- Faz 5: A2 reklama anında tepki (medya olayları + MutationObserver + ratechange/volumechange); B1 kulaklık çıkınca duraklat (AUDIO_BECOMING_NOISY); YENİ telefon çalınca duraklat/bitince sürdür (AudioManager mod dinleyicisi, API<31 yoklama); A3 zamanlayıcı servis durunca silinmez; A1 servis başlarken lastStatusAt.
- Faz 6: B6 kurtarma/yenilemede t= ile kaldığı saniye; A7 onReceivedError geri çekilmeli yeniden deneme + NetworkCallback + setNetworkAvailable; A6 günlük (ApplicationExitInfo, WebView sürümü, servis/ön script/fren/tick hataları, inject.js ayrı try'lar); A5 25 dk dokunulmazsa ekranı açık tutmayı bırak.
- Faz 7: B3 "bu video bitince dur"; B5 son 60 sn ses kısma; B2 bildirim (aç, Oynat/Duraklat, +15 dk, Durdur, başlık/kanal/kalan süre) + MediaSession (CustomAction ile Android 13+ medya kartı).
- Faz 8.1 inceleme: 1. tur 22 doğrulanmış bulgu (kök neden: duraklatma niyeti kalıcı değildi) → duraklatma kilidi modeli: JS userPause+holdPause+pauseOwner, Java holdPaused, ön script __uykuHoldBoot, cancelCallResume/callSeq, STOP yarışı, playing eşitleme, ekran bırakma düzeltmeleri, reklamda duraklatma koruması, lastContent, applyBootStart, kanal adı aria-label. 2. tur 5 bulgu: önyükleme devralma + isHold köprüsü, callCancelled koşulsuz, kendi pause'umuzu kullanıcı saymama, __uykuWake (geri tuşu), durum sorgusuyla hold kendini düzeltme.
- Telefonda doğrulama sırasında bulunan: onPageFinished SPA geri gezinmede de geliyor → yedek duraklatma belge başına bir kez (__uykuHoldChecked); kilitli sayfada t= başlangıcının ilk oynatmada uygulanması.
- Telefonda doğrulandı (Android 16): kara kutu CIKIS satırları; medya tuşu → MediaSession; çökmede t= ile devam; ses kısma; video sonu; bildirim yapısı/kanal adı; duraklatılmışken çökme → duraklatılmış kalır + devamda doğru saniye; gerçek dokunuşla iki video + kilitliyken geri tuşu → önceki video çalar.
- Not: DevTools'tan programatik tıklamalarla oluşan geçmiş kayıtları Chromium'da "kullanıcı etkileşimsiz" sayılıp geri tuşunda atlanır — test ederken gerçek dokunuş (adb input tap) kullan.
- Kullanıcı elle denemeleri (12 Eki 21:45–21:50): arama → durdu/6 sn sonra sürdü (mod=1 zil=2); kulaklık → MediaSession + NOISY ikisi de duraklattı; HyperOS kilit ekranı kartında +15 dk/Durdur görünür ve çalışır; uçak modu → kopma algılandı, çalma sürdü.

## v1.15 — Faz 9–11 (12 Eki 2026)
- 9.1 Ölçüm (telefon): #movie_player kalite API'si mweb'de var (hd1080…tiny, auto); ekran kapalıyken kareler çözülüyor (20 sn'de 609 kare); tiny'ye geçiş ses kesmeden; seçim localStorage yt-player-quality'ye KALICI yazılıyor (quality:144 / 0=auto); auto'ya dönüş ~25-30 sn (aynı noktaya sarma tamponu boşaltmıyor).
- 9.2 inject.js applyLowQuality/restoreQuality (__uykuQualPrev'de özgün değer, birebir geri yazma, 10 sn istek freni); MainActivity.updateQualityMode: düşük = ayar açık && (!ekran açık || (arka plan && kilit yok)); onStart/onStop/tick/onPageFinished.
- 10 SponsorBlock.java (sha256 öneki, sponsor/selfpromo/interaction, actionType skip, ≥1 sn, sıralı, LRU 50) + 4 JUnit; inject.js checkSponsor (vid değişince onVideo köprüsü, __uykuSegments, segment başına bir kez, userPause/adActive iken yok); menü aç/kapa (SharedPreferences "firetube").
- Telefonda doğrulandı: _2i-dhRl9wo 75–99 sn sponsor → "24 sn atlandı (1:15)"; ekran kapalı → 144p, ses sürdü; ekran açık (kilitli) → özgün ayar birebir geri; 144p'deyken zorla durdurma → açılışta ana sayfada bile düzeltildi.
- Not: SponsorBlock'un Türkçe içerikte kapsamı düşük (ana sayfadaki 6 videonun hiçbirinde bölüm yoktu); veritabanında kaldırılmış eski videolar da var.

## v1.16 — siyah ekran hata ayıklaması (12 Eki 2026, systematic-debugging)
- Belirti (kullanıcı): ekran kapatılıp ~30 dk sonra açılınca çoğu zaman siyah ekran (eski sürümlerden beri; v1.3/v1.7 düzeltmeleri çözmemiş).
- Teşhis eklendi: onStart/onStop (YASAM), onTrimMemory (BELLEK), PixelCopy ile WebView alanında parlak piksel oranı (SIYAH-TEST; YouTube koyu tema → ölçüt parlak piksel, eşik %0,2).
- Deneme 1 (30 dk ekran kapalı, renderer ölmedi): yeniden üretilemedi — normal.
- Hipotez 1 (ekran kapalıyken renderer ölümü → kurtarma): CDP Page.crash ile YENİDEN ÜRETİLDİ — ses sürüyor, WebView 0x0, ekran siyah. Ekran AÇIKKEN kurtarma da 0x0 → ekranla ilgisiz.
- Kök neden: androidx SwipeRefreshLayout.ensureTarget() mTarget'ı bir kez kaydeder, removeView'da sıfırlamaz → kaldırılmış eski WebView ölçülür/yerleştirilir, yeni WebView hiç ölçülmez. Düzeltme: kalıcı FrameLayout kabı (webBox); doğrulandı (ekran açık/kapalı kurtarma → 375x745, görüntü normal).
- Yan bulgu (görüntüde "sesi aç" simgesi): dokunuşsuz tam yüklemede YouTube mweb videoyu sessiz başlatıyor (dokunuşla SPA: muted=false; location.reload: muted=true). Programatik p.unMute() dokunuşsuz çalışıyor. inject.js checkAutoMuted: /watch, reklam değil, kullanıcı kısmamış (son 3 sn dokunuşla volumechange→muted), çalıyor → unMute. Doğrulandı: yükleme, yenileme, çökme kurtarması, aşağı çek.
- Gerçek gece verisi: v1.12 günlüğündeki 7 renderer ölümünün her biri bu iki hatayı tetikliyordu (siyah ekran + büyük olasılıkla sessiz devam).
- Gece doğrulaması (13 Eki): 03:29 başlangıç, 03:31 ekran kapalı → 144p; 03:47 ekran 6 sn açıldı (yanlış alarm: SIYAH-TEST +15 sn "Window doesn't have a backing surface" → v1.16.1'de arka plandayken ölçüm atlanır); 04:17 RENDERER öldü (crash=false, öncelik=2) → kurtarma t=1798s → "sessiz başlamıştı — ses açıldı" → 3505. sn'ye kadar çaldı; 04:33 takılma dürtmeyle düzeldi; 04:47 video bitti, 04:52 servis durdu; 09:23 açılış (336 dk sonra) → SIYAH-TEST yok (normal).

## v1.17 — A9, A10, A11 (13 Eki 2026)
- A9: rebuildWebView(reason, dead). dead=true → fren içinde de ölü WebView hemen değişir, loadUrl kalan süre kadar ertelenir (pendingUrl/loadPending; fren yükleme anından sayılır); dead=false → eskisi gibi atlanır. createWebView'de koyu arka plan. Telefonda: 2 çökme 22 sn arayla → "ölü görünüm değiştirildi, sayfa 98 sn sonra yüklenecek" → 98 sn sonra yüklendi, ses açıldı; bekleme ekranı koyu.
- A10: wifi lock yalnız SDK<34 (34+'da WIFI_MODE_FULL_HIGH_PERF işlevsiz); wake lock tikte 1800'de bir yeniden acquire(10 sa). Telefonda: PARTIAL_WAKE_LOCK 'UykuTube:play' tutuluyor, 'UykuTube:wifi' yok. README güncellendi.
- A11: muafiyet açıksa Xiaomi/HyperOS için açıklama + "Pil tasarrufu" (APPLICATION_DETAILS_SETTINGS → MIUI ApplicationsDetailsActivity) ve "Otomatik başlatma" (com.miui.securitycenter AutoStartManagementActivity) düğmeleri; telefonda (HyperOS 3.0) ikisi de doğru ekranı açtı.
- Not: menü uzadı, son öğe (pil) için kaydırma gerekiyor.

## AGENTS.md'den taşınanlar (10 Ara 2026): v1.17 → v1.19.4, günlük kontrolleri
Başlıklar ve maddeler AGENTS.md'deki hâliyle, değiştirilmeden.

### v1.17 — kurtarma freni, kilitler, MIUI mesajı (13 Eki 2026)
- [x] A9: renderer ölünce fren olsa da ölü WebView hemen yenisiyle değişsin; fren yalnız sayfa yüklemesini geciktirsin
- [x] A10: Wi-Fi kilidi yalnız Android 13 ve altında (14+'da işlevsiz); uyku kilidi 30 dk'da bir yenilensin; README/yorumlar
- [x] A11: menüdeki pil seçeneği MIUI'nin ayrı ayarlarını (Kısıtlama yok, Otomatik başlatma) anlatsın ve ilgili ekranı açsın
- [x] Derleme + telefonda doğrulama + CHANGELOG
- [x] Commit + push (seodoktorum-blip hesabıyla)

### v1.18 — gece sağlamlığı (26 Eki 2026, kaynak: 26 Eki günlük kontrolü)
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

### v1.18.1 — TV kutusu kurulumu (28 Eki 2026)
- [x] X96Q TV kutusu (192.168.8.7:5555, Android 10, armeabi-v7a, WebView 80) kuruldu. Kutu saati 2020'deydi → SSL hatası; kullanıcı otomatik saati açtı
- [x] Giriş sonunda accounts.google.by Chrome'a gidiyor → YouTube TV açılıyordu. Hosts.stayInApp: Google ülke alan adları içeride; HostsTest (3). 1.18.1 (versionCode 20) kutuya kuruldu
- [x] Kullanıcı kutuda girişi yaptı (SAPISID var); telefona 1.18.1 henüz kurulmadı
- [x] Commit + push — v1.19 ile birlikte (b77d1a1)

### v1.19 — Android TV kutusu (28 Eki 2026; X96Q: 4 çekirdek 1,34 GHz, 2 GB, WebView 80, UI_MODE_TYPE_TELEVISION, touchscreen=true bildiriyor)
Bulgular: kumanda tuşları sayfaya gitmiyor (Android odağı 🛡 rozetinde; WebView'in kendi uzamsal gezinmesi touchscreen=true yüzünden kapalı). Koyu tema: WebView 80 prefers-color-scheme vermiyor; PREF çerezine f6=400 eklenince mweb koyu (CDP ile doğrulandı). Yavaşlık: cihaz boşta, darboğaz WebView 80 + zayıf SoC.
- [x] 1. Koyu tema: YtPref.withDarkTheme (f6 |= 0x400; açık tema 0x80000 seçildiyse dokunmaz), açılışta + her onPageFinished; tüm cihazlar; YtPrefTest (3). Kutuda doğrulandı (çerez yokken koyuya geçti)
- [x] 2. TV kipi (UiModeManager TELEVISION, isTv): WebView odak alır (kick sonrası da); JS uzamsal gezinme: kartlar tek durak (TV_CARDS), seçim çerçevesi ayrı kutu (#uyku-odak-kutu; outline video altında kalıyordu), sabit çubuklar yalnız yukarı/aşağıda, gizlenen sabit şerit atlanır, açık menüde gezinme içeride; izleme sayfası CSS tam ekran (html.uyku-tam), Tamam oynat/duraklat, sol/sağ ±10 sn (basılı 30), yukarı süre, aşağı/Geri çıkış, ekran üstü süre göstergesi; Shorts'ta yukarı/aşağı önceki/sonraki; en üstten yukarı → 🛡 rozeti (mavi), MENÜ tuşu menü; medya tuşları; menüye Ara/Abonelikler/Geçmiş; TV'de 25 dk ekran bırakma ve pil izni (boş taslak ekran, video başında duraklat/sürdür yaptırıyordu) kapalı; rozet üst çubukta
- [x] 3. Performans: TV'de CSS animasyonları anlık (boşta %29,3 → %9,4), döngü 1 sn, akış önizlemeleri engelli; tüm cihazlar: HTML gzip + akış (Accept-Encoding identity kaldırıldı, <head> sonrası akarak; HtmlHead + HtmlHeadTest 4): HTML 4,5 → 2,5 sn, DOM 6,0 → 3,4 sn, ilk boyama 11,8 → 6,4 sn; listeler düşük öncelikli iş parçacığında. Oynatma: ~%200 (2/4 çekirdek, YouTube JS + video çizimi), kare kaybı %0,5; video açılışı ilk ~10 sn, sonra ~7 sn (oynatıcı hazırlığı CPU'ya bağlı). WebView güncellemesi Play Store oturumu gerektiriyor (kullanıcıya bırakıldı)
- [x] Shorts: ilk (bağlantıyla açılan) kısa video sessiz başlıyordu → checkAutoMuted Shorts'ta da
- [x] 4. Derleme + testler (JUnit 31, JS 2) + kutuda baştan sona deneme + CHANGELOG/README + sürüm 1.19 (versionCode 21)
- [x] WebView güncellemesi denendi (kullanıcı Play'e giriş yaptı): kurulamıyor — kutudaki WebView 80 üretici anahtarıyla imzalı ("signatures do not match", Play hata 6000); sağlayıcı listesinde yalnız com.google.android.webview var (Beta/Dev yok). Root olmadan güncellenemez
- [x] 5. Telefonda doğrulama (28 Eki): ön script aktif, oturum açık, TV kipi kapalı, koyu tema (f6=40000000 → 40000400, diğer bitler korundu), ana sayfa HTML 2,2 sn / ilk boyama 2,3 sn, izleme sayfası HTML 1,8 sn, video sesli oynadı
- [x] 6. Commit + push: b77d1a1 (seodoktorum-blip hesabıyla)

### v1.19.1 — TV'de kullanım sorunları (30 Eki 2026; kullanıcı: "sürekli app'dan çıkıyor, alt yazı kendiliğinden açılıyor, videodan çıkıp ana sayfaya geliyor")
Bulgular (kutu yeniden başlamış, logcat yok; uyku.log): her kapanış ACILIS + "arka plana geçti" + "SERVIS: durdu" (çökme değil, finish = kök sayfada Geri). Kutuda IR düzenleri: MOUSE, DEL, rakamlar, SUBTITLE tuşları; sunxi-ir.kl 31→C. YouTube kısayolları (c, 0-9) + yapışkan alt yazı tercihi.
- [x] TV Geri: JS önce (tam ekran / açık menünün kapat düğmesi) → goBack → geçmiş yoksa ana sayfa → ana sayfada 2,5 sn içinde iki kez = çıkış (Toast). Kutuda: 4 basış uygulamada kaldı, iki hızlı basış çıktı. Kararlar günlükte (GERI)
- [x] YouTube kısayolları TV'de kapalı: preinject'te YouTube'dan önce kayıtlı keydown kapısı (__uykuTv gömülür), tek karakter + Home/End/F/Subtitle engellenir; yön/Tamam inject tvKey'e (stopImmediatePropagation). Kutuda: C ve 5 etkisiz
- [x] Alt yazı: TV ayarı (tvCaptions, varsayılan kapalı) her videoda uygulanır (isSubtitlesOn/toggleSubtitles, video başına 3 deneme); menü "Alt yazı" + KEYCODE_CAPTIONS. Kutuda (TED iG9CE55wbtY, 64 iz): YouTube'un açması 1 sn'de kapandı, SUBTITLE aç/kapat çalıştı
- [x] Fare kipi: SOURCE_MOUSE olayında uyarı (dakikada bir) + günlük; alışılmadık tuşlar günlüğe (KUMANDA)
- [x] 1.19.1 (versionCode 22) kutuya kuruldu; telefon etkilenmez (hepsi TV'ye bağlı)
- [ ] Kullanıcı TV'de denesin → v1.19.2'de izleniyor
- [x] Commit + push → v1.19.2 ile birlikte (caf48e9)

### v1.19.2 — akışta yalnız videolar + boş sayfa bekçisi (30 Eki 2026)
- [x] hideNonVideo (inject, tüm cihazlar, ön plan döngüsü): gönderi/anket/anket kutusu/oyun/tanıtım bileşenleri üst düzey akış öğesiyle gizlenir; /posts, /community hariç. Kutuda yapay gönderi+anket gizlendi, 4 gerçek öğe kaldı
- [x] Bulgu: 30 Eki ~20:09-20:18 kutuda tam yüklemeler boş kaldı — ytcsi pot_ist'te takılı (PoToken), JS hatası yok, istek engeli yok, setTimeout/rAF çalışıyor; GenerateIT başarılı. Ön scriptsiz de aynı; yeni süreçte (20:21) ve sonrasında yeniden üretilemedi (YouTube 2.20261029.11.00 geçişi). ytAtR denemesi etkisiz → geri alındı
- [x] Açılış bekçisi: 30 sn'de ytm-app metni yoksa son ytcsi adımıyla UYARI + uykuReload. Normal sayfada sessiz
- [x] 1.19.2 (versionCode 23) kutuya kuruldu; testler geçti
- [ ] Kullanıcı TV'de denesin (1.19.1 + 1.19.2); günlükte GERI / KUMANDA / "çizilmedi" satırları izlensin
- [x] Commit + push — 1.19.1 + 1.19.2 birlikte (caf48e9, seodoktorum-blip hesabıyla)

### GitHub açıklamaları (6 Kas 2026)
- [x] README baştan düzenlendi: yeni özellikler (v1.14–v1.19.2), TV bölümü, üç katmanlı reklam anlatımı, mimari tablosu (Hosts, HtmlHead, YtPref, SponsorBlock), İngilizce bölüm eşitlendi. Depo tanımı TV'yi de içeriyor
- [x] Düzeltilen iddialar: WebView güncellemesinin hız etkisi ölçülmedi (kesin ifade kaldırıldı); medya tuşları kutuda denenmedi (README + CHANGELOG'da yazıyor)
- [ ] TV'de medya tuşları denensin (MediaSession yalnız oynat/duraklat karşılıyor; ileri/geri etkinliğe önce gelirse çalışır)
- [x] GitHub Release v1.19.2 yayınlandı (6 Kas, Latest, app-release.apk, etiket bffac49; imza v1.12 ile aynı, indirilen APK sha256 yerelle aynı). Not v1.13–v1.19.2'yi kapsar, TR+EN, test durumu yazılı. v1.13–v1.19.1 için ayrı etiket yok

### v1.19.3 adayları — 26 Kas telefon günlük kontrolü (30 Eki 00:41 → 26 Kas 17:16, 5117 satır; telefon v1.19, WebView 157, Android 16)
Sağlam: çökme/ANR yok; ~38 saat çalma, reklam sızıntısı 0; 38 açılışın 30'unda sayfa 1-6 sn'de hazır (kalan 8: 5'i 20 Kas olayı, 2'si ağ hatasından sonra 15-20 sn, 1'ini kullanıcı 1 sn'de kapattı); 11 MIUI renderer öldürmesinin hepsi 2-4 sn'de kurtarıldı (10'u aynı konumdan sesli devam, 1'i video bittikten sonra); takılma bekçisi 3 kez devreye girdi (hepsi ağ), toparladı.
- [ ] 1. HATA (doğrulandı): uykuReload mandalsız — takılma bekçisi yenileme gelene kadar her turda çağırıyor, tek olay 10 dk/3 freninin 3 hakkını da tüketiyor (30 Eki 01:43:26-27 üç aynı satır; gerçek işlevlerle benzetim 3/3). Sonraki 10 dk'da hiçbir otomatik yenileme yapılamaz
- [ ] 2. Ölü oynatıcı bekçisi yok: /watch'ta video hiç yüklenmemiş (DURAKLADI t=0/0 rs=0, kullanıcı duraklatması değil) kalınca handleStall/autoStart (rs>=2 ister) ve handleBufferStall (duraklıyı atlar) devreye girmiyor. 11 Kas 03:03-03:07 (kullanıcı dönene kadar), 14 Kas 01:31-01:33 (kullanıcı uygulamayı kapattı); ikisi de ağ sorunlu anlar
- [ ] 3. Açılışta belge gelmezse boş koyu ekran, mesaj yok, günlükte iz yok: 20 Kas 04:18-04:21 beş açılış (GitHub kuralları her seferinde 1 sn'de geldi, YouTube belgesi gelmedi; UYARI/AG satırı yok). Telefonun Wi-Fi kaydı: 04:18:30 Wi-Fi kapatıldı, 04:20:13-18 uçak kipi, 04:20:50 Wi-Fi açıldı, doğrulama 04:22 → 04:26 gecikti; 04:35 normal → ağ kaynaklı görünüyor (kesin değil). Yapılacak: belge indirmeye toplam süre sınırı + WebView'e bırakma, "bağlantı bekleniyor" bildirimi, belge isteğinin süresi/sonucu günlüğe, boş belgeye (about:blank) inject yapılmaması (3 'HATA kalite: localStorage' satırı buradan; olası tetikleyici: bekleyen ilk gezinmede aşağı çek-yenile)
- [ ] 4. Ön script yeniden denemesi SocketException'ı kapsamıyor (14 Kas 01:33:18 "Software caused connection abort, 1 deneme"; o sefer WebView'in kendi yüklemesi de başarısız olduğu için sayfa 4 sn sonra ön scriptli açıldı)
- [ ] 5. İncelenecek (canlı deneme gerek; 26 Kas'ta telefon kullanımdaydı): otomatik geçiş sessizliği. Normal ~8 sn (2-14; 26 geçiş); uygulamanın dokunuşsuz yenilemesinden (gece kurtarması) sonra 13-33 sn (19/19 geçiş; hep "kalite → +10 sn kalite → +1 sn ses açıldı"); 16 Kas akşamı 8 geçişte YouTube başlatmadı, autoStart başlattı (31 sn'ye kadar). Süreler nabız konumlarından tahmin (±2 sn)
- [ ] 6. Küçük: video bittikten sonra renderer ölürse kurtarma son ~4 sn'yi sesli yeniden çalıyor (24 Kas 05:42) → bitmişse duraklatılmış açılsın
- [ ] 7. Küçük: SIYAH-TEST yanlış alarmları (koyu temada yüklenen sayfa 24 Kas 18:35; 2 sn içinde arka plana geçince PixelCopy istisnası 23 Kas); "kalite: 144p" oynatıcı boşken 10 sn'de bir yazılıyor; ekran kısa açılınca kalite gidip geliyor (122 dönüşün 89'u 10 sn içinde geri alındı; etkisi ölçülmedi)
Ham günlük + çözümleme betikleri: Y:\tmp\firetube-log-1126, Y:\tmp\firetube-scripts-1126

### v1.19.3 — plan (26 Kas 2026; "B" = yukarıdaki bulgu numarası). Her mantık değişikliği önce başarısız testle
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

### v1.19.4 — oynatma listesinde sıralama (3 Ara 2026; kullanıcı: "videoların yerini değiştiremiyorum, ekleyemiyorum, silemiyorum")
- [x] Telefonda incelendi: liste sayfasında satırın ⋮ menüsünden ekleme ("Oynatma listesine kaydet") ve silme ("… listesinden kaldır") ÇALIŞIYOR (gerçek dokunuşla denendi, geri alındı; edit_playlist 200). İzleme sayfasındaki liste panelinde mweb hiç öğe menüsü sunmuyor. Sıralama mweb'de yok (ytInitialData'da taşıma eylemi yok)
- [x] inject: plMenu (⋮ menüsüne YouTube'un kendi öğesinden kopyalanan 4 seçenek, simgesiz; menü yüksekliği büyütülür), plFetchRows (browse VL<liste>, devam sayfaları), plPlan (ACTION_MOVE_VIDEO_BEFORE/AFTER), ytApi (SAPISIDHASH/1P/3P + _u + X-Goog-PageId: sayfanın kendi istek biçimi; yalnız 403 veren sade biçim yetmedi), başarıda yenile + kaydırma konumu; Bridge.toast. Test: inject-playlist.test.js
- [x] 1.19.4 (versionCode 25) telefonda: "now" listesinde geçici videoyla "En alta taşı" gerçek dokunuşla çalıştı; listeler eski hâline getirildi ("gece"ye dokunulmadı)
- [x] Commit + push: 70d29c1 (1.19.3 + 1.19.4 birlikte, seodoktorum-blip hesabıyla)
- Denenmedi: 100'den uzun liste (devam sayfaları), TV kumandasıyla menü, sıralama "Manuel" dışındayken
- 1.19.3 haftası günlüğü (26 Kas → 3 Ara, 2068 satır): UYARI/HATA/AG 0; 8 renderer öldürmesi hepsi kaldığı yerden; "video yüklenmedi — oynat komutu" 6 kez (hepsi kurtarmadan sonraki geçişlerde, yenilemeye gerek kalmadı); geçiş süreleri 2,2,3,6,9,9,10,10,10,16,17 sn (2'si sessiz)

### v1.19.5 adayları — 10 Ara telefon günlük kontrolü (3 Ara 19:42 → 10 Ara 14:11, 1061 satır; telefon v1.19.4, WebView 158, Android 16)
Sağlam: çökme/ANR yok; 9 açılışın 8'i 2-3 sn'de hazır; 3 MIUI renderer öldürmesi 2-3 sn'de aynı konumdan sürdü; beklenmedik duraklama dizisi yok; otomatik geçişler 2-14 sn (11 geçiş, "sessiz" yok; 26 Kas → 3 Ara: 2-17 sn); "video yüklenmedi" 0; KALITE satırı 37/hafta (önce ~73/hafta); SIYAH-TEST 0.
- [x] 1. HATA (v1.19.2'den beri): boş sayfa bekçisi Shorts'ta yanlış alarm veriyor. 4 Ara 04:14-04:16: Shorts oynarken ("caliyor t=2s/72s sayfa=/shorts/…") "30 sn içinde çizilmedi" ×3 → sayfa 33 sn arayla 3 kez yenilendi, 4.'yü fren durdurdu; kullanıcı 04:18'de uygulamayı kapatıp açtı. Ölçüt (ytm-app metni ≤ 20 karakter) Shorts sayfasında tutmuyor; yenilenen sayfa yine Shorts olduğu için kendini tekrarlıyor. Düzeltme: video öğesi varsa / sayfa öğe doluysa çizilmiş say (emülatörde ölçülecek), test: harness
- [x] 2. A8 yeniden görüldü: 4 Ara 22:26 açılışta Java DNS 12 sn'de dönmedi ("aşama: DNS"; GitHub kuralları da önbellekten) → yeni sınır devreye girdi, WebView sayfayı 2-3 sn'de kendi açtı (14,3 sn'de geldi) ama ÖN SCRIPTSİZ → o oturumda 3 reklam göründü (22:26:34, 22:28:21, 00:29:23; her biri sessiz + 1-3 sn'de geçildi). Asıl çözüm (docs/oneriler.md A8): WebViewCompat.addDocumentStartJavaScript (androidx.webkit Gradle önbelleğinde var; TV kutusu WebView 80 için yeniden yazma yolu yedek kalır). Ara çözüm: ön scriptsiz açılan sayfayı bir kez yeniden yükle
- Not: listede sıralama günlükte yalnız 3 Ara denemesinde görünüyor (kullanıcı kullanmamış ya da günlüğe düşmeyen bir yerde takılıyor — sorulacak)
Ham günlük: Y:\tmp\firetube-log-1210

### v1.19.5 — plan (10 Ara 2026). Her mantık değişikliği önce başarısız testle
Faz 1 — boş sayfa bekçisi (10 Ara bulgu 1)
- [x] 1.1 Emülatörde ölçüm (çizilmiş Shorts: ytm-app metni 0 karakter / 73 öğe — oynatıcı ve yazılar #player-container-id içinde, ytm-app'in dışında; açılış iskeleti 5 öğe, üst çubuk çizilince 39; oturumsuz ana sayfa 38 karakter / 140 öğe) — eski madde:: Shorts / ana sayfa / izleme sayfasında ytm-app metni, öğe sayısı, video öğesi
- [x] 1.2 Ölçüt: metin ≤ 20 VE öğe < 20 ise çizilmemiş. Test: inject-boot.test.js (eski kodla Shorts yenileniyordu). Emülatörde Shorts 80 sn izlendi: uyarı/yenileme yok — eski madde: (çizilmiş sayfa yanlışlıkla yenilenmesin) + harness testi (Shorts: yenileme yok; gerçekten boş sayfa: yenileme var)
Faz 2 — A8: ön script WebView'in belge başlangıcı betiği olarak (10 Ara bulgu 2)
- [x] 2.1 Ölçüldü: m.youtube.com `require-trusted-types-for 'script'` (zorunlu) + nonce'lu script-src gönderiyor; style-src kısıtı yok. Tek etkilenen yer inject.js plMenu'deki innerHTML → removeChild. Yeni yolda sayfada innerHTML ataması engelli (doğrulandı) — eski madde: (CSP / Trusted Types) ölçülsün; inject.js'teki etkilenen yerler (innerHTML vb.) ayıklansın
- [x] 2.2 androidx.webkit 1.14.0 (Gradle önbelleğinde vardı, çevrimdışı derlendi); registerDocStartScript: destekleniyorsa kayıt + belge yeniden yazılmaz (günlük: "ON-SCRIPT: …"), kurtarmada yeni WebView'e yeniden kaydedilir — eski madde:; destekleniyorsa WebViewCompat.addDocumentStartJavaScript, belge yeniden yazılmaz; desteklenmiyorsa (TV kutusu, WebView 80) bugünkü yol
- [x] 2.3 BootData.json + Bridge.boot(); preinject köprüden okur, yalnız ana çerçeve ve /embed/ dışı. JUnit BootDataTest 4, preinject-boot.test.js — eski madde: (TV bayrakları, kurallar, önceki duraklatma) köprüden (FireTube.boot); JUnit + preinject testi
- [x] 2.4 inject → Bridge.noPreinject → bir kez web.reload (5 dk'da en çok bir). Emülatörde köprü çağrısıyla denendi: 1. çağrı yeniledi, 2. "bırakıldı" — eski madde: açılan sayfa bir kez yeniden yüklensin (5 dk'da en çok bir)
- [x] 2.5 Emülatör (WebView 158'e güncellenmiş): yeni yol — anahtarlar 20/3 köprüden, reklam alanı silme, Shorts; zorla yedek yol — ön script aktif. Oynatma emülatörde DENENEMEDİ (oturumsuz: "Sign in to confirm you're not a bot"); bu sayede ölü oynatıcı bekçisi ilk kez canlı görüldü (8/20 sn oynat komutu, 60 sn'de tek yenileme, frende tek hak, video sayacı 1) — eski madde: (yeni yol + zorla yedek yol): ön script aktif, giriş sayfaları, reklam alanı silme, oynatma
Faz 3 — sürüm
- [x] 3.1 JUnit 58 + JS 9 dosya geçti (run-all.js eklendi); 1.19.5 (versionCode 26); CHANGELOG + README (TR/EN, mimari tablosu) — eski madde: + derleme, 1.19.5 (versionCode 26), CHANGELOG/README; JS testleri tek komutla
- [x] 3.2 Telefon (10 Ara 20:25, WebView 158): "ON-SCRIPT: belge başlangıcı betiği", ön script açılışla aynı saniyede, anahtarlar 20/3, oturum açık; gerçek dokunuşla video sesli oynadı, get_watch'tan 4 reklam alanı silindi; konsolda Trusted Types/CSP ihlali 0; Shorts 50 sn açık kaldı: uyarı/yenileme yok (telefonda da ytm-app metni 0 / 57 öğe); liste ⋮ menüsünde 4 taşıma seçeneği (simgeler removeChild ile boş). Denenmedi: yeni yolda gerçek taşıma isteği, gece kurtarması — eski madde: + doğrula (açılış, ön script, oynatma, Shorts 30 sn+, liste menüsü)
- [x] 3.3 Telefonda gerçek hareketlerle (10 Ara 20:31-20:34): izleme sayfasındaki liste panelinde yukarı itince scrollTop 0 → 312, aşağı çekince 312 → 87, sayfa YENİLENMEDİ (v1.19.3 madde 2.6 artık doğrulandı); yeni yolda (Trusted Types yürürlükte) "En alta taşı" çalıştı ("now" listesinde geçici videoyla; liste eski hâline getirildi, "gece"ye dokunulmadı)
- [x] 3.4 Commit + push: 1b780d5 (seodoktorum-blip hesabıyla)
Faz 4 — diğer iyileştirmeler: bağımsız gözden geçirme → kullanıcıya liste (uygulanmaz, karar kullanıcının)
- [x] 3.5 GitHub Release v1.19.5 (10 Ara 21:19, Latest): app-release.apk 1 604 265 bayt, sha256 552bd4793a9faec60d183437065a453f608b1dffe8a6275fbd43d15dc092c383 (GitHub'ın özeti = yerel dosya = telefonda kurulu dosya), etiket f5ff330; not 1.19.3-1.19.5'i kapsar (TR + EN, 17'şer madde; yayınlanan metin not dosyasıyla aynı)
- [x] Faz 4: bağımsız gözden geçirme bitti (12 bulgu + 6 fikir, salt okuma). Hepsi kodda yeniden okundu, telefon günlükleriyle (30 Eki → 10 Ara) karşılaştırıldı → docs/oneriler.md "C" bölümü (C1-C19), AGENTS.md "v1.19.6 adayları". Uygulanmadı; kullanıcıya liste sunuldu
- Deneme sırasında fark edilen (C1): 10 Ara 20:34'te deneme bitince uygulama ana sayfada arka plana atıldı → akış önizlemesi 13 dk oynadı, 20:47'de öğe sıfırlandı, servis 21:29'a kadar boşta açık kaldı; köprüden onPlaying(false) gönderilerek kapatma sayacı başlatıldı, 21:34:23'te "SERVIS: durdu" + "DONDURMA" görüldü

### Eski günlük kontrolleri ("Açık işler"den)
- Günlük kontrolü 15 Eki (13 Eki 09:37 → 15 Eki 10:08, 803 satır): HATA/UYARI/SIYAH-TEST 0, reklam sızıntısı 0, AG 0. 1 renderer ölümü (15 Eki 02:38, video bittikten 10 sn sonra) → kurtarma doğru. Kapanmalar: çoğu SwipeUpClean (kullanıcı), 1 DUSUK_BELLEK (arka planda), WebView 153→155 güncellemesi. Gece autoplay'de YouTube her yeni videoyu sessiz+duraklatılmış başlatıyor; checkAutoMuted + autoStart her seferinde düzeltti (00:44–01:25 kesintisiz). Kulaklık çıkınca duraklatma çalıştı (01:25).
- Günlük kontrolü 26 Eki (15 Eki 10:08 → 26 Eki 12:05, 2252 satır, telefona kablosuz adb 192.168.8.2): HATA/SIYAH 0; telefon (21 Eki) ve kulaklık duraklatması doğru. Bulunan sorunlar (v1.18 adayları):
  - [x] (v1.18 madde 1) Takılma bekçisi kendi dürtmesini ilerleme sanıyor: `currentTime = pos + 0.25` > 0,2 eşiği → sayaç sıfırlanıyor, 150 sn yenilemesine hiç varılmıyor. 24 Eki 04:04–05:02 58 dk sessizlik (reklamdan sonra sıradaki video rs=0, süre 0). Düzeltme: dürtmeden sonra lastPos = yeni konum
  - [x] (v1.18 madde 2) A8 tetiklendi: 24 Eki 03:02 kurtarmada DNS çözülemedi (UnknownHost, 12 sn) → ön scriptsiz sayfa → 04:02 reklam → yukarıdaki takılma. WebView 2 sn sonra sayfayı açabildi → önce basit çözüm: bağlantı hatasında birkaç sn arayla 2-3 yeniden deneme
  - [x] (v1.18 madde 3: ölçüldü, önlenemiyor, kabul edildi) MIUI `ScreenOffCPUCheckKill` (ekran kapalı 10 dk'da ~%7 CPU, sınır %2) her gece ~40-50 dk sonra renderer'ı öldürüyor (9 gecenin 8'i; 15 Eki 02:38 da buymuş). Uygulama pil muafiyetinde (deviceidle user whitelist, RUN_ANY_IN_BACKGROUND allow) ama bu denetim muafiyete bakmıyor. Kurtarma her seferinde 2-6 sn'de sesli devam etti. Ekran kapalıyken renderer CPU'su ölçülüp saniyelik kontroller seyreltilebilir
  - [x] (v1.18 madde 4) Küçük: duraklatılmış/biten sayfa arka planda CPU yakıyor → 23 Eki 2 kez EXCESSIVE CPU ile kapatıldı (5 dk'da %12). Servis durunca ve arka plandaysa WebView dondurulabilir
  - Not: ana sayfada önizlemeler duraklayınca "kullanıcı duraklattı" günlük gürültüsü (145 satır), zararsız

### v1.19.6 adayları — 10 Ara bağımsız gözden geçirme + telefon gözlemi (ayrıntı: docs/oneriler.md "C" bölümü). C1-C11 v1.19.6'da yapıldı (kullanıcı: "evet hepsini yapalım"); C12, C13 ve fikirler AGENTS.md "Açık işler"de
Kanıt: [G] günlükte/telefonda görüldü · [K] kodda doğrulandı, günlükte iz yok · [O] olası (YouTube/WebView davranışına bağlı, denenmedi)
- [x] C1 [G] Akış önizlemesi "oynatma" sayılıyor: uygulama ana sayfada arka plana atılınca önizleme oynamayı sürdürüyor (10 Ara 13 dk; 26 Kas 76 dk, 3 Ara 84 dk — üçü de deneme sonrası); öğe pause olayı olmadan sıfırlanınca servis açık kalıyor (10 Ara 20:47 → 21:34, 47 dk; köprüden elle kapatıldı)
- [x] C2 [K] v1.19.5 yan etkisi, yalnız eski WebView yolu: 3xx ara belgesi "ön scriptsiz sayfa" sanılıp 1,5 sn sonra web.reload (giriş akışını bozabilir). TV kutusuna 1.19.5 bundan SONRA
- [x] C3 [O] lastUrl gerçekleşmemiş gezinmeyle (tarayıcıya giden dış bağlantı) eziliyor → gece kurtarması dış sayfayı yükler
- [x] C4 [K] Duraklatılmış videoda konum 3 dk sonra atılıyor; adresteki eski t= kullanılıyor
- [x] C5 [K] Zamanlayıcı durum sorgusuyla aynı tikte dolarsa Java'daki duraklatma niyeti siliniyor → sonraki yeniden yüklemede video başlar (günlük: 6 haftada zamanlayıcı 0 kez kullanılmış)
- [x] C6 [K] Devralınan duraklatma, dokunuşsuz play uçuştayken düşüyor (ms'lik pencere)
- [x] C7 [K/O] hideNonVideo: tek gönderi sayfası /post/<id> gizleniyor; sarmalayıcı videolarla birlikte gizlenebilir
- [x] C8 [K/O] Ölü oynatıcı bekçisi oynatılamayan / ön gösterim sayfasını 2 kez yeniliyor; ağ yokken sayaç boşa artıyor
- [x] C9 [K] Kurtarma erken bırakılıyor (kurtarmadan 5 dk sonra dondurma; ağ denemesi 12 denemede ≈49 dk'da bitiyor)
- [x] C10 [O] 5xx/429 yeniden denemesi Google doğrulama sayfasını da yeniliyor
- [x] C11 [K] TV: yön/Tamam tuşları kullanıcı etkinliği sayılmıyor (duraklatma kilidinden sonra ilk Tamam geri duraklatılıyor)

### v1.19.6 — plan (10 Ara 2026; kullanıcı: "evet hepsini yapalım" → C1-C11. C12 kullanıcının elle denemesini bekliyor, C13 öneriyle bırakıldı). Her mantık değişikliği önce başarısız testle — Faz 1-2 (Faz 3 bitince buraya eklenecek)
Faz 1 — sayfa betiği (inject.js / preinject.js; harness testleri)
- [x] 1.1 C6 devralınan duraklatma: dokunuş yokken (early) oynayan video duraklatılır, niyet korunur → inject-hold.test.js (6 durum; 1. durum kırmızıydı); medya düğmesiyle oynatma (__uykuUserPlayAt) kullanıcı oynatması sayılır
- [x] 1.2 C7 hideNonVideo: /post/<id> muaf; sarmalayıcı yalnız içinde video yoksa gizlenir → inject-feed.test.js (6 durum; 2, 3, 5 kırmızıydı, 3 mutasyon yakalandı); harness'e öğe ağacı (queryAll) ve 300 ms döngü turu (frame) eklendi; videolar bölüme sonradan gelirse bölüm geri açılır
- [x] 1.3 C8 ölü oynatıcı: oynatılamayan / ön gösterim atlanır; sayaç yalnız gerçek istekte artar → inject-dead.test.js 11-16 (11 ve 16 ayrı ayrı kırmızıydı); durum oynatıcı API'sinden (getPlayerResponse) okunur, kimlik uyuşmalı; uykuReload bekleyen istekte 'bekliyor' döndürür. Emülatörde doğrulanacak: mobil oynatıcıda getPlayerResponse var mı
- [x] 1.4 C11 TV: işlenen tuşlar kullanıcı etkinliği sayılır; kart açma kullanıcı oynatması sayılır → inject-tv.test.js (kilit: yön / Tamam / engellenen harf; etkinlik: gezinirken video sürdürülmez; ikisi de kırmızıydı). Kart açmada __uykuUserPlayAt kurmak gereksiz çıktı: tuş kilidi zaten kaldırıyor (sınanabilir bir fark yok), eklenmedi
- [x] 1.5 C1 (sayfa) önizleme (sessiz + izleme/Shorts dışı) "çalıyor" bildirilmez, durum satırında ayrı ad; arka plana geçince duraklatılır → inject-preview.test.js (7 durum; 1, 3, 4, 5a, 5b, 7 sırayla kırmızıydı). isPreview = sessiz + izleme/Shorts dışı; onPlaying(false), durum 'ONIZLEME', duraklaması / başlaması niyeti değiştirmez, arka planda duraklatılır, durma ve takılma bekçileri önizlemeye dokunmaz
Faz 2 — Android tarafı (saf yardımcı sınıf + JUnit)
- [x] 2.1 C2 eski yol: 3xx ara belgesi işaretlenir (ön scriptsiz sayılmaz) → RedirectStub sınıfı + RedirectStubTest (3; işaret testi kırmızıydı): ara belge window.__firePre=1 taşır
- [x] 2.2 C3 lastUrl yalnız gerçekleşen gezinmede güncellenir → PageUrl.settled + PageUrlTest (3; dış bağlantı testi kırmızıydı): onPageFinished adresi yalnız görünümün adresiyle aynıysa saklanır
- [x] 2.3 C4 duraklatılmış videoda konum bayatlamaz; kullanılamayan eski t= atılır → Resume sınıfı (Uri'siz) + ResumeTest (9; iki C4 testi kırmızıydı): DURAKLADI konumu bayatlamaz, kullanılamayan konumda eski t= atılır
- [x] 2.4 C5 duraklatma niyeti: duraklatmadan önce çıkmış "caliyor" yanıtı niyeti silmez; durum niyeti taşıyorsa kurulur → StatusSync.hold + StatusSyncTest (4; eski yanıt ve sayfa niyeti testleri kırmızıydı); PlaybackService: holdSeq (her niyet değişiminde artar, sorgu anındaki sırayla karşılaştırılır), eski yanıt niyete ve oynatma durumuna dokunmaz, [KULLANICI-DURDURDU] taşıyan yanıt Java'da kaybolan niyeti kurar (günlük satırı). JUnit 15 sınıf / 77 test yeşil
- [x] 2.5 C1 (Android) durum sorgusu servis ömrünü düzeltir (olay kaçsa da durur; çalıyorsa durdurulmaz) → StatusSync.playing / dropPlaying + 5 test (3'ü kırmızıydı; geçiş koruması mutasyonla doğrulandı): ONIZLEME ve 'yok' çalmıyor; sayfa bildirmese de durum çalmıyor deyince MainActivity.statusNotPlaying → applyPlaying(false) (günlük satırı), yalnız geçişte
- [x] 2.6 C9 bekleyen kurtarma varken servis durdurma / dondurma ertelenir; deneme sınırından sonra yavaş deneme → Recovery: netRetryDelayS / slowLoadRetryMs (12 hızlı denemeden sonra 10 dk'da bir), keepForRecovery (bekleyen kurtarma + niyet yok → servis durdurma / dondurma 60 sn aralarla ertelenir, en çok 60 dk), retryOnNetwork (VALIDATED geçişinde hata sayfası hemen denenir); RecoveryTest +7 (4 kural kırmızıydı). MainActivity: keepForRecovery() + günlük satırları, dondurulmuş sayfa yeniden denemede çözülür (5 dk sonra yeniden bakılır), onCapabilitiesChanged. JUnit 89 yeşil
- [x] 2.7 C10 5xx/429 yeniden denemesi yalnız YouTube alan adlarında → FetchPolicy.retryPage + 2 test (başka alan adı testi kırmızıydı): 5xx/429 yeniden denemesi yalnız youtube.com alan adlarında. Faz 2 bitti: JUnit 91, JS 13 dosya yeşil
