# 客户端响应速度与右侧消息导航

日期：2026-11-25。范围：R29／R82／R96，桌面阶段 U 的读取、会话切换和消息导航。

## 一句话结论

优化版已安装并重新打开，主要卡顿来源已修复，消息导航已移到聊天区右侧并去掉底色框。原思考等级滑条和工作状态保留，聊天、配置、知识库与附件校验一致。

## 做完了什么

**点击与持续输出。** 后台不再每次刷新都解析全部执行历史，而是分页处理新增事件；进度、文件变更和图片共用一份可失效的投影。没有变化的快照不再触发重复广播，切换会话首次挂载最近 40 条消息，向上浏览与搜索仍可访问完整历史。

真实工作区的历史事件在最初排查时约 452 MB，原来每份快照重复遍历并解析；用户继续使用后，[体量记录](assets/2026-11-25-desktop-responsiveness/event-volume.json)为 530.54 MB。相同 370 条快照消息的只读对照中，首次读取从 3,550 毫秒降至 1,510 毫秒，重复读取从 3,018–3,112 毫秒降至 46–48 毫秒。371 条消息的最终复测为首次 1,964 毫秒、重复 45–48 毫秒。

隔离浏览器使用 3,000 张知识卡、39 个频道、494 条消息和持续追加的进度事件。两组都使用优化后的宿主，单独比较前端挂载量：会话切换中位耗时由 89.9 毫秒降至 57.0 毫秒，持续输出时由 89.8 毫秒降至 55.4 毫秒。这些是本机采样，不能视为所有机器、所有操作的保证。

**右侧透明导航。** 刻度放在聊天区右边，轨道、当前刻度、悬停与筛选按钮均无底色框；消息留出空间，预览朝左展开。原思考等级粗蓝滑条、单输入框、空闲状态、运行转圈及账号规则继续保留。

## 验证边界

本轮已完成代码、验收与正式安装。性能数字覆盖本机真实数据投影和隔离点击场景，不能代表外部模型的回复速度，也没有证明每个页面都不存在卡顿；冷启动时仍需首次读取历史。

## 证据

性能证据分为真实数据只读投影和合成浏览器交互，不能互相替代。测试没有请求真实模型，没有复制用户数据库或聊天正文到报告。

| 测量 | 证据 | 范围 |
| --- | --- | --- |
| 真实工作区读取对照 | [汇总](assets/2026-11-25-desktop-responsiveness/performance-comparison.json)、[优化前](assets/2026-11-25-desktop-responsiveness/read-before.json)、[优化后](assets/2026-11-25-desktop-responsiveness/read-after.json)、[最终复测](assets/2026-11-25-desktop-responsiveness/read-final.json) | SQLite 与宿主投影，不含原生 IPC、启动及窗口点击 |
| 前端交互对照 | [120 条初始窗口](assets/2026-11-25-desktop-responsiveness/browser-before/checks.json)、[40 条初始窗口](assets/2026-11-25-desktop-responsiveness/browser-after/checks.json) | 两组均为新宿主，合成数据；分别记录 6 次普通切换和 8 次持续输出切换 |
| 宿主回归 | [日志](assets/2026-11-25-desktop-responsiveness/host-tests.log) | 162 项通过；增量、回滚、外部提交、读取失败重试、当前终态、图片与文件及广播恢复 |
| 数据库分页 | [日志](assets/2026-11-25-desktop-responsiveness/database-tests.log) | 13 项通过；游标、上限与原调用兼容 |
| 最终前端回归 | [回执](assets/2026-11-25-desktop-responsiveness/frontend-verification.json)、[日志](assets/2026-11-25-desktop-responsiveness/frontend-tests.log) | 650 项通过；包含消息导航、窗口、搜索、前插、草稿、员工会话与过程展示；桌面类型检查通过 |
| 导航浏览器 | [检查](assets/2026-11-25-desktop-responsiveness/navigation-right-anchor/checks.json)、[清理](assets/2026-11-25-desktop-responsiveness/navigation-right-anchor/cleanup.json) | 12 组检查、127 次隔离回复；历史跳转、书签、键盘、群聊、浅深色与窄窗 |
| 整仓验证 | [回执](assets/2026-11-25-desktop-responsiveness/repository-verify.json)、[日志](assets/2026-11-25-desktop-responsiveness/repository-verify.log) | 边界、许可、架构、类型与测试；1,897 项通过，10 项跳过 |

开发版对照采样中，40 条窗口一组未观察到长任务，120 条窗口一组有 4 次。最终包内前端复测观察到 2 次 50 毫秒长任务，因此不宣称完全消除了卡顿；普通和持续输出切换中位耗时分别为 57.0 和 55.9 毫秒，最大值为 110.1 和 75.5 毫秒。见[包内性能记录](assets/2026-11-25-desktop-responsiveness/packaged-performance/checks.json)。

12 次只读请求没有触发额外快照刷新，未捕获页面异常或外部请求。`unchangedDiffMilliseconds` 包含同一对象直接返回的快捷路径，不作为端到端性能指标。

宿主测试保留已有的 `MaxListenersExceededWarning`，本轮没有以提高监听上限或静默捕获消除警告。首次受限环境测试因本地端口权限失败，使用正常权限重跑后通过。

整仓验证运行在最终预览锚定修复前；该界面修复后重新执行 650 项前端回归、桌面类型检查、许可和架构检查。上述测试有覆盖重叠，不相加当作独立用例总数。

最终签名包为 `0.1.0 / 20261125160913`，4,250 个构建输入前后一致，严格签名通过。包内工作区、输入控件、长任务和员工会话均通过；最后一组明确检查空闲只显示状态、行尾转圈和头像光环。见[构建](assets/2026-11-25-desktop-responsiveness/package/build.json)、[四组包内验收](assets/2026-11-25-desktop-responsiveness/package-gates.json)与[员工会话](assets/2026-11-25-desktop-responsiveness/packaged-employee-conversations/result.json)。

从该包提取的前端另通过全部 12 组导航检查及性能复测，宿主使用同一构建输入中的源码。这两项是包内前端加本地 HTTP 的浏览器验证，不替代上述真实 Electron 与 Swift 宿主验收。见[回执](assets/2026-11-25-desktop-responsiveness/packaged-renderer-gates.json)、[导航结果](assets/2026-11-25-desktop-responsiveness/packaged-navigation/checks.json)。

正式应用已从 `20261125145927` 更新为 `20261125160913`，应用及原生宿主正常运行，没有调试或 fixture 参数。安装前等待真实任务结束，安装前后数据摘要全部一致；旧应用保留在废纸篓中的本轮专用备份目录，没有清空废纸篓。见[安装回执](assets/2026-11-25-desktop-responsiveness/installation.json)。安装后实际窗口也已核对，右侧导航没有底色框，员工空闲行仅显示“空闲”。

[独立复核](assets/2026-11-25-desktop-responsiveness/installation-verification.json)确认安装版摘要、严格签名、构建输入与数据保留一致，本轮调试应用和浏览器均已关闭，临时解压目录已删除。

以下为隔离浏览器截图，正文是合成验收材料。浅色展示右侧透明刻度与向左展开的预览；深色窄窗保持相同交互。

![浅色右侧导航](assets/2026-11-25-desktop-responsiveness/navigation-right-anchor/navigation-light-1280.png)

![深色窄窗](assets/2026-11-25-desktop-responsiveness/navigation-right-anchor/navigation-dark-800.png)

## 怎么自己复核

安装完成后，打开较长会话并连续切换员工，再在持续输出时切换回来；点击右侧刻度应跳到对应提问。切换浅深色和缩窄窗口，刻度后面应保持透明，预览位于刻度左侧。

开发环境需要仓库依赖、Node 22 以上版本及 Chrome；先构建前端。下面两项浏览器验收使用临时工作区，并在结束时关闭本次浏览器和测试服务。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:ui -w @dravion/desktop-client
DRAVION_SMOKE_OUTPUT=/tmp/dravion-performance-review node --import tsx apps/desktop-client/scripts/smoke-desktop-performance.ts
DRAVION_SMOKE_OUTPUT=/tmp/dravion-navigation-review node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

## 参考

实现复用现有消息窗口、宿主事件流及数据库权威，未添加运行依赖。见[来源登记](../source-provenance.md)、[阶段记录](../milestones/U-universal-desktop.md)、[增量投影](../../apps/desktop-client/host/workspace-event-projection.ts)和[消息导航](../../apps/desktop-client/renderer/message-navigation.tsx)。本轮保留已有未提交改动，不提交或推送。
