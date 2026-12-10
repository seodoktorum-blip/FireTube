Şu an: v1.19.5 telefonda kurulu, push edildi; Faz 4 (bağımsız gözden geçirme → liste) sürüyor | Son yapılan: 1.19.5 commit + push (1b780d5) | Sıradaki: gözden geçirme bulguları doğrulanıp kullanıcıya liste; TV kutusuna 1.19.5 kurulmadı; GitHub Release hâlâ v1.19.2 (istenirse)

# FireTube — plan

Derleme: `tools/gradle-9.8.0/bin/gradle assembleRelease --offline -q` (ya da `./gradlew assembleRelease`). GRADLE_USER_HOME=Y:\cache\gradle (26 Eki bir kez çevrimiçi dolduruldu)
Testler: `:app:testDebugUnitTest` (JUnit 58) + `node app/src/test/js/run-all.js` (9 JS test dosyası; harness.js inject.js'in tamamını sahte sayfada çalıştırır)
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

# v1.17 → v1.19.4 ✅ (ayrıntı: docs/done-phases.md)
- v1.17 (13 Eki): kurtarma freni ölü görünümü hemen değiştirir (A9), kilitler (A10), MIUI pil mesajı (A11)
- v1.18 (26 Eki): takılma bekçisi düzeltmesi, ön script yeniden denemesi, ekran kapalı CPU ölçümü, arka planda dondurma (e8786f4)
- v1.18.1 (28 Eki): TV kutusu kurulumu, Google ülke alan adları uygulama içinde (Hosts)
- v1.19 (28 Eki): TV kipi (kumanda gezinmesi, tam ekran), koyu tema, HTML gzip + akış (b77d1a1)
- v1.19.1 + v1.19.2 (30 Eki): TV Geri / kısayollar / alt yazı / fare kipi; akışta yalnız videolar, boş sayfa bekçisi (caf48e9). GitHub Release v1.19.2 (6 Kas, Latest)
- v1.19.3 (26 Kas): yenileme mandalı, ölü oynatıcı bekçisi, belge indirme sınırı + "bağlantı bekleniyor", bitmiş videoda duraklatılmış kurtarma, kalite gecikmesi, liste panelinde kaydırma; kaynak: 26 Kas günlük kontrolü (30 Eki → 26 Kas)
- v1.19.4 (3 Ara): oynatma listesinde sıralama (⋮ menüsüne 4 taşıma seçeneği); 1.19.3 + 1.19.4 commit + push 70d29c1. GitHub Release hâlâ v1.19.2

# v1.19.5 adayları — 10 Ara telefon günlük kontrolü (3 Ara 19:42 → 10 Ara 14:11, 1061 satır; telefon v1.19.4, WebView 158, Android 16)
Sağlam: çökme/ANR yok; 9 açılışın 8'i 2-3 sn'de hazır; 3 MIUI renderer öldürmesi 2-3 sn'de aynı konumdan sürdü; beklenmedik duraklama dizisi yok; otomatik geçişler 2-14 sn (11 geçiş, "sessiz" yok; 26 Kas → 3 Ara: 2-17 sn); "video yüklenmedi" 0; KALITE satırı 37/hafta (önce ~73/hafta); SIYAH-TEST 0.
- [ ] 1. HATA (v1.19.2'den beri): boş sayfa bekçisi Shorts'ta yanlış alarm veriyor. 4 Ara 04:14-04:16: Shorts oynarken ("caliyor t=2s/72s sayfa=/shorts/…") "30 sn içinde çizilmedi" ×3 → sayfa 33 sn arayla 3 kez yenilendi, 4.'yü fren durdurdu; kullanıcı 04:18'de uygulamayı kapatıp açtı. Ölçüt (ytm-app metni ≤ 20 karakter) Shorts sayfasında tutmuyor; yenilenen sayfa yine Shorts olduğu için kendini tekrarlıyor. Düzeltme: video öğesi varsa / sayfa öğe doluysa çizilmiş say (emülatörde ölçülecek), test: harness
- [ ] 2. A8 yeniden görüldü: 4 Ara 22:26 açılışta Java DNS 12 sn'de dönmedi ("aşama: DNS"; GitHub kuralları da önbellekten) → yeni sınır devreye girdi, WebView sayfayı 2-3 sn'de kendi açtı (14,3 sn'de geldi) ama ÖN SCRIPTSİZ → o oturumda 3 reklam göründü (22:26:34, 22:28:21, 00:29:23; her biri sessiz + 1-3 sn'de geçildi). Asıl çözüm (docs/oneriler.md A8): WebViewCompat.addDocumentStartJavaScript (androidx.webkit Gradle önbelleğinde var; TV kutusu WebView 80 için yeniden yazma yolu yedek kalır). Ara çözüm: ön scriptsiz açılan sayfayı bir kez yeniden yükle
- Not: listede sıralama günlükte yalnız 3 Ara denemesinde görünüyor (kullanıcı kullanmamış ya da günlüğe düşmeyen bir yerde takılıyor — sorulacak)
Ham günlük: Y:\tmp\firetube-log-1210

# v1.19.5 — plan (10 Ara 2026). Her mantık değişikliği önce başarısız testle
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

## Açık işler
- [ ] Kullanıcı TV'de denesin (1.19.1 + 1.19.2; kutuya 1.19.3/1.19.4 kurulmadı); günlükte GERI / KUMANDA / "çizilmedi" satırları izlensin
- [ ] TV'de medya tuşları denensin (MediaSession yalnız oynat/duraklat karşılıyor)
- B5 geçiş sessizliği: 1.19.3'ten beri 22 geçiş 2-17 sn; eski 13-33 sn görülmedi → izlemeye devam, şimdilik iş yok
- Cihazda denenemedi (yalnız birim/JS testi): ölü oynatıcı bekçisinin yenilemesi, bitmiş videoda duraklatılmış kurtarma, 100'den uzun listede sıralama, TV kumandasıyla taşıma menüsü
- Test ortamı: emülatör AVD `firetube_test` (Y:\android\avd; -port 5570 -no-window -no-audio), CDP yardımcıları Y:\tmp\firetube-scripts-1126
- [ ] `./gradlew` ilk çalıştırmada Gradle 9.8.0 dağıtımını indirir (yerelde denenmedi)
- Bilinçli bırakılan: release `debuggable=true` (run-as günlük + update-filters.bat için)
- Kalan öneri (docs/oneriler.md): A8 — günlükte 'ön script eklenemedi' görülürse. (A4 duraklatma kilidiyle büyük ölçüde çözüldü; A9/A10/A11/B4/B7 yapıldı)