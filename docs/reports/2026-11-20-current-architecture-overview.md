# Dravion 当前架构说明

日期：2026-11-20。范围：基于当前工作区源码、R96／ADR-070、ADR-071 和 DSH 阶段完成记录说明架构；本次为源码与文档核对。

## 1. 一句话结论

Dravion 当前以本地数字员工产品为主：共用桌面界面连接 TypeScript 工作区业务内核，由内核管理任务与协作，DSH 和外部 Agent 负责执行，Swift 提供 macOS 系统适配。Mac 日常工作区已有迁移交付记录；个人服务器、跨平台功能等价和完整长期协作仍未完成。

## 2. 当前各层如何协作

下面表示已迁移 Mac 工作区的职责关系。执行适配包含 TypeScript 适配器和 Swift 系统进程，各框不等同于独立服务；个人版无需先部署整套服务端平台。

```mermaid
flowchart TB
    UI["React / Electron 桌面界面"]
    HOST["本机 HTTP / SSE：命令入口与事件投影"]
    CORE["TypeScript 工作区业务内核"]
    DATA["SQLite 业务库与文件产物"]
    ADAPTER["执行适配：TypeScript / macOS Swift"]
    DSH["DSH：会话、Agent loop、插件"]
    EXTERNAL["外部 Agent：Codex、Claude Code、Pi 等"]
    MODEL["已配置的模型连接"]
    TOOLS["获授权的 MCP / 插件 / 系统工具"]
    UI <--> HOST
    HOST <--> CORE
    CORE <--> DATA
    CORE --> ADAPTER
    ADAPTER --> DSH
    ADAPTER --> EXTERNAL
    DSH --> MODEL
    EXTERNAL --> MODEL
    DSH --> TOOLS
    EXTERNAL --> TOOLS
```

### 界面与本机入口

React 界面复用 OpenMausBot，Electron 管理窗口、浏览器和桌面生命周期。本机 Host 通过 HTTP 接收请求，通过 SSE 提供更新；界面使用业务投影，任务推进由内核执行。

主要代码在 `apps/desktop-client/renderer`、`apps/desktop-client/electron`、`apps/desktop-client/host`，复用界面在 `third_party/openmausbot-ui`。本机 HTTP 服务绑定回环地址，不能把这个入口直接当成已经交付的远程服务器。

### 业务内核

产品模块由 WorkspaceRuntime 组织，WorkspaceHost 负责执行认领、准备和调度，WorkspaceEngine 复用固定的 Super-agent Engine，并接入 Dravion 自己的权限、归属与完成规则。

| 位置 | 主要职责 |
| --- | --- |
| `apps/desktop-client/host/workspace-*.ts` | 员工、聊天、任务流水线、知识、记忆、工作流、额度等产品模块 |
| `apps/runtime-host/src/workspace-host.ts` | 执行队列、认领、实际取消与恢复 |
| `packages/workspace-core` | 事务命令、分工、事件、待执行操作、业务库和迁移 |
| `third_party/dsh-superagent-core` | 被实际调用的上游任务与事件 Engine |
| `packages/core`、`packages/contracts` | 共享业务规则及数据契约 |

用户提交任务后，业务层校验收件员工与权限，冻结本次连接、模型及规格，把命令和待执行操作存入事务。宿主取得执行名额后调用适配器，执行进展供前端显示，最终结果再由业务内核判定并保存。

长程任务、项目群、值班和自动化复用这套队列与状态。明确路由、排队、预算和阶段控制由程序执行，需要推理的步骤才调用模型。

### DSH、外部 Agent 与模型

DSH 是基于固定版本源码派生的运行底座，负责 SessionController、Agent loop、执行事件、原生会话与插件生命周期。源码在 `platforms/agent-runtime`，Dravion 桥接在 `apps/runtime-host/dsh`。

Codex、Claude Code、Pi、OpenCode、WorkBuddy 等连接按各自能力保留；外部 Agent 不必都经过 DSH。模型连接单独配置，但能选哪些模型、是否支持工具、续聊和取消，仍由具体执行器的能力决定。

ACP 已用于平台沙箱执行：Temporal Activity 调用 `runInSandbox`，由 `runAcpSession` 使用官方 SDK 驱动 Agent，Pi 镜像安装 `pi-acp` 适配器。当前 Mac 的 DSH 使用自有桥接和 SessionController，不能把所有桌面客户端都写成通过 ACP 接入；核对与回归见[清理报告](2026-11-20-workspace-cleanup.md)。

员工是跨任务保存的身份，包含职责、记忆、技能和权限；Agent 是执行实现；模型提供推理；Session 是执行上下文。四者分别建模，换模型或新建会话不等于新建员工。

### 系统能力与数据

已迁移 Mac 工作区启动 Swift 的系统模式，提供原生执行器、Keychain、浏览器、终端、语音和其他系统工具。这个模式不启动旧 Scheduler／Workforce，也不打开旧业务库；部分 TypeScript 执行适配器直接运行。

业务状态保存在工作区 SQLite，文件产物及内容快照保存为文件。DSH 与外部 Agent 保留各自的会话记录，不能从会话日志反向维护另一份可写任务状态。

一个工作区只允许一个业务写入宿主。未迁移 Mac 目录继续使用 DesktopAuthority／RelayCore；有效迁移标记选择 WorkspaceRuntime，迁移中或损坏标记拒绝启动。Windows 保留 PortableRuntime，目前不能直接接管已经迁移的 Workspace 目录。

### 原有五平台的位置

五平台继续作为职责划分和已有服务代码保留。个人首版只按需启用其中的服务，团队与运营部署后置。

| 原平台 | 目前的位置 |
| --- | --- |
| 统一管理平台 | 保留 `platforms/admin`，承载账号、租户与运营后台 |
| 模型网关 | 保留独立的 `platforms/model-gateway`；个人版也可直接连接模型 |
| Agent 执行平台 | 新工作区由业务内核和执行适配负责；旧 API／Temporal 链路保留 |
| 能力平台 | Pack、MCP、工具权限与审计；服务端 Tool Gateway／Pack runner 保留 |
| 开发者平台 | 已有 API 与契约继续保留，完整开放 SDK／市场待交付 |

Temporal 仍可管理明确归属它的旧任务或工作流；同一个 Task 不能同时由 Temporal 和新工作区内核推进。服务端的 PostgreSQL、MySQL、Redis 等不能与个人版的 SQLite 存储混为一套必装依赖。

## 3. 当前边界与未完成项

按 11 月 20 日 DSH 完成记录，Mac 日常数据已显式迁入新工作区，新版应用已有安装及模型样例证据。这不代表 DSH0–DSH5 整体完成。

个人服务器缺少完整固定版本部署、远程工作区接入、设备配对／撤销、云桌面租约和升级恢复链路。Windows／Linux 的适配差异与实机验证、长期异步交接、全部插件／模型组合及公开公证发行也仍有缺口。本次架构说明无需用户补充信息，以上属于尚待实施或独立验收的产品工作。

任务完成继续区分 turn、receipt、verified：轮次结束、回执被接收和实际验收通过分别记录。停止未确认及外部执行结果未知时保持保护，不自动重复执行。

## 4. 核对证据

本次检查的是当前工作区源码，包含已有未提交改动；没有重新运行产品、模型调用或测试套件。以下源码支持结构判断，既有报告支持其各自日期与范围内的交付状态，两类证据分开使用。

| 核对结论 | 仓库内证据 |
| --- | --- |
| Mac 按迁移归属选择入口，其他平台仍用 PortableRuntime | [Electron 启动入口](../../apps/desktop-client/electron/main.ts)、[工作区启动](../../apps/desktop-client/host/workspace-bootstrap.ts) |
| TypeScript 产品模块与执行宿主已存在 | [WorkspaceRuntime](../../apps/desktop-client/host/workspace-runtime.ts)、[WorkspaceHost](../../apps/runtime-host/src/workspace-host.ts) |
| 实际实例化 Super-agent Engine | [WorkspaceEngine](../../packages/workspace-core/src/engine.ts) |
| SQLite 独占写入租约与命令、事件存储 | [WorkspaceDatabase](../../packages/workspace-core/src/database.ts) |
| Swift 系统模式与外部执行适配 | [原生启动入口](../../apps/desktop-client/native/Sources/DravionDesktopHost/main.swift)、[SystemHost](../../apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift)、[WorkspaceNativeAgent](../../apps/desktop-client/host/workspace-native-agent.ts) |
| DSH 固定底座与本地桥接 | [DSH 桥接说明](../../apps/runtime-host/dsh/README.md)、[RelayLocalDSH](../../platforms/desktop/Sources/RelayCore/LocalDSH.swift) |
| Mac 日常迁移与本机安装已有交付记录 | [11 月 20 日 DSH 报告](2026-11-20-dsh-completion.md)、[阶段原始记录](../milestones/DSH-local-first.md) |

架构总览与索引已补充 11 月 20 日的现状，较早段落保留为历史记录。当前方向与状态以 ADR-070、整合方案、最新阶段记录及源码交叉判断，不能直接把历史段落视为现状。

## 6. 怎么自己复核

前置条件是本机存在此仓库，并有 `rg` 和 `sed`。以下命令只读取源文件，无需启动模型或打开日常业务数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
sed -n '140,188p' apps/desktop-client/electron/main.ts
sed -n '1,45p' apps/desktop-client/host/workspace-bootstrap.ts
sed -n '1,55p' packages/workspace-core/src/engine.ts
rg -n 'BEGIN EXCLUSIVE|CREATE TABLE|WORKSPACE_DATABASE' packages/workspace-core/src/database.ts
sed -n '18,42p' apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift
```

## 7. 参考

架构方向来自 R96／ADR-070，长程任务扩展来自 ADR-071。本报告记录架构核对；随后按用户要求执行的源码清理与回归，另见[工作区清理报告](2026-11-20-workspace-cleanup.md)，不据此标记新的产品阶段完成。

- [需求 R96](../requirements.md)
- [架构决策 ADR-070／071](../decisions.md)
- [DSH、员工协作与个人服务器整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)
- [DSH0–DSH5 实施及完成记录](../milestones/DSH-local-first.md)
