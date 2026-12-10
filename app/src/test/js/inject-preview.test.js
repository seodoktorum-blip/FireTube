// inject.js: akış önizlemesi oynatma sayılmaz. Çalıştır:
//   node app/src/test/js/inject-preview.test.js
// Ana sayfa / arama / abonelikler akışında kartlar sessizce kendiliğinden oynar
// (önizleme). Bu video "çalıyor" diye bildirildiği için oynatma servisi
// başlıyor, ekran açık tutuluyordu; uygulama arka plana atılınca önizleme
// oynamayı sürdürdü (10 Ara 13 dk, 26 Kas 76 dk, 3 Ara 84 dk).
const assert = require('assert');
const { makePage, makeVideo, makePlayer } = require('./harness');

const FEED = 'https://m.youtube.com/';
const preview = (o) => makeVideo(Object.assign(
    { paused: false, muted: true, readyState: 4, currentTime: 12, duration: 4539 }, o));
function open(url, video, o) {
  const told = [], holds = [];
  const h = makePage(Object.assign({
    url, video, player: makePlayer(),
    bridge: { onPlaying(p) { told.push(p); }, onHold(on) { holds.push(on); } },
  }, o));
  return { h, told, holds };
}

// 1) Akıştaki sessiz önizleme başlayınca Android'e "çalıyor" bildirilmez; durum satırında ayrı addır
{
  const video = preview();
  const { h, told } = open(FEED, video);
  h.fire('play', video);
  h.fire('playing', video);
  assert.deepStrictEqual(told.filter(Boolean), [], 'önizleme "çalıyor" diye bildirilmemeli');
  assert(/^ONIZLEME t=12s\/4539s /.test(h.sandbox.__uykuStatus()), 'durum: ' + h.sandbox.__uykuStatus());
}

// 2) Karşı örnekler: gerçek oynatma bildirilir
[['https://m.youtube.com/watch?v=abcdefghijk', true, 'izleme sayfasında sessiz başlayan video'],
 ['https://m.youtube.com/shorts/AbCdEfGhIjK', true, 'Shorts'],
 [FEED, false, 'akışta sesli çalan video (mini oynatıcı)']].forEach(([url, muted, what]) => {
  const video = preview({ muted });
  const { h, told } = open(url, video);
  h.fire('play', video);
  assert.deepStrictEqual(told, [true], what + ' "çalıyor" diye bildirilmeli');
  assert(/^caliyor /.test(h.sandbox.__uykuStatus()), what + ' durumu: ' + h.sandbox.__uykuStatus());
});

// 3) Akışta gezinirken duran önizleme "kullanıcı duraklattı" sayılmaz (niyet kurulmaz)
{
  const video = preview();
  const { h, holds } = open(FEED, video);
  h.fire('touchstart', video);
  video.paused = true;
  h.fire('pause', video);
  assert.deepStrictEqual(holds, [], 'önizlemenin durması duraklatma niyeti kurmamalı');
  assert.strictEqual(h.said(/kullanıcı duraklattı/).length, 0);
}

// 4) Önizlemenin başlaması, kullanıcının duraklattığı videonun niyetini silmez
{
  const main = makeVideo({ paused: false, readyState: 4, currentTime: 600, duration: 4000 });
  const { h, holds } = open('https://m.youtube.com/watch?v=abcdefghijk', main);
  h.fire('pointerdown', main);
  main.paused = true;
  h.fire('pause', main);
  assert.deepStrictEqual(holds, [true]);
  // akışa dönüldü, bir kartın önizlemesi başladı
  h.loc.href = FEED;
  const card = preview();
  h.page.video = card;
  h.fire('touchstart', card);
  h.fire('play', card);
  assert.deepStrictEqual(holds, [true], 'önizleme başlayınca niyet silinmemeli');
  assert(/KULLANICI-DURDURDU/.test(h.sandbox.__uykuStatus()));
}

// 5) Uygulama arka plana geçince (ya da ekran kapanınca) önizleme duraklatılır
//    ve bekçiler onu sürdürmez
{
  const video = preview();
  const { h } = open(FEED, video);
  h.advance(30);
  assert.strictEqual(video.paused, false, 'uygulama öndeyken önizlemeye dokunulmaz');
  h.sandbox.__uykuBackground(true);
  assert.strictEqual(video.paused, true, 'arka plana geçince önizleme duraklatılmalı');
  h.advance(300);
  assert.strictEqual(video.plays, 0, 'duraklatılan önizleme kendiliğinden sürdürülmemeli');
  // YouTube önizlemeyi yeniden başlatırsa bir sonraki denetimde yine durur
  video.paused = false;
  h.advance(6);
  assert.strictEqual(video.paused, true, 'arka planda yeniden başlayan önizleme durdurulmalı');
  assert.strictEqual(h.said(/önizleme/).length, 1, 'günlüğe bir kez yazılmalı');
}

// 6) Karşı örnek: arka planda sesli çalan videoya (mini oynatıcı) dokunulmaz
{
  const video = preview({ muted: false });
  const { h } = open(FEED, video);
  h.sandbox.__uykuBackground(true);
  h.advance(20, () => { video.currentTime += 1; });
  assert.strictEqual(video.paused, false);
}

// 7) Takılan önizleme sayfayı yenilemez (akış takılması bekçisi yalnız gerçek oynatma için)
{
  const video = preview();
  const { h } = open(FEED, video);
  h.advance(200); // konum hiç ilerlemiyor
  assert.strictEqual(h.navs.length, 0, 'önizleme takıldı diye sayfa yenilenmemeli');
  assert.strictEqual(h.said(/akış takıldı/).length, 0);
}

console.log('inject-preview.test.js: tüm testler geçti');
