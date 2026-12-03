# P0 后下一阶段任务拆分

本计划保留 2026-11-11 基于真实代码拆出的 10 项任务。2026-11-14 用户已按 R96／ADR-070 确认 DSH 整体实施；相关契约、能力与宿主任务纳入 [DSH0–DSH2](../milestones/DSH-local-first.md)，远程契约纳入 DSH4，完整 SDK／生态后置。P0 的完成记录保持，不把范围批准当作十项任务已经验收，也不一次迁移所有模块。

## 1. 依赖顺序

```text
A2.1-01 Contract 事实源
  |-- A2.1-02 跨语言兼容夹具
  |-- A2.1-03 Capability Discovery
  |-- A2.1-05 Host 命令 schema
  |
  '-- A2.1-06 Tool Definition
        |-- A2.1-07 Extension / Pack
        '-- A2.1-10 权限与许可审计

A2.1-04 Platform Contract
  |-- A2.1-08 TypeScript SDK
  '-- A2.1-09 Standalone Runtime 最小入口
```

01 完成前，其他任务只能做现状调研和测试准备，不能自行定义另一份基础模型。

## 2. 任务清单

### A2.1-01 建立统一 Contract 事实源

目标是把当前任务、事件、Tool、Actor 和能力对象的最小公共字段转换为版本化 JSON Schema，同时保留 Zod 校验。

修改范围预计为 `packages/contracts/schemas/`、`packages/contracts/src/`、`packages/contracts/test/`、`scripts/`。依赖 P0 审计。不能删除现有字段，不能直接替换 Swift Codable。

测试要求包括 schema 自校验、示例校验、未知字段策略和版本拒绝。验收标准是同一份 JSON 示例能被 TypeScript 和 Swift 测试读取，字段差异有清单。风险是现有对象名称相同但语义不同，必须先做映射再合并。

### A2.1-02 增加跨语言兼容夹具

目标是让 Swift 与 TypeScript 读取同一任务、RunEvent、Assignment、Receipt 和 Workflow 夹具，输出规范化 JSON 后比较。

修改范围预计为 `apps/desktop-client/native/Tests/`、`packages/contracts/test/`、`docs/fixtures/architecture-v2/`。依赖 01。

测试要覆盖未知枚举、缺省值、旧版本字段和新增可选字段。验收标准是双端对同夹具的归一化结果一致，不兼容时给出字段路径。风险是 Swift JSONEncoder 默认输出顺序和日期格式不同，必须比较语义 JSON。

### A2.1-03 实现 Capability Discovery

目标是把 Host 现有能力布尔值和 Executor 能力证据统一成带版本的发现响应。

修改范围为 `packages/contracts/src/`、`apps/api/src/`、`apps/desktop-client/host/`、`apps/desktop-client/native/` 和相应测试。依赖 01。

测试要覆盖能力存在、缺失、过期、版本不兼容和证据缺失。验收标准是客户端根据响应隐藏或拒绝功能，不能把未知能力当可用。风险是当前 macOS 动态值和 Windows fixture 模式不能简单转成常量。

### A2.1-04 抽取 Platform Contract 的首批 Port

目标是先处理 `ProcessRunner`、路径重叠、Clock 和文件根目录校验，把 Core 依赖收窄到接口。

修改范围预计为 `platforms/desktop/Sources/RelayCore/`、`apps/desktop-client/native/`、`apps/desktop-client/host/portable-runtime.ts` 和测试。依赖 01。

测试要覆盖超时、取消、子进程树、路径越界、符号链接、大小写和 UNC。验收标准是关键规则测试不启动 UI，平台实现通过同一行为套件。风险是 Swift 与 Node 的进程树取消语义不同，错误不能吞掉。

### A2.1-05 统一桌面 Host 命令信封

目标是为 `NativeRuntime` 的请求、响应、事件和错误建立可生成 schema，覆盖现有 67 条核心命令中的稳定子集。

修改范围为 `apps/desktop-client/shared/desktop-protocol.ts`、`apps/desktop-client/host/native-runtime.ts`、`apps/desktop-client/native/Sources/DravionDesktopHost/` 和测试。依赖 01。

测试要覆盖缺失参数、额外字段、重复 ID、超时、旧宿主和 fatal 事件。验收标准是 TypeScript 与 Swift 对同一错误响应解析一致。风险是命令表较大，必须按模块分批，不能一次重写全部 switch。

### A2.1-06 统一 Tool Definition

目标是在现有 `PackTool` 上补输入输出 schema、超时、取消和结果审计的公共描述。

修改范围为 `packages/contracts/src/pack.ts`、`apps/tool-gateway/src/`、`packages/pack-registry/`、Pack 夹具和测试。依赖 01。

测试要覆盖 schema 缺失、无效输入、输出不匹配、权限拒绝、执行未知和旧 Pack 兼容。验收标准是 Gateway 列表与调用都从同一定义取得权限和 schema。风险是上游 MCP Tool schema 可能不完整，必须显式标记未知。

### A2.1-07 统一 Pack 与 Extension Manifest

目标是让现有 Pack Manifest 成为 Extension Manifest 的兼容子集，并定义安装、启用、禁用、卸载和版本兼容。

修改范围为 `packages/contracts/src/pack.ts`、`packages/pack-registry/`、`packs/*/pack.yaml` 示例和测试。依赖 06。

测试要覆盖未知 required capability、主机版本不满足、重复贡献、无权限声明和旧 Pack。验收标准是最小声明式扩展不执行代码也能被发现。风险是桌面 Skill 和 Automation 不是 Pack，不能为了统一名称强行替换。

### A2.1-08 建立 TypeScript Protocol Client

目标是提供不依赖桌面 UI 的客户端，支持提交任务、查状态、订阅事件、取消和能力发现。

修改范围预计为 `packages/sdk-typescript/`、`apps/api/src/` 的协议适配、测试和示例。依赖 01、02、03、05。

测试要覆盖认证失败、分页、SSE 重连、取消幂等和未知事件。验收标准是独立 Node 测试应用可以完成最小任务链路。风险是当前设备租约和普通任务 API 语义不同，SDK 不能隐藏这种差异。

### A2.1-09 建立 Standalone Runtime 最小入口

目标是提供可启动、可健康检查、可发现能力的 Runtime 骨架，先承接实际任务，不复制桌面 UI。

修改范围预计为 `runtimes/standalone/`、`apps/runtime-host/` 或明确复用的现有运行入口、配置测试和部署示例。依赖 03、04、08。

测试要覆盖启动失败、无模型配置、无沙箱、健康检查、优雅退出和能力缺失。验收标准是第三方进程经 SDK 提交最小任务并取得状态。风险是“骨架”容易变成空壳，必须在第一版接一条真实执行链。

### A2.1-10 完成权限、来源与许可证审计

目标是审计根许可证、RelayCore、模型和工具 SDK、AGPL 独立服务、第三方依赖和二进制分发边界。

修改范围为 `docs/architecture/`、`docs/source-provenance.md`、`scripts/check-licenses.mjs` 和审计证据。依赖 07。

测试要有可重复的许可证清单和边界检查，不把 Agent 建议写成授权。验收标准是公开哪些模块、以什么许可发布、哪些仅独立分发都有明确结论和负责人。风险是历史版权和商业授权无法由代码推断，缺材料时必须保持未确认。

## 3. 建议推进批次

第一批只做 01、02、03。它们建立事实源、兼容证据和能力发现，不改变调度权威。

第二批做 05、06、07。它们收紧协议和扩展边界，但仍保留旧实现。

第三批做 04、10。一个处理 Host 安全边界，一个处理发布授权边界。

第四批做 08、09。只有前置契约和能力发现稳定后，SDK 与独立 Runtime 才不会复制临时协议。

## 4. 全局验收

每个任务都必须留下代码、自动化证据和用户可读报告。`npm run verify`、专项测试和必要时桌面冒烟不能混为一个结论；macOS、Windows、交叉构建和实机结果分别记录。

任何任务出现以下情况即停止并回到设计：

1. 需要同时改协议、数据库和生产 UI 才能验证。
2. 旧数据没有读取夹具。
3. 只能通过模拟成功证明能力存在。
4. Host 缺失能力被静默降级到另一个行为。
5. 外部调用未确认结束却允许重试。
6. Windows 只在 macOS 上打包却被写成实机通过。
