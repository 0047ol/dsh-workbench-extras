# compatible-asr — OpenAI 兼容语音识别插件（DeepSeek Harness）

一个独立的 DSH 宿主插件：通过 DeepSeek Harness 的实验性语音输入体系，把**一个** OpenAI 兼容的语音识别端点（`POST /audio/transcriptions`，`multipart/form-data`：`file` + `model`）接入为 `speechToText` provider。

- 包 ID 保留为 **`@local/compatible-asr`**，便于本地/离线安装；适用本地源码或 tgz 分发，不作为公共 npm 包发布（`private: true`）。
- 不是 DeepSeek Harness 官方插件，也不代表 DeepSeek；与 DSH 的兼容仅通过公开的 `speechToText` 注册接口与插件槽位实现。
- 默认**未配置、不外发**；仅使用与端点绑定的**专用**凭据引用，不读取其它已有 key，不记录音频或密钥；不改变自动选择顺序。

## 适用版本

| 项目 | 要求 |
|---|---|
| DeepSeek Harness | **0.3.0-rc.4** 已验证（依赖该版本的 `speechToText.register(provider)`、实验性语音输入 bundle，以及插件页 `configForms` / `plugins.row.config` 槽位）。更早版本没有该注册接口；更新版本未验证，接口变化时可能需要适配。 |
| 需要已启用的 DSH 组件 | 官方语音输入 bundle（`@deepseek-ai/dsh-experimental-voice-input-bundle`，包含 `dsh-experimental-speech-to-text`、`dsh-experimental-api-speech-to-text` 与语音输入 UI）。只装本插件而没有语音输入体系时，`speechToText` 服务不存在，插件不会加载。 |
| Node.js | ≥ 22.15（使用内置 `fetch`、`FormData`、`Blob`） |
| 运行时依赖 | 仅 peer：`@deepseek-ai/schemastery`（DSH 自带，MIT）。**不随包分发 `node_modules`**；无其它第三方运行时依赖。 |

本版本在 Windows + Microsoft Edge（headless）的隔离 DSH 中验证过宿主与设置页流程；其它平台/浏览器未逐一验证。

## 安装方法（本地/自托管）

本包是 DSH profile 插件（bundle + 客户端半）。源码树不含 `node_modules`，安装时不需构建。

1. 在本目录执行 `npm pack`，以命令输出的 `.tgz` 文件名为准。
2. 使用 DSH 插件管理器从本地安装该包并启用。请保留安装来源，不要手改 profile 或复制文件到依赖目录。
3. 在插件页找到 **OpenAI 兼容语音识别**，点击「配置」。移除前，请先将语音输入切换回其他可用服务。

> 不要把本包安装到你不打算改动的生产 profile；建议先在隔离的 `DSH_HOME`/profile 中验证。

## 配置（插件页 → OpenAI 兼容语音识别 → 配置）

三项均保存后即时生效，无需重启：

| 字段 | 必填 | 说明 |
|---|---|---|
| `endpoint` | 是 | 完整 URL。可填服务根（如 `https://asr.example/v1`，自动补 `/audio/transcriptions`）或完整 `/audio/transcriptions` 端点。禁止 URL 内账号密码、query、hash。**仅 HTTPS**；普通 HTTP 仅允许本机回环地址 `127.0.0.1`、`localhost`、`[::1]`。 |
| `model` | 是 | multipart 的 `model` 字段值（例如服务端要求的模型名）。 |
| `credentialRef` | 否（可留空） | **凭据引用名**，不是密钥值。留空时由插件按当前端点自动派生；填写时必须与派生值完全一致。 |

### 凭据引用：正确理解“留空”

- **`credentialRef` 留空 ≠ 不需要凭据，也不等于已配置**。留空只是让插件自动使用**与当前端点绑定的专用引用名**；你仍需把**凭据值**配置到该引用名下（见下）。
- 派生规则（端点规范化后）：
  ```
  COMPATIBLE_ASR_<SHA-256(规范化 endpoint URL) 的前 16 位十六进制大写>_API_KEY
  ```
  例：端点 `https://asr.example/v1` → 规范化 `https://asr.example/v1/audio/transcriptions` → 引用名 **`COMPATIBLE_ASR_C902EA51A7428ECE_API_KEY`**。设置页会实时显示当前端点对应的引用名。
- 若 `credentialRef` 填写了其它名字（例如 `DEEPSEEK_API_KEY`、`OPENAI_API_KEY` 或其它端点派生出的引用），插件**拒绝使用**并视为未配置；它绝不读取其它已有 key。
- 更换端点会改变派生引用名，旧引用不再被接受（绑定）；需为新端点配置对应的专用凭据值。
- 凭据值只通过 DSH 的凭据机制读取（`ctx.get('credentials')` 的 `resolve`/`describe`；未挂载 credentials 服务时仅回退进程环境变量）。推荐配置在 DSH 凭据存储或 DSH 进程环境变量中；**不要写进本插件配置表单**，也不要写进本仓库。

示例（在启动 DSH 前设置；按你端点的实际派生名）：
```powershell
# Windows PowerShell
$env:COMPATIBLE_ASR_C902EA51A7428ECE_API_KEY = "你的端点凭据"
```
```bash
# Linux/macOS
export COMPATIBLE_ASR_C902EA51A7428ECE_API_KEY="你的端点凭据"
```
若修改了环境变量，请重启 DSH；若使用 DSH 凭据存储，按其界面/工具更新对应引用即可。

### 就绪状态

- 端点/模型缺失或无效、凭据引用不匹配、凭据值未配置 → provider 就绪态为 `failed`，录音前即被拦截；`transcribe` 在发出任何网络请求前报错。
- 端点/模型有效、凭据引用合法且其值存在 → `ready`。

## 启用 provider

本插件**不会**修改 `defaultProvider` 或 `autoOrder`，因此默认的自动顺序（`deepseek-asr` → `sensevoice-local`）保持不变，不会自动选中 `compatible-asr`。

在 **插件页 → 语音输入** 的 provider 下拉框中选择 **OpenAI 兼容 ASR**（或由部署方按自己的策略把 `compatible-asr` 添入 `autoOrder`/设为 `defaultProvider`；这属于你的部署选择，不是本插件行为）。

## 请求与行为

- `speechToText.register` 注册 `info: { id: 'compatible-asr', name: 'OpenAI 兼容 ASR', location: 'cloud', languages: ['auto'] }`；`transcribe(input, signal)` 接收 DSH 已校验的规范 16 kHz 单声道 PCM16 WAV。
- 请求：`POST <endpoint>`，`multipart/form-data`（由 `FormData` 生成边界）：`file`（文件名 `speech.wav`，类型 `audio/wav`）+ `model`；仅额外发送 `Authorization: Bearer <凭据值>` 与 `Accept: application/json`。不发送 `language`、`prompt`、`response_format` 等字段。
- 响应仅接受 `{ "text": "…" }` UTF-8 JSON（最大 1 MiB）；返回 `{ text, audioSeconds, inferenceSeconds }`。
- 重定向：`redirect: 'error'`，任何 3xx 都不跟随并报错。请求超时 30 秒；调用方取消（AbortSignal）会中止请求。
- 错误只报 HTTP 状态或固定安全文案；不读取/回显响应体，不包含凭据或端点查询内容；无任何日志/遥测输出。
- `location: 'cloud'`：即使端点是本机回环也按“可能离开设备”对待，避免被客户端当作本地兜底 provider 自动选中。

## 安全特性

- 默认未配置绝不外发；配置/凭据缺失时在 `fetch` 之前失败。
- 仅 HTTPS；HTTP 仅允许本机回环（`127.0.0.1`、`localhost`、`[::1]`）。
- 禁止重定向；只对一个规范化后的目标端点发请求。
- 只读取与端点绑定的专用凭据引用；不接收/不读取其它 key；凭据值不写入配置、日志、错误或响应。
- 不缓存音频、不发送遥测、不自动下载模型或工具。

## 限制

- 只实现最小 OpenAI 兼容集合：`file` + `model`；不发送 `language`（只声明 `auto`），不接受 `verbose_json` 等其它响应格式。
- 错误以安全中文文案返回，不做按 provider 分类的本地化错误码。
- “本地”指的是本插件与 DSH 运行在本机；若 `endpoint` 指向远端主机，音频会经你配置的 HTTPS 端点发送给该服务——其隐私与合规条款由你自行确认。本插件本身不访问其它任何服务。
- 未实现本地模型/VAD/断句；音频由 DSH 一次完整提交，非流式 partial。
- 依赖 DSH 实验性语音接口；DSH 升级后若接口/槽位变化，需要适配。未在所有 DSH 版本和平台上验证。

## 离线测试

不需要 DSH、网络或任何凭据；测试只在 `127.0.0.1` 上启动临时 mock HTTP 服务器，数据为合成 WAV 与测试用假 token。

```bash
npm run check   # node --check index.js && node --check client.js
npm test        # node --test test/unit.test.mjs test/manifest.test.mjs
```

- `test/unit.test.mjs`：配置/端点策略（HTTPS、回环 HTTP、拒绝 userinfo/query/hash）、派生引用与端点绑定、默认/未配置不 fetch、专用凭据与拒绝外部引用、multipart 字段与 Authorization、禁止重定向、HTTP 错误与响应体不外泄、非法 JSON/缺 `text`、调用方取消、就绪态刷新、无 credentials 服务时的环境变量回退。
- `test/manifest.test.mjs`：包 ID/导出/`dsh` 声明/文件清单、`@local/compatible-asr#compatible-asr` 配置槽位、`LICENSE`/许可、源码清洁检查（无个人路径、无 `node_modules` 打包、无真实密钥样式）。

隔离 DSH 端到端（需要可用的 DSH 安装、临时 `DSH_HOME` 与本地 mock ASR，不属于本仓库离线测试）验证了：注册、默认自动顺序不被改动、`settings.update` 即时生效、真实 `speechToText.transcribe` 的 multipart/鉴权/专用引用、重定向不跟随、设置页保存与刷新持久化、语音 provider 下拉可选。请在自己的隔离 profile 中复验后再用于日常 profile。

## 文件

```
index.js            DSH 宿主入口：Config（schemastery）+ 重新导出 core
core.js             宿主 provider 实现（注册、配置校验、凭据绑定、multipart 请求；纯 Node，可离线测试）
client.js           插件行配置页（中文说明与派生引用名显示）
cordis.patch.yml    bundle 行（id: compatible-asr）
package.json        DSH bundle/client 声明、脚本与许可
locale/zh.json      插件页标题/说明（中文）
locale/en.json      插件页标题/说明（英文）
icon.svg            插件图标
test/               离线测试（Node 内置 test runner）
LICENSE             MIT
README.md           本文件
```

## 权属与许可

- 本插件源码（`index.js`、`client.js`、`locale/`、`icon.svg`、测试与文档）为本项目原创，按 **MIT License** 发布（见 `LICENSE`）；可自由使用、修改、再分发与商用，需保留版权与许可声明。
- 未复制或内嵌 DeepSeek Harness 或任何第三方的源代码；仅按公开接口调用 DSH 的 `speechToText` 服务与客户端插件槽位。`@deepseek-ai/schemastery` 作为 peer 依赖由使用方 DSH 环境提供（其自身为 MIT 许可），不随本包分发。
- “DeepSeek Harness”“DeepSeek”等名称仅用于说明兼容目标，不代表本项目由 DeepSeek 官方发布或背书；接入的第三方语音识别服务的服务条款与数据处理规则由部署者自行确认。
- 本包 `private: true` 且包名使用 `@local/` 作用域：适合本地/自托管分发；若要在公共 npm 发布，请改用你拥有的包名与 scope（同时保留/更新本地安装配置），并自行复核目标环境的许可与合规要求。
