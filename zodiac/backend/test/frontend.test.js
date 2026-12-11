const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const HoangDao = require('../../frontend/js/cung-hoang-dao.js');
const ChiemTinh = require('../../frontend/js/luan-giai.js');
const DiaDiem = require('../../frontend/js/dia-diem.js');

function trang(flag = true, script = 'trang-ban-do.js') {
  const nodes = new Map(), timers = [];
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, {
      value: '', checked: false, disabled: false, innerHTML: '', textContent: '', events: {},
      addEventListener(type, handler) { this.events[type] = handler; },
      querySelector: () => ({}), querySelectorAll: () => [], scrollIntoView() {},
      requestSubmit() { this.events.submit({ preventDefault() {} }); },
    });
    return nodes.get(id);
  };
  const ctx = vm.createContext({ HoangDao, ChiemTinh, DiaDiem, Date, URLSearchParams,
    document: { getElementById: $ }, CSS: { escape: x => x },
    location: { hash: `#ngay=2000-01-01&gio=00:00&noi=vn-0&tz=Asia%2FBangkok${flag ? '&gio-uoc=1' : ''}` },
    setTimeout: fn => timers.push(fn), matchMedia: () => ({ matches: true }), VeBanDo: () => '',
  });
  ctx.window = ctx;
  for (const file of ['chung.js', script])
    vm.runInContext(fs.readFileSync(require.resolve(`../../frontend/js/${file}`), 'utf8'), ctx, { filename: file });
  timers.forEach(fn => fn());
  return $;
}

test('bản đồ sao ghi rõ giờ giữa canh từ trang chủ và bỏ nhãn khi người dùng nhập giờ hoặc phút', () => {
  const uoc = trang();
  assert.match(uoc('tom-tat').textContent, /ước tính.*giữa canh giờ/);
  assert.match(uoc('tom-tat').textContent, /giờ Tý.*ngày sinh/);
  assert.match(uoc('tom-tat').textContent, /01\/01\/2000.*00:00/);
  assert.doesNotMatch(trang(false)('tom-tat').textContent, /ước tính/);
  for (const [id, value, time] of [['h', '23', '23:00'], ['mi', '30', '00:30']]) {
    const $ = trang();
    $(id).value = value; $(id).events.input(); $('form').requestSubmit();
    assert.doesNotMatch($('tom-tat').textContent, /ước tính/);
    assert.ok($('tom-tat').textContent.includes(time));
    assert.match($('tom-tat').textContent, /01\/01\/2000/);
  }
  const $ = trang();
  $('khong-gio').checked = true; $('khong-gio').events.change(); $('form').requestSubmit();
  assert.match($('tom-tat').textContent, /không rõ giờ/);
  assert.doesNotMatch($('tom-tat').textContent, /ước tính/);
  assert.equal($('h').disabled, true); assert.equal($('mi').disabled, true);
  assert.match($('ghi-chu-nha').textContent, /chưa tính được cung Mọc/);
});

test('bản đồ sao và hợp đôi báo lỗi DST, ẩn kết quả cũ và tính lại được sau khi sửa giờ', () => {
  const noi = `tg-${DiaDiem.THE_GIOI.findIndex(x => x[3] === 'America/New_York')}`;
  const dien = ($, p = '', h = '2') => {
    for (const [id, value] of Object.entries({ y: '2024', m: '3', d: '10', h, mi: '30', noi })) $(p + id).value = value;
  };
  const $ = trang(false);
  assert.equal($('kq').hidden, false);
  dien($);
  assert.doesNotThrow(() => $('form').requestSubmit());
  assert.equal($('loi').hidden, false); assert.match($('loi').textContent, /02:30.*không tồn tại/);
  assert.equal($('kq').hidden, true);
  $('h').value = '3'; $('h').events.input(); $('form').requestSubmit();
  assert.equal($('loi').hidden, true); assert.equal($('kq').hidden, false);
  assert.match($('tom-tat').textContent, /03:30.*UTC-4/);
  const pair = trang(false, 'trang-hop-doi.js');
  dien(pair, 'a-', '1'); dien(pair, 'b-', '1'); pair('form').requestSubmit();
  assert.equal(pair('kq').hidden, false);
  for (const p of ['a-', 'b-']) {
    pair(p + 'h').value = '2';
    assert.doesNotThrow(() => pair('form').requestSubmit());
    assert.equal(pair('kq').hidden, true); assert.equal(pair('loi').hidden, false);
    assert.match(pair('loi').textContent, /không tồn tại/);
    pair(p + 'h').value = '3'; pair('form').requestSubmit();
    assert.equal(pair('loi').hidden, true); assert.equal(pair('kq').hidden, false);
  }
  assert.match(pair('tom-tat').textContent, /UTC-4/);
});
