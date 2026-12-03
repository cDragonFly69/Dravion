# R97 Gemini 供应商模型接入

日期：2026-11-29。范围：现有 Claude／Codex 的模型选择、CC Switch 在线目录和 Bot 模型路由。

## 1. 结论

Gemini 菜单已接入，并修复了 Claude 地址重复拼接的问题。按官方方式重测仍未得到真实回答：Any 主站发生 TLS 握手失败，国内备用云函数线路返回欠费错误。渠道暂未跑通，不能把这些错误判定为 Gemini 模型不可用。

## 2. 做完了什么

选择 API 供应商后，模型第三列读取该来源的在线目录，与 CCS 中明确配置的模型合并。Gemini 有独立图标和筛选按钮，切换模型保留所选客户端及供应商。筛选结果为空的官方区域自动收起，不占用半个列表。

凭据配置由既有数据库读取 worker 处理，避免目录刷新同步阻塞主进程；主进程沿用网络策略发送请求，只将模型信息返回界面。目录限制体积、条目、分页和请求时间，按来源完整配置修订缓存五分钟。失败展示错误及重试，原 CCS 配置和手输模型入口仍可使用，不给未知模型虚构思考等级或声明可用。

Bot 使用相同模型选择组件，Gemini 模型与 Claude 执行器、供应商、工作时间可以同时保存。此前的 Gemini CLI、登录和 ACP 实现已撤回，Tavro 品牌及其他会话变更保留。

用户要求按官方方式重测后，核对了 `docs.anyrouter.top` 的 Claude Code 示例和本站 OpenClaw 示例。两者都使用根地址。合成本地服务确认：配置末尾带 `/v1` 时，本机 Claude 实际发送 `/v1/v1/messages?beta=true`；根地址则发送 `/v1/messages?beta=true`。

现在 CCS 解析时为 Claude 去掉末尾重复的 `/v1`，保留自定义网关前缀；Codex 保留自身的版本路径。在线模型目录使用相同的解析结果，并为 Claude 补齐 `/v1/models`。这是确定的地址规范化，不改写 CCS 数据库、不切换域名或模型、不增加重试与协议回退。

## 3. 尚未跑通的部分

Any 主站两个来源的模型目录请求成功，均返回 18 个模型，其中 Gemini 为 `gemini-4-neon`、`gemini-2.5-pro`、`gemini-4-carbon`。这些是供应商原样返回的 ID，未核实为 Google 官方名称。旧 fcapp 地址返回 HTTP 403。

上一轮三个模型分别通过 Claude Messages 和 Codex Responses 请求，均未收到有效回答，主要为约 40 秒超时。直接 HTTP 探针当时使用的是正确路径；CLI 探针则带有本轮确认的重复版本路径。因此，修正 CLI 地址不能解释或消除当时所有失败。

2026-11-29 晚间按官方根地址，用现有 Any 凭据重测 `gemini-2.5-pro`。本机 Claude CLI 在 835ms 返回 EPROTO；官方 Anthropic SDK 在 1,961ms 返回 `ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE`、TLS alert 40，记录的最终地址为 `/v1/messages`。两次均未得到模型正文，CLI 报告输入和输出 token 都为 0。

独立 IPv4 Messages 与 IPv6 目录探针均在 TCP 连接阶段约 15 秒超时，未进入 HTTP 响应阶段。不同客户端的失败形式不同，但都发生在取得模型响应之前；现有证据无法继续区分本机网络、中间节点和 Any 接入层。需要恢复本机到 Any 的连接后才能验证模型正文与工具调用。目前无需用户提供密钥或安装 Gemini CLI。

另外用既有国内来源自身的凭据，在官方 Claude CLI 中请求同一模型，492ms 收到 HTTP 403：`AccessDenied`、`Current user is in debt.`。阿里云官方 FAQ 将这一错误解释为云账号欠费，因此证据指向该云函数线路的云服务账务问题；没有查询用户 Any 余额，不能把它说成用户的模型额度用完。该线路需由维护者恢复服务后才能继续测试。

查到的 Any 本站文档展示 Claude 接入，没有提供 Gemini 专用协议约定。不能仅凭目录返回，就确认 Gemini 能通过 Messages 或 Responses 执行任务。此次没有用同名其他网站的文档或端点替换用户供应商。

本轮完成桌面源码构建，未打包、安装或替换正在运行的 App；当前安装版不会因此自动出现新菜单。未进行完整 Electron 窗口、远端、移动端或其他操作系统验收。组件截图使用合成目录，只证明界面操作；真实供应商请求另列证据。

模型菜单首轮增量门禁为 33/42 通过；此次地址修复增量门禁为 22/28 通过。剩余 6 类是已有同步 I/O／SQLite、阻塞调用、轮询、品牌测试 runner 和 `dravionTools.tools` 旧文案，报错路径不在此次 4 个源码变更文件内。没有提高基线或关闭检查。

## 4. 证据

定向测试验证分页解析、非法数据、凭据回显拒绝、真实 worker 读取与 Bot 路由持久化，三个文件共六项、368ms 通过。深浅色隐藏浏览器检查确认选择 Gemini 后 Claude／Any 保持，界面无页面异常；浏览器与临时服务已关闭。

四工程类型、格式、lint、代码质量与受影响测试通过。桌面 main／preload／renderer 构建通过，preload 契约及 441 个渲染 chunk 的启动图检查通过；构建后的真实 worker 在合成数据库上冒烟成功并退出。真实 Git index 未改变，临时 Git 目录已删除。

此次地址修复定向测试为 3 个文件、4 项通过，用时 249ms；覆盖版本路径解析、网关前缀、Codex 地址、凭据边界和只读来源。实际 Claude 的合成路径验证证明重复路径存在，不代表线上模型回答成功。新 SDK、CLI 和连接分段回执均保存了失败结果。

此次修复后的桌面构建通过：main 8.42 秒、preload 68ms、renderer 16.74 秒，preload 与 441 个 chunk 的启动图校验通过。构建后的真实 worker 从合成 CCS 数据库读出不重复带版本的 Claude 地址，随后正常关闭并删除临时数据；没有启动调试浏览器，没有替换安装版。

清理本轮废弃的 Gemini CLI 私有安装及 npm 缓存，共 150,858,278 字节，约 151 MB。保留本机原有客户端、用户配置和其他会话产物。

- [目录真实回执](assets/2026-11-29-gemini-model-routing/any-catalog-probe.json)
- [六次直接推理回执](assets/2026-11-29-gemini-model-routing/any-inference-probe.json)
- [解除沙箱后的 Claude CLI 回执](assets/2026-11-29-gemini-model-routing/claude-cli-result.json)
- [隐藏组件验证](assets/2026-11-29-gemini-model-routing/ui-result.json)
- [定向测试输出](assets/2026-11-29-gemini-model-routing/targeted-tests.txt)
- [增量门禁结果](assets/2026-11-29-gemini-model-routing/scoped-gate-result.json)
- [门禁原始输出](assets/2026-11-29-gemini-model-routing/scoped-gate-output.txt)
- [构建回执及指纹](assets/2026-11-29-gemini-model-routing/build-result.json)
- [构建后 worker 冒烟](assets/2026-11-29-gemini-model-routing/built-worker-result.json)
- [源码差异](assets/2026-11-29-gemini-model-routing/source-changes.diff)
- [清理回执](assets/2026-11-29-gemini-model-routing/cleanup.json)
- [本次官方文档与 SDK 依据](assets/2026-11-29-gemini-model-routing/official-reference.json)
- [本机 Claude 实际请求路径对照](assets/2026-11-29-gemini-model-routing/claude-base-paths.json)
- [官方地址 Claude 真实调用](assets/2026-11-29-gemini-model-routing/official-claude-gemini.json)
- [官方 SDK 真实调用与 TLS 错误链](assets/2026-11-29-gemini-model-routing/official-sdk-gemini.json)
- [IPv4 连接分段](assets/2026-11-29-gemini-model-routing/official-messages-ipv4.json)
- [IPv6 连接分段](assets/2026-11-29-gemini-model-routing/official-catalog-network.json)
- [地址修复定向测试](assets/2026-11-29-gemini-model-routing/targeted-tests-official.json)
- [地址修复增量门禁](assets/2026-11-29-gemini-model-routing/scoped-gate-output-official.txt)
- [国内云函数线路 403 回执](assets/2026-11-29-gemini-model-routing/configured-optimized-claude-gemini.json)
- [地址修复后构建回执](assets/2026-11-29-gemini-model-routing/build-result-official.json)
- [地址修复后真实 worker 冒烟](assets/2026-11-29-gemini-model-routing/built-worker-result-official.json)
- [本次源码差异](assets/2026-11-29-gemini-model-routing/source-changes-official.diff)

下图是 1280×900 浏览器中 680px 宽组件的合成验证，不是真实供应商回答。

![Gemini 模型菜单深色](assets/2026-11-29-gemini-model-routing/gemini-models-dark.png)

![Gemini 模型菜单浅色](assets/2026-11-29-gemini-model-routing/gemini-models-light.png)

## 5. 自己复核

使用本仓库 Node 24、pnpm 12.18.0 与已经安装的开发依赖。真实探针会读取本人 CCS Any 配置并发出收费方式由供应商决定的短请求，合成界面检查不调用真实模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
timeout 60 pnpm test src/main/cc-switch/cc-switch-model-catalog.test.ts src/main/cc-switch/cc-switch-route-worker-client.test.ts src/shared/bots/bot-launch-route.test.ts --maxWorkers=2
ORCA_BACKGROUND_LAUNCH=1 timeout 60 node docs/reports/assets/2026-11-29-gemini-model-routing/verify-ui.mjs
ORCA_BACKGROUND_LAUNCH=1 timeout 900 pnpm build:electron-vite
timeout 60 node docs/reports/assets/2026-11-29-gemini-model-routing/verify-built-worker.mjs
timeout 35 python3 docs/reports/assets/2026-11-29-gemini-model-routing/verify-claude-base.py
timeout 35 python3 docs/reports/assets/2026-11-29-gemini-model-routing/probe-official.py sdk --output official-sdk-gemini.json
timeout 60 python3 docs/reports/assets/2026-11-29-gemini-model-routing/probe-official.py cli --model gemini-2.5-pro --output official-claude-gemini.json
timeout 60 python3 docs/reports/assets/2026-11-29-gemini-model-routing/probe-official.py cli --route configured-optimized --model gemini-2.5-pro --output configured-optimized-claude-gemini.json
```

Python 探针需要 certifi，本机 CLI 探针要求 `/opt/homebrew/bin/claude`；SDK 使用项目已安装的 Anthropic 包。官方探针默认读取现有主站 Any 来源；`configured-optimized` 只读取已经配置的国内来源，不写入用户配置。合成路径验证需要允许监听回环端口，界面验证另外需要本机 Chrome；脚本自动清理本次进程与临时目录。旧探针保留作历史证据，复测请使用上述官方方式。

## 6. 参考

本轮属于 [R97](../requirements.md#r97-gemini-model-routing-20261129)，完成记录在 [OT](../milestones/OT-desktop.md#gemini-model-routing-20261129)，复用来源见[登记](../source-provenance.md#gemini-model-routing-20261129)。修改保留在已有 `desktop/scheduler-visuals` 分支，没有提交或推送。
