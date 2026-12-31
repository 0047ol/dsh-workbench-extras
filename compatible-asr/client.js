/**
 * Browser half of @local/compatible-asr: the row configuration page on the
 * Plugins page (plugins.row.config for @local/compatible-asr#compatible-asr).
 * The three fields are volatile Host config values; this form only stages
 * edits and lets the Host validate/persist them. No secret is ever displayed or
 * stored here — only the credential reference NAME is shown.
 */
window.__ModuleLoader__.load({
  id: '@local/compatible-asr',
  factory(require) {
    const R = require('react')
    const P = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = R.createElement

    const ROW_KEY = '@local/compatible-asr#compatible-asr'
    const NAMESPACE = 'compatible-asr'
    const ENDPOINT_SUFFIX = '/audio/transcriptions'
    const CREDENTIAL_PREFIX = 'COMPATIBLE_ASR_'
    const CREDENTIAL_SUFFIX = '_API_KEY'

    const LABELS = {
      unavailable: '当前 DSH 未向此页面提供该插件的配置。',
      readOnly: '当前配置为只读，无法保存。',
      saveFailed: '保存失败：请检查填写内容（Host 拒绝了本次修改）。',
      save: '保存',
      saving: '保存中…',
    }
    const NOTE_STYLE = { margin: 0, fontSize: '13px', lineHeight: 1.65, color: 'var(--dsw-alias-label-secondary, #6b6f76)' }
    const REF_STYLE = { margin: '4px 0 0', fontSize: '12px', lineHeight: 1.55, color: 'var(--dsw-alias-label-secondary, #6b6f76)', wordBreak: 'break-all' }

    function isLoopbackHostname(hostname) {
      const host = String(hostname || '').toLowerCase()
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
    }

    // Mirrors index.js normalizeEndpoint() so the displayed derived reference
    // matches what the Host validates.
    function normalizeEndpointText(raw) {
      const text = typeof raw === 'string' ? raw.trim() : ''
      if (text === '') return { error: '未配置端点' }
      if (text.length > 2048) return { error: '端点过长' }
      let url
      try { url = new URL(text) } catch { return { error: '端点不是完整 URL' } }
      if (url.username !== '' || url.password !== '') return { error: '端点不能包含账号密码' }
      if (url.search !== '' || url.hash !== '') return { error: '端点不能包含 query 或片段' }
      if (url.protocol === 'http:') {
        if (!isLoopbackHostname(url.hostname)) return { error: 'HTTP 仅限本机回环地址' }
      } else if (url.protocol !== 'https:') {
        return { error: '仅支持 HTTPS（HTTP 仅限本机回环）' }
      }
      let path = url.pathname
      if (path.endsWith('/')) path = path.replace(/\/+$/u, '')
      if (path === '') path = '/'
      url.pathname = path.endsWith(ENDPOINT_SUFFIX) ? path : `${path === '/' ? '' : path}${ENDPOINT_SUFFIX}`
      url.search = ''
      url.hash = ''
      return { endpoint: url.href }
    }

    async function deriveRef(endpoint) {
      const subtle = globalThis.crypto && globalThis.crypto.subtle
      if (!subtle) return undefined
      const digest = await subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
      const bytes = new Uint8Array(digest)
      let hex = ''
      for (let i = 0; i < 8; i += 1) hex += bytes[i].toString(16).padStart(2, '0')
      return `${CREDENTIAL_PREFIX}${hex.toUpperCase()}${CREDENTIAL_SUFFIX}`
    }

    function DerivedReference({ endpointText }) {
      const [text, setText] = R.useState('保存有效端点后，这里会显示与端点绑定的凭据引用名。')
      R.useEffect(() => {
        let live = true
        const normalized = normalizeEndpointText(endpointText)
        if (normalized.error !== undefined) {
          setText('填写有效端点后，这里会显示与端点绑定的凭据引用名。')
          return () => { live = false }
        }
        deriveRef(normalized.endpoint).then(
          (ref) => {
            if (!live) return
            setText(ref === undefined
              ? '当前环境无法计算端点哈希；可留空让宿主自动使用，并查看保存/识别时的错误提示。'
              : `当前端点绑定的凭据引用：${ref}`)
          },
          () => { if (live) setText('无法计算端点哈希；可留空让宿主自动使用派生引用。') },
        )
        return () => { live = false }
      }, [endpointText])
      return h('p', { style: REF_STYLE }, text)
    }

    function field(props, name, label, hint, placeholder) {
      const st = props.form[name]
      return h(P.SettingsValueField, {
        key: name,
        id: `compatible-asr-${name}`,
        label,
        hint,
        placeholder,
        text: st.text,
        overridden: st.overridden,
        invalid: st.invalid,
        overriddenLabel: '已覆盖',
        resetLabel: '恢复默认',
        invalidLabel: '格式无效',
        disabled: !props.form.writable || props.form.saving,
        onEdit: (value) => { props.edit(name, value) },
        onReset: () => { props.resetField(name) },
      })
    }

    function CompatibleAsrSettings(props) {
      const form = props.useCompatibleAsrForm((value) => value)
      if (props.view === 'summary') return 'OpenAI 兼容语音识别端点、模型与专用凭据引用'
      const view = { form, edit: props.edit, resetField: props.resetField }
      return h(P.SettingsForm, {
        labels: LABELS,
        state: form,
        onSave: props.save,
        onDiscard: props.discard,
      },
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('p', { style: NOTE_STYLE },
          '这是 OpenAI 兼容的语音识别：固定以 multipart POST 到端点的 /audio/transcriptions（file + model）。仅允许 HTTPS；HTTP 只能指向本机回环 127.0.0.1、localhost、[::1]。禁止重定向。缺少端点、模型或专用密钥时不会上传录音。凭据引用名可以留空，系统会根据端点自动生成。凭据只使用与当前端点绑定的专用引用，不读取其它已有 key，不记录音频或密钥。保存后立即生效；本插件不会修改自动选择顺序（需在语音设置中显式选择“OpenAI 兼容 ASR”）。'),
        field(view, 'endpoint', '识别端点（完整 URL）',
          '可填服务根地址（如 https://asr.example/v1，自动补 /audio/transcriptions）或完整 /audio/transcriptions 端点；不能带 query、片段或账号密码。',
          'https://asr.example/v1'),
        field(view, 'model', '模型名称（model）',
          '作为 multipart 的 model 字段发送，例如 whisper-1 或 SenseVoiceSmall。',
          'whisper-1'),
        h(DerivedReference, { key: 'derived-ref', endpointText: form.endpoint.text }),
        field(view, 'credentialRef', '凭据引用名（与端点绑定）',
          '留空则由当前端点自动派生；填写时必须与上面显示的派生值完全一致。凭据值请配置到 DSH 凭据或环境变量中该引用名下，不要填在本表单。',
          '留空自动使用派生引用'),
      ),
      )
    }

    return {
      inject: ['slots', 'configForms'],
      apply(ctx) {
        const form = ctx.configForms.get(NAMESPACE)
        const model = new P.SettingsFormModel(form, [
          P.settingsTextField('endpoint'),
          P.settingsTextField('model'),
          P.settingsTextField('credentialRef'),
        ])
        const store = model.bind(() => ({
          ...model.shell(),
          endpoint: model.field('endpoint'),
          model: model.field('model'),
          credentialRef: model.field('credentialRef'),
        }))
        const face = { hooks: { compatibleAsrForm: store }, ...model.actions() }
        ctx.effect(() => () => { model.dispose() }, 'compatible-asr: settings form')
        ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
          name: 'plugins.row.config',
          key: ROW_KEY,
          inject: () => face,
        }, CompatibleAsrSettings))
      },
    }
  },
})
