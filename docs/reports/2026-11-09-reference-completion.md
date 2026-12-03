# 参考方案核对与缺口补齐

日期：2026-11-09。范围：R68、R71、R72—R78；依据为两次视频学习及 Cindy 参考文档。

## 1. 当前结论

此前有效方案已有大部分实现，本轮补上了收件证据、持续重连提示、停止本轮和真实合批对照。解锁后的浅深色实际操作、排队续接和重启保留均已通过，正式应用也已更新，可以使用；未照搬的机制及视频总结的验收边界在下文单独列明。

## 2. 核对与补齐

核对按用户能实际使用的能力进行，不把研究原型的所有机制当作必须照搬的功能。以下各项共用原调度器、状态和权限，未增加监督模型。

| 借鉴项 | 当前落点 | 证据与边界 |
| --- | --- | --- |
| Router／Worker 分工，简单请求直接处理 | `TaskDispatch.dispatchPreparedTask`、`WorkflowWalk`、`Scheduler` | 单人直接执行省去规划调用；多人审查仍按实际配置运行，见工作树协作报告 |
| 外部事件先经代码规则 | `WorkforceHost`、消息路由与触发器 | R76 回归保证员工回复、工具信息和普通回执不会变成用户新请求；显式工作流回执保留原语义 |
| 同一话题直投已有负责人，积压消息合批 | R61 的会话／收件人绑定，`AssistantInbox` | 同员工、项目、线程及归属版本的连续输入最多 8 条／16 KB；没有增加语义分类模型 |
| 长任务期间接收补充和停止 | 新增 `AssistantDelivery`，原持久消息队列，`stopAssistant` | 当前输入仍冻结，补充进入下一轮；原生回执与本机收件分开，停止等待真实结束，不标成“已即时插话” |
| 持久状态与执行会话分离 | `WorkforceDatabase`、`Scheduler`、`SessionPool` | 复用已有启动对账和未确认保护；本轮补验批次、接收回执与进度历史，不声称本轮做了跨设备迁移 |
| 独立检查进展 | 新增 `WorkforceActivity`，接入原宿主 tick | 持续重连、失败和相同工具结果不刷新活动时间；180 秒无新活动只提示一次，不替代成果验收 |
| 先明确目标、执行后验证、保留证据 | 原项目测试、工作树审查、完成策略和报告 | 普通回答结束与代码任务验证通过仍是不同概念；用户的并发、模型和时段规则保留 |
| 真正查看视频及展示产物 | R70／R71 的隔离 WebKit、字幕和解码帧、统一右栏 | 已有签名包实测证据；未做音频转录，不能称为完整听完视频 |
| 配置证据、按需工具、技能、统一结果、克制唤醒 | R72—R76 已由对应会话完成 | 详见 Cindy 实施报告，本轮复用而不重复新增另一套实现 |
| 按完整用量和结果衡量收益 | R77 用量入口，新 `RelaySmoke assistant-benchmark` | 同一模型与等级、两条合成文件问答，答案必须满足固定断言；失败和未知用量明确保留 |

消息下方现在能区分“已收件”“正在准备”“已发起调用但未报告收件”“客户端已接收”“已回复”“失败”和“待确认”。这只是调用事实，不能证明模型已经理解要求或成果通过验收。批次的每条消息、整批重试和未确认状态均按原 ID 关联。

进展提示只观察公开输出与工具结果，不读取隐藏推理。当前警示在有新活动时解除，历史记录保留；新增“停止本轮”只影响当前本机拥有的 Bot 调用，后续消息仍按原顺序处理。

## 3. 没有照搬与未验证的范围

跨客户端的运行中注入没有统一的可靠确认协议，R68 已确认本轮输入冻结。因此本轮实现可靠排队和真实收件显示，没有把排队伪装成实时注入。语义订阅、自主扩编和多层模型监督会增加调用或改变普通消息直接处理的边界，本轮没有启用。

跨设备迁移、Cindy 手机服务端和视频音频转录不属于这些已确认适配项。现有解码帧能力不能代替音频；此次修改也不能证明 Dravion 的真实开发总费用低于 Super-agent。

本轮真实模型的合成文件问答已经成功，上一轮真实分享视频的最终总结仍因远端断流没有验收完成。这两项是不同场景，合成问答成功不能用来补造视频总结通过的证据。网络失败不能折算成零消耗，缺失账单不能被估算值代替。

## 4. 验证证据

本次签名包对应的原生自动验证覆盖登记的 674 项用例，672 项通过、2 项按既有集成条件跳过。证据由五组串行回归和新增一项边界后的 AssistantInboxTests 全套 19 项验证组成，每组进程树硬上限仍为 60 秒；本轮产品修改在验证后未再调整。仓库 `npm run verify` 的边界、许可、类型及 231 项测试通过，`git diff --check` 通过。见 [覆盖核对](assets/2026-11-09-reference-completion/test-coverage.json)、[回归摘要](assets/2026-11-09-reference-completion/regression.json)、[分组清单](assets/2026-11-09-reference-completion/native-shards.json) 和 [追加边界验证](assets/2026-11-09-reference-completion/delivery-final.json)。

真实对照沿用当前员工的 Codex CLI、gpt-6-astra、max，在新的数据目录运行生产 Bot 派发路径。固定文件有 4 条订单，两个问题分别要求 paid 总额和 pending ID；关闭合批先运行，开启合批后运行，没有随机化顺序。两组均返回正确结果，3 次调用全部有原生接收回执和用量报告。见 [对照数据](assets/2026-11-09-reference-completion/benchmark.json) 与 [合成输入、回答和调用证据](assets/2026-11-09-reference-completion/synthetic-model-evidence.json)。

| 指标 | 关闭合批 | 开启合批 |
| --- | ---: | ---: |
| 用户消息／执行器调用 | 2／2 | 2／1 |
| 非缓存输入 | 41,554 | 4,952 |
| 缓存读取 | 145,920 | 88,704 |
| 缓存写入 | 0 | 0 |
| 输出 | 1,893 | 938 |
| 客户端上报总量 | 189,367 | 94,594 |
| 耗时 | 127.28 秒 | 55.82 秒 |
| 答案验收 | 总额 65、待处理 B | 总额 65、待处理 B |

此样例总量约少 50%，但后运行的一组可能受上游缓存预热影响；一个样例不足以分离合批和缓存的贡献，也不能代表总体收益。缓存与非缓存计费不同，本轮没有账户扣费凭据，因此表中不是费用。Dravion 构造的输入估算分别只有 1,840 和 1,013 tokens，也说明不能用提示词估算代替客户端的全部上下文消耗。

首次新对照命令编译时误用了不存在的 transport 枚举名，修正为既有 `.cli` 后通过构建；失败未算作验收。最终 1.1.0／20261109004709 包已通过严格签名，主程序 SHA-256 为 `7722f0d8d06654ce9dcbe8e4efa03edd5a92f2ceecc4cf88e8f5fa3ffa8316e7`。见 [构建清单](assets/2026-11-09-reference-completion/delivery.json)。

用户解锁后，重新创建两份隔离数据，从同一签名包实际操作 1020×700 点的浅色和深色窗口。持续重连分别经过 182 秒和 183 秒才出现一次无新活动提示；点击“停止本轮”后，原调用取消，补充进入下一轮并且只执行一次。两份数据均为 2 次调用、4 条消息，正常退出再启动后，消息、回执、委派和过程记录逐项相同。

这些截图证明签名应用的真实布局和按钮操作，执行结果来自明确标注的隔离执行器，不代表真实网络或模型稳定性；真实客户端接收证据来自前面的模型对照。原锁屏失败保留在 [界面验收记录](assets/2026-11-09-reference-completion/ui-validation.json) 中，未算作通过。所有本轮验收进程及临时应用副本已清理，见 [清理记录](assets/2026-11-09-reference-completion/cleanup.json)。

浅色运行中可以看到持续重连、最后一次新活动、完整过程和停止入口：

![浅色运行过程与无新活动提示](assets/2026-11-09-reference-completion/light-warning.png)

深色点击停止后，取消结果和下一轮补充回复同时保留：

![深色停止与排队补充完成](assets/2026-11-09-reference-completion/dark-stopped.png)

其余证据包括 [浅色收件状态](assets/2026-11-09-reference-completion/light-receipts.png)、[深色运行提示](assets/2026-11-09-reference-completion/dark-warning.png)、[重启后的过程详情](assets/2026-11-09-reference-completion/dark-restarted-history.png) 及浅深色 [持久数据核对一](assets/2026-11-09-reference-completion/light-after-restart.json)、[持久数据核对二](assets/2026-11-09-reference-completion/dark-after-restart.json)。这些数据只包含合成验收内容。

2026 年 11 月 9 日 07:58（北京时间），确认正式应用无运行、排队或未确认调用后，正常退出旧版，安装并打开上述签名包。142 条消息、37 个委派、29 项任务数量保持，消息和委派内容哈希也一致；角色、连接、路由、模型时段、项目和群组六类设置均按语义比较一致，weekdays 按集合排序。见 [安装前记录](assets/2026-11-09-reference-completion/installation-before.json)、[安装后比较](assets/2026-11-09-reference-completion/installation.json) 和 [正式窗口入口核对](assets/2026-11-09-reference-completion/production-ui.json)。个人内容和私有设置未写入仓库，旧应用包保留在本轮临时目录，供本机回退。

开始界面验收时，本轮源码哈希全部匹配。收尾时发现另一个正在执行的 Codex 开源工具集成会话追加修改了 5 个共享文件，其修改前备份均与本轮验收哈希一致。那些后续修改已保留，由对应会话继续验证；本报告的测试和安装结论仅对应 [验收源码清单](assets/2026-11-09-reference-completion/source-hashes.json) 与上述签名包，不扩展到后续工作区状态。差异归属见 [源码范围记录](assets/2026-11-09-reference-completion/source-scope.json)。

## 5. 自己复核

需要本机 Xcode、SwiftPM 依赖、Node 依赖和已登录的 Codex。真实对照会调用所选模型，必须用一个新建的隔离目录；它不会读取个人消息或修改正式配置。以下参数固定为本次核对到的 Codex CLI、gpt-6-astra、max。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --product RelaySmoke
.build/out/Products/Debug/RelaySmoke assistant-benchmark /tmp/dravion-bot-ab-new .sidecars codex-cli gpt-6-astra max cli
```

输出的 `benchmark.json` 记录每组调用数、耗时、输入估算、实际上报分项、收件回执、质量断言和失败。`comparable` 为 false 时不能计算有效节省率；即使为 true，也只代表这一组有两个问题的合成样例。

不调用模型的完整回归可在仓库根执行 `python3 docs/reports/assets/2026-11-09-reference-completion/reproduce.py`。脚本检查分组覆盖和重叠，每组进程树仍限制 60 秒。它验证执行时的工作区；若源码已被后续工作修改，应将结果作为新一轮验证记录。

界面复核需要已解锁的 Mac。用一个新的临时目录运行 `RelaySmoke ui-fixture <临时目录> .sidecars codex-cli`，复制签名应用到临时目录，再以 `RELAY_DATA_DIR=<临时目录>/data RELAY_UI_REFERENCE_COMPLETION=1 RELAY_UI_APPEARANCE=light` 启动副本的 `Contents/MacOS/Relay --ui-test`；深色改为 dark，并可加 `RELAY_UI_COMPACT=1`。夹具禁止真实连接，等待至少 180 秒后操作“停止本轮”，核对原调用取消、补充只执行一次、重启保留历史。完成后正常退出并移除本次应用副本，不将夹具指向正式数据目录。

## 6. 参考

设计和范围见 [需求 R78](../requirements.md)、[ADR-055](../decisions.md) 与 [P 阶段](../milestones/P-personal-butler.md)。前置能力见 [Super-agent 学习](2026-11-08-superagent-video-learning.md)、[收件合批](2026-11-08-bot-superagent-inbox.md)、[视频与进度](2026-11-08-bot-video-progress.md)、[Cindy 实施](2026-11-08-cindy-adaptation.md) 和 [消息用量](2026-11-08-message-token-usage.md)。

本轮复用仓库现有进程、协议、队列和测试夹具。GitHub／官方资料检索未返回可用内容，OpenAI 文档定向读取返回 HTTP 403；没有根据无法读取的页面新增协议猜测。原生事件形状以已有适配器、实际客户端回执及协议测试为准，未导入第三方实现。
