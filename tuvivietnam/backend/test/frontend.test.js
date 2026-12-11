// Hồi quy cho form trợ lý và hồ sơ lưu trong trình duyệt, không cần máy chủ.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const TroLy = require('../../frontend/js/tro-ly.js');
const ThuVien = require('../../frontend/js/thu-vien.js');

function trang(file, duLieu = {}) {
  const elements = {}, events = {}, requests = [], store = new Map(Object.entries(duLieu).map(([k, v]) => [k, JSON.stringify(v)]));
  let timersCleared = 0;
  const $ = id => elements[id] ||= (() => {
    let value = '';
    return { get value() { return value; }, set value(v) { value = String(v === null ? '' : v); },
      checked: false, disabled: false, innerHTML: '', textContent: '',
      addEventListener(event, fn) { events[`${id}:${event}`] = fn; },
      insertAdjacentHTML(_, html) { this.innerHTML += html; this.lastElementChild = { scrollIntoView() {} }; },
    };
  })();
  const localStorage = { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  const ctx = vm.createContext({ document: { getElementById: $ }, localStorage, TroLy: { ...TroLy }, ThuVien, Date, Intl, AbortController,
    setTimeout: () => 1, clearTimeout: () => timersCleared++, matchMedia: () => ({ matches: true }),
    fetch: async (_, options) => { requests.push(JSON.parse(options.body)); throw new Error('offline'); },
  });
  ctx.window = ctx;
  for (const script of ['tra-cuu.js', file]) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../frontend/js', script), 'utf8'), ctx, { filename: script });
  return { $, events, requests, ctx, store, timersCleared: () => timersCleared,
    submit: () => events['f-hoi:submit']({ preventDefault() {} }),
  };
}

test('trợ lý chặn ngày không có trên lịch, nhận đúng ngày nhuận', async () => {
  const p = trang('trang-tro-ly.js');
  for (const date of [[1, 0, 1990], [1, 13, 1990], [31, 2, 1990], [29, 2, 1900], [0, 1, 1990]]) {
    ['ad', 'am', 'ay'].forEach((id, i) => { p.$(id).value = date[i]; });
    p.$('cau-hoi').value = 'Số chủ đạo của tôi?';
    await p.submit();
    assert.strictEqual(p.requests.length, 0, `Ngày ${date.join('/')} vẫn được gửi đi`);
    assert.strictEqual(p.$('gui').disabled, false);
    assert.match(p.$('trang-thai').textContent, /Ngày sinh/);
  }
  ['ad', 'am', 'ay'].forEach((id, i) => { p.$(id).value = [29, 2, 2000][i]; });
  await p.submit();
  assert.strictEqual(p.requests.length, 1);
  assert.strictEqual(p.$('trang-thai').textContent, '');
});

test('trợ lý báo lỗi tính dự phòng, mở lại nút Hỏi và cho phép hỏi tiếp', async () => {
  const p = trang('trang-tro-ly.js', { 'tra-cuu-ho-so': { d: 1, m: 1, y: 1990, gio: 1, gioiTinh: 'nam' } });
  p.ctx.TroLy.tinh = () => { throw new Error('Không tính được dữ liệu'); };
  p.$('cau-hoi').value = 'Cung Quan Lộc của tôi?';
  await p.submit();
  assert.strictEqual(p.$('gui').disabled, false);
  assert.strictEqual(p.$('trang-thai').textContent, 'Không tính được dữ liệu');
  assert.strictEqual(p.timersCleared(), 1);
  p.ctx.TroLy.tinh = TroLy.tinh;
  p.$('cau-hoi').value = 'Cung Quan Lộc của tôi?';
  await p.submit();
  assert.strictEqual(p.requests.length, 2);
  assert.match(p.$('hoi-thoai').innerHTML, /Chính tinh:/);
  assert.strictEqual(p.$('trang-thai').textContent, '');
  assert.strictEqual(p.timersCleared(), 2);
});

test('xóa tên, giờ hoặc ngày sinh khỏi form được lưu và không xuất hiện lại', () => {
  const p = trang('trang-tro-ly.js', { 'tra-cuu-ho-so': { d: 1, m: 1, y: 1990, gio: 2, gioiTinh: 'nam', ten: 'ReviewTest', khac: 'giữ lại' } });
  p.$('ten').value = ''; p.$('gio').value = '';
  p.events['ho-so:change']();
  const saved = JSON.parse(p.store.get('tra-cuu-ho-so'));
  assert.strictEqual(saved.ten, undefined); assert.strictEqual(saved.gio, undefined);
  assert.strictEqual(saved.khac, 'giữ lại');
  const reloaded = trang('trang-tro-ly.js', { 'tra-cuu-ho-so': saved });
  assert.strictEqual(reloaded.$('ten').value, ''); assert.strictEqual(reloaded.$('gio').value, '');
  ['ad', 'am', 'ay'].forEach(id => { p.$(id).value = ''; });
  p.events['ho-so:change']();
  const cleared = JSON.parse(p.store.get('tra-cuu-ho-so'));
  assert.strictEqual(cleared.y, undefined);
  const blank = trang('trang-tro-ly.js', { 'tra-cuu-ho-so': cleared });
  for (const id of ['ad', 'am', 'ay']) assert.strictEqual(blank.$(id).value, '');
});

test('hồ sơ tra cứu hiển thị và xóa riêng được khi chưa có hồ sơ lá số', () => {
  const p = trang('trang-tai-khoan.js', { 'tra-cuu-ho-so': { d: 1, m: 1, y: 1990 } });
  assert.match(p.$('hs').innerHTML, /Hồ sơ tra cứu: 1\/1\/1990/);
  assert.match(p.$('hs').innerHTML, /data-xoa="tra-cuu-ho-so"/);
  p.events['tk:click']({ target: { closest: () => ({ dataset: { xoa: 'tra-cuu-ho-so' } }) } });
  assert.strictEqual(p.store.has('tra-cuu-ho-so'), false);
  assert.match(p.$('hs').innerHTML, /Chưa có hồ sơ ngày sinh/);
});

test('trang chủ giữ hồ sơ khi ngày sai, chuyển đúng ngày âm và bỏ kết quả đã cũ', () => {
  const DiaDiem = require('../../../zodiac/frontend/js/dia-diem.js');
  const original = JSON.stringify({ ten: 'Hồ sơ cũ', ngay: 1, thang: 1, namSinh: 2000, nam: true, gio: 1 });
  let saved = original;
  const nodes = new Map();
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, {
      value: '', checked: false, hidden: true, innerHTML: '', textContent: '', events: {},
      options: DiaDiem.MUI_GIO.map(([value]) => ({ value })),
      addEventListener(type, handler) { this.events[type] = handler; },
      querySelector() { return {}; }, scrollIntoView() {},
    });
    return nodes.get(id);
  };
  const location = { href: '' };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../frontend/js/trang-chu.js'), 'utf8'), {
    TuVi: require('../../frontend/js/tuvi.js'), TongHop: require('../../frontend/js/tong-hop.js'), DiaDiem,
    document: { getElementById: $, querySelector: $, querySelectorAll: () => [] }, window: {}, location,
    localStorage: { getItem: () => saved, setItem: (_, value) => { saved = value; } },
    layApi: () => Promise.resolve([]), Date, matchMedia: () => ({ matches: true }),
    Intl: { DateTimeFormat: class { format() { return '2026-12-10'; } } },
  });
  const open = tool => $('.nut-phu').events.click({ target: { closest: () => ({ dataset: { di: tool } }) } });
  $('q-ngay').value = '31'; $('q-thang').value = '2';
  open('so-hoc');
  assert.strictEqual(saved, original);
  assert.strictEqual(location.href, '');
  assert.strictEqual($('q-err').hidden, false);
  $('q-ngay').value = '1'; $('q-thang').value = '1'; $('q-namsinh').value = '2023'; $('q-am').checked = true;
  open('ban-do');
  const hash = new URLSearchParams(location.href.split('#')[1]);
  assert.strictEqual(hash.get('ngay'), '2023-01-22');
  assert.strictEqual(hash.get('gio-uoc'), '1');
  assert.strictEqual(JSON.parse(saved).ten, 'Hồ sơ cũ');
  $('q-form').events.submit({ preventDefault() {} });
  assert.strictEqual($('kq').hidden, false);
  $('q-form').events.change({ target: { name: 'q-lich' } });
  assert.strictEqual($('kq').hidden, true);
  assert.strictEqual($('q-err').hidden, true);
});
