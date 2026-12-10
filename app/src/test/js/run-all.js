// Bütün JS testlerini çalıştırır: node app/src/test/js/run-all.js
// (bu klasördeki *.test.js dosyaları; biri başarısızsa çıkış kodu 1)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).sort();
let failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  if (r.status === 0) {
    console.log('geçti       ' + f);
  } else {
    failed++;
    console.log('BAŞARISIZ   ' + f);
    console.log(((r.stderr || '') + (r.stdout || '')).trim().split('\n').slice(0, 12).join('\n'));
  }
}
console.log(failed ? failed + ' / ' + files.length + ' test dosyası başarısız' : files.length + ' test dosyasının hepsi geçti');
process.exit(failed ? 1 : 0);
