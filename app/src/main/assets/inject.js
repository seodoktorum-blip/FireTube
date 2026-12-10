/* YouTube sayfasının içine MainActivity tarafından enjekte edilir.
   window bayrağı sayesinde sayfa içi geçişlerde bir kez kurulur ve
   gözlemci tüm SPA gezinmeleri boyunca yaşar. */
(function () {
  if (window.__uykuTube) return;
  /* Boş belge (about:blank) ya da hata sayfası: bekleyen ilk yükleme iptal
     olunca / yenilenince onPageFinished gezinme gerçekleşmeden geliyor ve betik
     boş belgeye enjekte ediliyordu ("hazır" + localStorage reddi, 20 Kas).
     Burada kurulacak bir şey yok; durum günlüğe bir kez yazılır. */
  if (!/^https?:$/.test(location.protocol)) {
    if (!window.__uykuBlank) {
      window.__uykuBlank = true;
      try { if (window.FireTube) window.FireTube.log('boş belge (' + location.protocol + ') — betik kurulmadı'); } catch (e) {}
    }
    return;
  }
  window.__uykuTube = true;

  var q = function (s) { return document.querySelector(s); };
  var say = function (m) { try { if (window.FireTube) window.FireTube.log(m); } catch (e) {} };
  // Belge geldi (ön scriptsiz sayfalar için de): "bağlantı bekleniyor" bildirimi kalkar
  try { if (window.FireTube && window.FireTube.docArrived) window.FireTube.docArrived(); } catch (e) {}
  // Android TV kutusu (Android tarafı bildirir): kumanda gezinmesi ve hız ayarları
  var TV = !!window.__uykuTv;

  // Her denetimin hatası bir kez günlüğe yazılır: tek try içinde bir denetimin
  // hatası diğer bekçileri de sessizce susturuyordu.
  var reported = {};
  function reportError(name, e) {
    var key = name + ':' + (e && e.message);
    if (reported[key]) return;
    reported[key] = 1;
    say('HATA ' + name + ': ' + (e && e.message));
  }
  function run(name, fn) {
    try { fn(); } catch (e) { reportError(name, e); }
  }
  /* Ön scriptsiz açılan YouTube sayfası oturum boyunca reklam verisi alır
     (4 Ara 22:26: belge indirilemedi, WebView kendi yükledi; 3 reklam başladı).
     Android'e bildirilir: sayfayı bir kez yeniden yükler (5 dk'da en çok bir). */
  if (!window.__firePre && /(^|\.)youtube\.com$/.test(location.hostname)) {
    say('UYARI: ön script yok — reklam verisi temizlenmiyor');
    try { if (window.FireTube && window.FireTube.noPreinject) window.FireTube.noPreinject(); } catch (e) {}
  }

  /* Ekran kapanınca Android sayfayı "gizli" işaretler ve YouTube oynatıcısı
     kendini duraklatır. Sayfaya her zaman görünür olduğunu söylüyoruz; böylece
     ekran kapalıyken de çalmaya devam eder. */
  function spoofVisibility() {
    try {
      Object.defineProperty(Document.prototype, 'hidden', { get: function () { return false; }, configurable: true });
      Object.defineProperty(Document.prototype, 'visibilityState', { get: function () { return 'visible'; }, configurable: true });
      Object.defineProperty(Document.prototype, 'webkitHidden', { get: function () { return false; }, configurable: true });
      Object.defineProperty(Document.prototype, 'webkitVisibilityState', { get: function () { return 'visible'; }, configurable: true });
      Document.prototype.hasFocus = function () { return true; };
    } catch (e) {}
    // Ekran kapanınca sayfa "blur" olayı da alır; YouTube bunu duraklatmak için
    // kullanabiliyor. visibilitychange dahil bu olayların sayfaya ulaşması engelleniyor.
    // Yalnız pencere/belge düzeyindeki olaylar yutulur: yakalama aşamasında
    // her şeyi yutmak input/arama kutusu gibi öğelerin blur'unu da öldürüyordu.
    ['visibilitychange', 'webkitvisibilitychange', 'blur', 'pagehide'].forEach(function (ev) {
      var swallow = function (e) {
        if (e.target === window || e.target === document) e.stopImmediatePropagation();
      };
      window.addEventListener(ev, swallow, true);
      document.addEventListener(ev, swallow, true);
    });
  }
  spoofVisibility();

  var adActive = false;
  var savedMuted = false;
  var savedRate = 1;
  var adStartAt = 0;      // reklam modu başlama zamanı
  var adLastPos = -1;     // reklam videosunun son görülen konumu
  var adProgressAt = 0;   // reklam videosunun son ilerleme zamanı
  var adEscapeDone = false;
  var lastSkipClickAt = 0;
  var lastAdSeekAt = 0;
  var stallSince = 0;
  var stallRetries = 0;
  var lastUser = Date.now();

  /* Duraklatma niyeti iki katmanlı:
     - userPause: bizim bekçilerimiz (autoStart, handleStall, reklam) videoyu
       kendiliğinden sürdürmez. Herhangi bir play olayında kalkar.
     - holdPause: Android tarafının (zamanlayıcı, kulaklık, telefon, bildirim,
       video sonu) ya da önceki sayfanın duraklatması: kullanıcı dokunuşu
       olmadan gelen HER play (YouTube autoplay, sıradaki video) anında geri
       duraklatılır. Kullanıcı dokunuşu / __uykuResume kaldırır.
     userPause değişince Android'e bildirilir: sayfa yeniden yüklenirse
     (kurtarma, yenileme) yeni sayfa duraklatılmış başlar. */
  var userPause = false;
  var holdPause = false;
  var pauseOwner = null; // son duraklatmanın sahibi: 'telefon', 'zamanlayıcı', 'kullanıcı'...
  var lastHoldLogAt = 0;
  function setUserPause(on) {
    if (userPause === on) return;
    userPause = on;
    try { if (window.FireTube) window.FireTube.onHold(on); } catch (e) {}
  }
  /* Duraklatılmış açılan sayfada YouTube adresteki t= başlangıcını kendi
     (engellenen) otomatik başlatmasında uygular: devam edilince video 0'dan
     başlıyordu. Başlangıç saklanır, ilk oynatmada o saniyeye atlanır. */
  var bootStart = null;
  try {
    if (window.__uykuHoldBoot) {
      var bu = new URL(location.href);
      var bt = parseInt((bu.searchParams.get('t') || '').replace(/s$/, ''), 10);
      if (bt > 0) bootStart = { vid: bu.searchParams.get('v'), t: bt };
    }
  } catch (e) {}
  function applyBootStart(v) {
    if (!bootStart || !v) return;
    try {
      var vid = new URL(location.href).searchParams.get('v');
      if (vid === bootStart.vid && v.currentTime < bootStart.t - 5) v.currentTime = bootStart.t;
    } catch (e) {}
    bootStart = null;
  }

  /* İç kaydırma alanı (oynatma listesi paneli, alt sayfalar): Android'in
     "aşağı çek-yenile"si yalnız sayfanın kendi kaydırmasını bilir; liste aşağı
     kaydırılmışken yukarı çekmek yenileme sanılıp yakalanıyordu (liste
     yukarı kaymıyor, sayfa yenileniyordu). Dokunuşta parmağın altındaki en
     yakın kayan alanın durumu bildirilir: 0 yok, 1 en üstte, 2 yukarıda içerik
     var. Değişmediyse köprü çağrılmaz. */
  var touchScrollSent = -1;
  function innerScrollState(t) {
    for (var e = t, i = 0; e && e.tagName && i < 40; e = e.parentElement, i++) {
      if (e === document.documentElement || e === document.body) return 0;
      if (e.scrollHeight <= e.clientHeight + 1) continue;
      var oy = '';
      try { oy = getComputedStyle(e).overflowY; } catch (x) {}
      if (/(auto|scroll)/.test(oy)) return e.scrollTop > 0 ? 2 : 1;
    }
    return 0;
  }
  document.addEventListener('touchstart', function (ev) {
    var s = 0;
    try { s = innerScrollState(ev.target); } catch (x) {}
    if (s === touchScrollSent) return;
    touchScrollSent = s;
    try { if (window.FireTube && window.FireTube.touchScroll) window.FireTube.touchScroll(s); } catch (x) {}
  }, { capture: true, passive: true });

  // Önceki sayfadan devralınan duraklatma (ön script daha önce korumaya başladı)
  // Dokunuş inject'ten önce geldiyse kilit (holdPause) kalkmıştır ama niyet
  // (userPause) sürer; Java'nın güncel niyeti eşzamanlı sorulur (yükleme
  // sırasında bildirimden "Oynat"a basılmış olabilir).
  if (window.__uykuHoldBoot) {
    var early = window.__uykuHoldEarly === true;
    window.__uykuHoldEarly = false;
    var javaHold = true;
    try { if (window.FireTube && window.FireTube.isHold) javaHold = window.FireTube.isHold(); } catch (e) {}
    var v0 = q('video');
    var playing0 = !!(v0 && !v0.paused && !v0.ended);
    // Dokunuş yokken "oynuyor" görünen video YouTube'un kendi play() çağrısıdır:
    // olayı henüz dağıtılmadığı için ön scriptin engeli görmedi (niyet silinip
    // video sesli başlıyordu). Kullanıcı yalnız dokunarak ya da medya düğmesiyle oynatır.
    var userPlayed = playing0 && (!early || Date.now() - (window.__uykuUserPlayAt || 0) < 5000);
    if (!javaHold) {
      say('önceki duraklatma bu arada kaldırılmış — kilit yok');
    } else if (userPlayed) {
      // kullanıcı inject gelmeden videoyu oynattı: niyet kalktı
      try { if (window.FireTube) window.FireTube.onHold(false); } catch (e) {}
    } else {
      userPause = true;
      holdPause = early;
      pauseOwner = window.__uykuHoldOwner || 'önceki sayfa';
      if (playing0) { try { v0.pause(); } catch (e) {} }
      say('önceki duraklatma korunuyor (' + pauseOwner + (early ? '' : ', dokunuldu — kilit yok')
          + (playing0 ? ', başlayan oynatma durduruldu' : '') + ')');
    }
  }

  // Geri tuşu / geri hareketi sayfaya dokunuş olarak ulaşmaz: Android tarafı
  // gezinmeden önce bunu çağırır (kullanıcı uyanık → kilit kalkar, niyet sürer)
  window.__uykuWake = function () {
    lastUser = Date.now();
    holdPause = false;
    window.__uykuHoldEarly = false;
  };

  // Kullanıcının son dokunuşu: sistem kaynaklı duraklamaları kullanıcı
  // duraklatmasından ayırt etmek için takip ediliyor. Dokunuş = uyanık:
  // duraklatma kilidi (holdPause) kalkar, userPause play'e kadar sürer.
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      lastUser = Date.now();
      holdPause = false;
    }, { capture: true, passive: true });
  });

  // Kilit açıkken dokunuşsuz play → hemen geri duraklat (diğer play
  // dinleyicilerinden ÖNCE kaydedilir; Android'e "çalıyor" sinyali gitmesin)
  document.addEventListener('play', function (e) {
    if (!e.target || e.target.tagName !== 'VIDEO') return;
    // TV: akıştaki sessiz önizlemeler zayıf kutuda boşuna video çözer; yalnız
    // izleme ve Shorts sayfasında oynatılır
    if (TV && isPreview(e.target)) {
      try { e.target.pause(); } catch (x) {}
      e.stopImmediatePropagation();
      return;
    }
    if (!holdPause) return;
    if (Date.now() - (window.__uykuUserPlayAt || 0) < 5000) { holdPause = false; return; }
    try { e.target.pause(); } catch (x) {}
    e.stopImmediatePropagation();
    if (Date.now() - lastHoldLogAt > 60000) {
      lastHoldLogAt = Date.now();
      say('duraklatma korunuyor (' + pauseOwner + ') — kendiliğinden oynatma engellendi');
    }
  }, true);

  /* Akış önizlemesi: izleme / Shorts sayfası dışında SESSİZ oynayan video (ana
     sayfa, arama, abonelikler: kartlar kendiliğinden oynar). Oynatma sayılmaz:
     "çalıyor" diye bildirildiği için servis başlıyor, ekran açık tutuluyor,
     uygulama arka plana atılınca da oynamayı sürdürüyordu (26 Kas 76 dk, 3 Ara
     84 dk). Sesli çalan video (mini oynatıcı) önizleme değildir. */
  function isPreview(v) {
    return !!v && !!v.muted && !/^\/(watch|shorts)/.test(location.pathname);
  }
  function notifyPlaying() {
    var v = q('video');
    try { if (v && window.FireTube) window.FireTube.onPlaying(!v.paused && !v.ended && !isPreview(v)); } catch (e) {}
  }
  ['play', 'playing', 'pause', 'ended'].forEach(function (ev) {
    document.addEventListener(ev, notifyPlaying, true);
  });

  // Dokunma olmadan gelen kullanıcı duraklatmaları: medya düğmeleri
  // (preinject'teki mediaSession sarmalayıcısı __uykuUserPauseAt'i işaretler)
  document.addEventListener('pause', function (e) {
    // Kilit açıkken gelen pause bizimdir (__uykuPause / kilit dinleyicisi):
    // dokunuş kilidi önceden kaldırdığı için gerçek kullanıcı duraklatması kaçmaz
    if (holdPause) return;
    // akışta gezinirken duran önizleme kullanıcının duraklatması değildir
    if (e && e.target && isPreview(e.target)) return;
    var now = Date.now();
    if (now - lastUser < 5000 || now - (window.__uykuUserPauseAt || 0) < 5000) {
      pauseOwner = 'kullanıcı';
      setUserPause(true);
      say('kullanıcı duraklattı — otomatik devam kapalı');
    }
  }, true);
  document.addEventListener('play', function (e) {
    // önizlemenin başlaması kullanıcının duraklattığı videoyu "oynatıldı" saymaz
    if (e.target && isPreview(e.target)) return;
    pauseOwner = null;
    setUserPause(false);
    if (e.target && e.target.tagName === 'VIDEO') {
      // Java niyeti JS'ten ayrışmış olabilir (önyükleme): her gerçek play eşitler
      try { if (window.FireTube) window.FireTube.onHold(false); } catch (x) {}
      applyBootStart(e.target);
    }
  }, true);

  /* Android tarafı (zamanlayıcı, kulaklık çıkması, telefon, bildirim, video
     sonu) bunu çağırır: düz video.pause() "sistem duraklatması" sanılıp
     autoStart/handleStall tarafından birkaç saniyede geri alınıyordu.
     Video o an çalmıyorsa bile (bitti / autoplay geçişi) kilit kurulur:
     YouTube'un sıradaki play'i engellenir. Dönüş: video çalıyor ya da
     sıradakine geçiyor muydu (telefon bitince sürdürülsün mü). */
  window.__uykuPause = function (reason) {
    reason = reason || 'zamanlayıcı';
    var v = q('video');
    var wasPlaying = !!(v && !v.paused && !v.ended);
    var inTransition = !!(v && !userPause && (v.ended || v.paused));
    // Var olan bir kullanıcı/zamanlayıcı duraklatmasının sahibi değişmez
    if (wasPlaying || inTransition || !userPause
        || (pauseOwner === 'telefon' && reason !== 'telefon')) pauseOwner = reason;
    holdPause = true;
    setUserPause(true);
    if (wasPlaying) v.pause();
    restoreFade();
    say(reason + ': video durduruldu — otomatik devam kapalı');
    return wasPlaying || inTransition;
  };

  /* Arama bitince / bildirimden "Oynat" ile Android tarafı çağırır. Telefonun
     sürdürmesi yalnız duraklatmanın sahibi hâlâ telefonsa yapılır: görüşme
     sırasında zamanlayıcı dolduysa ya da kulaklık çıktıysa video durmuş kalır. */
  window.__uykuResume = function (reason) {
    if (reason === 'telefon bitti' && pauseOwner !== 'telefon') {
      say('telefon bitti ama duraklatma artık ' + pauseOwner + ' — sürdürülmedi');
      return false;
    }
    holdPause = false;
    pauseOwner = null;
    setUserPause(false);
    var v = q('video');
    if (!v || !v.paused || v.ended) return false;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
    say((reason || 'devam') + ': video sürdürüldü');
    return true;
  };

  /* Zamanlayıcının son 60 sn'si: ses yavaşça kısılır (f: 1→0). f>=1 ya da
     duraklatma sesi eski düzeyine döndürür — mobil YouTube'da ses kaydırıcısı
     yok, kısık kalırsa düzeltilemezdi. Telefonun sistem sesine dokunulmaz. */
  var fadeBase = null;
  function restoreFade() {
    var v = q('video');
    if (fadeBase !== null && v) v.volume = fadeBase;
    fadeBase = null;
  }
  window.__uykuFade = function (f) {
    var v = q('video');
    if (!v) return;
    if (f >= 1) { restoreFade(); return; }
    if (adActive) return;
    if (fadeBase === null) fadeBase = v.volume;
    v.volume = Math.max(0, Math.min(1, fadeBase * f));
  };

  /* "Bu video bitince dur": Android tarafı açar (sayfa yenilense de yeniden
     iter). Video bitmeye ~1 sn kala — autoplay sıradakine geçmeden —
     duraklatılır. Canlı yayın (süre sonsuz) ve reklam hariç. */
  var stopAtEnd = false;
  window.__uykuStopAtEnd = function (on) { stopAtEnd = !!on; };
  function finishStopAtEnd() {
    stopAtEnd = false;
    window.__uykuPause('video sonu');
    try { if (window.FireTube) window.FireTube.onStopAtEndDone(); } catch (e) {}
  }
  function checkStopAtEnd() {
    if (!stopAtEnd || adActive) return;
    var v = q('video');
    if (!v || v.paused) return;
    var d = v.duration;
    if (!isFinite(d) || d <= 0) return;
    if (d - v.currentTime <= 1.2) finishStopAtEnd();
  }
  document.addEventListener('timeupdate', function (e) {
    if (stopAtEnd && e.target && e.target.tagName === 'VIDEO') run('videosonu', checkStopAtEnd);
  }, true);
  document.addEventListener('ended', function (e) {
    if (stopAtEnd && !adActive && e.target && e.target.tagName === 'VIDEO') run('videosonu', finishStopAtEnd);
  }, true);

  // Bildirim/kilit ekranı için başlık ve kanal (JSON metni)
  /* Ekran kapalıyken / uygulama arka plandayken en düşük kalite (pil + veri):
     ölçümde ekran kapalıyken de kareler çözülüyordu (~30 kare/sn, 360p).
     YouTube kalite seçimini localStorage'a (yt-player-quality) KALICI yazar:
     kullanıcının özgün tercihi __uykuQualPrev'de saklanır ve birebir geri
     yazılır — uygulama ekran kapalıyken öldürülse de sonraki açılışta düzelir. */
  var QUAL_NAMES = { 1080: 'hd1080', 720: 'hd720', 480: 'large', 360: 'medium', 240: 'small', 144: 'tiny' };
  var lowQuality = false;
  var qualModeKnown = false; // Android kipi bildirene kadar geri yükleme bekler
  function player() { return q('#movie_player') || q('.html5-video-player'); }
  function applyLowQuality() {
    var p = player();
    if (!p || !p.setPlaybackQualityRange || !p.getPlaybackQuality || adActive) return;
    if (localStorage.getItem('__uykuQualPrev') === null) {
      localStorage.setItem('__uykuQualPrev', localStorage.getItem('yt-player-quality') || 'null');
    }
    // oynatıcı yeni kaliteyi birkaç sn sonra raporlar: istek 10 sn'de bir yinelenir
    if (p.getPlaybackQuality() !== 'tiny' && Date.now() - lowRequestedAt > 10000) {
      lowRequestedAt = Date.now();
      p.setPlaybackQualityRange('tiny', 'tiny');
      // günlüğe video başına bir kez: oynatıcı boşken istek sürer, satır tekrarlanmaz
      var key = currentVid() || location.pathname;
      if (key !== lowSaidFor) {
        lowSaidFor = key;
        say('kalite: 144p (ekran kapalı / arka plan)');
      }
    }
  }
  var lowRequestedAt = 0, lowSaidFor = null;
  function restoreQuality() {
    lowRequestedAt = 0; // bir sonraki düşürme hemen uygulanabilsin
    lowSaidFor = null;
    var prev = localStorage.getItem('__uykuQualPrev');
    if (prev === null) return;
    var p = player();
    if (!p || !p.setPlaybackQualityRange) return; // oynatıcı yok: kayıt kalır, sonra
    var h = 0;
    try { h = JSON.parse(JSON.parse(prev).data).quality || 0; } catch (e) {}
    var name = QUAL_NAMES[h] || 'auto';
    p.setPlaybackQualityRange(name, name);
    if (prev === 'null') localStorage.removeItem('yt-player-quality');
    else localStorage.setItem('yt-player-quality', prev);
    localStorage.removeItem('__uykuQualPrev');
    say('kalite: eski ayar geri yüklendi (' + (name === 'auto' ? 'otomatik' : name) + ')');
  }
  function checkQuality() {
    if (!qualModeKnown) return;
    if (lowQuality) applyLowQuality(); else restoreQuality();
  }
  window.__uykuLowQuality = function (on) {
    lowQuality = !!on;
    qualModeKnown = true;
    run('kalite', checkQuality);
  };

  /* SponsorBlock: video değişince Android'e bildirilir; Android topluluk
     veritabanından (gizlilik: yalnız video kimliğinin sha256 öneki gider)
     sponsor / tanıtım / "abone ol" bölümlerini çekip __uykuSegments ile iter.
     Bölüme gelince sonuna atlanır: duraklatılmışken ve reklamda değil, her
     bölüm bir kez (kullanıcı geri sararsa yeniden atlanmaz). */
  var sbVid = null, sbSegs = [], sbDone = {};
  function currentVid() {
    try { return location.pathname === '/watch' ? new URL(location.href).searchParams.get('v') : null; } catch (e) { return null; }
  }
  function checkSponsor() {
    var vid = currentVid();
    if (vid !== sbVid) {
      sbVid = vid;
      sbSegs = [];
      sbDone = {};
      if (vid) { try { if (window.FireTube) window.FireTube.onVideo(vid); } catch (e) {} }
    }
    if (!sbSegs.length || adActive || userPause) return;
    var v = q('video');
    if (!v || v.paused) return;
    var t = v.currentTime;
    for (var i = 0; i < sbSegs.length; i++) {
      var s = sbSegs[i];
      if (!sbDone[i] && t >= s[0] && t < s[1] - 0.5) {
        sbDone[i] = 1;
        v.currentTime = s[1];
        say('SponsorBlock: ' + Math.round(s[1] - s[0]) + ' sn atlandı (' + Math.floor(s[0] / 60) + ':'
            + ('0' + Math.floor(s[0] % 60)).slice(-2) + ')');
      }
    }
  }
  window.__uykuSegments = function (vid, segs) {
    if (vid !== sbVid) return;
    sbSegs = segs || [];
    sbDone = {};
    if (sbSegs.length) say('SponsorBlock: ' + sbSegs.length + ' bölüm bulundu');
  };
  // Android açıp kapatınca: kapanınca bölümler silinir, açılınca yeniden sorulur
  window.__uykuSbReset = function () { sbVid = null; sbSegs = []; sbDone = {}; };
  document.addEventListener('timeupdate', function (e) {
    if (sbSegs.length && e.target && e.target.tagName === 'VIDEO') run('sponsor', checkSponsor);
  }, true);

  // (kanal: sahip simgesinin aria-label'ı "Kanal Adı, 852 B abone. Kanala gidin.")
  window.__uykuMeta = function () {
    var channel = '';
    var icon = q('a.slim-video-owner-icon');
    var aria = icon && icon.getAttribute('aria-label');
    if (aria) channel = aria.split(',')[0].trim();
    if (!channel) {
      var ch = q('.slim-video-information-channel-name, .slim-owner-channel-name');
      channel = ch ? (ch.textContent || '').trim() : '';
    }
    return JSON.stringify({
      title: (document.title || '').replace(/ - YouTube$/, ''),
      channel: channel.slice(0, 80),
      watch: location.pathname === '/watch',
    });
  };

  function handleAd() {
    var p = q('#movie_player') || q('.html5-video-player');
    var v = q('video');
    if (!p || !v) return;
    var ad = (p.classList && p.classList.contains('ad-showing')) ||
             !!q('.ytp-ad-player-overlay, .videoAdUi, .ytp-ad-overlay-close-container');
    if (ad) {
      if (!adActive) {
        adActive = true;
        savedMuted = v.muted;
        savedRate = v.playbackRate || 1;
        adStartAt = Date.now();
        adProgressAt = Date.now();
        adLastPos = -1;
        say('reklam algılandı — ses kısılıp hızlandırılıyor');
        try { if (window.FireTube) window.FireTube.onAdBlocked(); } catch (e) {}
      }
      // Reklamı ağdan engelleyemediysek bile uyandırmasın: sessiz + 16x hız
      v.muted = true;
      try { if (v.playbackRate < 16) v.playbackRate = 16; } catch (e) {}
      // Duraklatılmışken (telefon, zamanlayıcı, kulaklık...) atlama/sarma/kaçış
      // yapılmaz, sayaçlar donar: yoksa 90 sn sonra "reklam takıldı" yenilemesi
      // ya da atla tıklaması duraklatmayı silip videoyu başlatabiliyordu.
      if (userPause && v.paused) {
        adStartAt = Date.now();
        adProgressAt = Date.now();
        adLastPos = v.currentTime;
        return;
      }
      // En hızlı yol: reklamı İNDİRİLMİŞ verinin sonuna atla (veriyi beklemek
      // yok; 16x de arka planda sürer). 2 sn'de bir tekrarlanır, her seferinde
      // daha ileriye atlar. Tam sona atlamak kuyruk indirmeyi bekletiyordu.
      if (Date.now() - lastAdSeekAt > 2000) {
        lastAdSeekAt = Date.now();
        var adDur2 = v.duration;
        var target = 0;
        try {
          var b = v.buffered;
          for (var bi = 0; bi < b.length; bi++) target = Math.max(target, b.end(bi));
        } catch (e) {}
        if (isFinite(adDur2) && adDur2 > 0) target = Math.min(target, adDur2 - 0.2);
        if (target > v.currentTime + 1) {
          try {
            v.currentTime = target;
            say('reklam ileri atlandı → ' + Math.round(target) + '/' +
                Math.round(isFinite(adDur2) ? adDur2 : 0) + ' sn');
          } catch (e) {}
        }
      }
      // Atla düğmesi en fazla 2 sn'de bir tıklanır: daha sık basışta oynatıcı
      // tıklama fırtınasıyla bozulabiliyordu (günlükte 4 sn'de 30+ basış görüldü)
      var skip = q('.ytp-ad-skip-button-modern, .ytp-ad-skip-button, .ytp-skip-ad-button, .videoAdUiSkipButton, .ytp-ad-skip-slot button');
      if (skip && Date.now() - lastSkipClickAt > 2000) {
        lastSkipClickAt = Date.now();
        skip.click();
        say('atla düğmesine basıldı');
      }

      // Reklam-takılma çıkışı: yalnızca reklam videosu OYNIYOR ama ilerlemiyorsa
      // "donuk" sayılır; duraklıysa önce oynatılmaya çalışılır. Çıkışlar
      // uykuReload freninden geçer (döngü olmasın).
      if (v.currentTime > adLastPos + 0.15) {
        adLastPos = v.currentTime;
        adProgressAt = Date.now();
      } else if (v.paused && !userPause) {
        var ap = v.play();
        if (ap && ap.catch) ap.catch(function () {});
      }
      var adTotalMs = Date.now() - adStartAt;
      var adFrozenMs = v.paused ? 0 : Date.now() - adProgressAt;
      if (!adEscapeDone && (adFrozenMs > 30000 || adTotalMs > 90000)) {
        adEscapeDone = true;
        uykuReload('reklam takıldı (toplam ' + Math.round(adTotalMs / 1000) +
            ' sn) — sayfa yenileniyor');
      }
    } else if (adActive) {
      adActive = false;
      adEscapeDone = false;
      v.muted = savedMuted;
      try { v.playbackRate = savedRate; } catch (e) {}
      say('reklam bitti — ses geri açıldı');
    }
  }

  /* Reklama ANINDA tepki: yalnız turlara (ekran kapalıyken saniyede bir)
     güvenilirse sızan reklamın ilk saniyesi tam sesle çalabiliyordu (günlükte
     gece 02-04 arası 4 sızıntı). Medya olayları ve oynatıcının sınıf değişimi
     handleAd'i hemen çağırır; turlar yedek olarak kalır. */
  function safeHandleAd() {
    try { handleAd(); } catch (e) { reportError('handleAd', e); }
  }
  ['loadstart', 'loadedmetadata', 'durationchange', 'play', 'playing'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (e.target && e.target.tagName === 'VIDEO') safeHandleAd();
    }, true);
  });
  // Reklam sürerken oynatıcı hızı/sesi geri alırsa hemen yeniden uygula
  // (yalnız değer farklıysa atanır: kendi atamamız olay döngüsü yaratmaz)
  ['ratechange', 'volumechange'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var v = e.target;
      if (!adActive || !v || v.tagName !== 'VIDEO') return;
      if (!v.muted) v.muted = true;
      try { if (v.playbackRate < 16) v.playbackRate = 16; } catch (x) {}
    }, true);
  });
  /* Sessiz başlama: YouTube mobil sitesi, kullanıcı dokunuşu olmadan baştan
     yüklenen izleme sayfasında videoyu SESSİZ başlatır (dokunuşla açılan
     sesli, aynı sayfa yenilenince sessiz — telefonda doğrulandı). Uygulamanın
     kendi yeniden yüklemeleri (renderer kurtarması, takılma/reklam/hata
     yenilemesi, ağ yeniden denemesi, aşağı çek) bu yüzden gece sesi
     kesiyordu. İzleme sayfasında video kullanıcı kısmadığı hâlde sessizse ses
     açılır; reklam sırasında ve ana sayfa önizlemelerinde yapılmaz. */
  var userMuted = false;
  var lastUnmuteLogAt = 0;
  document.addEventListener('volumechange', function (e) {
    var v = e.target;
    if (adActive || !v || v.tagName !== 'VIDEO') return;
    if (!v.muted) userMuted = false;
    else if (Date.now() - lastUser < 3000) userMuted = true; // YouTube'un sessiz düğmesine dokunuldu
  }, true);
  function checkAutoMuted() {
    // Shorts da: bağlantıyla (dokunuşsuz) açılan ilk kısa video sessiz başlıyordu
    if (!/^\/(watch$|shorts\/)/.test(location.pathname) || adActive || userMuted) return;
    var v = q('video');
    if (!v || !v.muted || v.paused) return;
    var p = player();
    try { if (p && p.unMute) p.unMute(); } catch (e) {}
    v.muted = false;
    if (Date.now() - lastUnmuteLogAt > 60000) {
      lastUnmuteLogAt = Date.now();
      say('video sessiz başlamıştı (dokunuşsuz yükleme) — ses açıldı');
    }
  }

  var observedPlayer = null, playerObserver = null;
  function observePlayer() {
    if (typeof MutationObserver === 'undefined') return;
    var p = q('#movie_player') || q('.html5-video-player');
    if (!p || p === observedPlayer) return;
    if (playerObserver) playerObserver.disconnect();
    playerObserver = new MutationObserver(safeHandleAd);
    playerObserver.observe(p, { attributes: true, attributeFilter: ['class'] });
    observedPlayer = p;
  }

  function handleDialogs() {
    // "Video duraklatıldı. İzlemeye devam edilsin mi?" oynatıcı onayı
    var dlg = q('.ytp-confirm-dialog');
    if (dlg && dlg.clientHeight > 0) {
      var btns = Array.prototype.slice.call(dlg.querySelectorAll('button'));
      var yes = null;
      for (var i = 0; i < btns.length; i++) {
        var t = (btns[i].textContent || '') + ' ' + (btns[i].getAttribute('aria-label') || '');
        if (/devam|continue|reprendre|fortfahren|weiter/i.test(t)) { yes = btns[i]; break; }
      }
      var target = yes || btns[btns.length - 1];
      if (target) { target.click(); say('oynatıcı onay kutusu onaylandı'); }
    }
    // "İzlemeye devam etmek istiyor musun?" sayfa içi onay kutusu
    var ytd = q('ytd-confirm-dialog-renderer');
    if (ytd && /devam|continue|watching|izlemeye/i.test(ytd.textContent || '')) {
      var b = ytd.querySelector('#confirm-button, yt-button-shape button');
      if (b) { b.click(); say('sayfa onay kutusu onaylandı'); }
    }
  }

  // "Uygulamayı aç" / "Open app" butonu ve akıllı bant: hem CSS hem metin eşleyerek gizle
  function hideOpenApp() {
    var sel = 'ytm-mobile-topbar-renderer a, ytm-mobile-topbar-renderer button, ' +
              'ytm-mobile-topbar-renderer [role="button"], ytm-mobile-topbar-renderer ytm-button-renderer, ' +
              '#smart-banner, ytm-smart-banner-renderer, ytm-smart-banner';
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var t = ((el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')).trim();
      if (t.length < 30 && /uygulam|open (the )?app|open in app|app'i aç|appyi aç|get the app/i.test(t)) {
        if (el.style.display !== 'none') say('"uygulamayı aç" ögesi gizlendi');
        el.style.display = 'none';
      }
    }
  }

  /* ---- Oynatma listesinde sıralama ----
     Mobil YouTube sitesi kendi liste sayfasında video eklemeye ve kaldırmaya
     izin verir (satırın ⋮ menüsü) ama sıralamayı hiç sunmaz: sayfa verisinde
     taşıma eylemi yok. Kendi listende satır menüsüne dört seçenek eklenir
     (YouTube'un kendi menü öğesinden kopyalanır, simgesiz). Taşıma YouTube'un
     liste düzenleme isteğiyle yapılır (edit_playlist, ACTION_MOVE_VIDEO_*);
     kimlik başlıkları sayfanın kendi isteklerindekiyle aynı biçimde kurulur.
     Başarılı olunca sayfa yenilenir ve kaydırma konumu korunur. */
  function plPlan(rows, i, kind) {
    var n = rows.length;
    if (n < 2 || i < 0 || i >= n) return null;
    var before = kind === 'top' ? 0 : kind === 'up' ? i - 1 : -1;
    var after = kind === 'bottom' ? n - 1 : kind === 'down' ? i + 1 : -1;
    if (before >= 0 && before < i) {
      return { action: 'ACTION_MOVE_VIDEO_BEFORE', setVideoId: rows[i].s, movedSetVideoIdSuccessor: rows[before].s };
    }
    if (after > i && after < n) {
      return { action: 'ACTION_MOVE_VIDEO_AFTER', setVideoId: rows[i].s, movedSetVideoIdPredecessor: rows[after].s };
    }
    return null;
  }
  function ytCfg(k) { try { return window.ytcfg && window.ytcfg.get ? window.ytcfg.get(k) : null; } catch (e) { return null; } }
  function ytCookie(n) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]+)'));
    return m ? m[1] : null;
  }
  function ytSha1(s) {
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)).then(function (buf) {
      var a = new Uint8Array(buf), h = '';
      for (var i = 0; i < a.length; i++) h += ('0' + a[i].toString(16)).slice(-2);
      return h;
    });
  }
  // YouTube API isteği: sayfanın oturumuyla, aynı origin'e (çerezler başka yere gitmez)
  function ytApi(path, body) {
    var origin = location.origin, ts = Math.floor(Date.now() / 1000);
    var ds = String(ytCfg('DATASYNC_ID') || '').split('||');
    var page = ds[1] ? ds[0] : '', user = ds[1] ? ds[1] : ds[0];
    var sids = [['SAPISIDHASH', ytCookie('SAPISID') || ytCookie('__Secure-3PAPISID')],
                ['SAPISID1PHASH', ytCookie('__Secure-1PAPISID')],
                ['SAPISID3PHASH', ytCookie('__Secure-3PAPISID')]].filter(function (x) { return !!x[1]; });
    if (!sids.length) return Promise.reject(new Error('oturum açık değil'));
    return Promise.all(sids.map(function (x) {
      return ytSha1((user ? user + ' ' : '') + ts + ' ' + x[1] + ' ' + origin).then(function (h) {
        return x[0] + ' ' + ts + '_' + h + (user ? '_u' : '');
      });
    })).then(function (auth) {
      var hd = {
        'Content-Type': 'application/json', 'Authorization': auth.join(' '), 'X-Origin': origin,
        'X-Goog-AuthUser': String(ytCfg('SESSION_INDEX') || 0), 'X-Youtube-Bootstrap-Logged-In': 'true',
        'X-Youtube-Client-Name': String(ytCfg('INNERTUBE_CONTEXT_CLIENT_NAME') || ''),
        'X-Youtube-Client-Version': String(ytCfg('INNERTUBE_CONTEXT_CLIENT_VERSION') || '')
      };
      if (page) hd['X-Goog-PageId'] = page;
      if (ytCfg('VISITOR_DATA')) hd['X-Goog-Visitor-Id'] = ytCfg('VISITOR_DATA');
      var b = { context: ytCfg('INNERTUBE_CONTEXT') };
      for (var k in body) b[k] = body[k];
      return fetch('/youtubei/v1/' + path + '?prettyPrint=false',
          { method: 'POST', credentials: 'include', headers: hd, body: JSON.stringify(b) });
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }
  // Listenin güncel sırası: [{v: videoId, s: setVideoId}] (uzun listede devam sayfalarıyla)
  function plFetchRows(list) {
    var rows = [];
    function collect(o, depth) {
      var token = null;
      if (!o || typeof o !== 'object' || depth > 40) return null;
      if (o.playlistVideoRenderer) {
        rows.push({ v: o.playlistVideoRenderer.videoId, s: o.playlistVideoRenderer.setVideoId });
        return null;
      }
      if (o.continuationItemRenderer) {
        var m = /"continuationCommand":\{"token":"([^"]+)"/.exec(JSON.stringify(o.continuationItemRenderer));
        return m ? m[1] : null;
      }
      for (var k in o) token = collect(o[k], depth + 1) || token;
      return token;
    }
    function page(body, left) {
      return ytApi('browse', body).then(function (j) {
        var token = collect(j, 0);
        return token && left > 0 ? page({ continuation: token }, left - 1) : rows;
      });
    }
    return page({ browseId: 'VL' + list }, 30);
  }
  var plRow = null, plRowAt = 0, plBusy = false;
  var PL_MOVES = [['top', 'En üste taşı'], ['up', 'Bir yukarı taşı'], ['down', 'Bir aşağı taşı'], ['bottom', 'En alta taşı']];
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('ytm-playlist-video-renderer button') : null;
    if (b) { plRow = b.closest('ytm-playlist-video-renderer'); plRowAt = Date.now(); }
  }, true);
  function plToast(m) { try { if (window.FireTube && window.FireTube.toast) window.FireTube.toast(m); } catch (e) {} }
  function plMove(kind, label) {
    if (plBusy || !plRow) return;
    var list, vid, idx;
    try {
      list = new URL(location.href).searchParams.get('list');
      var u = new URL(plRow.querySelector('a[href*="/watch"]').href);
      vid = u.searchParams.get('v');
      idx = parseInt(u.searchParams.get('index'), 10) - 1;
    } catch (e) {}
    if (!list || !vid) return;
    plBusy = true;
    if (label) label.textContent = 'Taşınıyor…';
    plFetchRows(list).then(function (rows) {
      var i = rows[idx] && rows[idx].v === vid ? idx : -1;
      for (var k = 0; i < 0 && k < rows.length; k++) if (rows[k].v === vid) i = k;
      if (i < 0) throw new Error('video listede bulunamadı');
      var act = plPlan(rows, i, kind);
      if (!act) throw new Error('video zaten orada');
      return ytApi('browse/edit_playlist', { playlistId: list, actions: [act] });
    }).then(function (j) {
      if (!j || j.status !== 'STATUS_SUCCEEDED') throw new Error((j && j.status) || 'yanıt yok');
      say('liste: video taşındı (' + kind + ')');
      try { sessionStorage.setItem('__uykuPlScroll', JSON.stringify({ list: list, y: window.scrollY || 0 })); } catch (e) {}
      location.reload();
    }).catch(function (e) {
      plBusy = false;
      say('liste: video taşınamadı (' + kind + ') — ' + (e && e.message));
      plToast('Taşınamadı: ' + (e && e.message));
      if (label) label.textContent = 'Taşınamadı';
    });
  }
  // Açık satır menüsüne taşıma seçeneklerini ekler (yalnız kendi listende:
  // menüde "listeden kaldır" hizmet öğesi varsa)
  function plMenu() {
    if (location.pathname !== '/playlist' || !plRow || Date.now() - plRowAt > 120000) return;
    var box = q('.bottom-sheet-media-menu-item');
    if (!box || box.querySelector('[data-uyku-tasi]')) return;
    var items = box.querySelectorAll('ytm-menu-service-item-renderer');
    var del = null;
    for (var i = 0; i < items.length; i++) {
      if (/listesinden kaldır|remove from/i.test(items[i].textContent || '')) del = items[i];
    }
    if (!del) return;
    PL_MOVES.forEach(function (mv) {
      var it = del.cloneNode(true);
      it.setAttribute('data-uyku-tasi', mv[0]);
      var ic = it.querySelector('c3-icon');
      // simge yok (boşluğu hizayı korur). innerHTML kullanılmaz: YouTube'un
      // Trusted Types kuralı metin atamasını reddeder
      while (ic && ic.firstChild) ic.removeChild(ic.firstChild);
      var tx = it.querySelector('[role="text"]') || it.querySelector('button') || it;
      tx.textContent = mv[1];
      it.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        plMove(mv[0], tx);
      }, true);
      box.appendChild(it);
    });
    // Sayfa menü yüksekliğini ilk içeriğe göre sabitliyor: yeni seçenekler
    // kaydırmadan görünsün (ekrana sığdığı kadar)
    var wrap = box.closest('.ytSpecBottomSheetLayoutContentWrapper');
    if (wrap) {
      var add = Math.min(wrap.scrollHeight - wrap.clientHeight, window.innerHeight - 84 - wrap.clientHeight);
      if (add > 0) {
        wrap.style.maxHeight = (wrap.clientHeight + add) + 'px';
        wrap.style.height = wrap.style.maxHeight;
      }
    }
  }
  // Taşımadan sonraki yenilemede kaydırma konumu geri gelir
  try {
    var plSaved = JSON.parse(sessionStorage.getItem('__uykuPlScroll') || 'null');
    sessionStorage.removeItem('__uykuPlScroll');
    if (plSaved && plSaved.y > 0 && location.pathname === '/playlist'
        && new URL(location.href).searchParams.get('list') === plSaved.list) {
      var plTries = 0;
      var plRestore = function () {
        if (document.documentElement.scrollHeight >= plSaved.y + window.innerHeight * 0.6) {
          window.scrollTo(0, plSaved.y);
        } else if (++plTries < 20) setTimeout(plRestore, 300);
      };
      setTimeout(plRestore, 300);
    }
  } catch (e) {}

  // "Uygulamada aç" tarzı bantları gizle
  /* Akışta yalnız videolar: topluluk gönderileri, anketler, anket/geri bildirim
     kutuları, oyunlar (Playables) ve tanıtım bantları, içindeki üst düzey akış
     öğesiyle birlikte gizlenir (boşluk kalmasın). Shorts ve video rafları kalır;
     bir kanalın kendi Gönderiler sekmesine dokunulmaz. */
  var NON_VIDEO = 'ytm-backstage-post-thread-renderer,ytm-backstage-post-renderer,ytm-post-renderer,' +
      'yt-post-header,ytm-backstage-poll-renderer,ytm-poll-renderer,yt-poll-view-model,' +
      'ytm-inline-survey-renderer,ytm-survey-renderer,ytm-feed-nudge-renderer,' +
      'ytm-statement-banner-renderer,ytm-brand-video-singleton-renderer,ytm-mini-game-card-view-model,' +
      'ytm-playables-shelf-renderer,ytm-banner-promo-renderer,ytm-mealbar-promo-renderer,' +
      'ytm-merch-shelf-renderer,ytm-ticket-shelf-renderer';
  var NV_WRAP = 'ytm-rich-section-renderer,ytm-rich-item-renderer,ytm-item-section-renderer';
  var NV_VIDEO = 'yt-lockup-view-model,ytm-video-with-context-renderer,ytm-compact-video-renderer,' +
      'ytm-media-item,ytm-compact-radio-renderer,ytm-compact-playlist-renderer,ytm-playlist-video-renderer,' +
      'ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-item-renderer,ytm-reel-shelf-renderer';
  // kapta, öğenin kendi içindekiler dışında video kartı var mı
  function nvOtherVideo(box, el) {
    var c = box.querySelectorAll(NV_VIDEO);
    for (var i = 0; i < c.length; i++) if (!el.contains(c[i])) return true;
    return false;
  }
  var nonVideoSaid = false;
  function hideNonVideo() {
    // kanalın Gönderiler sekmesi ve gönderinin kendi sayfası (/post/<kimlik>): kullanıcı açtı
    if (/\/(post|posts|community)(\/|$)/.test(location.pathname)) return;
    var found = document.querySelectorAll(NON_VIDEO);
    var n = 0;
    for (var i = 0; i < found.length; i++) {
      var el = found[i];
      var box = el.closest(NV_WRAP);
      var target = box || el;
      /* Sarmalayıcı genel bir kapsa (videolarla aynı bölüm) bütün liste gizleniyordu:
         yalnız öğenin, video içermeyen en geniş atası gizlenir. Videolar bölüme
         sonradan eklendiyse önceden gizlenen bölüm geri açılır. */
      if (box && nvOtherVideo(box, el)) {
        if (box.__uykuNv) { box.__uykuNv = 0; box.style.display = ''; }
        target = el;
        while (target.parentElement && target.parentElement !== box
            && !nvOtherVideo(target.parentElement, el)) target = target.parentElement;
      }
      if (target.style.display === 'none') continue;
      target.style.display = 'none';
      if (target === box) box.__uykuNv = 1;
      n++;
    }
    if (n && !nonVideoSaid) {
      nonVideoSaid = true;
      say('akıştan video dışı öğe gizlendi (gönderi/anket vb.)');
    }
  }

  function hideClutter() {
    if (document.getElementById('uyku-style')) return;
    var st = document.createElement('style');
    st.id = 'uyku-style';
    st.textContent = '#smart-banner,.smart-banner,ytm-smart-banner,ytm-smart-banner-renderer,' +
        '#masthead-ad,ytd-promoted-sparkles-web-renderer{display:none !important;}';
    document.documentElement.appendChild(st);
  }

  function handleStall() {
    var v = q('video');
    // duran önizleme "beklenmedik duraklama" değildir (arka planda biz durdururuz)
    if (!v || isPreview(v)) { stallSince = 0; return; }
    if (v.paused && !v.ended && !adActive && !userPause && v.readyState >= 2
        && Date.now() - lastUser > 60000) {
      if (!stallSince) {
        stallSince = Date.now();
      } else if (Date.now() - stallSince > 15000 && stallRetries < 8) {
        stallSince = 0;
        stallRetries++;
        say('video beklenmedik durmuş — devam ettiriliyor');
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
    } else if (!v.paused) {
      stallSince = 0;
      stallRetries = 0;
    }
  }

  // Video kendiliğinden başlamazsa (mweb bazen duraklatılmış açar) otomatik başlat.
  // Denemeler en az 3 sn arayla: ekran kapanınca oluşan tek seferlik duraklamaları
  // yakalayıp sessizce telafi etsin.
  var autoStartTries = 0;
  var autoStartLastAt = 0;
  function autoStart() {
    if (location.pathname !== '/watch') return;
    var v = q('video');
    var now = Date.now();
    if (v && v.paused && !v.ended && !userPause && !adActive && v.readyState >= 2
        && autoStartTries < 10 && now - lastUser > 4000
        && now - autoStartLastAt > 3000) {
      autoStartTries++;
      autoStartLastAt = now;
      say('otomatik başlatma deneniyor (' + autoStartTries + ')');
      var p = v.play();
      if (p && p.catch) p.catch(function (e) { say('başlatma reddedildi: ' + (e && e.name)); });
    }
    if (!v || !v.paused) autoStartTries = 0;
  }

  /* Ölü oynatıcı: izleme sayfasında video hiç yüklenmemiş (veri yok, duraklı)
     kalmışsa ve bunu kullanıcı istememişse hiçbir bekçi devreye girmiyordu —
     handleStall ve autoStart veri (readyState >= 2) ister, handleBufferStall
     duraklıyı atlar. 11 Kas 03:03 ve 14 Kas 01:31: ağ sorununda sayfa kullanıcı
     dönene kadar sessiz kaldı. Önce oynatıcıya "oynat" denir (8. ve 20. sn:
     sıradaki video yüklenip başlatılmadıysa), 60 sn'de sayfa yenilenir. Aynı
     video için en çok 2 yenileme: oynatılamayan video döngüye girmesin.
     Kullanıcı az önce dokunduysa (uyanık) elinin altında yenilenmez. */
  var deadSince = 0, deadKicks = 0, deadAskedAt = 0, deadSkipSaid = null;
  /* Oynatıcı videonun oynatılamadığını bildiriyorsa (üyelere özel, giriş / yaş
     duvarı, kaldırılmış, başlamamış ön gösterim) boş oynatıcı doğrudur: "oynat"
     komutu ve yenileme bir şeyi düzeltmez (10 dk'lık yenileme hakkını harcar).
     Sıradaki video yüklenirken oynatıcıda öncekinin yanıtı kalır: kimlik uyuşmalı. */
  function unplayable() {
    try {
      var p = player();
      var r = p && p.getPlayerResponse ? p.getPlayerResponse() : null;
      var s = r && r.playabilityStatus && r.playabilityStatus.status;
      if (!s || s === 'OK') return null;
      var id = r.videoDetails && r.videoDetails.videoId;
      return !id || id === currentVid() ? s : null;
    } catch (e) {
      return null;
    }
  }
  function handleDeadPlayer() {
    var v = q('video');
    var dead = location.pathname === '/watch' && !adActive && !userPause
        && (!v || (v.paused && !v.ended && v.readyState < 2));
    var why = dead ? unplayable() : null;
    if (why) {
      dead = false;
      var skipKey = (currentVid() || '') + ':' + why;
      if (skipKey !== deadSkipSaid) {
        deadSkipSaid = skipKey;
        say('video oynatılamıyor (' + why + ') — oynatıcı boş ama yenilenmeyecek');
      }
    }
    if (!dead) { deadSince = 0; deadKicks = 0; deadAskedAt = 0; return; }
    var now = Date.now();
    if (!deadSince) { deadSince = now; return; }
    var ms = now - deadSince;
    if (deadKicks < 2 && ms >= (deadKicks ? 20000 : 8000) && now - lastUser > 4000) {
      deadKicks++;
      var p = player();
      if (p && p.playVideo) {
        say('video yüklenmedi (' + Math.round(ms / 1000) + ' sn) — oynat komutu gönderildi');
        try { p.playVideo(); } catch (e) {}
      }
      return;
    }
    if (ms < 60000 || now - lastUser < 30000) return;
    if (deadAskedAt && now - deadAskedAt < 180000) return;
    deadAskedAt = now;
    var vid = currentVid() || '';
    var rec = {};
    try { rec = JSON.parse(sessionStorage.getItem('__uykuDead') || '{}') || {}; } catch (e) {}
    var n = rec.vid === vid ? (rec.n || 0) : 0;
    if (n >= 2) return;
    // yalnız yeni istek sayılır: bekleyen isteğin (ağ yok / mandal) yinelenmesi hak harcamaz
    if (uykuReload('oynatıcı ' + Math.round(ms / 1000) + ' sn\'dir boş (video yüklenmedi) — sayfa yenileniyor') === true) {
      try { sessionStorage.setItem('__uykuDead', JSON.stringify({ vid: vid, n: n + 1 })); } catch (e) {}
    }
  }

  /* Tüm otomatik yenilemeler buradan geçer: 10 dakikada en fazla 3 kez.
     (Yanlış tetiklenme durumunda bile yenileme döngüsüne girilmesin.)
     Bekçiler yenileme gerçekleşene kadar her turda çağırır; istek bir kez
     işlenir (mandal). Mandalsızken tek takılma 3 hakkın üçünü de harcıyor
     (30 Eki 01:43: aynı satır 3 kez), sonraki 10 dk hiçbir yenileme
     yapılamıyordu. Yönlendirme gerçekleşmezse (yeni belge gelmedi, sayfa hâlâ
     ayakta) mandal 3 dk sonra kalkar.
     Dönüş: true = yeni istek alındı (yenilenecek ya da ağ bekleniyor),
     'bekliyor' = önceki istek sürüyor, false = sınır doldu. */
  var reloadAskedAt = 0, reloadWaitsOnline = false, reloadRefusedSaidAt = 0;
  function uykuReload(reason) {
    var now = Date.now();
    if (reloadAskedAt) {
      // ağ bekleniyorsa bağlantı gelene kadar; 'online' olayı kaçtıysa aşağıdan sürer
      if (reloadWaitsOnline ? navigator.onLine === false : now - reloadAskedAt < 180000) return 'bekliyor';
    }
    var times = [];
    try { times = JSON.parse(sessionStorage.getItem('__uykuRL') || '[]'); } catch (e) {}
    times = times.filter(function (t) { return now - t < 600000; });
    if (times.length >= 3) {
      if (now - reloadRefusedSaidAt > 60000) {
        reloadRefusedSaidAt = now;
        say('otomatik yenileme sınırı doldu (10 dk/3) — yenilenmedi: ' + reason);
      }
      return false;
    }
    times.push(now);
    try { sessionStorage.setItem('__uykuRL', JSON.stringify(times)); } catch (e) {}
    reloadAskedAt = now;
    reloadWaitsOnline = false;
    var target = resumeUrl();
    var go = function () {
      if (target) location.replace(target); else location.reload();
    };
    // Ağ yokken yenilemek WebView'i hata sayfasında bırakıyordu: bağlantıyı bekle
    // (navigator.onLine'ı Android tarafı ağ durumuna göre günceller)
    if (navigator.onLine === false) {
      reloadWaitsOnline = true;
      say(reason + ' — ağ yok, bağlantı gelince yenilenecek');
      window.addEventListener('online', function once() {
        window.removeEventListener('online', once);
        if (!reloadWaitsOnline) return; // bu arada başka yoldan yenilendi
        reloadWaitsOnline = false;
        reloadAskedAt = Date.now(); // mandal bağlantının geldiği andan sayılır
        setTimeout(go, 1500);
      });
      return true;
    }
    say(reason + (target ? ' (kaldığı yerden: ' + target.replace(/.*[?&]t=/, 't=') + ')' : ''));
    setTimeout(go, 1200);
    return true;
  }

  /* Yenilemede kaldığın saniyeden devam: izleme geçmişi kapalıysa video
     baştan başlıyordu (günlükte 43. dk → 4. dk). Shorts, canlı yayın ve
     reklam sırasında (konum reklamın konumu) uygulanmaz. */
  function resumeUrl() {
    try {
      var v = q('video');
      if (location.pathname !== '/watch' || (v && v.ended)) return null;
      var u = new URL(location.href);
      var t;
      if (v && !adActive && isFinite(v.duration) && v.duration > 0) {
        t = Math.floor(v.currentTime) - 3;
      } else {
        // Reklam sırasında v.currentTime reklamın konumu; oynatıcı boşken
        // (kaynak düştü, video öğesi yok) konum hiç yok: son içerik konumu
        // kullanılır (aynı video, 10 dk'dan taze). Canlı yayında kayıt tutulmaz.
        if (lastContent.vid !== u.searchParams.get('v') || Date.now() - lastContent.at > 600000) return null;
        t = Math.floor(lastContent.t) - 3;
      }
      if (t < 10) return null;
      u.searchParams.set('t', t + 's');
      return u.toString();
    } catch (e) {
      return null;
    }
  }

  // Reklam dışı son içerik konumu (reklam kaçışı yenilemesinde kullanılır)
  var lastContent = { vid: null, t: 0, at: 0 };
  document.addEventListener('timeupdate', function (e) {
    var v = e.target;
    if (adActive || !v || v.tagName !== 'VIDEO' || location.pathname !== '/watch') return;
    if (!isFinite(v.duration) || v.duration <= 0 || v.currentTime < 1) return;
    try {
      lastContent = { vid: new URL(location.href).searchParams.get('v'), t: v.currentTime, at: Date.now() };
    } catch (x) {}
  }, true);

  /* Akış takılması (ses gider, sonra bazen döner bazen dönmez): oynarken
     pozisyon ilerlemiyorsa önce küçük bir dürtme, düzelmezse sayfa yenileme. */
  var lastPos = -1, lastAdvanceAt = Date.now(), lastNudgeAt = 0, lastVideoEl = null;
  function handleBufferStall() {
    var v = q('video');
    // önizleme takılırsa sayfa yenilenmez: bekçi yalnız gerçek oynatma içindir
    if (!v || isPreview(v)) { lastAdvanceAt = Date.now(); lastPos = -1; lastVideoEl = null; return; }
    // Video elementi değiştiyse (yeni video) sayaç sıfırlanmalı — yoksa
    // "ilerlemiyor" sanılıp her videoda hatalı yenileme yapılırdı.
    if (v !== lastVideoEl) {
      lastVideoEl = v;
      lastPos = v.currentTime;
      lastAdvanceAt = Date.now();
      return;
    }
    var pos = v.currentTime;
    if (pos > lastPos + 0.2) {
      lastPos = pos;
      lastAdvanceAt = Date.now();
      return;
    }
    if (pos < lastPos - 2) { // yeni video ya da geri sarma: takılma değil
      lastPos = pos;
      lastAdvanceAt = Date.now();
      return;
    }
    // Duraklatılmış/reklamdaki süre takılma sayılmaz: sayaç burada tazelenir,
    // yoksa uzun bir duraklatmadan sonra devam edince hemen "takıldı" sanılıyordu.
    if (v.paused || adActive || userPause) {
      lastPos = pos;
      lastAdvanceAt = Date.now();
      return;
    }
    var stuckMs = Date.now() - lastAdvanceAt;
    if (stuckMs > 45000 && Date.now() - lastNudgeAt > 30000) {
      lastNudgeAt = Date.now();
      say('akış takıldı (' + Math.round(stuckMs / 1000) + ' sn) — dürtülüyor');
      try { v.currentTime = pos + 0.25; } catch (e) {}
      // Dürtmenin kendi atlaması ilerleme sayılmasın: sayılınca sayaç her
      // dürtmede sıfırlanıyor, 150 sn'lik yenilemeye hiç varılmıyordu
      // (24 Eki: reklamdan sonra yüklenmeyen videoda 58 dk sessizlik).
      lastPos = v.currentTime;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    } else if (stuckMs > 150000) {
      uykuReload('akış 2,5 dakikadır takılı — sayfa yenileniyor');
    }
  }

  /* Ölümcül video hatası (ağ/çözüme hatası): oynatıcı simsiyah kalır;
     birkaç saniye sonra sayfa yenilenip kaldığı yerden sürdürülür. */
  document.addEventListener('error', function (e) {
    var t = e.target;
    // kod 1 (aborted) zararsızdır; 2-4 (ağ/çözüme/kaynak) ölümcül
    if (t && t.tagName === 'VIDEO' && t.error && t.error.code !== 1) {
      if (userPause) { say('video hatası kod=' + t.error.code + ' — duraklatılmış, yenilenmedi'); return; }
      say('video hatası kod=' + t.error.code + ' — 5 sn sonra sayfa yenilenecek');
      setTimeout(function () {
        if (!userPause) uykuReload('video hatası kod=' + t.error.code);
      }, 5000);
    }
  }, true);

  /* Video bitince müdahale YOK: YouTube'un kendi autoplay ayarı kapalıysa
     video bitince durması doğrudur; açıksa YouTube kendisi sıradakine geçer. */

  /* Teşhis: otomatik geçişte sıradaki videonun kaç saniye sonra başladığı
     (aradaki sessizlik) günlüğe yazılır — dakikalık nabızdan yalnız tahmin
     edilebiliyordu. Kullanıcı kendi geçtiyse ya da aynı video yeniden
     oynadıysa yazılmaz; araya reklam girdiyse süre içeriğin başlamasına kadardır. */
  var endedAt = 0, endedVid = null;
  document.addEventListener('ended', function (e) {
    if (adActive || !e.target || e.target.tagName !== 'VIDEO' || location.pathname !== '/watch') return;
    endedAt = Date.now();
    endedVid = currentVid();
  }, true);
  document.addEventListener('playing', function (e) {
    if (!endedAt || adActive || !e.target || e.target.tagName !== 'VIDEO') return;
    var gap = Date.now() - endedAt, from = endedVid, vid = currentVid();
    var touched = lastUser >= endedAt;
    endedAt = 0;
    endedVid = null;
    if (touched || !vid || vid === from || location.pathname !== '/watch') return;
    say('geçiş: sıradaki video ' + Math.round(gap / 1000) + ' sn sonra başladı' + (e.target.muted ? ' (sessiz)' : ''));
  }, true);

  /* Güvence süpürmesi: YouTube kendi verisini sonradan yeniden atayıp
     reklam alanlarını geri getirebilir (ön script'in setter tuzağını
     defineProperty ile ezerek). Her turda ucuzca kontrol edilir. */
  function sweepPlayerResponse() {
    try {
      var y = window.ytInitialPlayerResponse;
      if (y && (y.adPlacements || y.adSlots)) {
        delete y.adPlacements;
        delete y.adSlots;
        delete y.adBreakHeartbeatParams;
        say('geç gelen player verisinden reklam alanları silindi');
      }
    } catch (e) {}
  }

  /* ---- Android TV kutusu: kumanda ----
     Kutu dokunmatik ekranı var diye bildirdiği için WebView'in kendi uzamsal
     gezinmesi kapalıydı: yön tuşları sayfada hiçbir şeyi seçmiyordu.
     - Yön tuşları en yakın tıklanabilir öğeye geçer (mavi çerçeve), Tamam tıklar.
       Açık bir menü/alt sayfa varsa gezinme onun içinde kalır. Üst çubuktan
       da yukarı basılınca odak 🛡 rozetine (uygulama menüsü) geçer.
     - İzleme sayfası tam ekran açılır: Tamam oynat/duraklat, sol/sağ 10 sn
       (basılı tutunca 30 sn), yukarı süreyi gösterir, aşağı ve Geri tam
       ekrandan çıkar (oynatıcı seçili kalır, Tamam yeniden tam ekran).
     - Zayıf kutuda sürekli CSS animasyonları ekran çizimini boşta %25
       işlemciyle meşgul ediyordu: animasyonlar anlık yapılır. */
  var TV_SEL = 'a[href],button,input,textarea,select,[role="button"],[role="link"],[role="tab"],' +
      '[role="menuitem"],[role="option"],[role="checkbox"],[role="radio"],[tabindex]:not([tabindex="-1"])';
  var TV_DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
                  Up: 'up', Down: 'down', Left: 'left', Right: 'right' };
  var TV_CODES = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
  var tvCur = null, tvFull = false, tvPath = location.pathname, tvAutoFor = null, tvOsdTimer = 0;
  var tvColX = null;

  function tvSetup() {
    var st = document.createElement('style');
    st.id = 'uyku-tv';
    st.textContent =
      '*,*::before,*::after{animation-duration:.001s!important;animation-iteration-count:1!important;' +
      'animation-delay:0s!important;transition-duration:.001s!important;transition-delay:0s!important}' +
      '#uyku-odak-kutu{position:fixed;z-index:2147483500;pointer-events:none;box-sizing:border-box;' +
      'border:4px solid #3ea6ff;border-radius:12px;box-shadow:0 0 0 2px rgba(0,0,0,.6),0 0 18px rgba(62,166,255,.6);display:none}' +
      'html.uyku-tam,html.uyku-tam body{overflow:hidden!important}' +
      'html.uyku-tam #player-container-id{position:fixed!important;left:0!important;top:0!important;' +
      'width:100vw!important;height:100vh!important;max-height:none!important;margin:0!important;' +
      'padding:0!important;transform:none!important;z-index:2147483000!important;background:#000!important}' +
      'html.uyku-tam #player-container-id #player,html.uyku-tam #movie_player,html.uyku-tam .html5-video-container' +
      '{width:100%!important;height:100%!important;max-height:none!important;padding:0!important}' +
      'html.uyku-tam #movie_player video{width:100%!important;height:100%!important;left:0!important;' +
      'top:0!important;object-fit:contain!important}' +
      '#uyku-osd{position:fixed;left:50%;bottom:8%;transform:translateX(-50%);z-index:2147483600;' +
      'background:rgba(0,0,0,.75);color:#fff;font:500 22px Roboto,Arial,sans-serif;padding:10px 22px;' +
      'border-radius:24px;pointer-events:none;display:none;white-space:nowrap}';
    (document.head || document.documentElement).appendChild(st);
    // ön script'in kapısı YouTube'dan önce kayıtlı: tuşlar oradan gelir; yoksa
    // (ön script eklenemedi) kendi dinleyicimiz
    window.__uykuTvKeydown = tvKey;
    if (!window.__firePreTv) window.addEventListener('keydown', tvKey, true);
    // seçim çerçevesi kaydırmada öğeyle birlikte gitsin (iç kaydırma alanları dahil)
    window.addEventListener('scroll', tvPlace, { capture: true, passive: true });
    window.addEventListener('resize', tvPlace);
  }

  /* Seçim çerçevesi ayrı bir kutu: öğenin kendi outline'ı video katmanının
     altında kalıyor, kartlarda da taşma gizlemesiyle kırpılıyordu. */
  var tvBox = null, tvAway = false;
  function tvPlace() {
    if (!TV) return;
    if (!tvBox || !document.contains(tvBox)) {
      tvBox = document.createElement('div');
      tvBox.id = 'uyku-odak-kutu';
      document.documentElement.appendChild(tvBox);
    }
    var r = tvCur && !tvFull && !tvAway && document.contains(tvCur) ? tvRect(tvCur) : null;
    if (!r || r.width < 1 || r.height < 1) { tvBox.style.display = 'none'; return; }
    tvBox.style.cssText = 'display:block;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width
        + 'px;height:' + r.height + 'px';
  }

  function tvOnWatch() { return location.pathname === '/watch' && !!q('video'); }
  function tvPlayerEl() { return q('#player-container-id') || player(); }
  function tvRect(el) { return el.getBoundingClientRect(); }
  function tvUsable(el, r) {
    return r.width >= 6 && r.height >= 6 && !el.disabled && !el.closest('[aria-hidden="true"],[hidden]');
  }
  // Sabit üst/alt çubuk: içerikte gezinirken yalnız o yönde başka öğe yoksa seçilir
  function tvBar(el) {
    if (el.closest('ytm-pivot-bar-renderer')) return 'alt';
    return el.closest('ytm-mobile-topbar-renderer,#header-bar,ytm-feed-filter-chip-bar-renderer') ? 'ust' : '';
  }
  function tvScope() {
    // (ytm-bottom-sheet-renderer menüyü açan düğmenin sarmalayıcısı: katman değil)
    var m = document.querySelectorAll('[role="dialog"],bottom-sheet-container,dialog[open],' +
        'ytm-menu-popup-renderer,tp-yt-iron-dropdown');
    for (var i = m.length - 1; i >= 0; i--) {
      var r = tvRect(m[i]);
      if (r.width > 100 && r.height > 60 && m[i].querySelector(TV_SEL)) return m[i];
    }
    return document;
  }
  // Video kartı tek durak: içindeki başlık, ⋮ ve kanal resmi ayrı ayrı seçilince
  // aşağı/yukarı çapraz kayıyordu. Tamam kartın bağlantısını açar.
  var TV_CARDS = 'ytm-rich-item-renderer,yt-lockup-view-model,ytm-video-with-context-renderer,' +
      'ytm-compact-video-renderer,ytm-media-item,ytm-compact-radio-renderer,ytm-compact-playlist-renderer,' +
      'ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-item-renderer,' +
      'ytm-playlist-video-renderer,ytm-compact-channel-renderer,ytm-backstage-post-thread-renderer';
  function tvCandidates() {
    var scope = tvScope();
    var raw = scope.querySelectorAll(TV_SEL), list = [], cards = [];
    for (var i = 0; i < raw.length; i++) {
      // raf başlığındaki ⋮ (ör. Shorts rafı): gereksiz durak, aşağı inerken araya giriyordu
      if (/^(daha fazla işlem|işlem menüsü|more actions|action menu)$/i.test(raw[i].getAttribute('aria-label') || '')
          && raw[i].closest('yt-section-header-view-model,yt-shelf-header-layout')) continue;
      var card = scope === document ? raw[i].closest(TV_CARDS) : null;
      if (!card) list.push(raw[i]);
      else if (cards.indexOf(card) < 0) { cards.push(card); list.push(card); }
    }
    var pl = scope === document && tvOnWatch() ? tvPlayerEl() : null;
    if (pl) {
      // oynatıcının kendi düğmeleri yerine oynatıcı tek öğe: tuşları biz yönetiyoruz
      list = list.filter(function (el) { return !pl.contains(el); });
      list.push(pl);
    }
    return list;
  }
  function tvDefault(list) {
    if (tvOnWatch()) return tvPlayerEl();
    var best = null, bs = Infinity, big = false;
    for (var i = 0; i < list.length; i++) {
      var el = list[i], r = tvRect(el);
      if (!tvUsable(el, r) || tvBar(el) || r.bottom < 0 || r.top > innerHeight) continue;
      // önce büyük öğeler (video kartları), yoksa ilk görünen öğe
      var isBig = r.width * r.height >= 10000;
      if (big && !isBig) continue;
      var s = r.top * 4 + r.left;
      if ((isBig && !big) || s < bs) { bs = s; best = el; big = big || isBig; }
    }
    return best;
  }
  function tvSelect(el) {
    if (!el) return;
    if (tvCur && tvCur !== el) tvCur.classList.remove('uyku-odak');
    tvCur = el;
    tvAway = false;
    el.classList.add('uyku-odak');
    try { el.focus({ preventScroll: true }); } catch (e) {}
    var r = tvRect(el);
    if (r.width < innerWidth * 0.6) tvColX = r.left + r.width / 2;
    var vOut = r.top < 0 || r.bottom > innerHeight;
    var hOut = r.left < 0 || r.right > innerWidth;
    if ((vOut || hOut) && !tvBar(el)) { // sabit çubuk hep görünür
      try {
        el.scrollIntoView({ block: vOut ? (r.height > innerHeight * 0.8 ? 'start' : 'center') : 'nearest',
                            inline: hOut ? 'center' : 'nearest' });
      } catch (e) {}
    }
    tvPlace();
  }
  function tvMove(dir) {
    var list = tvCandidates();
    if (!tvCur || !document.contains(tvCur) || !tvUsable(tvCur, tvRect(tvCur))
        || (tvScope() !== document && !tvScope().contains(tvCur))) {
      tvSelect(tvDefault(list));
      return;
    }
    var f = tvRect(tvCur), fx = f.left + f.width / 2, fy = f.top + f.height / 2;
    // tam genişlik bir öğeden (gönderi, raf) dikey çıkarken gelinen sütuna dönülür
    if ((dir === 'up' || dir === 'down') && f.width >= innerWidth * 0.6 && tvColX != null) fx = tvColX;
    var curBar = tvBar(tvCur);
    var best = null, bs = Infinity, bar = null, bars = Infinity;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === tvCur || el.contains(tvCur) || tvCur.contains(el)) continue;
      var r = tvRect(el);
      if (!tvUsable(el, r)) continue;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2, major, minor;
      if (dir === 'down') {
        if (cy <= fy + 1 || r.bottom <= f.bottom) continue;
        major = Math.max(0, r.top - f.bottom); minor = Math.abs(cx - fx);
      } else if (dir === 'up') {
        if (cy >= fy - 1 || r.top >= f.top) continue;
        major = Math.max(0, f.top - r.bottom); minor = Math.abs(cx - fx);
      } else {
        // yatayda aynı satırda kalınır (dikey örtüşme şart)
        if (r.bottom <= f.top + 2 || r.top >= f.bottom - 2) continue;
        if (dir === 'right') {
          if (cx <= fx + 1 || r.right <= f.right) continue;
          major = Math.max(0, r.left - f.right);
        } else {
          if (cx >= fx - 1 || r.left >= f.left) continue;
          major = Math.max(0, f.left - r.right);
        }
        minor = Math.abs(cy - fy);
      }
      // Android FocusFinder ağırlığı: ana eksen uzaklığı 13 kat
      var s = 13 * major * major + minor * minor;
      var b = tvBar(el);
      if (b && (r.bottom <= 0 || r.top >= innerHeight)) continue; // kaydırınca gizlenen sabit şerit
      if (b && b !== curBar) {
        // içerikten sabit çubuğa yalnız yukarı/aşağı (yanlara basınca "Siz" sekmesi açılıyordu)
        if (dir === 'up' || dir === 'down') { if (s < bars) { bars = s; bar = el; } }
      }
      else if (s < bs) { bs = s; best = el; }
    }
    var pick = best || bar;
    if (pick) { tvSelect(pick); return; }
    if (dir === 'down') {
      window.scrollBy(0, innerHeight * 0.6); // aşağıda yüklenmemiş içerik olabilir
    } else if (dir === 'up') {
      if (scrollY > 10) { window.scrollBy(0, -innerHeight * 0.6); return; }
      // en üstte: uygulama menüsünün rozetine geç
      tvAway = true;
      tvPlace();
      try { if (window.FireTube && window.FireTube.focusChip) window.FireTube.focusChip(); } catch (e) {}
    }
  }
  function tvActivate(el) {
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { el.focus(); el.click(); return; }
    if (el.matches(TV_CARDS)) {
      // önce videonun kendisi: kartın ilk görünür bağlantısı kanal adı olabiliyor
      // (arama sonucunda Tamam kanal sayfasını açıyordu), küçük resim aria-hidden
      var a = el.querySelector('a[href*="/watch"]:not([aria-hidden="true"]),a[href*="/shorts/"]:not([aria-hidden="true"])')
          || el.querySelector('a[href*="/watch"],a[href*="/shorts/"],a[href*="/playlist"]')
          || el.querySelector('a[href]:not([aria-hidden="true"])') || el.querySelector('a[href]');
      if (a) { a.click(); return; }
    }
    el.click();
  }

  function tvFmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }
  function tvTime(v, t) {
    return tvFmt(t == null ? v.currentTime : t)
        + (isFinite(v.duration) && v.duration > 0 ? ' / ' + tvFmt(v.duration) : '');
  }
  function tvOsd(text) {
    var o = document.getElementById('uyku-osd');
    if (!o) {
      o = document.createElement('div');
      o.id = 'uyku-osd';
      document.documentElement.appendChild(o);
    }
    o.textContent = text;
    o.style.display = 'block';
    clearTimeout(tvOsdTimer);
    tvOsdTimer = setTimeout(function () { o.style.display = 'none'; }, 1800);
  }
  function tvFullscreen(on) {
    if (on && !tvOnWatch()) on = false;
    if (tvFull === on) return;
    tvFull = on;
    document.documentElement.classList.toggle('uyku-tam', on);
    tvPlace();
    try { if (window.FireTube && window.FireTube.onTvFull) window.FireTube.onTvFull(on); } catch (e) {}
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    if (!on && tvOnWatch()) tvSelect(tvPlayerEl());
  }
  // Kullanıcı eylemi: duraklatma kilidi kalkar, oynatma kilide takılmaz
  function tvToggle(v) {
    window.__uykuUserPlayAt = Date.now();
    lastUser = Date.now();
    holdPause = false;
    var p = player();
    if (v.paused || v.ended) {
      try { if (p && p.playVideo) p.playVideo(); else v.play(); } catch (e) {}
      tvOsd('▶  ' + tvTime(v));
    } else {
      try { if (p && p.pauseVideo) p.pauseVideo(); else v.pause(); } catch (e) {}
      tvOsd('❚❚  ' + tvTime(v));
    }
  }
  function tvPlayerKey(k, repeat) {
    var v = q('video');
    if (!v) return;
    if (k === 'enter') { tvToggle(v); return; }
    if (k === 'down') { tvFullscreen(false); return; }
    if (k === 'up') { tvOsd((v.paused ? '❚❚  ' : '▶  ') + tvTime(v)); return; }
    if (adActive) return;
    var d = (k === 'right' ? 1 : -1) * (repeat ? 30 : 10);
    var max = isFinite(v.duration) && v.duration > 0 ? v.duration - 2 : Infinity;
    var t = Math.max(0, Math.min(max, v.currentTime + d));
    var p = player();
    try { if (p && p.seekTo) p.seekTo(t, true); else v.currentTime = t; } catch (e) { v.currentTime = t; }
    tvOsd((d > 0 ? '» ' : '« ') + tvTime(v, t));
  }

  // YouTube kısayolları (c alt yazı, rakamlar %0-90 atlama, k/j/l/m/f...) TV'de kapalı:
  // kumandanın harf/rakam/SUBTITLE tuşları alt yazıyı açıyor, videoyu atlatıyordu
  function tvBlockKey(e) {
    if (window.__uykuTvBlockKey) return window.__uykuTvBlockKey(e);
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return false;
    var k = e.key || '';
    return k.length === 1 || /^(Home|End|PageUp|PageDown|F\d+|Subtitle|ClosedCaptionToggle)$/.test(k);
  }

  function tvKey(e) {
    // Kumanda tuşu = kullanıcı uyanık (dokunuş gibi: kilit kalkar). Olay aşağıda
    // durdurulduğu için belge düzeyindeki etkinlik dinleyicisi bu tuşları görmez:
    // kilitten sonra kumandayla seçilen video geri duraklatılıyordu.
    lastUser = Date.now();
    holdPause = false;
    var dir = TV_DIRS[e.key] || TV_CODES[e.keyCode];
    var enter = e.key === 'Enter' || e.keyCode === 13;
    if (!dir && !enter) {
      if (tvBlockKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    var ae = document.activeElement;
    var typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);
    if (typing && (enter || dir === 'left' || dir === 'right')) return; // yazı alanında yerel davranış
    e.preventDefault();
    e.stopImmediatePropagation(); // YouTube'un kendi tuş işleyicileri de görmesin
    if (tvFull) { tvPlayerKey(enter ? 'enter' : dir, e.repeat); return; }
    // Shorts: yukarı/aşağı önceki/sonraki kısa video, Tamam oynat/duraklat
    if (/^\/shorts\//.test(location.pathname)) {
      if (dir === 'up' || dir === 'down') {
        var re = dir === 'down' ? /sonraki video|next video/i : /önceki video|previous video/i;
        var bs = document.querySelectorAll('button[aria-label],[role="button"][aria-label]');
        for (var i = 0; i < bs.length; i++) {
          if (re.test(bs[i].getAttribute('aria-label'))) { bs[i].click(); return; }
        }
      }
      var sv = q('video');
      if (enter && sv && (!tvCur || !document.contains(tvCur) || tvCur.contains(sv))) { tvToggle(sv); return; }
    }
    if (!enter) { tvMove(dir); return; }
    var pl = tvOnWatch() ? tvPlayerEl() : null;
    if (pl && (!tvCur || tvCur === pl || !document.contains(tvCur))) {
      tvFullscreen(true);
      var v = q('video');
      if (v && v.paused) tvToggle(v);
      return;
    }
    if (tvCur && document.contains(tvCur)) tvActivate(tvCur);
    else tvMove('down');
  }

  // Android'den gelen tuşlar (medya tuşları, Geri, rozetten dönüş, arama)
  window.__uykuTvKey = function (k) {
    lastUser = Date.now();
    holdPause = false;
    if (k === 'back') {
      if (tvFull) { tvFullscreen(false); return true; }
      // açık menü/alt sayfa: önce o kapanır (Geri uygulamadan çıkarmasın)
      var sc = tvScope();
      if (sc !== document) {
        var close = sc.querySelector('[aria-label*="kapat" i],[aria-label*="close" i]');
        if (close) { close.click(); return true; }
      }
      return false;
    }
    if (k === 'captions') { tvCaptionsOn = !tvCaptionsOn; tvApplyCaptions(true); return true; }
    if (k === 'focus') {
      tvAway = false;
      tvPlace();
      return true;
    }
    if (k === 'search') {
      var b = q('ytm-mobile-topbar-renderer button[aria-label*="ara" i],ytm-mobile-topbar-renderer button[aria-label*="search" i]');
      if (b) { b.click(); return true; }
      return false;
    }
    var v = q('video');
    if (!v || location.pathname !== '/watch') return false;
    if (k === 'toggle') tvToggle(v); else tvPlayerKey(k, false);
    return true;
  };

  /* Alt yazı: YouTube alt yazı bir kez açılınca (ör. kumandanın bir tuşu
     "c" kısayolunu tetikleyince) bunu hatırlayıp sonraki bütün videolarda
     açıyordu. TV'de her videoda uygulamanın ayarına çekilir (varsayılan
     kapalı); menüden ya da kumandanın SUBTITLE tuşuyla değişir. */
  var tvCaptionsOn = !!window.__uykuTvCaptions, tvCapLogAt = 0, tvCapVid = null, tvCapTries = 0;
  function tvApplyCaptions(announce) {
    var p = player();
    if (!p || !p.isSubtitlesOn || !p.toggleSubtitles || !tvOnWatch()) {
      if (announce) tvOsd('Alt yazı: ' + (tvCaptionsOn ? 'açık' : 'kapalı'));
      return;
    }
    var on = false;
    try { on = !!p.isSubtitlesOn(); } catch (e) {}
    var vid = currentVid();
    if (vid !== tvCapVid || announce) { tvCapVid = vid; tvCapTries = 0; }
    // alt yazısı olmayan videoda her saniye yeniden denenmesin: video başına 3 deneme
    if (on !== tvCaptionsOn && tvCapTries < 3) {
      tvCapTries++;
      try { p.toggleSubtitles(); } catch (e) {}
      if (!announce && Date.now() - tvCapLogAt > 60000) {
        tvCapLogAt = Date.now();
        say('alt yazı ' + (tvCaptionsOn ? 'açıldı' : 'kapatıldı') + ' (TV ayarı)');
      }
    }
    if (announce) {
      tvOsd('Alt yazı: ' + (tvCaptionsOn ? 'açık' : 'kapalı'));
      try { if (window.FireTube && window.FireTube.onTvCaptions) window.FireTube.onTvCaptions(tvCaptionsOn); } catch (e) {}
    }
  }

  // Sayfa değişimi: izleme sayfasına her yeni videoda tam ekran; başka sayfada çık
  function tvCheck() {
    if (!TV) return;
    run('altyazi', function () { tvApplyCaptions(false); });
    if (location.pathname !== tvPath) {
      tvPath = location.pathname;
      if (tvCur) tvCur.classList.remove('uyku-odak');
      tvCur = null;
    }
    tvPlace(); // içerik sonradan yüklenip kayabilir
    if (!tvOnWatch()) {
      if (tvFull) tvFullscreen(false);
      return;
    }
    var vid = currentVid();
    if (vid && vid !== tvAutoFor) {
      tvAutoFor = vid;
      tvFullscreen(true);
    }
  }
  if (TV) run('tv', tvSetup);

  // Oynatma denetimleri: her biri ayrı korunur (biri hata verirse diğerleri sürer)
  var CHECKS = [
    ['sweep', sweepPlayerResponse], ['gozlemci', observePlayer], ['reklam', handleAd],
    ['diyalog', handleDialogs], ['durma', handleStall], ['takilma', handleBufferStall],
    ['otobaslat', autoStart], ['olu', handleDeadPlayer], ['videosonu', checkStopAtEnd],
    ['kalite', checkQuality], ['sponsor', checkSponsor], ['sesac', checkAutoMuted], ['tv', tvCheck],
    ['onizleme', pausePreviews],
  ];
  function runChecks() {
    for (var i = 0; i < CHECKS.length; i++) run(CHECKS[i][0], CHECKS[i][1]);
  }

  /* Ekran kapalı / uygulama arka planda (Android __uykuBackground ile bildirir):
     denetimleri Android'in saniyelik tiki yürütür; 300 ms'lik döngü ve görsel
     temizlik boşa CPU — MIUI ekran kapalıyken 10 dk'da %2'yi aşan renderer'ı
     öldürüyor. Servis kapalıysa (tik yok) 5 sn'de bir yedek tur atılır. */
  var bgMode = false, lastBgRun = 0, lastFgRun = 0;
  window.__uykuBackground = function (on) {
    bgMode = !!on;
    if (bgMode) run('onizleme', pausePreviews);
  };
  /* Arka planda akış önizlemesi duraklatılır: sayfa kendini hep görünür sandığı
     için önizleme ekran kapalıyken / uygulama arka plandayken de oynuyordu.
     YouTube yeniden başlatırsa bir sonraki denetimde yine durur. */
  var previewSaidAt = 0;
  function pausePreviews() {
    if (!bgMode) return;
    var vs = document.querySelectorAll('video');
    for (var i = 0; i < vs.length; i++) {
      if (!isPreview(vs[i]) || vs[i].paused) continue;
      try { vs[i].pause(); } catch (e) {}
      if (!previewSaidAt || Date.now() - previewSaidAt > 600000) {
        previewSaidAt = Date.now();
        say('arka plan: akış önizlemesi duraklatıldı');
      }
    }
  }

  function tickChecks() {
    var now = Date.now();
    if (bgMode) {
      if (now - lastBgRun < 5000) return;
      lastBgRun = now;
      runChecks();
      return;
    }
    // TV kutusunun zayıf işlemcisinde 300 ms yerine saniyede bir
    if (TV && now - lastFgRun < 950) return;
    lastFgRun = now;
    runChecks();
    run('clutter', hideClutter);
    run('videodisi', hideNonVideo);
    run('openapp', hideOpenApp);
    run('liste', plMenu);
  }

  /* Ekran kapalıyken tarayıcı zamanlayıcıları kısıtlanır; Android tarafı
     (PlaybackService) bu fonksiyonu saniyede bir doğrudan çağırır. */
  window.__uykuTick = runChecks;

  window.__uykuStatus = function () {
    var v = q('video');
    if (!v) return 'video-yok';
    // ONIZLEME: akıştaki sessiz önizleme oynuyor (Android "çalıyor" saymaz)
    return (v.paused ? (v.ended ? 'BITTI' : 'DURAKLADI') : (isPreview(v) ? 'ONIZLEME' : 'caliyor'))
        + ' t=' + Math.floor(v.currentTime) + 's/' + Math.floor(v.duration || 0) + 's'
        + ' rs=' + v.readyState
        + (adActive ? ' [REKLAM]' : '')
        + (userPause ? ' [KULLANICI-DURDURDU]' : '')
        + ' sayfa=' + location.pathname.slice(0, 18);
  };

  setInterval(tickChecks, 300);

  /* Bekçi: YouTube'un 29 Eki sürümüyle sayfa bazen bot denetimi (PoToken) adımında
     takılıp hiç çizilmedi (TV kutusunda boş ekran, yenilemeler de boş). 30 sn içinde
     içerik çizilmezse son açılış adımı günlüğe yazılır ve sayfa yenilenir
     (uykuReload sınırı: 10 dk'da 3). */
  if (/(^|\.)youtube\.com$/.test(location.hostname)) {
    setTimeout(function () {
      run('acilisbekcisi', function () {
        var app = q('ytm-app');
        if (!app || (app.innerText || '').trim().length > 20) return;
        // Yazı olmaması tek başına "çizilmedi" demek değil: Shorts'ta oynatıcı
        // ve yazılar ytm-app'in DIŞINDA (#player-container-id) — metin 0 ama
        // 73 öğe (ölçüm). Bekçi Shorts izlenirken sayfayı 33 sn arayla 3 kez
        // yeniliyordu (4 Ara 04:14). Çizilmemiş sayfada yalnız iskelet vardır
        // (ölçüm: 5 öğe; üst çubuk çizilince 39).
        if (app.querySelectorAll('*').length >= 20) return;
        var g = window.ytcsi && ytcsi.gt && ytcsi.gt();
        var ticks = g && g.tick ? Object.keys(g.tick) : [];
        uykuReload('UYARI: YouTube sayfası 30 sn içinde çizilmedi (son adım: ' + (ticks[ticks.length - 1] || '?') + ')');
      });
    }, 30000);
  }
  run('gozlemci', observePlayer);

  say('hazır');
})();
