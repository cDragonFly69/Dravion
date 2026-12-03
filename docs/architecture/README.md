# 架构文档入口

桌面开发以 [R97 实施路线](../milestones/OT-desktop.md)和 ADR-076 为准。下文的 DSH 方案说明已交付运行底座及独立部署方向。

Mac 日常工作区已迁入 TypeScript 业务内核。[DSH 整合方案](DSH_SELF_HOSTED_PRODUCT_PLAN.md)记录本地运行与可选个人服务器的设计，各平台验收范围见 [DSH 阶段](../milestones/DSH-local-first.md)。

需要快速理解现状时，先读[当前架构说明](../reports/2026-11-20-current-architecture-overview.md)。平台沙箱执行仍使用 ACP；当前桌面 DSH 和外部客户端保留各自桥接，协议用途与代码保留依据见[清理报告](../reports/2026-11-20-workspace-cleanup.md)。

下列 Architecture 2.1 文档保留早期开放核心方案与 P0 审计，不能用其中的旧阶段状态替代后续完成记录。统一 JSON Schema、完整 SDK 与市场仍须分别实施和验收。

| 文档 | 用途 |
| --- | --- |
| [CURRENT_STATE_AUDIT.md](CURRENT_STATE_AUDIT.md) | 当前真实入口、模块、能力差异与风险 |
| [TARGET_ARCHITECTURE.md](TARGET_ARCHITECTURE.md) | 目标与现状的短对照 |
| [MODULE_DEPENDENCY_MAP.md](MODULE_DEPENDENCY_MAP.md) | UI、Host、Runtime、模型、工具、知识和存储调用链 |
| [CONTRACT_INVENTORY.md](CONTRACT_INVENTORY.md) | API、事件、领域对象、Host 消息和数据库清单 |
| [CORE_HOST_BOUNDARY.md](CORE_HOST_BOUNDARY.md) | 可移植规则与 OS 能力的边界 |
| [MIGRATION_ROADMAP.md](MIGRATION_ROADMAP.md) | 阶段门禁、顺序和回滚 |
| [P0_IMPLEMENTATION_PLAN.md](P0_IMPLEMENTATION_PLAN.md) | 十项下一阶段任务 |

机器证据在 `evidence/p0-source-inventory.json`。源码变化后执行：

```sh
npm run architecture:snapshot
npm run check:architecture
```

架构决策继续维护在仓库根 `docs/decisions.md`。ADR-070 已修订 ADR-063 的固定运行时和仅 P0 授权范围；ADR-071 补充长程分批任务。
