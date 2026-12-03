# 三套源码核对记录

2026-11-27 静态核对。路径相对仓库根目录，源码基线在 docs/source-provenance.md。右栏列的是实施时需要区分的两种状态。

| 源文件 | 核对到的边界 |
| --- | --- |
| `platforms/orca/src/renderer/src/components/sidebar/SidebarBotsSplit.tsx` | projectsFirst 与 projectsCollapsed 控制项目顺序和折叠，员工和项目可以共用侧栏 |
| `platforms/orca/src/renderer/src/components/native-chat/session/structured/delivery/structured-agent-session-send-runtime.ts` | 原生会话有自己的发送状态，接入 Dravion 发送时需指定唯一目的地 |
| `platforms/orca/src/main/native-chat/agent-session-journal/journal-sql-message-commit.ts` | 原生消息日志与桌面布局恢复各有持久化边界 |
| `platforms/t3code/apps/web/src/components/chat/ComposerSurface.tsx` | 可先复用输入区容器并传入内容与回调 |
| `platforms/t3code/apps/web/src/components/chat/TimelinePendingApprovalRow.tsx` | 审批行需要对接现有审批回调 |
| `platforms/t3code/apps/server/src/orchestration-v2/ProviderRuntimeRecoveryService.ts` | 上游服务有自己的执行恢复逻辑 |
| `apps/desktop-client/host/server.ts` | message.send 接受 sendID、channelID；历史投影检查会话归属 |
| `apps/desktop-client/host/workspace-admission.ts` | freeze、admit 冻结并检查执行条件 |
| `apps/desktop-client/host/workspace-runs.ts` | 对未知执行保留保护，确认结束前需校验尝试身份 |
| `packages/workspace-core/src/authority.ts` | 工作区写入权威和迁移边界 |
