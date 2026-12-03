# M1 内核骨架

- 状态：**已完成**（2026-10-28），提交 `4fc15fe`
- 平台：③ Agent 执行平台
- 覆盖需求：G1、G3、R04（内核部分）、R12（状态机基础）、R13、R15

2026-11-01 兼容说明：本文保留已验收的 v1／`verified` 状态机与历史证据。新 Routine 的 `turn`、委派任务的 `receipt` 及其迁移在 [E 开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md) 和 ADR-032 中定义；不追溯更改本阶段已完成任务的语义。

## 1. 目标

把基座中“必须由我们掌握的不变量”先用代码和测试固定下来，后面所有服务都复用这一份实现，不在别处重复判断：

- 任务生命周期（什么状态可以变成什么状态）；
- “完成”必须经过校验（G3）；
- 写操作审批的规则（R04）；
- 统一的数据契约（任务、Run 事件、Pack 清单、Agent 配置）。

## 2. 范围

| 做 | 不做（放到后续阶段） |
| --- | --- |
| 单仓脚手架、契约、状态机、审批策略合并、TaskWorkflow、边界检查 | 数据库、沙箱、真实 Agent（M2）；网关（M3）；compose（移到 M2） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| 持久化编排 | Temporal TypeScript SDK 1.25.0（npm） | MIT |
| 契约校验 | zod 4（npm） | MIT |
| 测试 | vitest 5、`@temporalio/testing`（时间跳跃测试服务器） | MIT |

## 4. 设计

### 4.1 包结构

| 包 | 内容 |
| --- | --- |
| `packages/contracts` | `TaskStatus`、`TaskSpec`、`Budget`、`RunEvent`、`RunOutcome`、`Verification`、`ArtifactRef`、`PackManifest`、`ToolEffect`（read / write / execute）、`ApprovalLevel`、`AgentProfile`、`CredentialMode` |
| `packages/core` | `transition()` / `canTransition()` / `isTerminal()`；`resolveApprovalLevel()` / `requiresApproval()` |
| `apps/orchestrator` | `TaskActivities` 接口；Signals（审批请求 / 决定、用户操作请求 / 完成、取消）；Query（快照）；`taskWorkflow` |

### 4.2 状态机

```text
created → queued | rejected | cancelled
queued → running | cancelled
running → awaiting_approval | awaiting_user_action | verifying | failed | cancelled
awaiting_approval → running | failed | cancelled
awaiting_user_action → running | failed | cancelled
verifying → completed | partial | failed | running(重试) | cancelled
终态：completed、partial、failed、cancelled、rejected
```

### 4.3 审批策略合并

`Pack 默认值 < 工作区覆盖 < 任务覆盖`；级别 `never < required < always`。覆盖可以随意收紧；放宽需要 `relaxedByAdmin`；`always` 任何层都不能放宽；不合法的放宽会**抛出错误**，不会被静默忽略。

### 4.4 TaskWorkflow 行为

| 情况 | 行为 |
| --- | --- |
| 准入失败 | `created → rejected`，不运行 |
| 运行中收到审批请求 | 进入 `awaiting_approval`；Run 保持挂起（不重启） |
| 审批通过 / 拒绝 | 通知 Tool Gateway 放行或拒绝；回到 `running`（拒绝交给 Agent 处理，不让任务失败） |
| 审批超时 | 以 `expired` 释放被挂起的调用；任务 `failed(APPROVAL_EXPIRED)` |
| 用户操作超时 | `failed(USER_ACTION_EXPIRED)` |
| 取消 | 任何非终态 → `cancelled`；取消正在运行的 Run |
| 校验 | pass → completed；partial → partial；fail → failed；retry → 重新运行，直到用完 `maxAttempts` |
| 重试责任 | Run 的基础设施故障由 Activity retry 负责（2 次）；业务错误不重试 |

## 5. 任务与证据

| # | 任务 | 证据 |
| --- | --- | --- |
| 1.1 | 单仓脚手架 | `npm run verify` |
| 1.2 | 契约 | `packages/contracts/test/contracts.test.ts` |
| 1.3 | 状态机 | `packages/core/test/task-state.test.ts`（11×11 穷举） |
| 1.4 | 审批策略 | `packages/core/test/approval-policy.test.ts` |
| 1.5 | TaskWorkflow | `apps/orchestrator/test/task-workflow.test.ts`（12 个场景） |
| 1.6 | compose | 移到 M2（2.1） |
| 1.7 | 边界检查 | `scripts/check-boundaries.mjs` |

验收命令：`npm run verify` → 29 个测试全部通过。

## 6. 遗留与发现

- Temporal 的时间跳跃测试服务器在有 Activity 运行时不会自动跳过时间，所以“超时”类测试改用 2 秒的真实超时。
- `recordTransition` 的幂等键需要一个序号，否则遇到循环（多次重试导致 running → verifying 出现多次）时无法去重。**在 M2 补上 `seq`**。
