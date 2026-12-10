// preinject.js: açılış verisinin köprüden okunması. Çalıştır:
//   node app/src/test/js/preinject-boot.test.js
// Ön script WebView'in belge başlangıcı betiği olarak yüklenince Android
// dinamik değerleri (TV bayrağı, reklam anahtarları, önceki duraklatma) betiğin
// önüne gömemez; betik bunları FireTube.boot() ile kendisi okur.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '../../main/assets/preinject.js'), 'utf8').replace(/\r\n/g, '\n');

function load(bridge, extra) {
  const logs = [], listeners = { document: {}, window: {} };
  const add = (bag) => (type, fn) => { (bag[type] = bag[type] || []).push(fn); };
  const sandbox = Object.assign({
    FireTube: Object.assign({ log: (m) => logs.push(m) }, bridge || {}),
    navigator: { mediaSession: { setActionHandler() {} } },
    document: { addEventListener: add(listeners.document) },
    addEventListener: add(listeners.window),
    fetch: async () => ({ url: 'https://m.youtube.com/x', status: 200, clone() { return { text: async () => '{}' }; } }),
    Response: function () {},
    location: { pathname: '/' },
  }, extra || {});
  sandbox.window = sandbox;
  if (!('top' in sandbox)) sandbox.top = sandbox; // ana çerçeve
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: 'preinject.js' });
  return { sandbox, logs, listeners, parse: (t) => vm.runInContext('JSON.parse(' + JSON.stringify(t) + ')', sandbox) };
}
const pad = 'x'.repeat(80);

// 1) Köprüden gelen reklam anahtarları kullanılır (uBlock anahtarı yalnız boot() ile geliyor)
{
  const p = load({ boot: () => JSON.stringify({ tv: false, cap: false, adKeys: ['adPlacements', 'ozelUzak'],
      ubo: ['ozelUbo'], hold: false, owner: null }) });
  const out = p.parse('{"a":{"ozelUzak":1,"ozelUbo":2,"adSlots":3,"keep":"' + pad + '"}}');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(out)), { a: { adSlots: 3, keep: pad } },
      'köprüden gelen anahtarlar silinmeli (temel küme uzak listeyle değişir)');
  assert.strictEqual(p.sandbox.__uykuTv, undefined, 'TV bayrağı kapalıyken kurulmamalı');
  assert.strictEqual(p.sandbox.__uykuHoldEarly, undefined);
}

// 2) TV bayrağı: tuş kapısı kurulur, alt yazı ayarı taşınır
{
  const p = load({ boot: () => JSON.stringify({ tv: true, cap: true, adKeys: null, ubo: null, hold: false }) });
  assert.strictEqual(p.sandbox.__firePreTv, true, 'TV tuş kapısı kurulmalı');
  assert.strictEqual(p.sandbox.__uykuTvCaptions, true);
  assert.strictEqual((p.listeners.window.keydown || []).length, 1);
}

// 3) Önceki duraklatma: sayfa duraklatılmış açılır, sahibi taşınır
{
  const p = load({ boot: () => JSON.stringify({ tv: false, cap: false, adKeys: null, ubo: null, hold: true, owner: 'telefon' }) });
  assert.strictEqual(p.sandbox.__uykuHoldEarly, true, 'erken oynatma kilidi kurulmalı');
  assert.strictEqual(p.sandbox.__uykuHoldOwner, 'telefon');
  assert.strictEqual((p.listeners.document.play || []).length, 1);
}

// 4) Köprü yoksa / bozuk veri dönerse betik yine kurulur (yerleşik anahtarlarla)
[undefined, { boot: () => '{bozuk' }, { boot: () => { throw new Error('köprü yok'); } }].forEach((bridge) => {
  const p = load(bridge);
  assert.strictEqual(p.sandbox.__firePre, true);
  const out = p.parse('{"q":{"playerAds":[1],"p":"' + pad + '"}}');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(out)), { q: { p: pad } });
});

// 5) Yalnız ana çerçevede ve gömülü oynatıcı dışındaki sayfalarda kurulur
{
  const frame = load({ boot: () => '{}' }, { top: { baska: 1 } });
  assert.strictEqual(frame.sandbox.__firePre, undefined, 'alt çerçevede kurulmamalı');
  assert.strictEqual(frame.logs.length, 0);
  const embed = load({ boot: () => '{}' }, { location: { pathname: '/embed/abcdefghijk' } });
  assert.strictEqual(embed.sandbox.__firePre, undefined, 'gömülü oynatıcıda kurulmamalı');
}

console.log('preinject-boot.test.js: tüm testler geçti');
