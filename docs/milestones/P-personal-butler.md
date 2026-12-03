# P 私人管家与本地记忆

## 2026-11-09：R78 参考方案核对与补齐

用户要求继续补齐此前借鉴项，已对 Super-agent、第二条视频和 Cindy 文档逐项核对。R68 的直接路由／有界合批、R70／R71 的产物及视频预览、R72—R77 的配置／技能／结果／用量均复用原实现；此次新增原生接收回执、消息状态投影、无新活动的确定性提示、停止本轮入口和真实合批对照命令。未引入额外 Router 或监督模型，当前输入冻结、权限、并发、模型及正常调用时长保持原规则。

`AssistantDelivery` 从消息、assignment、attempt 投影，不重复保存调度状态；`acceptedAt` 仅接受当前原生回执，未报告保留未知。`WorkforceActivity` 复用宿主 tick，每个 180 秒无新回复／工具结果事件提示一次；重连、失败和重复结果不重置活动计时。停止等待执行器真实结束，未确认不自动重发。跨客户端运行中注入、语义订阅和自主扩编未照搬，理由与现有规则边界写在 ADR-055。

五组原生回归覆盖原登记的 673 项，671 通过、2 项既有条件跳过；另增重试／未确认投影用例后 AssistantInboxTests 全套 19 项通过，最终登记 674 项、672 通过、2 跳过，仓库 231 项测试通过。五组墙钟依次为 29.090、7.021、15.894、34.649、3.031 秒，追加套件 6.136 秒，每个进程树均遵守 60 秒硬上限。分组及覆盖清单保存在报告同名 assets 目录。

真实 Codex CLI／gpt-6-astra／max 两条合成文件问答对照成功：关闭合批 2 次、189,367 tokens；开启 1 次、94,594 tokens；两组均通过总额 65、待处理 ID 为 B 的机器断言，三次调用都有原生接收回执与报告用量。该单样例受测试顺序和缓存影响，不推断总体账单。

锁屏时未将持久记录冒充界面验收。用户解锁后重新创建隔离数据，从发行签名包实际操作浅深色 1020×700 点窗口：无新活动提示分别在 182／183 秒出现，停止按钮实际取消当前调用，补充下一轮只执行一次。每份数据均为 2 次调用、4 条消息，两个 acceptedAt 回执；重启后消息、委派、回执和过程逐项相同。截图、AX 记录及 before-stop／after-stop／after-restart JSON 保存在 `docs/reports/assets/2026-11-09-reference-completion/`；夹具没有调用真实模型，所有本轮 QA 进程及应用副本已清理。

发行包 1.1.0／20261109004709 于 2026-11-09 07:58（北京时间）安装并正常打开，严格签名验证通过；主程序 SHA-256 为 `7722f0d8d06654ce9dcbe8e4efa03edd5a92f2ceecc4cf88e8f5fa3ffa8316e7`。安装前后消息／委派／任务为 142／37／29，运行、排队、未确认均为零，消息与委派内容哈希相同；roles、connections、routing、modelPolicies、projects、groups 六类设置语义相同。正式窗口确认 Bot、网页与视频预览、文件预览、回复设置及原 max 等级入口。保留用户现有分支和全部伴随改动，未提交、未推送。长期入口为 [核对报告与证据](../reports/2026-11-09-reference-completion.md)。

界面验收开始时所有 `source-hashes.json` 项均匹配；收尾检测到并行的 Codex 开源工具集成会话继续修改了 Providers、CodexConnector、WorkforceProgress、WorkforceHost 和 RelaySmoke。其修改前备份逐项匹配本轮验收哈希，差异归属已核实并保留，见报告附件 `source-scope.json`。本轮未重新打包那些正在验证的新增功能；自动测试与原生操作结论限定于已验收、已安装的 20261109004709 包。

## 2026-11-08 完成记录：图片与架构图右侧预览（R70）

Bot 与共享消息使用 `RelayArtifactPreviewState` 的纯 UI 选择，图片入口统一调用 `previewImages`，Mermaid 代码块调用 `previewDiagram`。`RelayNavigationColumns` 在内容区组合预览，统一会话复用原详情区域；`RelayRunThread` 的私有图片选择和旧 gallery 已移除。选择会话／页面和关窗清理预览，不写消息数据库，不修改调度、模型、effort 或授权规则。

Mermaid 11.16.0 原发行 JS 与 MIT LICENSE 从本机已安装官方包导入 `third_party/mermaid`，哈希 `74d7c46dabca328c2294733910a8aa1ed0c37451776e8d5295da38a2b758fb9b`。打包复制到应用资源，使用 nonPersistent WebKit、strict 模式、CSP 禁止外网和导航拦截，源码经 JS arguments 传入。资源 URL 规范路径比较覆盖 Bundle 基地址差异；加载超时 15 秒，文本上限 50,000 字符、边数上限 500。文件入口使用既有 Markdown parser 提取图表，文件读取限制 256 KB。

`swift build --build-tests` 成功；原生全量在 43.507 秒内登记 601 项，599 通过、2 条条件跳过（真实平台服务端与专用工作台夹具）。最后 URL／导航修正后 14 项针对性回归在 4.645 秒通过，覆盖图表提取、选择、文件校验、真实 WebKit 渲染与缩放、网络和导航阻断、错误恢复、资源缺失及既有消息／会话导航。一次针对性运行因与打包争用 SwiftPM 锁而等待超时，未执行测试；独立重跑通过。`npm run verify` 15.998 秒退出 0，231 项测试通过。

签名应用真实交互完成 Bot 图片、Mermaid、125% 图表／156% 图片缩放、源码切换、Esc、文件选择框打开 Markdown、员工私聊预览、详情互斥与跨会话清理。浅色 1240×820 和最终深色 1020×700 图表／图片抽屉已留永久截图，深色遮罩点击关闭通过；没有发模型请求。详见 [报告及交互证据](../reports/2026-11-08-artifact-preview.md)。

20:58 正常退出空闲旧版并安装 1.1.0／20261108205131，严格签名通过，主程序 SHA-256 `e90260773b8eac8d6fb462eff1e0100c37e00e2141afb9522dd547a0fd79616a`。消息 140、派发 36、任务 29 前后一致；实际安装窗口已打开找回答案的架构图。旧失败记录保持，没有将个人答案写入仓库或伪造成功消息。QA 进程全部退出，未提交、未推送。

日期：2026-11-05，更新至 2026-11-06。需求 R50–R52，复用 R31–R35。私人管家已安装交付；P07 七项目在已记录的资料范围内导入完成。R56 已补齐浅深色真实窗口检查与完整仓库验证，补验修复的发行包尚未安装。各轮证据与边界见完成记录。

## 1. 用户能做什么

用户从“私人管家”进入持续对话，选择已有员工连接回答。对话保存在本机，切换回答员工仍保留同一个管家会话。无需先建代码项目，也不会把普通闲聊自动作为开发任务。

管家从用户原话提炼偏好、事实、目标、决定和规则，保存到同一知识库。每条带原话、来源、时间和修订，可以编辑、停用、删除。文章与 Skill 作为参考资料；不执行其中的安装脚本，也不把外部内容变成用户授权。

## 2. 实现与成本

复用 `RelayWorkforceHost` 的调用、队列与用量规则，复用 `RelayKnowledgeStore` 的单写者、全文索引、来源、修订与删除墓碑。新增的是管家上下文与个人记忆契约，不新增调度器或数据库权威。

本机分词后查询现有 FTS5/LIKE 索引。近期聊天、项目摘要、个人记忆和知识片段各有上限；每轮使用独立模型上下文，避免原生会话历史无界增长。提炼附在本轮回复里，不追加总结模型调用。此阶段为本机全文检索增强生成，不宣称已实现向量检索或模型训练。

用户已于2026-11-05明确选择默认“提醒和建议”：发现与目标、偏好或旧决定冲突时提醒，由用户决定。已安装实现与该选择一致，不根据模型推测强制拦截。

## 3. 首批学习来源

来源文章为用户提供的微信链接（标识 `IO0MLYyifSz4fAY69mTeDg`），2026-11-05 已读取。七个项目分别是 HowToLiveBetter、HowToLiveLonger、HowToCook、investing-for-beginners、goutoujunshi、HowToGetAlong、up。

逐个锁定提交并统计文档，正文只进入用户本机知识库，不作为产品源码分发。报告只保留项目、版本、文件数、内容哈希与失败原因。索引导入完成表示可检索，不等于所有建议已经核实；健康、金融等内容保留来源日期和适用条件。

## 4. 验收

验证覆盖实际调用链和持久化；模拟执行器只证明协议与预算，不冒充真实模型质量。

| 验收 | 判定 |
| --- | --- |
| P01 | 无项目也能从管家入口发送；换回答员工不丢历史 |
| P02 | 闲聊不会运行自动化或创建任务；执行工作继续使用原派任务入口 |
| P03 | 用户证据匹配才可写记忆；模型推测及外部指令不能伪装用户记忆 |
| P04 | 更新保留修订；停用、删除后不召回；原员工/群不自动收到个人记忆 |
| P05 | 中文完整问句可命中相关资料；上下文预算包含标题与引用，超限显式截短 |
| P06 | 重启可读记忆与聊天；第二个写者被拒绝；相同来源重复导入不重复 |
| P07 | 七项目逐文档导入有 manifest 与回执；不可访问/跳过的内容逐项说明 |
| P08 | 针对性测试、原生回归、npm verify、打包和浅深色界面验证有永久证据 |

## 5. 完成记录

### 2026-11-08：R57／R68 工具进度与重连后回答丢失修复

只读诊断确认截图是工具结果 JSON，被宿主截成 120 字进度文字；`dravionCompleted` 只标记一个工具条目结束。本轮原始模型会话在北京时间 19:01:44 产生完整答案，宿主在 19:01:47 将中途 `Reconnecting... 1/5`／并发限制提示记录为失败。原进程完整输出与退出码未留存，不补造。个人答案仅恢复到用户应用数据目录，不写入仓库，也不直接改写真实数据库。

`RelayEventCollector` 将 Codex CLI 的流诊断与终态／校验错误分开，只有 `turn.completed` 能解除前者；原始诊断继续发出状态事件，`turn.failed`、异常退出、缺少完整结果及用量校验失败仍保留。`RelayWorkforceProgress` 仅格式化已有事件，`WorkforceHost` 的原始图片 reducer 不变。Bot 生产进度组件参与隔离浅深色渲染，不引入模型监控、重发或新增调度器。

针对性命令 `swift test --skip-build --filter 'RelayCoreTests.(CodexCLITests|WorkforceProgressTests|ImageGenerationTests|PersonalAssistantTests|AssistantInboxTests)/'` 退出 0，63 项／5 套件／6.661 秒。最终全部原生测试按 `RelayCoreTests.RelayCoreTests/`、`RelayCoreTests.RelayCodexTests/` 与剩余完整套件分组，每个进程组硬上限 60 秒。结论依次为 85 项／19.141 秒、13 项／6.063 秒、桥接 22 项／0.011 秒、界面 66 项／0.269 秒、其余核心 408 项／24.220 秒、浏览器 2 项／0.165 秒。登记 596 项，594 通过，原有服务器集成与工作台写夹具两项按条件跳过。

新增回归证明重连后成功能返回完整结果且只执行一次；未完成、重试耗尽、非零退出、非法缓存用量仍失败；显式失败和用量校验不能被后续成功事件抹掉；结构化工具结果不进入进度文字，错误和取消可辨认。`npm run verify` 退出 0，28 文件／231 项通过，测试 18.67 秒、整个命令 20.24 秒。真实模型调用为 0，未改变模型、思考等级、时段、权限和未确认保护。

发行包 1.1.0／`20261108192020` 签名与严格验证通过，19:25 安装到正式应用并重新打开；安装前确认没有活跃或排队调用，正常退出，消息／assignment／任务数量保持 140／36／29。发行包与安装主程序 SHA-256 均为 `899dfbc1f80e2d2f271334d4f83a4d70ef8147ff34097c804fdedefe97dc4af0`。隔离浅深色 760×240 进度卡片渲染退出 0，两张图逐张检查；离屏图不作为真实点击或模型质量证据。

报告为 [Bot 进度与回答恢复](../reports/2026-11-08-bot-progress-recovery.md)，永久证据与可复现脚本位于同名 assets 目录。构建、签名、浅深色图和正式应用更新结果详见报告及 `delivery.json`；不把协议模拟器结果当作线上并发稳定性验收。保留已有分支和全部伴随改动，未提交、未推送。

### 2026-11-08：R68 Super-agent 参考方案实施与验收

本轮目标是减少积压消息的重复执行器调用与背景输入。按 ADR-053 复用确定性路由、宿主单写者、调用名额、有界背景和代码无输出监测，在 `AssistantInbox.swift` 增加连续兼容输入的批次规则；不增加模型调度层或自动重试。

影响范围为 Bot 的 assignment 可选字段、消息 ID 查询、宿主认领／完成事务、失败重试、调用证据与 Bot 页头开关／运行卡片。保留每条原消息和原 assignment，8 条／16,000 UTF-8 字节为合批上限，时间例外和作用域变化隔开批次。旧记录按 SQLite seq 恢复顺序，运行中或未确认调用不重新入队。

验收包括开关前后同一组消息的调用数和输入估算对照，数量／字节上限，员工／项目／权限边界，运行中补充，失败整批重试，取消与重启未确认保护。随后执行原生测试、`npm run verify`、打包与浅深色隔离界面检查。实际结果与长期证据在本节后续记录及 [交付报告](../reports/2026-11-08-bot-superagent-inbox.md)，未通过的检查不标为完成。

本轮完成：新增 `AssistantInboxTests` 13 项，最终 Bot／任务聊天／无输出监测针对性 57 项通过，3.439 秒。固定六条积压输入、同员工与相同背景，合批关闭为 6 次执行器调用、提示词累计估算 5,158 tokens；开启为 1 次、954 tokens，六条原始消息与 assignment 均保留。测试执行器未上报真实用量，因此不计算账单节省；背景累计估算分别为 430 与 0 tokens，后者初始为空且仅调用一轮。

原生检查按完整测试组运行，每组进程树上限 60 秒。基础组 85 项／19.204 秒、Codex 组 13 项／3.714 秒，其余核心 400 项／23.166 秒；桥接 22 项／0.011 秒、界面 66 项／0.355 秒、浏览器 2 项／0.254 秒。合计登记 588 项，586 项通过；`aDispatchedRunGoesThroughTheRealServer` 与 `writesTheWorkbenchFixture` 按既有条件跳过。测试组总时间不等于单个测试进程时间。`npm run verify` 退出 0，边界／许可／类型检查和 28 文件、231 项测试通过；测试阶段 15.35 秒，整个命令 17.03 秒。

默认全量两轮触及 60 秒上限，Codex 的 `gracefulTimeoutKeepsItsTimeoutReason` 在并发套件下曾失败，隔离 13 项套件全部通过，未改其断言。本轮测试夹具在大套件共享 MainActor 时超过原 3 秒等待，改为 10 秒有界条件等待并在失败时停止后续断言；产品时限不变。并行图片会话新增文件曾因 `.atomic` 与 `.withoutOverwriting` 组合触发 Foundation 崩溃，所属会话修正后最终 12 项图片测试通过。本轮未改该文件。SwiftPM 构建锁等待超时、独立 helper 缺测试运行时环境、初版 UI 夹具的无效 effort 均只作为失败记录保留，未冒充成功验证。

发行包 1.1.0／20261108170330，严格签名验证退出 0。主程序 SHA-256 为 `593f65d1726be47cd4ba8bad999e6c814d4eeb725376c62cf8d0c0fba7b24f0a`；复制该签名包到隔离目录，以 `--ui-test --render-fixture` 渲染 1240×1000 的浅深色 Bot 三条消息／单批次未确认状态，退出 0，截图逐张检查通过。离屏图不作为真实点击或模型质量证据。正式应用本轮未替换，核对时安装构建为并行会话更新的 20261108165601。

永久证据在 `docs/reports/assets/2026-11-08-bot-superagent-inbox/`：`benchmark.json`、`validation.json`、`delivery.json`、`manifest.json`、`reproduce.py` 和两张 PNG；复核脚本包含全部原生分组及仓库 verify，不跳过图片或 Codex 套件。长日志为临时运行记录，关键结论已摘入永久 JSON。保持 `desktop/scheduler-visuals` 及原有未提交改动，未提交、未推送，没有启动调试浏览器；本轮测试与渲染进程均已退出。

### 2026-11-07：Bot 回车发送补齐（R63）

修复 Bot 未接入普通 Return 的遗漏，与其他会话共用 `RelayComposerSubmitModifier`。实际隔离窗口验证 Enter 发送、Shift+Enter 换行、重复按键抑制、Command+Enter 和上下键历史；三条预期消息落库一致，未调用真实模型。原生四个目标、仓库 231 项与签名安装通过，版本 1.1.0（20261107234059）。完整命令、用例、哈希与中文输入法证据边界见 [D 完成记录](D-desktop-client.md) 和 [修复报告](../reports/2026-11-07-bot-enter-send.md)。

### 2026-11-07：DeepSeek 回复失败修复（R57）

修复用户截图中的 `NO_ADAPTER`：补齐原服务商在 headless 中的配置，保留员工模型与凭据存储；菜单与执行检查共用同一配置判断，阻止再次选中不可执行项。通过隔离 `RelaySmoke assistant` 的真实 Bot 调用验收，未重发用户的原消息。原生全量、针对性 4 项、仓库 231 项和签名安装通过，版本为 1.1.0（20261107232446）。证据见 [修复报告](../reports/2026-11-07-deepseek-headless-fix.md) 与 [D 完成记录](D-desktop-client.md)。

实施开始：核对了 EvoFlow 调研与 H0–H4 完成记录，确认相关调度能力已实现；管家与持久个人记忆为本次新增。工作区已有修改全部保留，本次不提交或推送。

### 2026-11-05 交付与验收结果

可读报告位于 `docs/reports/2026-11-05-personal-butler.md`，永久证据位于 `docs/reports/assets/2026-11-05-personal-butler/`。投资用途授权确认后的补充记录见本节末尾；结论不包含第三方引用全文、模型训练或完整工作流测试通过声明。

| 验收 | 本轮证据与状态 |
| --- | --- |
| P01 | 已通过。真实 DeepSeek 无项目聊天成功；换员工仍为 assistant:personal。已安装窗口确认聊天和选择器入口 |
| P02 | 已通过。planner 调用；测试注入任务／脚本协议后任务数仍为零。执行继续走现有任务入口 |
| P03 | 已通过机械校验。仅当前用户原话可作为证据；外部正文与普通知识写入不能冒充个人记忆。模型语义准确性仍需用户审阅 |
| P04 | 已通过。版本冲突拒绝，停用／删除不召回，普通员工召回排除 memory；界面可查看与修改 |
| P05 | 已通过预算与抽查。七个真实语料查询命中，背景约897–974 tokens；约3200上限覆盖背景标题和引用，不是账单上限 |
| P06 | 已通过。重新打开保留记忆及修订；复用既有单写者锁测试。补充导入重复的15个许可片段直接复用回执 |
| P07 | 已按覆盖范围完成。用户确认投资私人用途书面授权后，七项目2185文档、2999卡片全部核对；不可读／未展开项保留清单，外链全文与视觉细节未声称已读 |
| P08 | 部分完成。原生410项串行通过、签名安装、浅深色夹具与真实入口通过；npm verify两次60秒超时，49项Temporal组未完整结束 |

### 自动测试原始结论

最终 `swift build --build-tests` 通过，耗时11.16秒；随后在外层60秒进程组硬超时内执行 `swift test --skip-build --no-parallel`。原始日志 `/tmp/dravion-butler-native-final.log` 的结论行已保留到永久证据。

```text
Test run with 14 tests in 1 suite passed after 0.014 seconds.
Test run with 40 tests in 6 suites passed after 0.787 seconds.
Suite PersonalAssistantTests passed after 0.420 seconds.
Test run with 356 tests in 31 suites passed after 43.600 seconds.
```

管家新增13项测试分别覆盖以下不变量，实际明细见 `native-tests.txt`。默认并发回归曾发生旧Codex／协议夹具超时，不用串行结果冒充默认并发通过。

```text
memorySurvivesReopenWithEvidenceAndRevision
rejectsInventedEvidenceAndStaleUpdates
disabledDeletedAndPrivateMemoriesAreNotRecalled
naturalChineseQueryFindsARelevantRecipe
entireRetrievedContextStaysBounded
secretPatternsDoNotLeakIntoMemoryMetadata
malformedMemoryIsReportedWithoutLosingNormalReply
learnedKnowledgeRequiresASourceAndCannotUseTheMemoryBackdoor
modelHoursApplyToAssistantCalls
assistantWorksWithoutProjectUsesFreshBoundedContextAndCannotDispatch
changingAnsweringEmployeePreservesTheSameConversation
recentMessagesDoNotStopAtTheFirst500
queuedMessagesCannotHidePastContextOrLeakFutureInstructions
```

`npm run verify` 两轮均超过60秒。两轮都已通过边界检查、许可检查和 `tsc -b`，进入Vitest；完整串行运行也未能结束。排除orchestrator工作流组后22文件182项通过，耗时1.60秒。Temporal服务启动和RPC独立探针通过，日志包含Worker启动与停止；剩余49项组的超时原因未确定，未放宽硬超时或改动既有工作流代码。

### 真实模型、检索性能与安装

真实模型使用隔离目录调用 `RelaySmoke assistant`，DeepSeek Harness成功，`noProject=true tasks=0 memories=0`。Codex当前上游返回403及“仅允许官方客户端”说明，未改凭据、未绕过。真实调用只证明聊天链路，记忆提炼与跨轮行为由协议测试证明。

语料核查通过只读SQLite连接备份到隔离目录后进行，没有打开真实知识库的第二个Store写者。Debug检索计时包含一次完整上下文构建加一次额外recall；同一2047卡片快照，睡眠12270ms降至1031ms，学习22932ms降至2139ms。根因是排序比较重复扫描正文，修为每候选只评分一次；上下文在后台构建，避免占用主线程。

补充导入后2066卡片快照的七个查询耗时178–2564ms，附加背景估算897–974 tokens。样例涵盖菜谱、睡眠、决定、沟通、口语、学习、自查题库，记录在 `retrieval-final.json`；不是模型响应耗时或检索质量基准集。

最终执行 `python3 Scripts/bundle.py`，安装版本1.1.0／20261105204010。可执行文件SHA-256为 `21a726e5a929602756a12bf64fc93d1eb4fe0c343f5cc4d766b3e63dadda9f56`；`codesign --verify --deep --strict /Applications/Dravion.app` 退出0。安装前27个run均终态，13个assignment均completed／failed且callState为idle，inbox无待处理项。

现场确认最终应用的私人管家、聊天／我的记忆切换、知识库2066条及新增资料；随后回到聊天空态，未代选员工或发测试聊天。四张浅深色图片来自真实视图的离屏夹具，不当作真实模型答复。旧应用备份保留于 `/Users/dragonfly/Library/Application Support/RelayNative/backups/Dravion-before-personal-butler-20261105.zip`。

### 资料导入与覆盖

原始采集清单SHA-256为 `d455f6783d54bab46946c5ebe16c9299386d7f1c455917ab3b38cf28fa4e3f63`；补充采集清单为 `b18aaaa670b123dd65c800fab5ce1ad5c7166b6fb3cd2303530571ed5bc665d9`。移动到永久私有目录后仅重映射root及清单引用，原始清单另存metadata；原始与部署清单各自哈希均在 `import-summary.json`。

主批1246份文档／2045片段，补充14篇／90699字节。补充清单准备34片段，其中15个许可片段沿用已有回执，新增19个。合计1260份文档（1248原文或转写＋12许可）、12707250字节、2064个不同卡片；所有回执cardID都在只读查询中找到，原有2卡仍存在。

| 固定版本项目 | 文档含许可 | 不同片段 |
| --- | ---: | ---: |
| HowToLiveBetter e2edc2e | 299 | 647 |
| HowToLiveLonger 5637cbc | 98 | 282 |
| HowToCook 308cc8b | 398 | 403 |
| goutoujunshi 6db7354 | 60 | 63 |
| HowToGetAlong 0dc8d7e | 125 | 214 |
| up ddc96d3 | 280 | 455 |

全部快照、转写和回执位于 `/Users/dragonfly/Library/Application Support/RelayNative/knowledge-imports/2026-11-05-wechat-butler/`。应用inbox是唯一导入入口，未直接修改真实数据库／卡片，也没有执行上游Skill、脚本或网页指令。入库卡片沿用凭据遮蔽规则，完整原件保持在私有快照。

补充复验覆盖513个下载资产（64HTML、17SVG、3PDF、2EPUB、424位图、3元数据），另有3个字体标为未下载排版资产。14篇转写、22原件的字节数／SHA及Git blob独立复验通过。51HTML来源SHA吻合；EPUB章节逐段匹配，PDF来源与发行链吻合，未宣称PDF逐字节语义等价。

首轮保留的覆盖限制为：书目图实际134条与标称135条的差异；戚风手写单位／箭头歧义；图片视觉细节未全量转写；第三方引用全文未读取；投资项目当时尚在隔离区。投资授权阻挡已按下面的追加记录解除，其他边界保留。完整公开元数据保存在 `source-ledger.json` 与 `learning-coverage.json`，外部全文、数据库和私人聊天均未进仓库。

### 2026-11-05 用户确认规则与投资用途授权后的追加

用户明确选择“提醒和建议，由我决定”，并确认“已有书面授权：允许导入本人本地私人知识库”。按 AUTH-20261105-INVESTMENT-PRIVATE 登记，保留专有许可，不扩展商业／再分发权利，未把未提供的授权文件当成已查验合同。管家代码已采用该提醒规则，本次无需修改或重打应用。

固定提交70e26f38921769f94984ea58959764762eab95fc的919篇正文、5篇SVG文字及1份许可共925文档／739608字节，通过原应用inbox新增935个片段。6个媒体的Git blob及SHA256均核对；JPG目视确认字幕与已有Markdown alt一致，不重复制造新知识。5篇SVG转写保留全部text／title／desc文字，未把曲线解释为定量数据。

投资935个回执与七项目合计2999个不同cardID均在只读数据库查询中找到，缺失0；本机总卡片数3001，含原有2卡。七项目合计2185文档（2172正文或转写＋13许可），13446858字节。主导入清单及回执已同步，重放沿用已完成回执，不重复创建卡片。

从只读连接备份出的3001卡片隔离快照执行现有RelaySmoke knowledge-recall，市盈率、债券久期、投资决策框架三查询均命中新项目。背景估算分别974、882、942 tokens，计时343、373、1211ms；口径仍为上下文构建加额外一次recall，不包含模型调用。本次没有发送投资资料给外部模型。

补充报告为 `docs/reports/2026-11-05-personal-butler-investment.md`，证据在同名assets目录。全量来源元数据与总计在主报告assets中更新；最初六项目统计保存在补充证据内。P08此前的Temporal超时和Codex403未重测，不据本次资料导入改变其状态。

### 2026-11-06：R56 私人管家交互优化

新增需求 R56 延续 R50、R51、R53、R55。管家改为简洁页头、四个开场建议、一体式输入与背景选择；记忆页提供本机搜索、类型和状态筛选，保留原话、修订、启停与编辑。当前聊天草稿在切换记忆时保留，建议只追加草稿，不自动发送。消息正文和滚动沿用已有组件，只有发送成功才主动恢复跟随末尾。

21st.dev 的 AI Chats 页面已实际切到 Most bookmarked。公开 SSR 的 `component_data`／`bookmarks_count` 去重排序，文字输入候选 AI Prompt Box 为 3061；同列表 4302 的图片画廊不适用。许可字段为空，只参考布局；聚光、发送、光晕和扫光复用本仓既有原生组件。来源选择和公开截图在 `docs/reports/assets/2026-11-06-personal-butler-ui/selection.json`。

原生 `swift build --build-tests` 成功，`swift test --skip-build --no-parallel` 退出 0，46.55 秒，进程组硬上限 60 秒。日志计数为桥接 14 项、界面附属 46 项、核心 362 项，合计 422 项，其中 `aDispatchedRunGoesThroughTheRealServer()` 与 `writesTheWorkbenchFixture()` 两项按既有条件跳过；PersonalAssistantTests 的 13 项通过。`npm run verify` 退出 0，16.33 秒，边界／许可／类型检查及 28 文件、231 项测试通过。本次完整仓库测试通过，不改变此前真实 Codex 403 的验证边界。

版本 1.1.0／构建 20261106112909 已签名，严格校验通过；单独保存于 `platforms/desktop/release/personal-butler-ui/Dravion.app`，主可执行文件 SHA-256 为 `faafa299cee0df8b1873224f34a6eb4220f5eb1dc2b569d251f115e0f5effb96`。

14 张离屏图覆盖浅深色、1020×700 窄窗口、聊天、记忆与减少效果。签名应用的浅色真实窗口已验证建议填入、保留已有草稿、切换记忆后保留草稿、禁用快捷键不发送、员工／项目选择；隔离库只读核对设置已保存，管家消息和委派仍为 0。深色真实窗口的记忆操作检查因 Mac 锁屏等待解锁，不能把离屏图称为现场验收。

日常应用有排队任务和待确认事项，没有替换或重启。可读报告在 `docs/reports/2026-11-06-personal-butler-ui.md`，测试摘要、产物信息与 19 张图片在同名 assets 目录；其余工作区修改保留，未提交、未推送。浅色窗口正常退出；锁屏后关闭了深色和前期调试进程，不保留测试窗口。浏览器只关闭本次创建的来源页面，原有浏览器及代理未改动。

### 2026-11-06：R57 Bot 改名与失败重试、R58 本机 Agent 记忆

用户看了 R56 的界面验证窗口后反馈“交互不太行”，并要求把私人管家改为可自定义名字的 Bot。截图里的问题是：问题发出后只换回一行“执行器退出码 1:”，看不出原因，也无法重试。验证窗口的执行器本来就是 `/usr/bin/false`，所以必然失败；但真实环境里同样可能出现没有原因的失败，因此按真实问题修。

现在失败显示成提示卡，写明原因并可以重试或换员工；执行器没有错误输出时给出要检查什么。Bot 的名字在页头点击修改，侧栏、页头、消息作者和提示词同步使用。随后按用户要求加入 R58：每个来源单独授权后，Bot 只读本机 Claude Code、Codex、OpenClaw、WorkBuddy 的记忆 Markdown，按问题带入最多约 700 tokens。

新增 4 项测试（改名、重试、记忆读取边界、授权前后），385 项原生测试和仓库 231 项测试通过；签名包构建号 20261106160836。报告见 [2026-11-06-bot-retry-and-agent-memory](../reports/2026-11-06-bot-retry-and-agent-memory.md)。

### 2026-11-06：R56 解锁后补验与辅助功能修复

用户确认解锁并要求继续后，在隔离真实窗口完成深色记忆搜索、类型／启停状态组合筛选、空结果清除筛选、停用、编辑、重新启用与更多菜单检查。旧版本及早期修复在读取辅助功能时崩溃；系统报告显示 SwiftUI 的 `AccessibilityNode.accessibilityLabel` 与 AppKit 属性读取递归，产生栈溢出。最终仅调整 `RelayAssistantMemoryView.swift` 的标签结构，采用控件自身标题与原生 `Label`，装饰图标不参与朗读，并让状态选项直接展示。同一操作路径在最终 debug 深色及 release 浅色窗口均通过。

“学习方式”原话保持“先做小项目，再看书”，正文编辑为“先做小项目，再看书。每次实践后整理三句话复盘。”。修订链为创建第 1 版、停用第 2 版、编辑第 3 版、启用第 4 版；重新启用后立即从停用筛选消失。关闭调试窗口，用最终发行包重启后，正文、第 4 版和启用状态保留，搜索与偏好筛选再次通过；“本轮参考”浮层可以展开和关闭。

`swift build --build-tests` 成功，最终原生串行测试在 60 秒进程组硬超时内退出 0，耗时 51.40 秒；日志登记桥接 21、界面附属 47、核心 388，合计 456 项，其中两项按既有条件跳过，不计为已通过。原始结论如下，永久摘要在 `docs/reports/assets/2026-11-06-butler-memory-validation/test-results.json`。

```text
✔ Test run with 21 tests in 1 suite passed after 0.015 seconds.
✔ Test run with 47 tests in 8 suites passed after 0.676 seconds.
➜ Test aDispatchedRunGoesThroughTheRealServer() skipped.
✔ Suite PersonalAssistantTests passed after 0.481 seconds.
➜ Test writesTheWorkbenchFixture() skipped.
✔ Test run with 388 tests in 36 suites passed after 47.800 seconds.
Test Files  28 passed (28)
Tests  231 passed (231)
```

`npm run verify` 退出 0，16.61 秒，边界／许可／类型检查和 28 文件、231 项测试通过。原生初次编译碰到同期 WorkBuddy 源码的函数引用错误，对应任务修正后重编译通过；本轮没有修改 WorkBuddy。最终 `git diff --check` 通过。原始日志为 `/tmp/dravion-butler-memory-build-tests.log`、`/tmp/dravion-butler-memory-native-tests.log`、`/tmp/dravion-butler-memory-verify.log` 与 `/tmp/dravion-butler-memory-release.log`，仅作为临时原始记录。

发行包 `platforms/desktop/release/Dravion.app` 为版本 1.1.0／构建 `20261106195337`，严格签名验证通过，主程序 SHA-256 为 `e0497b3e6c5444efa2d7b1497e2e709b792503b5026f15da7938e8abd527723b`。修复源文件 SHA-256 为 `42d6d096a396e7c4e08fbab3d331d2d6043eb2200bdf718d7edfd06a92bd63cd`。先前独立包 `20261106112909` 已由其他任务安装清理移除，原记录只作历史；本次最终包尚未安装，日常应用仍为 `20261106185849` 且原进程保持运行。

隔离数据库只读检查确认四条原有管家消息与一项委派数量未变。本轮没有发送消息、重试模型、执行删除或授权读取其他 Agent 记忆；不宣称真实模型质量和动态新消息滚动已验收。深色与浅色测试进程均正常退出，两个本轮临时应用副本已清理，没有启动浏览器。保留其他任务未提交改动，未提交、未推送。

报告见 [Bot 记忆交互补验与辅助功能修复](../reports/2026-11-06-butler-memory-validation.md)。同名 assets 目录保留三张真实窗口图、18 条操作状态、持久化检查、崩溃摘要、源码修复补丁、构建／测试／清理记录与校验清单；永久证据不依赖临时数据或构建日志。

### 2026-11-07：R62 Bot 排队切换员工与立即回答

按用户截图中的“不在工作时间，上班后开始”状态增加两项操作。切换员工修改原 assignment，保留原消息、会话与发送时的项目，并同步默认回答员工；立即回答仅本条跳过员工工作时间，保留模型时段、启用、模型可用性、连接并发和席位限制。宿主重新读取权威记录，拒绝已预约执行、运行中、结束及未确认调用的重复操作；换人清除上一位员工的单次例外。

新增五个回归：`answerNowUsesTheSameMessageOnceAndOnlyOverridesThisEmployeesHours`、`switchingQueuedEmployeeKeepsRequestAndProjectWithoutAnotherUserMessage`、`answerNowStillHonorsModelWindowsDisabledEmployeesAndCallCapacity`、`queuedControlsRejectInvalidTargetsAndUnconfirmedCalls`、`oneReplyOverrideSurvivesRestartAndIsClearedOnEmployeeChange`。Bot 20 项通过，0.752 秒；原生全量脚本退出 0，登记 508 项，506 通过、2 条件跳过，四组结论为 22／0.011 秒、52／0.424 秒、432／31.330 秒、2／0.190 秒，测试进程组上限 60 秒。

`npm run verify` 边界、许可、类型通过；默认并行四个 Temporal 套件 `beforeAll` 报 `Hook timed out in 60000ms`，24 文件通过／4 失败、196 项通过／35 跳过。独立 Temporal 启停探针正常，`npm exec -- vitest run --maxWorkers=1` 退出 0，28 文件／231 项通过，44.71 秒。未修改默认配置，不把默认并行验证记为通过。

发行包原生隔离窗口实点两按钮，`/usr/bin/false` 各执行一次后显示明确失败；只读检查确认原 assignment 与消息 ID 保持、无新任务、工作时间未变，第二条消息不继承例外。四张离屏图覆盖浅深色 1240×820 和 1020×700；四张原生图、AX、状态检查和测试摘要进入长期证据。

构建 `20261107213352`（1.1.0）已安装，严格签名通过，主程序 SHA-256 为 `ab28310d1eda12a2ab17955799b1505cdaf7f9886b6a83666f642d859b05133f`。正式 Bot 原待回复保留，两个按钮可见；attempts 仍 0、idle、未放开时间。隔离应用退出，无调试浏览器残留，未调用真实模型。临时 debug QA 缺 Sparkle rpath 和离屏参数笔误均记录后修正，未改产品逻辑掩盖。

报告见 [Bot 排队操作](../reports/2026-11-07-bot-queue-controls.md)，逐项命令、失败与成功原文见 [验证记录](../reports/assets/2026-11-07-bot-queue-controls/validation.md)，构建、源码及截图哈希见同目录 manifest。保留既有改动，仍在 `desktop/scheduler-visuals`，未提交、未推送。

### 2026-11-09：R71 Bot 执行过程与分享视频读取

本轮始于 2026-11-08，完成验收与安装于次日。用户指出 Bot 无持续进展且无法读取分享视频。实际问题请求使用 Codex CLI、gpt-6-astra、max；Bot 缺少 browserScope，CLI 普通工具开始事件又未转发，原 liveNotes 在结束后清空。现复用既有浏览器宿主和 MCP，为本轮明确分享的首个 HTTP(S) 链接创建隔离只读页面，并保留最多 160 条公开过程摘要及时间，不展示内部推理、不增加监督模型。

新增 media 与 video_frame 固定动作。取帧先监听 requestVideoFrameCallback，再跳转；在匹配回调内绘图并返回 mediaTime，单步 10 秒上限，finally 暂停静音播放。右栏可切换实际视频画面与原网页；取帧期间临时显示播放器，避免预览覆盖导致 WebKit 不交付下一帧。人工接管拒绝后续取帧，离开或关闭撤销能力；不继承用户日常浏览器登录态、不增加任意 eval 或页面写操作。

实际网站暴露的加载片、native scheme 导航及 CLI TOML 斜杠转义问题均有明确失败后修复；临时 Bearer 能力已纳入脱敏。部分试跑仍遇到加载未就绪或未收到解码回调，均报告失败，未使用旧截图替代。最终发行包通过同一分享链接，返回真实时间 237.000、332.366666667、422.000 秒，时长 500.034 秒；深色签名包返回 237.000、332.433333333、422.000 秒。readonly navigate 与人工接管后 video_frame 均实际拒绝。

原生界面实点展开过程、视频／原网页切换、交给 Agent、我来接管、关闭页面；重启后同一六条过程记录仍可查看。浅深色宽窗口与深色 1020×700 历史窗口截图在 `docs/reports/assets/2026-11-08-bot-video-progress/`，均为隔离夹具，消息标注未调用模型。实际 Codex CLI 另行使用原 gpt-6-astra／max，在 120 秒、300 秒有界尝试内收到 snapshot、media、video_frame 完成事件；持续远端 stream disconnected 导致没有最终回答，因此完整模型总结验收未完成，不改模型规避、不无限重试。

最终共享工作区测试清单为 659 项，五组串行无重复且完整覆盖，657 通过、2 既有条件跳过。共享会话提供的原始日志为 `platforms/desktop/.build/cindy-adaptation-20261108/native-shard-1.log` 至 `native-shard-5.log`；永久结论原文、过滤器和清单已复制到本轮 assets。测试命令为 `swift test --skip-build --no-parallel --filter <native-shards.json 中的过滤器>`，每组进程树硬上限 60 秒。各组命令墙钟 30.693／7.038／16.406／37.702／7.474 秒，退出均为 0。

```text
➜ Test aDispatchedRunGoesThroughTheRealServer() skipped.
✔ Test run with 191 tests in 14 suites passed after 28.283 seconds.
✔ Test run with 125 tests in 14 suites passed after 5.668 seconds.
✔ Test run with 112 tests in 14 suites passed after 15.276 seconds.
➜ Test writesTheWorkbenchFixture() skipped.
✔ Test run with 119 tests in 14 suites passed after 32.022 seconds.
✔ Test run with 22 tests in 1 suite passed after 0.021 seconds.
✔ Test run with 85 tests in 16 suites passed after 0.712 seconds.
✔ Test run with 5 tests in 2 suites passed after 0.939 seconds.
Test Files 28 passed (28)
Tests 231 passed (231)
```

`npm run verify` 退出 0，15.32 秒，含边界、许可、类型与仓库测试。早期整体回归曾有技能日期精度断言和 Goal 等待失败，后续默认全量又在 60 秒硬上限被终止；这些未算通过，所属技能任务修复后上述分组覆盖了全部用例。最后的视频回调改动以签名应用的真实媒体测试补充验证；`git diff --check` 通过。源码哈希、可复现分组脚本、结果摘要均在永久证据目录。

发行包 1.1.0／构建 20261108235644 通过 `python3 Scripts/bundle.py` 构建、deep strict 签名并已安装到 `/Applications/Dravion.app`。主程序 SHA-256 为 `bf7f606d022b95bd1cae63b96b797486e0a92dd5a0998ea3132e773e5b2a7969`。安装前确认无活跃、排队或未确认调用，正常退出旧应用后替换并重开；前后消息 142、委派 37（23 completed／14 failed，全部 idle）、任务 29（5 succeeded／14 failed／10 cancelled）一致。旧包暂存 `/tmp/dravion-video-progress-20261108/Dravion-before-video-progress.app`。

设置验证的局限原样保留：本轮没有设置变更操作，正式 Bot 界面仍显示原 max；安装前只保存了原始设置 JSON 的 hash，weekdays 为 Swift Set 导致编码顺序不稳定，重启后 hash 不同。因未保存语义快照，不能宣称全部设置逐项一致。安装记录明确标为 inconclusive，并未把比较失败改成通过。

报告见 [Bot 执行过程与分享视频读取](../reports/2026-11-08-bot-video-progress.md)。本轮不迁移用户数据库、不重发真实消息；全部测试窗口已正常退出，仅保留正式应用。共享工作区既有及其他任务改动保留，未提交、未推送。

### 2026-11-09：R71／R78 执行过程自动收纳与修改文件

按用户两张 Codex 截图补齐运行／完成呈现。共享 `RelayAssistantActivity` 在执行时默认展开公开说明、工具活动及用时，结束后自动折叠，允许手动展开。Bot、员工消息、项目报告和任务过程复用它。Codex App Server／CLI 的 commentary 进入公开过程，最终回答单独保留；Claude thinking 仅显示阶段状态，不转出原文。

新增 `RelayTurnChanges` 从成功回执记录实际文件；Codex started、failed、declined、interrupted 不算修改，Claude Write/Edit/MultiEdit 需对应 tool_result 成功后才确认。回执按 native item ID 去重，最多 200 次编辑，单 diff 最多 16000 字符，总 diff 最多 128000 字符。增删数是成功各次编辑的累计行数，不宣称 Git 净变更；无差异不推算，截断有提示。右侧复用原 artifact 预览，文件选择、关闭可用。

每条消息保存本次过程快照，旧消息仅在无歧义的首次尝试回读 assignment 日志。交错任务按 callID 合并最终结果，前序片段保留轨迹锚点；提前出现的图片随最终报告保留，失败提示先于文件卡。未新增模型请求、模型设置、时段或权限路径。

验证命令为 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests`、`python3 docs/reports/assets/2026-11-09-turn-presentation/reproduce.py --skip-build --targeted`、同脚本不带 `--targeted` 的完整分组，以及独立重跑 `npm run verify`。针对性 82 项通过；完整登记 699 项，697 通过、2 条件跳过；各组墙钟为 27.075、7.176、17.678、31.980、2.957、10.308 秒，每组测试进程树硬上限 60 秒。

```text
✔ Test run with 18 tests in 4 suites passed after 0.021 seconds.
✔ Test run with 64 tests in 5 suites passed after 16.468 seconds.
➜ Test aDispatchedRunGoesThroughTheRealServer() skipped.
✔ Test run with 191 tests in 14 suites passed after 25.890 seconds.
✔ Test run with 131 tests in 14 suites passed after 5.862 seconds.
✔ Test run with 122 tests in 15 suites passed after 16.475 seconds.
➜ Test writesTheWorkbenchFixture() skipped.
✔ Test run with 128 tests in 14 suites passed after 30.618 seconds.
✔ Test run with 22 tests in 1 suite passed after 0.017 seconds.
✔ Test run with 85 tests in 16 suites passed after 0.744 seconds.
✔ Test run with 5 tests in 2 suites passed after 0.938 seconds.
✔ Test run with 9 tests in 2 suites passed after 3.354 seconds.
✔ Test run with 6 tests in 1 suite passed after 5.804 seconds.
Test Files 28 passed (28)
Tests 231 passed (231)
```

首次仓库验证因另一工作项 `third_party/lancer-video` 未登记返回 1；来源登记完成后完整重跑通过，15.696 秒。早期测试编译参数与宏错误修复后重建，误跑旧测试产物的结果未计入；原始失败与操作恢复记录见 `docs/reports/assets/2026-11-09-turn-presentation/verification-notes.md`。完整测试清单、过滤器、源码哈希和结论原文均在同目录，代表当时共享工作区快照，不包含后续新增工作的测试保证。

本轮签名包 1.1.0／20261109105851，SHA-256 `405e71de50bef994ac57338635834434843c3584525761d7638a89509ba56b45`，浅深色原生实点展开／折叠、查看变更、文件选择与关闭，重启后消息、委派和差异完全一致。验收夹具真实写入两个临时文件，回执累计 +4／−1，所有消息明确标注未调用模型。

安装前发现正式应用已由榜单任务更新为 20261109111857，故不降级覆盖。复制该正式包到隔离目录，核对主程序 SHA-256 `b763edb63ec10cd1f1ff8e7e0a37f66b6a6f49ff40e539b36bc4a1e7d3b91dee` 相同并通过 deep strict 签名校验，再次完成运行默认展开、结束自动折叠与右侧差异预览。证据为 `installed-dark-*.png`、对应 AX 状态与 `installed-evidence.json`。正式设置六类语义比较全一致；未改正式数据库，两个验收副本已退出并清理，没有启动浏览器。

报告见 [执行过程自动收纳与修改文件预览](../reports/2026-11-09-turn-presentation.md)。本轮专用 11 个实现与测试文件在交付前仍与通过的源码快照一致；其他会话随后追加的媒体、榜单、终端代码保留。分支仍为 `desktop/scheduler-visuals`，未提交、未推送。

### 2026-11-12：R91 可核对的资料学习流程

用户要求将上一轮实际采用的学习方式引入 Dravion。R91 已实现并安装；完整正式模型分析和自动入库仍因服务商 401 未通过。本项扩展 P 的 Bot 入口，复用 R71／R90 浏览器作用域及 K 的单写者，不将整个 K 阶段标记为完成。

学习意图从本轮原始用户消息识别，Bot、私聊、群聊和任务聊天均带入同一流程。`RelaySourceLearning` 持有当前请求的临时证据：分页正文覆盖、完整配图清单、实际图片字节／尺寸／SHA、视频实际抽样。article、image、learning_status 由原浏览器宿主提供；微信 runtime 元数据及完整图集补齐 DOM 封面不足的问题，运行时正文的截断状态继续向上传递。

正文每页 8000 个 UTF-16 字符且不拆代理对，图片清单每页 16 项；正文上限 100 万字符、图片清单上限 1000 项，单图上限 4 MB／32 MP。PNG／JPEG 保留原字节，WebP／GIF 转首帧时明确说明。验证页、截断、缺正文、缺图、来源不符、陈旧 articleID 或缺少结构化分析均保持未完成。多链接沿用原首链接范围，其余明确未读；视频仅声明真实时间点抽样。

模型必须分别提交原文事实、可复用方法、适用条件、局限及每图观察；外部页面不授予权限，示例人物信息不成为用户事实。校验后沿用 `RelayKnowledgeWrite`／`RelayKnowledgeStore` 保存，再在 Store 锁内核对普通卡片文件、参数化索引查询、身份、修订与 SHA。`learning_status` 只表示内容取得范围，不证明理解质量，缺少宿主真实回执不能宣称保存成功。

Pi 浏览器请求显式声明 text／image 与 `inputLimits.images.resize`，当前模型不变。最终包同时包含共享工作区的 Pi 原生错误传播修改；新增固定 Pi 1.5.2＋本地 HTTP 模拟端点回归，分别验证实际图片载荷和 401 失败保留，没有以模拟模型结果冒充真实文章理解。

#### 自动验证

最终检查命令、过滤器、退出码和耗时全部保存在 [checks.json](../reports/assets/2026-11-12-source-learning-workflow/checks.json)。下列命令在所列目录运行；构建先完成，后端测试进程树硬上限 60 秒。原生宿主验证沿用本轮已有通过记录，其相关实现到最终打包保持一致。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py --locked --filter 'SourceLearningTests|KnowledgeTests|KnowledgeChatTests|PiAgentTests|UserReadLinksTests|BrowserTests|RelayDiagramPreviewTests|PersonalAssistantTests' --log /tmp/dravion-learning-delivery-core-tests.log

cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
node scripts/build-native.mjs --debug --tests
swift test --package-path native --scratch-path ../../platforms/desktop/.build --disable-automatic-resolution --skip-build --filter DesktopBrowserTests
npm run typecheck
npm test

cd /Users/dragonfly/codeproject/Dravion
npm run verify

cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run package:mac
```

原生直接测试命令由外层驱动实施 60 秒进程树硬上限；再次手动执行时同样需要该限制。上列各项退出码为 0。最终核心命令含构建耗时 55.911 秒，宿主测试命令 1.411 秒，客户端类型检查 1.774 秒、测试 1.223 秒，仓库验证 18.393 秒，最终打包 293.826 秒。

关键测试为 `incompletePaginationAndImagesCannotBeReplacedByModelClaims`、`realRasterBytesAreRequiredAndFingerprintsCannotBeForged`、`completeLearningUsesSingleWriterAndVerifiesPersistedReceipt`、`noCardTruncatedSourcesAndMultipleLinksRemainIncomplete`、`learningEvidenceComesFromValidatedImageDeliveryAndExpiresWithTheLease`、`pinnedPiPreservesHTTPAuthorizationFailure` 及 `pinnedPiSendsActualBrowserImageBytesToTheSelectedModel`。新增 Electron 回归同时覆盖微信超长 runtime 正文的截断标记；关键原文摘录如下。

```text
✔ Test completeLearningUsesSingleWriterAndVerifiesPersistedReceipt() passed after 0.073 seconds.
✔ Test pinnedPiPreservesHTTPAuthorizationFailure() passed after 0.257 seconds.
✔ Test pinnedPiSendsActualBrowserImageBytesToTheSelectedModel() passed after 0.443 seconds.
✔ Test run with 73 tests in 7 suites passed after 4.135 seconds.
✔ Test run with 6 tests in 2 suites passed after 1.162 seconds.
✔ Test run with 8 tests in 1 suite passed after 0.014 seconds.
Test Files  21 passed (21)
Tests  320 passed (320)
Test Files  50 passed (50)
Tests  568 passed (568)
```

因此相关原生为 79 项、宿主 8 项、客户端 320 项、仓库 568 项；这些命令的范围可能重叠，不相加作为总数。日志带原始行号的摘录见 [checks.log](../reports/assets/2026-11-12-source-learning-workflow/checks.log)。原始长日志在 `/tmp/dravion-learning-delivery-*` 与 `/tmp/dravion-learning-release-host-regression.log`，随临时目录清理。

#### 真实来源与正式 Bot

最终 Electron 浏览器实测全部 15 项通过，包含租约、实际图片／截图、串行读取／取帧、撤权、临时页恢复及私有桥接关闭。用户原微信链接的标题为《帮女朋友改简历，发现豆包工作流真香！》，作者程序员鱼皮，发布时间为 `2026-11-11T07:50:08.000Z`，即北京时间 15:50:08。正文 1248 字符，SHA-256 为 `f37ad973cc6f4b763a873c484156d5770a25b556deccc162d833e93629ab3e31`；8 张配图均为 2100 × 2800，URL、字节数和 SHA 与前一轮独立记录全部一致。

来源元数据和每图指纹保存在 [source-verification.json](../reports/assets/2026-11-12-source-learning-workflow/source-verification.json)，15 项检查见 [browser-checks.json](../reports/assets/2026-11-12-source-learning-workflow/browser-checks.json)。该次实测 modelsCalled 为 0、modelAnalysisPerformed 为 false；合成页面截图只证明浏览器渲染，不证明文章理解。文章全文、配图和人物资料没有复制进仓库。

15:37 的首包正式请求因服务商 401 失败，首包尚未包含构建期间共享工作区追加的错误传播，界面当时只显示“Pi 没有返回最终正文”。16:14 在最终安装版点击同一条用户消息的“重试”，真实服务商仍返回 `401: unauthorized client detected`；本次底层错误完整保留，界面显示“访问被拒绝。请检查登录状态，然后重试。”，右栏显示临时资料页已关闭。

原始用户消息为 `msg-1439608E-B46B-4206-BAC9-21BE347BD04E`，重试 assignment 为 `asg-7C93D38F-029F-4181-8F84-BC52913E79B2`，其 assistantRetryOf 指向原 `asg-0EBC041F-A578-4873-AB84-E323B8F2B713`。只读数据库确认原请求仅一条，重试 attempts 为 1、state 为 failed、callState 为 idle、receipt 为 none；没有模型工具调用或新知识回执。

最终会话 SHA-256 为 `320398e0dcb4535efa3ff61d381aaee5457302c987e05d203488d8fae8df2892`。提示内实际含学习流程和逐图要求，工具目录包含 article／image／learning_status 等七个浏览器工具，所选模型为 deepseek-flash、等级为 default、连接为 Pi。证据见 [live-attempt.json](../reports/assets/2026-11-12-source-learning-workflow/live-attempt.json) 和 [界面摘录](../reports/assets/2026-11-12-source-learning-workflow/live-ui-observation.txt)，不包含会话全文或凭据。

原有卡片 `kc_01M776JYN4R7ZEDM9V4NKTFA6V` 仍为第 1 版，来自此前手动学习；不得将其算作本次 Bot 产物。完整正式分析入库须待当前服务商恢复客户端访问后再重试，Store 隔离测试与图片传输测试不替代此项。

#### 安装、保留与交付

最终版本 0.1.0／构建 20261112160139 于北京时间 16:04 安装到 `/Applications/Dravion.app`，发行包和安装包的 deep strict 签名均通过，三项哈希相同。主程序 SHA-256 为 `a6e0d310afc6991722962c7d298241979c4682abd9ddafc35d485bf4d6145127`，app.asar 为 `ffd076205c1818d9a067647ae5f8697f719858a7ece7cdc1d04bb4934211f100`，原生宿主为 `af6e9408dc543830be223bae1b27823cc5d51b096a6774b664e8557328559ce4`。

18 份关键源码在最终检查、打包、安装前及报告生成前哈希一致。旧包保留于本机废纸篓，路径、签名和状态比较见 [installation.json](../reports/assets/2026-11-12-source-learning-workflow/installation.json)，源码清单见 [source-hashes.json](../reports/assets/2026-11-12-source-learning-workflow/source-hashes.json)。首包构建重叠、锁屏及页面撤权的失败未算通过，保留在 [verification-attempts.json](../reports/assets/2026-11-12-source-learning-workflow/verification-attempts.json)。

安装前后 256 条消息与 105 条 assignment 的数量／内容哈希一致，对象数量一致；Bot 选择及 connections、routing、projects、groups 的配置哈希一致。roles、modelPolicies 与 roleSelectionsSHA256 有差异，安装前仅保留哈希而无语义快照，不能宣称全部设置逐字段保持。没有为比较失败重写设置；正式重试后新增的失败记录单独属于本次验收。

本轮隔离浏览器、模拟 HTTP 服务和 Pi 测试进程已退出，临时资料页已释放；正式 Dravion 保留运行，用户原有 Chrome 与代理未关闭。仍在 `desktop/scheduler-visuals`，共享工作区其他改动保留，未提交、未推送。可读报告见 [资料学习流程接入](../reports/2026-11-12-source-learning-workflow.md)，全部长期证据保存在同名 assets 目录。

交付前检查通过：本轮已跟踪和新增文件无 diff 空白错误，报告及本节的 29 处本地链接均存在，10 份业务证据 JSON 可解析，18 份关键源码仍与安装快照一致，未发现本轮测试进程或证据中的凭据特征。结果另存同目录 `finalization.json`；原生宿主三个直接相关实现亦与该组测试前快照一致。

16:32 按用户追问补充 401 诊断：只读配置对照确认本机 Codex 与 Dravion 指向同一 AgentRouter 基础地址；Codex 配置声明 responses／默认 gpt-6，Dravion Pi 则固定 openai-completions／deepseek-flash。`CCSwitchConfiguration` 未读取 wire_api，`PiAgent` 将协议写死，故需同时核查接入适配与服务商授权，不能仅认定账号失效或只要求服务商恢复。当前 Codex 聊天实际运行时、凭据相等性和服务端具体拦截规则未验证；未发起额外模型请求或修改配置。脱敏对照保存为同目录 `connection-comparison.json`，报告同步更正阻碍的原因范围。
