import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const clientSource = readFileSync(join(root, 'client.js'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const cordis = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');

function loadClient() {
  let entry;
  runInNewContext(clientSource, {
    window: { __ModuleLoader__: { load: value => { entry = value; } } },
  });
  return entry;
}

test('package keeps the public @local id, bundle wiring and publishable files', () => {
  assert.equal(pkg.name, '@local/lightbox-lite');
  assert.equal(pkg.private, true);
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.type, 'module');
  assert.match(cordis, /id:\s*local-lightbox-lite/);
  assert.match(cordis, /name:\s*'@local\/lightbox-lite'/);
  assert.deepEqual(pkg.dsh.client.inject, ['@deepseek-ai/dsh-client-ui-conversation']);
  for (const required of ['index.js', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'docs', 'icon.svg', 'README.md', 'LICENSE']) {
    assert.ok(pkg.files.includes(required), `files must include ${required}`);
  }
  for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'LICENSE', 'docs/DETAIL.md', 'locale/en.json', 'locale/zh.json']) {
    assert.ok(existsSync(join(root, file)), `missing ${file}`);
  }
});

test('client loads through the module loader and exposes apply(ctx) with one effect', () => {
  const entry = loadClient();
  assert.equal(entry.id, '@local/lightbox-lite');
  const mod = entry.factory();
  assert.equal(typeof mod.apply, 'function');
  const effects = [];
  mod.apply({ effect(fn) { effects.push(fn); } });
  assert.equal(effects.length, 1);
  assert.equal(typeof effects[0], 'function');
});

test('feature contract: thumbnails, count, navigation, zoom, pan, swipe and reset', () => {
  assert.match(clientSource, /data-lite-thumbs/);
  assert.match(clientSource, /data-lite-thumb/);
  assert.match(clientSource, /data-lite-count/);
  assert.match(clientSource, /data-lite-zoom/);
  assert.match(clientSource, /body > div\[role=dialog\]\[aria-modal=true\]/);
  assert.match(clientSource, /ArrowLeft/);
  assert.match(clientSource, /ArrowRight/);
  assert.match(clientSource, /e\.key==='0'/);
  assert.match(clientSource, /'wheel'/);
  assert.match(clientSource, /'pinch'/);
  assert.match(clientSource, /'pan'/);
  assert.match(clientSource, /mode==='fit'/);
  assert.match(clientSource, /data-moving/);
  assert.match(clientSource, /zoom\(z>1\?1:2\.5/);
  assert.match(clientSource, /dy>80/);
  assert.match(clientSource, /close\.click\(\)/);
  // groups are scoped to the current loaded area only
  assert.match(clientSource, /\[data-composer-seat\],\[data-chat-flow\],\[data-conversation-scroll\],\[data-composer-card\]/);
  assert.match(clientSource, /naturalWidth/);
  assert.match(clientSource, /data-rdsh-motion/);
  assert.match(clientSource, /data-rdsh-pwa-motion/);
});

test('privacy contract: no network, storage, history scanning, user paths, URLs or credentials', () => {
  assert.doesNotMatch(clientSource, /https?:\/\//);
  assert.doesNotMatch(clientSource, /\bfile:\/\//);
  assert.doesNotMatch(clientSource, /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/);
  assert.doesNotMatch(clientSource, /localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(clientSource, /history\.(?:pushState|replaceState|back|go)|indexedDB|caches\./);
  assert.doesNotMatch(clientSource, /\/api\//);
  assert.doesNotMatch(clientSource, /(?:[A-Za-z]:\\|\\\\Users\\|\/Users\/)/);
  assert.doesNotMatch(clientSource, /(?:gho_|github_pat_|Bearer\s+[A-Za-z0-9._-]{12,}|api[_-]?key\s*[:=]\s*["'][^"']+)/i);
  assert.doesNotMatch(clientSource, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.doesNotMatch(clientSource, /0047ol/i);
});

test('cleanup restores native behavior and removes injected assets', () => {
  assert.match(clientSource, /observer\.disconnect\(\)/);
  assert.match(clientSource, /document\.removeEventListener\('click',remember,true\)/);
  assert.match(clientSource, /style\.remove\(\)/);
  assert.match(clientSource, /nodes\.forEach\(n=>n\.remove\(\)\)/);
  assert.match(clientSource, /for\(const a of \['data-lite-view','data-moving','data-zoomed','data-lite-has-thumbs'\]\)el\.removeAttribute\(a\)/);
  assert.match(clientSource, /stop\.abort\(\)/);
});
