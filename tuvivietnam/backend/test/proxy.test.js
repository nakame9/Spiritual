const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm'), { createRequire } = require('module');
const X = require('../lib/xacthuc');
const matKhau = 'proxy-test-123', bam = X.bamMatKhau(matKhau);

function ungDung(trustProxy) {
  const file = path.join(__dirname, '../server.js'), req = createRequire(file);
  const data = { nguoiDung: [{ id: 'admin', tenDangNhap: 'quantri', tenHienThi: 'Quản trị', vaiTro: 'admin', matKhau: bam }], baiViet: [], luanGiai: {} };
  const ctx = vm.createContext({ module: { exports: {} }, __dirname: path.dirname(file), console,
    process: { env: { TRO_LY_GIOI_HAN: '2', ...(trustProxy === undefined ? {} : { TRUST_PROXY: trustProxy }) } },
    require: n => n === './lib/kho' ? { moKho: () => ({ data, sua: fn => fn(data) }) } : req(n),
  });
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.module.exports;
}

function yeuCau(app, socketIp, ip = '198.51.100.2') {
  const req = Object.create(app.request);
  req.app = app; req.connection = req.socket = { remoteAddress: socketIp };
  req.headers = { 'x-forwarded-for': ip, 'x-forwarded-proto': 'https' };
  let cookie; X.taoPhien({ setHeader: (_, v) => { cookie = v; } }, req, 'admin');
  return { ip: req.ip, secure: req.secure, cookie };
}

test('mặc định trực tiếp bỏ qua IP và HTTPS do client tự khai trong header', () => {
  const app = ungDung();
  for (const ip of ['198.51.100.2', '198.51.100.3']) {
    const r = yeuCau(app, '203.0.113.1', ip);
    assert.strictEqual(r.ip, '203.0.113.1'); assert.strictEqual(r.secure, false);
    assert.ok(!r.cookie.includes('; Secure'));
  }
});

test('chỉ proxy IP/CIDR được cấu hình mới quyết định IP, HTTPS và cookie Secure', () => {
  const app = ungDung('127.0.0.1/32, ::1/128');
  const trusted = yeuCau(app, '127.0.0.1');
  assert.strictEqual(trusted.ip, '198.51.100.2'); assert.strictEqual(trusted.secure, true);
  assert.match(trusted.cookie, /; Secure/);
  const untrusted = yeuCau(app, '203.0.113.1');
  assert.strictEqual(untrusted.ip, '203.0.113.1'); assert.strictEqual(untrusted.secure, false);
  assert.ok(!untrusted.cookie.includes('; Secure'));
  assert.strictEqual(yeuCau(app, '::1').ip, '198.51.100.2');
  assert.strictEqual(yeuCau(app, '127.0.0.1', '198.51.100.2, 203.0.113.8').ip, '203.0.113.8');
});

test('proxy không nhận boolean, số hop hoặc CIDR rộng/toàn bộ và cấu hình sai', () => {
  for (const v of ['true', 'false', '1', 'abc', '127.0.0.1,', '127.0.0.1/33', '::1/129', '0.0.0.0/0', '::/0'])
    assert.throws(() => ungDung(v), /TRUST_PROXY/, v);
});

test('IPv6 mapped không thể mở rộng thành toàn bộ IPv4, vẫn nhận proxy cụ thể và mạng riêng', () => {
  for (const v of ['::ffff:127.0.0.1/96', '::ffff:0.0.0.0/96', '::ffff:c000:201/96', '0:0:0:0:0:ffff:c000:201/96', '::FFFF:C000:0201/95'])
    assert.throws(() => ungDung(v), /TRUST_PROXY/, v);
  const app = ungDung('::ffff:127.0.0.1/128, 10.0.0.0/8');
  for (const ip of ['127.0.0.1', '::ffff:127.0.0.1', '10.20.30.40']) assert.strictEqual(yeuCau(app, ip).ip, '198.51.100.2');
  const outside = yeuCau(app, '203.0.113.1');
  assert.strictEqual(outside.ip, '203.0.113.1'); assert.strictEqual(outside.secure, false);
  assert.ok(!outside.cookie.includes('; Secure'));
});

async function chay(t, trustProxy) {
  const server = ungDung(trustProxy).listen(0, '127.0.0.1');
  await new Promise(ok => server.once('listening', ok));
  t.after(() => new Promise(ok => { X.xoaSai('127.0.0.1'); server.close(ok); }));
  X.xoaSai('127.0.0.1');
  return (url, body, ip) => fetch(`http://127.0.0.1:${server.address().port}${url}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, 'X-Forwarded-Proto': 'https' }, body: JSON.stringify(body),
  });
}

test('trực tiếp không thể đổi XFF để vượt giới hạn đăng nhập hoặc AI', async t => {
  const goi = await chay(t);
  const login = (mk, ip) => goi('/api/admin/dang-nhap', { tenDangNhap: 'quantri', matKhau: mk }, ip);
  const ok = await login(matKhau, '198.51.100.1');
  assert.strictEqual(ok.status, 200); assert.ok(!ok.headers.get('set-cookie').includes('; Secure'));
  for (let i = 0; i < 5; i++) assert.strictEqual((await login('sai', `198.51.100.${i + 2}`)).status, 401);
  assert.strictEqual((await login(matKhau, '198.51.100.20')).status, 429);
  for (let i = 0; i < 3; i++) assert.strictEqual((await goi('/api/tro-ly', { cauHoi: 'Xin chào' }, `198.51.100.${i + 2}`)).status, i < 2 ? 200 : 429);
});

test('proxy tin cậy giữ giới hạn riêng cho IP thật và tạo cookie HTTPS an toàn', async t => {
  const goi = await chay(t, '127.0.0.1/32');
  const login = (mk, ip) => goi('/api/admin/dang-nhap', { tenDangNhap: 'quantri', matKhau: mk }, ip);
  for (let i = 0; i < 5; i++) assert.strictEqual((await login('sai', '198.51.100.90')).status, 401);
  assert.strictEqual((await login(matKhau, '198.51.100.90')).status, 429);
  const ok = await login(matKhau, '198.51.100.91');
  assert.strictEqual(ok.status, 200); assert.match(ok.headers.get('set-cookie'), /; Secure/);
  for (const ip of ['198.51.100.92', '198.51.100.93'])
    for (let i = 0; i < 3; i++) assert.strictEqual((await goi('/api/tro-ly', { cauHoi: 'Xin chào' }, ip)).status, i < 2 ? 200 : 429);
});
