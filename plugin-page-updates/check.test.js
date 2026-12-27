import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const manifest = JSON.parse(read('package.json'));
const flush = () => new Promise(resolve => setImmediate(resolve));
function store(state) {
  const listeners = new Set();
  return {
    getSnapshot: () => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    count: () => listeners.size,
    patch(next) { state = { ...state, ...next }; listeners.forEach(fn => fn()); },
  };
}
const pkg = (name, extra) => ({ name, version: '1.0.0', installed: true, availability: 'profile',
  official: false, update: 'registry', source: `${name}@^1.0.0`, ...extra });
function harness(packages) {
  let permit, plugin, now = 10_000_000;
  runInNewContext(read('client.js'), { queueMicrotask, Date: { now: () => now }, window: {
    __ModuleLoader__: { load({ id, factory }) { assert.equal(id, manifest.name); plugin = factory(); } },
  } });
  const panel = store({ activePanelId: null });
  const nav = store({ tab: 'installed', view: { kind: 'list' } });
  const manager = store({ status: 'loading', packages, busy: [], install: { open: false }, versions: {} });
  const calls = [];
  function record(name, value) { manager.patch({ versions: { ...manager.getSnapshot().versions, [name]: value } }); }
  const entry = { options: { key: 'plugins' }, children: { 'plugins.tab': {} }, locale: 'pluginManager',
    store: { create: () => nav }, inject: () => ({ hooks: { pluginManager: manager },
      checkVersions(...args) { calls.push(args); record(args[0], { phase: 'checking' }); },
    }) };
  plugin.apply({ layout: { panelInfo: panel }, remoteAccess: { whenAccess(action, fn) {
    assert.equal(action, 'pluginManager/listVersions'); permit = fn;
  } }, slots: { entries: () => [entry], inject(key, fn) {
    assert.equal(key, 'plugins.tab'); const cleanup = [...fn()].reverse(); return () => cleanup.forEach(f => f());
  } } });
  return { permit, manager, nav, panel, calls, advance: ms => { now += ms; },
    finish(name, status = 'listed') { record(name, { phase: 'done', checkedAt: now, list: { installed: '1.0.0', status } }); } };
}

test('bundle resources and manifest', () => {
  for (const language of ['zh', 'en']) assert.ok(JSON.parse(read(`locale/${language}.json`)).meta.title);
  assert.ok(read('cordis.patch.yml').includes(manifest.name));
  assert.equal(manifest.engines.dsh, '0.3.0-rc.4');
  for (const path of Object.values(manifest.exports)) if (!path.includes('*')) assert.ok(read(path));
});

test('only eligible registry names, sequential checks, stop on leaving and disposal', async () => {
  const h = harness([pkg('local', { source: 'link:C:/private' }), pkg('@local/test'), pkg('git', { update: 'git' }),
    pkg('official', { official: true }), pkg('not-installed', { installed: false }), pkg('secret', { source: 'secret@https://user:pass@example.org' }),
    pkg('shipped', { availability: 'installation' }), pkg('one'), pkg('@scope/two'), pkg('three')]);
  const stop = h.permit();
  h.panel.patch({ activePanelId: 'plugins' }); await flush(); assert.deepEqual(h.calls, []);
  h.manager.patch({ status: 'ready' }); await flush(); assert.deepEqual(h.calls, [['one']]);
  h.nav.patch({ tab: 'discover' }); h.finish('one'); await flush(); assert.equal(h.calls.length, 1);
  h.nav.patch({ tab: 'installed' }); await flush(); assert.deepEqual(h.calls[1], ['@scope/two']);
  h.finish('@scope/two'); stop(); await flush(); assert.equal(h.calls.length, 2);
  for (const s of [h.manager, h.panel, h.nav]) assert.equal(s.count(), 0);
});

test('permission, detail navigation, manual refresh, successful and failed cache lifetimes', async () => {
  const h = harness([pkg('a'), pkg('b')]);
  h.manager.patch({ status: 'ready' }); h.panel.patch({ activePanelId: 'plugins' }); await flush();
  assert.equal(h.calls.length, 0);
  const stop = h.permit(); h.nav.patch({ view: { kind: 'package' } }); await flush(); assert.equal(h.calls.length, 0);
  h.manager.patch({ refreshProgress: { phase: 'checking' } }); h.nav.patch({ view: { kind: 'list' } }); await flush();
  assert.equal(h.calls.length, 0);
  h.manager.patch({ refreshProgress: null }); await flush(); h.finish('a'); await flush(); h.finish('b', 'refused'); await flush();
  async function reopen() { h.panel.patch({activePanelId:null}); await flush(); h.panel.patch({activePanelId:'plugins'}); await flush(); }
  await reopen(); assert.deepEqual(h.calls, [['a'], ['b']]);
  h.advance(120_000); await reopen(); assert.deepEqual(h.calls[2], ['b']); h.finish('b'); await flush();
  h.advance(780_000); await reopen(); assert.deepEqual(h.calls[3], ['a']); stop();
});
