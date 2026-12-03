# 任务书：M5 审批挂起与放行（交给 Codex）

把下面整段贴给 Codex，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/approvals`。

---

你在 Dravion 项目的 `m5/approvals` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/approvals`（git worktree）。请用中文回复。

你上一个任务（M4 多租户与 RS256 身份）已经审查通过并合并进 `main`，本分支就是从合并后的 `main` 开出来的。

## 目标

实现用户需求“写操作可审批”（R04、ADR-014），也就是 M5 任务清单的 5.3：

Agent 调用需要审批的工具 → Tool Gateway 挂起这次调用并通知 Workflow → 用户在 API 上批准或拒绝 → 批准后用同一个幂等 key 执行；拒绝或过期一律不执行，并给 Agent 返回明确的错误。

**验收以 MCP server 一侧实际收到的调用次数为准**：批准时恰好 1 次，拒绝或过期时 0 次。

## 先读这些

1. `AGENTS.md`：复用优先、不静默降级、不写死密钥
2. `docs/decisions.md`：ADR-001（Temporal 是唯一权威）、ADR-005、ADR-013（审批超时不能默认成功）、ADR-014（审批策略分层，只能收紧）、ADR-020
3. `docs/milestones/M5-supervisor-and-writes.md` §4.3
4. `docs/spikes/agentgateway.md`：Pi 的 MCP 请求默认 60 秒超时，**收到进度通知会重置计时**
5. 现有代码：
   - `apps/tool-gateway/src/gateway.ts`：现在遇到需审批的工具会直接拒绝，原因写着 “not available before M5”
   - `apps/orchestrator/src/workflows/task-workflow.ts` 和 `signals.ts`：已有 `approvalRequested` / `approvalDecided` 信号和 `awaiting_approval` 状态
   - `packages/core/src/approval-policy.ts`
   - `packages/db/src/tool-calls.ts`：幂等 `call_key` 与重放
   - `apps/api/src/app.ts`
   - `scripts/e2e-m3.ts`：`scenarioGateway` 演示了如何用 MCP 客户端模拟 Agent

## 设计要求

1. **数据（Postgres，强制 RLS，与其他表一致）**
   - 新增 `approvals` 表，字段包括：`approval_id`、`workspace_id`、`task_id`、`run_id`、`tool_call_id`、`pack`、`tool`、`args_preview`、`args_digest`、`call_key`、`summary`、`status`、`requested_at`、`expires_at`、`decided_by`、`decided_at`、`comment`。
   - `status` 取值：`pending`、`approved`、`rejected`、`expired`。
   - 唯一约束 `(run_id, call_key)`：同一次调用重试时，复用同一条审批记录。
   - 迁移只做新增，不修改已有迁移文件。
2. **唯一写入方**
   - 审批状态只能由 Workflow 通过 activity 写入（ADR-001）。
   - Gateway 只负责创建 `pending` 记录、发出信号、读取状态。
   - API 只负责校验后发信号，**不直接改表**。
3. **过期**
   - 由 Workflow 的计时器决定，时长为 `spec.approvalTimeoutSeconds`。到期后写入 `expired`，任务回到 `running`。
   - 多个审批同时挂起时，各自独立计时。
4. **Gateway 挂起**
   - 需要审批时，先写 `tool_calls`（`decision` 记为待定或新增状态，你来设计，但审计里要能区分）和 `approvals`，然后向 Workflow 发送 `approvalRequested`。Gateway 需要 Temporal 客户端：在 `infra/compose.yaml` 的 `tool-gateway` 服务里**只增加**连接 Temporal 所需的环境变量，以及必要的网络，不改其他服务。
   - 如果 Agent 的请求带了 `progressToken`：保持请求打开，最多每 20 秒发一次进度通知，同时轮询审批状态，有结果后再返回。
   - 如果没带 `progressToken`：立即返回 `isError` 结果，错误码 `APPROVAL_PENDING`，并附上 `approvalId`，提示 Agent 用同一个幂等 key 重试。重试时如果已批准就执行，仍在等待就继续挂起，已拒绝或已过期就返回对应的错误。
   - 批准后，用原来的 `call_key` 调用上游，走已有的幂等重放逻辑，保证不会执行两次。
   - 拒绝或过期时返回 `APPROVAL_REJECTED` / `APPROVAL_EXPIRED`，**上游一次都不能被调用**。
   - Run 结束或被取消时，它名下所有仍在等待的审批都标记为 `expired`，挂起中的请求立即返回。
5. **API**（加在 `apps/api`，新路由放在单独的文件里，`app.ts` 只做注册）
   - `GET /v1/workspaces/{ws}/approvals?status=&limit=&cursor=`：权限 `dravion:approval:list`
   - `GET /v1/workspaces/{ws}/approvals/{approvalId}`：权限 `dravion:approval:list`
   - `POST /v1/workspaces/{ws}/approvals/{approvalId}/decision`，请求体 `{ "decision": "approve" | "reject", "comment"?: string }`：权限 `dravion:approval:decide`，属于敏感操作，调用 introspect。成功返回 `202`；审批已经不是 `pending` 时返回 `409 APPROVAL_NOT_PENDING`。
   - 审批记录要包含足够让人做判断的信息：工具名、effect、参数预览、摘要、所属任务、过期时间。
   - 错误格式、分页方式、RLS 下跨工作区一律 404，这些都沿用现有 API 的做法。
6. **权限码**：新增 `dravion:approval:list`（owner、member、viewer）和 `dravion:approval:decide`（owner、member）。在 `platforms/admin/scaffold-system/sql/V5__approval_permissions.sql` 中补充，脚本必须可以重复执行。
7. **接口文档**：在 `docs/milestones/M4-interfaces.md` 末尾新增“§6 审批 API（M5）”，写清路径、权限码、请求和响应类型、错误码、状态的中文名称。M6 的前端审批中心会按这一节开发。
8. **测试用 Pack**：在 `tests/fixtures/packs/notes/` 下写一个最小的 MCP stdio server。
   - `notes_list`：read。
   - `notes_append`：write，`approval` 设为需要审批。
   - server 要把收到的调用次数写到一个可以读取的位置，供测试断言。
   - 它**只用于测试**，不能放进 `packs/` 目录，也不能出现在生产镜像里。

## 验收

- 单元测试：Gateway 的挂起、放行、拒绝、过期、无 `progressToken` 的重试、重复请求只创建一条审批、Run 结束时清理等待中的审批。
- Temporal 时间跳跃测试：审批过期后任务回到 `running`；多个审批各自独立过期；对已过期的审批再发决定会被忽略。
- 集成测试（真实 Postgres）：`approvals` 的 RLS 隔离；API 越权（错误的工作区、缺少权限码、`viewer` 不能做决定）；对已处理的审批再次决定返回 409。
- 端到端脚本 `scripts/e2e-m5-approval.ts`，加 npm script `e2e:m5:approval`。用 MCP 客户端模拟 Agent，加上真实的 worker、Gateway 和 `notes` 测试 Pack，跑三个场景：
  1. 批准：server 侧恰好执行 1 次，任务路径中出现 `awaiting_approval → running`
  2. 拒绝：0 次
  3. 过期（用很短的超时）：0 次
- 能做到的话，再用真实的 Pi Agent 跑一次“批准”场景作为补充；做不到时说明原因，不强求。
- `npm run verify` 全部通过，`npm run test:integration` 全部通过；Java 后端 `mvn -q test` 仍然全部通过（运行方式见你写的 `platforms/admin/scaffold-system/README.md`）。
- 在 `docs/milestones/M5-supervisor-and-writes.md` 末尾追加进度记录。

## 文件归属（防止和 Claude 冲突）

这段时间内，下面这些路径由你独占，Claude 不会修改：

- `apps/tool-gateway/**`
- `apps/orchestrator/**`
- `apps/api/**`
- `packages/db/**`
- `packages/contracts/**`
- `packages/core/**`
- `tests/fixtures/**`
- `scripts/e2e-m5-approval.ts`
- `platforms/admin/scaffold-system/sql/V5__*`
- `infra/compose.yaml` 中的 `tool-gateway` 服务
- `docs/milestones/M4-interfaces.md` 新增的 §6
- `docs/milestones/M5-supervisor-and-writes.md` 末尾的进度记录

Claude 同时在做 M4 收尾，占用以下路径，**你不要修改**：

- `tests/isolation/**`
- `scripts/e2e-m4.ts`
- `infra/compose.yaml` 中的 `admin`、`api`、`console`、`admin-db-init` 服务
- `infra/admin/**`

前端（`platforms/admin/scaffold-vue/**`、`mock-server/**`）由 DeepSeek 在做端到端测试，你也不要修改。

## 禁止

- 不 push，不 rebase，不改其他分支。在 `m5/approvals` 分支上分几次小提交，commit message 用英文，格式为 `feat(M5/approvals): ...`。
- 不提交 `.env`、密钥、日志。
- 不得用“默认批准”“超时即批准”之类的方式让测试通过（ADR-013）。
- 遇到设计上的问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明，不要自行变通。

## 补充授权（2026-10-28，答复 handoff 中“审批权限不能仅通过 V5 SQL 生效”）

结论：问题成立，采纳你建议的最小修正范围。以下路径追加给你独占：

- `platforms/admin/scaffold-system/scaffold-system/src/main/java/com/scaffold/system/service/WorkspaceService.java`
- 同目录下的 `SystemPermissionResolver.java`（只在确有必要时修改）
- 相应的 Java 测试

要求：

- `READ_PERMISSIONS` 增加 `dravion:approval:list`（owner、member、viewer）；`MEMBER_PERMISSIONS` 增加 `dravion:approval:decide`（owner、member）。
- 用真实登录和刷新验证令牌里的 `perms`：三种角色都有 `list`，只有 owner 和 member 有 `decide`；给 viewer 绑定含 `decide` 的菜单，它也不能因此获得该权限。
- V5 SQL 仍然保留，用于登记菜单和按钮，并验证可以重复执行。
- JWT 格式、introspect 契约、API 的权限检查方式都不变。

答复已写在本文件，handoff 中的记录由 Claude 在合并时标记为已解决。请继续实现。
