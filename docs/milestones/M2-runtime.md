# M2 运行时与基础设施

- 状态：**已完成**（2026-10-28），提交 `614be7b`
- 平台：③ Agent 执行平台 + 共享基础设施
- 覆盖需求：G2、G6、R05、R13、R15

## 1. 目标

让**一个真实的现成 Agent**（Pi）在**隔离沙箱**里，由 TaskWorkflow 驱动完成一个真实任务，并把完整的事件、状态和产物写进数据库：

- 证明“复用任意 Agent”的路径可行（G2）：Dravion 只说 ACP 协议，不认识具体 Agent；
- 证明同一套编排能在单机用 compose 跑起来（G6、R05）；
- 落实“只有一个状态权威”：Temporal 决定，Postgres 只是投影。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| compose（Postgres + Temporal）、数据库包与 RLS、Docker 沙箱、ACP 运行时宿主、Pi Agent 镜像、`runAgent` 等 Activity 的真实实现、Worker 入口、端到端脚本、许可边界检查 | 模型网关（M3：本阶段 Agent 直接用 `.env` 里的 Key 访问中转站）、工具网关与 MCP（M3）、对象存储（M4：本阶段产物存本地目录）、多租户身份（M4） |

## 3. 复用（按 R13 先搜后写）

| 组件 | 来源 | 许可 | 用法 |
| --- | --- | --- | --- |
| Temporal + Postgres 编排 | `temporalio/samples-server` compose（拷贝到 `infra/temporal/upstream`，`dd5a3b5e8`） | MIT | 修了上游拼写错误 `$MAX_ATTdMPTS` |
| Agent | `@earendil-works/pi-coding-agent` 1.5.2 | MIT | 沙箱镜像内全局安装；2026-11-12 从 1.4.0 对齐到桌面固定版本 |
| ACP 适配器 | `pi-acp` 0.0.34（spawn `pi --mode rpc`，桥接 ACP） | MIT | 沙箱镜像内全局安装，作为容器入口 |
| ACP 客户端 | `@agentclientprotocol/sdk` 2.0.2 | Apache-2.0 | Runtime Host 使用 `ClientSideConnection` |
| Docker 控制 | `dockerode` 5 | Apache-2.0 | SandboxProvider |
| 数据库迁移 | `node-pg-migrate` 9、`pg` 8 | MIT | `packages/db` |
| 产物打包 | `tar-stream` | MIT | 从容器取出 `/workspace` |

## 4. 设计

### 4.1 基础设施（已完成，提交 `44c715f`）

- `infra/compose.yaml` 的 `core` profile：Postgres 16、temporal-admin-tools（建库）、Temporal Server 1.31.0、建命名空间、Temporal UI 2.49.1。
- 端口只绑定 127.0.0.1：Postgres `55432`、Temporal `7233`、UI `8233`。
- `dravion` 库有两个角色：`dravion_owner`（拥有 schema、执行迁移）和 `dravion_app`（运行时角色，`NOBYPASSRLS`）。
- 密码由脚本随机生成到 `infra/compose.env`（已被 git 忽略）；模板是 `infra/compose.env.example`。

### 4.2 数据库（`packages/db`）

| 表 | 关键列 | 说明 |
| --- | --- | --- |
| `tasks` | `task_id` PK、`workspace_id`、`status`、`spec` jsonb、`reason`、`updated_at` | 任务投影；创建时为 `created` |
| `task_transitions` | `(task_id, seq)` 唯一、`from_status`、`to_status`、`reason`、`at` | 状态迁移审计；`seq` 由 Workflow 生成，保证 Activity 重试时幂等 |
| `runs` | `run_id` PK、`task_id`、`attempt`、`status`、`outcome` jsonb、时间 | 一次 Agent 执行 |
| `run_events` | `(run_id, seq)` PK、`type`、`payload` jsonb、`at` | ACP 事件映射后的 RunEvent，追加写，冲突忽略 |
| `artifacts` | `(run_id, key)` PK、`sha256`、`content_type`、`bytes`、`storage_uri` | 产物索引 |

所有表都有 `workspace_id`，并 `ENABLE` + `FORCE ROW LEVEL SECURITY`；策略为 `workspace_id = current_setting('app.workspace_id')`。

**唯一的访问入口**：`withWorkspace(pool, workspaceId, fn)`，它在事务里执行 `set_config('app.workspace_id', $1, true)`。不提供绕过 RLS 的查询路径。

### 4.3 沙箱（`packages/sandbox`）

```ts
interface SandboxProvider {
  create(spec: SandboxSpec): Promise<Sandbox>;
}
interface Sandbox {
  readonly id: string;
  attachStdio(): Promise<{ stdin: Writable; stdout: Readable; stderr: Readable }>;
  exportDir(path: string): Promise<Readable>;   // tar 流
  destroy(): Promise<void>;                     // 幂等；失败要抛出
}
```

- Docker 实现：`--runtime=runsc`（gVisor）。宿主机没有 runsc 时，只有设置了 `DRAVION_SANDBOX_ALLOW_RUNC=true` 才允许降级为 runc，并在 Run 事件中记录 `sandbox_degraded`。macOS 上的 Docker Desktop 没有 runsc，本地开发需要显式设置这个变量。
- 加固：`CapDrop: ALL`、`no-new-privileges`、非 root 用户、内存 / CPU / pids 上限、`/workspace` 使用 tmpfs。
- 网络：M2 允许出网访问模型中转站；M3 改为只能访问 LLM Gateway 和 Tool Gateway。
- 超时：超过 `budget.maxWallSeconds` 就强制销毁。

### 4.4 Agent 镜像（`agents/pi`）

- 基础镜像 `node:22-bookworm-slim`；当前全局安装 `pi-coding-agent@1.5.2`、`pi-acp@0.0.34`；用户 `agent`；入口 `pi-acp`。2026-11-12 构建镜像 `dravion/agent-pi:1.5.2` 并完成 ACP v1 `initialize` 冒烟。
- 配置通过环境变量注入：`PI_CODING_AGENT_DIR=/home/agent/.pi`，启动时写入 `models.json`（自定义 provider `dravion`，`api: openai-completions`，`baseUrl` 和 `apiKey` 来自环境变量）；`PI_OFFLINE=1`、`PI_SKIP_VERSION_CHECK=1`、`PI_TELEMETRY=0`。
- M2 中模型 Key 以环境变量形式进入沙箱。**这是临时做法**：M3 换成 new-api 签发的 Run 级短期令牌，长期 Key 不再进入沙箱。

### 4.5 Runtime Host（`apps/runtime-host`）

```text
runAgent(spec, attempt)
  1. sandbox = provider.create(镜像 = AgentProfile.image, 环境 = 模型配置)
  2. stdio = sandbox.attachStdio() → ndJsonStream → ClientSideConnection
  3. initialize(protocolVersion)；session/new(cwd=/workspace, mcpServers=[])
  4. session/prompt(instruction + input)；
     sessionUpdate 回调 → 映射为 RunEvent（agent_message / agent_thought / tool_call / plan / usage）→ 批量写库
     requestPermission 回调 → M2：允许沙箱内的本地工具，并把决定记为事件；M3 起交给 Policy
  5. 等待 stopReason；期间每 1 秒发心跳（取消只能随心跳送达）；收到取消 → session/cancel → 宽限 1 秒 → 销毁沙箱
  6. exportDir(/workspace) → 计算 sha256 → 写到本地产物目录 + artifacts 表
  7. finally：sandbox.destroy()
```

### 4.6 Activities 与 Worker（`apps/orchestrator`）

| Activity | M2 实现 |
| --- | --- |
| `admitTask` | 校验 spec（zod）；检查 AgentProfile 是否存在（M2 用配置文件中的 profile 表） |
| `recordTransition` | `withWorkspace` → 插入 `task_transitions`（冲突即忽略）→ 插入成功时更新 `tasks.status` |
| `runAgent` | §4.5 |
| `resolveApproval` | M2 没有挂起的工具调用，调用时直接报 `NotImplemented`（显式失败，M3 实现） |
| `verifyResult` | 通用校验器：stopReason 必须是 `end_turn`，并按 `spec.input.expectedArtifacts` 检查产物；更具体的校验由 Pack 提供（M3） |

Worker 入口 `apps/orchestrator/src/worker.ts`：读取 `.env`，连接 Temporal 与 Postgres，注册 Workflow 和 Activities，task queue 为 `dravion-tasks`。

### 4.7 端到端脚本

`npm run e2e:m2`：在 `tasks` 表中创建任务 → 启动 Workflow → 等待结果 → 打印状态迁移、事件数、产物清单 → 断言 `completed` 且产物 `hello.txt` 的内容正确。

### 4.8 许可边界检查（2.7）

`scripts/check-licenses.mjs`：读取 `docs/source-provenance.md` 里类别为 C/D/E 的条目位置，断言 `apps/`、`packages/`、`third_party/` 中不存在这些位置的文件（并检查有没有从这些目录 import），纳入 `verify`。

## 5. 任务清单

| # | 任务 | 位置 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| 2.1 | compose core profile | `infra/` | 服务全部健康；三个库、两个角色存在 | ✅ `44c715f` |
| 2.2 | 数据库包 + RLS + 迁移 | `packages/db` | 集成测试：A 工作区读写不到 B；重复的 transition / 事件被忽略 | ✅ 7 个集成测试（RLS、幂等、投影一致性） |
| 2.3 | Docker 沙箱 | `packages/sandbox` | 集成测试：创建、stdio 往返、导出目录、销毁；超时强制销毁；runc 降级必须显式开启 | ✅ 3 个集成测试（含 stdin 逐字节一致） |
| 2.4 | Runtime Host（ACP） | `apps/runtime-host` | 用 SDK 自带的示例 Agent 跑契约测试：事件映射、取消 | ✅ 4 个契约测试（进程内脚本化 ACP Agent） |
| 2.5 | Pi Agent 镜像 | `agents/pi` | 镜像构建成功；`pi-acp` 在容器里响应 `initialize` | ✅ `dravion/agent-pi:0.1.0`；真实冒烟通过 |
| 2.6 | Activities + Worker + 端到端 | `apps/orchestrator`、`scripts/` | `npm run e2e:m2` 输出 `completed`，产物正确，沙箱已回收 | ✅ `e2e:m2` 两个场景通过（连续两次） |
| 2.7 | 许可边界检查 | `scripts/` | 纳入 `verify` | ✅ `check:licenses` 已纳入 `verify`（正反例均验证） |
| 2.9 | 孤儿沙箱回收器（Worker 启动时按标签 `dravion.sandbox` 清理超时容器） | `packages/sandbox` | 集成测试：模拟进程被杀后残留的容器被回收 | ✅ 截止时间标签 + 回收器；集成测试通过 |
| 2.8 | Workflow 补 `seq` | `apps/orchestrator` | 单测：同一迁移重放不会写出重复记录 | ✅ 单测：迁移序号连续 |

## 6. 验收标准

1. `npm run verify` 通过（单元测试）。
2. `npm run test:integration` 通过（需要 compose core 已启动；没有启动时**直接失败**，不跳过）。
3. `npm run e2e:m2` 通过：真实 Pi + 中转站模型，在沙箱中写出 `hello.txt`，任务状态为 `completed`，`run_events` 中有 `agent_message` 和 `tool_call` 事件。
4. 取消测试：Run 进行中取消，5 秒内沙箱销毁，任务状态为 `cancelled`。
5. 运行后 `docker ps` 中没有残留的沙箱容器。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| `pi-acp` 依赖 SDK 0.26，我们的客户端是 2.0.2，协议版本可能不一致 | `initialize` 时做协议版本协商；不兼容就把客户端锁到与 `pi-acp` 相同的大版本 |
| macOS 没有 gVisor | 本地显式降级为 runc 并记录；Linux 的生产环境必须使用 runsc（M8 验收） |
| 中转站只有一个模型（`deepseek-v4-flash`） | 已验证支持工具调用和流式；M3 接入 new-api 后可以加更多渠道 |
| 模型 Key 暂时进入沙箱 | 只在 M2 的本地开发中出现；M3 换成短期令牌 |

## 8. 需要用户提供

- ✅ 模型 Key 和中转地址（已写入本地 `.env`；建议 M2 结束后更换这个 Key，因为它出现在了聊天记录里）。

## 9. 进展与发现（2026-10-28）

| 发现 | 根因 | 处理 |
| --- | --- | --- |
| 真实 Pi 在沙箱中 180 秒无事件，最终超时 | dockerode / docker-modem 在 hijack attach 时把请求参数 JSON 写进请求体，这段字节成为容器 stdin 的开头，破坏了第一条 ACP 消息 | `attachRaw`：用 Node `http` 直接发起没有请求体的升级请求；新增“stdin 逐字节一致”的回归测试 |
| Node 直接运行源码时报 `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | Node 原生 TS 支持只擦除类型，不支持构造函数参数属性 | `tsconfig` 开启 `erasableSyntaxOnly`，由类型检查提前拦截 |
| 同一工具调用重复上报 `in_progress` | pi-acp 每次输出流都会发送 `tool_call_update` | 记录器只在状态变化时生成事件 |
| 被强杀的测试进程留下了一个沙箱容器 | 进程被杀时 `finally` 没有机会执行 | 新增任务 2.9：孤儿沙箱回收器 |
| 上游 `create-namespace.sh` 拼写错误 `$MAX_ATTdMPTS` | 上游 bug | 在导入副本中修复，并记录在提交信息中 |

真实冒烟（`node --env-file=.env scripts/smoke-pi.ts`）：Pi 1.4.0 + pi-acp 0.0.34 + `deepseek-v4-flash`，在沙箱（本机为显式降级的 runc）中写出 `hello.txt`，`end_turn`，事件序列为 sandbox_started → tool_call ×N → agent_message → run_finished，结束后无残留容器。

2026-11-12 续验：上述 1.4.0 模型调用记录保留为历史证据。当前源码与本地镜像已固定 Pi 1.5.2。除 ACP `initialize` 外，`Tests/Fixtures/pi-container-smoke.py --real-ccswitch` 已让容器内 Pi 使用 CC Switch 当前 `DeepSeek-company / deepseek-flash` 真实写出文件，工具事件完整，取消 2.114 秒并回收容器。该证据使用 Docker 默认运行时，不是平台 TaskWorkflow + gVisor + 平台签发模型令牌的完整 `e2e:m2`，后者仍未因本次结果升级为已验证。桌面 Pi 的真实写文件与 session 续接由 U 阶段第 23 节记录。

| 取消后 7 秒以上沙箱才销毁 | Temporal 只在心跳到达服务器时送达取消；SDK 默认把心跳节流到心跳超时的 80% | 心跳间隔 1 秒，Worker 的心跳节流上限设为 1 秒（每个运行中的 Run 每秒一次 RPC；M8 评估规模化时的成本） |
| Pi 执行 `sleep` 等工具时不响应 `session/cancel` | pi-acp 在工具执行期间不处理取消 | 取消宽限期缩短为 1 秒，之后直接销毁沙箱（沙箱是一次性的） |

## 10. 完成记录（2026-10-28）

| 验收标准 | 结果 | 证据 |
| --- | --- | --- |
| 1. `npm run verify` | ✅ 边界检查、许可检查、类型检查、39 个单元测试 | 提交 `614be7b` |
| 2. `npm run test:integration` | ✅ 11 个（数据库 RLS 7 个、沙箱 4 个） | 同上 |
| 3. `npm run e2e:m2`（完成） | ✅ 真实 Pi + `deepseek-v4-flash`：`queued → running → verifying → completed`，校验结论“1 artifact expectation(s) met”；事件含 `sandbox_started`、`tool_call`、`agent_message`、`run_finished` | 连续两次通过 |
| 4. 取消在 5 秒内生效 | ✅ 发出取消后 **2.1 秒**沙箱销毁，任务 `cancelled` | `e2e:m2` 取消场景 |
| 5. 无残留沙箱 | ✅ `docker ps -a --filter label=dravion.sandbox` 为空；回收器兜底 | 同上 |

遗留到后续阶段：

- 本机没有 gVisor，沙箱以显式降级的 runc 运行，`sandbox_started.degraded = true` 已记入审计。Linux 生产环境必须使用 runsc（M8 验收）。
- 模型 Key 仍以环境变量形式进入沙箱，M3 换成 new-api 签发的 Run 级短期令牌。
- 沙箱目前仍可直接出网，M3 收紧为只能访问网关和白名单。
