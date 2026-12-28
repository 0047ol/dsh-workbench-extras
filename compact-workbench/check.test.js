import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function load(value) {
  let client;
  const code = readFileSync(new URL('./client.js', import.meta.url), 'utf8');
  runInNewContext(code.replace('function Settings()', 'return {read, summarize, change, snapshot}; function Settings()'), {
    window: { __ModuleLoader__: { load: entry => { client = entry; } } },
    localStorage: { getItem: () => value, setItem: (_, next) => { value = next; } },
  });
  return client.factory(() => ({}));
}

test('invalid preferences use defaults and obsolete modes migrate', () => {
  assert.equal(load('{').read().jump, 'center');
  const ui = load('{"goal":"icon","pins":["a",true]}');
  assert.equal(ui.snapshot().goal, 'compact');
  ui.change({ lift: 42 });
  assert.equal(ui.read().lift, 42);
  assert.deepEqual([...ui.read().pins], ['a']);
});

test('only live leaves count, even when earlier work is blocked', () => {
  const { summarize } = load(null);
  assert.equal(summarize(undefined), null);
  const tree = summarize({tasks:[{id:'p',status:'active'}, ...['blocked','done','paused','retired','active'].map((status,id)=>({id,parent:'p',status}))]});
  assert.deepEqual([tree.total,tree.done,tree.blocked,tree.left.length],[4,1,1,3]);
});
