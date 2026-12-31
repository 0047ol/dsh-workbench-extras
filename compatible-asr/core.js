/**
 * @local/compatible-asr — OpenAI-compatible speech-to-text provider for DSH.
 *
 * Registers one host-local plugin provider through the official
 * `ctx.speechToText.register(provider)` seam and sends the canonical WAV to a
 * single configured `/audio/transcriptions` endpoint as multipart/form-data.
 *
 * Safety rules enforced here:
 *  - The endpoint must be a full HTTPS URL. Plain HTTP is accepted only for
 *    loopback hosts (127.0.0.1, localhost, [::1]).
 *  - Redirects are never followed (`redirect: 'error'`).
 *  - The provider reads exactly one credential reference. It is derived from
 *    the normalized endpoint and never accepts a foreign/ambient key name:
 *    `COMPATIBLE_ASR_<first 16 hex of SHA-256(endpoint)>_API_KEY`.
 *  - With an empty or invalid endpoint/model/credential configuration nothing
 *    is resolved and `fetch` is never called.
 *  - The credential value is only placed in the Authorization header of that
 *    one request; it is never logged, stored, or included in errors.
 *  - Registration does not change `defaultProvider`, `autoOrder`, or any other
 *    speech setting. The provider must be selected explicitly by the user.
 */
import { createHash } from 'node:crypto'

export const name = 'compatible-asr'

/** Required service: the speech provider registry. Credentials are read optionally via ctx.get. */
export const inject = ['speechToText']

export const PROVIDER_ID = 'compatible-asr'
export const ENDPOINT_SUFFIX = '/audio/transcriptions'
export const CREDENTIAL_PREFIX = 'COMPATIBLE_ASR_'
export const CREDENTIAL_SUFFIX = '_API_KEY'
export const REQUEST_TIMEOUT_MS = 30_000
export const MAX_RESPONSE_BYTES = 1024 * 1024


/** Read one config value whether it is a live Volatile or a plain value. */
function readValue(field) {
  const value = field !== null && typeof field === 'object' && typeof field.get === 'function' ? field.get() : field
  return typeof value === 'string' ? value : ''
}

/** Loopback hosts allowed to use plain HTTP. */
function isLoopbackHostname(hostname) {
  const host = String(hostname || '').toLowerCase()
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
}

/** Derive the dedicated, endpoint-bound credential reference name. */
export function deriveCredentialRef(normalizedEndpoint) {
  const digest = createHash('sha256').update(normalizedEndpoint).digest('hex').slice(0, 16).toUpperCase()
  return `${CREDENTIAL_PREFIX}${digest}${CREDENTIAL_SUFFIX}`
}

/**
 * Validate and normalize the configured endpoint.
 * @param raw - configured endpoint text (base URL or full endpoint URL).
 * @returns normalized endpoint and its bound credential reference, or a safe error.
 */
export function normalizeEndpoint(raw) {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (text === '') return { error: '未配置识别端点（完整 HTTPS URL）' }
  if (text.length > 2048) return { error: '识别端点过长' }
  let url
  try {
    url = new URL(text)
  } catch {
    return { error: '识别端点必须是完整的 URL' }
  }
  if (url.username !== '' || url.password !== '') return { error: '识别端点不能在 URL 中包含用户名或密码' }
  if (url.search !== '' || url.hash !== '') return { error: '识别端点不能包含查询参数或片段' }
  if (url.protocol === 'http:') {
    if (!isLoopbackHostname(url.hostname)) {
      return { error: 'HTTP 端点仅允许本机回环地址（127.0.0.1、localhost、[::1]）；其它地址必须使用 HTTPS' }
    }
  } else if (url.protocol !== 'https:') {
    return { error: '识别端点仅支持 HTTPS；HTTP 仅限本机回环地址' }
  }
  let path = url.pathname
  if (path.endsWith('/')) path = path.replace(/\/+$/u, '')
  if (path === '') path = '/'
  const fullPath = path.endsWith(ENDPOINT_SUFFIX)
    ? path
    : `${path === '/' ? '' : path}${ENDPOINT_SUFFIX}`
  url.pathname = fullPath
  url.search = ''
  url.hash = ''
  const endpoint = url.href
  return { endpoint, credentialRef: deriveCredentialRef(endpoint) }
}

/**
 * Resolve the current settings into a safe, validated provider configuration.
 * @returns the parsed config or a safe Chinese error message; never includes secrets.
 */
export function readProviderConfig(config) {
  const endpointField = config?.endpoint
  const modelField = config?.model
  const refField = config?.credentialRef
  const rawModel = readValue(modelField).trim()
  const rawRef = readValue(refField).trim()
  const endpoint = normalizeEndpoint(readValue(endpointField))
  if (endpoint.error !== undefined) return { ok: false, error: endpoint.error }
  if (rawModel === '') return { ok: false, error: '未配置模型名称（model）' }
  if (rawModel.length > 200 || /[\u0000-\u001f\u007f]/u.test(rawModel)) return { ok: false, error: '模型名称无效' }
  if (rawRef !== '' && rawRef !== endpoint.credentialRef) {
    return {
      ok: false,
      error: `凭据引用必须与当前端点绑定：请留空（自动使用 ${endpoint.credentialRef}）或填写完全一致的引用名`,
    }
  }
  return { ok: true, endpoint: endpoint.endpoint, model: rawModel, credentialRef: endpoint.credentialRef }
}

/** Resolve the dedicated credential reference without exposing the value to errors/logs. */
async function readCredential(ctx, ref) {
  const credentials = typeof ctx.get === 'function' ? ctx.get('credentials') : undefined
  if (credentials !== undefined && typeof credentials.resolve === 'function') {
    try {
      const resolved = await credentials.resolve(ref)
      const value = resolved !== null && typeof resolved === 'object' ? resolved.value : undefined
      return typeof value === 'string' && value.length > 0 ? value : undefined
    } catch {
      return undefined
    }
  }
  const ambient = typeof process.env[ref] === 'string' ? process.env[ref] : ''
  return ambient.length > 0 ? ambient : undefined
}

/** Presence check that never resolves or returns the secret value. */
async function credentialConfigured(ctx, ref) {
  const credentials = typeof ctx.get === 'function' ? ctx.get('credentials') : undefined
  if (credentials !== undefined && typeof credentials.describe === 'function') {
    try {
      const described = await credentials.describe(ref)
      return described !== null && typeof described === 'object' && described.configured === true
    } catch {
      return false
    }
  }
  const ambient = typeof process.env[ref] === 'string' ? process.env[ref] : ''
  return ambient.length > 0
}

/** Read at most `limit` bytes of a response as UTF-8 text without echoing it anywhere. */
async function readLimitedText(response, limit) {
  if (response.body === null || response.body === undefined) return ''
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value === undefined) continue
      total += value.byteLength
      if (total > limit) throw new Error('兼容 ASR 响应超过大小上限')
      chunks.push(value)
    }
  } finally {
    try { reader.releaseLock() } catch { /* already released */ }
  }
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder('utf-8').decode(merged)
}

/**
 * Transcribe one canonical WAV through the configured OpenAI-compatible endpoint.
 * @param ctx - host context used only for optional credential resolution.
 * @param config - live Config fields (Volatile or plain).
 * @param input - speech input supplied by the registry (canonical 16k mono PCM16 WAV).
 * @param signal - caller cancellation.
 * @returns final transcript with measured durations.
 */
async function transcribe(ctx, config, input, signal) {
  signal?.throwIfAborted?.()
  const resolved = readProviderConfig(config)
  if (!resolved.ok) throw new Error(`兼容 ASR 未配置或配置无效：${resolved.error}`)
  const credential = await readCredential(ctx, resolved.credentialRef)
  if (credential === undefined) {
    throw new Error(`兼容 ASR 凭据引用 ${resolved.credentialRef} 未配置或为空；本插件不读取其它密钥`)
  }
  signal?.throwIfAborted?.()
  const audio = input.audio instanceof Uint8Array ? input.audio : new Uint8Array(input.audio)
  const audioSeconds = Math.max(0, (audio.byteLength - 44) / 32000)
  const startedAt = performance.now()

  const controller = new AbortController()
  let timedOut = false
  const onAbort = () => { controller.abort() }
  if (signal !== undefined) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  try {
    const form = new FormData()
    form.append('file', new Blob([audio], { type: 'audio/wav' }), 'speech.wav')
    form.append('model', resolved.model)
    // The provider declares only the 'auto' language hint, so no language field is sent.
    const response = await fetch(resolved.endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${credential}`,
        accept: 'application/json',
      },
      body: form,
      redirect: 'error',
      signal: controller.signal,
    })
    if (!response.ok) {
      try { await response.body?.cancel?.() } catch { /* response body is not inspected */ }
      throw new Error(`兼容 ASR 服务返回 HTTP ${response.status}`)
    }
    const raw = await readLimitedText(response, MAX_RESPONSE_BYTES)
    let payload
    try {
      payload = JSON.parse(raw)
    } catch {
      throw new Error('兼容 ASR 返回内容不是合法 JSON')
    }
    if (payload === null || typeof payload !== 'object' || typeof payload.text !== 'string') {
      throw new Error('兼容 ASR 返回内容缺少 text 字段')
    }
    return {
      text: payload.text.trim(),
      audioSeconds,
      inferenceSeconds: Math.max(0, (performance.now() - startedAt) / 1000),
    }
  } catch (error) {
    if (signal?.aborted === true) throw new Error('兼容 ASR 识别已取消')
    if (timedOut) throw new Error(`兼容 ASR 请求超时（${REQUEST_TIMEOUT_MS / 1000} 秒）`)
    if (error instanceof TypeError) {
      throw new Error('兼容 ASR 网络请求失败，或端点返回了被禁止的重定向')
    }
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener?.('abort', onAbort)
  }
}

/** Readiness mirror derived from the live config and credential presence. */
function createPreparation(ctx, config) {
  let state = { phase: 'checking', startedAt: Date.now() }
  const listeners = new Set()
  let disposed = false
  let generation = 0

  const publish = (next) => {
    if (disposed) return
    const changed = JSON.stringify(next) !== JSON.stringify(state)
    state = next
    if (!changed) return
    for (const listener of [...listeners]) {
      try { listener() } catch { /* one failing observer must not block others */ }
    }
  }

  const refresh = async () => {
    const run = ++generation
    const resolved = readProviderConfig(config)
    if (!resolved.ok) {
      publish({ phase: 'failed', message: resolved.error })
      return
    }
    const configured = await credentialConfigured(ctx, resolved.credentialRef)
    if (run !== generation || disposed) return
    publish(configured
      ? { phase: 'ready' }
      : { phase: 'failed', message: `凭据引用 ${resolved.credentialRef} 未配置（仅使用本插件专用引用，不读取其它密钥）` })
  }

  return {
    snapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    prepare() { void refresh() },
    async cancel() { /* nothing owned: configuration is read synchronously */ },
    refresh,
    dispose() { disposed = true; listeners.clear() },
  }
}

/** Register the provider with the official speech registry. */
export function apply(ctx, config) {
  const preparation = createPreparation(ctx, config)
  ctx.effect(() => {
    const unregister = ctx.speechToText.register({
      info: {
        id: PROVIDER_ID,
        name: 'OpenAI 兼容 ASR',
        location: 'cloud',
        languages: ['auto'],
      },
      preparation,
      transcribe: async (input, signal) => await transcribe(ctx, config, input, signal),
    })
    return async () => {
      preparation.dispose()
      await unregister()
    }
  }, 'compatible-asr: provider')

  const refresh = () => { void preparation.refresh() }
  ctx.on('loader/volatile-update', refresh)
  ctx.on('credentials/record-updated', refresh)
  ctx.on('credentials/reference-updated', refresh)
  ctx.on('internal/service', (service) => { if (service === 'credentials') refresh() })
  refresh()
}
