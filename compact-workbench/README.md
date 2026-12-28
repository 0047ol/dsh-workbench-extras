# 界面增强 · Compact Workbench

Unofficial, client-only plugin for DeepSeek Harness Web. Tested on 0.3.0-rc.4 in Edge. No separate server, npm dependencies, or build step. Settings UI is in Chinese.

在独立测试配置中，通过插件管理器添加本目录（不是整个仓库），启用后刷新网页，打开 **设置 → 界面增强**。`private: true` 仅用于防止意外发布到 npm。

* 工作区：工作区行上的图钉按最近置顶优先排列，取消后按原有顺序显示。仅改变视觉顺序，不改服务端排序；键盘导航和拖动仍按宿主顺序。
* 目标与时间线：默认合并在输入框上沿，展开后使用原生控件。只统计当前树的非退役叶子项，完成数不是进度权重。时间线完成后延迟隐藏，重新进入已完成的会话不重新计时。隐藏不暂停任务，编辑及错误提示保留原生界面。
* 回到底部：可选择位置、拖动、调整直径和透明度。关闭拖动后，仍可正常点击。

偏好与工作区行标识存入同源 `localStorage`，同浏览器、同站点的用户共享，不写入会话或上传到外部服务。使用宿主插槽和部分 DOM 选择器，升级后请复测；若布局异常可先禁用并刷新。无时间线或目标时不会生成示例数据。

Run `npm test` in this directory. For browser checks, pin two workspaces, unpin both and verify the original order; expand and fold a running task; scroll up and test the jump button. Verify the original UI after disabling. MIT license applies only to this directory.
