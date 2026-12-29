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
