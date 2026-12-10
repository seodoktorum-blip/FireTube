// inject.js "ölü oynatıcı" bekçisi testi. Çalıştır:
//   node app/src/test/js/inject-dead.test.js
// İzleme sayfasında video hiç yüklenmemiş (veri yok, duraklı) kalınca eski
// bekçilerin hiçbiri devreye girmiyordu (11 Kas 03:03, 14 Kas 01:31: sayfa
// kullanıcı dönene kadar sessiz kaldı).
const assert = require('assert');
const { makePage, makeVideo, makePlayer, makeStore } = require('./harness');

const deadVideo = () => makeVideo({ paused: true, readyState: 0, currentTime: 0, duration: NaN });
const plays = (p) => p.calls.filter((c) => c[0] === 'playVideo').length;
const reloadSaid = (h) => h.said(/^oynatıcı \d+ sn'dir boş/).length;

// 1) Video yüklenmeden kalırsa: 8. ve 20. sn'de oynat komutu, 60 sn'de tek yenileme
{
  const player = makePlayer();
  const h = makePage({ video: deadVideo(), player });
  h.advance(7);
  assert.strictEqual(plays(player), 0, 'ilk saniyelerde müdahale olmamalı (normal yükleme)');
  h.advance(5);
  assert.strictEqual(plays(player), 1, '8 sn dolunca oynat komutu gitmeli');
  h.advance(15);
  assert.strictEqual(plays(player), 2, '20 sn dolunca ikinci oynat komutu gitmeli');
  assert.strictEqual(h.navs.length, 0, '60 sn dolmadan yenileme olmamalı');
  h.advance(40);
  assert.strictEqual(plays(player), 2, 'oynat komutu en çok iki kez');
  assert.strictEqual(reloadSaid(h), 1, 'yenileme bir kez yazılmalı');
  assert.strictEqual(h.navs.length, 1, '60 sn dolunca sayfa yenilenmeli');
}

// 2) Video öğesi hiç yoksa da (sayfa oynatıcıyı kuramadı) 60 sn'de yenilenir
{
  const h = makePage({ video: null, player: null });
  h.advance(70);
  assert.strictEqual(h.navs.length, 1);
}

// 3) Kullanıcı duraklattıysa dokunulmaz
{
  const player = makePlayer();
  const video = deadVideo();
  const h = makePage({ video, player });
  h.fire('pointerdown', video);
  h.fire('pause', video);
  h.advance(150);
  assert.strictEqual(plays(player), 0);
  assert.strictEqual(h.navs.length, 0);
}

// 4) Video bittiyse dokunulmaz (otomatik oynatma kapalıysa sonda durması doğrudur)
{
  const player = makePlayer();
  const h = makePage({ video: makeVideo({ paused: true, ended: true, readyState: 0 }), player });
  h.advance(150);
  assert.strictEqual(plays(player), 0);
  assert.strictEqual(h.navs.length, 0);
}

// 5) Geç de olsa yüklenip oynarsa yenileme yapılmaz
{
  const player = makePlayer();
  const video = deadVideo();
  const h = makePage({ video, player });
  h.advance(30);
  video.paused = false; video.readyState = 4; video.duration = 300;
  h.advance(120, () => { video.currentTime += 1; });
  assert.strictEqual(h.navs.length, 0);
  assert.strictEqual(reloadSaid(h), 0);
}

// 6) İzleme sayfası dışında (ana sayfadaki önizleme) dokunulmaz
{
  const player = makePlayer();
  const h = makePage({ url: 'https://m.youtube.com/', video: deadVideo(), player });
  h.advance(150);
  assert.strictEqual(plays(player), 0);
  assert.strictEqual(h.navs.length, 0);
}

// 7) Kullanıcı az önce dokunduysa yenileme 30 sn bekler (elinin altında yenilenmesin)
{
  const video = deadVideo();
  const h = makePage({ video, player: makePlayer() });
  h.advance(50);
  h.fire('pointerdown', video);
  h.advance(25); // 75. sn: 60 sn doldu ama son dokunuş 25 sn önce
  assert.strictEqual(h.navs.length, 0);
  h.advance(10); // 85. sn: son dokunuş 35 sn önce
  assert.strictEqual(h.navs.length, 1);
}

// 8) Aynı video için en çok 2 yenileme (oynatılamayan video döngüye girmesin);
//    üçüncü açılışta 10 dk/3 freninde hak olsa da yenilenmez
{
  const store = makeStore();
  const h1 = makePage({ video: deadVideo(), player: makePlayer(), sessionStore: store });
  h1.advance(70);
  assert.strictEqual(h1.navs.length, 1);
  const h2 = makePage({ video: deadVideo(), player: makePlayer(), sessionStore: store, now: h1.now() });
  h2.advance(70);
  assert.strictEqual(h2.navs.length, 1);
  const h3 = makePage({ video: deadVideo(), player: makePlayer(), sessionStore: store, now: h2.now() });
  h3.advance(200);
  assert.strictEqual(h3.navs.length, 0, 'aynı videoda üçüncü yenileme olmamalı');
  assert.strictEqual(JSON.parse(store.getItem('__uykuRL')).length, 2, 'frende hâlâ bir hak var');
  // başka videoda sayaç baştan başlar
  const h4 = makePage({ url: 'https://m.youtube.com/watch?v=ZZZZZZZZZZZ', video: deadVideo(),
      player: makePlayer(), sessionStore: store, now: h3.now() });
  h4.advance(70);
  assert.strictEqual(h4.navs.length, 1, 'başka videoda yenilenmeli');
}

// 9) Oynarken ölen videoda yenileme son içerik konumundan sürer (54. sn → t=51s);
//    oynatıcı boşken video süresi bilinmediği için konum eskiden hiç eklenmiyordu
{
  const video = makeVideo({ paused: false, readyState: 4, currentTime: 54, duration: 4141 });
  const h = makePage({ video, player: makePlayer() });
  h.fire('timeupdate', video);
  h.advance(5, () => { video.currentTime += 1; h.fire('timeupdate', video); });
  // oynatıcı boşaldı (ağ koptu, kaynak düştü)
  video.paused = true; video.readyState = 0; video.currentTime = 0; video.duration = NaN;
  h.advance(70);
  assert.strictEqual(h.navs.length, 1);
  assert(/[?&]v=abcdefghijk/.test(h.navs[0].to) && /[?&]t=56s/.test(h.navs[0].to),
      'son konumdan (59. sn − 3) devam etmeli: ' + h.navs[0].to);
}

// 10) Başka videonun konumu taşınmaz: A videosu 59. sn'deyken B'ye geçildi, B hiç yüklenmedi
{
  const video = makeVideo({ paused: false, readyState: 4, currentTime: 59, duration: 4141 });
  const h = makePage({ video, player: makePlayer() });
  h.fire('timeupdate', video);
  h.loc.href = 'https://m.youtube.com/watch?v=BBBBBBBBBBB';
  video.paused = true; video.readyState = 0; video.currentTime = 0; video.duration = NaN;
  h.advance(70);
  assert.strictEqual(h.navs.length, 1);
  assert(!/[?&]t=/.test(h.navs[0].to), 'başka videonun konumu eklenmemeli: ' + h.navs[0].to);
}

// Oynatıcının videoyla ilgili bildirdiği durum (YouTube oynatıcı API'si)
const withStatus = (status, videoId) => makePlayer({
  getPlayerResponse() {
    return Object.assign({ playabilityStatus: { status } }, videoId ? { videoDetails: { videoId } } : {});
  },
});

// 11) Video oynatılamıyorsa (üyelere özel, giriş / yaş duvarı, kaldırılmış,
//     başlamamış ön gösterim) boş oynatıcı doğrudur: dokunulmaz. Eskiden 8. ve
//     20. sn'de "oynat", 60. sn'de yenileme (iki kez) yapılıyordu
['UNPLAYABLE', 'LOGIN_REQUIRED', 'ERROR', 'LIVE_STREAM_OFFLINE'].forEach((status) => {
  const player = withStatus(status, 'abcdefghijk');
  const h = makePage({ video: deadVideo(), player });
  h.advance(150);
  assert.strictEqual(plays(player), 0, status + ': oynat komutu gitmemeli');
  assert.strictEqual(h.navs.length, 0, status + ': sayfa yenilenmemeli');
});

// 12) Kaldırılmış videoda yanıtta video bilgisi olmaz: durum yine geçerlidir
{
  const player = withStatus('ERROR', null);
  const h = makePage({ video: deadVideo(), player });
  h.advance(150);
  assert.strictEqual(plays(player), 0);
  assert.strictEqual(h.navs.length, 0);
}

// 13) Oynatılabilir videoda (OK) bekçi çalışmayı sürdürür
{
  const h = makePage({ video: deadVideo(), player: withStatus('OK', 'abcdefghijk') });
  h.advance(70);
  assert.strictEqual(h.navs.length, 1, 'oynatılabilir video yüklenmediyse yenilenmeli');
}

// 14) Önceki videonun yanıtı (sıradaki yüklenirken oynatıcıda kalır) sayılmaz
{
  const h = makePage({ video: deadVideo(), player: withStatus('UNPLAYABLE', 'ONCEKIVIDEO') });
  h.advance(70);
  assert.strictEqual(h.navs.length, 1, 'başka videonun durumu bekçiyi durdurmamalı');
}

// 15) Oynatıcı API'si hata verirse bekçi yine çalışır
{
  const player = makePlayer({ getPlayerResponse() { throw new Error('hazır değil'); } });
  const h = makePage({ video: deadVideo(), player });
  h.advance(70);
  assert.strictEqual(h.navs.length, 1);
  assert.deepStrictEqual(h.said(/^HATA/), []);
}

// 16) Ağ yokken yinelenen istek sayaca bir kez yazılır. Bağlantı gelince yapılan
//     TEK yenileme iki hakkı birden harcıyordu: yeni sayfa da boş kalırsa yenilenmiyordu
{
  const store = makeStore();
  const h1 = makePage({ video: deadVideo(), player: makePlayer(), sessionStore: store, online: false });
  h1.advance(400); // istek ~61. sn'de, yinelemesi ~241. sn'de
  assert.strictEqual(h1.navs.length, 0, 'ağ yokken yenilenmez');
  h1.page.online = true;
  h1.fireWindow('online');
  h1.advance(3);
  assert.strictEqual(h1.navs.length, 1, 'bağlantı gelince bir kez yenilenir');
  assert.strictEqual(JSON.parse(store.getItem('__uykuDead')).n, 1, 'tek yenileme tek hak');
  const h2 = makePage({ video: deadVideo(), player: makePlayer(), sessionStore: store, now: h1.now() });
  h2.advance(70);
  assert.strictEqual(h2.navs.length, 1, 'yenilenen sayfa da boşsa ikinci hak kullanılabilmeli');
}

console.log('inject-dead.test.js: tüm testler geçti');
