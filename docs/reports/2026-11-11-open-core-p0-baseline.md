# A2.1 Architecture 2.1 P0 基线报告

日期：2026-11-11
范围：R84／ADR-063，Phase 0／P0 方案、真实代码审计与可重跑证据
结论：方案和审计基线已经可用，Phase 1–5 的协议、Platform Port、SDK 和独立 Runtime 尚未开始

## 1. 一句话结论

Architecture 2.1 已经写入仓库，并用可执行审计器核对了当前真实代码。现在可以重跑同一检查，确认真实 API、契约、Host 命令、数据库和模块依赖是否发生变化。产品运行路径没有改动，后续开放核心改造仍需按十项任务逐批确认。

## 2. 做完了什么

**开放式架构有了仓库内方案。** 方案保留了现有 React、Electron、Swift 和 TypeScript 技术栈，明确 One Core、Multiple Hosts、Open Protocols、Unlimited Extensions，并把统一 Contract、Platform Contract、Extension、SDK 和部署模式拆成有门禁的阶段。入口在 `docs/architecture/ARCHITECTURE_V2.1.md`。

**当前代码有了可复核基线。** Phase 0 文档说明了桌面、服务端、macOS Host、Windows Portable、Scheduler、Workforce、Workflow、Tool Registry、Knowledge、Automation、存储、测试和构建的实际位置，并附关键类和函数。入口在 `docs/architecture/CURRENT_STATE_AUDIT.md`。

**依赖和契约不再只靠人工转述。** 新增静态审计脚本，从源码生成 API、Zod、TypeScript 类型、Swift Codable、Host 命令、能力声明、PostgreSQL／SQLite 表和模块依赖。只有清单与源码不一致时，架构检查才失败。工具在 `scripts/architecture-audit.mjs`，固定证据在 `docs/architecture/evidence/p0-source-inventory.json`。

**下一阶段拆成了可独立验收的任务。** 十项任务覆盖 Contract 事实源、跨语言夹具、Capability Discovery、Platform Port、Host 命令 schema、Tool、Extension、SDK、Standalone Runtime 和许可证审计，每项都写明范围、依赖、测试、验收与风险。入口在 `docs/architecture/P0_IMPLEMENTATION_PLAN.md`。

## 3. 没做完什么

**Phase 1 没有开始。** JSON Schema 还不是统一事实源，Swift 仍手工镜像 TypeScript 字段；原因是 Architecture 2.1 明确要求 P0 后先确认任务顺序，且当前工作区已有大量未提交业务改动。需要你确认先执行 A2.1-01 到 A2.1-03，还是调整先后顺序。

**Capability Discovery 和 Platform Port 没有实现。** 当前只登记了 macOS 和 Windows 的能力差异，没有新增公共 capabilities API，也没有替换 Host 调用。原因是这些变化会同时影响协议、Host 和客户端；需要先建立共享 Contract 和兼容夹具。

**SDK 与独立 Runtime 没有实现。** 目前没有可给第三方应用使用的 TypeScript Protocol Client，也没有新的 Standalone Runtime 入口。原因是它们依赖前置 Contract、能力和运行协议，直接开始会复制临时协议。

**没有做桌面打包或 Windows 实机验收。** 本轮只改只读审计工具和文档，没有改桌面运行路径，所以用根验证和现有桌面测试确认未回归。未来修改 Host 或协议时必须补原生、打包和目标平台实机证据。

## 4. 证据

### 测试

`npm run verify` 整体退出 0。根仓库 47 个测试文件、547 项测试通过；新增审计器 4 项解析测试通过；TypeScript 全量类型检查通过；边界与许可证检查通过。

```sh
npm run check:architecture
npm run test:architecture-audit
npm run typecheck
npm run verify
```

完整日志在 `docs/reports/assets/2026-11-11-open-core-p0-baseline/verify.log`，新增检查和审计器测试分别在 `architecture-check.txt` 与 `architecture-audit-tests.txt`。

### 架构清单

固定清单共 4369 行，识别 60 条 API、88 个 Zod Schema、84 个 TypeScript 导出类型、667 个 Swift Codable 声明、28 张 PostgreSQL 表、9 张本机 Workforce SQLite 表，以及 macOS 67 条核心命令、23 条 Desktop 命令和 Windows 28 条 Portable 命令。

清单 SHA-256 与行数在 `docs/reports/assets/2026-11-11-open-core-p0-baseline/inventory-sha256.txt`。当前哈希为 `e1cd21f205d79068c5b68f57da12552019c03c5ded67609c632a779e6ae3cf27`。

### 改动范围

本次只增加审计工具、测试、架构文档、阶段记录和报告，并在现有需求、架构、实施计划与 ADR 入口追加 R84／ADR-063。没有改生产 UI、调度、数据库迁移、Host 命令或模型调用。`git diff --check` 无输出，记录在 `diff-check.txt`。

## 5. 需要你决定的问题

**是否按推荐顺序进入 Phase 1？** 先做 A2.1-01 Contract 事实源、A2.1-02 跨语言兼容夹具和 A2.1-03 Capability Discovery，可以先固定最小跨平台协议，不触碰生产调度。另一种顺序是先从 Platform Port 开始，但它会在协议未稳定时同时改动 Swift 和 Windows 主机边界，回滚面更大。建议按前置顺序推进。

## 6. 怎么自己复核

在仓库根目录执行以下命令。清单检查和根验证不依赖真实模型、数据库或 Windows 实机。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run check:architecture
npm run test:architecture-audit
npm run verify
```

需要重新生成清单时执行：

```sh
npm run architecture:snapshot
```

然后检查 `docs/architecture/evidence/p0-source-inventory.json` 的差异，再运行 `npm run check:architecture` 确认清单稳定。

## 7. 参考

- 阶段文档：`docs/milestones/A2.1-open-core.md`
- 完整方案：`docs/architecture/ARCHITECTURE_V2.1.md`
- 当前审计：`docs/architecture/CURRENT_STATE_AUDIT.md`
- 依赖图：`docs/architecture/MODULE_DEPENDENCY_MAP.md`
- Contract Inventory：`docs/architecture/CONTRACT_INVENTORY.md`
- Core／Host 边界：`docs/architecture/CORE_HOST_BOUNDARY.md`
- 迁移路线：`docs/architecture/MIGRATION_ROADMAP.md`
- 下一阶段任务：`docs/architecture/P0_IMPLEMENTATION_PLAN.md`
- 需求编号：R84
- 决策：ADR-063

本次未提交、未推送，仍在原分支 `desktop/scheduler-visuals`。已有业务改动完整保留。
