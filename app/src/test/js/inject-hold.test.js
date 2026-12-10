// inject.js: önceki sayfadan devralınan duraklatma testleri. Çalıştır:
//   node app/src/test/js/inject-hold.test.js
// Video duraklatılmışken sayfa yeniden yüklenirse (kurtarma, yenileme) Android
// niyeti yeni sayfaya taşır (__uykuHoldBoot). Ön script inject gelene kadar
// dokunuşsuz oynatmaları engeller (__uykuHoldEarly); inject kurulurken devralır.
const assert = require('assert');
const { makePage, makeVideo, makePlayer } = require('./harness');

const T0 = 1700000000000;
function boot(video, o) {
  o = o || {};
  const holds = [];
  const h = makePage({
    video, player: makePlayer(), now: T0,
    globals: Object.assign({ __firePre: true, __uykuHoldBoot: 1, __uykuHoldEarly: true,
        __uykuHoldOwner: 'zamanlayıcı' }, o.globals),
    bridge: Object.assign({ isHold() { return true; }, onHold(on) { holds.push(on); } }, o.bridge),
  });
  return { h, holds };
}
const held = (h) => /KULLANICI-DURDURDU/.test(h.sandbox.__uykuStatus());
const playingVideo = () => makeVideo({ paused: false, readyState: 4, currentTime: 0, duration: 300 });
const pausedVideo = () => makeVideo({ paused: true, readyState: 4, currentTime: 0, duration: 300 });

// 1) Dokunuş yokken video "oynuyor" görünüyorsa bu YouTube'un kendi play()
//    çağrısıdır (olayı henüz dağıtılmadı: ön scriptin engeli görmedi). Video
//    duraklatılır, niyet korunur. Eskiden "kullanıcı oynattı" sayılıp niyet
//    siliniyordu: zamanlayıcıyla duran video yeniden yüklemede sesli başlıyordu.
{
  const video = playingVideo();
  const { h, holds } = boot(video);
  assert.strictEqual(video.paused, true, 'dokunuş yokken oynayan video duraklatılmalı');
  assert.deepStrictEqual(holds, [], 'Android\'deki niyet silinmemeli');
  assert(held(h), 'niyet sayfada da sürmeli');
  // bekleyen play olayı gelince / YouTube yeniden deneyince de duraklı kalır
  video.paused = false;
  h.fire('play', video);
  assert.strictEqual(video.paused, true, 'kilit: dokunuşsuz oynatma geri duraklatılmalı');
  h.advance(120);
  assert.strictEqual(video.plays, 0, 'bekçiler videoyu sürdürmemeli');
  assert.strictEqual(video.paused, true);
  assert.deepStrictEqual(holds, []);
}

// 2) Kullanıcı inject gelmeden dokunup oynattıysa niyet kalkar (video oynamayı sürdürür)
{
  const video = playingVideo();
  const { h, holds } = boot(video, { globals: { __uykuHoldEarly: false } });
  assert.strictEqual(video.paused, false, 'kullanıcının oynattığı video duraklatılmamalı');
  assert.deepStrictEqual(holds, [false], 'niyet Android\'de de kalkmalı');
  assert(!held(h));
}

// 3) Dokunuş yok, video duraklı: niyet ve kilit sürer
{
  const video = pausedVideo();
  const { h, holds } = boot(video);
  assert(held(h));
  video.paused = false;
  h.fire('play', video);
  assert.strictEqual(video.paused, true, 'dokunuşsuz oynatma engellenmeli');
  assert.deepStrictEqual(holds, []);
}

// 4) Dokunuldu ama oynatılmadı: niyet sürer, kilit yok (kullanıcının oynatması engellenmez)
{
  const video = pausedVideo();
  const { h, holds } = boot(video, { globals: { __uykuHoldEarly: false } });
  assert(held(h));
  video.paused = false;
  h.fire('play', video);
  assert.strictEqual(video.paused, false, 'kilit yokken oynatma engellenmemeli');
  assert(!held(h), 'oynatınca niyet kalkmalı');
  assert.deepStrictEqual(holds, [false, false]);
}

// 5) Yükleme sırasında bildirimden "Oynat"a basıldı (Android'de niyet yok): devralınmaz
{
  const video = playingVideo();
  const { h, holds } = boot(video, { bridge: { isHold() { return false; } } });
  assert.strictEqual(video.paused, false);
  assert(!held(h));
  assert.deepStrictEqual(holds, []);
}

// 6) Dokunuş yok ama oynatma medya düğmesinden geldi (kulaklık / kilit ekranı,
//    ön script __uykuUserPlayAt'i işaretler): kullanıcının oynatmasıdır
{
  const video = playingVideo();
  const { h, holds } = boot(video, { globals: { __uykuUserPlayAt: T0 - 1000 } });
  assert.strictEqual(video.paused, false, 'medya düğmesiyle oynatılan video duraklatılmamalı');
  assert.deepStrictEqual(holds, [false]);
  assert(!held(h));
}

console.log('inject-hold.test.js: tüm testler geçti');
