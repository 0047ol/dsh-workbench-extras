# 界面增强 · Compact Workbench

Unofficial, local plugin for DeepSeek Harness Web. Tested on 0.3.0-rc.4 in Edge. No separate server, npm dependencies, or build step. Settings UI is in Chinese.

在独立测试配置中，通过插件管理器添加本目录（不是整个仓库），启用后刷新网页，打开 **设置 → 界面增强**。`private: true` 仅用于防止意外发布到 npm。

## 近期变更（中文）

- **工作区多置顶**：工作区行上的图钉可固定多个工作区；最近置顶优先，取消后恢复原有顺序。只影响当前浏览器显示，不修改服务端顺序。
- **分支与排序**：创建分支时显示“正在创建分支…”提示，15 秒未确认时提示核对会话列表且不自动重试；任务树可切换原始/最新/完成置后排序（仅显示层）。
- **回到底部按钮**：支持左侧/居中/右侧/自定义/隐藏、拖动、尺寸、透明度和抬升；关闭拖动后仍可正常点击。
- **目录选择器底栏**：窄屏下将对话框底栏排成两行（新建/显示隐藏、取消+打开等宽右对齐），只作用于窄屏对话框底栏，不改变目录选择逻辑。
- **目标与时间线**：默认合并在输入框上沿，展开后保留原生控件；只统计当前树中的“活”叶子任务；完成后延迟隐藏，不暂停任务、不替代进度条，编辑态不折叠。
- **手机页头（配合 C 紧凑头）**：仅手机端按当前原生 28px 侧栏按钮重新计算留白；普通双行页头标题与页签对齐内容，不再使用旧 40px 悬浮按钮的 64px 留白。键盘态只保留一行页签时，header 预留 40px 实底区域、页签使用主题底色、正文滚动区从页签下方开始，并为侧栏按钮保留 64px；不套用双行负 margin。桌面及无关页面不生效。
- **额度统计弹窗（日期）**：窄屏下“范围/时间/自定义日期”分行对齐，日期输入字号与时间选项一致；仅作用于额度筛选栏。
- **编辑时隐藏输入框**：EasyRewrite 行内编辑（`data-dsh-easyrewrite="user-editing"`）且窄屏时，隐藏被编辑消息遮住的原生 composer 叠层；不修改编辑内容，不替代原生编辑框。
- **宿主文件与启动图**：`index.js`（Web 宿主半）在首屏注入中文启动卡片/恢复遮罩，并注册两个同源、需要宿主的正常认证的精确启动图路由（`/dsh-boot/splash-428x926-3x-light.png`、`...dark.png`）；不使用 Service Worker，不做站点级缓存。`boot-assets/` 中的两张 428×926@3x PNG 已列入 `files`。
- **测试**：`npm test`（或 `node --test check.test.js`）覆盖偏好迁移、任务汇总、启动 HTML 变换、主机路由注册、打包文件清单和静默扫描；测试只读本地文件，不使用网络或真实 profile。

## 工作区与隐私

偏好与工作区行标识存入同源 `localStorage`（键 `compact-workbench.v1`），同浏览器同站点共享，不写入会话、不上传到外部服务。设置只作用于本浏览器显示。使用宿主插件与少量 DOM 选择器；DSH 升级后请复测，如布局异常可禁用插件并刷新。无时间线/目标时不会生成示例数据。

## 使用与验证

- 安装：在独立测试 profile 的插件管理器添加本目录（不是仓库根），启用并刷新。
- 验证偏好：固定两个工作区、取消并确认恢复原顺序；折叠/展开运行中的任务；滚动查看回到底部按钮；关闭插件确认原生界面。
- 宿主验证：以本地 DSH Web 启动，确认首屏中文启动界面出现并在应用就绪后移除；刷新一次确认启动图路由返回 PNG（`cache-control: public, max-age=86400`，`x-content-type-options: nosniff`）；禁用插件后路由和注入消失。
- 打包检查：`npm pack --dry-run` 应包含 `index.js`、`client.js`、`boot-assets/*.png`、`locale`、`cordis.patch.yml`、`README.md`、`LICENSE`。

MIT license applies only to this directory. 相关历史反馈：[分支按钮防重复](https://github.com/deepseek-ai/deepseek-harness/discussions/9145)、[任务列表未完成优先](https://github.com/deepseek-ai/deepseek-harness/discussions/16864)、[目录选择器底栏](https://github.com/deepseek-ai/deepseek-harness/discussions/16890)、[启动体验与会话恢复](https://github.com/deepseek-ai/deepseek-harness/discussions/16891)。
