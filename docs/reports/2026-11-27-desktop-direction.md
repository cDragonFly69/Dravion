# Orca、T3 Code 与 Dravion 桌面路线评审

新版桌面以 Orca 承载项目和员工，以 T3 Code 编码会话组件承载聊天细节，Dravion 提供员工、账号、派工与执行回执。本次交付是开发路线和可评审的保留清单。现有安装版仍是产品行为的对照基线。

## 已交付

[保留清单](../design/2026-11-27-desktop-retention.md)列出了日常工作窗口和六组专项能力，区分沿用的操作、建议替换的界面以及已有验收范围。[实施路线](../milestones/OT-desktop.md)明确两份上游源码各改哪里，给出了从原版基线到旧数据切换的六个阶段。项目首页、需求、ADR、架构、开发准则与阶段索引都指向这条路线。

## 当前边界

三套代码已做静态核对。新版窗口、执行器联调和数据副本演练属于后续实现；已有截图来自旧版安装包。上游目录使用本地官方源码快照，复核源码需保有相应目录及提交版本。

## 核对证据

[源码核对记录](assets/2026-11-27-desktop-direction/source-map.md)列出每套系统的实际入口。旧版[员工分工窗口](assets/2026-11-26-live-delegation/installed/project-team-employee-progress.png)和[文件工作区窗口](assets/2026-11-26-workspace-files/installed/workspace-files-light.png)分别作为协作与导航的视觉基线。

## 用户确认的界面取舍

新版打开时优先展示 Orca 的项目与工作树。Dravion 的模型与账号选择器、聊天输入区尽量保留现版外观；以旧版截图和同尺寸真实窗口验收。三份新增主文档的 48 个本地链接均已核对，源码记录中的文件均存在，git diff --check 通过。

## 复核方式

在仓库根目录可用以下命令检查源码中各自的归属与发送入口。阶段的运行验收另见 [OT 完成记录](../milestones/OT-desktop.md#完成记录)。

```sh
rg -n 'projectsFirst|projectsCollapsed' platforms/orca/src/renderer/src/components/sidebar/SidebarBotsSplit.tsx
rg -n 'startTurn' platforms/t3code/apps/web/src/components/chat/useComposerSend.ts
rg -n 'message.send|sendID: p.sendId' apps/desktop-client/host/server.ts
```
