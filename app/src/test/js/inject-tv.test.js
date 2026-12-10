// inject.js TV kumandası: tuşlar kullanıcı etkinliğidir. Çalıştır:
//   node app/src/test/js/inject-tv.test.js
// Kumanda tuşlarını pencere düzeyinde biz yakalıyoruz (YouTube'un kısayolları
// görmesin diye olay durdurulur); "kullanıcı uyanık" bilgisini tutan belge
// düzeyindeki dinleyici bu tuşları hiç görmüyordu.
const assert = require('assert');
const { makePage, makeVideo, makePlayer } = require('./harness');

function tv(o) {
  return makePage(Object.assign({
    url: 'https://m.youtube.com/',
    globals: { __firePre: true, __firePreTv: true, __uykuTv: 1, innerWidth: 1280, innerHeight: 720 },
  }, o));
}
// Ön scriptin pencere düzeyindeki kapısı tuşu inject'in işleyicisine verir
function press(h, key, keyCode) {
  const ev = { key, keyCode, repeat: false, target: null, stopped: false,
    preventDefault() {}, stopImmediatePropagation() { this.stopped = true; } };
  h.sandbox.__uykuTvKeydown(ev);
  return ev;
}

// 1) Duraklatma kilidinden (zamanlayıcı, video sonu...) sonra kumandayla başka
//    video seçilince YouTube'un oynatması geri duraklatılıyordu (ikinci Tamam
//    gerekiyordu). Dokunuş gibi tuş da kilidi kaldırır: yön, Tamam, engellenen harf.
[['ArrowDown', 40], ['Enter', 13], ['c', 67]].forEach(([key, code]) => {
  const video = makeVideo({ paused: false, readyState: 4, currentTime: 50, duration: 300 });
  const h = tv({ video, player: makePlayer() });
  h.sandbox.__uykuPause('zamanlayıcı');
  assert.strictEqual(video.paused, true);
  // karşı örnek: tuş yokken kendiliğinden oynatma engellenir
  video.paused = false;
  h.fire('play', video);
  assert.strictEqual(video.paused, true, 'kilit açıkken dokunuşsuz oynatma engellenmeli');
  const ev = press(h, key, code);
  assert.strictEqual(ev.stopped, true, key + ': tuş YouTube\'a ulaşmamalı');
  video.paused = false;
  h.fire('play', video);
  assert.strictEqual(video.paused, false, key + ': kumanda tuşundan sonra oynatma engellenmemeli');
  assert.deepStrictEqual(h.said(/^HATA/), []);
});

// 2) Kullanıcı kumandayla gezinirken "az önce etkindi" korumaları geçerlidir:
//    duraklı video kendiliğinden sürdürülmez; kumanda bırakılınca bekçi yine çalışır
{
  const video = makeVideo({ paused: true, readyState: 4, currentTime: 50, duration: 300 });
  const h = tv({ video, player: makePlayer() });
  h.advance(120, (i) => { if (i % 10 === 0) press(h, 'ArrowDown', 40); });
  assert.strictEqual(video.plays, 0, 'kumandayla gezinirken video kendiliğinden sürdürülmemeli');
  h.advance(120);
  assert(video.plays >= 1, 'kumanda bırakılınca beklenmedik duraklama yine sürdürülmeli');
  assert.deepStrictEqual(h.said(/^HATA/), []);
}

console.log('inject-tv.test.js: tüm testler geçti');
