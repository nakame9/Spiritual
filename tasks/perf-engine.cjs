// Chạy từ repo: node tasks/perf-engine.cjs. Chỉ đo engine Node, không đo trình duyệt.
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fixture = { ngay: 15, thang: 8, nam: 1990, gio: 5, namGioi: true };
const today = { y: 2026, m: 10, d: 24 };
const hash = result => createHash('sha256').update(JSON.stringify(result)).digest('hex');

if (process.argv.includes('--cold')) {
  const start = performance.now();
  const result = require('../tuvivietnam/frontend/js/tong-hop.js').duDoan(fixture, today);
  const ms = performance.now() - start;
  process.stdout.write(JSON.stringify({ ms, hash: hash(result) }));
} else {
  const cold = [];
  for (let i = 0; i < 10; i++) {
    const child = spawnSync(process.execPath, [__filename, '--cold'], { encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
    cold.push(JSON.parse(child.stdout));
  }
  const engine = require('../tuvivietnam/frontend/js/tong-hop.js');
  const first = engine.duDoan(fixture, today); // một lượt khởi động ngoài phần đo warm
  assert.equal(first.hoSo.tuVi.canChi, 'Canh Ngọ');
  assert.equal(first.hoSo.hoangDao.id, 'su-tu');
  assert.equal(first.hoSo.soHoc.so, 6);
  const expected = hash(first), warm = [];
  cold.forEach(sample => assert.equal(sample.hash, expected));
  for (let i = 0; i < 100; i++) {
    const start = performance.now(), result = engine.duDoan(fixture, today);
    warm.push(performance.now() - start);
    assert.equal(hash(result), expected);
  }
  const stats = samples => {
    const s = [...samples].sort((a, b) => a - b), n = s.length;
    return { count: n, median_ms: (s[Math.floor((n - 1) / 2)] + s[Math.floor(n / 2)]) / 2,
      p95_ms: s[Math.ceil(n * 0.95) - 1], min_ms: s[0], max_ms: s[n - 1] };
  };
  console.log(JSON.stringify({ measuredAt: new Date().toISOString(), node: process.version,
    platform: process.platform, arch: process.arch, fixture, today,
    cold: stats(cold.map(sample => sample.ms)), warm: stats(warm),
    deterministic: true, sha256: expected }, null, 2));
}
