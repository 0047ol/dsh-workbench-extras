import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { transformBootHtml, apply } from './index.js';

const root = dirname(fileURLToPath(import.meta.url));
const clientSource = readFileSync(join(root, 'client.js'), 'utf8');
const hostSource = readFileSync(join(root, 'index.js'), 'utf8');

function load(value) {
  let client;
  runInNewContext(clientSource.replace('function Settings()', 'return {read, summarize, change, snapshot}; function Settings()'), {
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

test('new defaults and preferences persist through the same local store', () => {
  const ui = load(null);
  assert.equal(ui.read().taskOrder, 'done-last');
  assert.equal(ui.read().branchNotice, true);
  assert.equal(ui.read().pin, true);
  assert.equal(ui.read().groupByVendor, true);
  assert.equal(ui.read().showCodexContext, false);
  assert.equal(ui.read().voiceRelease, 'confirm');
  ui.change({ taskOrder: 'newest', branchNotice: false, jump: 'free', x: 70, groupByVendor: false, voiceRelease: 'confirm' });
  assert.equal(ui.read().taskOrder, 'newest');
  assert.equal(ui.read().branchNotice, false);
  assert.equal(ui.read().jump, 'free');
  assert.equal(ui.read().x, 70);
  assert.equal(ui.read().groupByVendor, false);
  assert.equal(ui.read().voiceRelease, 'confirm');
});

test('only live leaves count, even when earlier work is blocked', () => {
  const { summarize } = load(null);
  assert.equal(summarize(undefined), null);
  const tree = summarize({tasks:[{id:'p',status:'active'}, ...['blocked','done','paused','retired','active'].map((status,id)=>({id,parent:'p',status}))]});
  assert.deepEqual([tree.total,tree.done,tree.blocked,tree.left.length],[4,1,1,3]);
});

test('client feature contract: branch, sorting, jump, keyboard header, date and edit hiding', () => {
  assert.match(clientSource, /branchNotice:true/);
  assert.match(clientSource, /BRANCH_TIMEOUT=15000/);
  assert.match(clientSource, /taskOrder:'done-last'/);
  assert.match(clientSource, /data-cw-pin/);
  assert.match(clientSource, /data-rdsh-keyboard/);
  assert.match(clientSource, /_viewTabs/);
  assert.match(clientSource, /dqs-an-filters/);
  assert.match(clientSource, /data-dsh-easyrewrite="user-editing"/);
  assert.doesNotMatch(clientSource, /https?:\/\//);
});

test('new workbench feature contract: hold-to-talk, stop feedback, subagent rows, compact strip, brands, reconnect, queue return and resume', () => {
  // hold-to-talk (mobile): 550ms arm, direct/confirm preference, empty feedback, no browser speech recognition
  assert.match(clientSource, /function attachHold\(card,readState,actions,sendVoice=\(\)=>actions\.submit\(\)\)\{/);
  assert.match(clientSource, /\},550\);/);
  assert.match(clientSource, /voiceRelease:'confirm'/);
  assert.match(clientSource, /emptyFeedback=new Set\(\[/);
  assert.match(clientSource, /cw-voice-toast/);
  assert.match(clientSource, /data-cw-stop-feedback/);
  // stop feedback: aria-label + parent childList observation, 4s safety cap, no success text
  assert.match(clientSource, /if\(b\.parentNode\)stopObserver\.observe\(b\.parentNode,\{childList:true\}\)/);
  assert.match(clientSource, /setTimeout\(clear,4000\)/);
  assert.match(clientSource, /button\[data-cw-stop-feedback\]/);
  // subagent activity rows 36px on mobile overlay, without session-specific activity ids
  assert.match(clientSource, /\[data-session-panel=overlay\] \[data-session-panel-activities="subagents"\][^\n]*min-height:36px!important/);
  assert.match(clientSource, /\[data-activity-actions\] button/);
  // compact goal/task strip with long-title ellipsis and an always-visible expand arrow
  assert.match(clientSource, /\.cw-strip\{/);
  assert.match(clientSource, /\.cw-expand-icon/);
  assert.match(clientSource, /data-both/);
  assert.match(clientSource, /@container \(max-width:620px\)/);
  // model menu grouping is display-only and can be turned off
  assert.match(clientSource, /groupByVendor:true/);
  assert.match(clientSource, /function cwbBrandsInstall\(/);
  // reconnect notice reuses the native indicator; queue return edits/removes via host APIs
  assert.match(clientSource, /function installReconnectNotice\(/);
  assert.match(clientSource, /data-cw-conn/);
  assert.match(clientSource, /function mountQueueReturn\(/);
  assert.match(clientSource, /session\.updateQueue\(item\.id,\{kind:'remove'\}\)/);
  assert.match(clientSource, /data-cw-restore/);
  // suspended/main session recheck is gated and reads at most one message
  assert.match(clientSource, /function installResume\(/);
  assert.match(clientSource, /remote\.session\.events\(\{address:\{kind:'session',sessionId:id\},maxMessages:1\}\)/);
});

test('privacy contract: no session-specific activity ids, user paths, URLs, credentials or browser speech recognition in client', () => {
  assert.doesNotMatch(clientSource, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.doesNotMatch(clientSource, /data-activity-status="inactive"/);
  assert.doesNotMatch(clientSource, /SpeechRecognition|webkitSpeechRecognition|interimResults|voicePreview/);
  assert.doesNotMatch(clientSource, /https?:\/\//);
  assert.doesNotMatch(clientSource, /(?:[A-Za-z]:\\|\\\\Users\\|\/Users\/)/);
  assert.doesNotMatch(clientSource, /(?:gho_|github_pat_|Bearer\s+[A-Za-z0-9._-]{12,}|api[_-]?key\s*[:=]\s*["'][^"']+)/i);
  // hold-to-talk only drives the user's native DSH voice input; it does not add a second recognizer
  assert.doesNotMatch(clientSource, /fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
});

test('boot HTML transform is marked, idempotent, theme-aware and local-only', () => {
  const sample = '<!doctype html><html><head><meta charset="utf-8"><meta name="apple-mobile-web-app-capable" content="yes"></head><body><div id="root"></div><script src="./app.js"></script></body></html>';
  const once = transformBootHtml(sample);
  assert.match(once, /<!--dsh-boot-zh-->/);
  assert.match(once, /apple-touch-startup-image/);
  assert.match(once, /splash-428x926-3x-light\.png/);
  assert.match(once, /splash-428x926-3x-dark\.png/);
  assert.match(once, /id="dsh-boot-splash"/);
  assert.match(once, /id="dsh-boot-restore"/);
  assert.match(once, /id="dsh-boot-script"/);
  assert.match(once, /class="dsh-boot-spinner"/);
  assert.match(once, /id="dsh-boot-meta"/);
  assert.doesNotMatch(once, /https?:\/\//);
  assert.equal((once.match(/<!--dsh-boot-zh-->/g) || []).length, 1);
  assert.equal(transformBootHtml(once), once);
  assert.equal((once.match(/rel="apple-touch-startup-image"/g) || []).length, 2);
  assert.ok(once.includes('<div id="root"></div><script src="./app.js"></script>'));
  const withViewport = transformBootHtml('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>');
  assert.match(withViewport, /content="width=device-width, initial-scale=1, viewport-fit=cover"/);
  assert.match(withViewport, /name="theme-color"[^>]*data-dsh-boot-theme-color/);
  assert.match(withViewport, /apple-mobile-web-app-status-bar-style/);
  assert.equal(transformBootHtml(withViewport), withViewport);
});

test('host registers index tap and two exact same-origin image routes', () => {
  const taps = [];
  const routes = [];
  const webServer = {
    tapIndex(fn) { taps.push(fn); return () => {}; },
    register(route) { routes.push(route); return () => {}; },
  };
  apply({ inject: (deps, cb) => cb({ webServer }) });
  assert.equal(taps.length, 1);
  assert.equal(routes.length, 2);
  assert.deepEqual(routes.map(r => r.path).sort(), [
    '/dsh-boot/splash-428x926-3x-dark.png',
    '/dsh-boot/splash-428x926-3x-light.png',
  ]);
  assert.ok(routes.every(r => r.kind === 'exact'));
  const transformed = taps[0]('<html><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>');
  assert.match(transformed, /Splash|dsh-boot-splash/);
  const image = routes.find(r => r.path.endsWith('light.png'));
  const res = { status: 0, headers: {}, body: null, writeHead(status, headers) { this.status = status; this.headers = headers || {}; }, end(body) { this.body = body || null; } };
  image.handler({ method: 'GET' }, res);
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'image/png');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.ok(Buffer.isBuffer(res.body) && res.body.length > 100);
  assert.deepEqual([...res.body.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const head = { status: 0, headers: {}, body: 'unset', writeHead(status, headers) { this.status = status; this.headers = headers || {}; }, end(body) { this.body = body; } };
  image.handler({ method: 'HEAD' }, head);
  assert.equal(head.status, 200);
  assert.equal(head.body, undefined);
  const bad = { status: 0, headers: {}, writeHead(status, headers) { this.status = status; this.headers = headers || {}; }, end() {} };
  image.handler({ method: 'POST' }, bad);
  assert.equal(bad.status, 405);
});

test('host startup deferral is same-origin, limited to two nonessential catalog reads and never inspects bodies', () => {
  assert.match(hostSource, /target\.origin!==location\.origin/);
  assert.match(hostSource, /'\.\/api\/pluginInventory\/list'/);
  assert.match(hostSource, /'\.\/open-in-app\/apps'/);
  assert.match(hostSource, /No request\s*\n?\s*\* bodies or responses are inspected or cached/);
  assert.match(hostSource, /setTimeout\(release,4500\)/);
  assert.doesNotMatch(hostSource, /https?:\/\//);
});

test('package files cover every runtime asset and docs, with no local-only extras', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  for (const required of ['index.js', 'client.js', 'boot-assets', 'locale', 'cordis.patch.yml', 'README.md', 'LICENSE']) {
    assert.ok(pkg.files.includes(required), `files must include ${required}`);
  }
  for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'README.md', 'LICENSE', 'boot-assets/splash-428x926-3x-light.png', 'boot-assets/splash-428x926-3x-dark.png']) {
    assert.ok(existsSync(join(root, file)), `missing ${file}`);
  }
  assert.ok(!pkg.files.some(f => /(^|\/)(?:logs?|screenshots?|docs)(?:\/|$)/i.test(f)));
});

test('host and client source contain no URLs, credentials or local absolute paths', () => {
  for (const source of [clientSource, hostSource]) {
    assert.doesNotMatch(source, /https?:\/\//);
    assert.doesNotMatch(source, /(?:[A-Za-z]:\\|\\\\Users\\|\/Users\/)/);
    assert.doesNotMatch(source, /(?:gho_|github_pat_|Bearer\s+[A-Za-z0-9._-]{12,}|api[_-]?key\s*[:=]\s*["'][^"']+)/i);
  }
});
