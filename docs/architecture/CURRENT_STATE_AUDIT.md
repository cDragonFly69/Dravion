# Dravion 当前代码基线审计

审计日期：2026-11-11。基线分支为 `desktop/scheduler-visuals`，提交为 `c83bdab4650eb18945bff7893c8540d0c3bbb83a`。工作区已有大量未提交修改和新文件，本次审计只读核验，没有重置或覆盖。

结论是 Dravion 已经同时具备服务端平台和两套本机桌面执行路径。React + Electron 是统一桌面入口，macOS 通过独立 Swift 进程链接 RelayCore，Windows 通过 Electron 主进程内的 Portable Runtime 运行 TypeScript 核心。服务端另有 Temporal、Tool Gateway 和 PostgreSQL 路径。当前主要缺口不是功能完全不存在，而是公共协议、Host 边界和跨语言 Contract 仍有多处手工镜像。

机器可读清单由 `npm run architecture:snapshot` 生成，位于 `docs/architecture/evidence/p0-source-inventory.json`。

## 1. 代码入口与调用链

桌面渲染器的 HTML/JS 入口是 `apps/desktop-client/renderer/main.ts`，它导入 `third_party/openmausbot-ui/src/main.tsx`。React 扩展功能在 `apps/desktop-client/renderer/DravionExtension.tsx` 等文件中注册，原生窗口和受限 IPC 在 `apps/desktop-client/electron/main.ts`。

Electron 启动后：

1. macOS 创建 `NativeRuntime`，启动 `DravionDesktopHost` 子进程。
2. Windows 创建 `PortableRuntime`，在同一 Node/Electron 进程内使用 TypeScript 核心。
3. 两种 Runtime 都实现 `apps/desktop-client/host/runtime.ts` 的 `Runtime.request()`、`subscribe()` 和 `close()`。
4. `startHostServer()` 在回环地址提供 `/api/*` 和 SSE，React 页面不直接访问本地数据库或执行器。

## 2. 模块核验

| 项目 | 当前实现与关键入口 | 结论 |
| --- | --- | --- |
| Desktop UI | `apps/desktop-client/renderer/main.ts`；上游 `third_party/openmausbot-ui/src/App.tsx` | React 页面复用上游，Dravion 扩展页经本地 HTTP 投影数据 |
| Electron Shell | `apps/desktop-client/electron/main.ts` 的 `openWindow()` | 主窗口、preload、浏览器、终端和系统能力入口集中在这里 |
| macOS Host | `apps/desktop-client/native/Sources/DravionDesktopHost/Main.swift`；`Package.swift` | 独立 Swift 可执行文件，经标准输入输出 JSON-line 与 Electron 通信 |
| macOS 本地核心 | `platforms/desktop/Sources/RelayCore/` | 109 个 Swift 源文件；由独立 Host 链接，管理 SQLite、调度、执行器和系统能力 |
| Windows Host | `apps/desktop-client/host/portable-runtime.ts` 的 `PortableRuntime` | TypeScript 本机核心，和 Electron 同进程；不是 Swift Host 的等价替代 |
| Windows 旧客户端 | `platforms/desktop-windows/electron/core/` | 保留独立 Electron 客户端与 Portable Store、Providers、Scheduler |
| Core Runtime | 平台侧 `apps/runtime-host/src/acp-session.ts`、`apps/orchestrator/src/activities.ts`；本机侧 `RelayScheduler` | 目前有两个部署域，不是一个可替换的单一进程 |
| Scheduler | `platforms/desktop/Sources/RelayCore/Scheduler.swift` 的 `RelayScheduler`；`platforms/desktop-windows/electron/core/scheduler.ts`；平台侧 Temporal `task-workflow.ts` | 三处调度语义有交集，权威分别属于各自部署域 |
| Workforce | `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift`；平台 `packages/core/src/workforce/` 与 `apps/api/src/workforce-routes.ts` | 员工、频道、分派、回执和完成策略已有实现，TS 与 Swift 各自镜像字段 |
| Workflow | 本机 `WorkforceHost.saveWorkflow()`、`startRun()`、`advance()`；平台 `workflow-run-workflow.ts` | 本机单写者与 Temporal 运行，不共享一个执行进程 |
| Tool Registry | `packages/contracts/src/pack.ts` 的 `PackManifest`；`apps/tool-gateway/src/gateway.ts`；`packages/pack-registry/` | 平台 Tool 由 Pack 显式白名单和 Gateway 管理 |
| Extension | `packs/*/pack.yaml`、桌面 Skill、`RelayAutomationModule` | 已有多种扩展形态，但没有统一 Extension Manifest |
| Knowledge | `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeStore.swift` 的 `RelayKnowledgeStore` | 本机 Markdown + SQLite 单写者；Windows Portable 只有简化知识数组 |
| Automation | `platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift`；平台 `AutomationDefinition` 与 `AutomationWorkflow` | 本机脚本／流程与平台 Temporal 自动化是两套执行承载 |
| Protocol | HTTP `/v1`、SSE；桌面 Host JSON-line v1；`Runtime` 接口 | 有版本号，但尚无统一公开 Protocol Spec 或 JSON Schema |
| Storage | PostgreSQL 迁移 `packages/db/migrations/`；本机 `RelayWorkforceDatabase` SQLite；Windows `desktop-workforce.json` | 三个权威域并存，符合双产品定位，但字段映射需要契约测试 |
| Testing | 64 个根 Vitest 文件、107 个 Swift 测试文件、18 个桌面客户端测试文件、3 个 Windows 测试文件 | 覆盖较广；跨语言同一夹具的 Contract Test 仍不足 |
| Build | `package.json` 根 `npm run verify`；`apps/desktop-client/package.json` 的 build/package 脚本；`platforms/desktop/Scripts/bundle.py` | 平台、通用桌面和旧 Windows 客户端分别构建 |

## 3. 当前架构

```text
React renderer
  |
Electron preload + localhost host server
  |-- macOS JSON-line v1 --> DravionDesktopHost (Swift) --> RelayCore
  |                                      |--> SQLite / Keychain / PTY / Browser / CLI
  |
  |-- Windows Runtime -------------------> PortableRuntime (TypeScript)
                                         |--> JSON / Providers / Scheduler / CLI

Dravion API (Fastify)
  |--> PostgreSQL
  |--> Temporal orchestrator
  |     |--> Runtime Host (ACP + sandbox)
  |     |--> Tool Gateway --> Pack Runner / MCP
  |--> Workforce and Automation routes
```

本机桌面和服务端不是同一任务的两种 UI。它们可以联调，但本机任务、平台 Temporal 任务和设备租约各有自己的权威。Architecture 2.1 要统一的是契约和边界，不是立刻合并这三套运行状态。

## 4. 已核验数量

静态清单当前识别：

| 项目 | 数量 |
| --- | --- |
| HTTP 路由 | 60 |
| Zod Schema | 88 |
| TypeScript 导出类型 | 84 |
| Swift Codable 声明 | 667 |
| PostgreSQL 表 | 28 |
| 本机 Workforce SQLite 表 | 9 |
| macOS 核心 Host 命令 | 67 |
| macOS Desktop 命令 | 23 |
| Windows Portable 核心命令 | 28 |

数量只说明书扫描范围，不等于能力完成度。Windows 没有 Portable-only 命令，但 macOS 核心有 39 条命令未在 Portable 中实现；其中一部分对应工作流、自动化、角色深度设置和平台运行能力。

## 5. Host 能力差异

macOS 快照声明了私人助手、员工聊天、群聊、调度、知识、工作流、自动化、模型时段、记忆、浏览器、终端、额度刷新、刘海、听写和 Widget 的动态能力。

Windows Portable 当前明确声明个人助手、员工聊天、群聊、基础知识、记忆和真实调度；知识自动回忆、工作流、自动化、模型时段、浏览器、终端和额度刷新为不支持。这个差异是现状，不是本轮缺陷结论，也不得被统一 UI 掩盖。

## 6. 主要风险

优先级最高的是跨语言 Contract 没有唯一机器事实源。`packages/contracts/src/workforce.ts` 的注释明确说明 Swift 在 RelayCore 中手工镜像，字段靠评审保持一致。

第二是多层协议信封各自定义。桌面 `NativeRuntime` 用 zod 校验响应外壳，Swift `Main.swift` 手工取 `id`、`method` 和 `params`，核心命令本身没有统一 schema，错误结构也只约定 `message`。

第三是 Host 能力与业务命令混在一条大命令表中。文件、终端、浏览器、模型、知识和工作流都进入同一个 `request()`，没有统一的 Platform Contract 分组和权限声明。

第四是 Tool 的公开定义不完整。`PackTool` 有 effect、approval、证据参数和错误模式，但输入输出 schema、取消能力和通用审计结构仍来自上游 MCP 或执行时数据，不是统一公开模型。

第五是 API、桌面本地 HTTP 和 Host JSON-line 使用不同命名与版本位置。平台是 `/v1/...`，目标规范提议 `/api/v1/...`；桌面本地服务也是 `/api/...`，但没有独立 OpenAPI。

第六是现有工作区改动密集。任何迁移都必须先固定调用方和兼容夹具，不能按目标目录批量移动。

这些问题已经进入 [MIGRATION_ROADMAP.md](MIGRATION_ROADMAP.md)，本轮没有修改协议、存储或运行逻辑。
