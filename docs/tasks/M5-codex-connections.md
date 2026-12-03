# 任务书：M5 Connection 凭据与浏览器实时画面（交给 Codex）

把下面整段贴给 Codex，工作目录设为 `/Users/dragonfly/codeproject/Dravion-wt/connections`。

---

你在 Dravion 项目的 `m5/connections` 分支工作，工作目录是 `/Users/dragonfly/codeproject/Dravion-wt/connections`（git worktree，已从 `main` 的 `68c20e3` 开出）。请用中文回复。

你上一个任务（5.3 审批挂起与放行，含真实 Pi 等待超过 60 秒的补充验收）已经审查通过并合并进 `main`。

## 目标

M5 任务清单的 5.4 和 5.5，为 5.6 公众号、5.7 小红书两个真实账号 Pack 打基础（需求 G4、R04、R16）：

1. **5.4 OpenBao + Connection**：用户把第三方账号接入工作区，称为 Connection。凭据（AppSecret、浏览器会话的 cookie / storage）**只存在 OpenBao 里**。Run 使用 Connection 时，由 Gateway 侧把凭据注入给对应 Pack 的 MCP server。
   - **验收**：凭据不出现在 `run_events`、`tool_calls`、日志、Agent 上下文里，也不出现在 API 响应中。
2. **5.5 Steel 浏览器 + 实时画面代理**：Pack 需要用户登录时（扫码、验证码），用户在 Dravion 签发的**一次性、短时**链接里看到 Steel 的实时画面并亲自操作。登录完成后，会话保存为 `browser_session` 类型的 Connection。
   - **验收**：未授权访问画面一律被拒绝。Steel 自带的调试 / CDP 地址**不直接暴露**给浏览器，也不暴露给 Agent 沙箱。

## 先读这些

1. `AGENTS.md`、`docs/development-guidelines.md`（复用优先：Steel、OpenBao 先找上游源码或官方镜像，按准则决定拷贝还是固定版本镜像，并登记 `docs/source-provenance.md`）
2. `docs/architecture.md` §7、§9；`docs/milestones/M5-supervisor-and-writes.md` §4.4
3. `docs/decisions.md`：ADR-001、ADR-009（沙箱只能连两个网关）、ADR-013、ADR-014
4. 现有代码：
   - `apps/tool-gateway/src/upstreams.ts`：`scope: run` 的 server 每个 Run 一个进程。Connection 注入从这里接入
   - `apps/pack-runner`：生产环境里 pack server 运行在无平台密钥的容器中
   - `packages/contracts/src/pack.ts`：manifest 已有 `connections: [{ type }]`，目前没有任何代码使用它
   - `apps/tool-gateway/src/caller-context.ts`：Claude 刚加的“可信服务调用者断言”，只发给 `callerContext: true` 的 streamable-http server。你可以参考这个做法，但**不要修改这个文件**
   - `apps/orchestrator/src/workflows/signals.ts`：`userActionRequested` / `userActionDone` 信号已存在，Workflow 会进入 `awaiting_user_action`

## 设计要求

1. **OpenBao**
   - compose 新增 `openbao` 服务，固定版本，放在新的 `secrets` profile 或已有 profile 中，你来定，在 README 说明。
   - 开发模式可以用 dev server，但**必须显式开启**，不能作为默认回退。
   - Dravion 通过 AppRole 或等价方式访问，路径按 `workspace` 隔离。
   - 新包 `packages/secrets`：写入、读取、删除、轮换，只提供最小接口。
2. **Connection 数据**
   - Postgres 只存元数据：`connection_id`、`workspace_id`、`type`、`label`、`status`（`active` / `needs_login` / `revoked`）、`created_by`、`created_at`、`last_used_at`、`secret_ref`。强制 RLS。
   - 迁移文件名的时间戳从 `1793260800000` 开始，避免和 Claude 的迁移冲突；合并时如果顺序有问题，由 Claude 调整。
   - 吊销时同时删除 OpenBao 中的数据。之后使用这个 Connection 的 Run 明确失败，返回 `CONNECTION_REVOKED`，**不能静默跳过**。
3. **Connection 与 Run 的绑定**
   - 任务创建时指定要用哪些 Connection。如何放进 `TaskSpec` 由你设计，但 `packages/contracts/src/task.ts` 归 Claude，所以请新建 `packages/contracts/src/connection.ts`，在其中定义类型，并在 handoff 里写明需要 Claude 在 `TaskSpec` 中加的字段。
   - 合并前，你的 e2e 可以用测试夹具直接构造 `TaskSpec`。
   - Gateway 为 run-scoped server 建立连接时，按 manifest 的 `connections` 声明取出凭据并注入。注入方式（环境变量、MCP `_meta` 或 runner 侧获取）由你设计。要求：pack runner 不持有 OpenBao 的通用访问权限，只拿到本 Run、本 Connection 的数据；进程随 Run 释放。
   - 缺少所需 Connection 时明确失败。
4. **浏览器与实时画面**
   - compose 新增 Steel，只连内部网络，不映射主机端口。
   - 实时画面代理：放在 `apps/api` 下单独的路由文件，或独立的 `apps/live-view`，你来定。
   - 一次性令牌：绑定 `workspace + task + actionId + 用户`，短时有效，用过即失效。
   - 代理只转发画面和输入，**不转发 CDP**。
   - 越权测试至少覆盖：
     - 无令牌
     - 过期令牌
     - 重放令牌
     - 其他工作区的用户
     - 直接访问 Steel 端口（从 sandbox 网络和主机都应该不可达）
5. **登录流程（最小闭环）**
   - Pack 工具返回需要登录 → Gateway 或 runtime 发出 `userActionRequested`（`kind: "login"`）。Workflow 已支持此信号。
   - 用户在实时画面完成登录 → 保存会话到 OpenBao，Connection 变为 `active` → 发出 `userActionDone`。
   - 用户操作的 API 端点（`POST .../tasks/{taskId}/user-actions/{actionId}`）由 Claude 实现（见下方分工）。合并前你的 e2e 可以直接用 Temporal 客户端发 `userActionDone`。
   - 测试用的“需要登录的网站”放在 `tests/fixtures/` 下，用本地页面模拟扫码 / 表单登录，**不要接真实的小红书或公众号**。
6. **API 与权限码**
   - Connection API 放在 `apps/api/src/connection-routes.ts`：列表、详情、创建（AppSecret 类）、发起登录（`browser_session` 类）、吊销。
   - 权限码：
     - `dravion:connection:list`：owner、member、viewer
     - `dravion:connection:manage`：owner、member
   - 同时请把 Claude 需要的自动化权限码一起加上：
     - `dravion:automation:list`：owner、member、viewer
     - `dravion:automation:manage`：owner、member
   - 这四个权限码都写进 `platforms/admin/scaffold-system/sql/V7__connection_automation_permissions.sql`（V6 归 DeepSeek），并同步修改 `WorkspaceService` 的角色清单和 Java 测试，做法与 5.3 相同。
   - 在 `docs/milestones/M4-interfaces.md` 新增“§7 Connection 与实时画面 API（M5）”。

## 验收

- **单元测试**：
  - secrets 客户端
  - Connection 状态机
  - 注入只发生在声明了该 Connection 的 run-scoped server 上
  - 一次性令牌：签发、过期、重放
- **集成测试**（真实 Postgres + OpenBao）：
  - Connection 的 RLS 隔离
  - 吊销后 OpenBao 中的数据确实被删除
  - API 越权：错误的工作区、viewer 不能 manage
- **端到端脚本** `scripts/e2e-m5-connections.ts`，加 npm script `e2e:m5:connections`，需要跑通以下场景：
  1. AppSecret 类：fixture pack 收到正确凭据并完成调用。之后在 `run_events`、`tool_calls`、worker / gateway / runner 日志、API 响应中按凭据原文检索，命中数为 **0**。
  2. 浏览器登录：任务进入 `awaiting_user_action` → 用一次性链接打开代理 → 自动化完成 fixture 网站登录 → Connection 变为 `active` → 任务回到 `running` 并完成。第二个任务复用这个会话，不需要再次登录。
  3. 越权：上面第 4 条列出的各种情况全部被拒绝。
  4. 吊销后再用这个 Connection：明确失败，并返回 `CONNECTION_REVOKED`。
- 以下全部通过：`npm run verify`、`npm run test:integration`、`mvn -q test`、V7 重复执行。
- 在 `docs/milestones/M5-supervisor-and-writes.md` 末尾追加进度记录。

## 文件归属（防止和 Claude、DeepSeek 冲突）

你独占：

- `packages/secrets/**`（新）
- `packages/contracts/src/connection.ts`（新）
- `packages/db/src/connections.ts`（新），以及时间戳 ≥ `1793260800000` 的迁移
- `apps/api/src/connection-routes.ts`，以及你新建的 live-view 文件或 `apps/live-view/**`
- `apps/tool-gateway/**`，`src/caller-context.ts` 除外
- `apps/pack-runner/**`
- `infra/compose.yaml`：新增 `openbao`、`steel`、live-view 服务；`tool-gateway`、`pack-runner` 服务的环境变量与网络
- `infra/openbao/**`、`infra/steel/**`
- `tests/fixtures/**` 下你新建的子目录
- `scripts/e2e-m5-connections.ts`
- `platforms/admin/scaffold-system/sql/V7__*`
- `WorkspaceService.java`、`SystemPermissionResolver.java`（确有必要时）及相应 Java 测试
- `docs/milestones/M4-interfaces.md` 新增的 §7
- `docs/milestones/M5-supervisor-and-writes.md` 末尾的进度记录

Claude 同时在做 5.1 orchestration MCP 和 5.2 自动化，下面这些**你不要修改**：

- `apps/orchestrator/**`
- `packages/core/**`
- `packages/contracts/src/task.ts`、`orchestration.ts`、`automation.ts`
- `packages/db/src/tasks.ts`、`automations.ts`，以及时间戳 < `1793260800000` 的新迁移
- `apps/api/src/orchestration/**`、`apps/api/src/user-action-routes.ts`
- `apps/tool-gateway/src/caller-context.ts`
- `packs/orchestration/**`

`apps/api/src/app.ts` 两边都要改：你**只能**增加注册路由的那一两行，冲突由 Claude 在合并时处理。

`packages/contracts/src/index.ts`、`packages/db/src/index.ts` 只能追加 `export` 行。

DeepSeek 在做 `platforms/admin/scaffold-vue/**`、`mock-server/**`，以及 scaffold-system 的租户管理（`V6__*`、新的 `*AdminService`），这些你都不要修改。

## 禁止

- 不 push，不 rebase。在 `m5/connections` 分支上分几次小提交，commit message 用英文，格式为 `feat(M5/connections): ...`。
- 不提交 `.env`、密钥、OpenBao 的 root token / unseal key、日志、浏览器 profile。
- 不接真实的第三方账号；不写任何绕过验证码或风控的代码。
- OpenBao 不可用时**明确失败**，不能退回把凭据存进 Postgres 或环境变量。
- 遇到设计上的问题，写进 `docs/tasks/M4-handoff.md`，然后停下来说明，不要自行变通。
