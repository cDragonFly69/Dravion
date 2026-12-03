# M7 代码 Agent 与凭据模式

- 状态：未开始（预计第 11 周）
- 平台：② 模型网关、③ Agent 执行平台
- 覆盖需求：G2、R02（代码任务）、R06、R10；约束 C5

## 1. 目标

1. **再接两个现成 Agent**（G2）：Codex（`codex-acp`）、Claude Code（`claude-code-acp`），证明运行时层可以替换 Agent。
2. **代码任务**（R02）：在沙箱里克隆仓库、修改、测试，产出 diff 或 PR。
3. **三种凭据模式**（R06）：平台 Key、BYO Key、个人订阅登录，全部通过 new-api 实现，长期凭据不进入沙箱。

## 2. 范围

| 做 | 不做 |
| --- | --- |
| `agents/codex`、`agents/claude-code` 镜像；Git Connection（只读 / PR 权限）；BYO Key 专属渠道；订阅账号专属渠道（私有化开关）；部署级开关配置 | 在 SaaS 中开放订阅模式（需要厂商条款允许） |

## 3. 复用

| 组件 | 来源 | 许可 |
| --- | --- | --- |
| Codex ACP 适配器 | `@zed-industries/codex-acp` 0.16.0 | Apache-2.0 |
| Claude Code ACP 适配器 | `@zed-industries/claude-code-acp` 0.16.2 | Apache-2.0（Claude Code 本身按 Anthropic 商业条款使用） |
| 订阅账号池 | `platforms/model-gateway` 已有的订阅账号功能（设备码登录、刷新、冷却） | AGPL-3.0（独立服务） |

## 4. 设计

### 4.1 凭据模式

| 模式 | new-api 中的实现 | Run 令牌的分组 |
| --- | --- | --- |
| `platform_key` | 平台渠道（平台分组） | 平台分组 |
| `byo_api_key` | 新建渠道 `byo_<userId>_<vendor>`，分组 `u_<userId>` | `u_<userId>` |
| `subscription_login` | 用户在工作台发起设备码授权 → new-api 新建渠道 `sub_<userId>_<vendor>`，挂上该用户的订阅账号，分组 `u_<userId>` | `u_<userId>` |

- **不跨用户共享**：订阅账号所在的渠道只属于一个用户分组；Policy 在签发 Run 令牌时校验分组归属。
- 部署级开关（`DRAVION_SUBSCRIPTION_LOGIN_VENDORS`）：SaaS 默认为空；私有化由客户管理员设置。`anthropic` 在任何部署中都不在允许列表里（代码中写死拒绝，并写明原因）。
- 需要先核对：new-api 渠道能否按用户分组隔离、订阅账号能否绑定到指定渠道（读源码 `model/subscription_account.go`、`middleware/distributor.go`），不满足时在 `platforms/model-gateway` 里修改。

### 4.2 代码任务

- Git Connection：GitHub App / 个人令牌，存在 OpenBao；由 Tool Gateway 的 `git` 工具使用（clone、push 分支、创建 PR），Agent 拿不到令牌。
- 校验器：在沙箱里运行仓库的测试命令（来自任务输入），测试通过才算 pass；产物为 diff 和测试日志。

## 5. 任务清单

| # | 任务 | 验收 |
| --- | --- | --- |
| 7.1 | Codex 镜像 + 运行时契约测试 | 契约测试通过 |
| 7.2 | Claude Code 镜像 + 运行时契约测试 | 契约测试通过 |
| 7.3 | new-api 分组隔离核对（必要时修改） | 测试：A 用户的令牌无法路由到 B 用户的渠道 |
| 7.4 | BYO Key | 端到端：使用用户自己的 Key 完成任务，用量计到该用户 |
| 7.5 | 订阅模式 + 部署开关 | SaaS 配置下请求被拒；私有化配置下（Codex）跑通；Anthropic 永远拒绝 |
| 7.6 | Git 工具 + 代码任务校验器 | 端到端：修复一个示例仓库里失败的测试，产出 PR |

## 6. 验收标准

三种 Agent（Pi、Codex、Claude Code）都通过同一套运行时契约测试（G2）；三种凭据模式各跑通一次；7.3 的隔离测试和 7.5 的拒绝测试全部通过。

## 7. 风险

| 风险 | 对策 |
| --- | --- |
| 厂商条款变化 | 开关在配置中，不改代码 |
| ACP 适配器版本变化 | 锁定版本；契约测试兜底 |

## 8. 需要用户提供

用于测试的 OpenAI / Anthropic API Key（BYO 测试）；如果要测试 Codex 订阅模式，需要你本人完成设备码授权；一个测试用 GitHub 仓库。
