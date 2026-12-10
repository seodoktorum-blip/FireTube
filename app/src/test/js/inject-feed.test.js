// inject.js "akışta yalnız videolar" (hideNonVideo) testleri. Çalıştır:
//   node app/src/test/js/inject-feed.test.js
// Gönderi / anket / tanıtım öğeleri, içindeki üst düzey akış öğesiyle birlikte
// gizlenir. Sarmalayıcı genel bir kap olduğunda (videolarla aynı bölüm) ya da
// kullanıcı gönderinin kendi sayfasını açtığında gizlenmemesi gerekenler de gidiyordu.
const assert = require('assert');
const { makePage } = require('./harness');

// Yalnız etiket adıyla eşleşen küçük öğe ağacı (inject'in kullandığı kadar)
function node(tag, kids) {
  const n = { tagName: tag.toUpperCase(), style: {}, children: kids || [], parentElement: null };
  n.children.forEach((k) => { k.parentElement = n; });
  const tags = (sel) => sel.split(',').map((s) => s.trim().toUpperCase());
  n.matches = (sel) => tags(sel).indexOf(n.tagName) >= 0;
  n.closest = (sel) => { for (let e = n; e; e = e.parentElement) if (e.matches(sel)) return e; return null; };
  n.contains = (o) => { for (let e = o; e; e = e.parentElement) if (e === n) return true; return false; };
  n.querySelectorAll = (sel) => {
    const out = [];
    (function walk(e) { e.children.forEach((k) => { if (k.matches(sel)) out.push(k); walk(k); }); })(n);
    return out;
  };
  n.querySelector = (sel) => n.querySelectorAll(sel)[0] || null;
  n.append = (k) => { k.parentElement = n; n.children.push(k); };
  return n;
}
const shown = (n) => n.style.display !== 'none';
function open(url, root) {
  const h = makePage({ url, queryAll: (sel) => root.querySelectorAll(sel) });
  h.frame();
  assert.deepStrictEqual(h.said(/^HATA/), [], 'denetimler hata vermemeli');
  return h;
}
const video = () => node('ytm-video-with-context-renderer');
const post = (inside) => node('ytm-backstage-post-thread-renderer', [node('ytm-backstage-post-renderer', inside || [])]);

// 1) Ana akışta gönderi: kendi akış öğesiyle birlikte gizlenir (boşluk kalmaz), videolar kalır
{
  const item = node('ytm-rich-item-renderer', [post()]);
  const vItem = node('ytm-rich-item-renderer', [video()]);
  const h = open('https://m.youtube.com/', node('ytm-rich-grid-renderer', [vItem, item]));
  assert(!shown(item), 'gönderinin akış öğesi gizlenmeli');
  assert(shown(vItem), 'video öğesi kalmalı');
  assert.strictEqual(h.said(/^akıştan video dışı öğe gizlendi/).length, 1);
}

// 2) Anket videolarla AYNI bölümde: bölüm (ve videolar) kalır, yalnız anket gizlenir
{
  const v1 = video(), v2 = video();
  const poll = node('ytm-backstage-poll-renderer');
  const pollBox = node('div', [poll]);
  const section = node('ytm-item-section-renderer', [node('div', [v1, pollBox, v2])]);
  open('https://m.youtube.com/results?search_query=x', node('div', [section]));
  assert(shown(section), 'videoların bulunduğu bölüm gizlenmemeli');
  assert(shown(v1) && shown(v2), 'videolar kalmalı');
  assert(!shown(pollBox), 'anket (video içermeyen kutusuyla) gizlenmeli');
}

// 3) Videolar bölüme SONRADAN eklenirse (önce yalnız anket vardı) bölüm geri açılır
{
  const poll = node('ytm-backstage-poll-renderer');
  const list = node('div', [poll]);
  const section = node('ytm-item-section-renderer', [list]);
  const h = open('https://m.youtube.com/results?search_query=x', node('div', [section]));
  assert(!shown(section), 'yalnız anket varken bölüm gizlenir');
  const v1 = video();
  list.append(v1);
  h.frame();
  assert(shown(section), 'video gelince bölüm geri açılmalı');
  assert(shown(v1));
  assert(!shown(poll), 'anket gizli kalmalı');
}

// 4) Video eki olan gönderi: içindeki video gönderinin parçasıdır, akış öğesi yine gizlenir
{
  const item = node('ytm-rich-item-renderer', [post([video()])]);
  open('https://m.youtube.com/', node('div', [item]));
  assert(!shown(item));
}

// 5) Gönderinin kendi sayfası (/post/<kimlik>): kullanıcı gönderiyi açtı, gizlenmez
{
  const p = post();
  const section = node('ytm-item-section-renderer', [p]);
  open('https://m.youtube.com/post/UgkxAbCdEfGh123', node('div', [section]));
  assert(shown(section) && shown(p), 'açılan gönderi görünmeli');
}

// 6) Kanalın Gönderiler sekmesi (eski ve yeni adres): dokunulmaz
['https://m.youtube.com/@kanal/posts', 'https://m.youtube.com/channel/UCabc/community'].forEach((url) => {
  const item = node('ytm-rich-item-renderer', [post()]);
  open(url, node('div', [item]));
  assert(shown(item), url + ': gönderiler görünmeli');
});

console.log('inject-feed.test.js: tüm testler geçti');
