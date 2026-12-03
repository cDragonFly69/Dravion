# Architecture 2.1 迁移路线

桌面新开发从 [Orca 与 T3 Code 迁移阶段](../milestones/OT-desktop.md)进入。本页记录此前架构迁移及可复用的回滚约束。

2026-11-14 增量：当前实施顺序按已确认的 [DSH0–DSH5](../milestones/DSH-local-first.md)推进，R96／ADR-070 修订原固定运行时方向。下列契约、能力、工具和回滚任务作为迁移约束继续复用；旧任务在切换前保持原权威，切换后只由选定宿主写入，不把两条路线作为并行推进同一任务的执行器。

迁移以现有产品持续可用为前提。每一阶段都必须能在不改动下一阶段代码的情况下独立验收；任何一步如果要求同时迁移 UI、协议、Host 和存储，就应拆小。

## 1. 阶段与门槛

| 阶段 | 主要改动 | 进入下一阶段前必须通过 |
| --- | --- | --- |
| P0 | 审计、依赖图、Contract Inventory、任务拆分 | 文档路径与符号可复核；审计器可重跑；现有 verify 不退步 |
| Phase 1 | JSON Schema 事实源、兼容夹具、能力发现 schema | TypeScript 与 Swift 对同一任务、事件、工具和能力夹具结果一致 |
| Phase 2 | Platform Contract 与 Host 适配 | 关键规则不直接依赖 UI/OS；双平台能力和缺失行为可测 |
| Phase 3 | Tool Registry、Extension 与 Pack | 最小第三方 Tool 不改 Core 即可发现、授权和调用 |
| Phase 4 | TypeScript SDK 与 Standalone Runtime | 独立应用能提交任务、订阅事件、取消并读取结果 |
| Phase 5 | 开放源码与生态流程 | 授权、贡献、发布、兼容和安全报告流程可用 |

## 2. 迁移原则

第一原则是先固定行为再移动代码。每个入口先写兼容夹具，证明旧 JSON、旧 API 或旧数据库能被新实现读取，再允许修改生产路径。

第二原则是保持权威不变。平台任务仍由 Temporal 管理，本机任务仍由对应 RelayScheduler 管理，Tool Gateway 仍负责平台工具审计。统一协议不合并这些状态。

第三原则是协议只做有实际调用方的字段。没有生产调用、测试夹具或迁移需求的对象，不新增空 schema。

第四原则是版本兼容显式化。旧字段、默认值和迁移窗口写入 Contract；未知主版本直接拒绝，不靠“尽量解析”继续运行。

## 3. Phase 1 迁移顺序

1. 建立 JSON Schema 目录和生成／校验入口，保留现有 Zod 为开发期便利层。
2. 先覆盖 Task、RunEvent、Tool、Capability、Error 五类最小对象。
3. 增加固定的 TypeScript 与 Swift 读取夹具，验证同名字段、枚举和可选值。
4. 将公开 API 路径映射到 `/api/v1`，保留一个明确退场日期的 `/v1` 兼容层。
5. 新增 `GET /api/v1/capabilities`，先把现有 Host 快照投影成统一响应。
6. 为桌面 Host JSON-line 增加 method schema 与统一错误结构。
7. 更新 OpenAPI、示例、兼容说明和开发者文档。

## 4. Phase 2 迁移顺序

先选择 `ProcessRunner`、路径重叠、Clock 和文件根目录权限。它们既有实际安全影响，也有较好的可测试边界。

每一项先记录 macOS 和 Windows 当前行为，再把调用点替换成 Port。原生实现继续保留，缺失能力返回结构化错误。

知识和自动化的迁移排在 Scheduler 之后。Knowledge 当前有 SQLite 与文件双写语义，Automation 当前同时存在本机模块和平台 Workflow，两者都依赖较强权威边界，不适合先动。

## 5. Phase 3–5 边界

Phase 3 先统一 Tool，再统一 Extension。Tool 有清楚的输入输出和调用方；Extension 会同时涉及安装、签名、权限、版本和生命周期，放后更稳。

Phase 4 的 SDK 先只实现协议客户端，不把桌面代码打包成 SDK。Standalone Runtime 先支持健康检查、能力发现和最小任务执行，不复制完整桌面聊天界面。

Phase 5 才讨论许可和公开仓库结构。代码开放顺序、贡献者权限和商业发行方式由维护者确认，Agent 不自行改变根许可证。

## 6. 回滚

每个阶段必须有回滚点：

| 阶段 | 回滚方式 |
| --- | --- |
| P0 | 删除新增审计输出或回退文档，不影响运行代码 |
| Phase 1 | 保留旧 Zod/API 解析路径，通过开关切换 |
| Phase 2 | 原 Host 适配器仍是默认实现，删除新 Port 调用即可恢复 |
| Phase 3 | Pack 和 Extension 可禁用，旧工具路径保留 |
| Phase 4 | SDK 与 Embedded Runtime 独立，可从宿主打包中移除 |

数据库迁移和协议主版本升级不能依赖简单代码回退，必须先有备份、前向迁移和兼容读测试。

## 7. 完成判定

真正完成不以“有接口”或“有目录”为准，而要看真实调用是否经过新边界、错误是否显式、旧数据是否可读、双平台行为是否可验证，以及用户现有功能是否保持可用。
