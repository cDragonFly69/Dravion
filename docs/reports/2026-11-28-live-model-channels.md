# 模型渠道真实发送验收

目前只有部分渠道确认能正常回答，不能宣称全部可用。DeepSeek 的四个渠道通过，智谱限流，Hiyo 返回完成但没有正文；其他来源还有认证、欠费、模型授权和超时问题。

## 已完成的验证和修复

本轮针对当前源码的独立生产构建，清点本机 CC Switch 的 32 个 Claude／Codex 来源。30 个 API 来源的 41 个已配置或代表模型组合均实际点击发送；另测了 Codex 官方来源。额度查询确认 6 个正余额来源，这 6 个均已执行真实调用。其余 26 个额度未知，不能解释为没有额度。

通过需要同时满足：界面选中正确来源与模型、保存路由一致、本轮用户消息进入历史、回合完成且成功、本轮根智能体正文包含专用挑战与正确算式、界面可见回答。只返回成功状态或模型目录不计通过。

以下 4 个渠道、7 个组合满足上述条件。耗时从点击发送后开始，覆盖本次短回答；不是复杂编程任务的性能承诺。

| Claude 渠道 | 通过的配置模型 | 本次回答耗时 |
| --- | --- | --- |
| DeepSeek commpany | deepseek-v4-pro[1M] | 2.82 秒 |
| DeepSeek—海外 | deepseek-v4-pro[1M]、deepseek-flash[1M] | 2.17 秒、0.94 秒 |
| DeepSeek-SE | deepseek-v4-pro[1M]、deepseek-flash[1M] | 2.50 秒、0.94 秒 |
| DeepSeeklglg | deepseek-v4-pro、deepseek-v4-flash | 2.50 秒、0.94 秒 |

Bots 另完成一次实际验证：在 Bot 设置选择海外 DeepSeek 的 deepseek-flash[1M]，从 Bot 聊天页新建独立会话并发送，1.25 秒收到正确回答。Bot 的工作时间设置为当前关闭，巡检与记忆整理关闭；手动消息仍可运行，设置值与会话路由一致。

实测还发现并修复两处客户端问题。上游 GitHub 推广卡会在多次创建会话后遮住模型按钮，现从根界面移除，并通过现有产品策略关闭服务。API 欠费和密钥错误之前会误导用户执行 CLI 登录，现共用认证来源分类：API 欠费显示额度不足，无效密钥保留服务诊断，官方未登录仍显示登录提示。两个失败渠道已真实复验分类。

## 尚未通过的部分

正余额不等于所选模型获准调用。智谱 GLM—scy 的 glm-5.3[1M] 两次返回 HTTP 429，55 秒内持续重试；Hiyo Free 的 gpt-5.5 两次报告完成但没有 assistant 正文，第二次额外等待 3 秒仍为空。这两个来源均不能列为可用。

Hiyo 又用同一配置直接启动原生 Codex 0.172.0 做一次对照：1.79 秒报告完成，只出现 userMessage，没有 agentMessage 或正文 delta，结束快照的 items 也为空。问题已在 Orca 展示之前复现；这个证据仍不能区分供应商原始 HTTP 响应与 CLI 协议兼容问题，需要该渠道进一步修复。

其他渠道的失败已逐项保留。欠费和额度耗尽需要恢复相应渠道额度；401 需要更新该来源的有效密钥；模型不存在、503 无可用渠道需要供应商开放配置中的模型；521、繁忙和超时需要供应商或网络恢复。没有把相似名称渠道的凭据互换，也没有伪装客户端身份绕过“只允许官方客户端”的限制。

Codex 官方使用本机已有登录，只读映射认证文件并限制写入、刷新和撤销；模型选择与 CLI 启动成功，但请求在 55 秒内超时，已取消。Claude 官方未找到可用于本轮隔离验证的标准登录来源，未发送，不判为额度不足。WorkBuddy 尚无已接入的模型调用来源，不在本轮通过范围。

本轮证明短文本收发及 Bots 选择链路，不证明工具调用、多模态、长任务或未来持续可用。历史不暴露每次响应的上游实际模型 ID，所以记录的是用户选择及配置中的模型，不能据此认证中转商实际使用的模型。当前源码已修复，系统安装版没有替换。

## 证据与检查

全部真实调用只发送合成短挑战，未要求模型读取项目文件。成功启动的窗口均保持隐藏；临时会话、Bot、进程及 profile 已清理。官方测试的认证文件前后校验一致。

CC Switch 查询器使用只读数据库连接，未执行来源切换或写库操作，但 `api-batch-1` 和 `api-missing-2` 的源数据库前后哈希不同。变化来源未验证，因此不声称源文件在整个测试期间不变；其余运行的各次校验通过。

| 证据 | 证明的内容 |
| --- | --- |
| [完整渠道结果](assets/2026-11-28-live-model-channels/channel-results.md)／[汇总 JSON](assets/2026-11-28-live-model-channels/summary.json) | 32 个来源及 43 个模型条目的最新状态；42 个实际操作过发送，Claude 官方未测 |
| [正余额查询](assets/2026-11-28-live-model-channels/quota-live-fixed.json) | 6 个正余额、26 个未知；只保留分类，不保存具体余额 |
| [补测回执](assets/2026-11-28-live-model-channels/api-missing-2-result.json) | 被推广卡挡住的 5 个组合均已实际发出 |
| [修复后复验](assets/2026-11-28-live-model-channels/fixes-and-positive-3-result.json) | 智谱限流、Hiyo 空正文及两类 API 错误提示 |
| [Hiyo 原生对照](assets/2026-11-28-live-model-channels/hiyo-native-live-2.json) | 独立原生 app-server 也没有实时或结束快照回答；1 次 turn RPC，不代表底层 HTTP 次数 |
| [Bot 回执](assets/2026-11-28-live-model-channels/bot-deepseek-overseas-2-bot-result.json) | 设置、会话来源、真实回答、界面展示和清理 |
| [官方调用](assets/2026-11-28-live-model-channels/official-codex-3-result.json)／[认证隔离探针](assets/2026-11-28-live-model-channels/official-auth-isolation-result.json) | 真实超时与认证保护；隔离探针本身不调用模型 |
| [验证总回执](assets/2026-11-28-live-model-channels/verification/result.json) | npm run verify 的四组类型、导入边界、原生运行时和 5 文件／34 测试通过；每步硬超时 60 秒 |
| [构建回执](assets/2026-11-28-live-model-channels/verification/live-channels-fixed-build.result.json) | 独立生产构建通过，18.28 秒；随后只补一行类型声明，类型检查已复验 |
| [增量门禁](assets/2026-11-28-live-model-channels/verification/live-channels-changed-gate.txt)／[既有问题核对](assets/2026-11-28-live-model-channels/gate-existing-findings.json) | 最初发现的本轮类型问题已修复；另 5 类既有检查仍失败，28 个报告文件与修改前字节一致，未放宽基线 |
| [源码差异](assets/2026-11-28-live-model-channels/source-changes.diff)／[源码指纹](assets/2026-11-28-live-model-channels/source-changes.json) | 本轮 21 个产品及测试源码文件，保留已有改动，未动真实 Git 索引 |
| [交付检查](assets/2026-11-28-live-model-channels/delivery-check.json) | 6 个正余额来源全部经过界面发送；测试进程与临时目录已清理，源码指纹一致，真实 Git 索引未变 |

下面是实际 Bot 回答行的截图，截图只保留合成回答区域。

![Bot 实际回答](assets/2026-11-28-live-model-channels/bot-deepseek-overseas-2-bot-answer.png)

早期失败回执也保留：首轮测试弹窗定位、官方隔离启动方式、Bot 首次运行标记判断及原生诊断的路由字段校验曾使测试未完成，均未被算作供应商成功或模型回答。汇总中的发送次数指 UI 发送动作，包含启动准备拒绝；原生 CLI 可能重试，因此不代表实际 HTTP 请求次数或计费次数。

## 自行复核

在仓库根、已有工具链和本机 CC Switch 配置存在的前提下运行以下命令。第一条只清点，不消耗模型额度；第二条只汇总已有证据。

```sh
env PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  node --import tsx docs/reports/assets/2026-11-28-live-model-channels/verify-live-models.ts
node docs/reports/assets/2026-11-28-live-model-channels/summarize-live-results.mjs
```

真实复测需要先生成 `.dravion/live-models/out`，显式加 `--run --repeat` 并指定来源和新的运行名。以下只发一条海外 DeepSeek 短消息，会消耗少量额度；测试自动清理临时数据。

```sh
env PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" \
  ORCA_BACKGROUND_LAUNCH=1 node --import tsx \
  docs/reports/assets/2026-11-28-live-model-channels/verify-live-models.ts \
  --run --repeat --app claude \
  --provider ccs-2e2c4d6aa32998c30cbfa2c1cd4856eb7c1cd59b85a87e6c09aa817406f87735 \
  --model 'deepseek-flash[1M]' --name manual-overseas-next
```

额度工具的协议、TLS 修复和 16 组本地验证见[说明](assets/2026-11-28-live-model-channels/quota-inventory.md)。真实调用与失败诊断已移除密钥及其掩码片段，没有保存真实配置、数据库或完整会话日志。

## 按用户要求打开最新打包版

2026-11-28 已打开当时最新的独立 App 包 `dist/Dravion-20261128-models/mac-arm64/Dravion.app`，打包时间为当天 03:51（北京时间），启动命令成功且观察到对应主进程。06:49 的本轮验证构建仍位于 `.dravion/live-models`，尚未打成独立 App 包，因此这次打开的包不包含本轮最后两项客户端修复。系统安装版未替换。[启动回执](assets/2026-11-28-live-model-channels/open-latest-packaged-app.json)

## 参考

本轮对应 [R97 真实渠道验收](../requirements.md#live-model-channels-20261128)、[OT 完成记录](../milestones/OT-desktop.md#live-model-channels-20261128)和[源码来源登记](../source-provenance.md#live-model-channels-20261128)。Bots 与 WorkBuddy 的实现边界仍以 [ADR-078](../decisions.md#adr-078)为准。
