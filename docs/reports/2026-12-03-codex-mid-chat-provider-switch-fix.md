# 根治中途切换模型提供商后发送「继续」报错 `tavro_cc_switch` 未配置

- **日期**：2026-12-03
- **状态**：已完成（根因定位、代码修复、回归测试与静态检查均通过）

## 摘要

在 Codex 会话中使用第三方 API 提供商（`tavro_cc_switch`）发生中断后，如果中途切换到官方订阅账号或其他提供商再发送「继续」，此前会稳定报 `Codex couldn't start: This chat uses model provider “tavro_cc_switch”, which is no longer configured`。根因是主进程错误匹配正则带有 `^` 锚点，而真实运行时的 `CodexAppServerRequestError.message` 始终带有 `codex app-server <method> failed: ` 前缀，导致已有的自动降级恢复逻辑在生产环境 100% 失效。本次已修复匹配逻辑并补齐真实前缀格式的回归测试。

## 根因分析

完整的故障链路如下：

1. **旧线程记录了临时提供商 ID**：会话最初通过 CC Switch 的第三方 API 提供商运行时，Codex 将线程 rollout 元数据中的 `model_provider` 持久化为 `"tavro_cc_switch"`。
2. **切换新提供商后旧 ID 不再注入**：当用户中途切换到官方订阅账号（`model_provider = "openai"`）或客户端配置时，新拉起的 Codex 进程不再注入 `-c model_providers.tavro_cc_switch=...`，因此 Codex 拒绝直接 `thread/resume` 或 `thread/fork` 旧线程，并返回 `This chat uses model provider “tavro_cc_switch”, which is no longer configured.`。
3. **正则 `^` 锚点导致生产环境 100% 漏判**：在 `codex-app-server-record-dispatch.ts` 与 `codex-app-server-session.ts` 中，真实的 RPC 错误对象被封装为：
   - `error.message = "codex app-server thread/resume failed: This chat uses model provider “tavro_cc_switch”, ..."`
   - `error.providerDiagnostic.text = "This chat uses model provider “tavro_cc_switch”, ..."`
   但 `codex-resume-provider-configuration-missing.ts` 中的 `MISSING_PROVIDER_PATTERN` 使用了行首锚点 `/^This chat uses model provider .../` 且只检测 `error.message`。旧单测直接构造了无前缀的 `error.message` 所以蒙混过关，生产环境却每次都因为前缀不匹配而跳过 `thread/fork` 和 `thread/start` 自动接续分支，直接抛出报错阻塞发送。

## 改动清单

| 文件 | 变更说明 |
| --- | --- |
| [codex-resume-provider-configuration-missing.ts](../../src/main/codex/structured/threads/codex-resume-provider-configuration-missing.ts) | 将 `MISSING_PROVIDER_PATTERN` 调整为允许 `^` 或 `:\s+` 前缀，并新增 `matchesMissingProvider` 同时检查 `error.providerDiagnostic?.text` 与 `error.message`，确保 `thread/resume` 与 `thread/fork` 在真实前缀错误下均准确触发恢复。 |
| [codex-structured-thread-open.ts](../../src/main/codex/structured/threads/codex-structured-thread-open.ts) | 无可用替代提供商时的兜底透传优先使用 `error.providerDiagnostic?.text ?? error.message`，避免把内部 `codex app-server ... failed:` 前缀暴露到用户界面。 |
| [codex-route-thread-open.test.ts](../../src/main/codex/structured/threads/codex-route-thread-open.test.ts) | 新增真实生产错误格式回归用例 `recovers when real app-server errors prefix the missing-provider message with method context`，验证 `thread/resume` -> `thread/fork` -> `thread/start` 自动切换至新提供商并记录 `supersededThreadId`。 |

## 验证记录

- 格式化与 Lint：`oxfmt --write` 与 `oxlint` 对全部 3 个改动文件 0 警告、0 错误。
- 类型检查：`tsc -p config/tsconfig.node.json --noEmit` 改动文件 0 类型错误。
- 单元测试：`codex-route-thread-open.test.ts` 13/13 全部通过（含新增真实前缀回归用例）。
