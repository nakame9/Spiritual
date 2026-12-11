const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Tarot = require('../../frontend/js/bo-bai.js');

const good = { id: 'good1', luc: '2026-12-10T12:00:00.000Z', kieu: '1la', chuDe: 'tongquan',
  cauHoi: 'Câu hỏi đã lưu', chon: [{ id: 19, nguoc: false }], ghiChu: 'Ghi chú cũ' };

function trang(raw) {
  let stored = raw, writes = 0;
  const nodes = new Map(), options = { blocked: false, blockedRead: false };
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, { hidden: true, innerHTML: '', textContent: '', events: {},
      addEventListener(type, fn) { this.events[type] = fn; }, scrollIntoView() {},
    });
    return nodes.get(id);
  };
  const ctx = vm.createContext({ Tarot, LaBai: { theLa: c => `<svg>${c.ten}</svg>` }, document: { getElementById: $ }, Date, Intl,
    matchMedia: () => ({ matches: true }), localStorage: {
      getItem() { if (options.blockedRead) throw new Error('storage blocked'); return stored; },
      setItem(_, value) { writes++; if (options.blocked) throw new Error('quota exceeded'); stored = value; },
    },
  });
  ctx.window = ctx;
  const run = file => vm.runInContext(fs.readFileSync(require.resolve(`../../frontend/js/${file}`), 'utf8'), ctx, { filename: file });
  run('lich-su.js');
  return { $, history: ctx.TarotLichSu, options, raw: () => stored, writes: () => writes, view: () => run('trang-lich-su.js') };
}

test('lịch sử chỉ bỏ bản ghi hỏng, giữ và hiển thị bản ghi tốt mà không ghi lại storage', () => {
  const raw = JSON.stringify([good, null, {}, { ...good, chon: [null] }, { ...good, chon: [{ id: -1 }] },
    { ...good, chon: [{ id: 78 }] }, { ...good, chon: [{ id: '19' }] }, { ...good, chon: [{ id: 19, nguoc: 'false' }] },
    { ...good, kieu: 'toString' }, { ...good, chuDe: 'toString' }, { ...good, kieu: { toString: null } },
    { ...good, cauHoi: { toString: null } }, { ...good, ghiChu: {} }, { ...good, id: '' }, { ...good, luc: 'ngay-hong' },
    { ...good, luc: null }, { ...good, luc: '2026-02-30T12:00:00.000Z' },
    { ...good, kieu: '3la', chon: [{ id: 1 }, { id: 1 }, { id: 2 }] }, { ...good, id: 'good2' }]);
  const p = trang(raw);
  assert.deepEqual(Array.from(p.history.doc(), x => x.id), ['good1', 'good2']);
  assert.doesNotThrow(p.view);
  assert.equal(p.$('dem').textContent, '2 lần trải bài đã lưu.');
  assert.match(p.$('ds').innerHTML, /Câu hỏi đã lưu/);
  assert.equal(p.raw(), raw);
  assert.equal(p.writes(), 0);
});

test('JSON sai, dữ liệu sai kiểu hoặc chặn đọc không làm trang lịch sử crash hay ghi đè', () => {
  for (const raw of ['{', 'null', '{}', '42', '"sai-kieu"']) {
    const p = trang(raw);
    assert.equal(p.history.doc().length, 0);
    assert.doesNotThrow(p.view);
    assert.equal(p.$('trong').hidden, false);
    assert.equal(p.raw(), raw);
    assert.equal(p.writes(), 0);
  }
  const p = trang(JSON.stringify([good])); p.options.blockedRead = true;
  assert.equal(p.history.doc().length, 0);
  assert.doesNotThrow(p.view);
  assert.equal(p.writes(), 0);
});

test('quota ghi/lưu ghi chú/xóa thất bại giữ dữ liệu cũ và hiển thị thông báo lỗi', () => {
  const raw = JSON.stringify([good]), p = trang(raw);
  p.options.blocked = true;
  assert.equal(p.history.luu({ ...good, id: null }), null);
  assert.equal(p.history.suaGhiChu('good1', 'Không được lưu'), false);
  assert.equal(p.history.xoa('good1'), false);
  assert.equal(p.raw(), raw);
  p.view();
  const status = { textContent: '' }, li = { dataset: { id: 'good1' }, querySelector: () => status };
  const button = { dataset: { chac: '1' }, closest: selector => selector === 'li.ls' ? li : selector === '.xoa' ? button : null };
  p.$('ds').events.click({ target: button });
  assert.match(status.textContent, /không.*xóa|không cho lưu/);
  assert.equal(p.raw(), raw);
  p.options.blocked = false;
  assert.equal(p.history.suaGhiChu('good1', 'Đã sửa'), true);
  assert.equal(JSON.parse(p.raw()).length, 1);
  assert.equal(JSON.parse(p.raw())[0].ghiChu, 'Đã sửa');
});
