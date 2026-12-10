// Test yardımcısı: inject.js'in TAMAMI tarayıcısız, sahte bir sayfada çalıştırılır
// (vm). Saat, zamanlayıcılar, video/oynatıcı, konum ve belge olayları testten
// yönetilir; denetimler Android'in yaptığı gibi window.__uykuTick ile yürütülür.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// git autocrlf ile çalışma kopyası CRLF olabilir
const SRC = fs.readFileSync(path.join(__dirname, '../../main/assets/inject.js'), 'utf8').replace(/\r\n/g, '\n');

function makeVideo(o) {
  return Object.assign({
    tagName: 'VIDEO', paused: true, ended: false, readyState: 0, currentTime: 0, duration: NaN,
    muted: false, volume: 1, playbackRate: 1, error: null, buffered: { length: 0 }, plays: 0,
    play() { this.plays++; return Promise.resolve(); },
    pause() { this.paused = true; },
  }, o || {});
}

// YouTube oynatıcısının (#movie_player) kullandığımız kadarı; çağrılar calls'ta birikir
function makePlayer(o) {
  const calls = [];
  const rec = (name) => function () { calls.push([name].concat(Array.prototype.slice.call(arguments))); };
  return Object.assign({
    calls, quality: 'unknown',
    classList: { contains() { return false; } },
    setPlaybackQualityRange: rec('setPlaybackQualityRange'),
    getPlaybackQuality() { return this.quality; },
    playVideo: rec('playVideo'), unMute: rec('unMute'), seekTo: rec('seekTo'),
  }, o || {});
}

function makeStore(seed) {
  const m = Object.assign({}, seed || {});
  return {
    data: m,
    getItem(k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
    removeItem(k) { delete m[k]; },
  };
}

function makePage(opts) {
  opts = opts || {};
  let now = opts.now || 1700000000000;
  const logs = [], navs = [], timers = [], intervals = [];
  const listeners = { document: {}, window: {} };
  const page = {
    video: opts.video === undefined ? null : opts.video,
    player: opts.player === undefined ? null : opts.player,
    online: opts.online !== false,
  };
  const loc = {
    href: opts.url || 'https://m.youtube.com/watch?v=abcdefghijk',
    replace(u) { navs.push({ at: now, to: u }); },
    reload() { navs.push({ at: now, to: 'reload' }); },
  };
  ['pathname', 'hostname', 'protocol', 'search'].forEach((k) => {
    Object.defineProperty(loc, k, { get() { return new URL(loc.href)[k]; } });
  });
  const add = (bag) => (type, fn) => { (bag[type] = bag[type] || []).push(fn); };
  const remove = (bag) => (type, fn) => { bag[type] = (bag[type] || []).filter((f) => f !== fn); };
  const document = {
    title: 'Video - YouTube',
    documentElement: { appendChild() {} },
    querySelector(sel) {
      if (sel === 'video') return page.video;
      if (sel === '#movie_player') return page.player;
      // testin verdiği ek öğeler (ör. 'ytm-app')
      if (opts.elements && Object.prototype.hasOwnProperty.call(opts.elements, sel)) return opts.elements[sel];
      return null;
    },
    // testin verdiği sahte öğe ağacı (opts.queryAll); yoksa yalnız sayfanın videosu
    querySelectorAll(sel) {
      const r = opts.queryAll ? opts.queryAll(sel) : null;
      if (r) return r;
      return sel === 'video' && page.video ? [page.video] : [];
    },
    getElementById() { return null; },
    contains() { return true; },
    createElement() { return { style: {}, appendChild() {} }; },
    addEventListener: add(listeners.document),
    removeEventListener: remove(listeners.document),
  };
  const sandbox = {
    document, location: loc, URL, console,
    navigator: { get onLine() { return page.online; } },
    localStorage: makeStore(opts.localStorage),
    // sessionStore: sayfa yenilemeleri arasında aynı sekme deposunu taşımak için
    sessionStorage: opts.sessionStore || makeStore(opts.sessionStorage),
    Date: { now: () => now },
    setTimeout(fn, ms) { timers.push({ at: now + (ms || 0), fn }); return timers.length; },
    clearTimeout() {},
    setInterval(fn) { intervals.push(fn); return intervals.length; },
    addEventListener: add(listeners.window),
    removeEventListener: remove(listeners.window),
    FireTube: Object.assign({
      log(m) { logs.push({ at: now, m }); },
      onPlaying() {}, onHold() {}, onVideo() {}, onAdBlocked() {}, onStopAtEndDone() {},
      isHold() { return false; },
    }, opts.bridge || {}),
  };
  sandbox.window = sandbox;
  Object.assign(sandbox, opts.globals || {});
  vm.createContext(sandbox);
  vm.runInContext(SRC, sandbox, { filename: 'inject.js' });

  function runTimers() {
    for (let guard = 0; guard < 100; guard++) {
      const due = timers.filter((t) => t.at <= now);
      if (!due.length) return;
      due.forEach((t) => timers.splice(timers.indexOf(t), 1));
      due.forEach((t) => t.fn());
    }
  }
  function dispatch(bag, type, target, extra) {
    let stopped = false;
    const ev = Object.assign({ type, target, stopImmediatePropagation() { stopped = true; } }, extra || {});
    (bag[type] || []).slice().forEach((fn) => { if (!stopped) fn(ev); });
  }
  return {
    page, loc, logs, navs, sandbox, listeners,
    now: () => now,
    // n saniye ilerlet: her saniye zamanlayıcılar + Android'in saniyelik tiki
    advance(n, each) {
      for (let i = 0; i < n; i++) {
        now += 1000;
        runTimers();
        if (each) each(i);
        if (sandbox.__uykuTick) sandbox.__uykuTick();
      }
    },
    // sayfanın kendi 300 ms'lik döngüsünün bir turu (uygulama öndeyken; saat ilerlemez)
    frame() { intervals.slice().forEach((fn) => fn()); },
    fire(type, target, extra) { dispatch(listeners.document, type, target, extra); },
    fireWindow(type) { dispatch(listeners.window, type, sandbox); },
    said(re) { return logs.filter((l) => re.test(l.m)); },
  };
}

module.exports = { makePage, makeVideo, makePlayer, makeStore };
