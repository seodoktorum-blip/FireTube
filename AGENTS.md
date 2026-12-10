Şu an: v1.19.6 Faz 3, adım 3.3 (bekliyor) | Son yapılan: v1.19.6 commit + push (77e0247); emülatörde C1, C2, C9, C10 doğrulandı; telefon kilitliydi, kurulmadı | Sıradaki: kullanıcı telefonu açınca 3.3 (kur + doğrula); GitHub Release yalnız istenirse

# FireTube — plan

Derleme: `tools/gradle-9.8.0/bin/gradle assembleRelease --offline -q` (ya da `./gradlew assembleRelease`). GRADLE_USER_HOME=Y:\cache\gradle (26 Eki bir kez çevrimiçi dolduruldu)
Testler: `:app:testDebugUnitTest` (JUnit 94) + `node app/src/test/js/run-all.js` (13 JS test dosyası; harness.js inject.js'in tamamını sahte sayfada çalıştırır)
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

# v1.17 → v1.19.5 ✅ (ayrıntı: docs/done-phases.md)
- v1.17 (13 Eki): kurtarma freni ölü görünümü hemen değiştirir (A9), kilitler (A10), MIUI pil mesajı (A11)
- v1.18 (26 Eki): takılma bekçisi düzeltmesi, ön script yeniden denemesi, ekran kapalı CPU ölçümü, arka planda dondurma (e8786f4)
- v1.18.1 (28 Eki): TV kutusu kurulumu, Google ülke alan adları uygulama içinde (Hosts)
- v1.19 (28 Eki): TV kipi (kumanda gezinmesi, tam ekran), koyu tema, HTML gzip + akış (b77d1a1)
- v1.19.1 + v1.19.2 (30 Eki): TV Geri / kısayollar / alt yazı / fare kipi; akışta yalnız videolar, boş sayfa bekçisi (caf48e9). GitHub Release v1.19.2 (6 Kas)
- v1.19.3 (26 Kas): yenileme mandalı, ölü oynatıcı bekçisi, belge indirme sınırı + "bağlantı bekleniyor", bitmiş videoda duraklatılmış kurtarma, kalite gecikmesi, liste panelinde kaydırma; kaynak: 26 Kas günlük kontrolü (30 Eki → 26 Kas)
- v1.19.4 (3 Ara): oynatma listesinde sıralama (⋮ menüsüne 4 taşıma seçeneği); 1.19.3 + 1.19.4 commit + push 70d29c1; yayını v1.19.5 ile birlikte
- v1.19.5 (10 Ara): Shorts'ta yanlış yenileme düzeltmesi (boş sayfa bekçisi), ön script WebView belge başlangıcı betiği (A8) + BootData köprüsü, eski WebView'de yedek yol; kaynak: 10 Ara günlük kontrolü (3 → 10 Ara); telefonda doğrulandı; 1b780d5 + f5ff330 push. GitHub Release v1.19.5 (10 Ara, Latest; not 1.19.3-1.19.5, TR+EN; APK sha256 552bd479…, telefondakiyle aynı dosya)

# v1.19.6 — C1-C11 (10 Ara 2026; kullanıcı: "evet hepsini yapalım"). Her mantık değişikliği önce başarısız testle
- Faz 1 sayfa betiği (C6, C7, C8, C11, C1 sayfa) ✅ · Faz 2 Android (C2, C3, C4, C5, C1 Android, C9, C10) ✅ — ayrıntı: docs/done-phases.md "v1.19.6"
Faz 3 — sürüm
- [x] 3.1 JUnit + JS testleri, derleme, 1.19.6 (versionCode 27), CHANGELOG + README → 1.19.6 (27); CHANGELOG + README (TR/EN); JUnit 91, JS 13 yeşil; release APK derlendi (aapt: versionCode 27 / 1.19.6)
- [x] 3.2 Emülatör (firetube_test): yeni yol + zorla eski yol (C2: yönlendirme), akış önizlemesi + arka plan (C1) → Emülatör (firetube_test, WebView 158, oturumsuz; oynatma tuval akışıyla taklit): C1 sessiz önizleme ONIZLEME, servis yok, arka planda duraklatıldı + sayfa donduruldu; olaysız sıfırlamada 10 sn'de 'çalmıyor sayıldı', servis tam 5 dk sonra durdu. C2 zorla eski yol: youtube.com→www→m yönlendirmesi ara belgeden geçti (referrer www), ön script aktif, yeniden yükleme yok. C10 canlı: /watch 429 → google.com/sorry; '— yeniden denenecek' yok, sayfa yenilenmedi. C9: servisle kesinti 9 dk tutuldu (5 dk'da durmadı), internet gelince 'internet geri geldi' + tek deneme, kurtarma bitince servis 1 dk'da durdu + donduruldu. YENİ HATA bulundu+düzeltildi: erteleme başlangıcı sonraki kesintiye taşınıyordu (gece 2. kesintide servis hemen bırakılırdı) → Recovery.Keep + settled() sayfa yüklenince; RecoveryTest +3 (1'i kırmızıydı), JUnit 94; emülatörde 2 ardışık kesintide satır 2 kez. C8 emülatörde denenemedi (429, oynatıcı yok). Not: servis yokken arka planda Android süreci donduruyor (isFrozen) — beklenen
- [ ] 3.3 Telefon (müsaitse): kur + doğrula; deneme kuralına uy (ana sayfada arka plana bırakma, servis kapanışını doğrula) — 10 Ara 22:55: telefon kilitli + ekran kapalı, FireTube çalmıyor (servis 21:34'te durmuş) → KURULMADI (kilit açılamaz, doğrulanamazdı). Kullanıcı açınca: kur; gerçek önizlemede ONIZLEME + servis yok + arka planda duraklatma; izleme sayfasında getPlayerResponse().playabilityStatus = OK; deneme kuralı. C8: mobil oynatıcıda getPlayerResponse VAR (emülatör, ana sayfa); oynatılamayan videoda atlama yalnız JS testlerinde (emülatörde /watch 429)
- [ ] 3.4 Commit + push + GitHub Release: yalnız kullanıcı isteyince (APK: Y:\tmp\firetube-rel-1196\normal-1.19.6.apk = app-release.apk, sha256 d5548dee…) — [x] commit + push 77e0247 (10 Ara, kullanıcı: "commit at ve pushla"; seodoktorum-blip hesabıyla); [ ] GitHub Release yapılmadı (istenmedi)

## Açık işler
- [ ] C12 [O] Başka uygulama sesi alınca gelen duraklama ≤3 sn'de geri alınıyor (günlükte iz yok; önce elle deneme: WhatsApp sesli mesajı)
- [ ] C13 [O] Mini oynatıcıda çalan video kurtarılamıyor (günlük: kullanıcı kullanmıyor; 13 renderer ölümünün 13'ü /watch'ta)
- Fikirler C14-C19: duraklatılmışken kurtarmada sayfayı yüklememe; elapsedRealtime; test boşlukları (duraklatma kilidi testsiz); küçük sağlamlaştırmalar; liste panelinde öğe menüsü; TV kutusuna 1.19.5 + TV denemeleri
- Deneme kuralı (10 Ara dersi): telefonda deneme bitince uygulama ana sayfada (akış) arka plana BIRAKILMAZ (C1); çıkmadan önce durum "caliyor" olmamalı ve servisin kapandığı günlükten doğrulanmalı
- [ ] Kullanıcı TV'de denesin (1.19.1 + 1.19.2; kutuya 1.19.3-1.19.5 kurulmadı; 1.19.5'ten önce C2 — C2 1.19.6'da düzeltildi, kutuya 1.19.6 kurulabilir); günlükte GERI / KUMANDA / "çizilmedi" satırları izlensin
- [ ] TV'de medya tuşları denensin (MediaSession yalnız oynat/duraklat karşılıyor)
- B5 geçiş sessizliği: 1.19.3'ten beri 22 geçiş 2-17 sn; eski 13-33 sn görülmedi → izlemeye devam, şimdilik iş yok
- Cihazda denenemedi: bitmiş videoda duraklatılmış kurtarma, 100'den uzun listede sıralama, TV kumandasıyla taşıma menüsü, eski WebView yolu gerçek cihazda, yeni yolda gece kurtarması ve sıfırdan Google girişi (ölü oynatıcı bekçisinin yenilemesi 10 Ara'da emülatörde görüldü)
- Test ortamı: emülatör AVD `firetube_test` (Y:\android\avd; -port 5570 -no-window -no-audio), CDP yardımcıları Y:\tmp\firetube-scripts-1126
- [ ] `./gradlew` ilk çalıştırmada Gradle 9.8.0 dağıtımını indirir (yerelde denenmedi)
- Bilinçli bırakılan: release `debuggable=true` (run-as günlük + update-filters.bat için)
- docs/oneriler.md: A8 v1.19.5'te yapıldı (A4 duraklatma kilidiyle büyük ölçüde çözüldü; A9/A10/A11/B4/B7 yapıldı); açık kalanlar "C" bölümünde (C1-C11 v1.19.6'da yapıldı; açık: C12, C13, C14-C19)
- Gözlem (10 Ara emülatör): servis yokken arka planda Android süreci donduruyor (isFrozen); çözülünce vadesi geçmiş ağ denemesi + "bağlantı geri geldi" art arda 2 yükleme yapıyor (zararsız, ~2 sn; servis varken süreç donmaz). Emülatörün internet çıkışı Google'ca işaretli (/watch → 429 google.com/sorry): emülatörde oynatma ve izleme sayfası denenemiyor
- Cihazda görülmedi (v1.19.6): C1 / C9 gerçek oynatmayla (emülatörde tuval akışıyla taklit), C8 gerçek duvarda, C3 / C4 / C5 / C6 / C7 / C11 (yalnız testler)