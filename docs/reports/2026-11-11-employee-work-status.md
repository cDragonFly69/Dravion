# R82 员工工作状态与立即工作修复报告

日期：2026-11-11
范围：R82 统一桌面客户端的员工头像详情、工作时间、立即工作与安装验收
结论：所有员工头像都能打开工作状态详情，立即工作和独立时间弹窗已接通原生调度，最新版已安装并打开。

## 1. 一句话结论

现在点击任意员工头像都会打开该员工的详情，不再出现“接单”说法。详情可以查看真实工作状态、暂停或恢复工作、对当前排队工作点“立即工作”，并通过居中弹窗卡片设置时区、星期和起止时间。

最新版已经安装在 `/Applications/Dravion.app` 并保持在 DeepSeek 成功回复处。之前无法开始有两个原因：周一至周五 09:00–18:00 的员工作息，以及配置里残留了连接不支持的 `high` 思考等级。两处都已处理，原排队消息已经通过真实 DeepSeek Harness 调用收到正文。

## 2. 做完了什么

**所有员工的头像都是独立入口。** 头像按钮只打开对应员工详情，不误触发整行聊天切换。详情统一使用“工作状态”，并显示可以工作、当前休息、工作中、已暂停、已停用或等待中，以及真实的排队原因。落点在 `third_party/openmausbot-ui/src/components/Sidebar.tsx` 与 `apps/desktop-client/renderer/DravionEmployeeDetails.tsx`。

**立即工作进入真实原生队列。** 按钮只对这位员工当前已经排队的私聊、Bot 或任务会话做一次性工作时段放行，不会永久修改排班。停用、暂停、模型时段、连接并发、项目锁和未确认调用保护仍然有效。落点在 `platforms/desktop/Sources/RelayCore/Workforce/ConversationQueue.swift` 与 `apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift`。

**DeepSeek 的旧配置和真实链路已经检查。** 连接检测本来正常，但员工配置仍保存 `effort=high`，而该连接没有可验证的思考等级。现在通过应用自身的受限本地命令显式改为 `default`，工作时间和模型没有变化。随后点击“立即工作”，原排队消息 `asg-18b11c4d-5eb` 完成，员工正文写入同一 DeepSeek 会话。

**时间设置改为独立弹窗卡片。** 时区、星期、开始和结束时间都在卡片里编辑；打开后焦点进入时区，Esc、取消、关闭和点击背景都能退出，并把焦点还给“设置时间”。浅色、深色和窄窗口共用现有主题。落点在 `apps/desktop-client/renderer/DravionEmployeeDetails.tsx` 与 `apps/desktop-client/renderer/styles.css`。

**React 与 Swift 的边界已经按真实职责保留。** React 负责所有可见界面，包括头像入口、员工详情、工作状态和时间弹窗。Swift 不是另一个 React 前端，而是 macOS 本地执行与状态权威，负责 SQLite 单写者持久化、调度器、项目锁、CLI 和 WorkBuddy 进程、Keychain、PTY、系统权限及进程生命周期。React 通过受限本地命令请求 Swift 执行，不能为了“都用 React”而伪造工作已经启动。

## 3. 没做完什么

**Windows 实机没有验证。** 本轮修改的是共用 React 界面和 macOS Swift 宿主，Windows Portable Runtime 没有在 Windows 机器上运行。需要一台能启动 Windows 客户端的机器，才能确认同一界面在该平台的实机交互。

**Mac 包仍未公证。** 当前包使用 Apple Development 签名并通过严格校验，可以本机安装；跨机器正式分发前仍需要 Developer ID 签名和公证。

**之后的 DeepSeek 新消息仍遵守工作时间。** 本次“立即工作”只放行了原有的一条排队消息，没有把周一至周五 09:00–18:00 永久放宽。若要在任何时间都自动开始，仍需用户明确修改工作时间。

## 4. 证据

### 测试

仓库总验证为 45 个测试文件、542 项测试通过。桌面前端类型检查通过，16 个文件、294 项测试通过。原生测试共 908 项通过，另有 45 项桌面原生命令测试通过，包含 `work.startNow` 的真实入队转发。最终 release 包的专项回归通过 10 项检查，并逐一打开 fixture 中每位员工头像。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify

cd apps/desktop-client
npm run typecheck
npm test

cd ../../platforms/desktop
python3 Scripts/test.py
```

完整的命令与结果摘要见 [validation.md](assets/2026-11-11-employee-work-status/validation.md)，最终包检查见 [result.json](assets/2026-11-11-employee-work-status/packaged-regression/result.json)。DeepSeek 真实调用结果见 [deepseek-live-flow.json](assets/2026-11-11-employee-work-status/deepseek-live-flow.json)。

### 构建

最终安装包为 `0.1.0 / 20261111221124`，arm64，签名严格校验通过。旧安装包已移入 `/Users/dragonfly/.Trash/Dravion-employee-work-status-install-20261111221124`，可恢复。安装前 Workforce 数据库 `quick_check=ok`，没有 running 或 unconfirmed 调用。

| 内容 | 最终值 |
| --- | --- |
| app.asar SHA-256 | `1f25ed327e73ffe940eb5056172e46bf5af6adb5bf8d4cd986c9a260fdc614e2` |
| 原生宿主 SHA-256 | `4bcce2491690830143f843d332657d587ba81e0a443c17ac653d3252b7632c0c` |
| 安装位置 | `/Applications/Dravion.app` |
| 代码签名 | `codesign --verify --deep --strict` 通过 |

机器可读信息见 [package-metadata.json](assets/2026-11-11-employee-work-status/package-metadata.json)与 [installed-app.json](assets/2026-11-11-employee-work-status/installed-app.json)。

### 截图

以下浅色、深色和弹窗截图来自最终 release 包的隔离回归，使用 fixture 数据，证明布局和交互，不证明真实模型调用。

![浅色员工工作状态](assets/2026-11-11-employee-work-status/packaged-regression/employee-work-status-light.png)

![深色员工工作状态](assets/2026-11-11-employee-work-status/packaged-regression/employee-work-status-dark.png)

![浅色工作时间弹窗](assets/2026-11-11-employee-work-status/packaged-regression/employee-hours-modal-light.png)

![深色工作时间弹窗](assets/2026-11-11-employee-work-status/packaged-regression/employee-hours-modal-dark.png)

安装版真实用户数据截图显示 DeepSeek 的工作状态和完整作息；成功截图显示原排队消息已在同一会话收到员工正文。

![安装版 DeepSeek 工作状态](assets/2026-11-11-employee-work-status/installed-deepseek-work-status.jpg)

![安装版 DeepSeek 成功回复](assets/2026-11-11-employee-work-status/installed-deepseek-success.png)

## 5. 怎么自己复核

打开 Dravion 后，点击任意员工头像。右侧详情应出现“工作状态”，并且看不到“接单”。点击“设置时间”会打开居中卡片；按 Esc 后卡片消失，焦点回到“设置时间”。

DeepSeek 当前在工作时间外。本次验证已经用它原有的一条排队消息完成真实回复；“立即工作”只处理当时队列，不会把周一至周五 09:00–18:00 永久改成全天。若要永久调整，使用“设置时间”后保存。

## 6. 参考

- 阶段文档与完整完成记录：`docs/milestones/U-universal-desktop.md` 第 20 节
- 呈现规范：`docs/reporting.md`
- 需求：R82
- 员工详情：`apps/desktop-client/renderer/DravionEmployeeDetails.tsx`
- 原生队列：`platforms/desktop/Sources/RelayCore/Workforce/ConversationQueue.swift`

---

最新版由 `desktop/scheduler-visuals` 分支的工作区构建，没有提交、切分支、创建 worktree、推送或部署。应用当前保持打开在 DeepSeek 员工详情页。本轮构建目录已移入 `/Users/dragonfly/.Trash/Dravion-employee-work-status-build-artifacts-20261111-2218`，可恢复；安装应用和仓库证据未清理。
