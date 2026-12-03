# M4 接口约定（三方并行开发的唯一依据）

- 状态：冻结（修改需三方同步，先改本文件再改代码）
- 适用：Codex（管理平台后端）、DeepSeek（管理平台前端）、Claude（Dravion API、存储、联调）
- 上游文档：`M4-admin-platform.md`

## 1. 分工与文件归属

每一方只改自己名下的路径。需要改别人名下的文件时，把需求写进 `docs/tasks/M4-handoff.md`，不直接修改。

| 角色 | 任务 | 分支 / 工作目录 | 独占路径 |
| --- | --- | --- | --- |
| Codex | 4.1 多租户、4.2 RS256 + JWKS + 刷新 + 吊销、admin 后端 Dockerfile | `m4/admin` → `../Dravion-wt/admin` | `platforms/admin/scaffold-system/**`，以及 `platforms/admin/changelog.md` 中的后端条目 |
| DeepSeek | 4.6 “Agent 平台”菜单与页面骨架、admin 前端 Dockerfile | `m4/console` → `../Dravion-wt/console` | `platforms/admin/scaffold-vue/**` |
| Claude | 4.3 compose `platform` profile、4.4 `apps/api`、4.5 SeaweedFS、4.7 越权测试、合并与联调 | `main`（主目录） | 其余全部路径，包括 `infra/**`、`apps/**`、`packages/**`、`tests/**`、`docs/**` |

规则：

- 不 push，不 rebase，也不改别人的分支。完成后在自己的分支上提交，由 Claude 合并。
- 每次提交前，跑通自己那部分的测试（见各自的任务书）。
- 发现本文件里的约定行不通时，**停下来**，写进 handoff 文件，不要自行改变约定。

## 2. 身份令牌（admin 签发，Dravion API 验签）

### 2.1 访问令牌

| 项 | 值 |
| --- | --- |
| 算法 | RS256，JWT header 必须带 `kid` |
| `iss` | `dravion-admin` |
| `aud` | `dravion-api` |
| 有效期 | 900 秒（`exp - iat`） |

| 声明 | 类型 | 说明 |
| --- | --- | --- |
| `sub` | string | 用户 ID（`sys_user.user_id` 转为字符串） |
| `username` | string | 登录名 |
| `tenant_id` | string | 租户 ID（`sys_tenant.tenant_id` 转为字符串），平台运营账号为 `"0"` |
| `workspace_ids` | string[] | 该用户所属工作区的 `workspace_key`，见 §3 |
| `perms` | string[] | 权限码，见 §4。超级管理员给出 `["*:*:*"]` |
| `jti` | string | UUID，用于吊销 |
| `iat` / `exp` | number | 秒 |

### 2.2 管理平台端点（Codex 实现）

| 端点 | 说明 |
| --- | --- |
| `GET /.well-known/jwks.json` | 无需鉴权。返回 `{ "keys": [JWK...] }`，每个 JWK 含 `kty`、`n`、`e`、`kid`、`alg: "RS256"`、`use: "sig"`。轮换期间同时列出新旧两把公钥 |
| 登录接口（沿用现有路径） | 响应在原有字段基础上增加 `refreshToken`、`expiresIn: 900` |
| `POST /auth/refresh` | 请求 `{ "refreshToken": "..." }`，返回新的访问令牌和新的刷新令牌，旧刷新令牌立即作废（一次性使用） |
| `POST /auth/introspect` | 请求头 `Authorization: Bearer <访问令牌>`，返回 `{ "active": boolean }`。令牌已吊销、已过期或签名无效时返回 `active: false`。HTTP 状态码始终为 200 |
| `GET /api/dravion/workspaces` | 当前用户可见的工作区：`[{ "workspaceKey", "name", "tenantId", "role" }]`。前端用它做工作区切换 |

- 私钥来自环境变量 `DRAVION_JWT_PRIVATE_KEYS_DIR` 指向的目录（PEM，文件名即 `kid`，例如 `2026-10.pem`），当前签名用哪一把由 `DRAVION_JWT_ACTIVE_KID` 指定。私钥不入库，也不提交。
- HMAC 过渡：配置项 `DRAVION_JWT_HMAC_ACCEPT_UNTIL`（ISO 日期，可为空）。为空时完全不接受 HMAC 令牌；不为空时，在该日期之前 admin 自身仍接受旧 HMAC 令牌。Dravion API **从不**接受 HMAC。
- 吊销：退出登录、停用用户或删除用户时，把 `jti` 写入 Redis，键 `dravion:revoked:<jti>`，TTL 等于令牌剩余有效期；停用用户时，该用户所有未过期令牌都要失效（可以记录 `dravion:user-revoked-before:<userId>` = 时间戳，introspect 时比较 `iat`）。

## 3. 租户与工作区

- `sys_workspace.workspace_key`：`ws_` 加 26 位小写 ULID，全局唯一，创建后不可修改。它就是 Dravion 侧 Postgres RLS 使用的 `workspace_id`。
- 角色：`platform_admin`（平台运营，跨租户）、`tenant_admin`（管理本租户）、`workspace_member`（工作区成员）。工作区内的角色存在 `sys_workspace_member.role`，取值 `owner | member | viewer`。

## 4. 权限码

| 权限码 | 含义 | `owner` | `member` | `viewer` |
| --- | --- | --- | --- | --- |
| `dravion:task:list` | 查看任务列表和详情、事件 | ✓ | ✓ | ✓ |
| `dravion:task:create` | 创建任务 | ✓ | ✓ | |
| `dravion:task:cancel` | 取消任务 | ✓ | ✓ | |
| `dravion:artifact:read` | 下载产物 | ✓ | ✓ | ✓ |
| `dravion:pack:list` | 查看已安装的 Pack | ✓ | ✓ | ✓ |
| `dravion:agent:list` | 查看 Agent 配置 | ✓ | ✓ | ✓ |
| `dravion:connection:list` | 查看连接（M7 实现，M4 只有菜单） | ✓ | ✓ | |

M4 的令牌按租户发放：`perms` 是用户所有工作区角色权限的并集。按工作区细分权限放到 M6。

前端菜单的权限码沿用 scaffold 的 `sys_menu.perms` 机制，菜单项使用上表中的权限码。

## 5. Dravion API（Claude 实现，前端调用）

- 地址：本地开发为 `http://localhost:8070`；前端通过 Vite 代理 `/dravion-api` 转发过去，环境变量为 `VITE_DRAVION_API_PROXY_TARGET`。
- 鉴权：`Authorization: Bearer <admin 签发的访问令牌>`。
- 响应**不使用** scaffold 的 `{code, message, data}` 包装：成功时直接返回 JSON，失败时返回 HTTP 状态码加 `{ "error": { "code": "TASK_NOT_FOUND", "message": "..." } }`。前端需要为 Dravion API 单独写一个客户端（`src/api/dravion.ts`），复用现有的 token 获取方式和 401 处理。

| 方法与路径 | 权限码 | 请求 | 响应 |
| --- | --- | --- | --- |
| `GET /v1/workspaces/{ws}/tasks?status=&limit=20&cursor=` | `dravion:task:list` | — | `{ "items": TaskSummary[], "nextCursor": string \| null }` |
| `POST /v1/workspaces/{ws}/tasks` | `dravion:task:create` | `CreateTask` | `201`，响应体为 `TaskSummary` |
| `GET /v1/workspaces/{ws}/tasks/{taskId}` | `dravion:task:list` | — | `TaskDetail` |
| `GET /v1/workspaces/{ws}/tasks/{taskId}/events` | `dravion:task:list` | `Accept: text/event-stream` | SSE，事件名 `run_event`，`data` 为 `RunEvent` JSON；任务结束时发送 `event: end` |
| `POST /v1/workspaces/{ws}/tasks/{taskId}/cancel` | `dravion:task:cancel` | — | `202` |
| `GET /v1/workspaces/{ws}/tasks/{taskId}/artifacts/{key}` | `dravion:artifact:read` | — | `{ "url": string, "expiresAt": string }`：短时有效的下载地址（S3 预签名或 API 自签），本身无需 Authorization 头，前端直接 `window.open(url)` |
| `GET /v1/packs` | `dravion:pack:list` | — | `[{ "name", "version", "title", "description", "tools": [{ "name", "effect" }] }]` |
| `GET /v1/agent-profiles` | `dravion:agent:list` | — | `[{ "id", "title", "image" }]` |
| `GET /openapi.json` | 无 | — | OpenAPI 3.1 |

```ts
// 与 packages/contracts/src/task.ts 的 TASK_STATUSES 一致
type TaskStatus = "created" | "queued" | "running" | "awaiting_approval" | "awaiting_user_action" | "verifying"
  | "completed" | "partial" | "failed" | "cancelled" | "rejected";

interface TaskSummary {
  taskId: string;
  status: TaskStatus;
  title: string;          // instruction 的前 80 个字符
  agentProfileId: string;
  packs: { name: string; version: string }[];
  reason: string | null;  // 失败或取消的原因
  createdAt: string;      // ISO 8601
  updatedAt: string;
}

interface TaskDetail extends TaskSummary {
  instruction: string;
  budget: { maxModelTokens: number; maxToolCalls: number; maxWallSeconds: number };
  attempt: number;
  artifacts: { key: string; size: number; sha256: string }[];
  usage: { modelTokens: number; toolCalls: number };
  transitions: { from: TaskStatus | null; to: TaskStatus; at: string; reason: string | null }[];
}

interface CreateTask {
  instruction: string;
  agentProfileId: string;             // 例如 "pi"
  packs: { name: string; version: string }[];
  input?: Record<string, unknown>;
  budget?: Partial<TaskDetail["budget"]>;
}
```

状态的中文显示：`created` 已创建、`queued` 排队中、`running` 运行中、`awaiting_approval` 待审批、`awaiting_user_action` 待用户操作、`verifying` 校验中、`completed` 已完成、`partial` 部分完成、`failed` 失败、`cancelled` 已取消、`rejected` 已拒绝。

前端在后端未完成前用 `platforms/admin/mock-server` 或本地 mock 数据开发，数据形状严格按上面的类型定义。

## 6. 审批 API（M5）

本节供 M6 审批中心使用。鉴权和错误包装沿用 §5；所有审批记录按工作区隔离，跨工作区读取或决定返回 `404 APPROVAL_NOT_FOUND`。

| 方法与路径 | 权限码 | 请求 | 成功响应 |
| --- | --- | --- | --- |
| `GET /v1/workspaces/{ws}/approvals?status=&limit=20&cursor=` | `dravion:approval:list` | 可选状态、页大小、游标 | `200 ApprovalPage` |
| `GET /v1/workspaces/{ws}/approvals/{approvalId}` | `dravion:approval:list` | — | `200 Approval` |
| `POST /v1/workspaces/{ws}/approvals/{approvalId}/decision` | `dravion:approval:decide` | `ApprovalDecision` | `202`，响应体 `null` |

```ts
type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";

interface Approval {
  approvalId: string;            // 审批标识
  workspaceId: string;           // 工作区标识
  taskId: string;                // 所属任务标识
  runId: string;                 // 本次运行标识
  toolCallId: string;            // 工具审计行标识，十进制字符串
  pack: string;                 // 工具包名
  tool: string;                 // 工具原名；网关名称为 pack + "__" + tool
  effect: "read" | "write" | "execute"; // 只读 / 写入 / 执行
  argsPreview: string;           // 参数文本预览，最多 1000 字符，可能为截断的 JSON
  argsDigest: string;            // 完整参数规范化后的 SHA-256 摘要
  callKey: string;               // 这次逻辑调用的幂等键
  summary: string;               // 工具与操作类别的摘要
  status: ApprovalStatus;        // 审批状态
  requestedAt: string;           // 请求时间，ISO 8601 UTC
  expiresAt: string;             // 截止时间，ISO 8601 UTC
  decidedBy: string | null;      // 决定者用户 ID；系统过期为 null
  decidedAt: string | null;      // 决定或系统过期的时间；待审批为 null
  comment: string | null;        // 决定备注
}

interface ApprovalPage {
  items: Approval[];
  nextCursor: string | null;
}

interface ApprovalDecision {
  decision: "approve" | "reject"; // 批准 / 拒绝
  comment?: string;              // 备注，最多 2000 字符，可为空
}
```

列表按 `(requestedAt, approvalId)` 倒序游标分页；`limit` 为 1–100，默认 20。`cursor` 是不透明字符串，客户端原样传回并保持筛选条件；`nextCursor: null` 表示没有下一页。`status` 只接受上述四种值。决定请求拒绝未声明的字段，决定者始终取已验证的访问令牌。

| 状态 | 中文名称 | 含义 |
| --- | --- | --- |
| `pending` | 待审批 | 工具尚未执行，等待人工决定或计时器到期 |
| `approved` | 已批准 | 允许原幂等键的调用进入执行；执行结果以工具审计为准 |
| `rejected` | 已拒绝 | 该次调用不能执行 |
| `expired` | 已过期 | 审批超时，或所属 Run 已结束 / 取消；该次调用不能执行 |

| 权限码 | owner | member | viewer |
| --- | --- | --- | --- |
| `dravion:approval:list`（查看审批） | ✓ | ✓ | ✓ |
| `dravion:approval:decide`（决定审批） | ✓ | ✓ | |

Java 的 V5 SQL 登记按钮，`WorkspaceService` 在登录和刷新时签发这两项权限。决定属于敏感操作：API 调用 `POST /auth/introspect`，并通过同一管理后端的 `GET /api/dravion/workspaces` 核对当前工作区仍为 owner / member。这样，§4 的 JWT 权限并集不会让“在 A 为 owner、在 B 为 viewer”的用户决定 B 的审批。此检查沿用已有身份接口，不增加令牌声明或部署配置。

| HTTP 状态 / 错误码 | 含义 |
| --- | --- |
| `400 VALIDATION_FAILED` | 参数、状态、页大小或决定请求不符合类型 |
| `400 INVALID_CURSOR` | 游标无法解析 |
| `401 UNAUTHENTICATED` / `TOKEN_REVOKED` | 令牌无效 / 已吊销 |
| `403 FORBIDDEN` | 缺少权限码，或当前工作区角色为 viewer |
| `404 APPROVAL_NOT_FOUND` | 审批不存在、跨工作区，或实时核对时成员关系已不存在 |
| `409 APPROVAL_NOT_PENDING` | 审批已处理，或所属工作流已结束 |
| `503 IDENTITY_UNAVAILABLE` | 身份服务不可用或返回无效数据，决定不会放行 |
| `500 INTERNAL` | 其他服务端错误 |

`202` 表示决定信号已受理。API 不改审批表，最终状态由 Workflow 经 activity 写入；客户端刷新详情直到状态变化。多个决定在审批仍 pending 时可能都被 API 受理，Workflow 只采用首先收到的有效决定；晚于截止时间、已处理或已结束 Run 的决定不会重新放行。期限来自 `TaskSpec.approvalTimeoutSeconds`，每条审批独立计时。所有挂起审批处理完后任务回到 `running`，审批过期本身不判定任务失败或成功，后续仍须经过产物校验。

Agent 调用的补充约定：带 MCP `progressToken` 的请求保持打开，Gateway 每 10 秒发送进度并每 250 毫秒读取状态；数据库读取阻塞不阻断进度通知。无进度 token 时返回 MCP `isError` 和 `structuredContent: {code, approvalId, callKey}`。错误码为 `APPROVAL_PENDING`、`APPROVAL_REJECTED`、`APPROVAL_EXPIRED`；信号发送失败为 `APPROVAL_UNAVAILABLE`，保留同一审批供重试。Agent 在 `_meta["dravion.dev/idempotency-key"]` 中传回原 `callKey` 以及原完整参数。未提供幂等键时，Gateway 为需要审批的调用生成新键并随结果返回；不同的新调用不会仅凭相同参数被合并。批准后的竞争请求复用现有 Run 行锁及结果重放，实际执行最多一次；拒绝和过期执行零次。

## 7. Connection 与实时画面 API（M5）

对应 5.4 / 5.5，替代 §4 中 Connection 在 M7 实现的占位说明。外部请求仍经过 Dravion API，内部转发到独立 `live-view` 服务；该服务复用 RS256 / JWKS、introspect 和目标工作区角色校验。响应沿用 §5 的直接 JSON / HTTP 错误包装。所有响应带 `Cache-Control: no-store`、`Referrer-Policy: no-referrer`；凭据和 OpenBao 内部路径不进入响应。

### 7.1 元数据、权限与接口

```ts
interface ConnectionInfo {
  connectionId: string;  // 连接标识，conn_ 前缀
  workspaceId: string;   // 所属工作区标识
  type: string;          // 凭据类型；browser_session 表示浏览器会话
  label: string;         // 用户设置的显示名称，1–120 字符
  status: "active" | "needs_login" | "revoked"; // 可用 / 待登录 / 已吊销
  createdBy: string;     // 创建者用户 ID
  createdAt: string;     // 创建时间，ISO 8601
  lastUsedAt: string | null; // 最近一次凭据读取时间，ISO 8601
}

interface CreateConnection {
  type: string;          // 小写字母开头，可含数字、下划线和短横线，最多 63 字符
  label: string;
  secret?: Record<string, string>; // 非浏览器类型必填，1–32 项；只能在请求中提交
}
```

创建 `browser_session` 时禁止传 `secret`，初始状态为 `needs_login`；其他类型须提供凭据，写入 OpenBao 成功后才为 `active`。非浏览器创建失败时保留可发现、可吊销的元数据，以便清理外部存储中的不确定写入。`revoked` 为终态，不能恢复；重新接入须创建新 Connection。

| 方法与路径 | 权限码 | 请求 | 成功响应 |
| --- | --- | --- | --- |
| `GET /v1/workspaces/{ws}/connections?limit=20&cursor=` | `dravion:connection:list` | 页大小 1–100，不透明游标 | `200 {items: ConnectionInfo[], nextCursor: string \| null}` |
| `GET /v1/workspaces/{ws}/connections/{connectionId}` | `dravion:connection:list` | — | `200 ConnectionInfo` |
| `POST /v1/workspaces/{ws}/connections` | `dravion:connection:manage` | `CreateConnection` | `201 ConnectionInfo` |
| `POST /v1/workspaces/{ws}/connections/{connectionId}/revoke` | `dravion:connection:manage` | — | `204` |
| `POST /v1/workspaces/{ws}/connections/{connectionId}/login` | `dravion:connection:manage` | `{taskId, actionId}` | `200 {url, expiresAt}`，一次性登录链接 |

列表按 `(createdAt, connectionId)` 倒序分页。Connection 只属于一个工作区；其他工作区按不存在处理。login 接口要求已存在该任务的有效登录 action，且调用者是 Connection 的创建者。owner / member 的管理权限允许管理工作区连接，但不会允许操作其他用户的登录画面。

| 权限码 | 中文含义 | owner | member | viewer |
| --- | --- | --- | --- | --- |
| `dravion:connection:list` | 查看账号连接 | ✓ | ✓ | ✓ |
| `dravion:connection:manage` | 创建 / 登录 / 吊销连接 | ✓ | ✓ | |
| `dravion:automation:list` | 查看自动化 | ✓ | ✓ | ✓ |
| `dravion:automation:manage` | 管理自动化 | ✓ | ✓ | |

这四项权限由 V7 SQL 登记，`WorkspaceService` 在登录与刷新时按工作区角色签发。写操作另外核对目标工作区的实时角色，不能通过其他工作区的 owner 身份取得当前 viewer 工作区的管理权。

### 7.2 TaskSpec 与 Pack 绑定

合并时由 TaskSpec 所属方加入顶层 `connections: ConnectionBindings.default([])`，并贯通任务创建 API。此分支只新增契约，不修改归其他协作者所有的 `task.ts`；完整接入清单见 `docs/tasks/M4-handoff.md`。

```ts
interface ConnectionBinding {
  pack: string;          // Pack 名称
  server: string;        // 该 Pack 中的 run-scoped server 名称
  type: string;          // 必须匹配清单与 Connection 的凭据类型
  connectionId: string;  // 同工作区的 Connection 标识
}
// TaskSpec.connections: ConnectionBinding[]，最多 64 项
// 同一 (pack, server, type) 只允许一个绑定。
```

清单通过 `connections: [{type, server?}]` 声明凭据需求，省略 server 则适用于全部 run-scoped server。Gateway 只读取数据库中任务的绑定，忽略 Agent 传入的 Connection `_meta`；不允许将凭据注入共享 server。本期凭据注入仅支持 stdio runner。缺少绑定、OpenBao 不可用或已吊销均明确失败，不跳过注入继续执行。吊销也阻止已缓存 MCP 会话和旧幂等键的结果重放。

Pack 请求登录时返回以下 `structuredContent`，登录地址须是清单允许的公开 HTTP(S)，不得含用户名、密码、查询参数或 fragment：

```json
{"status":"needs_user_action","kind":"login","connectionType":"browser_session","url":"https://example.com/login"}
```

Gateway 保存登录 action，向 Temporal 发 `userActionRequested`，给 Agent 的结果仅包含 `USER_ACTION_REQUIRED`、actionId 和 connectionId。登录地址、一次性链接、cookie / storage 与 Steel 调试地址均不提供给 Agent。登录保存并收到 `userActionDone` 后，用新的调用幂等键重试；Gateway 重新读取凭据并替换持有旧快照的进程。有效性仍由 Pack 的实际登录检查确认。

### 7.3 一次性链接与父窗口协议

链接 token 为 32 字节随机值，60 秒有效，绑定工作区、任务、action 与用户，数据库仅存 SHA-256。新链接会作废同 action / 用户之前未消费的链接；并发消费最多成功一次。token 位于 URL fragment，页面加载后立即移除，不进入请求路径或 referrer。

工作台使用同源 popup 或 iframe 打开 `url`，并保留窗口引用：

1. 登录窗口向父窗口发送 `{type: "dravion:live-view:ready"}`。
2. 父窗口检查 `event.origin === location.origin` 且 `event.source` 是刚打开的窗口，再通过 `postMessage({type: "dravion:live-view:auth", token: <当前访问令牌>}, location.origin)` 发送身份。访问令牌不放进 URL，不写浏览器持久存储。
3. 登录页向 `/live-view/{actionId}/consume` 提交 `{workspaceId, taskId, token: <一次性token>}`，携带 `Authorization: Bearer <身份令牌>`。服务端重新检查身份和实时工作区角色，原子消费票据，再签发 HttpOnly / SameSite=Strict cookie；HTTPS 时附加 Secure。cookie 仅限该 action 路径，最长 30 分钟，action 超时、任务结束、身份失效或吊销会提前失效。
4. 页面轮询 `/frame` 获得 JPEG，向 `/input` 发送鼠标或允许的键盘输入；所有写请求校验同源 Origin。服务端不接受 CDP 方法、任意导航、F12 或可伪造的 modifier / keyCode。
5. 用户点击“完成登录”，页面向 `/complete` 提交 `{}`。服务端保存 cookie / localStorage / sessionStorage，Connection 变为 `active`，关闭画面权限和 Steel 会话。页面清空画面、禁用按钮，向父窗口发送 `{type: "dravion:live-view:done", taskId, actionId}`。
6. 父窗口调用任务所属方提供的 `POST /v1/workspaces/{ws}/tasks/{taskId}/user-actions/{actionId}`，由该接口检查登录完成记录后发送 `userActionDone`。本分支 E2E 按任务书直接发送该 Signal；任务恢复接口及完整工作台不在本分支修改范围内。

只有静态登录页壳可以匿名加载；画面、输入与保存端点必须有有效会话。每次使用会检查数据库租约、身份会话、目标工作区角色和任务状态。一个 Steel 实例由数据库 advisory lock 限制为一个活动登录；占用时返回 `409 BROWSER_BUSY`，客户端应在稍后重新申请链接。

| HTTP 状态 / 错误码 | 含义 |
| --- | --- |
| `400 VALIDATION_FAILED` / `INVALID_CURSOR` | 参数、输入或游标不合法 |
| `401 UNAUTHENTICATED` / `TOKEN_REVOKED` | 身份令牌无效或已吊销 |
| `401 LIVE_VIEW_UNAUTHENTICATED` | 画面 cookie 缺失、无效或会话已结束 |
| `403 FORBIDDEN` / `LIVE_VIEW_ORIGIN_DENIED` | 权限、实时角色或 Origin 不允许 |
| `404 CONNECTION_NOT_FOUND` / `LOGIN_ACTION_NOT_FOUND` | 不存在、跨工作区或非绑定用户 |
| `409 CONNECTION_REVOKED` | 已吊销，不能继续使用或恢复 |
| `409 BROWSER_BUSY` / `LOGIN_NOT_COMPLETED` | 浏览器被占用，或尚无可保存的会话数据 |
| `410 LIVE_VIEW_TOKEN_INVALID` / `LOGIN_ACTION_EXPIRED` | 链接过期 / 重放，或任务不再接受登录 |
| `503 SECRETS_UNAVAILABLE` / `SECRETS_FORBIDDEN` / `STEEL_UNAVAILABLE` | 凭据或浏览器服务不可用，操作不放行 |
| `503 IDENTITY_UNAVAILABLE` / `CONNECTION_SERVICE_UNAVAILABLE` | 身份服务或内部代理不可用 |

吊销返回 503 时元数据可能已经为 `revoked`，调用者应再次执行 revoke，直到返回 204；这一步会永久删除 OpenBao 中该 Connection 的全部版本。错误响应只包含固定错误码，不回传第三方响应、凭据或敏感诊断。

## 8. 用户操作 API（M5，Claude 实现）

任务在两种情况下会等待用户，此时状态为 `awaiting_user_action`（待用户操作）：

- 总 Agent 调用 `user_ask` 向用户提问；
- Pack 需要用户登录（5.5）。

| 方法与路径 | 权限码 | 请求 | 成功响应 |
| --- | --- | --- | --- |
| `GET /v1/workspaces/{ws}/tasks/{taskId}/user-actions/current` | `dravion:task:list` | — | `200 UserAction` |
| `POST /v1/workspaces/{ws}/tasks/{taskId}/user-actions/{actionId}` | `dravion:task:create`（敏感操作，会调用 introspect；viewer 不能调用） | `{ answer?: string }`，最长 4000 字符 | `202` |

```ts
interface UserAction {
  actionId: string;                          // user_ask 的形如 "ask:<幂等键>"
  kind: "login" | "captcha" | "other";       // 提问为 other
  message: string;                           // 展示给用户的问题或说明
}
```

| HTTP 状态 / 错误码 | 含义 |
| --- | --- |
| `400 VALIDATION_FAILED` | 回答超长或参数不符合类型 |
| `401` / `403` | 与 §5 相同；会话已吊销返回 401 |
| `404 TASK_NOT_FOUND` | 任务不存在，或属于其他工作区 |
| `404 USER_ACTION_NOT_FOUND` | 任务当前没有等待用户，或没有这个 actionId |
| `409 USER_ACTION_DONE` | 这个操作已经完成 |
| `409 TASK_FINISHED` | 任务的 Workflow 已结束 |

`202` 表示信号已受理，API 不改任务状态。Workflow 记录回答后，任务回到 `running`，提问的 Agent 拿到回答。

同一个 actionId 只能回答一次。超过 `TaskSpec.userActionTimeoutSeconds` 未回答时，任务失败，原因是 `USER_ACTION_EXPIRED`。

一个任务同一时间只展示一个待处理的用户操作，后面的按顺序排队。

## 9. 子任务（M5，Claude 实现）

总 Agent 用 `task_spawn` 创建的子任务也是普通任务，§5 的接口全部适用。为了让前端能显示父子关系，§5 有两处扩展：

- `TaskSummary`（以及继承它的 `TaskDetail`）增加 `parentTaskId: string | null`。顶层任务为 `null`。子任务 id 的形式为 `<父任务 id>.c<序号>`，但前端不要靠解析 id 判断父子关系，只看这个字段。
- `GET /v1/workspaces/{ws}/tasks` 增加两个可选查询参数：
  - `parentTaskId=<id>`：只返回这个任务的直接子任务；
  - `topLevel=true`：只返回顶层任务。
  - 两个都不传时返回全部任务，与原来的行为一致。两个同时传返回 `400 VALIDATION_FAILED`。
  - 分页和排序与原来相同。

子任务最多嵌套 2 层；它的预算从父任务的预算中划出。父任务结束时，还没结束的子任务会被取消；只要有子任务没有完成，父任务最多是 `partial`。

## 10. 自动化 API（M5，Claude 实现）

总 Agent 用 `automation_save` 把计划保存为自动化，状态是**待确认**。用户确认之后，自动化才会按计划运行。M6 的模板库（6.5）用这些接口。鉴权和错误格式沿用 §5。

| 方法与路径 | 权限码 | 成功响应 |
| --- | --- | --- |
| `GET /v1/workspaces/{ws}/automations?status=&limit=20&cursor=` | `dravion:automation:list` | `200 { items: Automation[], nextCursor }`。不传 `status` 时不包含已归档的 |
| `GET /v1/workspaces/{ws}/automations/{id}` | `dravion:automation:list` | `200 Automation` |
| `POST .../automations/{id}/confirm` | `dravion:automation:manage` | `200 Automation`：`pending_confirmation` → `active` |
| `POST .../automations/{id}/pause` | 同上 | `active` → `paused` |
| `POST .../automations/{id}/resume` | 同上 | `paused` → `active` |
| `POST .../automations/{id}/archive` | 同上 | 任意未归档状态 → `archived`，不可恢复 |
| `POST .../automations/{id}/runs` | 同上 | `202 { fireId }`：立即运行一次。只有 `active` 可以运行。请求体可选 `{ requestId }`，相同的 `requestId` 只会运行一次 |

几点约定：

- `manage` 类操作都是敏感操作：会调用 introspect，并核对用户在当前工作区仍是 owner 或 member。
- 状态已经是目标状态时，直接返回成功，所以重试是安全的。

```ts
type AutomationStatus = "pending_confirmation" | "active" | "paused" | "archived";

interface Automation {
  automationId: string;
  name: string;
  status: AutomationStatus;
  definition: {
    name: string;
    schedule?: { cron: string; timezone: string };   // 五段 cron；没有就只能手动运行
    inputs: Record<string, unknown>;
    steps: Array<
      | { tool: string; input: Record<string, unknown>; maxWallSeconds?: number }   // tool 为 "<pack>__<tool>"
      | { task: { agentProfileId: string; instruction: string; packs: string[]; input: Record<string, unknown>;
                  budget: { maxModelTokens: number; maxToolCalls: number; maxWallSeconds: number } } }
    >;
  };
  packs: { name: string; version: string }[];   // 保存时冻结
  savedByTaskId: string;
  confirmedBy: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
```

| HTTP 状态 / 错误码 | 含义 |
| --- | --- |
| `404 AUTOMATION_NOT_FOUND` | 不存在，或属于其他工作区 |
| `409 AUTOMATION_STATE` | 当前状态不允许这个操作，例如待确认时暂停、归档后恢复、非 active 时运行 |
| `503 SCHEDULE_UNAVAILABLE` | 状态已经写入，但 Temporal Schedule 没有同步成功；重试同一个请求即可 |
| `503 AUTOMATIONS_UNAVAILABLE` | 这个部署没有配置调度 |

每次运行（fire）的每一步都是一个普通任务：

- 任务 id 为 `<fireId>.s<n>`；
- `agentProfileId` 为 `dravion.tool` 的是工具步骤；
- 这些任务会出现在任务列表里，审批也照常出现在审批中心。

按自动化或按 fire 筛选任务的接口，等 M6 需要时再加。

