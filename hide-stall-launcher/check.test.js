import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('only the inspector launcher is shadowed and the disposer is forwarded', () => {
  let plugin, disposed = 0, registrations = 0;
  runInNewContext(readFileSync(new URL('./client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load(entry) { plugin = entry.factory(); } } },
  });
  plugin.apply({ slots: {
    inject(name, mount) { assert.equal(name, 'shell.overlay'); mount()(); },
    register(options, Component) {
      registrations++;
      assert.equal(options.name, 'shell.overlay');
      assert.equal(options.id, 'experimental-inspector.launcher');
      assert.equal(Component(), null);
      return () => disposed++;
    },
  } });
  assert.equal(registrations, 1);
  assert.equal(disposed, 1);
});
