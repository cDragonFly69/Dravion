# 会话显示、直接处理与员工启用

日期：2026-11-07。范围：R61，E2、FE1，修订 R37 的普通发送行为。

## 1. 一句话结论

页面布局和调用逻辑已修复，新版已安装，自动化与实机交互验证通过。普通消息由收件员工在当前会话处理，员工停用后不再发起新调用。原会话和未发送草稿保留。

## 2. 做完了什么

**输入区恢复正常。** 原来的 @ 列表和输入框排在同一个纵向容器里，打开列表就会撑高输入区，底部超出窗口。现在列表向上悬浮，有独立滚动范围，输入框、附件和发送按钮保持原位。较矮窗口和浅深色都已检查。

**点名员工直接处理。** 原先聊天先让员工做只读规划，再根据回复自动派成任务；已结束项目任务的发送按钮还会直接打开新建表单。现在普通私聊、常驻群，以及项目任务中的明确 @／收件人选择，都直接由该员工处理并回到原会话。只有主动选择“作为任务”才新建任务；模型自行返回派发标记会被明确拒绝。

已结束的项目任务保留历史状态、结束时间和完成记录。活跃任务中未点名的默认负责人讨论，以及回答待处理问题、填写空目标，保留原有语义。直接处理沿用调用名额、模型时段、文件权限、项目互斥和快照；原调用未确认结束时不会重复执行。

**员工可直接启停。** 员工详情标题与会话右侧成员卡共用启用开关，修改立即保存。停用员工从 @ 候选和收件人菜单移除；旧任务快照、第二席位、候补、排队消息与最终执行入口都读取实时启用状态。已经开始的调用正常完成，之后不再发起新调用。

## 3. 没做完什么

本轮没有验证真实模型账户。直接执行、任务不重复创建和停用拦截使用隔离替身及本地 CLI 夹具；实机发送使用只返回退出码 1 的本地连接，确认错误如实显示在原会话。这不影响本次界面和调用规则的验收，也不代表供应商账户可用。

## 4. 证据

全量原生测试进程退出 0，四个目标报告 22、52、427、2 项测试通过；另有两项按原配置跳过的联调／截图夹具用例。核心测试目标耗时 31.425 秒，整个测试进程组设置 60 秒硬超时。`npm run verify` 的边界、许可、类型检查与 231 项测试通过。结论行见 [测试摘要](assets/2026-11-07-chat-controls/test-summary.txt)，具体用例与限制见 [验证记录](assets/2026-11-07-chat-controls/validation.md)。

当前 `/Applications/Dravion.app` 为 Release 1.1.0（20261107125256），与本次签名包的主程序 SHA-256 一致，严格递归签名验证退出 0。完整版本、哈希和安装复核结果见 [构建清单](assets/2026-11-07-chat-controls/build-manifest.json)。

原生窗口验证了上下键、回车只选择、Esc 关闭与鼠标选人。员工页启用后立即进入候选，成员卡停用后立即移除；重启后开关和草稿均保留。向已完成任务发送隔离消息，没有新任务表单，任务数量与原完成状态不变。具体结果见 [实机记录](assets/2026-11-07-chat-controls/live-interaction.json)。

| 实机场景 | 截图 |
| --- | --- |
| 浅色 @ 候选与固定输入区 | ![](assets/2026-11-07-chat-controls/live-light-mention.png) |
| 成员卡停用后立即移出候选 | ![](assets/2026-11-07-chat-controls/live-disabled.png) |
| 深色重启后保留停用状态与草稿 | ![](assets/2026-11-07-chat-controls/live-dark-restart.png) |
| 本地连接失败在原会话显示 | ![](assets/2026-11-07-chat-controls/live-direct-failure.png) |

下面是最终 Release 包中的真实 SwiftUI 组件配合隔离数据的离屏截图，用于补充正常／矮窗口及员工页的布局检查。鼠标和键盘结论以上面的实机记录为准。

| 场景 | 浅色 | 深色 |
| --- | --- | --- |
| @ 向上悬浮 | ![](assets/2026-11-07-chat-controls/light-mention.png) | ![](assets/2026-11-07-chat-controls/dark-mention.png) |
| 较矮窗口 | ![](assets/2026-11-07-chat-controls/light-compact.png) | ![](assets/2026-11-07-chat-controls/dark-compact.png) |
| 员工启用开关 | ![](assets/2026-11-07-chat-controls/light-employee.png) | ![](assets/2026-11-07-chat-controls/dark-employee.png) |

用户提供的 [修复前截图](assets/2026-11-07-chat-controls/before.png)、[静止浅色](assets/2026-11-07-chat-controls/light-rest.png) 与 [静止深色](assets/2026-11-07-chat-controls/dark-rest.png) 一并保留。源码和图片哈希见 [manifest](assets/2026-11-07-chat-controls/source-manifest.json)。

## 5. 怎么自己复核

需要本机完整 Xcode，测试使用临时目录与模型替身。在仓库根目录运行通用检查，原生测试与签名打包在桌面端目录执行。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
```

在已安装的新版会话里输入 @，用上下键选择、回车确认、Esc 关闭；输入框不应增高。员工页关闭某位员工后，成员卡应同步显示停用，该员工不再出现在 @ 候选里；重开应用仍应保持停用。

## 6. 参考

本项沿用已有组件和执行宿主，没有新增第三方依赖。需求见 R61，决策见 ADR-048，完成记录见 [前端阶段文档](../milestones/E-frontend-integration.md) 和 [数字员工阶段文档](../milestones/E-digital-workforce.md)。

主要源码是 `RelayMentionPicker.swift`、`RelayTeamView.swift`、`WorkforceUI/WorkbenchPeople.swift`、`RelayCore/Workforce/TaskChat.swift` 与 `WorkforceHost.swift`。所有改动保留在当前工作区，未提交、未推送，原有未提交工作保留。
