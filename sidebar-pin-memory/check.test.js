import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function harness(saved) {
  let plugin, dispose, onStorage, onSlot, count = 0, raw = saved;
  const localStorage = {
    getItem() { return raw; },
    setItem(key, value) { raw = value; count++; },
  };
  const window = {
    __ModuleLoader__: { load(spec) { plugin = spec.factory(); } },
    addEventListener(name, fn) { if (name === 'storage') onStorage = fn; },
    removeEventListener(name, fn) { if (name === 'storage' && onStorage === fn) onStorage = null; },
  };
  runInNewContext(readFileSync(new URL('client.js', import.meta.url), 'utf8'), {window, localStorage});
  const ids = new Set(), listeners = new Set();
  const panel = {
    hooks: {entryPins: {getSnapshot: () => [...ids], subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }}},
    setPinned(id, pinned) {
      if (pinned) ids.delete(id); else ids.add(id);
      for (const fn of listeners) fn();
    },
  };
  plugin.apply({effect(fn) { dispose = fn(); }, slots: {
    entriesOfSlot: () => [{locale:'sidebar', inject: () => panel}],
    subscribe(_, fn) { onSlot = fn; return () => { onSlot = null; }; },
  }});
  return {ids, panel, dispose, listeners, raw: () => raw, count: () => count,
    sync: value => onStorage?.({storageArea:localStorage, key:'dsh.local.panelPins.v1', newValue:value}),
    refresh: () => onSlot?.()};
}

test('restores only valid non-fixed IDs, without a write-back loop', () => {
  const h = harness('["plugins", "", null, "a", "a", "absent"]');
  assert.deepEqual([...h.ids], ['a', 'absent']);
  h.sync('["b"]'); h.refresh();
  assert.deepEqual([...h.ids], ['b']);
  assert.equal(h.listeners.size, 1); assert.equal(h.count(), 0);
  h.dispose(); h.sync('[]'); h.refresh();
  assert.equal(h.listeners.size, 0); assert.deepEqual([...h.ids], ['b']);
});

test('malformed data is ignored, unpin and re-pin persist across reloads', () => {
  const h = harness('{oops');
  h.panel.setPinned('example', false);
  const next = harness(h.raw());
  assert.deepEqual([...next.ids], ['example']);
  next.panel.setPinned('example', true);
  assert.equal(next.raw(), '[]');
  h.dispose(); next.dispose();
});
