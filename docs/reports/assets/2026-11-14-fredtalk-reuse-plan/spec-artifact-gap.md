# FredTalk 借鉴功能：项目规格与可检查中间产物

复核日期：2026-11-14。范围为当前工作区源码与指定报告，只读检查；没有运行测试、调用真实模型、联网读取项目或修改产品。下文区分已经接入的功能与建议新增的功能，不代表当前安装包已经交付这些建议。

## 结论

Dravion 已具备项目规则快照、任务验收文字、上下文预算、文件回执与预览基础。最小完整增量是将“明确选中的项目规格、当前任务对应的验收项、真实中间产物”绑定到同一次调用，并让用户能在现有过程与生成文件入口复核。

规格侧的主要缺口是不同入口没有同一份规格输入与版本依据；产物侧的主要缺口是普通文件只有当前路径版本，学习证据尚未形成可回看的阶段资料包。这两项可在 RelayCore 的请求、进度和回执边界实现，后续迁移执行器时仍可复用，无需新 Agent Loop、调度引擎或界面重设计。

## 一、对指定报告的解释范围

`docs/reports/2026-11-14-fredtalk-github-projects.md` 将 ThinkRail 的借鉴点归纳为规格持久化并随任务进入上下文，将 OpenMausBot/OpenMontage 的借鉴点归纳为可检查的过程、脚本、素材与学习证据。报告明确当时是资料学习，没有据此更改产品需求。

本次建议借用上述方法，并复用 Dravion 已有模块。没有检查 ThinkRail 或 OpenMontage 的外部仓库源码，因此不能声称已移植它们的实现；开始导入外部模块时仍需按来源规则另行核对版本与许可。OpenMausBot 前端已经实际导入，来源见 `docs/source-provenance.md:129` 与 `third_party/openmausbot-ui/source-manifest.json`。

## 二、规格与验收：实际已有功能

正式调度任务会固定规则内容，并对上下文做分块去重与预算保护。现有机制可以直接承载新增的规格块。

| 实码入口 | 已有行为 | 能证明的范围 |
| --- | --- | --- |
| `platforms/desktop/Sources/RelayCore/Models.swift:275`，`RelayProject` | 保存项目目录、预期分支、测试命令、超时及额外可写目录 | 已有项目配置；没有规格文件引用、规格版本或需求清单字段 |
| `platforms/desktop/Sources/RelayCore/Workspace.swift:45`，`RelayWorkspace.rules` | 从祖先目录到项目目录读取 AGENTS.md/CLAUDE.md；总计超过 160 KB 明确失败 | 已有规则原文读取；不会递归读取这些文件提到的需求、架构或 ADR 文档 |
| `platforms/desktop/Sources/RelayCore/Scheduler.swift:1182`，`driveBody` | 首次取得 baseline 时将规则写入 `run.rules` | 已有正式 run 的规则快照；随后源文档变化不会自动形成新规格修订 |
| `platforms/desktop/Sources/RelayCore/Scheduler.swift:2327`，`context` | 拼任务目标、规则、附件、补充要求、相关知识、当前子任务与依赖结果 | 正式 run 能把相关工作送入执行器，不必再造上下文系统 |
| `platforms/desktop/Sources/RelayCore/SessionPool.swift:231`，`RelayContextPacket` | 内容 SHA-256 与 checkpoint 比较；同会话相同块可省略，新任务重置任务块 | 已有发送去重基础；不是“模型理解了规格”的证明 |
| `platforms/desktop/Sources/RelayCore/Executor/RelayContextBudget.swift:63`，`assemble` | 必需约束和未完成事项保留；可选块按预算省略并记录 | 已有必需/可选优先级；必需内容超预算只报告，调用方仍需明确处理 |
| `platforms/desktop/Sources/RelayCore/Models.swift:370`，`RelayPlannedTask.acceptance` | 每个规划任务要求非空 acceptance 条目（字符串数组） | 只有文字验收条目，没有需求 ID、规格 hash、逐项验证状态和证据引用 |
| `platforms/desktop/Sources/RelayCore/Scheduler.swift:1330` 与 `:2455` | 执行配置的实际测试，复审接收 diff、退出码与测试输出 | 有真实验证路径；空测试命令会明确跳过，不能据此说所有规格已验收 |

### 不同会话入口的缺口

私人 Bot 和普通员工对话直接经过 `RelayWorkforceHost.turn`，并不经过正式任务的 `Scheduler.context`。执行器自身可能加载目录规则，但 Dravion 当前没有统一的规格注入与回执保证，不能把这种可能性写成产品能力。

- `Workforce/WorkforceHost.swift:1220` 选择/冻结工作项目，`:1284` 构造 prompt，`:1367` 构造 `RelayAgentRequest`；这里没有调用 `RelayWorkspace.rules`。
- `Workforce/PersonalAssistant.swift:60` 的“项目现状”只列项目名与最多两个活跃任务，整体截到约 250 tokens；知识召回是相关背景，不是强制规格读取。
- `Workforce/WorkforceHost.swift:1690` 的 `conversationInstructions` 为角色说明、群说明和失败标记；`:1697` 的 `prompt` 主要为本次请求、补充说明与恢复聊天。
- `Workforce/TaskChat.swift:203` 的 `taskChatPrompt` 带原目标、任务状态和讨论，但投影子任务时没有包含 acceptance，也没有 run.rules 或规格版本。
- `Workforce/WorkforceModels.swift:240` 的 `executionProject` 可以冻结项目选择，适合顺带绑定规格快照；不能只改当前项目配置而让已排队调用暗中换规格。
- `Workforce/TaskDispatch.swift:67` 的 `RelayTaskDispatchSpec` 只有 title/goal/project/members/staged 等字段，没有规格引用或验收映射。该入口有历史用途，不建议为了此功能重新启用旧聊天派单协议。

### 文档和实码要分开

`docs/milestones/K-knowledge-base.md:661` 的知识带入说明与实际 Scheduler 代码一致，但这只是相关知识召回。`docs/milestones/E-digital-workforce.md:290` 的回执/清单契约和 `:402` 的 hash 绑定验收是完整目标，不代表所有当前入口都已经满足。

当前 `RelayResultProjection` 已明确区分 turn、receipt、verified（`WorkforceModels.swift:30`）。新规格功能必须沿用这一语义：普通聊天仍可按 turn 完成；用户声明必须验收的要求需要真实验收依据，不能靠模型自填 passed 字段提升状态。

## 三、建议的最小规格功能

先做“项目规格引用、调用快照、需求验收记录”三个相连步骤。原文仍是项目里的 Markdown，快照只记录这次执行实际使用的版本，不成为第二份可编辑的规格权威。

1. 在既有项目配置增加可选规格引用列表，仅指向用户选定的项目内 UTF-8 文件，记录必需或背景用途。通过现有 `project.save` 保存；旧项目未配置时沿用现状，已配置但丢失、越界、编码错误或超限必须明确失败。首版无需自动爬规格图或猜所有 docs 文件。
2. 在派发边界生成不可变规格快照，保存项目身份、相对路径、正文 hash、实际选中需求 ID、当前任务目标和验收项。排队/换员工/重试保留原快照；用户明确调整目标或更新规格时生成新版本，不覆盖旧调用依据。
3. 提取一个共享上下文装配入口供 Scheduler 与 Workforce 使用。规格约束走必需档，背景走可选档；复用 `RelayContextPacket` 的 hash 去重和成功后确认逻辑。新会话/新执行器必须重新带入；调用记录标注发送、复用或未交付，不将“准备了文本”记作“已读”。
4. 验收记录以需求 ID 关联 spec hash、run/assignment/attempt、实际测试或明确审查记录、产物引用。复用已有 `testCommand`、验证状态及回执决定，不从文档里执行新命令。全套测试退出 0 只证明该测试结果；没有逐项对应关系的需求标为未验证。
5. 在既有过程说明和生成文件入口提供两份小文档：本次规格引用表、验收结果表。沿用现有组件，第一版不增加规格图界面，也不重做项目页。

以上类型与字段是建议新增，并非已经存在。建议将规范化/快照装配写为无执行器依赖的 RelayCore 模块，输入显式项目、任务及文件读取接口，输出 Codable 快照和上下文块；不要把规则藏在 DSH 配置补丁、某个客户端专用 prompt 或前端 state 里。

### 具体复用入口

配置入口已存在于 `apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift:90`（`project.save`）和 `apps/desktop-client/renderer/work.tsx:36`。可在现有表单增加规格选择，不恢复隐藏的独立项目管理导航。

跨平台结构需同步 `apps/desktop-client/shared/native-snapshot.ts:31` 和 `apps/desktop-client/host/portable-runtime.ts:44` 的字段映射。Portable 当前只映射既有六个项目字段；Windows 未实现的新能力应显式声明不可用，不能默默丢配置却显示已经生效。

执行入口复用 `Scheduler.context`、`WorkforceHost.turn`、`RelayAgentRequest` 和现有调用配置记录。验收入口复用 `RelayPlannedTask`、`RelayResultProjection`、`submitReceipt` 与 `decideReceipt`；无需建立新的任务状态机。

## 四、中间产物：实际已有功能

当前已经有可用的文件和图片预览，不宜再做一套独立制作工作台。缺口在证据保存、阶段关联和对旧版本的读取。

| 实码入口 | 已有行为 | 当前限制 |
| --- | --- | --- |
| `Workforce/TurnChanges.swift:36`，`observing` | 配对 Claude/Pi 工具开始与成功结果，读取原生 file_change，失败不算写入 | 保存 path、操作、diff 与 resolvedPath；没有普通文件字节快照、SHA 或逐阶段版本 |
| `apps/desktop-client/host/projection.ts:92`，`threadProgressBatches` | 合并历史消息与当前 assignment 进度，绑定 attempt | 有历史归属基础，不等于保留历史文件内容 |
| `apps/desktop-client/host/projection.ts:108`，`threadArtifactReceipts` | 成功文件写入和完成图片生成投影为产物；最新优先，按 path 去重，最多 20 个 | revision 是 attempt/事件 ID；同一路径旧版本不可选，删除后不复活；不是完整产物目录 |
| `apps/desktop-client/host/server.ts:453`、`:530` | 按会话回执授权，检查 revision、真实路径、O_NOFOLLOW、dev/ino，限制 8 MB | 普通产物读取当前路径内容；SHA/bytes 校验仅在回执具备该字段时执行，普通生成物投影没有提供这两个字段 |
| `apps/desktop-client/renderer/artifact-preview.tsx:39` | 图片、Markdown、文本、PDF 可预览，其他格式可下载；Markdown 只引用本会话已有产物 | 没有阶段、来源、采集范围、交付/读取状态的模型字段 |
| `apps/desktop-client/renderer/DravionExtension.tsx:169` | 随当前会话切换清预览，新版本可自动打开 | 已有入口和作用域，不需要新 UI 框架 |
| `platforms/desktop/Sources/RelayCore/ImageGenerationOutput.swift:67`，`snapshotImage` | 按字节/hash/尺寸验证实际读取图片，复制到私有 read-images，内容 hash 命名 | 是通用不可变产物保存最接近的既有实现；当前只覆盖图片 |
| `Workforce/CheckpointStore.swift:56`，`captureAsync` | 既有每轮 bare Git 快照，返回完整/部分/无变化/失败与排除项 | 当前主要提供 diff；没有给生成文件预览暴露按 snapshot ID 读取旧文件的接口 |

### 最终交付清单并不覆盖全部产物

`WorkforceHost.submitReceipt`（`:1806`）确实会构造 `RelayManifestItem`，不是空类型。它目前枚举 `artifacts/<assignmentID>` 顶层、保存大小/hash/storageRef；不可读条目被跳过，目录下的 read-images/generated-images 不会递归计入，项目工作目录内的文件也不会自动收录。

MIME 当前由扩展名拼成 `file/<ext>`。`decideReceipt`（`:843`）校验回执状态和 ownerRevision，没有在接收时重新核对每个文件 hash 与 attempt。清单目标与这两个实现之间还有实际差距，应扩展既有清单注册与核验，不复制另一套交付系统。

另外只有 completionPolicy=receipt 的成功结束路径调用 `submitReceipt`（`:1780`）；普通 turn 没有统一最终清单。中间产物不应靠强行把所有聊天改成 receipt 才能展示。

## 五、学习证据的现状与缺口

本轮当前源码已比旧截图时期完整：它能区分分布取帧、音频文字与部分学习。不能把已经实现的检查再次列为待开发。

- `Knowledge/SourceLearning.swift:251` 的 `observeMedia` 只在实际交付认证结果后记录转写分页或帧；后台生成转写不自动算模型已读。
- `SourceLearning.swift:289` 的证据检查与 `:322` 的 `statusContent` 返回缺失时间点、音频状态、partial/sampled 和读取问题；最终卡片要求真实时间点观察。
- `Media/MediaEvidence.swift:38` 已有来源、源 hash、时长、帧文件及 hash、OCR、转写分段和警告的 Codable 数据。
- `Media/MediaPipeline.swift:107` 写入受限媒体目录与 manifest；`MediaService.swift:153`/`:188` 分页提供 evidence 与单帧，并向学习对象回报实际交付范围。
- `apps/desktop-client/native/Sources/DravionDesktopHost/DesktopBrowser.swift:209` 将 learning_status 暴露给模型。

这些数据目前主要在请求内存、媒体缓存与通用工具文字中。`apps/desktop-client/{host,shared,renderer}` 没有消费 `learningScope`、`missingSeconds` 或学习转写状态的专用投影；产物列表只取 changes 和 imageGenerations。因此用户能看工具过程，但尚不能通过一个阶段资料包检查“取得了什么、真正读了什么、缺哪部分、最终存了哪张卡”。

## 六、建议的最小中间产物功能

首批只覆盖学习资料和已有成功文件回执。完成标准是阶段资料包在任务失败或重启后仍可打开，并能定位到当次真实内容；不要求做视频编辑器或完整制作流水线。

1. 扩展既有 `RelayManifestItem`/进度记录，加入调用归属、来源操作、阶段、状态、内容 hash、实际 MIME、大小与存储引用。由宿主在真实操作成功后注册；模型正文里的任意路径不能注册产物。
2. 复用 `RelayImageGenerationOutput` 的受限读取、校验、内容 hash 命名模式保存小型文本/JSON/图片快照，或对已存在的 checkpoint 提供受限读取。保持只有一个通用文件保存与校验模块，图片适配也调用它；不要把整个工作目录递归复制到新的媒体仓库。
3. 在 article 分页、frame/evidence 返回及失败/取消时，把当前学习快照写成资料清单。最小内容为来源和范围说明、已取得正文、已保存帧索引、可用转写/OCR、缺口和状态；原音视频不自动成为需要分发的附件。
4. 分开记录 prepared（宿主已生成）、delivered（本轮已交付模型）、verified（按声明标准检查）以及 failed/partial；这些字段是证据状态，不另建调度状态机。最终学习卡通过知识库既有单写者保存，资料清单关联真实入库回执。
5. 投影到现有 `GeneratedArtifact`/`ArtifactPreviewPanel`：至少显示阶段资料索引 Markdown 和对应图片/文本，路径指向不可变受管内容，revision 使用内容 hash 或 manifest 修订。普通旧文件回执继续兼容，并明确只有当前文件、无历史快照；不伪造旧版本。
6. 现有最近 20 个列表可以作为概览，但要显示截断或提供 manifest 全量分页，不能让 25 帧的学习任务看起来只取得 20 个文件。读取继续核对会话、attempt、大小/hash、路径和文件变更。

资料包写入与执行器无关，放在 RelayCore 的已认证结果回调和 Workforce 持久化边界。DSH 当前是否整体迁移不影响这一设计，后续只需让新适配器产生相同的结果记录。

## 七、建议验收，不在本子任务执行

验证应使用隔离目录、可控执行器和仓内合成资料。真实模型调用无法替代跨入口、版本和失败路径的确定性验证。

### 规格链路

复用 `platforms/desktop/Tests/RelayCoreTests/ContextBudgetTests.swift`、`RelayCoreTests.swift`、`PersonalAssistantTests.swift` 与现有假执行器；新增用例必须从真实入口捕获送入 `RelayAgentRequest` 的 prompt 与快照身份。

- 同一项目经正式 run、私人 Bot、员工直聊和任务续聊，取得同一组明确选择的规格；没有项目的闲聊不带入其他项目规格。
- 必需约束超限/源文件丢失/路径逃逸明确失败，可选背景省略有记录；内容 hash 与真实原文一致。
- 同会话成功带入后可以复用；失败调用不标已接收；换会话和换执行器重新发送。仅配置路径、未读取原文不算带入。
- 项目设置变更、规格更新、重试、换员工不改写旧调用快照；新修订的验收不得使用旧 hash 或旧 attempt 结果。
- 有验收 ID 但无有效证据时保持未验证；缺测试命令不记通过；模型声称通过而宿主失败时仍失败；普通 turn 策略不被隐式改变。
- 新字段旧 JSON 解码兼容；Portable 明确支持/拒绝，不能静默丢失字段。

### 中间产物链路

复用 `TurnChangesTests.swift`、`ImageGenerationTests.swift`、`SourceLearningTests.swift`、`MediaTests.swift`，以及 `apps/desktop-client/test/projection.test.ts:671`、`test/server.test.ts`、`renderer/artifact-preview.test.tsx`、`renderer/artifact-thread.test.ts`。

- 同一路径写 v1/v2 后仍能按对应 manifest 读取各自内容；重试保留旧 attempt；删除工作文件不把阶段快照伪装成当前工作文件。
- 跨会话访问拒绝；损坏/缺失/hash 不符/文件读取竞态/超限/目录项不可读均有具体记录，不能静默省略后宣称清单完整。
- 25 张帧全部出现在有分页或明确数量的清单中；概览截断不能改动证据总量。
- 转写未就绪或失败仍保留已取得帧和具体缺口；后台完成不自动标已读；缺音频只能保存明确部分笔记；取消和重启后能复核当时的资料范围。
- `scripts/smoke-electron.mjs --artifacts` 使用隔离 fixture 验证现有右栏打开阶段索引、帧、转写、最终笔记，切换会话不串内容；浏览器/临时会话结束即清理。

## 八、交付顺序与文档归属

建议先定义一个可迁移的规格快照/产物 manifest 契约，再接规格输入，随后把学习证据接入同一产物边界，最后补逐项验收与现有预览。第一批不依赖最终选择 DSH 为主内核，也不增加常驻模型、自动研究或协作引擎。

主任务开始实施时，应先在 `docs/requirements.md` 登记本轮规格需求及验收范围，再扩展 `docs/milestones/U-universal-desktop.md` 的实际前端接入记录和 `E-digital-workforce.md` 的回执/清单实现状态，学习部分关联 P/K。现有报告只记录学习事实，不应直接改写成这些新功能已经完成；这些兼容增量也不代表 DSH 整体迁移方案已获确认。

完成交付仍需代码、可长期读取的证据和 `docs/reports/<日期>-<slug>.md` 报告。当前临时文件只供主任务整合方案，不是产品完成报告。
