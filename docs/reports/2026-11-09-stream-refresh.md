# FE 流式输出刷新修复报告

日期：2026-11-09

范围：FE 会话显示修复，追溯 R29、R30、R55、R61。

结论：已修复并安装，输出会在当前页面持续更新。

## 1. 一句话结论

流式输出需要来回切换页面才显示的问题已修复，新版桌面端已安装并正常启动。停在会话底部时会持续跟随新内容；向上阅读历史时保持阅读位置，回到底部后恢复跟随。

## 2. 做完了什么

**消息及时出现。** 数据库里的消息和委派已经更新时，独立渲染的子视图也会收到刷新通知。数据库观察依赖统一放在宿主入口，覆盖 Bot、员工私聊、常驻群和任务会话，不再依靠切换页面触发重绘。

**长输出持续跟随。** 共用滚动组件补齐惰性列表的初始底部定位，并跟随已有消息的高度增长。六处调用方统一使用同一套自动滚动机制，解决按消息数量滚动与原生锚点互相干扰的问题。

**阅读历史保持稳定。** 内容变高不再被误判成用户向上滚动。手动离开底部后，新输出不会把阅读位置拉走；回到底部后，后续输出重新跟随。

**日常应用已更新。** 安装后主窗口正常打开，显示 0 执行、0 排队。消息、委派、任务数量与状态分布，以及本次核对的关键设置均保持一致。

## 3. 没做完什么

原生全量测试仍有 6 项超时，涉及本地 HTTP 夹具和调度状态等待，尚未定位它们在全量运行中的超时原因。包含这些用例在内的 7 项独立串行复核通过，但这不能算作全量通过；失败记录和复核命令已保存，无需你补充配置。

本轮在 macOS 27.2 验收，原生滚动锚点适用于 macOS 15 及以上。macOS 14 保留既有滚动路径，未在该系统实测；确认旧系统行为需要在对应系统复核。

界面验收使用隔离数据和本地执行器，没有调用真实模型，因此不证明外部模型服务的连通性。本轮也不扩张 FE0–FE7 的整体验收状态。

## 4. 证据

### 测试

以下均为最终源码对应的验证结果。测试数量按测试声明计，参数化用例不重复计数；测试进程组硬超时为 60 秒。

| 验证范围 | 结果 | 命令总耗时 |
| --- | --- | --- |
| 定向核心与原生滚动 | 登记 89 项，88 通过、1 原有条件跳过 | 12.653 秒 |
| 原生全量 | 登记 734 项，724 通过、6 超时失败、4 原有条件跳过 | 50.984 秒 |
| 超时用例独立串行复核 | 7 项通过 | 4.454 秒 |
| 仓库验证 | 231 项通过，边界、许可、类型检查通过 | 17.892 秒 |

四项原生滚动测试使用真实 NSHostingView／NSScrollView 与惰性列表，覆盖同一消息持续增长、首次溢出、新增回复块、阅读历史及恢复跟随。它们验证布局和滚动行为；数据库观察测试验证消息提交能使读取它的视图失效。

原生命令、逐项结果及中间失败保存在 [检查记录](assets/2026-11-09-stream-refresh/checks.json) 和 [测试摘要](assets/2026-11-09-stream-refresh/test-summary.json)。最终全量的原生界面目标 98 项通过；一次中间全量串行尝试在 60 秒被终止，未放宽时限。

### 构建与安装

最终版本为 1.1.0，构建号为 `20261109201618`，已安装至 `/Applications/Dravion.app`。签名构建用时 212.249 秒，安装后严格深度验签通过；Relay 可执行文件 SHA-256 如下。

```text
6de4d85ae79a41b5a97f9e23f0d9d3c23a372fe4becedcf905918423e0392d04
```

安装前后均为 150 条消息、41 条委派、29 项任务、7 位员工、6 个连接。Bot 设置摘要相同；关键设置原始摘要的差异仅来自工作日 Set 的编码顺序。只改变该集合的排列即可复现两次原始摘要，其他字段和有序数组保持一致。

字段范围、签名、启动与清理记录见 [安装记录](assets/2026-11-09-stream-refresh/installation.json)，集合顺序核对见 [设置验证](assets/2026-11-09-stream-refresh/settings-verification.json)。证据只保存计数与摘要，不包含用户数据库或设置正文。

### 原生窗口

最终发行包派生的浅深色隔离实例完成了 Bot、私聊和群聊检查，执行到完成期间保持同页。QA 包因独立标识重新签名，主程序各 Mach-O section 的内容均与正式包一致，详见 [包验证记录](assets/2026-11-09-stream-refresh/package.json)。

浅色 Bot 从[执行中](assets/2026-11-09-stream-refresh/delivery-light-running.png)自动显示到下图的完成结果，滚动条停在底部。

![浅色 Bot 在原页面显示完整结果](assets/2026-11-09-stream-refresh/delivery-light-completed.png)

深色群聊从[执行中](assets/2026-11-09-stream-refresh/delivery-dark-group-running.png)自动显示到完成结果，正文、变更卡和页脚均可见。

![深色群聊完成后仍跟随到底部](assets/2026-11-09-stream-refresh/delivery-dark-group-completed.png)

另保存了浅色私聊的[执行中](assets/2026-11-09-stream-refresh/delivery-light-private-running.png)与[完成](assets/2026-11-09-stream-refresh/delivery-light-private-completed.png)，以及[深色 Bot 完成](assets/2026-11-09-stream-refresh/delivery-dark-completed.png)。七张图均有同名辅助功能快照；它们来自真实窗口和隔离夹具，不是外部模型调用证据。本轮 QA 实例和临时访达窗口均已关闭。

## 6. 怎么自己复核

前置条件是 macOS 15 及以上、完整 Xcode 位于 `/Applications/Xcode.app`、Python 3、Node／npm，以及仓库已有依赖。以下脚本先构建原生测试，再执行定向测试和仓库检查，使用隔离测试数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-09-stream-refresh/reproduce.py
```

加上 `--full` 可重跑原生全量；任一失败或达到 60 秒上限时，脚本会明确退出。仓库验证也可单独执行 `npm run verify`。

在日常应用中复核时，留在 Bot、私聊或群聊底部观察一条正常请求，确认过程中无需切换页面。再向上阅读历史，确认新输出不会抢走位置；回到底部后应继续跟随。

## 7. 参考

完整用例名称、命令、失败与安装记录写在 [FE 完成记录](../milestones/E-frontend-integration.md#stream-refresh-20261109)。本轮复用既有 Observation、数据库宿主与 SwiftUI 滚动组件，没有新增第三方源码依赖。

- 需求与边界：[R29、R30、R55、R61](../requirements.md)，[ADR-036、ADR-044、ADR-051](../decisions.md)。
- 核心入口：[WorkforceHost.swift](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift)、[TaskChat.swift](../../platforms/desktop/Sources/RelayCore/Workforce/TaskChat.swift)。
- 共用滚动：[WorkbenchShared.swift](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchShared.swift)。
- 回归用例：[WorkforceTests.swift](../../platforms/desktop/Tests/RelayCoreTests/WorkforceTests.swift)、[RelayFollowBottomTests.swift](../../platforms/desktop/Tests/RelaySessionTests/RelayFollowBottomTests.swift)。
- 本轮独立差异：[11 文件补丁](assets/2026-11-09-stream-refresh/source-changes.patch)与[最终源码指纹](assets/2026-11-09-stream-refresh/source-sha256.json)。

完整运行输出保留于 `/tmp/dravion-stream-refresh-20261109/`，随临时目录清理；关键结果与七张最终截图已进入本报告的永久证据目录。

本轮未提交、未推送，保留 `desktop/scheduler-visuals` 分支原有未提交改动。
