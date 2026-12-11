const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const XemNgay = require('../../frontend/js/lich-ngay.js');

function trang(hash) {
  const nodes = new Map(), calls = [];
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, { value: '', hidden: true, innerHTML: '', textContent: '', events: {},
      addEventListener(type, fn) { this.events[type] = fn; }, scrollIntoView() {},
    });
    return nodes.get(id);
  };
  const location = { hash };
  vm.runInNewContext(fs.readFileSync(require.resolve('../../frontend/js/trang-xem-ngay.js'), 'utf8'), {
    XemNgay: { ...XemNgay, xemNgay(...args) { calls.push(args); return XemNgay.xemNgay(...args); } },
    document: { getElementById: $ }, location, URLSearchParams, Date,
    history: { replaceState(_, __, value) { location.hash = value; } },
    Intl: { DateTimeFormat: class { format() { return '2026-12-11'; } } }, matchMedia: () => ({ matches: true }),
  });
  return { $, calls, location };
}

test('hash ngày sai giữ lịch hôm nay, báo lỗi và không chuyển ngày sai vào engine', () => {
  for (const date of ['2026-00-01', '2026-13-01', '2026-01-00', '2026-01-32', '2023-02-29', '1900-02-29', '2026-02-30', '1899-12-31', '2101-01-01', '', 'khong-phai-ngay']) {
    const p = trang(`#ngay=${date}&nam=1990&tz=-8`);
    assert.equal(p.$('ngay').value, '2026-12-11', date);
    assert.equal(p.$('h-lich').textContent, 'Tháng 12/2026', date);
    assert.equal(p.$('loi').hidden, false, date);
    assert.match(p.$('loi').textContent, /liên kết.*không hợp lệ.*hôm nay/, date);
    assert.ok(p.calls.every(([d, m, y]) => d === 11 && m === 12 && y === 2026), date);
    assert.equal(p.calls[0][3].namSinh, 1990);
    assert.equal(p.calls[0][3].tz, -8);
  }
});

test('hash ngày hợp lệ nhận năm biên, năm nhuận, tuổi/múi giờ và cho sửa lại lỗi', () => {
  for (const date of ['1900-01-01', '2000-02-29', '2100-12-31']) {
    const p = trang(`#ngay=${date}&nam=1984&tz=8`);
    assert.equal(p.$('ngay').value, date);
    assert.equal(p.$('loi').hidden, true);
    assert.equal(p.calls[0][3].namSinh, 1984);
    assert.equal(p.calls[0][3].tz, 8);
  }
  const p = trang('#ngay=2026-13-01');
  p.$('ngay').value = '2000-02-29';
  p.$('form').events.submit({ preventDefault() {} });
  assert.equal(p.$('loi').hidden, true);
  assert.match(p.location.hash, /ngay=2000-02-29/);
  assert.equal(trang('').$('loi').hidden, true);
});
