# R97 聊天翻译授权拒绝诊断与协议修复

日期：2026-12-01<br>
范围：OT 桌面阶段，聊天翻译 API 错误提示<br>
结论：定位并修复了 DeepSeek 翻译协议错配；Codex CLI 的 `responses` 设置曾让翻译请求走错 `/responses` 端点。

## 1. 一句话结论

CC Switch 中的 DeepSeek API 主机被错误地按 Codex CLI 的 Responses 协议调用。翻译层现在按 DeepSeek 主机选择其 Chat Completions 协议；HTTP 401 仍准确显示为服务端拒绝授权，不会仅凭状态码断言密钥无效。

## 2. 做完了什么

**说明真实错误。** HTTP 401 只能说明授权被拒绝，不能单凭状态码断言密钥失效。提示现改为核查所选配置的密钥、接口地址和账号权限，修改位于 `src/main/dravion-tools/translation/translation-transport.ts`。

**核对实际协议。** 只读检查确认 `DeepSeek-company` 使用 `api.deepseek.com`、模型 `deepseek-flash` 和 Codex 的 `wire_api=responses`。翻译 IPC 原先只在 `chat-completions` 时识别 DeepSeek，因此这个配置会走 `/responses`。翻译专用解析现在将 DeepSeek 主机映射到 `/chat/completions`，不会改变 Codex CLI 自身的 wire protocol；显式 Anthropic 端点及非 DeepSeek Responses 保持原样。实现位于 `translation-cc-switch-protocol.ts` 和 `translation-ipc.ts`。

**保留准确的认证提示。** HTTP 401 只表示服务端拒绝授权，不能区分密钥错误、账号权限或服务端策略。错误仍提示检查密钥、接口地址和权限，不展示凭据。密钥只在内存中读取用于安全元数据检查；没有输出或复制密钥。

## 3. 没做完什么

**真实服务端调用仍待复验。** 本轮用合成测试确认修复后请求指向 `/chat/completions`，没有再次发送外部 API 请求。CC Switch 中存在格式符合常见 DeepSeek API key 的值，但这不证明服务端仍接受它。若修复后的真实调用仍返回 401，请在 CC Switch 的 Codex「DeepSeek-company」配置中更新有效密钥，并保持 API 地址指向 `api.deepseek.com`；不要把密钥发到聊天中。

## 4. 证据

用户截图中的 HTTP 401 由翻译传输层的状态分支显示。安全读取到的配置元数据表明该 Codex provider 的地址为 `https://api.deepseek.com`，`wire_api=responses`；修复前这会生成 `/responses`，现在翻译专用协议映射会生成 `/chat/completions`。密钥值没有被记录；真实 key 是否有效仍需服务端确认。

定向测试 2 个文件、5 项通过，覆盖 DeepSeek `/chat/completions`、Codex Responses 配置、Anthropic 端点、API Bearer 头和缓存后的服务调用。[测试输出](assets/2026-12-01-chat-translation-auth-diagnosis/translation-protocol-tests.txt)。

隔离增量门禁识别 5 个变更文件并运行 28 项，15 项通过、13 项失败；格式、Oxlint、变更代码质量、单元测试和导入边界通过。失败项涉及 updater 类型检查、迁移与运行时 ratchet、测试 runner 登记及本地化目录，失败诊断没有命中这 5 个变更文件。

全仓 SQLite ratchet 另列未修改的 `src/main/dravion-tools/translation/translation-store.ts`（19 处同步 SQLite 调用），这是既存存储层问题，不是本次协议补丁引入。完整门禁输出与回执见[检查日志](assets/2026-12-01-chat-translation-auth-diagnosis/scoped-gate-output.txt)和[门禁回执](assets/2026-12-01-chat-translation-auth-diagnosis/scoped-gate-result.json)。临时 Git 索引验证后已清理，真实索引 SHA256 保持不变。

随后使用仓库工具链 Node 24.22.3 / pnpm 12.18.0 执行 `pnpm run build:electron-vite`，主进程、preload 和 renderer 构建成功。preload 输出契约通过，renderer 启动图校验通过（444 chunks）；构建后的主进程 bundle 中可确认 DeepSeek 主机和 Chat Completions 路由字符串。[构建日志](assets/2026-12-01-chat-translation-auth-diagnosis/build/electron-vite-build.txt) · [构建回执](assets/2026-12-01-chat-translation-auth-diagnosis/build/electron-vite-build.result.json)。

本轮没有发起新的外部 API 请求。`web-access` 的 CDP 预检无法连接 Chrome，尝试打开本机 `/Applications/Google Chrome.app` 时系统报告应用 bundle 缺少可执行文件；因此不能据本地测试宣称服务端已接受当前密钥。Chrome 恢复后可用无用户内容的短句复验真实翻译。

## 6. 怎么自己复核

重新打包并运行包含此修复的版本后，在 Tavro 的「设置 → 聊天 → 聊天翻译」确认来源仍为 `DeepSeek-company`、模型为 `deepseek-flash`，再用一句简短中文输入验证发送前翻译。成功时会发送英文译文并保留原文；若上游仍拒绝，会显示 HTTP 401 及检查提示。

## 7. 参考

- [R97 聊天翻译授权拒绝要求](../requirements.md#r97-chat-translation-auth-diagnosis-20261201)
- [OT 桌面完成记录](../milestones/OT-desktop.md#chat-translation-auth-diagnosis-20261201)
- [翻译传输实现](../../src/main/dravion-tools/translation/translation-transport.ts)

---

应用代码不会替换或回退 CC Switch 中的密钥。Electron 构建已完成，但本轮没有打签名 macOS 应用包，也没有替换 `/Applications/Tavro.app`；当前安装版仍按旧的协议选择逻辑运行。真实 DeepSeek 服务端请求尚未复验。
