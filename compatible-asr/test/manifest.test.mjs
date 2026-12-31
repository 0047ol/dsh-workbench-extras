// Offline packaging / cleanliness / documentation checks for @local/compatible-asr.
// Run: node --test test/manifest.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { deriveCredentialRef } from '../core.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => readFileSync(path.join(ROOT, name), 'utf8')
const pkg = JSON.parse(read('package.json'))

function sha256hex(text) {
  return createHash('sha256').update(text).digest('hex').toUpperCase()
}

test('package manifest keeps the local install ID and DSH bundle/client declarations', () => {
  assert.equal(pkg.name, '@local/compatible-asr')
  assert.equal(pkg.version, '0.1.0')
  assert.equal(pkg.private, true)
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, './index.js')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./cordis.patch.yml'], './cordis.patch.yml')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.deepEqual(pkg.dsh.client.inject, [
    '@deepseek-ai/dsh-client-ui-primitives',
    '@deepseek-ai/dsh-client-ui-settings',
    '@deepseek-ai/dsh-client-ui-plugin-manager',
  ])
  assert.equal(pkg.peerDependencies['@deepseek-ai/schemastery'], '~3.20.1')
  assert.equal(pkg.scripts.check, 'node --check index.js && node --check client.js')
  assert.match(pkg.scripts.test, /node --test test\/unit\.test\.mjs test\/manifest\.test\.mjs/u)
  assert.equal(pkg.files.some((entry) => entry.includes('node_modules')), false)
})

test('published file list exists and the bundle patch registers compatible-asr', () => {
  for (const name of ['index.js', 'core.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'LICENSE',
    'locale/zh.json', 'locale/en.json', 'test/unit.test.mjs', 'test/manifest.test.mjs']) {
    assert.equal(existsSync(path.join(ROOT, name)), true, `missing ${name}`)
  }
  const patch = read('cordis.patch.yml')
  assert.match(patch, /- insert:/u)
  assert.match(patch, /id: compatible-asr/u)
  assert.match(patch, /name: '@local\/compatible-asr'/u)
})

test('client registers the row settings page key and keeps the corrected Chinese hint', () => {
  const client = read('client.js')
  assert.match(client, /window\.__ModuleLoader__\.load/u)
  assert.match(client, /@local\/compatible-asr#compatible-asr/u)
  assert.match(client, /name: 'plugins\.row\.config'/u)
  assert.match(client, /ctx\.configForms\.get\(NAMESPACE\)/u)
  assert.match(client, /缺少端点、模型或专用密钥时不会上传录音/u)
  assert.match(client, /凭据引用名可以留空，系统会根据端点自动生成/u)
  assert.match(client, /不读取其它已有 key/u)
  // the example in README must equal the algorithm shown in the client
  const example = 'COMPATIBLE_ASR_' + sha256hex('https://asr.example/v1/audio/transcriptions').slice(0, 16) + '_API_KEY'
  assert.equal(example, deriveCredentialRef('https://asr.example/v1/audio/transcriptions'))
  assert.match(read('README.md'), new RegExp(example, 'u'))
})

test('host entry exposes the volatile Config; core uses the official registry and the safe request shape', () => {
  const entry = read('index.js')
  assert.match(entry, /import z from '@deepseek-ai\/schemastery'/u)
  assert.match(entry, /export const Config = z\.object\(\{/u)
  assert.equal((entry.match(/\.volatile\(\)/gu) ?? []).length, 3)
  assert.match(entry, /from '\.\/core\.js'/u)
  const host = read('core.js')
  assert.match(host, /ctx\.speechToText\.register\(/u)
  assert.match(host, /PROVIDER_ID = 'compatible-asr'/u)
  assert.match(host, /location: 'cloud'/u)
  assert.match(host, /languages: \['auto'\]/u)
  assert.match(host, /redirect: 'error'/u)
  assert.match(host, /form\.append\('file', new Blob\(\[audio\], \{ type: 'audio\/wav' \}\), 'speech\.wav'\)/u)
  assert.match(host, /form\.append\('model', resolved\.model\)/u)
  assert.match(host, /authorization: `Bearer \$\{credential\}`/u)
  assert.equal(/ctx\.speechToText\.configure\s*\(/u.test(host), false)
  assert.equal(/defaultProvider\s*[:=]/u.test(host), false)
  assert.equal(/autoOrder\s*[:=]/u.test(host), false)
  assert.equal(host.includes('console.'), false)
})

test('README documents applicability, installation, and the corrected blank credentialRef semantics', () => {
  const readme = read('README.md')
  assert.match(readme, /0\.3\.0-rc\.4/u)
  assert.match(readme, /适用版本/u)
  assert.match(readme, /安装方法/u)
  assert.match(readme, /凭据引用/u)
  assert.match(readme, /留空 ≠ 不需要凭据/u)
  assert.match(readme, /自动派生/u)
  assert.match(readme, /不会修改.*自动顺序|不改变自动选择顺序/u)
  assert.match(readme, /MIT/u)
  assert.match(readme, /离线测试/u)
  assert.match(readme, /@local\/compatible-asr/u)
  assert.match(readme, /Node\.js \| ≥ 22\.15/u)
})

test('LICENSE is MIT and the package contains no personal paths or real-looking secrets in shipped files', () => {
  const license = read('LICENSE')
  assert.match(license, /^MIT License/u)
  assert.match(license, /Permission is hereby granted/u)

  const shipped = ['index.js', 'core.js', 'client.js', 'package.json', 'cordis.patch.yml', 'icon.svg', 'README.md', 'LICENSE',
    'locale/zh.json', 'locale/en.json']
  // Build the path patterns from pieces so this test file itself carries no home-directory literals.
  const forbidden = [
    new RegExp('[A-Za-z]:\\\\' + 'Users' + '\\\\', 'u'),
    new RegExp('App' + 'Data', 'u'),
    new RegExp('/' + 'Users' + '/[^/\\s]+/', 'u'),
    new RegExp('[A-Za-z]:\\\\' + 'Documents' + '\\\\', 'u'),
    /sk-[A-Za-z0-9_-]{20,}/u, /ghp_[A-Za-z0-9]{20,}/u, /xox[baprs]-[A-Za-z0-9-]{10,}/u,
  ]
  for (const name of shipped) {
    const text = read(name)
    for (const pattern of forbidden) {
      assert.equal(pattern.test(text), false, `${name} matches forbidden pattern ${String(pattern)}`)
    }
  }

  // No node_modules in the shipped file list.
  assert.equal(pkg.files.some((entry) => entry.startsWith('node_modules')), false)
  // Only documented peer is schemastery; no bundled third-party files.
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), [])
  assert.deepEqual(Object.keys(pkg.peerDependencies), ['@deepseek-ai/schemastery'])
})

test('JavaScript files pass node --check and the offline test tree is self-contained', () => {
  for (const file of ['index.js', 'core.js', 'client.js']) {
    const result = spawnSync(process.execPath, ['--check', path.join(ROOT, file)], { encoding: 'utf8' })
    assert.equal(result.status, 0, `${file} failed node --check: ${result.stderr}`)
  }
  // test files present, no external network imports, mock server binds loopback only
  const unit = read('test/unit.test.mjs')
  assert.match(unit, /from '\.\.\/core\.js'/u)
  assert.match(unit, /server\.listen\(0, '127\.0\.0\.1'/u)
  assert.equal(unit.includes('https://asr.example'), true)
})
