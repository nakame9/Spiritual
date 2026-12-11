const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function khoGia() {
  const files = new Map(), file = path.join('memory', 'du-lieu.json');
  let loi = '';
  const fakeFs = {
    mkdirSync() {}, existsSync: f => files.has(f),
    readFileSync: f => files.get(f) || JSON.stringify([{ slug: 'bai-mau' }]),
    writeFileSync(f, s) { if (loi === 'ghi') throw new Error('ENOSPC'); files.set(f, s); },
    renameSync(a, b) { if (loi === 'rename') throw new Error('EACCES'); files.set(b, files.get(a)); files.delete(a); },
  };
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lib/kho.js'), 'utf8'), {
    module, __dirname: path.join(__dirname, '../lib'), require: n => n === 'fs' ? fakeFs : require(n),
  });
  const mo = () => module.exports.moKho('memory');
  return { kho: mo(), mo, datLoi: v => { loi = v; }, docFile: () => JSON.parse(files.get(file)) };
}

test('kho mới, lưu thành công và mở lại giữ đúng dữ liệu và kết quả callback', () => {
  const p = khoGia();
  assert.strictEqual(p.kho.data.baiViet[0].slug, 'bai-mau');
  const u = { id: 'mot', ten: 'Ban đầu' };
  assert.strictEqual(p.kho.sua(d => d.nguoiDung.push(u)), 1);
  p.kho.sua(() => { u.ten = 'Đã lưu'; });
  assert.strictEqual(p.docFile().nguoiDung[0].ten, 'Đã lưu');
  assert.strictEqual(p.mo().data.nguoiDung[0].ten, 'Đã lưu');
});

for (const loi of ['callback', 'serialize', 'ghi', 'rename']) {
  test(`kho hoàn tác lỗi ${loi}, giữ tham chiếu cũ và không ghi ké thay đổi thất bại`, () => {
    const p = khoGia(), u = { id: 'mot', ten: 'Ban đầu' };
    p.kho.sua(d => d.nguoiDung.push(u));
    const root = p.kho.data, users = root.nguoiDung, truoc = JSON.stringify(p.docFile());
    p.datLoi(loi);
    assert.throws(() => p.kho.sua(d => {
      u.ten = 'Thất bại'; users.splice(0, 1); d.nguoiDung = [{ id: 'khac' }]; d.them = true;
      if (loi === 'callback') throw new Error('callback');
      if (loi === 'serialize') d.vong = d;
    }));
    assert.strictEqual(p.kho.data, root);
    assert.strictEqual(p.kho.data.nguoiDung, users);
    assert.strictEqual(users[0], u);
    assert.strictEqual(u.ten, 'Ban đầu');
    assert.strictEqual(JSON.stringify(p.kho.data), truoc);
    assert.strictEqual(JSON.stringify(p.docFile()), truoc);
    p.datLoi('');
    p.kho.sua(() => { u.ten = 'Đã lưu sau lỗi'; });
    assert.strictEqual(p.docFile().nguoiDung[0].ten, 'Đã lưu sau lỗi');
    assert.strictEqual(p.docFile().them, undefined);
  });
}
