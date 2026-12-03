// Oynatma listesinde sıralama: taşıma eyleminin kurulması. Çalıştır:
//   node app/src/test/js/inject-playlist.test.js
// Mobil YouTube sitesi sıralamayı sunmaz; uygulama satır menüsüne ekler ve
// YouTube'un liste düzenleme isteğine (edit_playlist) şu eylemi gönderir.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../../main/assets/inject.js'), 'utf8').replace(/\r\n/g, '\n');
const start = src.indexOf('function plPlan(');
const end = src.indexOf('\n  }\n', start) + 4;
assert(start > 0 && end > start, 'plPlan bulunamadı');
const plPlan = new Function(src.slice(start, end) + '\nreturn plPlan;')();

const rows = [{ v: 'A', s: 'sA' }, { v: 'B', s: 'sB' }, { v: 'C', s: 'sC' }, { v: 'D', s: 'sD' }];
const BEFORE = 'ACTION_MOVE_VIDEO_BEFORE', AFTER = 'ACTION_MOVE_VIDEO_AFTER';

// en üste: ilk videonun önüne
assert.deepStrictEqual(plPlan(rows, 2, 'top'), { action: BEFORE, setVideoId: 'sC', movedSetVideoIdSuccessor: 'sA' });
// bir yukarı: bir öncekinin önüne
assert.deepStrictEqual(plPlan(rows, 2, 'up'), { action: BEFORE, setVideoId: 'sC', movedSetVideoIdSuccessor: 'sB' });
// bir aşağı: bir sonrakinin arkasına
assert.deepStrictEqual(plPlan(rows, 1, 'down'), { action: AFTER, setVideoId: 'sB', movedSetVideoIdPredecessor: 'sC' });
// en alta: son videonun arkasına
assert.deepStrictEqual(plPlan(rows, 1, 'bottom'), { action: AFTER, setVideoId: 'sB', movedSetVideoIdPredecessor: 'sD' });

// zaten uçtaysa, tek videoluk listede ya da satır bulunamadıysa istek yok
assert.strictEqual(plPlan(rows, 0, 'top'), null);
assert.strictEqual(plPlan(rows, 0, 'up'), null);
assert.strictEqual(plPlan(rows, 3, 'down'), null);
assert.strictEqual(plPlan(rows, 3, 'bottom'), null);
assert.strictEqual(plPlan([rows[0]], 0, 'down'), null);
assert.strictEqual(plPlan(rows, -1, 'up'), null);
assert.strictEqual(plPlan(rows, 4, 'up'), null);
assert.strictEqual(plPlan(rows, 1, 'yana'), null);

console.log('inject-playlist.test.js: tüm testler geçti');
