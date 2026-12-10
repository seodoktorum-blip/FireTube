// inject.js: boş belge ve düşük kalite günlüğü testleri. Çalıştır:
//   node app/src/test/js/inject-misc.test.js
const assert = require('assert');
const { makePage, makeVideo, makePlayer } = require('./harness');

// 1) Boş belgede (about:blank) betik kurulmaz. Bekleyen ilk gezinme iptal olunca
//    onPageFinished boş belgede geliyor; betik orada kurulup "hazır" yazıyor,
//    localStorage reddedildiği için HATA satırı üretiyordu (20 Kas 04:19-04:21).
['about:blank', 'chrome-error://chromewebdata/'].forEach((url) => {
  const h = makePage({ url });
  assert.strictEqual(h.said(/^hazır$/).length, 0, url + ': "hazır" yazılmamalı');
  assert.strictEqual(typeof h.sandbox.__uykuTick, 'undefined', url + ': denetimler kurulmamalı');
  assert.strictEqual(h.said(/boş belge/).length, 1, url + ': durum günlüğe bir kez yazılmalı');
  assert.strictEqual(Object.keys(h.listeners.document).length, 0, url + ': dinleyici kurulmamalı');
});

// 2) Karşı örnek: YouTube sayfasında betik kurulur
{
  const h = makePage({ url: 'https://m.youtube.com/' });
  assert.strictEqual(h.said(/^hazır$/).length, 1);
  assert.strictEqual(typeof h.sandbox.__uykuTick, 'function');
}

// 3) Düşük kalite isteği oynatıcı boşken 10 sn'de bir yinelenir ama günlüğe
//    video başına bir kez yazılır (11 Kas 03:03-03:07: 4 dakikada 24 satır)
{
  const player = makePlayer(); // kalite hep 'unknown': oynatıcıda video yok
  const video = makeVideo({ paused: true, readyState: 0 });
  const h = makePage({ video, player });
  const asked = () => player.calls.filter((c) => c[0] === 'setPlaybackQualityRange' && c[1] === 'tiny').length;
  const said = () => h.said(/^kalite: 144p/).length;
  h.fire('pointerdown', video); h.fire('pause', video); // kullanıcı duraklattı: başka bekçi karışmasın
  h.sandbox.__uykuLowQuality(true);
  h.advance(65);
  assert(asked() >= 6, 'istek 10 sn\'de bir yinelenmeli; yapılan: ' + asked());
  assert.strictEqual(said(), 1, 'aynı videoda bir kez yazılmalı');
  // sıradaki videoya geçildi: yeniden yazılır
  h.loc.href = 'https://m.youtube.com/watch?v=BBBBBBBBBBB';
  h.advance(25);
  assert.strictEqual(said(), 2, 'yeni videoda yeniden yazılmalı');
  // ekran açıldı (eski kalite), yeniden kapandı: aynı videoda da yeniden yazılır
  h.sandbox.__uykuLowQuality(false);
  assert.strictEqual(h.said(/^kalite: eski ayar geri yüklendi/).length, 1);
  h.sandbox.__uykuLowQuality(true);
  assert.strictEqual(said(), 3, 'kip yeniden açılınca yazılmalı');
}

// 4) Teşhis: otomatik geçişte sıradaki videonun kaç sn sonra başladığı günlüğe yazılır
//    (26 Kas: geçiş sessizliği yalnız dakikalık nabızlardan tahmin edilebiliyordu)
{
  const video = makeVideo({ paused: false, readyState: 4, currentTime: 290, duration: 291 });
  const h = makePage({ video, player: makePlayer() });
  h.advance(40, () => { h.fire('timeupdate', video); });
  video.paused = true; video.ended = true;
  h.fire('ended', video);
  h.advance(12);
  h.loc.href = 'https://m.youtube.com/watch?v=BBBBBBBBBBB';
  video.ended = false; video.paused = false; video.currentTime = 0; video.duration = 250;
  h.fire('playing', video);
  const said = h.said(/^geçiş: /);
  assert.strictEqual(said.length, 1, 'geçiş süresi bir kez yazılmalı');
  assert(/12 sn/.test(said[0].m), 'süre yazılmalı: ' + said[0].m);
  h.fire('playing', video); // arabellekten sonra yeniden "playing": tekrar yazılmaz
  assert.strictEqual(h.said(/^geçiş: /).length, 1);
}

// 5) Kullanıcı kendi geçtiyse (dokundu) ya da aynı video yeniden oynadıysa geçiş yazılmaz
{
  const video = makeVideo({ paused: true, ended: true, readyState: 4, currentTime: 291, duration: 291 });
  const h = makePage({ video, player: makePlayer() });
  h.fire('ended', video);
  h.advance(5);
  h.fire('pointerdown', video); // kullanıcı sıradaki videoya dokundu
  h.loc.href = 'https://m.youtube.com/watch?v=BBBBBBBBBBB';
  video.ended = false; video.paused = false;
  h.fire('playing', video);
  assert.strictEqual(h.said(/^geçiş: /).length, 0, 'kullanıcı geçişi yazılmamalı');
  // aynı videonun yeniden oynaması
  video.paused = true; video.ended = true;
  h.advance(40); // son dokunuş eskisin
  h.fire('ended', video);
  h.advance(6);
  video.ended = false; video.paused = false;
  h.fire('playing', video);
  assert.strictEqual(h.said(/^geçiş: /).length, 0, 'aynı video yeniden oynayınca yazılmamalı');
}

// 6) Ön scriptsiz açılan YouTube sayfası Android'e bildirilir (bir kez yeniden yüklenir);
//    ön script varken bildirilmez. 4 Ara 22:26: sayfa ön scriptsiz kaldı, oturumda 3 reklam başladı
{
  let told = 0;
  makePage({ url: 'https://m.youtube.com/', bridge: { noPreinject() { told++; } } });
  assert.strictEqual(told, 1, 'ön script yoksa bildirilmeli');
  told = 0;
  makePage({ url: 'https://m.youtube.com/', bridge: { noPreinject() { told++; } }, globals: { __firePre: true } });
  assert.strictEqual(told, 0, 'ön script varken bildirilmemeli');
  told = 0;
  makePage({ url: 'https://accounts.google.com/signin', bridge: { noPreinject() { told++; } } });
  assert.strictEqual(told, 0, 'YouTube dışı sayfada bildirilmemeli');
}

console.log('inject-misc.test.js: tüm testler geçti');
