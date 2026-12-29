# DSH Workbench Extras

Four independent examples for DeepSeek Harness Web **0.3.0-rc.4**. Not an official distribution. No npm install, build step, provider configuration or API key required. AI-assisted implementation; review it before use. Three are client-only; `compact-workbench` also includes a small optional Web host hook for its Chinese boot surface and two startup images.

## 界面增强 · [compact-workbench](./compact-workbench)

工作区多置顶、分支创建提示、任务排序、精简目标与时间线、回到底部按钮位置与拖动、目录选择器底栏；手机页头/键盘态、额度日期筛选、编辑时隐藏 composer；宿主中文启动界面、恢复遮罩和 428×926@3x 明暗启动图。只影响当前浏览器显示，不修改任务执行或服务端排序。此子目录采用 MIT 许可。

## 侧栏固定记忆 · [sidebar-pin-memory](./sidebar-pin-memory)

保存取消固定的面板 ID。先恢复再订阅，保留暂时未加载的 ID，跳过固定的插件入口。同源标签页用 storage 事件同步，不上传数据。按浏览器存储分区及站点隔离，不按账号隔离；共用同一站点的浏览器用户会共享偏好。禁用后不再写入，清理站点存储会丢失偏好。

验收：在 Edge 取消固定一个可以恢复的面板，刷新，确认只在「更多」里可见；重新固定并刷新，确认入口恢复。相关讨论：[侧栏选择持久化](https://github.com/deepseek-ai/deepseek-harness/discussions/16282)。

## 已安装列表版本检查 · [plugin-page-updates](./plugin-page-updates)

仅在「插件 → 已安装」列表可见、数据就绪并且有查询权限时，串行调用原生版本检查。离开列表不再派发新请求，不强行中止进行中的请求。复用页面内缓存，成功 15 分钟、失败 2 分钟；手动刷新仍可使用。**不自动安装或升级**。

仅处理宿主标为 registry 且来源符合常规包规格的第三方安装，跳过 link、file、Git、官方包及 @local。查询由宿主使用其注册表配置执行；如有私有注册表，先确认其路由策略适合查询已安装包名。本插件不提供私有包识别或隔离保证。

验收：从会话打开已安装列表，不要点击详情。查看版本查询是否串行完成，离开再立即返回，核实已成功的检查没有重发。相关讨论：[插件更新](https://github.com/deepseek-ai/deepseek-harness/discussions/14522)。

## 隐藏卡顿采样浮钮 · [hide-stall-launcher](./hide-stall-launcher)

只隐藏实验性开发工具的悬浮入口，不关闭采样或清空记录。禁用该扩展即可恢复。此子目录采用 MIT 许可。

## 试用与移除 / Try locally

从源码检出本项目，在独立测试 profile 的插件管理器中以本地目录添加需要的子目录（不是仓库根目录），按需启用。四个目录可以独立使用，勿重复安装同名插件。移除时先在插件管理器停用并移除，再清理本地检出。`private: true` 防止误发 npm，不影响阅读源码。`compact-workbench` 的 `index.js` 是可选 Web 宿主半，只挂载 `tapIndex` 与两个同源精确 PNG 路由，不修改安装目录。

These examples use version-specific internal slot, store and navigation structures. They do not patch the DSH installation. Re-check compatibility before upgrading; use a disposable profile first. The sidebar example stores unpinned IDs per browser origin; the update example reuses the host's registry checks, not a separate updater.

### Offline tests

```sh
node --test hide-stall-launcher/check.test.js compact-workbench/check.test.js sidebar-pin-memory/check.test.js plugin-page-updates/check.test.js
```

These are isolated store/loader tests, not a replacement for the browser checks above.
