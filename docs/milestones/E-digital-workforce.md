# Dravion 数字员工、群聊与后台工作流开发文档

<a id="browser-source-learning-fix-20261113"></a>

## 2026-11-13 完成记录：当前作品范围与视频证据归属（R59／R82／R85／R91）

截图中的 `mcp__dravion_browser__image` 已进入工具处理，错误是 `Resource is not a supported raster image.`。旧正文选中了抖音的登录 article，约 80 字、1 张可列入清单的背景图和 1 张不支持的内联图；背景实际返回 HTTP 200、image/avif、11,203 字节。原媒体列出一个 63.414 秒视频和一个无可用时长的空播放器，九次取帧成功仍可能因后续 article 初始化清空证据而判未完成。脱敏事实见[诊断](../reports/assets/2026-11-13-browser-source-learning-fix/diagnosis.json)。

共享 `RelayBrowserScript` 用统一 sourceScope／sourceVideos 划定作品说明和当前播放器，排除登录、推荐及空预加载节点；普通网页仍识别正文容器外的视频。缺少真实作品区域时返回明确 accessIssue，未加载的真实内容继续阻止完成。浏览器将真实 AVIF 解码为完整尺寸 PNG，不支持的响应显示实际 MIME；原图片限制保留。

`RelaySourceLearning` 统一以 articleID 与 URL 归属正文、媒体与画面，同一文档的读取顺序不清空证据，不同文档即使 URL 相同也须重新读取。media 替换当前播放器清单；替换后的引用必须取得自己的画面。frame 缺少页面身份、实际图像或有效时间时明确失败，时间校验复用 `RelayBrowserTool.video_frame.validate`，原入库单写者和图片指纹检查不变。

新增用例为 `mediaAndFramesReadBeforeArticleRemainEvidenceForTheSameDocument`、`anotherDocumentAtTheSameURLCannotReuseOldVideoEvidence`、`replacedVideoReferencesRequireTheirOwnFrames` 和 `duplicateFramesAndAnUnloadedContentVideoRemainIncomplete`。红测结论是 `Test run with 9 tests in 1 suite failed after 0.037 seconds with 5 issues.`，共三项用例失败；真实浏览器红测为 `actual: 'Sign in'`、`expected: 'Actual source'`。

最终针对性命令为 `python3 platforms/desktop/Scripts/test.py --locked --filter 'SourceLearningTests|BrowserTests' --log /tmp/dravion-source-reading-after/native-tests.log`。结论分别为 `Test run with 17 tests in 2 suites passed after 0.062 seconds.` 和 `Test run with 6 tests in 2 suites passed after 0.764 seconds.`，该轮编译 14.03 秒，测试进程硬上限 60 秒。

`npm run verify` 为 `Test Files 55 passed (55)`、`Tests 632 passed (632)`、`Duration 15.79s`；桌面类型检查退出 0。最后的共享 JS／夹具调整之后已重跑 Swift 与真实浏览器，根 verify 和类型检查对应此前的本轮实现。各范围不能相加为不重复总数。完整结论和口径见[tests.json](../reports/assets/2026-11-13-browser-source-learning-fix/tests.json)及[原始结论行](../reports/assets/2026-11-13-browser-source-learning-fix/test-conclusions.txt)。

NAS 可作为获授权 Bot 的远程 MCP，但桌面当前只有内置工具入口，尚无任意 NAS 地址配置和多人共享成品。服务端既有 Streamable HTTP、Run／工作区令牌和 Pack 授权不能写成桌面已实现该功能。本轮不部署远程服务、不分享凭据；原用户视频未重发、未调用真实模型、未写知识卡片。

最终安装 0.1.0／`20261113165355`。签名包、源码隔离、实际页面复查和数据保留证据见 U 同名记录与[交付报告](../reports/2026-11-13-browser-source-learning-fix.md)；仅本轮四个源码／测试文件另存[changes.patch](../reports/assets/2026-11-13-browser-source-learning-fix/changes.patch)。保留并行插件开发及原工作区改动，未提交或推送。

<a id="browser-reading-and-app-cleanup-20261113"></a>

## 2026-11-13 完成记录：引用资料续读与当前自动化入口（R59／R82／R85／R91）

用户截图对应的主程序已是当时最新构建 `20261113141521`。原始用户资料存在于较早消息，当前学习请求使用 `replyTo`，后续只发“继续”；旧 `UserReadLinks` 只取当前文本，导致浏览器和 SourceLearning 均未连接。员工另行调用了仓库内旧 App 的自动化入口并触发钥匙串 -50；历史下载器还曾报告缺少 yt-dlp。脱敏诊断见[diagnosis.json](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/diagnosis.json)。

`userReadMaterial` 集中返回链接与学习意图，WorkforceHost 每轮只查询一次。来源限于同会话、当前请求之前的持久化用户消息；支持明确引用和多轮继续，无关新请求打断普通续接。上下文、模型消息、跨会话、未来消息、委派、工作流和回执不授权。链接最多 8 个、历史最多 500 条、引用链最多 32 层；超限明确失败。

SourceLearning 说明明确直接读取页面字幕与真实画面，不要求先下载完整视频。自动化能力说明复用 scheduler 注入的当前宿主命令，能力 revision 同时包含模块与执行入口；旧 revision 拒绝，读取说明不执行脚本。没有增加执行器、权限、静默回退或下载依赖。

新增行为用例为 `learningAQuotedUserLinkGrantsTheOriginalPage`、`continueRetainsTheReferencedMaterialAndLearningBeforeThisRequest`、`continuingAnUnrelatedRequestDoesNotReviveAnOlderLink`、`quotedModelLinksAndOtherChannelsDoNotGrantPageAccess`、`aQuoteWithoutAReadRequestDoesNotOpenTheReferencedPage`、`repeatedContinuesKeepTheSourceWithinTheReferenceLimit` 及 `automationDiscoveryUsesTheCurrentHostAndInvalidatesStaleCommands`。私聊、群聊、任务聊天与 Bot 通过参数化验证。

修复前 7 项／1 套件在 0.155 秒内产生 12 条断言失败。最终相关命令为 `python3 platforms/desktop/Scripts/test.py --locked --filter 'UserReadLinksTests|EmployeeSkillsTests|SourceLearningTests|SessionRecoveryTests|CapabilityDiscoveryTests|AutomationTests' --log /tmp/dravion-browser-links-final.log`；结论为 `Test run with 64 tests in 6 suites passed after 14.346 seconds.`。原生宿主为 71 项／8 套件、3.154 秒，桌面类型检查通过；后端测试进程硬上限保持 60 秒。

`npm run verify` 通过，55 文件／632 项，测试 14.71 秒、完整命令 19.148 秒。初次生成清单过期已通过原 `architecture:snapshot` 更新；未关闭检查。并行资源补验为 2 项通过、2 项在线探针跳过，不计为真实模型通过。逐项结论、命令及失败历史见[测试记录](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/test-results.json)、[原始结论行](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/test-conclusions.txt)和[失败记录](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/failure-history.json)。

最终安装 0.1.0／`20261113152639`，验签及运行状态正常。浏览器、打包、34 个旧副本清理及数据摘要见 U 同日记录和[交付报告](../reports/2026-11-13-browser-reading-and-app-cleanup.md)。用户原视频未重发、未调用真实模型，不宣称已学完外部视频。七个源码／测试文件的独立补丁和自动生成清单另存[changes.patch](../reports/assets/2026-11-13-browser-reading-and-app-cleanup/changes.patch)，保留全部并行改动，未提交或推送。

## 2026-11-13 完成记录：员工续聊说明与本轮文件快照（R23／R29／R61／R82）

员工续聊固定说明按原生会话及内容指纹复用；仅在连接器明确支持 sessionResume、已有成功指纹且身份未变时省略。当前请求、引用、步骤摘要和动态工具租约保留；失败不推进指纹，旧线程和换会话补回说明。`startingFreshSession()` 统一恢复信息，Pi 技能刷新换会话也走此入口，没有降低模型或思考等级。

原有 attempt checkpoint 现与最终持久消息关联，`turn.changes` 从该消息验证 channel、assignment、thread 和 checkpoint。文件列表与差异读取冻结 before／after trees，不读取后来工作区冒充旧轮次；NUL 解析和 literal pathspec 处理中文、空格、重命名、删除及二进制。选中文件必须属于该快照；最大 128,000 字符的预览截断明确显示。

### 根因与速度证据

只读观察的一轮员工调用总计约 42 秒，本地准备约 4 秒，调用至完成约 38 秒。该轮普通输入 35,851、缓存读取 146,694、输出 2,674 tokens；182,545 是含缓存的整轮累计输入，不是单次上下文长度。目录检查 0.036 秒、MCP 列表 0.027 秒。员工与本机 Codex 默认均为 gpt-6-astra／max；CLI JSONL 整段完成后才交付消息，不能等同于 Codex App 的逐字显示链路。

合成私聊续轮请求由 5,190 降为 1,855 字节，群聊由 5,235 降为 1,855 字节。约 64% 只表示应用生成请求的 UTF-8 字节减少，不表示延迟改善。未进行同条件真实模型 A/B。脱敏原值及结论行见[速度证据](../reports/assets/2026-11-13-employee-reply-latency/)。

### 自动验证

所有后端单元测试进程硬上限 60 秒，编译独立进行。各运行范围存在重叠，数量不相加；首次红测保留，最终结果如下。

| 范围 | 结果 | 测试耗时 |
| --- | --- | --- |
| 修复前新增回归 | 2 项／1 组，5 个断言问题 | 2.572 秒 |
| 修复后会话恢复 | 12 项／1 组通过 | 8.367 秒 |
| 续聊及员工核心综合回归 | 118 项／9 组通过 | 13.253 秒 |
| 文件快照与会话恢复 | 53 项／4 组通过 | 12.121 秒 |
| DesktopTurnChangesTests | 1 项／1 组通过 | 0.391 秒；完整进程 3.892 秒 |

118 项覆盖 SessionRecoveryTests、PiAgentTests、ExecutorCapabilityTests、ConversationRoutingTests、CallConfigurationTests、WorkforceActivityTests、WorkforceProgressTests、WorkforceTests、EmployeeMemoryTests。新增关键用例为 `resumedConversationsReuseInstructionsWithoutDroppingTheCurrentRequest`、`instructionsAreKeptWithoutUsableResumeEvidence`、`contextChangesResendInstructions`、`anAdapterStartingFreshRestoresInstructionsExactlyOnce`、`legacyThreadsReattachInstructionsOnce` 与 `changedInstructionsAreReattachedUntilATurnSucceeds`。

快照边界由 `fileChangesUseFrozenTreesAndPreserveUnusualNamesAndBinaryCounts` 验证；命令边界由 `previewIsBoundToThePersistedMessageAndSurvivesLaterWorkspaceEdits` 验证实际快照、后续工作区修改不串、跨会话／缺失消息／越界路径拒绝。

同日补充了隔离 mock 验收视频，覆盖正常进度、工具输入与输出、模型提示、2/5 重连、历史重载和最终失败。录像为 VP9 WebM，1920 × 1280、30 fps、1 分 59.3 秒；`recording.json` 记录 3,075 帧及 118.439 秒实际耗时，ffmpeg 在 0、20、40、60、80、100、118 秒均解码出完整画面。五项界面断言通过，没有 renderer 异常，隔离宿主正常退出并清理数据。补充脚本后 `npm run verify` 为 57 文件／651 项通过，测试 15.14 秒、完整命令 19.436 秒。该录像只证明 mock 事件在客户端中的呈现，不证明真实模型耗时或与 Codex 同速，见[报告视频段](../reports/2026-11-13-employee-reply-latency.md)、[原始录制记录](../reports/assets/2026-11-13-employee-reply-latency/execution-notices-demo/recording.json)和[视频校验](../reports/assets/2026-11-13-employee-reply-latency/execution-notices-demo/video-validation.json)。

```sh
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'SessionRecoveryTests|PiAgentTests|ExecutorCapabilityTests|ConversationRoutingTests|CallConfigurationTests|WorkforceActivityTests|WorkforceProgressTests|WorkforceTests|EmployeeMemoryTests' \
  --log /tmp/dravion-reply-latency-core-final.log
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'CheckpointFileChangesTests|TurnChangesTests|WorkforceTests|SessionRecoveryTests' \
  --log /tmp/dravion-turn-changes-core.log
```

原生宿主先用 `node apps/desktop-client/scripts/build-native.mjs --debug --tests` 编译，再以 60 秒进程上限执行 `swift test --skip-build --package-path apps/desktop-client/native --scratch-path platforms/desktop/.build --disable-automatic-resolution --filter DesktopTurnChangesTests`。测试结论行、命令与原始日志摘要见[速度测试记录](../reports/assets/2026-11-13-employee-reply-latency/test-results.json)及[文件测试记录](../reports/assets/2026-11-13-turn-file-changes/test-results.json)。

### 交付

Mac 0.1.0／20261113141521 已安装，签名包、真实隔离窗口、623 项仓库验证、像素与安装核对见 U 同日完成记录。276 条消息聚合摘要安装前后一致；追加重启的逐字段比较仅有星期集合数组顺序变化，配置含义与已观察模型选择保持。首次安装只记录配置总摘要，其失败检查原样保留，不能恢复首次全部字段差异。

人可读入口为[员工速度报告](../reports/2026-11-13-employee-reply-latency.md)和[文件变更报告](../reports/2026-11-13-turn-file-changes.md)。本记录只交付上述范围，不提升 E 的独立后台宿主、PR／CI 等原有未完成项；保留全部既有改动，未提交或推送。

## 2026-11-10 完成记录：恢复、协作与全量回归

OpenManus 后续验证现已完成。步骤、协作和会话恢复测试按调用及回写阶段等待，继续核对原消息、原线程、权限、调用次数与只纠偏一次；员工技能重启失败时的清理不再掩盖原始异常。没有修改生产重试策略或通过模拟结果满足断言。

最终定向 61 项／7 组通过，10.231 秒；未经筛选的全量原生 878 项／102 组通过，38.697 秒；构建通过，718 个登记输入在构建与测试期间一致。完整 npm run verify 的边界、来源、类型及 29 文件／248 项也通过，17.010 秒。每个测试进程组硬限 60 秒，原失败与修正后的完整命令见 [验证记录](../reports/assets/2026-11-10-openmanus-regression-completion/validation.md)。

R81 档位、沙箱与评测路径的修正属于并行工作，本轮只核对登记快照的集成结果，其归档时后续变化单列。当前 20261110180240 安装包已包含公共文件锁，本轮核对版本和签名，没有重复安装。人可读入口为 [完成报告](../reports/2026-11-10-openmanus-regression-completion.md)，发行摘要见 [D 完成记录](D-desktop-client.md)；以下历史状态保留，E3／E4／E5 等独立未完成项不变。

## 2026-11-10 续验记录：单写者文件锁与原并发组合（R23／R29）

协作数据库、知识库与媒体缓存统一使用 RelayFileLock：抢锁失败的局部描述符只关闭一次，成功后才建立持有对象，避免失败初始化的析构误关其他线程的管道。单写者错误、媒体符号链接保护和数据格式保持；子程序执行新映像时由 O_CLOEXEC 关闭继承的锁描述符。旧版无效描述符断点、新版有效描述符断点及准确代码差异见 [验证记录](../reports/assets/2026-11-10-openmanus-verification-followup/validation.md)。

原生构建通过，51 项锁／存储回归和 201 项原并发组合通过；后者与旧崩溃命令相同，没有拆组。研究仓库归位后完整 npm run verify 的 248 项通过。全量原生 849 项仍有 5 项失败，其中步骤等待用例独立复验通过，R81 的另外 4 项仍失败；不以定向通过替代全量通过。全部测试进程组硬限 60 秒，实际命令、耗时和断言留在同名证据目录。

本轮只交付源码与续验证据，正式 App 仍为上一轮 20261110162856，不包含此锁修复。人可读入口为 [续验报告](../reports/2026-11-10-openmanus-verification-followup.md)，发行边界和并行工作区变化见 [D 续验记录](D-desktop-client.md)。E3／E4／E5 等独立未完成项继续保持原状态。

## 2026-11-10 完成记录：员工步骤提示与纠偏消费（R68／R78／R80／ADR-060）

普通会话、Bot、任务群、后台工作流和主动建议的既有调用带入宿主步骤摘要。摘要从 assignment／run／实际协作回执产生，接手、暂停恢复和汇总有明确动作；合批引用整批原文，员工回复或文件快照不冒充验收通过。重复观察按请求、员工、项目和步骤隔离，route／retry 来源只共享一次纠偏限额，不共享重复计数，不新增调用或授权。

最终原生分组 218 项通过，重点覆盖暂停／恢复／宿主重启仍只附一次、原用户消息不复制、未知调用不重放、分支隔离及汇总实际回执。工具网关与类型检查通过，仓库 248 项单测通过；完整门禁的 OpenMausBot 来源阻断及原生并发组合管道崩溃如实保留。完整用例和命令见 [验证记录](../reports/assets/2026-11-10-openmanus-step-guidance/validation.md)。

最终发行包的浅深色隔离验收均完成协作、原线程汇总与后续队列，每个原请求仅一次纠偏。Release 1.1.0／20261110162856 已安装，正式业务内容摘要保持；真实模型仅验证两条文件问答，不作为长任务或协作质量证明。见 [报告](../reports/2026-11-10-openmanus-step-guidance.md) 与 [D 同日记录](D-desktop-client.md)。E3／E4／E5 等独立未完成项保持原状态。

## 2026-11-10 完成记录：会话协作与员工全局暂停（R80／ADR-058）

普通会话受本轮用户明确协作授权的 route 已进入原 assignment／thread 调度。宿主固定调用身份和项目，每轮最多两位协作者、每位一项；分工幂等持久化，负责人交还执行权后才执行协作，终态回执仅生成一次原线程汇总。原消息占住 FIFO 位置，引用、否定、疑问、协作回执与受限工具白名单不会扩大权限。

员工全局 paused 从实时 baseID 读取，聊天与项目分别取消该员工的实际调用，保留已完成步骤与队列。其他员工可独立执行的步骤继续；恢复员工不解除原有用户、审批或预算暂停，未知外部调用保持暂停与项目锁。队列只是既有消息和 assignment 的投影，没有增加新的调度服务或常驻路由模型。

最终原生定向 110 项通过，另有调度 20 项通过；关键用例覆盖原线程汇总、失败回传、权限收窄、租约撤销、多会话暂停、@ 收件人与标题控制分离、恢复独立步骤及未确认项目调用。完整用例与命令见 [验证记录](../reports/assets/2026-11-10-conversation-routing-queue/validation.md)；仓库验证 29 文件／242 项通过，原生全量未重跑。

最终发行包的浅深色隔离执行均确认一个协作者、一个汇总、原请求暂停后续接及后续消息顺序。Release 1.1.0／20261110145137 已安装，正式业务消息、委派与项目任务摘要保持，连接和员工档案摘要差异如实记录；没有用隔离执行器冒充真实 Codex／DeepSeek 联合调用。

人可读入口见 [R80 报告](../reports/2026-11-10-conversation-routing-queue.md)，构建、安装、数据边界与清理详见 [D 同日记录](D-desktop-client.md)。保留 E3、E4 独立宿主、E5–E8 等既有未完成项，未扩大 E 整体完成声明。

## 2026-11-08 完成记录：员工记忆导入与保存（R64）

按 2026-11-07 用户要求实现员工独立记忆。`EmployeeMemory.swift` 复用既有 notes／profile 和协作宿主唯一写者，按连接器只读导入本机记忆，使用稳定来源 ID 与指纹更新，保留停用状态和异步期间的笔记修改。私聊、常驻群、任务群与工作流共用调用入口，回复中的提案校验当前用户连续原话后写入并给回执。群聊和项目中的新增记忆不扩大范围，更新需旧 ID／版本，关闭记忆会使旧客户端会话失效；Bot 仍使用独立授权。

`EmployeeMemoryTests` 11 项通过（4.700 秒），覆盖来源白名单、文件边界、重启、作用域、版本冲突、停用、调用中关闭、会话链路和约 1200 tokens 上限。`python3 Scripts/test.py` 退出 0，原生登记 526 项、524 通过、2 条件跳过；四目标 22／56／446／2 项，核心目标 31.530 秒，测试进程组硬上限 60 秒。默认 `npm run verify` 退出 0，28 文件／231 项通过；边界、许可和类型检查通过。首次夹具未释放旧宿主触发 `.locked`，修正夹具后通过，未改变唯一写者锁。

构建 `20261108000047` 已安装并严格验签，发行与安装主程序 SHA-256 均为 `d45bd23375e7caff5b257f9f662383886d47ed375266dd0aaff1cee54a5a557a`。正式应用启动导入后，只读核对七位员工全部检查且无错误：Claude 三位各九份、Codex 两位各两份、WorkBuddy 两份、DeepSeek 无可导入来源，后续记忆由 Dravion 保存。源内容不进入报告。

完整用例、原生操作、安装备份和真实数量见 [长期验证记录](../reports/assets/2026-11-07-employee-memory/validation.md)；用户可读入口见 [员工记忆报告](../reports/2026-11-07-employee-memory.md)。本条仅更新 R64，不提升 E 阶段其他未完成能力的验收状态；没有提交或推送。

## 2026-11-07 完成记录：普通消息直接处理（R61）

根据用户确认，普通私聊和常驻群消息直接交给收件员工；显式 @ 可以从私聊点名其他员工，结果回原会话。只有主动“作为任务”才使用 R37 的任务派发，普通消息的模型派发块被明确拒绝。项目任务明确点名／选人及终态消息直接执行，不重复创建 run、不修改旧完成记录。

沿用 assignment／thread，新增可选 directExecution／executionProject，旧记录不迁移；直接处理与旧只读派发线程隔离，项目发送时固定，复用调度名额、模型时段、目录互斥、快照和未确认调用保护。启用状态集中读取实时 baseID，历史快照、第二席位、候补和排队不绕过停用，最终执行前再次校验。

原生全量退出 0（22、52、427、2，另有两项 skipped），核心 31.425 秒；仓库验证 231 项通过。实机向已完成会话发送 @ 消息后，在原会话显示本地测试连接退出码 1，没有新任务表单；两个既有 run 的 ID、成功状态和 endedAt 不变。员工开关立即更新候选，重启后启用／停用状态保留。

已核对日常应用为 Release 1.1.0／20261107125256，主程序 SHA-256 为 `8404106b0ea1e9a7106dfa4eb369d36dac4add8f29df0fba1bd10f557882f387`，严格签名退出 0，原会话与 @ 草稿保留。新增／调整用例、CLI 进程边界与实机记录见 [验证记录](../reports/assets/2026-11-07-chat-controls/validation.md)，可读摘要见 [报告](../reports/2026-11-07-chat-controls.md)。不把替身调用当作真实账号验证。

- 版本：1.1，2026-11-01；补充原有前端保持不变的实施边界。
- 状态：**E0／E1／E2／E4 的平台与本机主链路已实现并通过自动化测试；E3 本机快照与 Diff 已实现；E5 本地工作树、集成测试与实时页面已部分实现；E5 PR／CI、E6–E8 及 E4 的独立后台宿主尚未完成**（见第 17 节及本次完成记录）。

## 2026-11-07 完成记录：本地工作树并发与恢复

本次完成 R25／ADR-046 的本地执行部分，由 `RelayScheduler` 调用 `RelayParallelWorkspaceService` 管理集成树与独立任务树。新建任务可单人直接执行或选择工作树协作；旧任务不迁移，开发仓库本身没有因此切分支或提交。

真实临时 Git 仓库测试覆盖两员工并发峰值为 2、A/B 后依赖 C 的接续、两次主理人批次审查、固定 SHA 合并、实际 shell 测试、快进原分支和安全回收。该夹具三项工作使用 6 次模型替身调用；单人幂等派发只用 1 次执行调用。测试不消耗真实模型 token，也不代表真实模型质量或供应商并发已验收。

失败用例覆盖同文件冲突保留、脏基线、敏感路径、伪造归属、用户原目录改动及新提交、审查后提交改变、测试后提交改变和脏树禁止清理。测试后修改从失败处继续会重测；一员工配置失败后恢复只重做该员工，已完成员工保留输出和提交。模型组无权限与官方客户端限制只尝试一次并等待配置，不轮换会话或自动换人。

最终 `python3 Scripts/test.py` 返回 0，486 项原生测试通过；`npm run verify` 返回 0，边界、许可、类型检查与 231 项测试通过。1.1.0（20261107024218）已安装到 `/Applications/Dravion.app`，主程序 SHA-256 为 `098e34bba59cc15f8dc0ceb71ea91786e0dfbc3e460262d41afaabcfbea5387b`，主应用与 Widget 严格签名验证通过。

验证原文和交付哈希集中于 [原生测试摘要](../reports/assets/2026-11-07-parallel-worktrees/native-test-results.txt)、[根仓库验证](../reports/assets/2026-11-07-parallel-worktrees/root-verify-results.txt)、[安装清单](../reports/assets/2026-11-07-parallel-worktrees/build-manifest.json) 和 [报告](../reports/2026-11-07-parallel-worktrees.md)。[清理记录](../reports/assets/2026-11-07-parallel-worktrees/cleanup.json) 确认已删除约 3.80 GiB 的旧包、重复包和可重建缓存（删除前 `du` 口径）。PR／CI 反馈、自动解冲突与工作树开发服务器管理未实现，E5 整阶段保持部分完成。
- 依据：[需求 R19–R29](/Users/dragonfly/codeproject/Dravion/docs/requirements.md)、[ADR-030–035](/Users/dragonfly/codeproject/Dravion/docs/decisions.md)、[对比调研](/Users/dragonfly/codeproject/Dravion/docs/research/agent-workspaces-comparison-2026-11-01.md)。
- 当前基线：Dravion 本机 `3b7e6430dcf72fa040e7d74ace1da3bdebb5d264` 及工作区；Lancer 本机 `4dd8fe7134cd663a85f9a815ad90bb2685760da9`。保留现有未提交工作，开发不以清理工作区为前提。
- 授权依据：用户明确表示“我都取得了相关的授权”，登记为 `AUTH-20261101-USER`。本轮各项目均纳入复用；未提供的授权文件、编号或条款不编造。
- 前端补充：用户随后确认“保留原有的前端不变，把 openbot 和 lancer 的前端优势全部引入”。R30／ADR-036 与 [独立前端开发文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-frontend-integration.md) 将新增界面放入协作工作台；下文的组件复用不再表示改排原有页面。功能和完成策略不变，界面实现尚未开始。

## 1. 目标与交付范围

在现有 Dravion 上增加可长期工作的数字员工、持久群聊、后台工作流与可追溯交付。现有原生桌面、CLI／模型连接、调度台、员工分工、群聊、会话池、额度与时段、实际测试、质量检查、微信远程、平台网关和租户能力全部保留。

本轮采用三种真实生效的完成方式：新 Routine／普通员工对话默认“本轮执行完成即成功，业务失败由 Agent 显式报告”；新委派／分支以回执被接收完成；既有任务继续经过原有实际测试及已配置的复审／校验。它们不是三个互相争夺状态的调度器，而是同一状态归约过程的三种完成策略。

用户提到的 OpenCode 与引用的 OpenBot 文件交接能力均纳入：OpenBot 提供文件归属与交接凭证，OpenCode 提供现有执行器的原生事件／结果，Lancer 提供统一快照、Diff 与分支回执。其他六个项目在第 3 节逐项映射，全部是本轮必交付范围，按依赖分阶段实施。

| 编号 | 保留的现有能力 | 扩展方式／回归要求 |
| --- | --- | --- |
| K01 | 角色、项目群、任务分工、调度台、现有群聊和节点面板 | Employee 延伸 RelayRole；新协作工作台复用群聊／节点组件；原页面、布局、交互、ID、历史与入口保持，原任务不自动迁入新群 |
| K02 | Codex、Claude Code、DeepSeek Harness、WorkBuddy／CodeBuddy、OpenCode、API 连接 | 沿用已有执行器与能力限制；不把缺少原生登录／共享协议的执行器标为可用 |
| K03 | 会话停放续接、上下文换新、Claude 两席位、连接并发、模型时段、候补员工、预算 | 长期员工不等于长期占用进程；新后台任务、群聊、分支也计入同一限额 |
| K04 | 实际测试、可选质检／复审、失败续做、人工里程碑推进 | 旧任务继续 verified；新工作流可显式使用验收节点与人工阶段门，不删除这些能力 |
| K05 | 项目锁、已有文件与 Git 保护 | 共享目录仍按原规则串行；应用管理的工作树提供新的并行写模式，禁止静默 stash/reset/clean |
| K06 | api-use 用量、Widget、主题、Phosphor 图标、语音／附件入口 | 读取同一用量源；保留原生界面与现有浅深色、减少动态效果规则 |
| K07 | 微信远程、技能、完整日志、文件 Quick Look | 新群聊／工作流事件接入现有通知和展示链路；普通群消息不堆工具原始日志 |
| K08 | 平台身份、RLS、Gateway、审批、幂等、预算、Pack、Temporal、设备租约 | 保留独立权威及调用边界；补齐 D6，不因源码授权扩大模型账号／订阅授权范围 |

E 为追加开发范围。原 M1–M8、D 阶段的完成证据继续有效；本文件不重写历史验收，也不将全部新增工作塞入原 12 周计划冒充已排妥。

## 2. 用户流程与界面

本节描述能力和流程；具体页面、入口、状态呈现及保留验收以 [前端文档](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-frontend-integration.md) 为准。原主窗口和现有页面不变，新增协作工作台通过文件菜单打开；两窗口共享业务数据，导航与草稿独立。

### 2.1 长期员工

原“新建员工”与员工页保持原样。新工作台复用员工配置命令，在独立员工详情中展示名字、职责、默认执行器／模型、技能、允许的工作目录、工作时段、候补员工和记忆范围，并提供私聊、关联群、当前任务、最近回执、后台工作与记忆入口。任务完成或会话换新后员工仍存在，历史任务继续引用同一员工。

员工可以有日常私聊、多个群聊线程和 Routine／分支线程，彼此上下文独立。员工配置是默认值，派发时快照为本次 assignment；运行中改模型继续遵守“当前调用结束后生效”。停用员工阻止新派发，已开始调用按现有暂停／取消规则处理，历史与交付保留。

### 2.2 群聊与移交

原群聊页面保持；新工作台组合复用现有头像条、固定底部输入、置顶目标／分工、工作汇报消息、图片与附件预览。常驻群、群负责人、成员管理、任务板、待接收回执在新窗口呈现。群可承载多次独立请求，每次请求关联一组任务；任务结束后群继续存在。

`@员工`、回复某个任务、只有一名可用成员等明确情形直接路由，不调用规划模型。模糊请求才由负责人做一次有界路由。明确 `@全体` 可以产生多个任务，但每个任务只有一个 owner；成员发言不自动触发全员回复。

移交卡片展示原 owner、接手人、目标、已完成内容、文件／快照、待办与预算。接手人忙时沿用既有排队／增加席位选择，增加席位仍受客户端硬上限约束。移交被接受后旧 owner 不再对该 assignment 派发新调用；正在进行的调用须先结束或确认取消。

### 2.3 工作流与后台工作

新工作台提供工作流列表、画布、版本、运行记录与触发设置，不在原侧栏插入新分组。用户可以从新群聊任务或模板生成工作流，也可直接配置。每个运行显示执行位置、负责人、当前节点、用量、下一次触发、待审批和交付物。

自动节点满足依赖后推进；人工阶段门等待用户确认／修改下一阶段目标，等待时不调用模型。工作流画布优先复用 OpenBot 可独立渲染的组件，在 SwiftUI 外壳中通过隔离 WKWebView 与窄 JSON 桥接运行；它只编辑定义和展示投影，不能直接启动进程、访问凭据或写任务状态。RelayCore 保持无 Electron／Node UI 依赖。

后台模式开启后，关闭窗口不停止后台宿主；“退出并停止后台”是单独、明确的操作。后台模式关闭时保留现有退出即停止执行器并记录中断的行为。机器睡眠、退出登录或离线期间不冒充正在执行；恢复后按触发补偿规则处理。

### 2.4 交付与完成显示

现有“查看交付”、节点文件／命令／结果、Quick Look 和执行记录保持不变。新增工作台复用展示组件，提供 Last turn、Uncommitted、Staged、Unstaged、Branch 比较范围，回执详情、文件交接和报告摘要链接。代码审查、终端、工作树开发预览在新工作台通过当前任务串联。

新工作台的状态文案分别显示“执行完成”“业务失败已报告”“回执待接收／已接收”“验收未运行／通过／失败”；旧页面标签保持原义。普通 Routine 按 turn 策略显示成功，但不能显示“测试通过”；回执被接受显示“已接收交付”，不会自动显示“Git 已合并”。

## 3. 全部采纳矩阵与源码策略

| 来源 ID | 项目／版本基线 | 必采纳能力 | 接入方式 | 阶段 |
| --- | --- | --- | --- | --- |
| SRC01 | [OpenBot](https://github.com/nightly-labs/openbot/tree/0406f1b99c09359483a4e62b31afd9d8b2f8b6bc) | 长期员工、独立线程、群聊 owner／邮箱／移交、规则优先路由、后台 Routine、工作流画布与版本、审批／定时／webhook、文件 manifest、显式业务失败、安静运行 | 抽取 UI、图定义、消息／队列／交接协议与可独立模块；以本域命令接口接入，保留现有任务权威 | E1–E4、E7 |
| SRC02 | [Lancer 本机源码](/Users/dragonfly/codeproject/Dravion/test/README.md)，`4dd8fe7134cd663a85f9a815ad90bb2685760da9` | 自动子会话、递归分支、回执分批返回、有界摘要、阶段模型／草稿与人工推进、定时、独立快照库、多 Diff、审查标记、扩展视图窄桥接 | 复用 checkpoint、review、branch-return、task-limits 与交互组件；TS 可独立模块直接导入，Swift 边界按现有协议适配 | E2–E6 |
| SRC03 | [OpenCode](https://github.com/anomalyco/opencode)，现有 sidecar `1.19.5`，构建校验 sha512 | 原生会话／事件／结果与文件证据接入，按实际能力关联原生快照／Diff | 先核对固定版本能力，再补齐 Providers／事件采集映射；统一 TurnCheckpoint 仍是跨执行器证据入口 | E1、E3 |
| SRC04 | [Vibe Kanban](https://github.com/BloopAI/vibe-kanban/tree/7c3807084daad0d9d315064f60fa869de254f027) | worktree 创建、路径锁、元数据检查、任务与 Diff 审查、评论回传、PR 流程 | 抽取 worktree-manager 及必要 Git 依赖；E0 验证原生库／小型 sidecar 的打包接口，改造 force cleanup 为受保护回收 | E0、E5 |
| SRC05 | [Agent Orchestrator](https://github.com/OrchestratorInc/agent-orchestrator/tree/3671d4f7f83a2c48262cf62a408d643e5e96aa86) | 原生会话恢复、能力接口、真实状态／显示状态分离、PR／CI／冲突反馈、持久去重、待审批输入保护、终态后休眠 | 复用适配协议、反应规则及测试；Go 模块的抽取／移植记录来源，不引入第二个 lifecycle manager | E1、E2、E5、E7 |
| SRC06 | [AionUi](https://github.com/iOfficeAI/AionUi/tree/11cd2a9a20d1e033157636efc570b41384c66d85) | 多执行器统一交互、按能力同步 MCP、邮箱／任务板、审批提示、产物事件投影与预览 | 接入现有连接器和视图投影；AionCore 独立后端按实际选中模块单独登记版本，不假定前端版本覆盖后端 | E1、E2、E3、E6 |
| SRC07 | [Goose](https://github.com/aaif-goose/goose/tree/b23d21cabd9b4de0c045dcdd731821a3a15c2bfc) | Recipe 版本、参数、模型／工具配置、输出 Schema、子 Recipe、重试、MCP 扩展及权限交互 | Recipe 导入／导出映射到 WorkflowDefinition 和 Pack；权限 UI 接既有代码策略，SmartApprove 不替代网关授权 | E4、E6 |
| SRC08 | [OpenHands / Agent Canvas](https://github.com/OpenHands/OpenHands/tree/80ddd49ef4fe6a58c1f8d5f9e9a8a5b2069c7262) | 本机／远程／容器后端选择、状态展示、前端／执行后端分离、可按会话隔离执行 | 复用后端选择协议与界面机制，接 DravionKit／SandboxProvider；需要独立 SDK 时在 E0 固定其真实版本与来源 | E1、E7 |
| SRC09 | [Paradev，原 Superset](https://github.com/ParadevAI/Paradev/tree/0dcd64a0a4054e57ec4ee736c47219e0d30b9a6a) | 每任务工作树、终端、开发服务端口／预览、Changes 与 PR 检查／审查集中展示 | 复用独立工作区／预览／审查模块，统一入口与工作区生命周期 | E5、E8 |

所有条目均按 `AUTH-20261101-USER` 纳入，不再把 SRC01、SRC09 放在“仅设计参考”队列。原始许可仍分别登记：OpenBot 为 PolyForm Noncommercial，Paradev 为 ELv2，其他已核根许可见来源表；这不将它们改写成 MIT，也不推断独立仓库及所有依赖都使用同一许可。

复用顺序是：固定模块与依赖 → 原样导入 → 最小可运行验证 → 接 Dravion 契约 → 单独修改并登记差异。完整独立系统进入 `platforms`，工具源码进入 `packs/*/upstream`，可 import 模块进入 `third_party`；保留 LICENSE、NOTICE、版权头。E0 输出逐文件来源清单和打包成本，无法独立复用的语言绑定采用有来源记录的等价适配，功能仍列入验收。

重点入口：[Lancer checkpoint-store](/Users/dragonfly/codeproject/Dravion/test/apps/desktop/electron/workbench/checkpoint-store.ts)、[branch-return-batch](/Users/dragonfly/codeproject/Dravion/test/apps/desktop/electron/orchestration/branch-return-batch.ts)、[Vibe worktree-manager](https://github.com/BloopAI/vibe-kanban/blob/7c3807084daad0d9d315064f60fa869de254f027/crates/worktree-manager/src/worktree_manager.rs)、[AO Agent 接口](https://github.com/OrchestratorInc/agent-orchestrator/blob/3671d4f7f83a2c48262cf62a408d643e5e96aa86/backend/internal/ports/agent.go)、[AO reactions](https://github.com/OrchestratorInc/agent-orchestrator/blob/3671d4f7f83a2c48262cf62a408d643e5e96aa86/backend/internal/lifecycle/reactions.go)、[Goose Recipe](https://github.com/aaif-goose/goose/blob/b23d21cabd9b4de0c045dcdd731821a3a15c2bfc/crates/goose/src/recipe/mod.rs)。

## 4. 架构与状态权威

### 4.1 身份、任务、会话分离

Employee 是长期身份，Task 是一次有目标的工作，Thread 是上下文容器，ProviderSession 是原生客户端的一次可恢复会话。一个员工可以顺序使用多个 provider session，也可以在席位上限内处理多个独立线程；员工数量不等于同时运行进程数量。

```mermaid
flowchart TD
    U[原生桌面：员工／群聊／工作流] --> C[带身份与版本的命令]
    C --> A{实体权威域}
    A -->|本机| L[本机单写者宿主＋RelayCore]
    A -->|平台| P[Dravion API＋Temporal]
    L --> N[既有原生执行器]
    P --> S[Runtime Host＋沙箱]
    P --> D[设备租约＋DravionRunner]
    N --> R[本机事件／回执／快照]
    D --> E[平台 RunEvent／产物回传]
    S --> E
    R --> U
    E --> U
```

| 数据／行为 | 本机权威 | 平台权威 | 不变量 |
| --- | --- | --- | --- |
| 员工、群、线程、模板配置 | 本机 Store／SQLite 事务 | Dravion API＋Postgres / RLS | 每个对象有 `authority` 与 revision；远端对象离线时不在本机另写副本 |
| 本机任务／工作流运行 | RelayCore 宿主 | — | UI、微信入口、后台触发都提交同类命令 |
| 平台任务／工作流运行 | 仅缓存投影与执行租约 | Temporal | 设备只报告事件／结果，不创建同 ID 的本机任务 |
| 工具审批与调用 | 原生客户端权限及显式本机适配策略 | Tool Gateway＋现有审批状态机 | 工作流审批引用有效审批记录，不能仅靠一句“批准”绕过策略 |
| 文件与回执 | 本机对象库、SQLite 索引 | 对象存储、Postgres 索引 | 内容不可变，状态变更走权威命令；读缓存不成为第二个写入口 |

员工跨任务复用不要求跨平台对象双向同步。本机员工可显式发布为平台定义的一个新版本，保留 origin 引用；已有任务仍在原权威域完成。接手员工的变化不改变 task 的 authority。

### 4.2 本机存储与后台宿主

复用现有 Store 对外接口，建立单写者持久层。目标存储使用 SQLite 保存角色／员工、任务元数据、群聊、命令回执、邮箱、工作流运行、触发记录及交付索引；原始日志、文件内容和原生会话仍按原路径保存，由索引引用。旧 JSON／元数据按 schemaVersion 一次性迁移，原文件保留为只读迁移备份，禁止长期双写。

E0 先建立兼容 Store 和迁移夹具；后台模式未启用时宿主可在应用进程内运行。E4 提取为用户级后台宿主，经 XPC／受保护 Unix socket 接 UI；进程锁与租约保证同一存储只有一个写者。窗口重开只重新订阅投影，不恢复出第二份调度器。

命令入库、revision 检查、事件和待发送 outbox 在一个事务内提交；外部调用领取后再执行，记录 attempt 和执行代次。进程崩溃后先核对已领取调用的原生状态：确定未执行才重新投递，无法确认则进入 `UNCONFIRMED_EXECUTION`，保留项目／席位保护。投影可以重建，未知副作用不能靠重放猜测。

平台配置对象使用 Postgres 事务；任务／工作流状态仍由 Temporal 驱动投影。数据库层只校验归属、约束与幂等，不另起流程推进循环。

## 5. 数据契约

新增契约使用 schemaVersion 2；下列为设计字段，实施时在现有 contracts 中定义并生成 Swift 对照夹具。旧请求缺少新增字段时走明确的 v1 解析及 verified 兼容逻辑，不把缺字段当成新的 turn 默认值。

| 实体 | 核心字段 | 关键约束 |
| --- | --- | --- |
| Employee | id、authority、revision、displayName、roleConfigRef、instructionsVersion、workspaceRef、skills、memoryPolicy、workHours、standIns、enabled | 迁移保留原 role ID；凭据只引用 connection，不能存进员工定义 |
| Thread | id、employeeId、kind（日常／群聊／Routine／分支）、channelId、taskId、providerSessionRef、contextVersion | 群聊线程按 channel＋employee 独立；原生日常会话不被后台任务覆盖 |
| Channel | id、authority、revision、leadEmployeeId、members、purpose、defaultProject、routingPolicy、limits、archivedAt | 群 lead 变更不自动改已派任务 owner；成员访问受本域身份校验 |
| ChannelMessage | id、channelId、seq、author、replyTo、taskRefs、artifactRefs、visibility、createdAt | 消息 ID 与序号唯一；工具原始日志只链接，不直接刷屏 |
| Assignment | id、taskId、attemptId、parentTaskId、ownerEmployeeId、revision、threadId、workspaceLeaseId、budgetAllocation | 同一 assignment 同时只有一个有效 owner／执行租约 |
| Handoff | id、assignmentId、expectedRevision、from、to、receiptRef、state、commandId | 发起、接受、拒绝可追溯；接受时 CAS 更新 owner；旧代次无法继续写入 |
| Receipt | id、taskId、attemptId、ownerRevision、parentTaskId、summary、reportRef、artifactManifestRefs、checkpointRefs、businessResult、verificationRef、state、supersedes | 原文及内容 hash 不可变；接收按版本去重；修订生成新回执 |
| ArtifactManifest | id、authority、taskId、attemptId、owner、recipients、items、createdAt | item 含 artifactId、相对路径、MIME、size、sha256、存储引用；接收前复核归属和 hash |
| TurnCheckpoint | id、taskId、attemptId、threadId、turnId、sourceMessageId、workspaceId、beforeTree、afterTree、state、exclusions | `open / finalized / interrupted / unavailable` 显式区分；缺快照不拿当前工作区替代 |
| WorkflowDefinition | id、authority、revision、version、nodes、edges、parameters、outputs、limits、triggers | 保存做 revision 校验；每次运行复制并固定定义版本 |
| WorkflowRun / NodeAttempt | runId、definitionVersion、nodeId、iteration、attempt、completionPolicy、taskRef、inputRefs、outputRefs、approvalRefs | 重试有新 attempt；节点状态是本工作流权威的事实／投影，不覆写子任务状态 |
| TriggerOccurrence | triggerId、occurrenceId、scheduledAt、timezone、externalEventId、payloadHash、state | 同一次 cron／webhook／消息只产生一个有效触发记录 |
| WorkspaceLease | id、repoId、taskId、baseRef、branch、path、generation、writeMode、state、pinnedRefs | 应用拥有的工作区与用户原目录可区分；清理检查脏状态和引用 |
| FeedbackDelivery | id、source、externalId、revisionHash、taskId、ownerRevision、state、attempts | 持久去重；被审批／输入门阻止不标成送达 |

所有写命令包含 `commandId`、目标 ID、`expectedRevision` 和本次调用身份；跨域请求还包含 workspace／设备归属。Agent 工具的 caller、employee、task 与 attempt 由运行时注入，不能信任模型自行填写。

结果的四个维度都由本域权威归约并生成展示投影，不允许 UI 分别修改：

| 维度 | 状态语义 |
| --- | --- |
| execution | 尚未开始、执行中、完整结束、运行失败、取消、中断／未确认 |
| businessResult | `not_reported / succeeded / partial / failed`；失败必须带原因与证据引用 |
| receipt | `none / submitted / accepted / rejected / superseded` |
| verification | `not_requested / pending / passed / partial / failed / inconclusive` |

平台表延伸现有 workspace RLS；本机对象与可读文件范围按 installation／项目／员工权限限定。员工长期记忆、群记忆、任务笔记分域存储，引用附来源与版本；不把别的群或工作区历史默认灌入上下文。记忆换新复用已有 roleNotes／交接包，优先使用已有结果，不为每次切会话额外调用一次总结模型。

## 6. 完成策略、回执与失败

### 6.1 默认与状态迁移

| 情形 | 策略 | 何时完成 | 未验收如何显示 |
| --- | --- | --- | --- |
| 新普通员工对话、Routine | `turn` | 当前 attempt 的可靠 turn 结束且无显式业务失败／运行异常，允许直接 `running → completed`；Routine 显示 `succeeded` | `verification=not_requested`，显示执行完成 |
| 新群聊委派、自动分支 | `receipt` | 当前回执持久化并被指定接收者接受，允许直接 `running → completed` | 显示交付已接收；不生成测试通过记录 |
| 旧任务、旧自动化、旧任务续做／重试 | `verified` | 继续 `running → verifying → completed / partial / failed` | 按原有测试与校验结果 |
| 新建的既有代码任务入口 | 默认 `verified` | 保留现有实际测试与已配置质检／复审；用户可在允许范围内显式选择其他策略 | 显示所选策略和实际结果 |
| Pack 有强制 verifier，或任务声明强制验收 | `verified` | 所声明校验通过 | 较弱策略请求报 `COMPLETION_POLICY_CONFLICT` |

完成策略创建时冻结，重试沿用；修改模板只影响新的运行。完成策略不赋予工具权限，不代表批准外部写操作。父任务的策略不因子分支使用 receipt 而自动变弱：代码父任务可在各分支回执接受后继续执行集成测试。

### 6.2 OpenBot 式业务失败报告

提供兼容 `routine_report_failure(reason, evidenceRefs?)` 的运行时工具，并归一到 `task.report_failure` 命令。所有 Routine 提示与适配器都明确该协议；报告在本次 attempt 结束前持久化，最终 turn 事件带闭合序号／确认信息，只有此前事件已收齐才收口。

| 输入 | turn 策略结果 |
| --- | --- |
| 正常 turn 结束，没有失败报告，没有独立验收 | 成功；businessResult 保留 `not_reported`，不虚构业务验证 |
| Agent 已调用失败报告，然后正常结束 turn | 失败，保存业务原因；正常结束事件不得覆盖它 |
| provider／进程失败、硬超时、取消 | 分别失败、超时失败或取消，不算 Routine 成功 |
| 共享调用断线，无法确认是否结束 | 中断／等待核实；不自动重复执行，不认成功 |
| 某次工具被拒，Agent 改用其他被允许的方法后正常结束且未报告失败 | 沿用 Agent 可调整方案的语义；该拒绝仍留审计 |
| 无文件产物，但有完整的普通对话 turn | 允许成功；不得把旧产物 verifier 强加给未声明验收的 Routine |

失败报告只接受当前 owner／attempt；重复 commandId 幂等，旧 attempt 报告拒绝并审计。运行结束后的业务更正生成有 supersedes 关系的新记录和通知，不删除旧回执，也不静默重跑副作用。Routine 可报告“没有更新”，本次成功仍留记录，只在新结果、失败或需要用户处理时通知。

### 6.3 Lancer 式分支回执

分支结束后先持久化完整报告、事件引用、产物 manifest 和快照引用，再提交短摘要与链接。接收者是直接父任务 owner 或明确指定的人；可按工作流配置由负责人自动接收，也可等待人工接收。接收动作校验 task、attempt、owner revision、文件 hash 与回执版本。

`receipt.submitted` 在子任务尚未 completed 时就投递给父级并可读取；父级等待接口同时订阅该事件，而不是只等子任务终态。平台通过 Signal／查询取得待接收回执，本机通过同一 mailbox 机制唤醒接收者，避免“子任务等接收、父任务等子任务完成”的死锁。

父级消费记录以 `(parentAttemptId, receiptId)` 唯一，兄弟分支的回执批量汇总。孙级报告先由其直接父级消费，再向上提供摘要，避免所有全文挤入根会话。已拒回执带原因回到同一分支的后续 attempt；后续修改使旧回执 superseded，需要重新接收。

回执接受只意味着交付已接收。Git commit、merge、push、PR 创建、CI 通过各自是独立事件。父任务要求的子任务失败不可被根 turn 成功掩盖；需要允许部分交付时在工作流明确 `allowPartial` 和输出条件，保留失败分支。

## 7. 群聊、邮箱与自动子会话

### 7.1 路由与派发

路由顺序固定为：明确收件人 → 回复绑定任务的 owner → 唯一匹配的未完任务／成员 → 负责人模型路由。前面几种路径不产生模型调用。路由结果包含目标、原因、关联任务和是否需要新任务，记录为事件。

Mailbox 采用持久队列，先保存后确认；相同命令／投递 ID 不重复派活。每个执行线程按 FIFO 消费；只在派发任务、收到被等待的回执或明确用户请求时启动 turn，普通状态通知不反向触发无限对话。未知投递结果须先查原生会话或等待核实，不能盲目重发副作用。

群默认同时最多 2 个活动派发、每根请求最多 8 次自动派发，采纳 OpenBot 的限制方式。实际限额取群限制、任务限制、连接并发、会话席位、预算、模型时段的共同约束；不提高现有 Claude 两席位上限。平台嵌套深度默认仍为 2，Lancer 的深度／分支／token 约束作为统一配置维度接入，不直接套用其更高并发默认值。

### 7.2 原子移交与回执汇总

1. 发起移交时保存 `expectedRevision`、接手人、交接包、剩余预算和当前执行代次。
2. 当前调用未结束时只登记待移交；取消调用必须获得停止确认。未知执行状态保留锁。
3. 接手者接受时原子校验权限、可用性与 revision，替换唯一 owner，撤销旧 assignment 的后续派发资格。
4. 新线程读取目标、必要记忆、已有回执、变更与待办，按能力续接或创建会话；会话 ID 不能跨不兼容的原生执行器复用。
5. 回执被直接父级消费后再向上汇总；父级失败续做不会再次消费相同回执。群归档保留消息与结果，并明确停止新派发。

旧项目群仍可只提供默认项目／角色与统计；用户启用持久 Channel 后才建立群消息和成员关系。已有任务消息按原 taskRef 显示，迁移不伪造过去的群成员或 owner 变更。

## 8. 后台工作流与自动化

### 8.1 定义与编译

WorkflowDefinition 是画布、Recipe、自然语言生成和现有 AutomationTemplate 的共同输出。节点支持 Agent、无工具模型调用、工具调用、条件、审批、人工阶段门、等待、子工作流、输出；文件／图片／结构化输出通过已注册 Pack 与产物协议实现，不在核心中硬编码业务工具。

图保存时验证节点类型、端口、输入输出 Schema、可达性和循环边界。每个循环必须声明 `maxIterations`，同时受根预算与派发总数约束；达到限制后暂停并给出原因。现有线性 AutomationTemplate 转换为等价节点和稳定 ID，原有运行继续使用旧版本。

普通条件使用受限的字段读取／比较，不执行任意 JavaScript、shell 或模板代码；需要推理的条件显式声明模型节点并消耗预算。输出引用使用 node／attempt／artifact ID，不靠解析自然语言猜测文件。

运行时固定定义版本和输入；编辑保存产生新版本。重试可选择原版本，或明确用修订版本创建后续运行／attempt 并保留关联；禁止静默拿当前编辑器内容覆盖正在运行的图。整个 WorkflowRun 在所有必需节点和输出条件满足后结束，节点分别按 turn／receipt／verified 收口；流程整体不虚构一个不存在的模型 turn。

### 8.2 执行后端

- 平台：扩展现有 AutomationWorkflow／TaskWorkflow，由 Temporal 推进依赖、持久化等待、子工作流、取消与重试。节点派发仍经过现有 AgentProfile、Gateway 与 Runtime Host／设备租约。
- 本机：单写者后台宿主管理图实例、定时器和邮箱，调用已有 RelayCore 执行器／任务接口。节点与子任务是不同实体，各自只写自己的状态，通过事件引用关联。
- Routine：每次 occurrence 使用独立线程／短会话，不覆盖员工日常线程；日常会话只收到必要摘要与链接。短会话同样占用既有席位，运行结束后释放进程，不为长期员工常驻空转模型。
- 程序重启：恢复 pending 审批、人工阶段门、未领取派发；已开始的执行按原生状态核实，模型结果或外部发送不确定时显式中断。取消等待确认后再清理资源。

### 8.3 定时、webhook 与消息触发

支持 cron＋时区、固定 interval、一次性时间、webhook、明确消息匹配。默认时区按用户环境初始化为 `Asia/Shanghai`，保存后以触发器的显式时区为准。occurrence ID 绑定触发器版本与预定 UTC 时间，覆盖夏令时重复时间和系统时钟变化。

重叠策略支持跳过、只排下一次、受限并行，默认只排下一次；错过的触发默认合并为一次，补跑窗口可配置。设备睡眠／离线期间不无限补发历史调用。暂停触发器只阻止新 occurrence，是否取消当前运行由独立命令决定。

平台 webhook 使用独立密钥引用、签名、时间窗口、外部事件 ID、payload hash、大小限制与事件类型白名单。重复 eventId 返回已有 occurrence，不再次派活；签名失败或过期明确拒绝。密钥由 OpenBao／钥匙串持有，不进入 URL、日志和群聊。

本机 webhook 的独立模式仅提供显式开启的 loopback 接收器；公网来源走平台入口，再经已认证设备通道交给本机权威宿主。不能同时由平台和本机定时器为同一个 trigger 创建运行。消息触发排除自身输出及已消费消息，设置匹配条件、冷却和根请求 ID，避免反馈循环。

### 8.4 审批与人工阶段推进

审批等待持久化，不调用模型轮询。审批绑定资源／产物 hash、版本、动作、参数摘要、有效期与本域身份；内容改变使旧审批失效。审稿审批只确认交付内容，不自动获得所有工具权限。

需要批准具体工具调用的节点引用同一 Gateway approval 记录；已有批准仅在绑定的工具、参数、资源与有效期一致时复用，避免重复询问，也不扩大权限。拒绝／过期按显式拒绝分支或失败策略处理；必需审批未完成时不能因其他节点 turn 结束而把流程标成功。

人工阶段门在新工作台复用现有 milestone 的命令与交互习惯：显示已完成交付与下一阶段目标，预填下一阶段草稿、模型与输入证据，允许用户编辑后推进；原主窗口的里程碑入口和弹层不改。会话续接遵守执行器的实际能力和既有模型切换规则，跨执行器通过交接包传递上下文。后台流程自动运行和阶段人工推进都必须可配置，并在运行记录中显示实际采用的模式。

## 9. 文件交接、快照、Diff 与报告

### 9.1 文件交接

产物写入后生成 manifest，包含任务／attempt、owner、收件人、MIME、大小、sha256 与存储引用。接收者只通过受权 artifact ID 访问，不能通过任意路径读取别的任务文件；传输后复核 hash，损坏、缺失或权限变化必须显示具体失败。

本机交接使用应用管理的产物目录；平台使用现有对象存储与预签名上传／下载。预签名 URL 是临时传输凭证，不写进长期报告或群消息；长期引用使用 artifact ID。跨设备交付记录上传完成后才能宣布文件已可下载。

### 9.2 单轮快照与多种 Diff

复用 Lancer 在应用专属 bare Git 对象库保存 before／after tree 的方式。调用前等待 before 捕获完成，调用真正结束后捕获 after；快照与 task、attempt、turn、sourceMessageId 精确关联，不修改用户仓库的 index、HEAD 或 refs。非 Git 项目也通过受限文件树生成快照，不为用户目录自动初始化 Git。

| Diff 范围 | 明确定义 |
| --- | --- |
| Uncommitted | HEAD → 当前工作区；未跟踪文件按明确收集策略列入 |
| Staged | HEAD → index；保留部分暂存的事实 |
| Unstaged | index → 当前工作区，不与 Staged 折叠抵消 |
| Branch | 固定 merge-base → 目标 HEAD，不混入脏工作区 |
| Last turn | 指定 turn 的 beforeTree → afterTree；刷新“最近一轮”与固定历史轮次是不同操作 |

缺捕获、捕获中断、超出配额分别显示 unavailable／interrupted／具体原因，不退回 HEAD diff 冒充 Last turn。快照覆盖受允许目录中的工具写入和 shell 修改；敏感文件、凭据、数据库、缓存、用户无关数据按集中规则排除，并在 manifest 写明排除原因。二进制产物显示元数据和可预览内容，不伪造文本差异。

当前 [OpenCode 配置](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Providers.swift:358) 显式 `snapshot: false`。E3 先核对所用版本的事件与原生快照接口；原生快照若采用，只作为明确标注的证据来源接入同一 checkpoint 协议，不能仅打开开关再新增另一套“最后一轮”真相。无法提供原生快照的执行器由应用捕获，来源字段必须区分。

审查标记按 task、workspace、比较范围、文件内容标识存储，文件变更后旧标记失效。快照保留数量／空间上限可配置，清理只覆盖应用对象库中已过保留期且无运行、回执、用户 pin 引用的对象；不删除用户源码、原生会话或原有任务历史。

### 9.3 回执和预览

报告原文与结构化回执分开保存，摘要有长度上限并提供完整报告链接；原文不截断后冒充完整。可预览 Markdown、图片、HTML、表格及 Office/PDF 等产物；优先调用现有 Quick Look，复杂 Web 预览使用隔离渲染，禁止产物脚本获取桥接权限。

新工作台的群聊、节点详情、PR 页面和工作流输出读取同一 Artifact／Receipt 投影；旧节点面板继续原展示方式与兼容投影。AionUi 的按 ID 更新和事件流模式用于增量展示；重复事件、分页加载与实时更新不能复制同一条产物。

## 10. 工作树、开发预览与 PR / CI 闭环

### 10.1 工作区隔离

新并行写代码任务优先使用每工作项独立 worktree／分支，串行或只读任务可使用共享目录。非 Git 工作保持原路径模式并明确可写范围。工作区记录 repo、基线、归属和 generation，创建／恢复／删除均通过同一 WorkspaceService。

用户原目录有未提交修改时原样保留；明确记录任务基线是提交还是包含所选已有修改的快照。合成已有修改时仅使用允许文件及已登记快照，不偷改 index 或自动 stash。集成先在应用管理的集成工作树完成；回写原目录前检查基线与当前变更，冲突保留并报告，不能覆盖后来产生的用户工作。

工作树不是安全沙箱。可写目录、原生客户端权限与平台隔离规则继续生效。不同工作树可并行，集成／合并按 repo 加锁。复用 Vibe 的路径锁与元数据校验，但替换直接 force remove／remove_dir_all 的回收路径：先检查应用归属、脏状态、活跃租约和未交付引用，失败／取消现场默认保留。

工作树根目录必须同时属于用户已允许的范围和应用管理范围。D6 将逻辑 repo／task 与实际 WorkspaceLease 路径关联后重新校验设备允许目录及路径规范化，不能因工作树由应用创建就自动放宽设备目录限制。

### 10.2 审查、终端与开发预览

任务详情可以打开所属工作树的终端和开发服务预览，沿用 Paradev 的任务聚合方式。每个 dev server 记录 task、workspace、进程／端口和启动者；只关闭本次工作区启动的进程，不扫描并终止用户其他服务。预览默认访问该工作区的 loopback 服务，外部地址与桥接权限分开处理。

用户可把选中的 Diff 行／审查意见回传给负责员工，携带固定文件版本与比较范围。代码合并成功后对集成结果执行实际测试；分支各自通过不能替代集成测试。Git merge、commit、push、PR 操作沿用当前授权与项目规则，不由“回执接收”隐式触发。

### 10.3 反馈闭环

统一接收 PR 检查失败、审查意见和合并冲突事件，按 task／PR 关联路由给当前 owner。以来源事件 ID 和修订 hash 去重，并保存已发送／被阻止／未知结果。发送前重新检查 owner revision 和会话是否待审批／待回答，不能把反馈粘进权限对话框。

采纳 AO 的持久去重与生命周期判断，设置自动修复轮数、预算和冷却；同一 PR 的不同失败原因分别保留。无新增意见不再唤醒模型。外部投递只在明确支持幂等或能确认未执行时重放，不宣称跨 GitHub 与进程边界严格 exactly-once。

## 11. 执行器、Recipe、MCP 与多后端

### 11.1 能力契约

连接器声明可用的 `resume`、`interrupt`、`approval`、`questions`、`usage`、`artifacts`、`nativeDiff`、`mcpTransports`、`structuredOutput`、`executionLocation`。界面只展示当前连接真正支持的操作；缺少能力返回 `CAPABILITY_UNAVAILABLE`，不静默改用别的模型或执行器。

本机原生会话 ID、thread／turn 过滤、失败用量、断线保护继续沿用。能力检测使用原生命令、版本或协议握手，不创建模型调用。会话恢复验证客户端、连接、项目／工作区、模型和会话代次，保留用户原生 hooks 与配置。

### 11.2 Recipe 与扩展

Goose Recipe 的版本、参数、instructions、extensions、settings、response Schema、sub_recipes 和 retry 映射到同一 WorkflowDefinition。导入时验证依赖、循环、工具可用性、输出类型和权限，导出携带所支持的兼容版本；不支持字段必须说明，不能丢弃后声称完整导入。

MCP 目录统一展示安装来源、版本、能力、健康和审批规则；按执行器支持的 transport 注入。本机调用使用既有原生权限与新增受控代理接口；平台 Pack 继续只经 Tool Gateway。参数化模板不能提升父任务工具权限或取得新凭据。

扩展视图采用 Lancer 的窄 IPC／隔离思路：主 frame 和 origin 校验、命令 allowlist、Schema 校验、CSP、独立资源协议。工具的只读标注和模型的 SmartApprove 判断可辅助展示；用户显式规则和代码权限边界仍决定是否调用。

### 11.3 多后端与 D6

借鉴 Agent Canvas，用同一控件展示本机、自己的远程设备、平台容器及支持的后端能力。路由在派发时固定执行地点和 authority；普通 Docker、gVisor 与本机 full access 的实际隔离水平要明确显示。要求强隔离的 Pack 不派给普通本机运行器。

D6 补齐 Gateway MCP／Run token 注入、产物预签名上传、设备可用时段、设备列表／吊销与完整部署联调。继续由 DravionKit 访问平台，凭据放钥匙串；事件及结果带租约 generation 和 seq，过期设备不能回写新租约。平台拥有的任务由 Temporal 完成判定，设备不自行改变最终状态。

当前桌面运行器仅支持 codex、deepseek-harness，带 Pack 返回 `PACKS_NOT_SUPPORTED`；这些限制必须在实现和真实验收完成后才从能力表移除。本轮源码授权不替代模型厂商订阅权限，Claude 的平台派发规则继续按现有 ADR 执行。

## 12. 代码落点与接口边界

以下为拟修改的模块；新增文件名由模块实现时确定，不代表当前已存在。

| 模块 | 工作 |
| --- | --- |
| [contracts](/Users/dragonfly/codeproject/Dravion/packages/contracts) | Employee／Channel／Thread、CompletionPolicy、Receipt／Manifest／Checkpoint、Workflow／Trigger、WorkspaceLease、能力与版本兼容 Schema |
| [core](/Users/dragonfly/codeproject/Dravion/packages/core) | 唯一完成归约、策略冲突检查、owner／receipt 不变量、预算与输入校验；不加入具体业务 Pack 名 |
| [db](/Users/dragonfly/codeproject/Dravion/packages/db) | Postgres 增量迁移、RLS、revision／幂等唯一索引、投影和 outbox |
| [API](/Users/dragonfly/codeproject/Dravion/apps/api) | 员工、群聊、回执、工作流版本／运行／触发、反馈接口；命令校验与认证 |
| [orchestrator](/Users/dragonfly/codeproject/Dravion/apps/orchestrator) | TaskWorkflow 策略升级、图编译／推进、子任务、等待、触发和结果归约 |
| [Tool Gateway](/Users/dragonfly/codeproject/Dravion/apps/tool-gateway) | 失败报告／回执／移交等运行时工具的身份绑定；审批引用与兼容校验，Pack 能力注入 |
| [runtime-host](/Users/dragonfly/codeproject/Dravion/apps/runtime-host)、[sandbox](/Users/dragonfly/codeproject/Dravion/packages/sandbox) | 原生能力与事件映射、执行代次、取消／恢复、后端能力和资源回收 |
| [RelayCore](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore) | Store 兼容与 SQLite、后台宿主接口、员工／群／线程／邮箱、完成策略、快照／工作区服务、既有调度复用 |
| [Relay](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/Relay) | 原页面保持；新增协作工作台承载员工、群聊、回执、工作流、Diff、模板与预览，组合复用组件及同一用量投影；详见 FE0–FE7 |
| [DravionKit](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/DravionKit) | D6 Pack／产物／设备能力、多后端与远程事件；平台接口唯一入口 |
| [来源登记](/Users/dragonfly/codeproject/Dravion/docs/source-provenance.md) 与构建脚本 | 导入 hash、原始许可、授权引用、变更清单、sidecar／Web 资源可复现打包 |

平台接口使用现有 `/v1` 风格，新增 employees、channels/messages、assignments/handoffs、receipts、workflows/versions/runs/triggers、feedback 等资源；具体 API 契约随 E0 生成 OpenAPI。写入采用 commandId＋expectedRevision，冲突返回 409；跨工作区资源沿用现有不泄露资源存在性的响应约定。

稳定错误码至少覆盖 `COMPLETION_POLICY_CONFLICT`、`STALE_OWNER`、`STALE_RECEIPT`、`CAPABILITY_UNAVAILABLE`、`UNCONFIRMED_EXECUTION`、`SNAPSHOT_INCOMPLETE`、`BASE_CHANGED`、`APPROVAL_STALE`、`TRIGGER_REPLAY`、`SCHEMA_UPGRADE_REQUIRED`。错误带具体可恢复条件，不通过吞错或模拟成功继续推进。

## 13. 分阶段任务与退出条件

所有阶段均已纳入范围；表中状态均为待实现。按依赖推进，不以开更多开发会话换进度。继续遵守 [开发会话调度规则](/Users/dragonfly/codeproject/Dravion/docs/agent-scheduling.md)，本表不提高现有会话上限。

| 阶段 | 依赖 | 任务清单 | 需求 | 退出条件 |
| --- | --- | --- | --- | --- |
| E0 契约、基线与复用登记 | 当前基线 | E0.1 冻结保留功能、旧数据夹具与协议；E0.2 定义 v2 契约、完成归约、迁移／单写者接口；E0.3 为 SRC01–SRC09 输出逐模块版本、依赖、导入／移植及构建方案；E0.4 授权引用纳入定向边界检查 | R13、R19、R21、R24、R28、R29 | v1/v2 契约与完成策略矩阵测试通过；每个来源有可实现的落点；AC01、AC07、AC09、AC24 的契约层通过 |
| E1 员工与能力接入 | E0 | E1.1 升级 RelayRole 为长期 Employee，保留 ID；E1.2 私聊、记忆与独立线程；E1.3 原生能力／恢复／权限／用量适配；E1.4 员工工作时间、候补、停用和当前任务展示 | R19、R20、R26、R29 | 重启、换模型／会话仍是同一员工；线程不串上下文；AC02、AC03、AC19 通过 |
| E2 群聊、移交与分支回执 | E0、E1 | E2.1 常驻 Channel 与既有项目群兼容；E2.2 规则路由、持久邮箱与子会话；E2.3 原子移交、代次与限额；E2.4 报告原文／摘要／回执接收及逐级汇总 | R20、R21、R23、R24、R29 | 连续多次群请求可追溯；并发移交不出现双 owner；AC04–AC06、AC08、AC15 通过 |
| E3 文件与交付追踪 | E0、E2 | E3.1 manifest 与文件交接；E3.2 Lancer before/after checkpoint 与五种 Diff；E3.3 OpenCode 事件／原生证据映射；E3.4 在新增工作台提供完整节点、报告、回执与预览，原入口保持 | R23、R25、R27、R29、R30 | shell／未跟踪文件／部分暂存／中断都有正确证据；用户 index 不变；AC10、AC11 通过 |
| E4 工作流与后台运行 | E0、E1、E2、E3 | E4.1 定义版本、图验证、旧线性模板转换；E4.2 Temporal 与本机图驱动适配；E4.3 用户级后台宿主、独立 Routine、失败报告；E4.4 cron／interval／once／webhook／消息触发；E4.5 审批、人工阶段门、条件、循环与画布 | R04、R12、R21、R22、R24、R27、R29 | 关闭窗口后按已启用配置运行；重启恢复等待；新完成策略实际生效；AC07、AC12–AC16、AC26 通过 |
| E5 工作树与代码交付 | E0、E3 | E5.1 WorkspaceService、基线／工作树／集成锁；E5.2 终端、dev server 和预览；E5.3 Diff 评论、PR 状态与 CI／审查反馈；E5.4 集成后测试、失败保护与回收 | R25、R29 | 两个并行任务改同一文件不会相互覆盖，冲突显式；反馈不注入审批对话框；AC17、AC18 通过 |
| E6 Recipe、MCP 与富产物 | E1、E3、E4 | E6.1 Goose Recipe 导入／导出、参数与输出 Schema；E6.2 MCP 统一目录与能力注入；E6.3 子模板／重试／预算；E6.4 受控扩展视图和多格式产物预览 | R13、R22、R26、R27、R29 | 模板往返不丢受支持字段，权限不提升，产物脚本无宿主权限；AC20–AC22 通过 |
| E7 多后端与 D6 闭环 | E0、E1、E3、E4 | E7.1 执行地点和实际隔离能力选择；E7.2 Gateway MCP、Run token 与产物上传；E7.3 设备时段、列表、吊销；E7.4 平台触发／群聊／工作流到 Mac 的真实全链路 | R05、R18、R22、R26、R29 | admin＋API＋Temporal＋Gateway＋Mac 的真实联调通过；原能力限制按证据更新；AC19、AC23 通过 |
| E8 迁移、回归与交付 | E0–E7 | E8.1 升级／降级读取与失败恢复；E8.2 K01–K08 回归；E8.3 完整场景和原生 UI 验证；E8.4 固定来源、构建、授权记录与交付说明 | R19–R29 | 全部 AC 通过，SRC01–SRC09 全部有实际实现证据；原有功能无未说明回归；无仅占位的已发布节点 |

E0 的验收是契约／抽取层证据，不能替代 E4／E8 的实机运行。E5 的工作树和 E7 的 D6 底层准备可在满足其依赖时提前推进；工作量和相对排期由 E0 的模块抽取结果形成，不以未经测量的工期承诺覆盖全部范围。

前端实施按 FE0–FE7 对应以上阶段，R30 是每批界面交付的共同约束。全部新增前端能力 UI01–UI17、原页面保留 FK01–FK08 与 UI-AC01–UI-AC30 详见前端文档；它们补充 AC25，不替代本文件的功能验收。

## 14. 验收矩阵

每项记录测试命令、版本、输入、真实输出与失败样例；模拟协议、临时数据库和真实客户端分别注明。功能完成以可复现证据为准。

| 编号 | 验收场景 | 必须观察到的结果 |
| --- | --- | --- |
| AC01 | 旧数据升级、迁移中断、重复执行迁移、兼容读取 | role／group／task／session ID 与旧结果不变；事务失败保留旧数据且报错；重跑不复制对象 |
| AC02 | 员工完成多个任务、停放／换新会话、重启、停用 | 员工身份与关联历史持续存在；停用不删历史、不再领取新任务 |
| AC03 | 日常、两个群、Routine、分支及两个工作区同时使用员工 | 上下文、附件与记忆只在允许范围出现；跨域读写拒绝 |
| AC04 | `@员工`、回复任务、唯一成员、模糊请求、明确 `@全体` | 明确路由新增模型调用数为 0；模糊路由受预算限制；不因每条员工消息全员自激活 |
| AC05 | 两人同时接手、旧 owner 回报、接手时已有调用、连接断线 | 只有一个 owner revision 生效；未确认执行不启动第二个写者 |
| AC06 | 邮箱重复投递、重启、发送后落库失败、旧命令重放 | 命令和接收去重；未知结果可见且不盲重试；不宣称未送达消息已送达 |
| AC07 | 第 6.2 节全部 turn 真值表，包括无文件的成功 Routine | 普通 turn 直接成功；业务失败不被 end-turn 覆盖；未验收保持 not_requested |
| AC08 | 回执待接收、接受、拒绝、修订、旧 attempt、孙分支汇总 | 只有有效回执接受后 receipt 任务完成；父级只消费一次；接受不触发 Git 合并 |
| AC09 | 旧任务缺测试命令、测试失败、可选质检／复审、Pack verifier | 旧 verified 行为保持；强制下限冲突在创建时可见；测试失败不能被新策略掩盖 |
| AC10 | shell 写文件、未跟踪文件、部分暂存、改后还原、二进制、取消中断 | 五种 Diff 分别正确；checkpoint 锚定真实 turn；用户 index／refs 不被快照修改 |
| AC11 | 文件交接损坏、hash 不符、无权限收件人、过期下载、排除文件 | 交付／下载状态与事实一致；越权和损坏明确失败；排除原因可查 |
| AC12 | 图编辑并发、运行中改图、失败后重试、子流程、条件和循环 | 运行版本固定；修订被记录；预算／循环上限生效；不支持节点不能静默跳过 |
| AC13 | cron／interval／once／webhook／消息重复、睡眠补跑、时区和 DST | 一个 occurrence 对应一个有效运行；重叠与补跑策略可复现；自发消息不形成循环 |
| AC14 | 审批后内容变化、拒绝、过期、重启、工具审批复用、人工阶段门 | 旧审批不能批准新内容；等待无新增模型调用；匹配的工具审批不重复询问、不扩大授权 |
| AC15 | 群并发、根派发数、父子预算、Claude 两席位、模型时段与候补 | 所有限额同时生效；新员工／短会话不绕过硬上限；等待预算与失败用量按既有规则 |
| AC16 | 关闭窗口、退出后台、重开应用、后台宿主崩溃、登录／睡眠恢复 | 只有一个宿主写状态；开关的退出行为一致；恢复不重复执行未确认副作用 |
| AC17 | 两个工作树改同一文件、主目录有未提交改动、基线后来改变、清理失败 | 原目录不被覆盖；合并冲突可见且现场保留；集成后测试是真实执行 |
| AC18 | CI／评论重复和修订、owner 已换、会话待审批、投递未知 | 反馈归正确员工；门禁阻止时不记送达；自动修复次数／预算受控 |
| AC19 | 各执行器真实能力探测、会话恢复、缺 MCP transport、远程失联 | 不支持功能明确拒绝；探测零模型调用；原生 ID 与代次正确 |
| AC20 | MCP 权限、扩展消息伪造、非主 frame、恶意 HTML／脚本／资源路径 | 未授权调用为 0；产物及扩展无宿主文件／凭据访问；平台工具仍经 Gateway |
| AC21 | Recipe 参数缺失、输出不符、循环依赖、子模板权限与往返 | 错误在正确边界暴露；受支持字段不丢失；不通过模板提升工具或预算 |
| AC22 | Markdown、图片、HTML、表格、Office/PDF、长报告与分页流更新 | 可预览或明确提示格式能力；原文与摘要有链接；重复事件不重复产物，不截断冒充完整 |
| AC23 | 平台到 Mac 的 Pack／产物任务，设备吊销、过期租约、取消、重复事件 | 文件可真实下载且 hash 对应；他人设备不能领取；过期租约不能回写；资源正确释放 |
| AC24 | 九个来源的固定版本、版权、授权引用和边界扫描 | 已授权模块有定向记录；无来源代码仍被检查；不全局关闭许可／秘密扫描 |
| AC25 | K01–K08、浅深色、拖放、群聊、节点、语音附件、Widget、微信与用量 | 保留已有入口／绑定／真实数据；复杂视图不破坏主题、键盘和减少动态效果 |
| AC26 | 工作流等待／执行／回执／快照各边界注入取消、崩溃、数据库错误 | 错误可见、状态可恢复、无双写者；只回收本任务拥有的进程与工作目录 |

E8 必须完成四条集成场景：

1. **长期员工 Routine**：建立员工 → 完成私聊 → 定时独立线程运行 → 无新结果静默成功 → 下一次显式报告失败 → 日常会话保留且能查看两次结果。
2. **持久群协作**：一个请求派给两名员工 → 一名移交 → 回执逐级接收 → 用户在原群发下一次请求 → 旧交付仍可追溯。
3. **代码交付**：两个工作树并行修改 → Diff 评论回到负责人 → 集成冲突处理与实际测试 → PR／CI 新反馈驱动受限返工 → 交付文件、回执、合并和 CI 分别有证据。
4. **平台派到本机**：经认证 webhook／定时触发平台工作流 → 审批 → 本人 Mac 领取带 Pack 的租约 → 上传产物 → 平台按声明策略完成 → 群聊可预览结果；取消、掉线和重复触发有对应负例。

## 15. 验证命令与交付要求

现有命令按改动层运行：

```sh
# 在 Dravion 根目录：契约、类型、边界、单元测试
npm run verify

# 使用独立测试依赖，不能接用户共享数据
npm run test:integration

# 在 platforms/desktop：原生测试、打包与签名
python3 Scripts/test.py
python3 Scripts/bundle.py
```

后端单测与对应原生单测执行外部 60 秒硬超时；这不同于产品内用户配置的实际项目测试超时。运行涉及浏览器／dev server／模拟进程的验证后，只关闭本次创建的资源。

E8 新增统一的 workforce 集成场景入口（名称在实现时注册并写入 package scripts），覆盖 AC 与四条完整场景；当前没有这个命令，不在本轮记录为已执行。真实客户端／完整部署验收与协议夹具结果分列。UI 修改必须在签名应用的真实窗口检查，不能只靠单元测试或离屏截图宣布完成。

发布包应带源码清单、固定版本、LICENSE／NOTICE、授权引用、构建方式和迁移说明。新增 sidecar 与内嵌画布资源进入同一可复现签名／打包流程；应用不启动临时下载的未固定执行代码。

## 16. 迁移、发布和回退

| 对象／情形 | 迁移／恢复策略 |
| --- | --- |
| 旧角色／项目群 | 保留 ID；Employee 默认配置来自原角色；旧 Group 保持原统计和任务引用，持久 Channel 显式启用 |
| 旧 TaskSpec／RelayRun／AutomationTemplate | 缺省字段经 v1 解析固定为 verified；历史完成与测试结果不回填成新策略 |
| 旧运行仍在执行 | 沿用其契约／定义版本到终态；Temporal 使用版本分支／兼容 worker，不能部署后破坏历史 replay |
| JSON 到 SQLite | 先生成只读备份和校验清单，单事务迁入与校验，通过后切换唯一写者；失败显式停止迁移，旧数据保留 |
| 日志／原生会话／用户文件 | 保持原路径及权限，用索引引用；不导入凭据、不重写原生数据库、不删除用户历史 |
| 工作流新版本 | 原运行固定旧版本；新运行引用新版本；输入、输出与回执版本可追溯 |
| 功能分批发布 | 按员工／群聊／工作流／快照／工作树能力开关启用；E8 全部通过后开放完整能力，开关不删除已有数据 |
| 关闭后台或回退版本 | 先停止新派发并确认在途执行；新实体保留只读记录，旧客户端只读取可兼容投影；不让旧版本写不认识的新 Schema |

关键风险及处理：

- **完成语义混淆**：创建与运行页显示策略；状态真值表、旧数据迁移和 UI 文案共同测试，不能把 turn 成功显示为验收通过。
- **多进程／多系统重复推进**：authority、revision、命令幂等、后台单写者和 Temporal 版本管理共同约束；反馈未知时保留等待。
- **复用代码依赖过重**：E0 固定模块边界，优先抽取可独立部分；移植需保留来源和对应行为测试，九个来源的目标能力不删除。
- **快照或工作树误伤已有工作**：应用专属对象库、写入范围、脏目录检查、引用 pin 和集成基线校验；回执接受不隐式操作 Git。
- **长期记忆泄漏或过期**：分域访问、来源／版本、用户可编辑与停用；不将未验证的记忆作为权限或完成依据。
- **后台误触发与成本**：时区、occurrence 去重、重叠策略、预算／席位共同限制；等待和无变化通知不产生额外模型调用。

## 17. 外部输入与完成记录

本轮编写无需新增用户确认。源码复用按已声明授权执行；后续真实验收使用配置中的测试账号、测试仓库、设备和 Pack，不把凭据、会话数据库、日志或授权文件中的敏感内容提交到仓库。额外独立依赖的版本和来源在实际选中时登记，不能把“已授权采纳”写成“已导入且已测试”。

| 日期 | 工作 | 状态／证据 |
| --- | --- | --- |
| 2026-11-01 | 用户确认保留现有功能，加入数字员工／群聊／工作流，采用 OpenBot／Lancer 完成方式，采纳全部候选能力并声明取得相关授权 | 已转为 R19–R29、ADR-030–035 与本开发文档 |
| 2026-11-01 | 编写源码采纳矩阵、契约、状态规则、E0–E8、AC01–AC26、迁移和验证方案 | 16 份相关文档静态检查通过：70 个本地链接有效，需求／ADR／来源／阶段／验收编号一致；原有 D1 修改、历史验收及既有业务代码保持。未运行功能验收 |
| 2026-11-01 | 用户确认原有前端不变、全部引入 OpenBot／Lancer 前端优势；补充 R30／ADR-036 与独立 FE0–FE7 文档 | 原页面扩展改为新增协作工作台承载；业务范围与完成规则保留，前端实现及 UI 验收待做 |
| 2026-11-01 | **第一批实现（E0、E1、E2、E4 主链路，E3 本机部分，FE1–FE4 对应界面）**，见下方“第一批交付明细” | `npm run verify`：20 文件 163 测试通过；独立临时 Postgres 上 `test:integration`（packages＋apps/api）14 文件 68 测试通过，含新迁移；`python3 Scripts/test.py`：103 测试通过（新增 WorkforceTests 10 项）；`Scripts/bundle.py` 签名包构建通过 |
| 待实施 | 见“未完成项” | **不得标记完成** |

### 第一批交付明细（2026-11-01）

| 阶段 | 已实现 | 证据 |
| --- | --- | --- |
| E0 | `packages/contracts/src/workforce.ts`（schemaVersion 2、完成策略、四维结果投影、错误码、员工／群／回执／移交／工作流／触发契约）；TaskSpec 新增可选 `completionPolicy`、`assignment`、`workflow`，缺省按 v1 走 verified；`core` 唯一完成归约 `reduceResult` 与策略冲突检查，`transition` 仅对 turn／receipt 放开 running→completed；许可检查改为按表头定位登记表，并支持限定来源与版本的 `AUTH-20261101-USER` 授权例外（C 类永不放开） | `packages/core/test/workforce.test.ts`（AC07 真值表、AC09 v1 兼容与强制校验冲突） |
| SRC01 导入 | OpenBot `workflow-walk.ts` 与图端口／循环边规则原样导入 `third_party/openbot-workflow`（仅改 import、增加 tool／gate／wait），平台 `core` 直接使用；本机 `RelayWorkflowWalk` 为同规则 Swift 移植 | 登记于来源表；core 与 Swift 循环上限测试 |
| E1 | 平台员工（`employees` 表、版本 CAS）；本机员工即原 RelayRole（同 ID，共用字段单一真相），扩展资料、按来源／范围的工作笔记、日常私聊独立线程、停用阻止新派发 | DB／API 集成测试；Swift 私聊与线程续接测试 |
| E2 | 常驻群、无空洞消息序号、规则优先路由（@／回复／唯一任务／唯一成员零模型调用，模糊才交负责人）、单请求派发上限与群并发上限、原子移交（期望 revision＋调用空闲才换 owner、同时只允许一个待处理移交）、回执先存完整报告再提交摘要、修订替代旧回执、父级按 (parentAttempt, receipt) 只消费一次；智能体工具 `routine_report_failure`、`receipts_pending` 经签名调用方上下文接入 | AC04／AC05／AC08 的 DB、API、Temporal 与 Swift 测试 |
| E3（本机） | 移植 Lancer checkpoint：调用前后把工作区写入应用专属 bare 库（临时 index、write-tree），不改用户 index／HEAD／refs；本轮／未提交／已暂存／未暂存／分支五种 Diff；中断与不可用如实标注，不以当前工作区代替本轮 | Swift 测试校验用户 index 字节不变、shell 写入与部分暂存 |
| E4 | 平台 `workflowRunWorkflow`（固定版本、OpenBot 走图、节点按 turn／receipt 收口、审批／阶段门持久等待信号、maxIterations 达到即暂停、派发上限）、`workflowTriggerWorkflow` 与 Temporal Schedule（cron／interval／once、重叠策略、一小时补跑窗口）、签名 webhook（HMAC、时间窗、事件 ID 去重）、一次 occurrence 一个运行；本机单写者 SQLite 宿主（flock 锁、事务、命令去重、occurrence 唯一）、本机图驱动、cron（含时区）／间隔／一次性／消息触发、审批与人工阶段门、重启后把进行中的调用标为未确认且不盲目重试；员工调用复用调度器的连接并发与客户端席位上限（`reserveCall`） | `apps/orchestrator/test/workforce-workflows.test.ts`（7 项）；API webhook／版本冲突测试；Swift 工作流与恢复测试 |

### 未完成项（如实保留）

- E3：平台侧 TurnCheckpoint、OpenCode 原生事件／快照映射（SRC03）、AionUi 产物投影；审查标记目前只在窗口内存中，未持久化，也未回传为评论（UI11 的投递部分）。
- E4：用户级独立后台宿主（XPC／LaunchAgent，关闭窗口后继续运行）尚未实现，现为应用进程内宿主；平台 `llm` 节点返回 CAPABILITY_UNAVAILABLE；本机节点不支持 verified 策略（保存时拒绝）。平台群派发的后台补派代码已补齐，真实 Postgres／Temporal 验收尚未完成，见[本轮续接记录](#native-suite-and-platform-followup-20261109)。
- E5（Vibe Kanban 工作树、Paradev 终端／预览／PR）、E6（Goose Recipe、MCP 目录、受控扩展视图）、E7（多后端选择、D6 Pack／产物上传、设备时段／吊销界面、平台工作台对象在桌面的显示）、E8（升级迁移、K01–K08 全量回归、四条完整场景的真实客户端联调）均未开始。
- 真实客户端（Claude Code／Codex 等）下的员工私聊、群聊和 Routine 还没有在实机跑过；当前证据全部来自协议夹具与假执行器。


每完成一个阶段，在此追加提交、导入版本、测试命令、实际结果、已知限制和遗留项，并同步总计划；失败或未执行的检查必须如实保留。


### 2026-11-04 · 旧任务进行中移交的隔离基线引用

R19、R21、R23、R26、R29 的真实执行验证由任务 4C0C09BF-E1F4-42E0-9DFC-3E5DCE6BEBED 分期推进。本次仅固定基线和独立写入范围；WorkBuddy 辅助功能与截图权限受阻，尚无真实移交或工作时间切换结果，不能据此提升 E2／E4 的验收状态。

现有结构化事件、唯一写者与运行快照规则继续复用，完整证据见 [D 完成记录](D-desktop-client.md) 和 [第一期基线报告](../reports/2026-11-04-handoff-phase1.md)。第二期实现仍等待第一期报告后的用户明确确认。

### 2026-11-06 · 第一期任务移交可视化与合并设计（R21、R29、R38）

第一期补的是“员工之间真实移交”的可视化和验证，不改移交判定本身。纸飞机只读取 `RelayHandoffTrail` 从 `handoffFrom` 推导出的 transition；同一事件最多播放一次，历史不重播，减少动态效果、非活动窗口、锚点缺失或离屏时不发射。判定在 `Sources/RelayCore/Trajectory/RelayHandoffPlaneTracker.swift`，绘制层在 `Sources/Relay/RelayHandoffPlane.swift`，轨迹面板和任务群状态条共用。

真实 DeepSeek 的两个会话验证没有完成。DSH 在写 `~/.dsh/profiles/headless/cordis.yml` 时返回 EPERM，早于登录和模型请求；隔离目录和原始错误见 [第一期真实验证记录](../reports/assets/2026-11-06-handoff-plane-and-merge/live/handoff-live-record.md)。没有把调度器探针当成真实会话。

调度器探针用真实 `RelayScheduler` 验证了两段状态。running 子任务被拒绝，原文是“这项子任务正在执行，等它结束或先暂停任务再改派。”；暂停后移交给 `deepseek-engineer~2` 时写入了 `handoffFrom` 事件 `35459271-1CD1-4C07-8090-E7007DB0E2C8`。探针不注册模型执行器，`modelCalls` 为 0。

界面点击未执行：running 子任务在 `RelayTeamReport.swift` 的 `canReassign` 里没有改派菜单，AppleScript 也在点击前返回权限违例 `-10004`。WorkBuddy 全程没有启动、检测或调用；时段绑定默认模型键的问题只记录、不处理，见第一期报告的说明。

合并设计已写入 [群聊与会话合并设计](../design/2026-11-06-chat-session-merge.md)，静态设计稿在 `docs/reports/assets/2026-11-06-handoff-plane-and-merge/design/`。用户于 2026-11-06 确认设计稿第 7 节推荐项，第二期 A 已实现统一会话页、任务群功能并入、旧入口跳转和侧栏“会话”入口；没有迁移存储。实现证据见 [阶段报告](../reports/2026-11-06-session-merge.md)，边界与回退见 [ADR-044](../decisions.md)。

测试与打包的完整结果见 [第一期报告](../reports/2026-11-06-handoff-plane-and-merge.md)。`Scripts/test.py` 因 SwiftPM manifest 沙箱退出 1，实际运行 0 项；补充 `swift test --disable-sandbox` 通过 360 项、2 项 skipped、0 项失败。打包在显式沙箱开关下成功，日常安装应用未覆盖。第一期到此停下。

### 2026-11-06 · 第二期 A 统一会话页（R29、R30、R38）

第二期 A 已实现外层“会话”入口和统一会话页三栏，私聊、常驻群、项目任务分组，任务群保留原有状态条、置顶目标与分工改派、白话汇报、问题卡、未确认调用卡、带 @ 和附件的输入框；项目任务可切“群聊 / 过程”，过程复用 `RelayRunThread`，页面只有一个轨迹面板。员工页私聊按钮改为跳会话页，项目任务保留外层项目行和会话页左栏两处入口，默认恢复上次选择，删除后回退第一个常驻群。

旧 section、`channelID`、`taskRunID` 保留兼容跳转；消息、任务、事件和附件没有迁移，选择只在视图层和 UserDefaults。`platforms/desktop/AGENTS.md` 已同步，`docs/decisions.md` 新增 ADR-044，边界和回退办法写在该条。

`Scripts/test.py` 默认被 SwiftPM manifest 沙箱拦住，退出 1、实际运行 0 项；显式 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 后退出 0，379 项、35 个套件，2 项 skipped、377 项通过、0 项失败。打包 1.1.0／`20261106143754`，严格签名通过；`/Applications/Dravion.app` 仍是 `20261105204010`。打包后夹具截图明确标为夹具，纸飞机图是固定帧，不是真实运行。完整证据见 [第二期 A 报告](../reports/2026-11-06-session-merge.md)。

下一阶段是第二期 B：进行中子任务立即移交，再做定时移交。

### 2026-11-06 · 任务群消息响应（R20、R29、R37）

任务群从仅保存后续指令改为复用 WorkforceHost 的持久消息调用。新增 `task:<runID>` 通道、原项目绑定和独立聊天线程，消息与 assignment 原子保存，以持久消息序号串行处理；遵守模型时段、只读能力和连接并发。`TaskChat.swift` 解析当前任务的改派、追加与执行要求，调用 Scheduler 既有入口，并持久保存各项实际结果。await preflight 后再次校验子任务状态，拒绝运行中、已完成和过期负责人；不重放未确认调用，不新建重复任务。

最终针对性检查退出 0：TaskChatTests 13 项、0.450 秒；RelayTaskChatFeedTests 1 项、0.001 秒。全量基线在 60 秒进程组硬超时内完成：桥接 14 项、0.014 秒；界面 47 项、0.783 秒；核心 379 项、35 个套件、43.101 秒，其中 2 项既有条件跳过。`npm run verify` 为 28 文件、231 项通过，16.49 秒；最后边界修复之后已重建并跑针对性测试，不将基线结果冒称最后源码的全量检查。

结构化聊天问题保留背景和选项、不覆盖执行 pendingQuestion；业务失败标记保留失败状态及可见原因。代码、全部用例名称、界面证据和交付状态见 [报告](../reports/2026-11-06-task-chat-response.md) 与 [永久验证记录](../reports/assets/2026-11-06-task-chat-response/validation.md)。本项没有执行第二期 B 的进行中任务立即移交。

安装前共享工作区又有更新，重新构建（12.04 秒）并全量串行验证，进程组硬超时 60 秒、退出 0：桥接 14 项（0.014 秒），界面 47 项（0.665 秒），核心 385 项／36 套件（43.770 秒；383 通过、2 条件跳过）。新增边界修复已包含在本次全量结果中，打包源码前后以哈希校验。

最终核对正式安装为 `20261106162919`（由并行安装流程完成），严格签名通过，主程序 SHA-256 `d25ea9daf8ea6ae821e8fcd8aa04476d7a4d4a6656ae9cdf25f3329c34135d68`。已确认包含任务群修复，实际窗口正常运行；本轮较早的安装暂存包已删除，不覆盖更新的正式应用。来源、验证口径及清理记录见报告同目录的 manifest 与 validation。

### 2026-11-07 · 第一期第二轮：Codex 两会话验证与差距清单（R21、R29、R38）

第二轮要用 Codex 员工 `engineer` 和它的第二个会话 `engineer~2` 做真实接手，没有做成。app-server 正常建会话，但第一次模型请求就被上游拒绝，原文是 `403 Forbidden: This account only allows Codex official clients`；真实派活 runID `3E99A304-DC40-40AC-B8D7-30C9293A754C` 在 16:48:36（UTC）暂停，0 token。执行中移交、`engineer~2` 接手和真实纸飞机都标为未执行，没有用夹具或探针顶替，记录见 [live-codex 记录](../reports/assets/2026-11-06-handoff-plane-and-merge/live-codex/handoff-live-record.md)。

纸飞机在换人和候选员工接手路径上的起点头像缺口已修，`Scripts/test.py` 退出 0（467／469 通过、2 跳过），详见 [D 完成记录](D-desktop-client.md) 同日条目。合并设计新增第 9 节“与实现的差距”，列出旧群聊页功能未搬入、右栏轨迹回调为空、成员卡缺 `open` 回调且成员没列全三处，作为第二期 A 收尾的输入。

E2 的验收状态不因本轮提升。第一期已停下，第二期 A 收尾、立即移交与定时移交（第二期 B）以及 Codex 真实接手的补法都等待用户确认，见 [第一期报告](../reports/2026-11-06-handoff-plane-and-merge.md) 第 9 节。

### 2026-11-08 · Codex 员工消息发送配置修复（R19、R20、R61）

Codex 工程师的普通私聊已通过真实客户端验证。原 `gpt-5.6` 被当前分组拒绝，改为 `gpt-6-astra` 后正式 App Server 仍报官方客户端限制；最终通过员工设置切到已有“Codex 官方命令行”，原思考强度与权限保留。配置逐字段核对只有模型和连接改变，没有业务源码修改或直接写运行中的数据库。

正式 Dravion 1.1.0／`20261108151739` 于 2026-11-08 15:35:22（+08:00）返回 `CODEX_MESSAGE_OK`，15:36:46 在同一客户端会话返回 `CODEX_RESUME_OK`；用时分别为 26 秒、22 秒。两轮 assignment 均完成且各调用一次，session 成功轮数从 1 增至 2，工具调用数 0。截图在重新打开私聊后采集，不计自动刷新时序验收；原模型错误、正式 App Server 403 与早期隔离夹具失败均据实保留。

该记录补充 Codex 工程师私聊与续接的真实证据，不提升 E2 多人移交或群聊、Routine、Bot 的验收状态，也没有恢复旧业务任务。完整过程见 [D 完成记录](D-desktop-client.md) 同名条目，人可读入口为 [Codex 消息修复报告](../reports/2026-11-08-codex-message-fix.md)，原始结论字段与截图保存在[永久证据目录](../reports/assets/2026-11-08-codex-message-fix/)。

<a id="codex-encrypted-recovery-20261109"></a>

### 2026-11-09 · Codex 加密历史失效后的安全恢复（R19、R20、R29、R61）

截图中的 `The encrypted content for item … could not be verified` 没有命中原有简短关键词；普通聊天失败后仍会复用原 session。`RelayRecovery.isEncryptedSessionFailure` 统一识别长句与常见错误码文本，配置拒绝优先，中文诊断保留原始详情。

CLI collector 与 App Server adapter 新增原生回执证据：明确终止失败且没有正文、推理、工具或未知活动时才可重放。启动 error item 与 stderr 诊断不算工具活动；仅有重连错误或断流不构成终止证据。App Server 在旧历史被拒绝时不再通过 CLI 续接同一失效历史，未确认的共享调用继续保留保护。

`RelayWorkforceHost` 清除失效 session 和知识去重 hash，并持久记录需带入恢复背景。原请求最多自动换新一次，沿原 assignment 重新入队，再经过既有员工、模型、连接与项目门控；`codexNewSessions = 0` 关闭自动重试。失败 attempt 的调用记录、过程、checkpoint 与用量保留，恢复中不提前结束工作流节点。

恢复背景复用 `RelayAssistantContext.recentHistory` 与 `conversationHistory(beforeRequestID:)`，最多约 1,000 tokens，排除系统错误和未来排队用户消息。`sessionRecoveryAttempted` 与 `needsRecoveryContext` 均为可选持久字段，旧数据可直接解码；重启后保留次数与背景。任务调度跳过失效加密历史上的无效“继续”，仅在安全且设置允许时使用已有 freshSession 交接路径，新会话失败或证据不足则暂停。

新增回归的可复核对应关系如下。所有数据和客户端均隔离，真实协议管道指本地测试进程，不是实际模型服务。

| 行为 | 用例 |
| --- | --- |
| 私聊／群聊换新，原消息、调用记录与背景保留 | `rejectedEncryptedHistoryGetsOneFreshAttemptAndKeepsTheConversation(group:)` |
| 已有活动阻止重放，旧 session 失效 | `activityPreventsAutomaticReplayButInvalidatesTheBrokenSession(activity:)` |
| 一次恢复、首次失败、关闭设置和配置拒绝 | `aFreshSessionFailureStopsWithoutAnotherAutomaticAttempt`、`aRejectedFirstTurnDoesNotLoop`、`disabledReplacementAndConfigurationRefusalsDoNotRetry` |
| 员工停用、未知回执、未确认外部调用 | `aRecoveryReentersTheExistingEmployeeGate`、`missingEvidenceAndUnconfirmedCallsNeverReplay(unconfirmed:)` |
| 重启保持次数，上下文有界且不带未来消息 | `queuedRecoveryKeepsItsLimitAndContextAcrossRestart`、`recoveryContextExcludesFutureMessagesAndStaysBounded` |
| CLI 与 App Server 的原生回执证据 | `encryptedRejectionNeedsTerminalEvidenceWithoutTurnActivity(activity:)`、`encryptedFailureCarriesNativeReplayEvidenceAndCannotFallBack(mode:)` |
| 错误措辞和任务调度恢复 | `encryptedSessionFailuresRecognizeCodesAndTheProviderMessage`、`schedulerNeverContinuesRejectedEncryptedHistory(mode:)` |

修复前定向测试退出 1，12 项中 6 项失败，共 33 条断言问题。最终 `swift build --build-tests` 退出 0，用时 6.935 秒；相关 8 个套件命令见 `checks.json` 的 `final-related`，128 项登记，127 通过、1 跳过，退出 0，用时 27.669 秒。

最终 `swift test --skip-build` 退出 1，用时 56.049 秒：747 项登记，733 通过、10 失败、4 跳过。10 项失败为 `approvalCreatesARunAndWritesItsIDBack`、`claudeReceivesMediaInTheSameCallAndResumedSession`、`completeGoesThroughTestsBeforeTheGoalCompletes`、`independentWorkersOverlapLeadReviewsThenIntegrationTestsAndPublish`、`interruptedRunIsRetriedOnceAndCompletes`、`oneMessageResumesAPausedRun`、`realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState`、`realHTTPPagesContainMetadataAndNeverReadSkillBodies`、`resumingDuringADrainingCallDropsThatCallsWriteback`、`schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks`。

两轮全量失败项的并集 14 项以 `--no-parallel --filter` 独立复核，退出 0，用时 13.693 秒。最初新增调度用例等待了范围外的任务收尾，已改为验证目标调用的成功回执；它在最终相关与全量运行均通过。全量仍有 9 项超时和 1 项工作树状态断言失败，未宣称全量通过，未修改这些模块或放宽 60 秒测试进程组上限。`npm run verify` 退出 0，用时 16.970 秒，231 项测试以及边界、许可、类型检查通过。

Release 签名构建退出 0，用时 222.077 秒。1.1.0／`20261109212752` 已安装至 `/Applications/Dravion.app`，严格深度验签通过；Relay SHA-256 为 `876f41d346b6c9a3cbf4f8bb0056e3cbc0a74f431f774d0f749a831b455c7005`。旧包备份为 `/tmp/dravion-codex-encrypted-recovery-20261109/previous-installed-20261109201618.app`，随临时目录清理。

安装器没有写入用户数据目录。前后消息 152、委派 42（完成 25／失败 17，均 idle）、任务 29（成功 5／失败 14／取消 10）、员工 7、连接 6，未确认任务 0；关键设置及 Bot 设置摘要相同。原生主窗口实际打开并显示 0 执行／0 排队；没有发送模型请求、另行启动 QA 应用或打开调试浏览器，日常应用保持运行。

人可读入口为 [修复报告](../reports/2026-11-09-codex-encrypted-recovery.md)。永久证据在 `docs/reports/assets/2026-11-09-codex-encrypted-recovery/`，包括原始命令摘要、失败名称、安装检查、11 文件独立补丁及源码指纹；完整输出在 `/tmp/dravion-codex-encrypted-recovery-20261109/`，随临时目录清理。补丁已在本轮基线副本上应用并逐文件核对哈希，保留工作区已有改动，未提交、未推送。本记录不提升 E1／E2 其他能力的验收状态。

<a id="native-suite-and-platform-followup-20261109"></a>

### 2026-11-10 · 11 月 9 日六项任务续接（R04、R09、R20–R24、R29、R30）

本轮 C1、D1–D3 已有代码修复，但六项任务尚未全部完成。C1 原生全量未通过，按依赖保留 C2 审查反馈持久化、C3 独立后台宿主未实施状态；两项仅补齐简报与现状核对。完整入口为[接续交付报告](../reports/2026-11-09-six-task-continuation.md)。

C1 把工作区快照的同步文件遍历与 Git 等待移出 MainActor，快照前后仍遵守原调用顺序；恢复收尾在等待后重读 assignment 并检查取消，避免停止后重新入队。新增 `snapshotCaptureLeavesMainActorResponsive`、`shutdownDuringRecoveryDoesNotLeaveAQueuedRetry`；纯文件快照测试移出 MainActor，原断言保留。

最终独立构建退出 0，用时 83.99 秒；9 个相关套件、83 项定向测试通过，测试用时 7.743 秒、进程用时 13.980 秒。全量进程 36.814 秒、退出 1，共 39 条 issue，调度等待超时为 0。原五项调度用例通过情况如下，两项原 HTTP 用例均在本地监听阶段报 `Operation not permitted`，原请求超时尚未验收解决。

| 原调度用例 | 最终全量结果 |
| --- | --- |
| `schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks` | 通过，3.249 秒 |
| `authenticationPauseExplainsTheQueueAndStoppingItReleasesTheSuccessor` | 通过，6.456 秒 |
| `completeGoesThroughTestsBeforeTheGoalCompletes` | 通过，4.296 秒 |
| `oneMessageResumesAPausedRun` | 通过，3.881 秒 |
| `resumingDuringADrainingCallDropsThatCallsWriteback` | 通过，4.161 秒 |

七项原用例所在文件与测试入口和本轮基线逐字节一致，没有删除原测试或放宽超时。最终验证期间 690 个源码与资源文件哈希一致；全部 issue、命令、原用例归因边界和源码指纹见 [C1 永久证据](../reports/assets/2026-11-09-native-suite-timeouts/validation.md)。独立 Vision 探针也返回 `Foundation._GenericObjCError.nilError`，具体系统原因尚未确定。

D1 复用已有刷新链并加入登录身份隔离，防止迟到响应注销新登录或写回旧权限。51 项前端单测及构建通过；认证 e2e 被 `listen EPERM 0.0.0.0:28080` 阻断，`contract:console` 被 `connect EPERM 127.0.0.1:55432` 阻断，未通过真实客户端验收。证据见[令牌续期报告](../reports/2026-11-09-token-refresh.md)。

D2 新增 V9，把原 4051／4052 按钮挂到审批中心 405，保留 ID、权限与角色授权，V1–V8 未改。迁移回归测试已编译，common/framework 17 项测试通过；Docker socket 权限拒绝，指定 MySQL 8.4 上的 V1–V9 导入与数据库测试未执行。证据见[审批菜单报告](../reports/2026-11-09-approval-menu.md)。

D3 请求入口和后台扫描共用群锁、容量与 owner 校验；任务快照及待发送记录先提交，后台使用相同任务 ID 重试未知发送结果，Temporal 拒绝重复执行。新离线测试 11 项通过，原 API 定向回归 26 项通过；新增 6 项及原有 4 项 workforce 数据库集成测试在 Postgres 初始化阶段被拒绝，不能据单测宣称真实补派或去重验收通过。证据见[群聊补派报告](../reports/2026-11-09-channel-dispatch.md)。

`npm run verify` 的边界、许可、类型检查通过，4 个 Temporal 套件的 37 项测试初始化失败。独立复核确认测试服务下载连接被环境拒绝；完整验证进程按 60 秒硬上限结束，未通过。没有提交、切分支、推送、部署或清理旧工作树，待确认的移交二期也未实施；其余工作区改动保留。

## 执行器日志分类与详情保留（2026-11-13）

本次细化 R27／R53／R61／R82／R89。CLI 标准错误统一作为执行器状态进入原生进度，不能拼成模型正文；保留完整的有界详情、截断标记和真实重连观察。相同短摘要但不同完整日志不会误去重，错误与成功仍由原来的完成事件决定，没有添加重试或更换模型。

原生 `WorkforceProgressTests`、`WorkforceActivityTests`、`CodexCLITests` 共 39 项通过，执行耗时 11.352 秒；覆盖 stderr 不制造工作进展、详情持久化、截断、非致命错误、只有真实完成事件才能解除流错误等边界。桌面投影与隔离窗口同时验证历史和群聊，最终失败仍明显显示。完整命令和结果见[验证记录](../reports/assets/2026-11-13-execution-log-presentation/validation.json)。

人可读说明见[执行器日志收纳报告](../reports/2026-11-13-execution-log-presentation.md)，界面验收和颜色记录归入 U。本轮说明日志的含义并修复分类，不把日志折叠等同上游连接恢复；合成回放没有向真实员工发起任务。
