# 活动面板右上角重叠修复

日期：2026-11-25。范围：R29／R65／R82，活动面板与会话侧栏的工具栏布局。

## 当前结论

活动面板的重叠已修复，新版已安装并运行。浅深色、最小窗口和放大显示均已通过实际签名包验收，刷新和关闭按钮各自独立、可正常点击。

## 改了什么

问题来自两个不同面板同时占用右上角：活动面板的关闭按钮旁，还叠着固定定位的全局会话侧栏按钮。旧版隔离窗口已复现，与用户截图一致。

现在活动面板与主界面共用同一份可见性判断。打开活动会收起会话侧栏，并暂时隐藏全局侧栏按钮；关闭活动后恢复入口。切换到侧边聊天时也会关闭活动，避免两份面板争用右侧空间。

活动标题行重新排布为左侧标题、右侧刷新和关闭两个按钮。点击区域均为 32×32 CSS 像素，间距 4 像素；默认透明、无边框，悬停和键盘焦点有反馈。活动读取、自动刷新、完整回执及草稿保持原有流程。

## 验证证据

验证使用实际 Electron 窗口、隔离工作区和本机模拟执行器，没有调用在线模型，也没有向用户日常会话发送消息。

| 项目 | 结果与证据 |
| --- | --- |
| 修复前复现 | 旧安装包仍存在额外侧栏按钮，断言明确失败；[结果](assets/2026-11-25-activity-toolbar/window-before-reproduced/result.json) |
| 面板回归与类型检查 | 5 个文件、51 项通过，类型检查通过；[回归](assets/2026-11-25-activity-toolbar/panel-tests.json)、[类型](assets/2026-11-25-activity-toolbar/typecheck.json) |
| 桌面构建 | 类型检查和前端、宿主构建通过；[结果](assets/2026-11-25-activity-toolbar/desktop-build/verification.json) |
| 整仓验证 | `npm run verify`：1,959 项通过、1 项跳过，33.004 秒；[结果](assets/2026-11-25-activity-toolbar/repository-final/verification.json) |
| 实际签名包窗口 | 浅深色各验证 1200px、900px、900px 原生 125% 缩放，共六组；[结果](assets/2026-11-25-activity-toolbar/window-packaged/result.json)、[几何与命中检查](assets/2026-11-25-activity-toolbar/window-packaged/activity-panel-checks.json) |

六组中两个按钮均为 32×32 CSS 像素、间距 4 像素，中心点命中对应按钮；默认背景透明、边框为零，面板无横向溢出。125% 缩放时实际内容宽度为 720 CSS 像素。手动刷新返回真实隔离活动接口的 200 响应，鼠标及 Tab、Enter 关闭均通过，关闭后草稿和侧栏入口保留。

下面是实际签名包截图的工具栏裁剪；[浅色完整窗口](assets/2026-11-25-activity-toolbar/window-packaged/activity-light-wide.png)、[深色最小窗口](assets/2026-11-25-activity-toolbar/window-packaged/activity-dark-narrow.png)和[裁剪坐标及摘要](assets/2026-11-25-activity-toolbar/screenshot-crops.json)一并保留。

![浅色活动工具栏](assets/2026-11-25-activity-toolbar/toolbar-light.png)

![深色活动工具栏](assets/2026-11-25-activity-toolbar/toolbar-dark.png)

最终签名包为 `0.1.0 / 20261125212540`，4,281 个输入在构建前后一致，[构建记录](assets/2026-11-25-activity-toolbar/package-2/build.json)保留摘要。安装到 `/Applications/Dravion.app` 后，主进程及原生宿主正常启动，没有调试参数；[安装回执](assets/2026-11-25-activity-toolbar/installation.json)为 `passed / verified`，388 条消息、174 项分工及配置、知识、附件摘要全部保持。

首次整仓检查与桌面构建并行时，两个已有账户测试的轮询超过等待时限；未修改这些业务代码或测试阈值。两个文件单独运行 37 项通过，停止并行构建后完整整仓复验通过；[首次结果](assets/2026-11-25-activity-toolbar/repository/verification.json)与[单独复验](assets/2026-11-25-activity-toolbar/account-timing-isolated.json)保留。

验收脚本初次假设侧栏一定关闭、窗口能缩至 760px，实际宿主最小宽度是 900px；已按真实状态和窗口约束修正。首次定向账户复验的工作目录不符，也保留失败回执；没有为这些脚本问题修改产品边界。所有窗口轮次均记录清理结果，失败记录未覆盖。

首次打包期间，另一任务修改了 `smoke-claude-chat.mjs` 验收脚本，构建输入一致性检查拒绝该包，未安装。该次[拒绝记录](assets/2026-11-25-activity-toolbar/package/rejection.json)保留了前后摘要；本次界面源码没有变化，随后按当前源码重新打包。

## 自己复核

打开聊天标题菜单中的“活动”，右上角应只有刷新与关闭两个图标。刷新应保持活动列表，关闭后会话侧栏入口恢复；可在浅深色和放大显示下重复。

已有依赖的本机仓库可用下列命令启动独立测试窗口；它使用临时数据，结束后自动清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion DRAVION_SMOKE_OUTPUT=.build/activity-toolbar-recheck node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --activity-panel
```

## 参考

实现位于 `third_party/openmausbot-ui/src/components/ActivityPanel.tsx`、`src/lib/chat-panel-selection.ts` 与 `apps/desktop-client/renderer/DravionExtension.tsx`。复用现有 App、活动接口、菜单和生命周期验收脚本；上游改动登记于原补丁说明与摘要清单，未引入依赖。

本次未创建分支、提交或推送，保留原有工作区改动；[U 阶段完成记录](../milestones/U-universal-desktop.md#activity-toolbar-20261125)保留交付口径。
