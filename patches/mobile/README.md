# patches/mobile — 自用兼容补丁（非默认，待审，不随插件更新一起启用）

本目录是 **B / C 两个自用兼容版最小补丁** 的独立提交候选；不是 `dsh-workbench-extras` 四个插件的默认功能，不自动安装、不随插件管理器自动应用，也不修改任何现有 profile。只有用户自行同意并在干净副本中应用对应补丁后才会生效。当前未提交、未推送、未发帖。

## 适用版本（必须匹配）

| 补丁 | 上游公开来源 | 匹配版本/基线 | 与本补丁不符时 |
|---|---|---|---|
| `adapt-1.11.0-compat.patch` | `https://github.com/rsbsnv/dsh-mobile-adapt` | **1.11.0**（master `525d7d067b2976d66032ad273be5e162b742ec0c`；`package.json` version 1.11.0） | 不要应用；上游 main 变更后先 rebase |
| `maxxing-1.0.9-compat.patch` | `https://github.com/kuraneko1/dsh-mobile-maxxing` | **v1.0.9** 发布包（该版本没有 `v1.0.9` 以外的兼容保证） | 不要应用到 main 或其它版本；当前 main 已前移，需 rebase |

目标运行环境：DSH **0.3.0-rc.4 Web**。其它 DSH 版本不保证兼容。B 用于 `0.3.0-rc.4` 的手机布局/输入兼容修订；C 的补丁只适用于 1.0.9 原包，不是当前 main 的直接补丁。

## 公开原版重现步骤

以下步骤只使用公开上游仓库和本目录文件；不需要本机 profile、个人配置、已有安装目录或任何私有资源。建议在全新临时目录操作，不覆盖正在使用的目录。

### B — `dsh-mobile-adapt` 1.11.0

```sh
git clone https://github.com/rsbsnv/dsh-mobile-adapt.git adapt-1.11.0
cd adapt-1.11.0
git checkout 525d7d067b2976d66032ad273be5e162b742ec0c
# 基线核对（可选，但建议）：lib/client.js 60e7874a970599f86b029a7480e185ac5e46d12e3b18c09cbcbc3da574d2e7a2
#                              package.json 1d38143f5d286bc400072c35a5302fba2bd677a7569cdc00909d3e829f89cf2b
git -c core.autocrlf=false -c core.safecrlf=false apply --check /path/to/adapt-1.11.0-compat.patch
git -c core.autocrlf=false -c core.safecrlf=false apply /path/to/adapt-1.11.0-compat.patch
node tests/run-tests.mjs   # 预期 23 passed, 0 failed；不启动浏览器
```

- Windows 或 `core.autocrlf=true` 环境必须加 `-c core.autocrlf=false -c core.safecrlf=false`，否则行尾变化会导致哈希不一致。
- B 补丁修改 `lib/client.js`、`package.json`，并新增 `tests/run-tests.mjs`；不修改 `LICENSE`。
- 应用后建议核对的受影响文件：`lib/client.js` `1e03cc7076cf4f28580749404035de68fead1eb8c113455314d91293e478db42`；`package.json` `c245eb2871aabc21a6244cd713f72df7120ae50d81837c6f45820d2c44e137eb`。
- 回退：`git -c core.autocrlf=false -c core.safecrlf=false apply -R /path/to/adapt-1.11.0-compat.patch`，或删除临时副本。

### C — `dsh-mobile-maxxing` v1.0.9

```sh
git clone https://github.com/kuraneko1/dsh-mobile-maxxing.git maxxing-1.0.9
cd maxxing-1.0.9
git checkout v1.0.9
# 基线核对（可选，但建议）：
#   packages/dsh-mobile-maxxing/client.js e51832b8f52f85dcbd3c9da27dd10c68d9fd8eb0277977a7a22bbd3ec3bbc3c8
#   package.json 2d42bde09dd02c6e5c6ea2138f75f7ac46a35eb91da9a7964a00de77ad5916fb
#   packages/dsh-mobile-maxxing/index.js 0257b4c2000f299e0c578277dc8322fb4409aabbcf5ec048dda31bd5b2601ae9
#   packages/dsh-mobile-maxxing/lib/copy.js cc0cbaaf11129001ee8a08d30da51776533424be3859b16aef4ba5173676890e
#   packages/dsh-mobile-maxxing/lib/device-mode.js 01c78568b0e56cc864d7f8e78ec4b890552b6370786842054be6b72d7909eda6
#   packages/dsh-mobile-maxxing/lib/mobile-ux.js 018a17d459001cdbf76b70c3f8ce54d774314b16c51d74b49bdd235af92f6710
git -c core.autocrlf=false -c core.safecrlf=false apply --check /path/to/maxxing-1.0.9-compat.patch
git -c core.autocrlf=false -c core.safecrlf=false apply /path/to/maxxing-1.0.9-compat.patch
```

- C 补丁修改 `package.json`、`packages/dsh-mobile-maxxing/client.js`、`index.js`、`lib/copy.js`、`lib/device-mode.js`、`lib/mobile-ux.js`；不修改 `LICENSE`。
- 应用后建议核对的受影响文件：`package.json` `024768af3ddd4219591e0b23e014d4dd3b270f4b47f9bb7c843ed65c14e8039b`；`client.js` `1ae7fe2652bb5fe2911c236456da37c83133ee2f5625e1d919d1e737a88c2ccee`；`index.js` `5407a78d9e3a49c84c009ea9973d5a2658429b95ba036b893c6321687d6a5389`；`lib/copy.js` `768486be666662434905e97c03bf2398f404ff69cb03156f183864ee120a4d14`；`lib/device-mode.js` `c2033124fc06db37d78f5bb354fe8eeaaaac1ff755b23d4ad9b9c7bf5b45924e`；`lib/mobile-ux.js` `b0770eeaaf34d4d724e3b7139f1148f1572ed7b853e53fddab5a7d64bc74cf88`。
- C 没有随包的可移植 JS 测试脚本；请在一次性 DSH 0.3.0-rc.4 Web 配置中启用验证，不要在真实日常工作 profile 中直接验证。若上游 main 已前移，不要应用；需先 rebase 并重跑验证。
- 回退：`git -c core.autocrlf=false -c core.safecrlf=false apply -R /path/to/maxxing-1.0.9-compat.patch`。

## 行为摘要（自用选择，非默认）

- **B**：手机（≤767px）兼容修订：不再接管原生网格/侧栏/遮罩；手机 Enter 走 `beforeinput` 换行，检测到 gmugu 时让出；桌面 Enter 不拦截；手势只调用官方 `ctx.layout.toggleSidebar()`；正文/输入字号镜像宿主；消息操作栏 40px 触控区。B 补丁还含本地样式偏好（欢迎页/费用按钮/间距等，详见变更）；这些不是上游缺陷，提交上游前应拆分。
- **C**：只构建 mobile-ux 兼容半；停用 SW/Push/自更新/通知下载；对可选会话服务读写加 try 守卫；新增中文文案；保留原生抽屉（不启用自带 FAB）；安全区/色框定位等本地兼容修订；紧凑页头相关 CSS 按原包保留，未作为上游通用修复。
- 两个补丁都**不会自动安装、不会被插件管理器自动发现或应用默认配置**；不包含个人配置、凭据、会话数据、日志或截图。

## 许可（MIT，完整声明随附）

- B 上游：`LICENSE` 为 MIT，`Copyright (c) 2026 dsh-mobile-adapt contributors`；完整文本见 [`LICENSE-adapt-MIT.txt`](./LICENSE-adapt-MIT.txt)。
- C 上游：`LICENSE` 为 MIT，`Copyright (c) 2026 kuraneko1`；完整文本见 [`LICENSE-maxxing-MIT.txt`](./LICENSE-maxxing-MIT.txt)。
- 两个补丁均**不修改或替换原 `LICENSE`**；在原项目副本上应用后，原许可文件保持逐字节不变。修订部分同样按 MIT 提供；再分发应用后作品时请保留上游版权与许可声明。补丁不包含上游未授权的代码或第三方资源。

## 校验值（SHA-256）

见 [`SHA256SUMS.txt`](./SHA256SUMS.txt)。其中只列本目录公开补丁/许可文件，以及补丁实际修改或新增的目标文件；**不发布**旧全树清单中的 `_audit/`、`.npmrc`、安装脚本或其它本地独有项。应用后目标文件哈希应与清单一致。

## 相关历史反馈（上游公开）

- B：`https://github.com/rsbsnv/dsh-mobile-adapt/issues/1`（≤767 主区、桌面 Enter 拦截等）
- C：`https://github.com/kuraneko1/dsh-mobile-maxxing/issues/157`（服务注入、短视口紧凑页头等）
- 说明：本目录是独立的自用补丁提交候选，**不改写、不重复**上述 issues；B 的上游 PR 未提交、C 的 main rebase 未完成。审核通过前不提交、不推送、不发帖。


---

## 可选追加补丁（mobile394，2027-01-01）— 必须在原 compat 之后应用

本目录在原 `adapt-1.11.0-compat.patch` / `maxxing-1.0.9-compat.patch` **保持不变**的基础上，新增两个**独立、可选**的追加补丁。原 compat 仍是“B/C 自用兼容修订”；追加补丁只加本轮修复，不替换原 compat、不代表上游已接受，**不自动安装、不推送、不发帖**。

### 追加补丁一览与条件顺序

| 顺序 | 补丁 | 适用基线（必须先满足） | 追加后目标 | 说明 |
|---|---|---|---|---|
| 1 | `adapt-1.11.0-compat.patch`（原，不变） | dsh-mobile-adapt **1.11.0**（master `525d7d067b2976d66032ad273be5e162b742ec0c`） | `lib/client.js` `1e03cc7076cf4f28…` / 25,282 B（B） | 原 compat，不改 |
| 2（可选） | `adapt-1.11.0-fixb-settings-gesture-motion.patch` | **先应用顺序 1**（B 的 `lib/client.js` 25,282 B） | `lib/client.js` `e70d706e42a259c8…` / 40,261 B（B+） | 设置开合动效 + 设置内容区手势；仅手机 ≤767px |
| 1 | `maxxing-1.0.9-compat.patch`（原，不变） | dsh-mobile-maxxing **v1.0.9** 发布包（`package.json` 1.0.9；`client.js` 原 `e51832b8f52f85dc…`） | `packages/dsh-mobile-maxxing/client.js` `1ae7fe2652bb5fe2…` / 852,555 B（C，fix-c） | 原 compat，不改 |
| 2（可选） | `maxxing-1.0.9-fixc-followup.patch` | **先应用顺序 1**（C 的 `client.js` 852,555 B） | `packages/dsh-mobile-maxxing/client.js` `6a4bb7ae6833cfae…` / 856,779 B（C+） | 仅本轮键盘/正文跳动/通知/分组设置/停止手势 |

命令（在已应用原 compat 的临时副本中；Windows 必须带 `-c core.autocrlf=false`，否则行尾变化会使哈希不一致）：

```sh
# adapt：先原 compat（按上文 B 节），再追加
git -c core.autocrlf=false -c core.safecrlf=false apply --check /path/to/adapt-1.11.0-fixb-settings-gesture-motion.patch
git -c core.autocrlf=false -c core.safecrlf=false apply         /path/to/adapt-1.11.0-fixb-settings-gesture-motion.patch
node --check lib/client.js

# maxxing：先原 compat（按上文 C 节），再追加
git -c core.autocrlf=false -c core.safecrlf=false apply --check /path/to/maxxing-1.0.9-fixc-followup.patch
git -c core.autocrlf=false -c core.safecrlf=false apply         /path/to/maxxing-1.0.9-fixc-followup.patch
node --check packages/dsh-mobile-maxxing/client.js
```

- **不要**把追加补丁直接套在未应用原 compat 的上游 1.11.0 / v1.0.9 上，也不要套到 `gh-sync26/adapt` 的 PR #2 基线（60,162 B）或当前 45,029 B 本地 adapt 版；maxxing 同理不要套当前 863,629 B 本地版（fix-c.1）。
- 基线哈希必须匹配：应用原 compat 后 `adapt lib/client.js` = `1e03cc7076cf4f28580749404035de68fead1eb8c113455314d91293e478db42`（25,282 B）；`maxxing client.js` = `1ae7fe2652bb5fe2911c236456da37c83133ee2f5625e1d919d1e737a88c2ccee`（852,555 B）。不一致时先不要应用追加补丁。

### 追加补丁 A — adapt 设置标题/内容手势与手机开合动效

- 文件：`adapt-1.11.0-fixb-settings-gesture-motion.patch`（16,487 B；sha256 `30cab684874d8ea5013b508ea33438bc8aa022e3f4b8104986415e856a733df5`）。
- 只新增（不改原 compat 的抽屉手势/Enter/字号/操作栏）：
  - 设置整层开/合动效：In 160ms / Out 120ms（mask+panel 同层、不位移）；仅顶部 header 的关闭按钮 trusted 点击被拦；动画结束/180ms 兜底后程序化 `btn.click()` 恰一次；内层 `_close` 不拦；打开中不拦；箭头同步；60 rAF 有界兜底；`prefers-reduced-motion` / `data-rdsh-motion|data-rdsh-pwa-motion=off|reduced` / 桌面直通原生。
  - 设置内容区手势：仅 `[data-shortcut-modal="settings"] > [class*="_options"]` 内起手；标题栏（“设置 ×” / `.navTitle` / `.header`）、标签栏 `nav`、关闭按钮、输入控件、可编辑、slider/menu/listbox、横向滚动容器、文本选区一律排除 → **标题固定不横滑，标签条保持原生横向滚动**；阈值 8px 起手 / 横纵比 1.45 / 有效 52px、不环绕；切页 WAAPI 175ms / 回弹 135ms；`next.click()` + `scrollIntoView`（block nearest / inline center）。
- 条件：仅手机宽度（≤767px）+ DSH 0.3.0-rc.4 Web；需要 `[role="presentation"] > [data-shortcut-modal="settings"]`、header 内 `button[class*="_close"]`（或 `[data-rdsh-settings-close]`）、`nav > button`（`aria-current="true"` 或 class 含 `_active`）、`> [class*="_options"]`；maxxing 箭头 `[data-rdsh-settings-nav-arrow]` 可选。
- 验证：`publish394/adapt/test_patch.py`（`test.log` / `test_report.json` / `run/t-002722/`）**21/21 PASS**：补丁链（upstream→原 compat→= fix-b 字节一致；再追加→target 字节一致；`git apply --check`、`node --check`）；打开/关闭动画与箭头；内容左右滑切页（左/右）、标题栏/标签条/纵向/<52px/input 起手不切页；trusted × 拦截 + 单次程序化关闭 + overlay 卸载；内层 `_close` 不拦；reduced 直通；有界兜底；桌面 1280 无动画；`ctx.effect` cleanup；`pageErrors=[]`。详见 `publish394/adapt/README.md`。

### 追加补丁 B — maxxing 本轮键盘 / 正文跳动 / 通知 / 分组设置 / 停止手势

- 文件：`maxxing-1.0.9-fixc-followup.patch`（18,965 B；sha256 `881953800664054a68150ed6f0f50aae9a0bc89a660f9503510fe0bba9e979e0`）；只改 `packages/dsh-mobile-maxxing/client.js`。
- 来源：`mobile-trials/maxxing-1.0.9/package`（`1.0.9-fixc.1`，client `6c06d724…`/863,629 B）相对 `mobile-trials/fix-c`（C，852,555 B）共有 46 个 hunk；按本轮范围选取 **22 个 hunk** 重建（不是整文件替换），每条对应本轮记录：
  - **键盘/短视口**：`fitFrame` 防重入守卫；`fitVisualViewport` 属性只在变化时写、`settleTranscriptRoom` 延迟测量；横屏短视口（`(orientation:landscape) and (max-height:500px)`）紧凑页头高度 0→42px；`scheduleFitVisualViewport`/`settleTranscriptRoom`/150ms；`refitAfterInput`（focusin/focusout/compositionstart/compositionend/input → 320ms 重排）及清理 `inputFitTimer`。
  - **正文跳动**：移除 `decorateRenderSkip` 调用（不再给旧行设 content-visibility 高度占位，避免延迟收缩导致锚点跳动）；移除 `installOlderLoader()` 二次点击（rc4 自带历史分页/锚定）；`settleTranscriptRoom` 与上条键盘项共同生效。
  - **通知**：`shortSessionId`（无标题时的短引用，取运行时 sessionId 前 8 字符，非硬编码 ID）；`questionNoticeTitle`/`questionPrompt`；`requestSession(sessionId, explicit)` 与 `sessionOpener(explicit)`（未知会话先 `sessions.refresh`）；当前会话不再显示冗余完成横幅（仅按 sessionId 匹配）；`decorateSessionId` 优先 `main[data-conversation-session]`；`STALL_MS` 8000→6000 及唤醒逻辑（`resync` 后 `sessions.refresh`，不模拟断网）；`notificationSessions[sessionId]` 取 question 行；`attachSessionOpener` 改为 `ctx.inject(["uiWorkspace","sessions"], …)`。
  - **分组设置（本地聊天视图）**：`chatSlots` 改为 `settings.general.group.display.item` / `interaction.item` / `settings.general.item` 三槽查找（busyEnter 优先 interaction，其余 display，回落 legacy），并对三个 slot `subscribe` 重新绑定（对应 `prefs385`：设置→移动端→其他设置→聊天视图 四行恢复可用）。
  - **停止手势**：`onTouchMove` 增加放行 `[data-composer-card] button`、`[data-rdsh-composer-root] button`、`[data-rdsh-composer-root] [class*="primary"]`（发送/停止按钮上的触摸不被手势拦截，对应 `stop389` 的手势配合）。
- **明确不含**（已从 46 hunk 中排除，并在补丁文本/新增行扫描确认）：
  - 颜色框 `colorFrame` / `COLOR_FRAME_KEY`（原 diff #9–12,#16–24,#42,#43,#45）；
  - PWA 动画偏好 `MOTION_KEY` / `pwaMotion` / `data-rdsh-pwa-motion` / `rdshPwaReveal`（#3,#4,#36）；
  - 队列 dock CSS（#14,#38）；
  - 设置通用页签隐藏/设置导航 `touch-action` CSS（#7,#8,#35）；
  - 权限/私有改动或真实 ID：新增行无 `permission*`、凭据、token、邮箱、真实 session id（`permissionPresets` / `installLocalPermissionDefault` 仅作为未修改上下文出现在所选 `ctx.inject(["uiWorkspace","sessions"], …)` hunk 邻行，未改动）。
- 基线/目标哈希：`fix-c client.js` `1ae7fe26…`（852,555 B）→ 追加后 `6a4bb7ae6833cfae…`（856,779 B）；补丁 18,965 B / sha256 `881953800664054a68150ed6f0f50aae9a0bc89a660f9503510fe0bba9e979e0`。
- 离线验证（`build_mobile_patches.py` 内）：fresh `fix-c` 副本 `git -c core.autocrlf=false apply --check` 通过 → apply 后与目标字节一致；`node --check` 通过；新增行敏感/越界关键词扫描为空（无 colorFrame/MOTION/queue/settings-tab/权限/凭据/真实 ID）；原 compat 与 `LICENSE` 未改（sha256 与旧 `SHA256SUMS` 一致）。
- 限制：maxxing 追加补丁本轮只做离线补丁/语法/范围扫描，**未启动 DSH 实测**（原 C 也无随包 JS 测试；相关改动此前分别由 `repair-1230/{prefs385,notif390,notice390-reg,jump389,stop389,ime389}` 等在隔离 DSH/合成页单独验证过；本轮没有把 22 hunk 组合后的完整 DSH 运行回归）。如需运行验证，请在一次性 0.3.0-rc.4 profile 中按上表顺序应用后执行，勿用真实 profile。

### 许可与边界

- 原 `LICENSE-adapt-MIT.txt` / `LICENSE-maxxing-MIT.txt` 保持不变；追加补丁同样按 MIT 提供，不替换上游 `LICENSE`。不包含个人配置、凭据、会话数据、日志、截图或真实 ID。
- 追加补丁不是上游已接受/已合并的改动；B/C 原 compat 与本目录不是官方发行版。不自动安装、不自动应用、不推送、不发帖。
