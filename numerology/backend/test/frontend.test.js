const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const SoHoc = require('../../frontend/js/so-hoc.js');

test('đổi cách tính năm cập nhật cả thẻ chỉ số và chu kỳ, giữ trường phái đã chọn', () => {
  const nodes = new Map();
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      value: '', innerHTML: '', textContent: '', events: {},
      addEventListener(type, handler) { this.events[type] = handler; },
      setAttribute() {}, scrollIntoView() {},
    });
    return nodes.get(id);
  };
  for (const [id, value] of Object.entries({ d: '31', m: '12', y: '2000', ten: 'Lê Thị Thu', phai: 'quocTe', 'truong-phai': 'duongLich' })) node(id).value = value;
  vm.runInNewContext(fs.readFileSync(require.resolve('../../frontend/js/trang-so-hoc.js'), 'utf8'), {
    SoHoc, document: { getElementById: node, querySelectorAll: () => [] },
    location: { hash: '' }, URLSearchParams, matchMedia: () => ({ matches: false }),
    Date, Intl: { DateTimeFormat: class { format() { return '2026-12-10'; } } },
  });
  node('form').events.submit({ preventDefault() {} });
  for (const [cach, year, n, m, d] of [['duongLich', 2026, 8, 2, 3], ['sinhNhat', 2025, 7, 1, 2], ['duongLich', 2026, 8, 2, 3]]) {
    node('truong-phai').value = cach;
    node('truong-phai').events.change();
    const cards = node('chi-so').innerHTML, panel = node('nam-ca-nhan').innerHTML;
    assert.match(cards, new RegExp(`Năm cá nhân ${year}</span><b>${n}</b>`));
    assert.match(cards, new RegExp(`Tháng cá nhân \\(tháng 12\\)</span><b>${m}</b>`));
    assert.match(cards, new RegExp(`Ngày cá nhân hôm nay</span><b>${d}</b>`));
    assert.match(panel, new RegExp(`Năm cá nhân số ${n}:`));
    assert.match(panel, new RegExp(`Tháng cá nhân \\(tháng 12\\): số ${m},`));
    assert.match(panel, new RegExp(`Ngày cá nhân hôm nay: số ${d},`));
    assert.match(node('so-lon').innerHTML, /Lê Thị Thu · sinh 31\/12\/2000/);
    assert.match(node('quy-tac').textContent, /quốc tế/);
    assert.equal(node('phai').value, 'quocTe');
  }
});
