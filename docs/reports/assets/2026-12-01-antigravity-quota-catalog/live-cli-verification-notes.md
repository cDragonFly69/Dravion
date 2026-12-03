# Antigravity 官方 CLI 真实调用验证

2026 年 12 月 1 日 21:47 至 21:48（Asia/Shanghai）的真实尝试完成，但未能验证模型可调用或额度可读取。官方 CLI 的 ACP 初始化成功，创建会话超时，因此实际模型请求数为零；额度命令也超时。

## 实际执行

在仓库根目录使用 Node 24 执行以下命令。第一次仅只读解析当前配置和启动环境，第二次是已经获准的真实外部调用。

```sh
.dravion/orca-toolchain/node_modules/.bin/node --import tsx docs/reports/assets/2026-12-01-antigravity-quota-catalog/verify-live-antigravity.ts --prepare-only
.dravion/orca-toolchain/node_modules/.bin/node --import tsx docs/reports/assets/2026-12-01-antigravity-quota-catalog/verify-live-antigravity.ts
```

脚本使用生产 `resolveHostStructuredAgentLaunchEnvironment` 和 `acpHostBackendInput`，只读当前 profile 的 settings 域，解析到已安装的官方 agy 1.5.21。没有设置或切换代理，解析出的代理变量列表为空；这只是启动环境事实，不能证明网络直连或本机没有其他代理。

官方命令如下，工作目录和 ACP 日志目录均为本次临时目录。初始化客户端使用生产 `AGY_ACP_CLIENT_INFO`，文件与终端能力关闭，拒绝工具权限；未启动 Electron 或浏览器。

```text
/Users/dragonfly/Library/Application Support/tavro/agent-runtimes/agy/1.5.21/agy acp --log-file <临时目录>/acp.log --include-default-customizations=false
/Users/dragonfly/Library/Application Support/tavro/agent-runtimes/agy/1.5.21/agy --version
/Users/dragonfly/Library/Application Support/tavro/agent-runtimes/agy/1.5.21/agy --log-file /dev/null -p /usage --output-format json
```

## 已证明与未证明

ACP 的 `initialize` 返回 Antigravity ACP Server / 1.5.21，之后 `session/new` 达到 20 秒验证期限而超时；没有执行 `session/prompt`，没有模型回复，不能声称登录、订阅权益或模型调用已验证成功。

官方 `/usage` 通过生产版本门禁后运行，在 30 秒期限超时。其输出是 `status: ERROR`，没有 `command.name: usage` 的成功额度数据；stderr 是 `context canceled`。生产额度读取器报告 `error / usage-unavailable`。没有有效额度数值，也没有使用模型生成的文字作为额度。

初次 runner 的进程退出码为零，但 JSON 明确记录 `passed: false`。随后只修正脚本的诊断措辞、超时分类和失败退出码，没有重复真实调用。复现脚本现在在验证失败时返回非零退出码；历史结果文件保留第一次真实运行的原始摘要。历史 JSON 内 `/usage.failureKind` 按 `context canceled` 被归为 `cli-or-protocol`，应结合 `timedOut: true` 和生产 reading 判断为超时。

## 清理与隐私

ACP 生产托管连接明确回报进程已退出、进程树退出有证明。额度命令由生产 `runProcess` 超时终止，runner 自然退出；该调用没有单独返回子进程树的退出证明。沙箱内后续 `pgrep` 返回 `Cannot get process list`，未为此再次提权或切换工具路径。

本次临时目录及原始日志已删除，没有记录 token、邮箱、授权 URL 或验证码，没有更改账号和代理配置。保留的 JSON 为白名单字段和脱敏错误。该证据不能将超时进一步归因于 DNS、代理、服务端、账号权益或本地认证。

## 证据

本地准备与实际调用分别保存在 [live-cli-preparation.json](live-cli-preparation.json) 和 [live-cli-verification.json](live-cli-verification.json)。可复现入口是 [verify-live-antigravity.ts](verify-live-antigravity.ts)。

## 现有 FlClash 代理的追加验证

同日 21:56，依据只读监听证据，临时使用本机已运行的 FlClash HTTP 代理再次验证。没有更改应用代理设置、系统代理或节点；首次证据保持原样。追加命令如下。

```sh
.dravion/orca-toolchain/node_modules/.bin/node --import tsx docs/reports/assets/2026-12-01-antigravity-quota-catalog/verify-live-antigravity.ts --proxy-url http://127.0.0.1:7890
```

实际代理环境由生产 `buildConfiguredProxyEnv` 生成：`HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及其小写名均为 `http://127.0.0.1:7890`；`NO_PROXY` 和 `no_proxy` 均为 `localhost,127.0.0.1,::1`。`HOME` 保持用户原值，`TMPDIR` 指向本次临时目录，自动更新仍关闭。

代理对两个官方服务根路径均返回 CONNECT 200，完成 TLS 后收到 HTTP 404。该结果只证明到官方域名的代理与 TLS 链路已通，不证明认证、权益或任何业务接口成功。

ACP 完成 `initialize`、`session/new` 和 `session/prompt`，会话返回当前模型 `gemini-4-neon-high` 及 20 个可用型号。只发送一条无工具请求，零工具调用，返回 `end_turn`，但 25 字符回复不是预期的 `OK`。回复只曾在 runner 内存中，原始临时日志已删除，无法进一步判定它是官方错误提示还是普通回复；不能据此宣称模型推理成功。

官方 `/usage` 这次在期限内返回退出码 1 和 `status: ERROR`，其 `error` 为字符串。安全保留的明确原因是：

> Your current account is not eligible for Antigravity. Verify your account to continue.

CLI 还要求在浏览器验证当前账号，或改用另一份个人 Google 账号。这属于官方账号资格/验证阻断；不是本次代理 TLS 超时。验证 URL 的原文没有保留，不能可靠给出其域名或路径。未代用户打开验证页、切换账号或改变授权。

追加证据见 [local-proxy-diagnosis.json](local-proxy-diagnosis.json)、[proxied-live-cli-preparation.json](proxied-live-cli-preparation.json) 和 [proxied-live-cli-verification.json](proxied-live-cli-verification.json)。追加 runner 返回退出码 1，ACP 回报进程和进程树退出有证明，`/usage` 自然退出，临时文件已清理。此后未发送更多网络请求或模型 prompt。
