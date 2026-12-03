# 新会话按时段问候

日期：2026-11-26。范围：R18／R28／R29／R82／R96，新会话欢迎页修订。

## 1. 当前结论

新 Bot 会话已经显示参考 Claude 排版的时段欢迎页，深夜显示“夜猫子”，白天按当前时段问候。功能已安装到正式客户端，发送首条消息后恢复正常聊天。

## 2. 做完了什么

打开空白的新会话，会显示当前 Bot 头像和衬线问候标题，下面是原输入框与五个轻量话题按钮。私人 Bot、Claude、Codex 等员工共用这一展示；姓名来自已有个人资料，没有姓名时只显示问候。

问候按设备本地时间生成，上午会显示当天的星期。页面停留跨时段时最多 30 秒更新，窗口从休眠或隐藏恢复后刷新；无需调用模型，也不消耗 Token。

| 本地时段 | 有姓名时的示例 |
| --- | --- |
| 00:00–04:59、22:00–23:59 | 夜猫子，dragonFly |
| 05:00–08:59 | 早上好，dragonFly |
| 09:00–11:59 | 周四快乐，dragonFly |
| 12:00–13:59 | 午间好，dragonFly |
| 14:00–17:59 | 下午好，dragonFly |
| 18:00–21:59 | 晚上好，dragonFly |

“写作、学习、编程、日常生活、找点灵感”只把话题追加到当前草稿并聚焦输入框，仍由用户决定何时发送。已有草稿、附件和各 Bot 的会话归属保持原逻辑；首条消息发出后欢迎页消失，恢复原聊天排版。

欢迎页只用于已加载、可写、没有消息且未运行的完整会话。加载历史、切换中的会话、只读会话和侧边嵌入聊天不进入此布局。没有插入欢迎消息或复制第二个输入框。

## 3. 证据

专项 3 文件 45 项通过，覆盖 14 个时段边界、星期和姓名、跨时段与唤醒、定时器卸载、话题草稿与发送隔离。完整聊天界面回归 49 文件 802 项通过。见[专项结果](assets/2026-11-26-conversation-welcome/unit/result.json)、[专项输出](assets/2026-11-26-conversation-welcome/unit/test.log)及[完整回归](assets/2026-11-26-conversation-welcome/ui-regression/result.json)。

桌面类型检查 2.538 秒、生产构建 19.777 秒通过，见[构建回执](assets/2026-11-26-conversation-welcome/build/verification.json)。每个测试进程组保留 60 秒硬上限。

整库使用既有分组入口执行与 npm run verify 相同的检查，边界、许可、架构、测试环境、清理和类型检查均通过。两组测试共 2,006 项通过、1 项按原配置跳过，分别耗时 20.155 秒和 35.711 秒，见[整库回执](assets/2026-11-26-conversation-welcome/repository/verification.json)。

实际 Electron 窗口验证七个代表时刻、浅深色、1280／980／760px 宽度及 540px 矮窗，确认标题与输入框相邻且无横向溢出。切换 Bot 恢复独立草稿，点击话题不发送，发送后收到合成执行器回复并恢复聊天布局。见[窗口结果](assets/2026-11-26-conversation-welcome/window-r2/result.json)、[布局测量](assets/2026-11-26-conversation-welcome/window-r2/welcome-geometry.json)与[资源清理](assets/2026-11-26-conversation-welcome/window-r2/fixture-cleanup.json)。

下面截图来自正式安装版的隔离工作区，使用合成昵称和执行器。它们证明本轮排版与交互，不代表真实模型调用或账号验证。

![白天欢迎页](assets/2026-11-26-conversation-welcome/installed/welcome-day-light.png)

![深夜欢迎页](assets/2026-11-26-conversation-welcome/installed/welcome-night-dark.png)

首次窗口验收遗漏账号菜单中的“设置”导航，直接查找主题按钮而超时；补齐导航步骤后通过，没有修改产品主题行为。原[失败诊断](assets/2026-11-26-conversation-welcome/window/failure-diagnostics.json)与[清理记录](assets/2026-11-26-conversation-welcome/window/fixture-cleanup.json)保留。

候选签名包版本为 20261126105443，复用共享工作区的[构建回执](assets/2026-11-26-model-catalog-tabs/package/build.json)。4,346 个输入在构建前后保持一致，本轮欢迎页代码与测试均在其中。[包内专项](assets/2026-11-26-conversation-welcome/packaged-r2/result.json)和[包身份核对](assets/2026-11-26-conversation-welcome/packaged-r2/bundle-verification.json)通过，耗时 11.176 秒。

首次包内验收完成页面检查后，测试应用未在既定 5 秒内正常退出，清理器使用 SIGKILL；业务数据与临时目录均已移除。未确定这次退出延迟的原因，原[失败回执](assets/2026-11-26-conversation-welcome/packaged/bundle-verification.json)、[输出](assets/2026-11-26-conversation-welcome/packaged/test.log)及[清理记录](assets/2026-11-26-conversation-welcome/packaged/fixture-cleanup.json)保留。同一包随后完整复验通过，未修改代码、退出断言或超时上限。

正式客户端现为 20261126105443，共享[安装记录](assets/2026-11-26-model-catalog-tabs/installation.json)为 passed／verified，消息、配置、分工、知识、附件与数据库检查保持一致，旧应用保留为备份。[安装版专项](assets/2026-11-26-conversation-welcome/installed/result.json)完整通过（12.252 秒），[身份记录](assets/2026-11-26-conversation-welcome/installed/bundle-verification.json)确认验收前后应用内容一致。源码、严格签名、资源清理与报告链接见[交付复核](assets/2026-11-26-conversation-welcome/delivery-review.json)。

## 4. 自行复核

在任意 Bot 顶部点击加号新建会话，应显示与本地时间对应的问候。点“编程”后只填草稿；切换到另一个 Bot 再切回，草稿应仍在。发送后问候与话题按钮消失，消息进入原聊天。

本机已有 Node 依赖和原生宿主时，可运行以下隔离窗口验收。脚本自动设置测试时钟和合成昵称，所有数据与真实账号分离，并在结束时清理；不会修改系统时间。

```sh
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-welcome-review \
node apps/desktop-client/scripts/smoke-electron.mjs --conversation-welcome
```

## 5. 参考

需求见[时段欢迎页约定](../requirements.md#conversation-welcome-20261126)，阶段原始记录见[U 完成记录](../milestones/U-universal-desktop.md#conversation-welcome-20261126)。实现为 `apps/desktop-client/renderer/conversation-greeting.ts`、`conversation-welcome.tsx` 和 `conversation-welcome.css`；`third_party/openmausbot-ui/src/components/ChatView.tsx` 只负责入口接线。姓名、时钟、头像与草稿均复用既有组件，来源登记见[源码复用记录](../source-provenance.md)。
