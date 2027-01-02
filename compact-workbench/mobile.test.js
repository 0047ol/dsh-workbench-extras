import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'client.js'), 'utf8');
const cut = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a); assert.ok(a >= 0 && b > a); return source.slice(a, b); };
const focusSource = cut('function installSwitchFocus(', 'function installMobileSettings(');
const settingsSource = cut('function installMobileSettings(', 'function installInteractionGuards(');
const makeFocus = Function('window', 'document', 'matchMedia', 'navigator', 'performance', `${focusSource};return installSwitchFocus;`);
const makeSettings = Function('window', 'document', 'performance', 'setTimeout', 'clearTimeout', `${settingsSource};return installMobileSettings;`);

function emitter() {
  const map = new Map();
  return {
    addEventListener(type, fn) { if (!map.has(type)) map.set(type, []); map.get(type).push(fn); },
    removeEventListener(type, fn) { const list = map.get(type); const i = list ? list.indexOf(fn) : -1; if (i >= 0) list.splice(i, 1); },
    fire(type, event) { for (const fn of [...(map.get(type) || [])]) fn(event); },
    count() { return [...map.values()].reduce((n, list) => n + list.length, 0); },
  };
}

function focusEnv(mobile = true) {
  const win = emitter(), body = {};
  const doc = { documentElement: { dataset: { rdshDeviceMode: mobile ? 'mobile' : 'desktop' } }, activeElement: body };
  const node = (isInput, key) => ({
    dataset: key ? { rowKey: key } : {},
    matches: sel => isInput && sel.includes('[data-composer-input]'),
    closest(sel) { if (key && sel.includes('[data-row-key^="session:"]')) return this; if (isInput && (sel.includes('[data-composer-input]') || sel.includes('[data-composer-card]'))) return this; return null; },
    focus() { doc.activeElement = this; win.fire('focus', { type: 'focus', target: this }); },
    blur() { if (doc.activeElement === this) doc.activeElement = body; },
  });
  const input = node(true, ''), rowB = node(false, 'session:B');
  const store = { key: 'A', subs: new Set(), getSnapshot() { return { key: this.key }; }, subscribe(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }, set(k) { this.key = k; for (const fn of [...this.subs]) fn(); } };
  const dispose = makeFocus(win, doc, () => ({ matches: false }), { userAgent: 'Mozilla/5.0 (Windows NT 10.0) desktop' }, { now: () => 1000 })(store);
  return { win, doc, input, rowB, store, dispose };
}

function settingsEnv(mobile = true, fail = '') {
  const win = emitter();
  let now = 1000, seq = 0;
  const timers = new Map();
  const setT = (fn, ms = 0) => { const id = ++seq; timers.set(id, { at: now + ms, fn }); return id; };
  const clearT = id => { timers.delete(id); };
  const advance = ms => { const end = now + ms; for (;;) { let best = null; for (const [id, t] of timers) if (t.at <= end && (!best || t.at < best.t.at || (t.at === best.t.at && id < best.id))) best = { id, t }; if (!best) break; now = best.t.at; timers.delete(best.id); best.t.fn(); } now = end; };
  const doc = { documentElement: { dataset: { rdshDeviceMode: mobile ? 'mobile' : 'desktop' } }, hidden: false, _modal: null, _hit: null, querySelector(s) { return s.includes('data-shortcut-modal') ? this._modal : null; }, elementFromPoint() { return this._hit; } };
  const row = { isConnected: true, disabled: false, closest(s) { return s.includes('rdsh-settings-row') ? this : null; } };
  const child = { closest(s) { return row.closest(s); } };
  doc._hit = row;
  let opened = 0, legacy = 0;
  const ctx = { slots: { entries() {
    if (fail === 'entries') throw new Error('entries failed');
    if (fail === 'empty') return [];
    return [{ children: { 'settings.launcher': {} }, store: { create() { return { actions: { open() { if (fail === 'open') throw new Error('open failed'); opened += 1; doc._modal = {}; } } }; } } }];
  } } };
  const dispose = makeSettings(win, doc, { now: () => now }, setT, clearT)(ctx);
  const event = (type, target = row, extra = {}) => {
    const e = { type, target, defaultPrevented: false, stopped: false, touches: [], changedTouches: [], preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...extra };
    win.fire(type, e);
    return e;
  };
  return { win, doc, row, child, dispose, advance, opened: () => opened, legacy: () => legacy,
    click(target = row) { const e = event('click', target); if (!e.stopped) legacy += 1; return e; },
    touch(type, p = { identifier: 1, clientX: 100, clientY: 100 }, target = row) { return event(type, target, { touches: type === 'touchend' ? [] : [p], changedTouches: [p] }); },
    setHit(node) { doc._hit = node; } };
}

const P = (x = 100, y = 100) => ({ identifier: 1, clientX: x, clientY: y });

test('侧栏切换：行点击先压住旧输入，窗口内恢复聚焦仍被拒绝', () => {
  const h = focusEnv();
  h.input.focus(); h.win.fire('click', { type: 'click', target: h.rowB });
  assert.notEqual(h.doc.activeElement, h.input, '侧栏点击后旧输入应失焦');
  h.store.set('B'); h.input.focus();
  assert.notEqual(h.doc.activeElement, h.input, '切换后窗口内聚焦应被拒绝');
});

test('主动输入：pointerdown 与 keydown 都能解除抑制', () => {
  const h = focusEnv();
  h.input.focus(); h.store.set('B'); assert.notEqual(h.doc.activeElement, h.input);
  h.win.fire('pointerdown', { type: 'pointerdown', target: h.input }); h.input.focus();
  assert.equal(h.doc.activeElement, h.input, '主动点输入区后应允许聚焦');
  h.store.set('C'); assert.notEqual(h.doc.activeElement, h.input);
  h.win.fire('keydown', { type: 'keydown', target: h.input }); h.input.focus();
  assert.equal(h.doc.activeElement, h.input, '按键后应允许聚焦');
});

test('IME：compositionstart 取消抑制并保护 composing，compositionend 后恢复抑制', () => {
  const h = focusEnv();
  h.input.focus(); h.store.set('B'); h.win.fire('compositionstart', { type: 'compositionstart', target: h.input });
  h.input.focus(); assert.equal(h.doc.activeElement, h.input, 'compositionstart 后应允许聚焦');
  h.store.set('C'); assert.equal(h.doc.activeElement, h.input, 'composing 期间切换不应 blur');
  h.win.fire('compositionend', { type: 'compositionend', target: h.input }); h.input.blur(); h.input.focus();
  assert.notEqual(h.doc.activeElement, h.input, 'compositionend 后窗口内聚焦应恢复被拒绝');
});

test('桌面：焦点抑制与设置行接管都不生效，原 handler 保留', () => {
  const f = focusEnv(false); f.input.focus(); f.store.set('B'); f.win.fire('click', { type: 'click', target: f.rowB });
  assert.equal(f.doc.activeElement, f.input, '桌面切会话不应 blur');
  const s = settingsEnv(false); const e = s.click(); s.touch('touchstart'); s.touch('touchend'); s.advance(300);
  assert.equal(s.opened(), 0); assert.equal(s.legacy(), 1, '桌面原 click handler 应执行');
  assert.equal(e.defaultPrevented, false); assert.equal(e.stopped, false);
});

test('菜单/槽失效备用：不拦截 click，原 handler 继续执行', () => {
  for (const fail of ['empty', 'entries', 'open']) {
    const h = settingsEnv(true, fail), e = h.click();
    assert.equal(h.legacy(), 1, `${fail}: 原 handler 应执行`);
    assert.equal(e.defaultPrevented, false); assert.equal(e.stopped, false);
  }
});

test('触摸取消：滑动超过 8px 或 touchcancel 后不补开', () => {
  const h = settingsEnv();
  h.touch('touchstart', P(100, 100)); h.touch('touchmove', P(120, 100)); h.touch('touchend', P(120, 100)); h.advance(300);
  assert.equal(h.opened(), 0, '滑动超过 8px 不应补开');
  h.touch('touchstart', P(100, 100)); h.touch('touchcancel', P(100, 100)); h.touch('touchend', P(100, 100)); h.advance(300);
  assert.equal(h.opened(), 0, 'touchcancel 后不应补开');
});

test('点击去重：直接点击打开一次；无合成 click 180ms 补开；窗口内 click 取消补发', () => {
  const h = settingsEnv(), e = h.click();
  assert.equal(h.opened(), 1); assert.equal(h.legacy(), 0, '成功接管时原 handler 不应执行');
  assert.equal(e.defaultPrevented, true); assert.equal(e.stopped, true);
  const h2 = settingsEnv(); h2.touch('touchstart'); h2.touch('touchend');
  h2.advance(179); assert.equal(h2.opened(), 0, '179ms 时仍等待');
  h2.advance(1); assert.equal(h2.opened(), 1, '180ms 应补开一次');
  const e2 = h2.click(); assert.equal(h2.opened(), 1, '已打开后点击不应重复 open');
  assert.equal(h2.legacy(), 0); assert.equal(e2.defaultPrevented, true);
  const h3 = settingsEnv(); h3.touch('touchstart'); h3.touch('touchend'); h3.advance(50); h3.click();
  assert.equal(h3.opened(), 1, '窗口内合成 click 应立即打开'); assert.equal(h3.legacy(), 0);
  h3.advance(300); assert.equal(h3.opened(), 1, '合成 click 后补发 timer 应取消');
});

test('设置行 SVG 子元素点击可解析到行并拦截旧 handler', () => {
  const h = settingsEnv(), e = h.click(h.child);
  assert.equal(h.opened(), 1); assert.equal(h.legacy(), 0);
  assert.equal(e.defaultPrevented, true); assert.equal(e.stopped, true);
});

test('清理：两处函数都移除监听/退订；focus 不再抑制，设置待定补发取消', () => {
  const f = focusEnv(); assert.equal(f.win.count(), 8); f.input.focus(); f.dispose();
  assert.equal(f.win.count(), 0); assert.equal(f.store.subs.size, 0);
  f.store.set('B'); assert.equal(f.doc.activeElement, f.input, '清理后切换不应再 blur');
  f.input.blur(); f.input.focus(); assert.equal(f.doc.activeElement, f.input, '清理后 focus 监听已移除');
  const s = settingsEnv(); assert.equal(s.win.count(), 5); s.touch('touchstart'); s.touch('touchend'); s.dispose();
  assert.equal(s.win.count(), 0); s.advance(300); assert.equal(s.opened(), 0, '清理后待定补发应取消');
  const e = s.click(); assert.equal(s.opened(), 0); assert.equal(s.legacy(), 1, '清理后原 handler 应恢复执行');
  assert.equal(e.defaultPrevented, false);
});
