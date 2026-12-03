# CodexHost 源码走读

2026-11-27，Dravion R97 桌面研究，涉及 OT2 单会话与 OT3 员工协作。

## 结论

CodexHost 让同一个 Codex Desktop 窗口操作多个独立的编程 Agent。它把每条会话交给对应的执行器，再把执行器报告的消息、文件变更、提问和审批转换成桌面认识的事件。对 Dravion 最有参考价值的是这套转换，以及委派后如何找到原会话、区分通知和工作结果。

## 一条消息经过哪些代码

**在桌面选择 Agent。** Rust 启动器发现官方客户端并启动桌面控制器。渲染扩展提供 Agent 选择等交互，CLI shim 识别需要交给 Host 的 app-server 启动。官方的辅助进程和管理子命令有自己的路由规则。这个桌面扩展依赖官方客户端的运行时接口，Orca 自己已有窗口和输入框。[启动器](../../platforms/codex-host/crates/launcher/src/main.rs) · [shim 分流](../../platforms/codex-host/crates/shim/src/lib.rs) · [渲染控制](../../platforms/codex-host/packages/desktop-control/src/renderer-control-session.ts)

**创建会话。** TypeScript 层收到 `thread/start` 后解析目标 Harness，即实际执行请求的 Agent。选择外部 Harness 时调用 `startExternalThread`，Codex 原生请求有官方 app-server 的转发路径。后续打开历史或 Fork 时先按 Thread ID 查归属。映射库保存宿主 Thread、原生 Session 和 Turn 的对应关系，并检查同一个原生 Session 是否已绑定。[请求路由](../../platforms/codex-host/packages/host-runtime/src/desktop-thread-routing.ts) · [路由装配](../../platforms/codex-host/packages/host-runtime/src/app-server-host.ts) · [映射存储](../../platforms/codex-host/packages/mapping-store/src/mapping-store.ts)

**显示改动和审批。** Claude Code 适配器通过 Agent SDK 接收工具许可回调，Pi 适配器管理独立的 RPC 子进程。两者通过公共会话接口报告自己的能力和事件。以文件修改为例，协议层会发出 `item/fileChange/patchUpdated` 更新这一项，再用 `turn/diff/updated` 更新整轮差异。界面因此可以分别展示某次编辑和整轮审阅。[Claude 传输](../../platforms/codex-host/packages/adapters/claude-code/src/sdk-transport.ts) · [Pi RPC](../../platforms/codex-host/packages/adapters/pi/src/pi-rpc-session.ts) · [公共接口](../../platforms/codex-host/packages/harness-adapter/src/text-session.ts) · [差异投影](../../platforms/codex-host/packages/protocol-core/src/codex-ui-projector.ts)

当前发布清单有 20 个插件条目，其中 19 个用于接入 Agent，另有一个专门读取 Codex 用量。列表表示打包范围，实际可用性由本机安装、插件加载和适配器检查决定。DeepSeek 就有专门的版本探测及 V4 会话格式校验，Dravion 已登记的 DSH 版本高于其最低版本；两套程序一起运行的兼容性仍需实测。[发布清单](../../platforms/codex-host/scripts/release/harness-plugins.json) · [加载器](../../platforms/codex-host/packages/host-runtime/src/harness-plugin-loader.ts) · [DeepSeek 版本探测](../../platforms/codex-host/packages/adapters/deepseek-harness/src/generation-selector.ts) · [格式基线](../../platforms/codex-host/packages/adapters/deepseek-harness/src/profiles/v4.ts)

## 一次委派怎样回来

假设在当前会话里请 Claude Code 审查改动。本机外部 Agent 路径先确定父会话、工作目录和目标配置，按请求 ID 检查重复，再建立子 Thread、写入父子记录、打开原生 Session 并启动第一轮。相同请求 ID 搭配不同任务配置会被拒绝。省略请求 ID 时，实现只在 30 秒窗口内按父会话、目标和任务摘要查重。这两种情况对断线后的重试有实际区别。[委派创建](../../platforms/codex-host/packages/host-runtime/src/harness-delegation-coordinator.ts)

**启动任务和订阅通知是两次操作。** 启用 `watch` 后，Host 在任务成功启动后登记观察。如果登记失败，响应会保留已启动任务的身份，并附上 `notRegistered` 原因。通知包含子会话链接、状态和可选说明，父会话再读取子会话获得结果正文。该版本的跨主机委派入口明确拒绝跨主机 watch。[启动与登记](../../platforms/codex-host/packages/host-runtime/src/delegation-control-server.ts) · [通知格式](../../platforms/codex-host/packages/shared-contracts/src/thread-watch-notice.ts)

**重启可能重复送达一条通知。** 每个 watch 单独存盘。进程退出后，另一个进程能接管记录；若通知已开始发送、但送达结果还没写盘，恢复逻辑会再次尝试投递。因此 Dravion 可以用通知唤醒负责人，业务结算仍需按任务和回执标识查重。[恢复逻辑](../../platforms/codex-host/packages/host-runtime/src/delegation-watch.ts) · [持久化与接管](../../platforms/codex-host/packages/host-runtime/src/delegation-watch-store.ts)

## 和 Dravion 的关系

OT2 可以参考 CodexHost 如何将一次文件修改、一次工具审批和一轮任务结果表达为不同事件，由 T3 时间线展示，发送和取消仍走现有 Workspace 接口。Web 侧也有直接可读的例子：它通过共享 Host 通道请求会话快照、订阅变化并回答提问，桌面和浏览器可以看到同一次执行。[Web 客户端](../../platforms/codex-host/packages/web-server/src/ch-host-client.ts) · [Dravion 发送入口](../../apps/desktop-client/host/server.ts) · [OT 接入约定](../milestones/OT-desktop.md)

OT3 可以参考父子会话链接和通知恢复。CodexHost 的委派入参选择执行器、目录和模型，而 Dravion 的负责人还要选择员工，按设置等待用户确认，并受账号、配额和会话席位限制。如果直接让输入框调用上游的委派启动接口，工作可能在用户确认之前开始。本次导入用于研究，产品接入仍遵循现有设计。[用户确认的分工规则](../requirements.md#delegation-confirmation-20261126) · [工作区运行时](../../apps/desktop-client/host/workspace-runtime.ts)

## 源码和验证

上游版本为 0.28.1，固定提交为 `13212f78e6c7e07370607c4fb3db407c3ebbe2aa`，根包声明 LGPL-3.0-only。GitHub 归档有 5,855 个文件和链接，导入 5,835 项。排除的 20 项包含 8 个大型文档媒体、5 个 PEM 测试文件和 7 个 JSONL 会话夹具。已逐项核对保留内容、可执行位和链接目标；按归档计算出的 Git 树哈希与本地提交一致。[来源登记](../source-provenance.md#已有导入与依赖记录) · [归档摘要与排除清单](assets/2026-11-27-codexhost-source/source.json) · [许可证](../../platforms/codex-host/LICENSE)

上游的四个测试文件共 21 项通过，覆盖 watch 存取、并发接管、通知文本及渲染观察器。运行使用 Dravion 现有 Node 26.12.1、Vitest 5.0.5 和上游测试配置。Dravion 的标准验证通过，其中 Vitest 2,123 项通过、10 项跳过。首次在沙箱内运行时系统启动时间与进程列表读取受限，随后在本机复跑成功。本次验证范围为源码、离线单测和仓库检查，未启动官方桌面、远程服务或真实模型。[上游测试回执](assets/2026-11-27-codexhost-source/upstream-local.json) · [仓库验证回执](assets/2026-11-27-codexhost-source/repository-local.json)

## 自己复核

在 Dravion 仓库根目录执行以下命令。前两项查看只含上游源码的导入提交及其目录哈希，第三项可以在当前版本上分别检查三处关键行为。目录哈希应为 `87de20e8fb3dcc2b2e3963e397f839d98857011b`。

```sh
git show --format=oneline --shortstat c276d0b2
git rev-parse c276d0b2:platforms/codex-host
rg -n 'startExternalThread\(request, createRoute|findDelegationByRequest\(input.requestId\)|function watchStartedTurn' platforms/codex-host/packages/host-runtime/src
```
