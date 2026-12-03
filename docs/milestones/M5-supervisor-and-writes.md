# M5 总 Agent、自动化与写操作

- 状态：**进行中**（5.1、5.2、5.3 已完成；5.4、5.5 由 Codex 开发；5.6–5.9 待定）
- 平台：③ Agent 执行平台、④ 能力平台
- 覆盖需求：G4、R02、R04、R11、R12、R16；约束 C5

2026-11-01 扩展衔接：本文的现有 TaskWorkflow／线性 AutomationWorkflow／Schedules／审批实现继续保留。员工群聊、版本化图、后台 Routine、webhook、分支回执与新完成策略由 [E 开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md) 扩展；旧任务和旧自动化默认 `verified`，历史审批与测试记录不改义。

## 1. 目标

1. **总 Agent + 专项 Agent + 自动化**（R12）：用户只面对一个总 Agent，由它派发子任务、汇总结果，并能把计划保存为定时自动化。
2. **写操作可审批、可定时**（R04）：写类和执行类工具调用被 Tool Gateway 挂起，经 Temporal Signal 进入审批，批准后才真正执行；定时用 Temporal Schedules。
3. **真实账号代操作**（G4）：公众号、小红书发布全链路（测试账号）；登录由用户在实时画面里亲自完成。
4. **REA 集成**（R11）：`rea` Pack 在最强隔离下运行，execute 类工具必须审批，安装时要声明授权。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| orchestration MCP 工具集；子工作流；AutomationWorkflow；Schedules；审批挂起与释放；Steel 浏览器与实时画面；浏览器会话 Connection（OpenBao）；`wechat-mp`、`xiaohongshu`、`rea` 三个 Pack | 审批的完整 UI（M6；M5 提供 API 和最小页面）；视频 Pack（MVP 后） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| 公众号发布 | wenyan-mcp（`caol64/wenyan-mcp`） | Apache-2.0（M5 时核对 LICENSE） |
| 小红书 | xiaohongshu-mcp（`xpzouying/xiaohongshu-mcp`）或 social-auto-upload（`dreammis/social-auto-upload`） | 待核（按 C3 把关） |
| 浏览器与实时画面 | Steel Browser（`steel-dev/steel-browser`） | Apache-2.0 |
| 逆向分析 | `packs/rea/upstream`（REA 6.8.0） | MIT；第三方依赖待核 |
| 开源分析引擎 | Ghidra、JADX | Apache-2.0 |
| 密钥 | OpenBao | MPL-2.0 |

## 4. 设计

### 4.1 orchestration MCP（`apps/api` 提供，挂在 Tool Gateway 后面）

| 工具 | 实现 |
| --- | --- |
| `catalog.search` | 查询工作区内已安装的 AgentProfile、Pack、自动化模板 |
| `task.spawn` | 启动子工作流（`taskWorkflow`，parent = 当前任务）；预算从父任务剩余预算中划拨；grants 取交集；深度不超过 2 |
| `task.await` / `task.status` | 查询子工作流 |
| `automation.save` | 保存为 AutomationTemplate（状态为待确认）；用户确认后创建 Temporal Schedule |
| `user.ask` | 发送 `userActionRequested` Signal |

父任务校验：子任务中有失败的，父任务最多 `partial`；取消会级联。

### 4.2 AutomationWorkflow

```yaml
# 示例：每周一 9 点发布已审批的草稿
name: weekly-publish
schedule: "0 9 * * 1"
steps:
  - tool: wechat-mp.publish_article
    input: { draftId: "{{ inputs.draftId }}" }
  - task: { agentProfile: content-writer, instruction: "把文章改写成小红书笔记" }
  - tool: xiaohongshu.publish_note
    input: { from: "{{ steps[1].artifacts[0] }}" }
```

每一步都经过 Tool Gateway（审批策略照常生效）；模板变量只做字段替换，不执行代码。

### 4.3 审批挂起

```text
Agent 调用写工具 → Policy 判定需要审批 → 写 approvals(pending) → Signal approvalRequested
→ Policy 挂起这次 MCP 请求（长轮询，或者返回“处理中”让 Agent 等待，具体由 M3 Spike 的结论决定）
→ 用户批准 → Workflow 调用 resolveApproval → Policy 放行，用同一个幂等 key 执行
→ 拒绝 / 过期 → 返回明确的错误给 Agent
```

### 4.4 真实账号与浏览器

- Connection 类型 `browser_session`：Steel 会话保存的 cookie / storage 加密存入 OpenBao；每次 Run 按 Connection 恢复。
- 登录：Pack 返回 `needs_user_action(login)` → 工作台显示 Steel 实时画面（Dravion 签发一次性访问令牌做代理，**Steel 自带的调试 URL 不直接暴露给用户**）→ 用户扫码 → Signal `userActionDone`。
- 频率上限：按 Connection 和平台设置（例如小红书每天最多 N 篇），在 Policy 中强制执行。

### 4.5 REA Pack

- 镜像 `packs/rea/Dockerfile`：Debian + Node 24 + REA（从 `upstream` 构建）+ Ghidra + JADX + procps；不含 Hopper 和 IDA。
- 运行方式：独立沙箱，gVisor（本地没有 gVisor 时，**不允许降级**，直接拒绝运行 REA 的 execute 类工具），禁止出网，以只读方式挂载 Run 的 `/workspace`。
- 清单：`defaultEffect: read`；`capture_*`、`adb_*` 等按名称模式标为 `execute`；`attestation: reverse-engineering-authorized`。

## 5. 任务清单

| # | 任务 | 验收 |
| --- | --- | --- |
| 5.1 | orchestration MCP + 子工作流 | 测试：预算划拨、权限交集、深度限制、级联取消、父任务 partial |
| 5.2 | AutomationWorkflow + Schedules | 时间跳跃测试：按计划触发，每一步都经过网关 |
| 5.3 | 审批挂起 / 释放 | 端到端：批准后执行，拒绝 / 过期不执行（以 MCP server 侧收到的调用次数为准） |
| 5.4 | OpenBao + Connection | 凭据不出现在事件、日志和 Agent 的上下文中 |
| 5.5 | Steel + 实时画面代理 | 未授权访问画面被拒绝 |
| 5.6 | `wechat-mp` Pack | 测试号：草稿 → 审批 → 发布 |
| 5.7 | `xiaohongshu` Pack | 测试账号：扫码登录 → 审批 → 发布；频率上限生效 |
| 5.8 | `rea` Pack | 授权样本分析成功；execute 类工具未审批时不执行；出网被阻断 |
| 5.9 | 总 Agent 端到端 | “调研 → 写稿 → 审批 → 定时发布”全链路 |

## 6. 验收标准

5.9 全链路通过；所有写和执行操作都有审批记录与审计；任何负面测试中都没有发生未经批准的发布或执行。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 小红书风控、封号 | 测试账号；频率上限；用户亲自登录；不做任何绕过 |
| 小红书 MCP 的许可不明 | 按 C3 把关；必要时自己写最小实现（参考公开文档，不拷贝许可不明的代码） |
| REA 依赖的原生工具镜像体积大 | 多阶段构建；按需构建变体（只装 JS / .NET 分析等） |
| 总 Agent 规划质量依赖模型 | 先用模板化的系统指令；派发次数计入预算 |

## 8. 需要用户提供

公众号测试号的 AppID/Secret；小红书测试账号；REA 分析样本（你有权分析的文件）。

## 9. 进度记录

### 2026-10-28 · 5.3 审批挂起 / 释放：实施前核对，待权限依赖明确

- `m5/approvals` 已核实基于最新远端 `main`（`da50973`）。
- 发现 V5 SQL 无法单独赋予普通用户审批权限：Java 会过滤菜单中的 `dravion:*`，再从尚未包含审批权限的固定角色清单生成访问令牌。
- 证据、最小 Java 修改范围和验收条件已记录在 `docs/tasks/M4-handoff.md` 的同日 M5 条目；按任务书要求停在实施前，等待明确 Java Service 与测试的修改归属。
- 本次仅更新交接与进度文档；5.3 功能未实现，未运行 M5 验收测试，阶段状态不变。

### 2026-10-28 · 5.3 审批挂起 / 释放：完成

- 对应 R04、ADR-001 / 013 / 014；交付分支为 `m5/approvals`。任务书同日补充授权已覆盖 Java 角色映射和测试，前述权限依赖已补齐；`M4-handoff.md` 的历史条目按任务书约定由 Claude 在合并时标记。此记录覆盖 5.3，其余 M5 条目仍待实现。
- 新增审批契约、Postgres 迁移与强制 RLS，按 `(run_id, call_key)` 复用审批。待审批工具调用预留预算；批准后的执行领取与结果重放共用 Run 行锁，竞争请求只会有一个执行者，拒绝 / 过期不占实际调用用量。
- Gateway 创建 pending 记录后通知 Temporal；带 `progressToken` 时每 10 秒发送进度、每 250 毫秒读取状态，数据库慢读不阻断进度或断开处理；无 token 时返回带审批 ID 和原幂等键的 `APPROVAL_PENDING`。信号发送失败返回 `APPROVAL_UNAVAILABLE`，同一记录可重试。
- Workflow 为每条审批独立计时，唯一负责经 activity 写入批准 / 拒绝 / 过期。重复与晚到决定不重新放行；Run 结束、取消和异常退出会清理挂起审批。恢复 `running` 后仍经过 verifier 决定任务结果。
- 三个审批 API 已注册，支持分页、详情和敏感决定；决定只发信号，已处理返回 409，跨工作区返回 404。沿用 RS256 权限码和 introspect，并复用已有工作区接口校验实时角色，覆盖“在 A 是 owner、在 B 是 viewer”及成员降级 / 移除的边界。
- V5 SQL 登记两个权限按钮；Java 登录与刷新中 owner / member 拥有查询和决定权限，viewer 只有查询权限，菜单授权不能提高 viewer 权限。前端契约已追加到 `M4-interfaces.md` §6。
- `tests/fixtures/packs/notes` 提供测试专用 stdio MCP server，以追加文件记录服务端实际收到的调用。新增 `npm run e2e:m5:approval`，复用生产 Gateway 持久化适配器、审批 activities 和 Workflow；用 MCP 客户端模拟 Agent、临时 RS256 身份接口，连接真实 Temporal worker / 服务与 Postgres。任务产物为真实写出的调用 transcript，由生产 `verifyGeneric` 校验。

验收结果：

| 验证 | 结果 |
| --- | --- |
| `npm run verify` | 边界、许可、类型检查通过；13 个文件、107 项测试通过（13.98 秒，外部硬超时 60 秒） |
| `npm run test:integration` | 真实 Postgres 等依赖，7 个文件、36 项测试通过（10.17 秒） |
| Java `mvn -q test` | 专用 MySQL 8.4 / Redis 7，22 个测试类、80 项通过，无失败 / 错误 / 跳过，外部硬超时 60 秒 |
| Java `mvn -q -DskipTests package` | 打包通过 |
| V5 重复执行 | 连续执行两次后仍为 2 项权限、6 项角色授权 |
| Temporal 时间跳跃 | 1 小时审批超时、相隔 30 分钟的两个审批独立过期、晚到决定忽略；仅将长时 `runAgent` 替换为测试信号等待，实际 Workflow 计时器与投影 activities 正常执行 |
| Gateway 生产镜像 | 本地构建成功；隔离、只读容器内成功加载 Temporal / Gateway 模块，以非 root 运行，未包含 notes fixture 或 `.env` |

最终端到端结果（2026-10-28，三种场景全部通过）：

| 决定 | MCP server 实际调用次数 | 审批终态 |
| --- | --- | --- |
| 批准 | **1**，同 key 再次请求重放结果 | `approved` |
| 拒绝 | **0** | `rejected` |
| 超时 | **0** | `expired` |

三条任务路径均为 `queued → running → awaiting_approval → running → verifying → completed`；各场景均验证无进度 token 的首次请求、携带进度的同 key 重试、唯一审批记录与重复决定 409。拒绝 / 过期场景的任务完成指测试 transcript 通过校验，工具仍然没有执行。

可选的真实 Pi 批准场景本轮未执行：notes 仅注册在隔离测试 Gateway，尚未配置现有 Pi 沙箱到该测试 Gateway 的访问；本轮端到端使用任务书指定的 MCP 客户端模拟 Agent，不调用模型。

验证结束后已清理本次创建的三个测试容器、临时镜像、私钥与测试环境目录、占位 `.env` 和临时日志；未遗留测试 worker / MCP server 进程。

### 2026-10-28 · 5.3 补充验收：真实 Pi 批准场景完成

- 基于已合并的 `main`（`2698a7e`）补充，仍在 `m5/approvals` 交付。此前未执行的可选 Pi 验收现已通过。
- 新用法：`npm run e2e:m5:approval -- --pi`。在默认三个 MCP 场景之后，再启动真实 Pi / ACP 沙箱，使用现有模型网关和生产 `createTaskActivities`。需要 Docker Desktop 的 `host.docker.internal`、已安装的 Pi 镜像及有效的 worker / 模型网关配置；未指定 `--pi` 时仍只运行模拟 Agent 的三个场景。
- 测试使用独立 Postgres、内部 Docker 网络和仅连接两个网关的临时桥接容器；notes 仍由测试 Gateway 注册，夹具位于 `tests/fixtures`，沿用 `.dockerignore` 排除规则。Pi 的模型访问使用生产代码创建的限额 Run 凭据，测试产物使用显式指定的本地存储。
- 实测审批保持 `pending` **65.635 秒**（依据数据库请求与决定时间），超过 Pi 默认 60 秒 MCP 超时。期间任务保持 `awaiting_approval`，持续读取审批投影，只有一条审批，MCP server 收到的写调用为 **0 次**；API 批准后实际执行 **1 次**，Pi 未重启。
- Pi 写出 `receipt.txt`，经生产 verifier 校验后任务完成；路径为 `queued → running → awaiting_approval → running → verifying → completed`。实际模型为 `deepseek-v4-flash`，记录模型用量 **1069 配额单位**；Run 凭据已释放，Pi 沙箱已删除。
- 隔离证据：本机沿用已有 `DRAVION_SANDBOX_ALLOW_RUNC=true` 配置，运行事件记录 `runtime=runc, degraded=true`。这是本地开发模式的验收，不代表已验证 gVisor 隔离。
- 同次运行中默认批准 / 拒绝 / 过期场景仍为 **1 / 0 / 0 次**。额外严格检查 E2E 脚本及夹具的 TypeScript 类型并通过；`npm run verify` 再次通过，13 个文件、107 项测试（14.90 秒，外部硬超时 60 秒）。
- 验收后已清理本次数据库容器、桥接容器、内部网络、临时环境目录、占位 `.env` 和日志。

### 2026-10-28 · 5.1 orchestration MCP 与子任务：完成（Claude）

对应 R12、ADR-001 / 005 / 014，直接提交在 `main` 上。

**调用者身份**

- Tool Gateway 新增 `callerContext`：只发给 manifest 中声明了 `callerContext: true` 的 streamable-http server。
- 每次调用附带一个 60 秒有效的 HS256 断言，内容包括 Run、任务、工作区、工具名和幂等键。
- 这个断言由 Gateway 自己签发，Agent 看不到，也无法伪造：Agent 自己在 `_meta` 里放的断言不会被转发。

**orchestration Pack**

- `packs/orchestration` 提供五个工具：`catalog_search`、`task_spawn`、`task_status`、`task_await`、`user_ask`。
- 服务端是 API 进程内的独立端口（`DRAVION_DELEGATION_PORT`，不映射到主机）。
- 按 ADR-005，核心代码不认识这个 Pack 的名字：核心侧统一叫 delegation，服务端只校验自己的工具名，不关心它被安装成哪个 Pack。

**子任务由父 Workflow 决定**

`task_spawn` 是对父 Workflow 的一个 Temporal Update（`spawnChild`），用幂等键去重。

- **同步校验**（validator，被拒绝的请求不进入历史）：
  - 父任务正在运行，且调用方是当前 Run；
  - 子任务要用的 Pack 必须是父任务已有的 Pack 的子集；
  - 深度不超过 2，否则返回 `DEPTH_EXCEEDED`。
- **划拨预算**：activity `reserveChild` 在 Run 行锁内检查父 Run 的剩余量，三项都要满足：
  - 模型 token：上限 − 已用 − 已划拨；
  - 工具调用次数：上限 − 已调用 − 已划拨；
  - 墙钟时间：剩余时间。
  
  通过后在同一事务内写入子任务行和 `budget_allocations`（强制 RLS，只能追加），再用 `capTotalQuota` 把父 Run 在 new-api 的令牌总额度压到“上限 − 已划拨”。工具调用准入也会计入已划拨的次数，所以父任务加所有子任务的总消耗不会超过父任务的预算。
- **启动子工作流**：`startChild`，子任务 `maxAttempts = 1`（预算只够一个 Run）。
- **父任务结束时**：
  - 先取消并等待还没结束的子任务；
  - 只要有子任务没有完成，父任务最多是 `partial`，原因里列出这些子任务；
  - 取消父任务时级联取消子任务。

**用户提问**

- `user_ask` 通过已有的 `userActionRequested` 信号提问。同一个 actionId 重复提问会被去重。
- `userActionDone` 可以带回答，Workflow 用 `userAction` 查询把回答交给提问的 Agent。
- 新增用户操作 API，契约见 `M4-interfaces.md` §8。

**compose 与其他改动**

- `api` 增加 `DRAVION_DELEGATION_PORT`、`DRAVION_CALLER_CONTEXT_SECRET`。
- `tool-gateway` 增加 `DRAVION_CALLER_CONTEXT_SECRET`。
- `compose.env.example` 增加 `CALLER_CONTEXT_SECRET`。
- 迁移文件 `1793174400000_task-children.sql`。

验收结果：

| 验证 | 结果 |
| --- | --- |
| `npm run verify` | 边界检查（2 个 Pack）、许可、类型检查通过；15 个文件、120 项测试通过 |
| `npm run test:integration` | 在临时独立的 Postgres 16 上运行（避免新迁移影响 Codex 和 DeepSeek 正在用的开发库），10 个文件、49 项测试通过 |
| Workflow（Temporal 测试服务） | 划拨并启动子任务，重复请求只划拨一次；超出权限、深度、非当前 Run 时拒绝且不划拨；划拨失败时不启动子任务；子任务失败时父任务为 partial；父任务取消时级联取消；父任务结束时取消遗留的子任务并判为 partial；提问去重和回答 |
| 预算账本（真实 Postgres） | 划拨扣除父任务已用和已划拨的量，可重复执行；划拨的工具调用次数计入父 Run 的准入；父 Run 不在运行时拒绝；RLS 隔离，`UPDATE` 被拒绝 |
| new-api（真实开发实例） | 把总额度压到已用量后，下一次调用被拒绝；调高后恢复，模型白名单保留 |
| delegation MCP（真实 Postgres） | 没有断言、或断言是为其他工具签发的，一律拒绝；`catalog_search` 只列出父任务可以下放的 Pack；只能查看自己的子任务；`task_await` 能等到结束，也能按超时返回；`user_ask` 能拿到回答，超时明确失败 |
| 用户操作 API | viewer 只能读；无权限、混合角色、会话已吊销、跨工作区一律拒绝；回答超长返回 400；不存在的操作返回 404；重复回答返回 409 |

已知限制：

- `capTotalQuota` 先读后写。如果父 Run 恰好有一笔模型调用在读写之间结算，这笔不会被再次扣减，偏差最多一次请求的费用。代码注释里写明了这一点。
- 还没有用真实 Pi 跑总 Agent 端到端。这属于 5.9，届时用真实模型验证规划质量。

### 2026-10-28 · 5.2 AutomationWorkflow 与定时调度：完成（Claude）

对应 R04、R12、ADR-001 / 005，直接提交在 `main` 上。

**每一步都是一个任务**

- 自动化执行一次（称为一次 fire）时，按顺序把每一步作为一个普通的 TaskWorkflow 子工作流运行：
  - 任务 id 为 `<fire id>.s<n>`；
  - `tasks.automation_id` 记录它属于哪个自动化；
  - `maxAttempts = 1`，避免重复发布。
- **工具步骤**：
  - 不经过 Agent 和模型（`agentProfileId = dravion.tool`，`TaskSpec.toolCall` 写明工具和参数）；
  - activity `callTool` 以这个任务的 Run 身份、带 Run token 调用 Tool Gateway。所以 Policy、审批、预算、审计、结果重放全部照常生效。这里的 Run token 只包含这一步用到的那个 Pack；
  - 需要审批时，Gateway 会一直挂住这次调用，直到有决定；任务状态照常变成 `awaiting_approval`；
  - 这个 activity 不重试：Worker 崩溃时这一步直接失败，而不是冒险再写一次。调用还带有由任务 id 生成的幂等键。
- **任务步骤**：与普通任务一样，由 Agent 执行并通过产物校验。
- 第一个没有完成的步骤会结束这次 fire，后面的步骤不再运行。

**模板**

- 写法：`{{ inputs.x }}`、`{{ steps[n].output... }}`（工具结果）、`{{ steps[n].artifacts[i] }}`（产物 key）。
- 只做字段替换：
  - 整串只有一个占位符时，替换为原值，保留原类型；
  - 嵌在长字符串里时，替换为文本；
  - 不执行任何代码；替换进去的内容不会再被当作模板解析；
  - 只能引用前面已经运行过的步骤；
  - 路径不存在时，这次 fire 失败，原因是 `TEMPLATE_ERROR`。

**保存与确认**

- orchestration Pack 新增工具 `automation_save`（effect 为 write，不需要审批：用户确认就相当于审批）。保存时检查：
  - 步骤只能使用保存它的任务已有的 Pack 和已知 Agent；
  - 工具必须存在；
  - 一次 fire 的模型 token 和工具调用总量不能超过保存它的任务的预算。
- 保存后状态是 `pending_confirmation`。同一次调用重试（相同幂等键）返回同一个自动化。`catalog_search` 也会列出自动化。
- API（契约见 `M4-interfaces.md` §10）：
  - 列表、详情；
  - `confirm`、`pause`、`resume`、`archive`；
  - `runs`（立即运行一次）。
  
  写操作需要 `dravion:automation:manage`，属于敏感操作，并会实时核对用户在当前工作区仍是 owner 或 member。权限码由 Codex 的 V7 登记。

**数据库状态决定能不能触发，Schedule 只负责时间**

- 每个自动化对应一个 Temporal Schedule（`automation:<id>`），重叠策略为 SKIP。
- 每次 fire 都会重新读取数据库，只有 `active` 才会运行，否则以 `skipped` 结束。
- 修改状态时先写数据库，再同步 Schedule。Schedule 同步失败时返回 `503 SCHEDULE_UNAVAILABLE`，重试即可修复；即使残留了一个 Schedule，它也只能触发出 `skipped`。
- 迁移文件 `1793178000000_automations.sql`。

验收结果：

| 验证 | 结果 |
| --- | --- |
| 时间跳跃测试（`automation-workflow.test.ts`） | 步骤按顺序作为任务运行，工具步骤不经过 Agent，上一步的输出和产物传给下一步；失败即停；非 active 状态不运行；模板错误和未授权的 Pack 被拒绝 |
| 计划触发（本地 Temporal dev server） | cron `0 9 * * 1` 的下次触发时间都是周一 09:00 UTC；秒级间隔下真实触发了至少 2 次，每次都跑完全部步骤；手动触发按 fire key 去重 |
| 端到端（`automation-gateway.integration.test.ts`：真实 Gateway、Postgres、TaskWorkflow，Pack 侧用测试服务端计数） | Schedule 触发后，两个步骤都是经过审计的 Gateway 调用；写操作在批准前执行 0 次、批准后执行 1 次，并且收到了上一步的输出；拒绝时 Pack 侧收到 0 次调用，这次 fire 以 `APPROVAL_REJECTED` 失败；暂停后触发不运行任何步骤 |
| `automation_save` 与 API 集成测试 | 重试幂等；越权 Pack、未知工具、伪装成 `dravion.tool` 的 profile、预算超限、多余字段都被拒绝；确认前不能运行或暂停；viewer、"在本工作区只是 viewer"的用户、已吊销的会话都被拒绝；Schedule 不可用时返回 503，重试后修复 |
| `npm run verify` | 17 个文件、130 项测试通过 |
| 集成测试（临时 Postgres） | 12 个文件、55 项测试通过 |

已知限制：

- Temporal 的时间跳跃测试服务器不支持 Schedule，所以计划触发改用本地 dev server 实时验证（间隔为秒级）；首次运行需要下载 Temporal CLI。
- 产物在步骤之间只传 key，工具拿不到产物内容。5.6 / 5.7 的发布工具需要读取产物时，再增加受控的读取方式（例如短时有效的下载地址）。
- 每次 fire 的总预算按保存时的任务预算核定；墙钟时间没有纳入总量检查，每一步各自有上限。

### 2026-10-29 · 5.4 / 5.5 Connection 与浏览器登录：分支验收完成（Codex）

对应 G4、R04、R16，交付分支为 `m5/connections`。本记录覆盖任务书 `docs/tasks/M5-codex-connections.md` 的 Connection / OpenBao / Steel 基础能力；5.6–5.9 不在本次交付范围内。

- Connection 元数据在 Postgres 中按工作区强制 RLS；AppSecret 和浏览器会话只写入 OpenBao KV v2。Gateway 使用只读 AppRole，按 Run / Pack / server 的绑定读取凭据；runner 只收到本 Run 所需的凭据，没有 OpenBao 通用权限。吊销后删除全部 KV 版本，已缓存的会话和结果重放也必须重新检查吊销状态。
- 实时画面代理签发绑定用户、工作区、任务和 action 的一次性短时链接。代理仅提供 JPEG 画面和受限输入，Steel 无主机端口，Agent 沙箱不能访问其 API / CDP。登录保存后更新 Connection，并使画面会话失效。
- OpenBao 默认使用 Raft 持久化并保持封存；显式 dev 模式要求临时 root token。新增启动回归实际挂载生产启动脚本和配置，验证初始化前封存、数据跨重启保留、重启重新封存、dev 使用内存存储、缺少 dev token 时拒绝启动。探针仅重试明确的本地连接拒绝，CLI / Docker 错误和无效 JSON 直接失败。
- 测试夹具按数字版本顺序执行所有 `V<number>__*.sql`，覆盖合并后的迁移。E2E 脚本已适配当前 `TaskActivities`：状态投影不透传返回值，幂等键支持普通字符串，误调自动化步骤或子任务 activity 会明确报错。

本轮基于已包含 main 变更的分支版本 `d1d608e`，加本轮收尾改动重新验证，结果如下：

| 验证 | 结果 |
| --- | --- |
| `npm run verify` | 边界、许可、项目类型检查通过；22 个文件、144 项测试通过，测试耗时 15.55 秒；整个命令有 60 秒硬超时 |
| E2E 脚本与夹具严格类型检查 | 通过；命令见 `infra/openbao/README.md`，覆盖常规项目构建未包含的脚本 |
| `npm run test:integration` | 真实依赖回归：13 个文件、58 项测试通过，24.58 秒；Postgres / OpenBao 使用本次独立夹具，模型网关和 S3 使用已有回归配置 |
| Java `mvn -q test` | 独立 MySQL / Redis：24 个测试类、91 项通过，0 失败 / 错误 / 跳过；60 秒硬超时 |
| V7 重复执行 | 连续执行两次，仍为 4 项权限和 12 条角色授权，逐行比对未变化 |
| `npm run e2e:m5:connections -- --openbao-startup` | 五项启动与持久化检查通过；默认 E2E 也包含此检查 |
| `npm run e2e:m5:connections` | 真实 Temporal Workflow / worker、Postgres、OpenBao、Steel、Gateway、MCP runner 的下列场景全部通过 |

| 场景 | 实际结果 |
| --- | --- |
| AppSecret 注入 | fixture Pack 校验凭据成功，未获得平台密钥；试图把凭据作为工具结果输出时被拒绝；任务经 `verifying` 完成 |
| 浏览器登录 | `queued → running → awaiting_user_action → running → verifying → completed`；通过代理输入登录本地 fixture 站点，会话存入 OpenBao |
| 第二个任务复用会话 | `queued → running → verifying → completed`，没有再次请求登录 |
| 吊销后使用 | OpenBao 中的凭据已删除；缓存调用和新调用均返回 `CONNECTION_REVOKED`；新任务走 `queued → running → failed` |
| 越权与隔离 | 缺少 / 过期 / 重放令牌、其他用户 / 工作区、错误 origin、CDP 输入均被拒绝；主机和沙箱均不能直接访问 Steel |
| 凭据原文扫描 | 数据库事件 / 审计 / 元数据、API 响应、Agent 上下文、worker / gateway / runner 日志四类输出的命中数均为 **0** |

交付边界：

- 按原任务书的文件归属，`TaskSpec.connections` 的正式接入、登录用户操作 API 的完成校验及信号发送仍由合并方完成，接入点见 `docs/tasks/M4-handoff.md`。本分支 E2E 使用允许的显式任务绑定夹具和 Temporal 客户端发送 `userActionDone`，不能据此宣称主线工作台已完成接入。
- 验收使用本地登录站点和确定性 MCP 客户端，不接真实公众号 / 小红书账号，不调用模型 Agent。自托管 Steel 的单实例租约和 AppRole SecretID 的显式运维轮换限制见运行 README。
- 本轮已执行 `--cleanup`，删除专用容器、网络、匿名卷、私有测试目录和本轮 `.env`；未留下测试浏览器或 worker，原有基础服务保持运行。

