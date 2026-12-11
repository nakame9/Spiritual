const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function menu(mobile = false) {
  const document = { activeElement: null, handlers: {}, documentElement: { style: { overflow: 'clip' } }, addEventListener(event, fn) { this.handlers[event] = fn; } };
  const element = () => ({ attrs: {}, handlers: {}, children: [], inert: false, visible: true,
    addEventListener(event, fn) { this.handlers[event] = fn; },
    setAttribute(key, value) { this.attrs[key] = value; },
    getAttribute(key) { return this.attrs[key] ?? null; },
    removeAttribute(key) { delete this.attrs[key]; },
    hasAttribute(key) { return key in this.attrs; },
    toggleAttribute(key, value) { if (value) this.attrs[key] = ''; else delete this.attrs[key]; },
    getClientRects() { return this.visible ? [{}] : []; },
    contains(node) { for (; node; node = node.parentElement) if (node === this) return true; return false; },
    focus() { document.activeElement = this; },
  });
  const append = (parent, ...children) => { parent.children.push(...children); children.forEach(child => { child.parentElement = parent; }); };
  const li = element(), button = element(), link = element();
  append(li, button, link);
  const targets = Object.fromEntries(['.menu', '.mo-menu', '.o-tim', '.mo-tim', '.dong-menu', '.menu-dong', '.brand'].map(key => [key, element()]));
  targets['.o-tim'].hidden = true;
  const site = Object.assign(element(), { querySelector: key => targets[key], querySelectorAll: () => [button] });
  const body = element(), wrap = element(), inside = element(), right = element(), main = element();
  document.body = body; append(body, wrap); append(wrap, site, main); append(site, inside);
  append(inside, targets['.brand'], targets['.menu'], right, targets['.o-tim'], targets['.menu-dong']);
  append(right, targets['.mo-menu'], targets['.mo-tim']); append(targets['.menu'], targets['.dong-menu'], li);
  const focusable = [targets['.dong-menu'], button, link];
  focusable.forEach(el => { el.offsetParent = inside; });
  targets['.menu'].querySelectorAll = () => focusable;
  document.querySelector = () => site;
  const timers = new Map(), windowEvents = {}; let id = 0;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../..', 'shared/site.js'), 'utf8'), {
    document, scrollY: 0, Date, requestAnimationFrame: fn => fn(), getComputedStyle: () => ({ display: mobile ? 'grid' : 'none' }), addEventListener(event, fn) { windowEvents[event] = fn; },
    setTimeout: fn => { timers.set(++id, fn); return id; }, clearTimeout: key => timers.delete(key),
  });
  li.handlers.pointerenter({ pointerType: 'mouse' });
  return { document, button, link, main, right, targets, leave: () => li.handlers.pointerleave({ pointerType: 'mouse' }),
    open: () => { targets['.mo-menu'].focus(); targets['.mo-menu'].handlers.click(); },
    resize: () => { mobile = false; targets['.mo-menu'].visible = false; windowEvents.resize(); },
    flush: () => { for (const fn of timers.values()) fn(); timers.clear(); },
  };
}

test('dropdown không đóng khi chuột rời nhưng focus bàn phím vẫn ở bên trong', () => {
  const p = menu(); p.link.focus(); p.leave(); p.flush();
  assert.strictEqual(p.button.getAttribute('aria-expanded'), 'true');
});

test('dropdown vẫn đóng khi chuột và focus đều ở ngoài nhóm', () => {
  const p = menu(); p.leave(); p.flush();
  assert.strictEqual(p.button.getAttribute('aria-expanded'), 'false');
});

test('dropdown kiểm tra focus sau thời gian chờ đóng, không dùng trạng thái cũ', () => {
  const p = menu(); p.leave(); p.link.focus(); p.flush();
  assert.strictEqual(p.button.getAttribute('aria-expanded'), 'true');
});

test('drawer là modal, cô lập nền và khôi phục trạng thái khi Escape', () => {
  const p = menu(true);
  p.targets['.brand'].inert = true;
  p.open();
  assert.strictEqual(p.targets['.menu'].getAttribute('role'), 'dialog');
  assert.strictEqual(p.targets['.menu'].getAttribute('aria-modal'), 'true');
  assert.strictEqual(p.main.inert, true); assert.strictEqual(p.right.inert, true);
  assert.strictEqual(p.targets['.menu'].inert, false); assert.strictEqual(p.targets['.menu-dong'].inert, false);
  assert.strictEqual(p.document.activeElement, p.targets['.dong-menu']);
  let trapped = false;
  p.targets['.menu'].handlers.keydown({ key: 'Tab', shiftKey: true, preventDefault() { trapped = true; } });
  assert.strictEqual(trapped, true); assert.strictEqual(p.document.activeElement, p.link);
  p.document.handlers.keydown({ key: 'Escape' });
  assert.strictEqual(p.main.inert, false); assert.strictEqual(p.right.inert, false);
  assert.strictEqual(p.targets['.brand'].inert, true);
  assert.strictEqual(p.targets['.menu'].getAttribute('role'), null);
  assert.strictEqual(p.targets['.menu'].getAttribute('aria-modal'), null);
  assert.strictEqual(p.document.documentElement.style.overflow, 'clip');
  assert.strictEqual(p.document.activeElement, p.targets['.mo-menu']);
});

test('chạm nền hoặc chuyển sang desktop đóng drawer và trả focus cho mục nhìn thấy', () => {
  const p = menu(true);
  p.open(); p.targets['.menu-dong'].handlers.click();
  assert.strictEqual(p.main.inert, false);
  p.open(); p.resize();
  assert.strictEqual(p.targets['.menu'].getAttribute('role'), null);
  assert.strictEqual(p.main.inert, false);
  assert.strictEqual(p.document.activeElement, p.targets['.brand']);
});

test('đóng drawer vẫn focus nút mở khi thao tác chạm không tự focus nút', () => {
  const p = menu(true);
  p.document.activeElement = p.document.body;
  p.targets['.mo-menu'].handlers.click();
  p.document.handlers.keydown({ key: 'Escape' });
  assert.strictEqual(p.document.activeElement, p.targets['.mo-menu']);
});
