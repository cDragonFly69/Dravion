# Dravion 模块依赖图

本图以 2026-11-11 的实际入口和静态 import 为基础。TypeScript 依赖由 `scripts/architecture-audit.mjs` 扫描，Swift 同模块依赖按 `Package.swift`、`import RelayCore` 和人工阅读关键调用链登记。静态扫描不会证明运行时的动态注入，因此关键边界仍以源码审计为准。

## 1. 桌面调用链

```text
third_party/openmausbot-ui/src/main.tsx
  |
apps/desktop-client/renderer/main.ts
  |
apps/desktop-client/renderer/DravionExtension.tsx
  |
host server (/api + SSE)
  |
Runtime interface
  |-- NativeRuntime
  |     |-- child process: DravionDesktopHost
  |           |-- Commands.swift / DesktopCommands.swift
  |           |-- RelayScheduler / RelayWorkforceHost / RelayKnowledgeStore
  |           |-- SQLite / Keychain / ProcessRunner / PTY / Browser
  |
  |-- PortableRuntime
        |-- Portable Store / Scheduler / Providers
        |-- Windows CLI / API model execution
        |-- desktop-workforce.json
```

React 渲染器不直接访问 SQLite、Keychain、CLI 或文件系统。它只访问受限本地 HTTP；终端、浏览器和系统窗口命令经 Electron IPC 校验页面来源后再调用 `Runtime`。

## 2. 通用桌面模块依赖

| 模块 | 直接内部依赖 | 关键文件 |
| --- | --- | --- |
| `desktop-shared` | 无 | `apps/desktop-client/shared/desktop-protocol.ts` |
| `desktop-host` | `desktop-shared`、`windows-portable` | `apps/desktop-client/host/server.ts` |
| `desktop-electron` | `desktop-host`、`desktop-shared` | `apps/desktop-client/electron/main.ts` |
| `desktop-renderer` | `desktop-host`、`desktop-shared` | `apps/desktop-client/renderer/main.ts` |
| `desktop-macos-host` | `desktop-swift-core` | `apps/desktop-client/native/Sources/DravionDesktopHost/` |
| `desktop-swift-core` | 无显式同仓库模块 import | `platforms/desktop/Sources/RelayCore/` |
| `windows-portable` | 无显式同仓库模块 import | `platforms/desktop-windows/electron/core/` |

`desktop-host` 引用 `windows-portable` 是当前 Portable 适配方式。它意味着 Host 投影层知道 Windows 的类型和语义；这不满足长期 Platform Adapter 边界，Phase 2 需要把具体实现放到适配器后面。

## 3. 服务端模块依赖

```text
contracts
  |-- core
  |-- pack-registry
  |-- db -> contracts, core
  |-- runtime-host -> contracts, sandbox
  |-- tool-gateway -> contracts, core, db, pack-registry
  |-- orchestrator -> contracts, core, db, pack-registry, runtime-host, sandbox, tool-gateway
  '-- api -> contracts, core, db, orchestrator, pack-registry, tool-gateway
```

这些 TypeScript 依赖方向说明平台核心已经存在共享契约和分层雏形。主要问题不是依赖图为空，而是 `contracts` 只有 Zod 事实源，Swift 没有由它生成或验证。

## 4. Host 到 Runtime

macOS 的 Host 本身不调用独立的 Portable Core 进程。它在 `DravionDesktopHost` 内直接链接 `RelayCore`，把 `RelayScheduler`、`RelayWorkforceHost`、知识、自动化和系统服务暴露成命令。

Windows 的 `PortableRuntime` 直接构造 `Store`、`Providers` 和 `Scheduler`，并通过 `CoordinatedRunner` 让聊天和项目任务共用连接与工作区租约。

服务端 `apps/api` 通过 `TaskEngine` 启动 Temporal Workflow。Workflow Activity 再调用 Runtime Host 或 Tool Gateway。API 不直接执行模型，也不直接持有 MCP 连接。

## 5. Runtime 到模型、工具、知识和存储

| 路径 | 模型 | 工具 | 知识 | 存储 |
| --- | --- | --- | --- | --- |
| macOS 本机 | `Providers`、各 App/CLI 连接器 | 客户端工具、浏览器 MCP、自动化脚本 | `RelayKnowledgeStore` | Relay state、Workforce SQLite、文件 |
| Windows Portable | `Providers` | CLI/API 客户端自身工具 | Portable knowledge 数组 | `state.json`、`desktop-workforce.json` |
| 服务端 | 模型网关与 Agent 客户端 | Tool Gateway / Pack Runner | 平台知识 API（K5 目标） | PostgreSQL、Temporal、产物存储 |

知识权威不应跨这些域复用。Architecture 2.1 的 Contract 只统一交换结构和能力，不把 macOS SQLite、Windows JSON 和 PostgreSQL 合并成一个数据库。

## 6. UI 到 Electron

`apps/desktop-client/electron/main.ts` 通过 `trusted(event)` 校验主框架和来源。窗口、目录、浏览器、终端、桌面命令、听写与权限分别走固定 IPC channel。

`apps/desktop-client/shared/desktop-protocol.ts` 用 zod 定义终端命令、桌面命令和桌面事件的公开外壳。这个文件已经是可复用的窄契约，但尚未覆盖核心 Runtime 的 67 条 macOS 命令。

## 7. Electron 到 macOS Host

`NativeRuntime` 为每个请求生成 ID，把 `{id, method, params}` 写成一行 JSON，并等待同 ID 的 `{id, result}` 或 `{id, error}`。Swift `Main.swift` 同时检查重复 ID 和并发请求上限。

启动握手会发送 `{event: "ready", protocolVersion: 1}`。TypeScript 对非 1 的版本直接拒绝。该机制可继续保留，但请求方法和参数需要统一 schema。

## 8. Electron 到 Windows Host

Windows 没有子进程握手。`PortableRuntime` 实现同一个 `Runtime` 接口，`startHostServer()` 对它无差别调用。平台差异由 `snapshot().capabilities` 和每个方法的实现暴露。

这条路径降低了 Electron 改造成本，也带来两套命令行为漂移风险。本次扫描发现 macOS 核心命令比 Portable 多 39 条，Portable 没有独有的核心命令。

## 9. 存储依赖

PostgreSQL 当前有 28 张表，覆盖任务、运行、事件、审批、工具调用、连接、设备、员工、频道、分派、回执、工作流和自动化。本机 Workforce SQLite 有 9 张通用表或索引承载对象、消息、命令幂等、触发、回执批次和派发意图。

数据库迁移不能与 Contract 迁移同步进行。Phase 1 先验证字段兼容，Phase 2 再处理 Host 边界；数据库变更必须单独设计、备份和回滚。
