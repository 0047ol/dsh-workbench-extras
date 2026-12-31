// Unit tests for @local/compatible-asr (no DSH, local loopback mock ASR only).
// Run: node --test test/unit.test.mjs (or npm test); offline, no DSH required.
import assert from 'node:assert/strict'
import test from 'node:test'
import http from 'node:http'
import {
  apply, normalizeEndpoint, deriveCredentialRef, readProviderConfig, PROVIDER_ID,
} from '../core.js'

function makeWav(seconds = 0.25, rate = 16000) {
  const frames = Math.round(seconds * rate)
  const dataBytes = frames * 2
  const bytes = new Uint8Array(44 + dataBytes)
  const view = new DataView(bytes.buffer)
  const text = (at, value) => { for (let i = 0; i < value.length; i += 1) bytes[at + i] = value.charCodeAt(i) }
  text(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); text(8, 'WAVE'); text(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data')
  view.setUint32(40, dataBytes, true)
  for (let i = 0; i < frames; i += 1) {
    view.setInt16(44 + i * 2, Math.round(Math.sin((i / rate) * 2 * Math.PI * 440) * 8000), true)
  }
  return bytes
}

function volatileConfig(initial = {}) {
  const state = { endpoint: '', model: '', credentialRef: '', ...initial }
  const field = (key) => ({ get: () => state[key] })
  return { state, config: { endpoint: field('endpoint'), model: field('model'), credentialRef: field('credentialRef') } }
}

function makeCtx({ secrets = {}, credentials = true } = {}) {
  const providers = []
  const handlers = new Map()
  const resolvedRefs = []
  const describedRefs = []
  const credentialsService = credentials
    ? {
        resolve: async (ref) => {
          resolvedRefs.push(ref)
          return Object.hasOwn(secrets, ref) ? { value: secrets[ref], source: 'test' } : undefined
        },
        describe: async (ref) => {
          describedRefs.push(ref)
          return { configured: Object.hasOwn(secrets, ref), writable: true }
        },
      }
    : undefined
  const ctx = {
    providers,
    resolvedRefs,
    describedRefs,
    speechToText: {
      register(provider) {
        providers.push(provider)
        return async () => {
          const index = providers.indexOf(provider)
          if (index >= 0) providers.splice(index, 1)
        }
      },
    },
    get(name) { return name === 'credentials' ? credentialsService : undefined },
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') handlers.set(Symbol('dispose'), dispose) },
    on(event, fn) {
      if (!handlers.has(event)) handlers.set(event, [])
      handlers.get(event).push(fn)
      return () => {}
    },
    fire(event, ...args) { for (const fn of handlers.get(event) ?? []) fn(...args) },
    async dispose() { for (const [key, value] of handlers) if (typeof key === 'symbol') await value() },
  }
  return ctx
}

async function waitFor(predicate, timeoutMs = 2000) {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) {
    if (await predicate()) return true
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  return false
}

async function startServer(handler) {
  const server = http.createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  return { server, port, url: `http://127.0.0.1:${port}` }
}

async function closeServer(server) {
  await new Promise((resolve) => server.close(resolve))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function multipartFields(body) {
  const latin = body.toString('latin1')
  const model = /name="model"\r\n\r\n([^\r\n]*)\r\n/u.exec(latin)
  const fileHeader = /name="file"; filename="([^"]+)"\r\nContent-Type: ([^\r\n]+)\r\n\r\n/u.exec(latin)
  return {
    latin,
    model: model ? model[1] : undefined,
    filename: fileHeader ? fileHeader[1] : undefined,
    fileType: fileHeader ? fileHeader[2] : undefined,
    contentType: fileHeader ? 'audio/wav' : undefined,
  }
}

test('readProviderConfig accepts live volatile getters and plain values; empty defaults are unconfigured', () => {
  const live = volatileConfig({ endpoint: 'https://asr.example/v1', model: 'whisper-1' })
  assert.equal(readProviderConfig(live.config).ok, true)
  assert.equal(readProviderConfig({ endpoint: 'https://asr.example/v1', model: 'whisper-1' }).ok, true)
  assert.equal(readProviderConfig({ endpoint: '', model: 'whisper-1' }).ok, false)
  assert.equal(readProviderConfig({ endpoint: 'https://asr.example/v1', model: '' }).ok, false)
})

test('endpoint policy: HTTPS anywhere, HTTP only loopback, no userinfo/query/hash', () => {
  assert.deepEqual(normalizeEndpoint('https://asr.example/v1'), {
    endpoint: 'https://asr.example/v1/audio/transcriptions',
    credentialRef: deriveCredentialRef('https://asr.example/v1/audio/transcriptions'),
  })
  assert.equal(normalizeEndpoint('https://asr.example/v1/audio/transcriptions').endpoint, 'https://asr.example/v1/audio/transcriptions')
  assert.equal(normalizeEndpoint('https://asr.example/v1/audio/transcriptions/').endpoint, 'https://asr.example/v1/audio/transcriptions')
  assert.equal(normalizeEndpoint('https://asr.example/').endpoint, 'https://asr.example/audio/transcriptions')
  assert.equal(normalizeEndpoint('http://127.0.0.1:9000/v1').endpoint, 'http://127.0.0.1:9000/v1/audio/transcriptions')
  assert.equal(normalizeEndpoint('http://localhost:9000').endpoint, 'http://localhost:9000/audio/transcriptions')
  assert.equal(normalizeEndpoint('http://[::1]:9000/v1').endpoint, 'http://[::1]:9000/v1/audio/transcriptions')
  for (const bad of [
    '', 'not a url', 'ftp://asr.example/v1', 'http://asr.example/v1', 'http://192.168.1.2/v1',
    'http://0.0.0.0/v1', 'https://user:pass@asr.example/v1', 'https://asr.example/v1?x=1', 'https://asr.example/v1#frag',
  ]) {
    assert.ok(normalizeEndpoint(bad).error, `expected rejection for ${JSON.stringify(bad)}`)
  }
})

test('credential reference is dedicated and bound to the normalized endpoint', () => {
  const a = normalizeEndpoint('https://asr.example/a/v1')
  const b = normalizeEndpoint('https://asr.example/b/v1')
  assert.match(a.credentialRef, /^COMPATIBLE_ASR_[0-9A-F]{16}_API_KEY$/u)
  assert.notEqual(a.credentialRef, b.credentialRef)

  const cfgA = volatileConfig({ endpoint: 'https://asr.example/a/v1', model: 'm' })
  assert.equal(readProviderConfig(cfgA.config).credentialRef, a.credentialRef)
  cfgA.state.credentialRef = a.credentialRef
  assert.equal(readProviderConfig(cfgA.config).ok, true)
  cfgA.state.credentialRef = 'DEEPSEEK_API_KEY'
  assert.match(readProviderConfig(cfgA.config).error, /与当前端点绑定/u)
  cfgA.state.credentialRef = b.credentialRef
  assert.match(readProviderConfig(cfgA.config).error, /与当前端点绑定/u)
  cfgA.state.endpoint = 'https://asr.example/b/v1'
  cfgA.state.credentialRef = a.credentialRef
  assert.match(readProviderConfig(cfgA.config).error, /与当前端点绑定/u)
})

test('unconfigured provider registers but never calls fetch', async () => {
  const calls = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (...args) => { calls.push(args); throw new Error('must not fetch') }
  try {
    const { config } = volatileConfig()
    const ctx = makeCtx()
    apply(ctx, config)
    assert.equal(ctx.providers.length, 1)
    const provider = ctx.providers[0]
    assert.equal(provider.info.id, PROVIDER_ID)
    assert.deepEqual(provider.info.languages, ['auto'])
    await assert.rejects(() => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal), /未配置/u)
    assert.equal(calls.length, 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('invalid model / endpoint / credential reference fail before fetch', async () => {
  const calls = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => { calls.push(1); throw new Error('must not fetch') }
  try {
    const cases = [
      { endpoint: 'https://asr.example/v1', model: '' },
      { endpoint: '', model: 'm' },
      { endpoint: 'http://asr.example/v1', model: 'm' },
      { endpoint: 'https://asr.example/v1', model: 'm', credentialRef: 'DEEPSEEK_API_KEY' },
    ]
    for (const initial of cases) {
      const { config } = volatileConfig(initial)
      const ctx = makeCtx({ secrets: { DEEPSEEK_API_KEY: 'do-not-use' } })
      apply(ctx, config)
      const provider = ctx.providers[0]
      await assert.rejects(() => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal))
      assert.equal(calls.length, 0, JSON.stringify(initial))
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('missing dedicated credential fails before fetch; foreign key is never resolved', async () => {
  const calls = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => { calls.push(1); throw new Error('must not fetch') }
  try {
    const { config } = volatileConfig({ endpoint: 'https://asr.example/v1', model: 'm' })
    const ctx = makeCtx({ secrets: { DEEPSEEK_API_KEY: 'foreign', OPENAI_API_KEY: 'foreign2' } })
    apply(ctx, config)
    const provider = ctx.providers[0]
    await assert.rejects(() => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal), /凭据引用 COMPATIBLE_ASR_[0-9A-F]{16}_API_KEY 未配置/u)
    assert.equal(calls.length, 0)
    assert.deepEqual(ctx.resolvedRefs, [deriveCredentialRef('https://asr.example/v1/audio/transcriptions')])
    assert.equal(ctx.resolvedRefs.includes('DEEPSEEK_API_KEY'), false)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('successful multipart request, bearer header, model and WAV file; nothing else is sent', async () => {
  const requests = []
  const { server, url } = await startServer(async (req, res) => {
    const body = await readBody(req)
    requests.push({ method: req.method, path: req.url, headers: req.headers, body, fields: multipartFields(body) })
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ text: '  模拟识别A  ' }))
  })
  const originalFetch = globalThis.fetch
  const fetchCalls = []
  globalThis.fetch = (...args) => { fetchCalls.push(args); return originalFetch(...args) }
  const endpoint = `${url}/v1`
  const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
  const secrets = { [ref]: 'unit-test-token-A', DEEPSEEK_API_KEY: 'do-not-use', OPENAI_API_KEY: 'do-not-use' }
  try {
    const { config } = volatileConfig({ endpoint, model: 'whisper-test' })
    const ctx = makeCtx({ secrets })
    apply(ctx, config)
    const provider = ctx.providers[0]
    const audio = makeWav(0.5)
    const result = await provider.transcribe({ audio, language: 'auto' }, new AbortController().signal)
    assert.equal(result.text, '模拟识别A')
    assert.equal(result.audioSeconds, 0.5)
    assert.equal(typeof result.inferenceSeconds, 'number')
    assert.equal(fetchCalls.length, 1)
    assert.equal(requests.length, 1)
    const request = requests[0]
    assert.equal(request.method, 'POST')
    assert.equal(request.path, '/v1/audio/transcriptions')
    assert.equal(request.headers.authorization, 'Bearer unit-test-token-A')
    assert.equal(request.headers['x-api-key'], undefined)
    assert.match(request.headers['content-type'], /^multipart\/form-data; boundary=/u)
    assert.equal(request.fields.model, 'whisper-test')
    assert.equal(request.fields.filename, 'speech.wav')
    assert.equal(request.fields.fileType, 'audio/wav')
    assert.equal(request.fields.latin.includes('name="language"'), false)
    assert.equal(request.fields.latin.includes('DEEPSEEK_API_KEY'), false)
    assert.equal(ctx.resolvedRefs.includes('DEEPSEEK_API_KEY'), false)
    assert.deepEqual(ctx.resolvedRefs, [ref])
    // the audio bytes are embedded in the multipart body
    const audioMarker = Buffer.from(audio.subarray(44, 60)).toString('latin1')
    assert.ok(request.fields.latin.includes(audioMarker))
  } finally {
    globalThis.fetch = originalFetch
    await closeServer(server)
  }
})

test('plain HTTP to a non-loopback host is rejected; HTTPS is accepted by config validation', () => {
  assert.ok(normalizeEndpoint('http://example.com/v1').error)
  assert.equal(normalizeEndpoint('https://example.com/v1').endpoint, 'https://example.com/v1/audio/transcriptions')
})

test('redirects are never followed', async () => {
  let targetHits = 0
  let redirectHits = 0
  const target = await startServer((req, res) => {
    targetHits += 1
    res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"text":"followed"}')
  })
  const redirector = await startServer((req, res) => {
    redirectHits += 1
    res.writeHead(302, { location: `${target.url}/b/v1/audio/transcriptions` }); res.end()
  })
  try {
    const endpoint = `${redirector.url}/redirect/v1`
    const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
    const { config } = volatileConfig({ endpoint, model: 'm' })
    const ctx = makeCtx({ secrets: { [ref]: 'unit-test-token-redirect' } })
    apply(ctx, config)
    const provider = ctx.providers[0]
    await assert.rejects(
      () => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal),
      /重定向|网络请求失败/u,
    )
    assert.equal(redirectHits, 1)
    assert.equal(targetHits, 0)
  } finally {
    await closeServer(redirector.server)
    await closeServer(target.server)
  }
})

test('HTTP errors do not echo the response body or credential; malformed JSON is safe', async () => {
  const secret = 'unit-test-token-must-not-leak'
  let mode = '401'
  const server = http.createServer((req, res) => {
    readBody(req).then(() => {
      if (mode === '401') { res.writeHead(401, { 'content-type': 'text/plain' }); res.end(`bad key ${secret}`) }
      else if (mode === '500') { res.writeHead(500, { 'content-type': 'text/plain' }); res.end('internal') }
      else if (mode === 'json') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('not json') }
      else if (mode === 'notext') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}') }
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`
  try {
    const endpoint = `${url}/v1`
    const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
    const { config } = volatileConfig({ endpoint, model: 'm' })
    const ctx = makeCtx({ secrets: { [ref]: secret } })
    apply(ctx, config)
    const provider = ctx.providers[0]
    for (const scenario of ['401', '500', 'json', 'notext']) {
      mode = scenario
      let message = ''
      try {
        await provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal)
        assert.fail(`expected failure for ${scenario}`)
      } catch (error) {
        message = String(error.message)
      }
      assert.equal(message.includes(secret), false, `credential leaked for ${scenario}`)
      assert.equal(message.includes('bad key'), false, `response body leaked for ${scenario}`)
      if (scenario === '401') assert.match(message, /HTTP 401/u)
      if (scenario === '500') assert.match(message, /HTTP 500/u)
      if (scenario === 'json') assert.match(message, /不是合法 JSON/u)
      if (scenario === 'notext') assert.match(message, /缺少 text/u)
    }
  } finally {
    await closeServer(server)
  }
})

test('caller abort cancels an in-flight request without leaking a credential', async () => {
  let received = 0
  const server = http.createServer(async (req, res) => {
    received += 1
    await readBody(req)
    setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"text":"late"}') }, 800)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`
  try {
    const endpoint = `${url}/v1`
    const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
    const { config } = volatileConfig({ endpoint, model: 'm' })
    const ctx = makeCtx({ secrets: { [ref]: 'unit-test-token-abort' } })
    apply(ctx, config)
    const provider = ctx.providers[0]
    const controller = new AbortController()
    const pending = provider.transcribe({ audio: makeWav(), language: 'auto' }, controller.signal)
    await waitFor(() => received > 0, 1000)
    controller.abort()
    await assert.rejects(() => pending, /识别已取消/u)
    assert.equal(received, 1)
  } finally {
    await closeServer(server)
  }
})

test('preparation mirrors config/credential readiness and refreshes on events', async () => {
  const endpoint = 'https://asr.example/v1'
  const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
  const secrets = { [ref]: 'unit-test-token-ready' }
  const { state, config } = volatileConfig()
  const ctx = makeCtx({ secrets })
  apply(ctx, config)
  const provider = ctx.providers[0]
  assert.equal(await waitFor(() => provider.preparation.snapshot().phase === 'failed'), true)
  assert.match(provider.preparation.snapshot().message, /未配置识别端点/u)

  state.endpoint = endpoint
  state.model = 'whisper-1'
  ctx.fire('loader/volatile-update')
  assert.equal(await waitFor(() => provider.preparation.snapshot().phase === 'ready'), true)

  delete secrets[ref]
  ctx.fire('credentials/record-updated')
  assert.equal(await waitFor(() => provider.preparation.snapshot().phase === 'failed'), true)
  assert.match(provider.preparation.snapshot().message, /COMPATIBLE_ASR_[0-9A-F]{16}_API_KEY 未配置/u)

  // subscribe/unsubscribe
  let notifications = 0
  const off = provider.preparation.subscribe(() => { notifications += 1 })
  secrets[ref] = 'unit-test-token-ready-again'
  ctx.fire('credentials/reference-updated')
  assert.equal(await waitFor(() => provider.preparation.snapshot().phase === 'ready'), true)
  assert.ok(notifications >= 1)
  off()
})

test('no credentials service: dedicated ref falls back to the launch environment only', async () => {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (...args) => { calls.push(args); throw new Error('must not fetch') }
  try {
    const endpoint = 'https://asr.example/env/v1'
    const ref = deriveCredentialRef(`${endpoint}/audio/transcriptions`)
    const { config } = volatileConfig({ endpoint, model: 'm' })
    const ctx = makeCtx({ credentials: false })
    process.env[ref] = ''
    apply(ctx, config)
    const provider = ctx.providers[0]
    await assert.rejects(() => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal), /未配置/u)
    assert.equal(calls.length, 0)
    process.env[ref] = 'unit-test-token-env'
    // fetch will be called only because a credential now exists; its failure is not a config error
    await assert.rejects(() => provider.transcribe({ audio: makeWav(), language: 'auto' }, new AbortController().signal), /网络请求失败|重定向|must not fetch/u)
    assert.equal(calls.length, 1)
  } finally {
    delete process.env[deriveCredentialRef('https://asr.example/env/v1/audio/transcriptions')]
    globalThis.fetch = originalFetch
  }
})
