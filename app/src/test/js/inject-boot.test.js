// inject.js boş sayfa (açılış) bekçisi testi. Çalıştır:
//   node app/src/test/js/inject-boot.test.js
// Bekçi, YouTube sayfası 30 sn içinde hiç çizilmezse sayfayı yeniler. Ölçüt
// yalnız "ytm-app metni yok" iken Shorts sayfasını da boş sanıyordu: Shorts
// oynatıcısı ve yazıları ytm-app'in DIŞINDA (#player-container-id). 4 Ara 04:14:
// Shorts izlenirken sayfa 33 sn arayla 3 kez yenilendi.
const assert = require('assert');
const { makePage, makeVideo, makePlayer } = require('./harness');

// ytm-app'in bekçinin baktığı kadarı: görünen metni ve içindeki öğe sayısı
const app = (text, els) => ({ innerText: text, querySelectorAll() { return { length: els }; } });
const warned = (h) => h.said(/30 sn içinde çizilmedi/).length;

// 1) Çizilmiş Shorts sayfası (emülatörde ölçüldü: ytm-app metni 0 karakter, 73 öğe): yenilenmez
{
  const video = makeVideo({ paused: false, readyState: 4, currentTime: 2, duration: 72 });
  const h = makePage({ url: 'https://m.youtube.com/shorts/abcdefghijk', video, player: makePlayer(),
      elements: { 'ytm-app': app('', 73) } });
  h.advance(40, () => { video.currentTime += 1; });
  assert.strictEqual(h.navs.length, 0, 'çizilmiş Shorts sayfası yenilenmemeli');
  assert.strictEqual(warned(h), 0);
}

// 2) Gerçekten çizilmemiş sayfa (yalnız iskelet: metin yok, birkaç öğe): 30 sn'de yenilenir
{
  const h = makePage({ url: 'https://m.youtube.com/', elements: { 'ytm-app': app('', 5) } });
  h.advance(29);
  assert.strictEqual(h.navs.length, 0, '30 sn dolmadan yenilenmemeli');
  h.advance(4);
  assert.strictEqual(warned(h), 1, 'uyarı günlüğe yazılmalı');
  assert.strictEqual(h.navs.length, 1, 'çizilmeyen sayfa yenilenmeli');
}

// 3) Az yazılı ama çizilmiş sayfa (oturumsuz ana sayfa: 38 karakter, 140 öğe): yenilenmez
{
  const h = makePage({ url: 'https://m.youtube.com/', elements: { 'ytm-app': app('Ana Sayfa Shorts Siz YouTube\'da arayın', 140) } });
  h.advance(40);
  assert.strictEqual(h.navs.length, 0);
}

console.log('inject-boot.test.js: tüm testler geçti');
