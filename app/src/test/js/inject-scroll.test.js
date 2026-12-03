// İç kaydırma alanı testi. Çalıştır: node app/src/test/js/inject-scroll.test.js
// Oynatma listesi kendi kayan panelinde: liste aşağı kaydırılmışken yukarı
// çekmek Android'in "aşağı çek-yenile" hareketine gidiyordu (sayfa yenilendi,
// liste başa döndü). Dokunuşta sayfa, parmağın altındaki iç alanın durumunu
// Android'e bildirir; Android o dokunuşta yenileme hareketini bırakır.
const assert = require('assert');
const { makePage } = require('./harness');

function el(tag, style, props, parent) {
  return Object.assign({ tagName: tag.toUpperCase(), _style: style || {}, parentElement: parent || null,
    scrollTop: 0, scrollHeight: 0, clientHeight: 0,
    closest(sel) { let e = this; while (e) { if (e._match && e._match(sel)) return e; e = e.parentElement; } return null; } },
  props || {});
}
function setup() {
  const sent = [];
  const h = makePage({
    url: 'https://m.youtube.com/watch?v=abcdefghijk&list=PLx',
    bridge: { touchScroll(s) { sent.push(s); } },
    globals: { getComputedStyle: (e) => ({ overflowY: (e._style && e._style.overflowY) || 'visible' }) },
  });
  return { h, sent };
}

// 1) Liste aşağı kaydırılmış: yenileme bırakılmalı (2)
{
  const { h, sent } = setup();
  const list = el('div', { overflowY: 'auto' }, { scrollTop: 840, scrollHeight: 3000, clientHeight: 500 });
  const item = el('a', {}, {}, el('div', {}, {}, list));
  h.fire('touchstart', item);
  assert.deepStrictEqual(sent, [2]);
}

// 2) Listenin en üstündeyken: iç alan var ama yukarıda bir şey yok (1)
{
  const { h, sent } = setup();
  const list = el('div', { overflowY: 'scroll' }, { scrollTop: 0, scrollHeight: 3000, clientHeight: 500 });
  h.fire('touchstart', el('span', {}, {}, list));
  assert.deepStrictEqual(sent, [1]);
}

// 3) Sayfanın kendisi (iç alan yok) ya da taşmayan iç alan: normal (0)
{
  const { h, sent } = setup();
  const short = el('div', { overflowY: 'auto' }, { scrollTop: 0, scrollHeight: 400, clientHeight: 500 });
  h.fire('touchstart', el('span', {}, {}, el('div', {}, {}, short)));
  assert.deepStrictEqual(sent, [0]);
  // iç alandan sonra sayfaya dokununca yeniden 0 bildirilir
  const list = el('div', { overflowY: 'auto' }, { scrollTop: 5, scrollHeight: 3000, clientHeight: 500 });
  h.fire('touchstart', el('a', {}, {}, list));
  h.fire('touchstart', el('p', {}, {}, el('div')));
  assert.deepStrictEqual(sent, [0, 2, 0]);
}

// 4) Aynı durum art arda bildirilmez (her dokunuşta köprü çağrısı olmasın)
{
  const { h, sent } = setup();
  h.fire('touchstart', el('p'));
  h.fire('touchstart', el('p'));
  assert.deepStrictEqual(sent, [0]);
}

console.log('inject-scroll.test.js: tüm testler geçti');
