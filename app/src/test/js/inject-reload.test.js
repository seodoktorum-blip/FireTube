// inject.js otomatik yenileme (uykuReload) davranış testi. Çalıştır:
//   node app/src/test/js/inject-reload.test.js
// Takılma bekçisi yenileme gerçekleşene kadar her turda yenileme ister; tek olay
// 10 dakikada 3 yenileme frenini tek başına tüketmemeli (30 Eki 01:43: üç satır, 3/3).
const assert = require('assert');
const { makePage, makeVideo } = require('./harness');

// çalıyor görünen ama ilerlemeyen video (dürtmenin atadığı konum kalır)
function stuckVideo() {
  return makeVideo({ paused: false, readyState: 4, currentTime: 247, duration: 249 });
}
function brake(h) {
  return JSON.parse(h.sandbox.sessionStorage.getItem('__uykuRL') || '[]');
}

// 1) Tek takılma = tek yenileme: frenden 1 hak, günlükte 1 satır, 1 yönlendirme
{
  const h = makePage({ video: stuckVideo() });
  h.advance(160); // 150 sn'de yenileme istenir; eski sayfa birkaç sn daha yaşar
  assert.strictEqual(h.said(/^akış 2,5 dakikadır takılı — sayfa yenileniyor/).length, 1,
      'yenileme satırı bir kez yazılmalı');
  assert.strictEqual(brake(h).length, 1, 'tek olay frenden tek hak harcamalı');
  assert.strictEqual(h.navs.length, 1, 'tek yönlendirme olmalı');
  assert(/[?&]t=24\ds/.test(h.navs[0].to), 'kaldığı yerden devam etmeli: ' + h.navs[0].to);
}

// 2) Fren doluyken yenileme yok; "sınırı doldu" satırı her turda yazılmaz
{
  const full = JSON.stringify([1700000000000 - 3000, 1700000000000 - 2000, 1700000000000 - 1000]);
  const h = makePage({ video: stuckVideo(), sessionStorage: { __uykuRL: full } });
  h.advance(215); // 151. sn'den itibaren 65 tur boyunca yenileme istenir ve reddedilir
  const refused = h.said(/otomatik yenileme sınırı doldu/).length;
  assert(refused >= 1, 'reddedildiği günlüğe yazılmalı');
  assert(refused <= 3, 'ret satırı her turda yazılmamalı; yazılan: ' + refused);
  assert.strictEqual(h.navs.length, 0, 'fren doluyken yönlendirme olmamalı');
}

// 3) Ağ yokken: bir kez yazılır, tek dinleyici kurulur; bağlantı gelince tek yönlendirme
{
  const h = makePage({ video: stuckVideo(), online: false });
  h.advance(170);
  assert.strictEqual(h.said(/ağ yok, bağlantı gelince yenilenecek/).length, 1);
  assert.strictEqual(brake(h).length, 1, 'beklerken yeni hak harcanmamalı');
  assert.strictEqual(h.navs.length, 0, 'ağ yokken yönlendirme olmamalı');
  h.page.online = true;
  h.fireWindow('online');
  h.advance(5);
  assert.strictEqual(h.navs.length, 1, 'bağlantı gelince bir kez yönlendirilmeli');
}

// 4) Yönlendirme gerçekleşmezse (sayfa hâlâ ayakta) sonsuza dek susulmaz:
//    3 dakika içinde yeni istek yok, sonrasında yeniden denenir
{
  const h = makePage({ video: stuckVideo() });
  h.advance(155); // istek 152. sn'de, yönlendirme 1,2 sn sonra
  assert.strictEqual(h.navs.length, 1);
  h.advance(170);
  assert.strictEqual(h.navs.length, 1, 'ilk istekten sonraki 3 dk içinde yeni yönlendirme olmamalı');
  h.advance(20);
  assert.strictEqual(h.navs.length, 2, 'yönlendirme gerçekleşmediyse 3 dk sonra yeniden denenmeli');
  assert.strictEqual(brake(h).length, 2);
}

console.log('inject-reload.test.js: tüm testler geçti');
