# Spike 3.1：agentgateway 能否作为 Tool Gateway

- 日期：2026-10-28
- 依据：agentgateway 1.7.x 官方文档（external-authz、mcp-authz、MCP targets）。本次只阅读了文档，没有部署实测；三项“❌/⚠️”都是由 ext-authz 的接口形态决定的，与具体版本无关。
- 结论：**ADR-005 采用回退方案**——Tool Gateway 由 Dravion 基于官方 MCP TypeScript SDK 实现（`apps/tool-gateway`）。agentgateway 保留为将来可选的前置层（TLS、限流、联邦），不在 MVP 关键路径上。

## 需求对照

| 需求（来源） | agentgateway | 结论 |
| --- | --- | --- |
| 桥接 stdio MCP server、多后端合并（R16） | ✅ `mcp.targets[].stdio`；工具联邦 | 能做 |
| 按工具允许 / 拒绝（G3） | ✅ CEL 形式的 MCP 授权；ext-authz 可以带请求体（默认 8KB） | 能做 |
| 凭据注入（C2） | ✅ ext-authz 返回的请求头修改会注入到上游请求 | 能做 |
| **审计工具调用结果**（G3） | ❌ ext-authz 只能看到请求，看不到响应 | 做不到 |
| **幂等重放**：同一个 `runId + toolCallId` 重试时直接返回第一次的结果（ADR-001 重试责任） | ❌ ext-authz 只能决定放行还是拒绝，不能返回缓存的结果 | 做不到 |
| **审批挂起**：写操作暂停几分钟到一小时，批准后再执行（R04） | ⚠️ 只能把 ext-authz 的超时（默认 2 秒）拉长到一小时，期间连接一直占着，无法发送进度通知，Agent 端也可能先超时 | 不可靠 |

## 回退方案的设计要点（`apps/tool-gateway`）

```text
Agent ─MCP(Streamable HTTP, Bearer = Run JWT)─▶ Dravion Tool Gateway
   1. 验证 Run JWT → workspace / task / run / 允许的 Pack
   2. tools/list：只列出本次 Run 允许的 Pack 的工具（名称加 Pack 前缀）
   3. tools/call：
      a. 查 Pack 清单：effect / approval（ADR-014、ADR-020）
      b. 幂等：tool_calls 表里已有 (run_id, call_key) 且已完成 → 直接返回记录的结果
      c. 需要审批 → 挂起（M5：通知 Workflow，同时向 Agent 发 MCP 进度通知保持连接）
      d. 注入凭据（M5：从 OpenBao 读取 Connection）→ 调用上游 MCP（stdio 子进程或 HTTP）
      e. 写 tool_calls 审计：请求摘要、决定、结果摘要、耗时；外部内容一律标记为 untrusted
```

复用：官方 `@modelcontextprotocol/sdk`（MIT）的 `Server`、`Client`、`StreamableHTTPServerTransport`、`StdioClientTransport`。调研过的 TypeScript 聚合代理（1mcp/agent，Apache-2.0；vtxf/mcps-proxy，MIT）只做路由合并，不具备上述钩子；改造它们等于重写核心路径，所以不拷贝，只参考它们的工具命名和多后端管理方式。

## 补充：Agent 侧的 MCP 约束（Pi 1.4.0 文档，2026-10-28；2026-11-12 固定版为 1.5.2）

- `pi-acp` 握手时声明 `mcpCapabilities: {http: false}`，所以 Tool Gateway **不能**通过 ACP 的 `session/new` 传给 Pi，而是由 Agent 镜像的入口脚本写入 Pi 自己的 `mcp.json`：`{"url": ..., "headers": {"Authorization": "Bearer ${DRAVION_RUN_TOKEN}"}}`（值支持环境变量插值）。
- Pi 的 MCP 请求默认超时 60 秒，**收到进度通知会重置计时**。所以 M5 的审批挂起可以在等待期间每隔几十秒发一次进度通知，让写操作调用一直保持打开，直到审批结束。这正是自研代理能做到、而 ext-authz 做不到的地方。
- Pi 对 408、429 和 5xx 会自动重试两次，所以 Tool Gateway 必须按 `run_id + 调用键` 做幂等处理（与 ADR-001 一致）。
