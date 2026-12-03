# M3 模型网关与工具网关

- 状态：**已完成**（2026-10-28，真实验收通过）
- 平台：② 模型网关平台、④ 能力平台
- 覆盖需求：G3、R02（调研）、R07、R10、R16；约束 C2、C3

## 1. 目标

1. **模型统一走 new-api**（R07、R10）：Agent 只拿到一个 Run 级的短期令牌，额度等于 Run 预算，到期即失效。长期 Key 不再进入沙箱（C2）。
2. **工具统一走 Tool Gateway**（G3）：Agent 只看到一个 MCP 端点。权限、预算、幂等和审计由代码完成；需要审批的工具在 M3 明确拒绝，审批挂起与 Connection 凭据注入留到 M5。
3. **第一个样例 Pack `research`**（R02、R16）：用现成的浏览器和搜索 MCP 完成“带来源的调研报告”，验证证据与校验链路。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| new-api（MySQL + Redis）；服务账号与 Run 短期令牌；用量回收；Dravion Tool Gateway；Pack runner；Squid 出网策略；`research` Pack；声明式产物与引用校验 | 工作区独立余额与多租户身份（M4）；审批挂起、Connection 凭据注入、写操作（M5）；BYO Key、订阅（M7） |

## 3. 复用

| 组件 | 来源 | 许可 | 用法 |
| --- | --- | --- | --- |
| 模型网关 | `platforms/model-gateway`（new-api DragonFly） | AGPL-3.0（类别 C） | 独立容器；使用它自带的 Dockerfile 和 compose 配置 |
| 工具网关 | 自研代理 `apps/tool-gateway`，基于 `@modelcontextprotocol/sdk`（agentgateway 经验证不满足需求，见 spike） | MIT | — |
| MCP 协议 | `@modelcontextprotocol/sdk` 1.32.2 | MIT | 网关与 Agent 客户端 |
| stdio/HTTP 桥接 | `supergateway` 4.2.1 | MIT | 独立 Pack runner，每个 MCP session 启动工具进程 |
| 浏览器 MCP | Microsoft `@playwright/mcp` 0.0.83 | Apache-2.0 | `packs/research`，每个 Run 独立浏览器 |
| 搜索引擎 | SearXNG（官方镜像，独立服务） | AGPL-3.0（类别 C，独立运行） | `infra/compose.yaml` |
| 搜索 MCP | `mcp-searxng` 2.9.0（ihor-sokoliuk，npm） | MIT | `packs/research` |
| 出网代理 | Squid 6.13（Debian 包 `6.13-2+deb13u3`） | GPL（类别 C，独立运行） | 按 Pack 清单生成目的地址 ACL；无源码链接 |

## 4. 设计

### 4.1 new-api 集成（2026-10-28 修订）

源码核对后的两点事实（`platforms/model-gateway`）：

- DragonFly 分支默认使用 **MySQL**，SQLite 仅用于测试；M3 使用 MySQL 8.4 + Redis。M4 管理平台可共用实例、使用独立库。
- `/api/token` 只能管理**调用者自己的**令牌，管理员不能替其他用户签发令牌；`/api/token` 需要带 `api_key:read` / `api_key:write` 权限的 Access Token；创建 Access Token 必须在登录会话中进行，并通过一次安全验证（`X-Security-Proof`）。

因此采用 **“一个服务账号 + Run 级令牌”**：

```text
初始化（infra/model-gateway/bootstrap.ts，可重复执行）
  POST /api/setup                     → 创建 root（随机密码，写入 git 忽略的 compose.env）
  root：创建服务账号 dravion-svc、充值额度、创建上游渠道（DRAVION_LLM_*）
  dravion-svc：登录 → 安全验证 → 签发 Access Token（api_key:read/write/reveal、usage:read，带有效期）
Run 开始  → POST /api/token：名称为 Run ID 的哈希，remain_quota=按预算换算，expired_time=最长运行时间+宽限，model_limits=允许的模型
Run 结束  → 读取稳定的已用额度与该令牌的额度拒绝日志 → 确定 RunOutcome
Workflow 释放步骤 → 关闭 Run 工具会话 → 写 usage_records → 删除模型令牌 → 标记已释放
```

- M3 使用一个服务账号；`admitTask` 校验任务与已安装 Pack，**尚未检查独立工作区余额**。多租户余额准入在 M4。
- `maxModelTokens` 按最坏输出价格换算为网关额度（ADR-024）。网关按请求预扣、按实际消耗结算，**不是精确的总 token 硬上限**；当前串行调用仍可能多出一笔请求的结算费用。
- 已用额度达到预算，或日志 API `/api/log/self` 出现该 token ID 的 `insufficient_token_quota`，Run 即以 `BUDGET_EXCEEDED` 失败；不依赖 Agent 自述。日志分页读取并复核 token ID，其他 Run 或数据库故障不会误算成预算。compose 必须开启 `ERROR_LOG_ENABLED=true`。
- 令牌额度不足与数据库预扣故障有独立错误码；预扣拒绝在选渠道前也写标准错误日志，拒绝请求不会扣费。用量等待间隔 1 秒连续两次一致，超时明确失败。
- Pi 固定 system prompt 会触发通用提示词扫描。初始化脚本只为服务账号配置显式 `monitor`，保留检测、审计、鉴权、额度与工具权限；`DRAVION_MODEL_GATEWAY_GUARD_MODE=enforce` 可撤销本脚本创建的策略。未设置 IP 白名单或全局 bypass。
- AGPL：只通过 HTTP 调用，`check:licenses` 保证 Dravion 代码不引用它的源码。

### 4.2 Tool Gateway（ADR-005 已定：自研代理）

agentgateway 的验证结论见 `docs/spikes/agentgateway.md`：它做不到结果审计、幂等重放和审批挂起，所以 Tool Gateway 由 Dravion 基于官方 MCP SDK 实现（`apps/tool-gateway`）：

```text
Agent ─MCP(Streamable HTTP, Bearer = Run JWT)─▶ Dravion Tool Gateway ─stdio/HTTP─▶ Pack 的 MCP server
  验证 Run JWT → 只暴露本次 Run 允许的 Pack 的工具（名称带 Pack 前缀）
  → 确认 Run 正在运行且属于当前工作区/任务 → 校验 effect / approval / 出网
  → 事务锁定 Run，检查幂等与调用预算并占位 → 调用独立 runner → 保存结果与审计
```

- `tool_calls` 保存摘要、状态、完整 MCP 结果、`source_url`、`call_key`、`replay_of`；非空 `(run_id, call_key)` 唯一。来源 URL 独立存储，不从可能截断的参数摘要恢复。
- 调用者可传 `_meta["dravion.dev/idempotency-key"]`。相同键、工具和参数返回已保存结果，另记重放审计，不重复扣预算；键冲突或原调用尚未完成则明确拒绝。参数使用递归稳定序列化摘要。**无键调用不会自动去重；崩溃后有占位、无结果的调用不会冒险重新执行。**
- Run JWT 使用 HS256，包含工作区、任务、Run、Pack 和 `maxToolCalls`；签名密钥只在 Worker 和网关之间共享。并发争抢最后一个预算名额在数据库内串行判定。
- 结束后的 Run 不再列出或执行工具。资源释放失败会向上抛错并保留连接以便重试；只有完成释放才删除记录。HTTP 404 明确表示会话已经过期或删除，按幂等释放处理，其他错误不吞掉。

### 4.3 沙箱出网收紧

Agent 只接 internal `sandbox` 网络，只能连接模型网关与工具网关；Pack runner 接 internal `packs` / `research` 网络，无直接公网出口，也访问不到模型网关或数据服务。SearXNG 位于 research 网络；独立 Squid 连接 research 与公网 egress 网络。

- HTTP 客户端与 Chromium 显式走代理；Chromium 禁用隐式 loopback 绕过。
- Pack `egress: []` 默认拒绝公网；`["*"]` 允许公开 HTTP(S)；域名或 `*.example.com` 是白名单。始终拒绝私网、回环、metadata、保留地址和危险 IPv6 转换地址，仅允许 80/443，CONNECT 仅允许 443。
- 网关 DNS 预检查与 Squid 使用 `packages/pack-registry/src/egress.ts` 中同一份地址规则；代理在实际连接和重定向时继续校验。
- 一个 Pack 一个 runner / 代理网络。runner 必须指定 `DRAVION_PACK_NAME`，网关必须提供 `DRAVION_PACK_RUNNER_HOSTS` 映射；缺配置启动失败。research 明确声明公开互联网权限。

### 4.4 Pack 机制与 `research` Pack

- `packages/pack-registry`：加载 `packs/*/pack.yaml` → 校验 → 构造明确的工具允许列表、runner 路由与出网 ACL。
- `packs/research/pack.yaml`：Playwright MCP（read）+ 搜索 MCP（read）；校验器：报告文件存在，每个结论都有来源 URL，且来源 URL 都出现在证据里。
- Pack 的 `verifiers` 自动进入提示词与 `verifyResult`；调用者不必提供 `input.citations`，也不能降低 Pack 规则。空回合、空产物不会默认成功。
- research 要求非空 `report.md`、至少 2 个成功打开的来源，每个结论段落或列表项都有 inline URL。Playwright 导航返回 HTTP 4xx/5xx 时按清单的 `resultErrorPattern` 标记失败，不能成为引用证据。
- 引用校验只证明结构符合规则且 URL 有成功工具访问记录，**不证明结论的语义真实性**。

## 5. 任务清单

| # | 任务 | 位置 | 验收 | 状态 |
| --- | --- | --- | --- | --- |
| 3.1 | agentgateway 能力 Spike | `docs/spikes/agentgateway.md` | 结论：采用自研代理（ADR-005 已定） | ✅ |
| 3.2 | new-api 加入 compose（MySQL `newapi` 库、Redis） | `infra/` | 健康检查；初始化脚本重复执行、策略读回验证 | ✅ |
| 3.3 | new-api 管理客户端 | `packages/model-gateway-client` | 令牌创建、计量、模型限制、删除、预扣拒绝契约 | ✅ 5 项真实契约测试 |
| 3.4 | Run 令牌生命周期 | `apps/orchestrator` | 短期令牌；稳定用量；Run 结束后删除 | ✅ 真实 E2E |
| 3.5 | 工具权限、幂等、预算与审计 | `packages/db`、`apps/tool-gateway` | 越权、并发重放、预算竞争、结束后拒绝、RLS | ✅ |
| 3.6 | Tool Gateway 与独立 runner | `infra/`、`apps/pack-runner` | 单一 MCP 入口；真实工具；Run 浏览器释放 | ✅ |
| 3.7 | 沙箱和 Pack 出网 | `infra/egress`、`scripts/e2e-m3-network.ts` | 公网正例；直连、私网、IPv6 拒绝；域名白名单和 deny-all | ✅ |
| 3.8 | Pack 注册表 | `packages/pack-registry` | 清单、来源声明、错误模式和 runner 映射的启动校验 | ✅ |
| 3.9 | `research` Pack + 校验器 | `packs/research`、`apps/orchestrator` | 真实调研产物与来源；调用者不能降低校验 | ✅ |
| 3.10 | 两类预算验收 | `scripts/e2e-m3.ts` | 模型、工具预算分别以 `BUDGET_EXCEEDED` 失败并回收资源 | ✅ |

## 6. 验收标准

`npm run verify`、`npm run test:integration` 全部通过；`npm run e2e:m3`（调研任务）为 `completed`；越权调用、预算超限、出网白名单外访问三项负面测试全部按预期失败，并且有审计记录。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 公网页面与搜索可用性变化 | 验收必须包含真实公开页面正例；工具错误保留，不模拟成功 |
| new-api 管理 API 缺少某个字段（例如令牌的模型白名单） | 先查源码确认；确实需要修改时在 `platforms/model-gateway` 里改，并遵守它的 AGENTS.md |
| 搜索 MCP 的许可或稳定性问题 | 多选几个候选，按许可类别把关 |

## 8. 用户决定（2026-10-28）

- ✅ 在本地 compose 中初始化 new-api 的 root 账号（只用于本地开发；密码随机生成，写入被 git 忽略的 `infra/compose.env`）。
- ✅ 搜索服务使用**自建 SearXNG**（AGPL-3.0，作为独立服务运行，符合 C3；私有化也可以用）。

## 9. 进展与发现（2026-10-28）

| 发现 | 依据 | 处理 |
| --- | --- | --- |
| DragonFly 分支只支持 MySQL | 分支 README 与 compose 说明 | new-api 用 MySQL 8.4，与 M4 管理平台共用实例 |
| 管理员不能替其他用户签发令牌；读取令牌密钥需要 `api_key:reveal`，并受“每个 IP 20 分钟 20 次”的限流 | 读源码：`router/api-router.go`、`middleware/access_token_routes.go` | 改为“一个服务账号 + Run 级令牌”；经用户批准修改分支：创建令牌时可以选择一次性返回密钥（`7870f67`） |
| `PUT /api/user/` 会忽略额度字段，但仍然返回成功 | 实测（数据库里额度为 0） | 改用 `POST /api/user/manage`（`add_quota`），并在设置后读回校验 |
| 令牌不存在时返回 HTTP 200 + `record not found`，而不是 404 | 实测 | 客户端提供显式的 `notFound` 判断 |
| Run 额度按请求预扣和结算；请求估算超额可在用量为 0 时拒绝 | 真实长输入 + 极低额度；网关结构化日志 | 独立 `insufficient_token_quota`，客户端读取审计；已结算额度不是唯一判断依据 |
| `deepseek-v4-flash` 在 new-api 中没有配置价格，扣费数字没有意义 | 实测 | ✅ 用户决定按 token 数控制预算、价格以官方为准（ADR-024）；初始化脚本写入价格并校验；实测按价格应扣 97.8，实际扣 98 |
| 用量是异步结算的：响应刚返回时只显示预扣的 2，约 0.5 秒后变成实际的 98 | 实测 | ✅ `getSettledUsedQuota`：间隔 1 秒连续两次读数相同才记录，超时就抛错，交给 Temporal 重试 |
| pi-acp 不接受通过 ACP 传入的 HTTP MCP（`http: false`） | 握手响应 | Tool Gateway 地址写入 Pi 的 `mcp.json`（`url` + `Authorization: Bearer ${…}`） |
| `web_url_read` 和 `browser_navigate` 从工具进程所在地联网 | 真实 MCP 调用与 Docker 网络探测 | 已通过独立 runner、internal 网络与 Squid 强制代理隔离；浏览器 HTTP 403 不会作为成功来源 |
| new-api 有两个测试在导入时就是失败的（relay keep-alive） | 去掉本次改动后同样失败 | 不在本次范围内，已记入来源登记 |

## 10. 完成记录与复现

2026-10-28 最终验收通过。构建和运行均使用本地忽略的 `.env`、`infra/compose.env`，不提交凭据。

| 验证 | 实测结果 |
| --- | --- |
| `npm run verify` | 边界、许可、类型检查通过；9 个测试文件、**67 项单元测试通过** |
| `npm run test:integration` | **19 项通过**：Postgres/RLS/幂等并发/预算竞争 10 项，模型网关 5 项，Docker 沙箱 4 项 |
| new-api `go test -timeout 60s ./middleware ./service/security ./service` | 三个包全部通过；包含 monitor 身份边界、摘要长度、预扣拒绝不扣费、补充预扣回滚和数据库错误分类 |
| new-api `go test -timeout 60s ./pkg/perf_metrics ./pkg/ops_metrics -run 'TestClassifyRelayOutcome\|TestRecordRelayResult'` | 两个包的相关回归通过；本地额度拒绝不污染渠道健康指标，未选渠道也不会 panic |
| relaykit 目录 `GOWORK=off go build ./...` | 独立模块构建通过；new-api、Tool Gateway、Pack runner、Squid 四个镜像构建成功 |
| `npm run e2e:m3` | 完整真实流程通过；最终工作区 `ws-e2e-m3-1793171908088` |
| 数据库版本 | new-api：**MySQL 8.4.11**；Dravion：**PostgreSQL 16.15**；分别用 `SELECT VERSION()` / `SHOW server_version` 实测 |
| diff 与凭据检查 | `git diff --check` 通过；56 个修改/新增文件未命中本地配置中的真实凭据 |

所有后端单测命令另加了 60 秒外部进程组硬超时；集成和 E2E 使用各自显式超时。未将 new-api 导入时已存在的两项 relay keep-alive 失败宣称为通过。

最终 E2E 证据：

- 网络：公开 HTTPS 正例；Agent/runner 直连公网与数据服务失败；runner 无法直连模型网关；代理拒绝私网、metadata、IPv6/mapped IPv4；临时 Pack 的域名白名单与 deny-all 在重启后生效。
- Gateway：未授权 Pack/工具被拒并审计；幂等结果重放；真实 URL 阅读与 Chromium 页面正文；SSRF 拒绝；浏览器进程在 Run 释放后退出。
- research：`queued → running → verifying → completed`，`report.md` 和 **3 个访问过的来源**验证通过；计费工具调用 6 次，模型用量 14012 个网关额度单位。
- 模型预算：预算 180 个网关额度单位，预扣拒绝时用量为 **0**，任务仍正确以 `BUDGET_EXCEEDED` 失败。
- 工具预算：调用上限 1 次，后续调用被拒并触发 `BUDGET_EXCEEDED`；计量为 1 次，未因重试或拒绝多计。
- 三个真实任务均无未释放模型令牌、无残留 Run 沙箱、无新增残留浏览器进程；验收用临时代理和文件均已删除。

```bash
docker build -t dravion/model-gateway:dev platforms/model-gateway
docker build -f infra/tool-gateway/Dockerfile -t dravion/tool-gateway:dev .
docker build -f infra/pack-runner/Dockerfile -t dravion/pack-runner:dev .
docker build -f infra/egress/Dockerfile -t dravion/egress-proxy:dev .
docker compose -f infra/compose.yaml --env-file infra/compose.env --profile core --profile gateway up -d
node infra/model-gateway/bootstrap.ts
npm run verify
npm run test:integration
npm run e2e:m3
```

本机没有 gVisor，按此前显式授权使用 runc；Run 事件记录 `degraded: true`。M3 不代表 M4 多租户余额、M5 审批和 Connection、M7 多凭据模式已经实现。
