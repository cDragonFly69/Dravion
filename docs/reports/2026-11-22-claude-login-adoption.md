# Claude 登录即用修复报告

日期：2026-11-22
范围：macOS 桌面的 Claude 官方订阅账号、模型与思考等级菜单、宿主账号核验流程。

## 1. 一句话结论

本机已经登录的 Claude 账号现在会被直接接管：不再要求二次登录或人工核验身份，模型菜单里的 medium 等思考等级也能直接应用。改动只发生在宿主与界面层，没有改动 Claude 官方 CLI 或凭据本身。

## 2. 根因

应用给每个 Claude 账号都固定注入 `CLAUDE_CONFIG_DIR`，连指向 `~/.claude` 的账号也注入。官方 CLI 只有在没有这个变量时才去 macOS 钥匙串读取已有的官方登录，于是“明明登录了”的目录被判定为未登录。

同一份 CLI 输出里缺少 uuid 与 email 时，账号没有任何身份标签，界面就显示“身份未核实”。Claude 账号的模型目录又把思考等级写死为空数组，于是已保存的 medium 被判为不可用，“应用选择”按钮保持禁用。

三处叠在一起，就是你看到的样子：已登录、却要验证；选不了等级、也应用不了。

## 3. 改了什么

`host/claude-launch.ts` 让账号目录就是 CLI 默认目录时不再注入 `CLAUDE_CONFIG_DIR`，其余目录照旧隔离；新增按目录生成稳定身份与 Claude 思考等级（low／medium／high／xhigh／max，haiku 无等级）两个小函数。

`host/workspace-claude-accounts.ts` 做了三件事：创建账号时直接观察目标目录，已登录就当场接管；没有 uuid 与 email 时用目录指纹当身份，不再出现“身份未核实”；读取模型目录时顺带观察尚未登录的账号，把从没登录过的独立目录迁到本机已登录的 `~/.claude`（仅当该目录确实有登录、且没有被别的账号占用）。

`host/workspace-runtime.ts` 与 `shared/claude-accounts.ts` 把 Claude 模型目录的等级改为真实等级，标签回落为“本机已登录／尚未登录”，并给创建接口加了“接入本机已登录目录”的开关。

`renderer/ClaudeAccountsPanel.tsx` 把添加账号的默认目录改为“接入本机已登录的 Claude”，去掉“官方身份未核实”的提示，只在这个目录确实没有登录时提示登录。

## 4. 边界

身份变化仍然会被发现并暂停账号：已经观测过的身份如果换成另一个人，旧会话失效、账号转暂停，需要你确认后恢复。去掉的只是“同一份登录再核验一遍”这一步，不是身份校验本身。

订阅来源校验保持原样：环境里带 `ANTHROPIC_API_KEY` 等覆盖时依旧拒绝启动，并说明冲突来源。

没有绕过任何服务端判定。会话里出现的 `Your account is on hold and can't use Claude Code … claude.ai/restricted` 是 Anthropic 账号侧的处置结果，客户端不伪造、不重试规避；需要按官方提示申诉或换用未被限制的账号。

现有账号档案 `04512` 会在应用下次读取模型目录（打开应用或展开模型菜单）时自动指向 `~/.claude`，前提是该目录已登录且没有被其他账号占用；之后它的连接、角色绑定都不用改。

## 5. 证据

宿主的 Claude 账号与模型目录测试全部通过，整包桌面端测试 1,348 项通过、51 项既有跳过，`tsc -b` 与边界检查均无输出。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 桌面端全量测试 | 1,348 通过、51 跳过，90 个文件通过 | [原始日志](assets/2026-11-22-claude-login-adoption/desktop-client-tests.log) |
| 登录接管专项 | 7 项通过 | [原始日志](assets/2026-11-22-claude-login-adoption/adoption-tests.log) |
| 类型检查 | `tsc -b` 无输出 | [日志](assets/2026-11-22-claude-login-adoption/typecheck.log) |
| 边界检查 | boundaries ok | [日志](assets/2026-11-22-claude-login-adoption/boundaries.log) |
| 真机只读核对 | 本机 `~/.claude` 被识别为已登录，身份为 `cli-email`，等级齐全 | [回执](assets/2026-11-22-claude-login-adoption/live-adoption.json) |

真机核对用的是临时工作区加只读的 `claude auth status --json`，没有写入真实工作区数据，也没有发起付费推理；回执里的邮箱与路径已做遮掩。
