# 群聊与会话合并设计

状态：已确认，第二期 A 部分实现（2026-11-06）。真实侧栏、统一会话页三栏和旧入口兼容跳转已实现；消息、任务、事件和附件没有迁移，选择状态只在视图层和 UserDefaults。旧群聊页的几项功能、轨迹定位和成员卡跳转还没有并入，清单见第 9 节“与实现的差距”。第 8 节截图是确认前的静态设计稿，不是真实运行。

## 1. 为什么要合并

现在私聊在“员工”页里，常驻群和任务群在“群聊”页里，项目任务在“项目”下打开会话，三处都是聊天，却各有自己的左栏和顶部。用户要在三个入口之间记住“这个人上次说话在哪”“这个任务属于哪个群”，问同一件事时常常先找入口。

合并的目标是把“和谁说话”收成一个会话页：左边按关系分组，中间是当前对话，右边是这次工作怎么走过来的以及有哪些人参与。任务群不是另一种页面，而是会话页在“项目任务”这一组里的完整形态。

## 2. 统一会话页结构

建议采用三栏。左栏约 260pt，列私聊、常驻群、项目任务三组；中间自适应，放当前对话；右栏约 320pt，上半是轨迹，下半是成员卡。三栏都在同一个页面内，不再为任务群单开一个页面。

| 区域 | 放什么 | 数据来源 |
| --- | --- | --- |
| 左栏 | 私聊、常驻群、项目任务三个分组；当前选中项高亮 | 员工列表、`RelayWorkforceHost.channels()`、现有任务 |
| 中间 | 标题与状态、任务状态条、置顶目标与分工、消息流、问题卡、未确认调用卡、输入框 | 私聊消息、群消息或任务事件 |
| 右栏 | 会话轨迹、成员卡 | `RelayTrajectory.build`、`RelayEmployeeState` |

左栏的三组不是三个页面，而是同一个选择器的三个区段。选择私聊时中间显示 `RelayWorkbenchMessage`，选择常驻群时显示同一个消息组件和群成员，选择项目任务时中间换成 `RelayTaskGroupChat` 的内容。左栏只负责选择，不复制消息数据。

右栏按选择类型切换。项目任务显示完整的轨迹面板和任务成员；常驻群显示成员卡和这个群最近的请求；私聊显示这位员工的卡片和最近工作。没有任务轨迹时明确显示空状态，不伪造轨迹。

## 3. 任务群功能怎样并入

任务群的现有能力不重写，而是原样放进统一会话页的中间栏。这样用户看到的是同一套状态、同一套改派和同一套确认卡，只是外面换了导航。

状态条继续使用 `RelayGroupStatusBar`，员工头像、忙碌状态和纸飞机锚点都保持不变。置顶目标与分工继续使用 `RelayPinnedGoal`，改派仍然调用 `RelayScheduler.reassignTask`，排队和多开会话的选项也不变。

问题卡和未确认调用卡放在消息流末尾、输入框上方。问题卡继续用 `RelayQuestionNotice`，回答后恢复原步骤；未确认调用继续用 `RelayExternalTurnCard`，不把外部调用的确认混进普通消息。

输入框统一成一个组件。项目任务选择时，@ 的候选来自 `run.roles`；常驻群来自群成员；私聊来自全部启用员工。附件和拖入文件在三种会话里都保留，发送时仍然只传路径，员工按路径读取。任务群的白话汇报、文件缩略图、命令摘要和图片预览保持现有 `RelayChatFeed` 的写法。

私聊和常驻群不显示任务状态条、置顶分工和轨迹，因为它们没有对应的运行记录。右栏改为成员卡或员工卡，并明确标注“这次对话没有任务轨迹”。

## 4. 数据怎样保持不丢

建议只改视图和导航，不迁移存储。现有三类会话已经各有稳定的数据源，统一页只需要把选择映射到原来的读取路径，消息、任务、事件和附件都留在原位。

| 选择 | 现有读取路径 | 现在由谁显示 |
| --- | --- | --- |
| 私聊 | `RelayWorkforceHost.directChannel(role.id)` 与 `messages(channel)` | `RelayWorkbenchPeople.chat` |
| 常驻群 | `RelayWorkforceHost.channels()` 与 `messages(channel)` | `RelayWorkbenchChannels` |
| 项目任务 | `RelayRun`、`RelayEvent`、`RelayChatFeed.items`、`RelayTrajectory.build` | `RelayTaskGroupChat`、`RelayRunThread` |

统一的选中状态建议放在 `RelayWorkbenchModel` 或窗口级的 `@SceneStorage`，只记录“当前选的是私聊、群还是任务”和对应 id，不写进 `state.json` 的调度数据。这样升级后旧数据照常可读，回退时也不会多出一份无法解释的会话表。

消息不复制。私聊和群消息继续存在 `workforce` 数据库，任务对话继续由 `RelayEvent` 推导；轨迹继续是只读投影，不新增存储字段。未读、草稿和滚动位置如果要做统一体验，按选择 id 存在视图层，不改变消息表。

## 5. 旧入口怎样跳转

旧入口不删除，先做兼容跳转。用户从任何旧位置进来，都落到统一会话页的对应选择；旧页面保留到用户确认合并完成后再决定是否移除。

| 旧入口 | 新落点 | 说明 |
| --- | --- | --- |
| 侧栏“群聊” | 会话页，选上次的常驻群或任务群 | 没有上次选择时选第一个常驻群 |
| 员工页“私聊”标签 | 会话页，选这位员工的私聊 | 员工页仍保留工作、交付、设置 |
| 项目下的任务行 | 会话页，选这个任务 | 现有 `openThread(run.id)` 可以改为设置会话选择 |
| 任务群里的“在工作台查看” | 工作台 | 保持不变，工作台仍是执行图谱和调度控制 |

`RelayWorkbenchModel.channelID` 和 `taskRunID` 建议先保留为兼容字段，由统一选择器读写；等旧入口全部迁移并验证后，再考虑删除。这样旧代码和旧深链不会在合并当天突然失效。

## 6. 侧栏入口前后对照

外层侧栏只建议改一处：把“群聊”换成“会话”。“员工”继续保留，因为工作、交付和设置还需要它；私聊标签改成跳到会话页。“项目”继续作为文件夹和任务入口，点任务时进入同一个会话页。

| 位置 | 现状 | 建议 |
| --- | --- | --- |
| 外层侧栏 | 群聊、员工分别存在 | 群聊改为会话；员工保留 |
| 群聊页 | 常驻群和任务群 | 并入会话页左栏 |
| 员工页 | 私聊、工作、交付、设置 | 私聊跳到会话页；其余不变 |
| 项目 | 项目下直接列任务 | 保留；任务行进入会话页 |
| 会话页 | 不存在 | 新增统一三栏页 |

不建议同时保留“群聊”和“会话”两个入口。两个入口会让用户不知道哪个是新的，也会让选中状态出现两份。真正要改侧栏时，先由用户确认第 7 节的决定点，再同步修改 `platforms/desktop/AGENTS.md` 的导航规则。

实现后的对照如下。`RelayNav.primary`（`platforms/desktop/Sources/Relay/RelayApp.swift:364`）现在是 Bot、工作台、会话、员工、后台工作、自动化、业务模块、收件箱、知识库，“会话”占了原来“群聊”的位置，其他入口不变。旧的 `.channels` 值仍保留，赋值时在 `WorkbenchShared.swift:25` 转成 `.sessions`，所以侧栏只出现一个会话入口；`platforms/desktop/AGENTS.md:204` 已按这个现状写成规则。

## 7. 待用户确认的决定点

下面三项会改变用户每天看到的入口，必须由用户决定。确认前只保留设计稿和夹具，不修改真实侧栏和导航代码。2026-11-06 用户已确认三项都采用推荐做法，见 ADR-044；下文保留当时的选项，便于回看取舍。

**第一项，外层侧栏是否用“会话”替换“群聊”。** 推荐替换，只改一个入口，员工页继续负责工作、交付和设置。另一种做法是把“员工”也并进会话页，外层只留会话、工作台、后台工作、收件箱和知识库；这样入口更少，但员工的工作和设置需要新的入口。

**第二项，项目任务是否还留在外层“项目”下。** 推荐保留项目文件夹和任务行，任务行直接打开统一会话页，同时在会话页左栏的“项目任务”组里也能找到。另一种做法是外层项目只保留文件夹，任务只在会话页里出现；这样侧栏更短，但从项目直接跳任务会多一步。

**第三项，打开会话页时默认选什么。** 推荐恢复上次选中的会话；没有记录时选第一个常驻群。另一种做法是每次打开都显示空白的选择页，由用户先点左栏；这样不会误入旧对话，但多一次点击。

## 8. 静态设计稿

下面两张是离屏夹具渲染的静态设计稿，浅色和深色各一张，由 `RELAY_RENDER_MERGE_DESIGN=1` 在用户确认之前生成。它们用现有组件拼出目标布局，只用于确认信息层级和入口，不是可点击的原型，也不是真实运行截图。实现后的会话页夹具截图另存在 `docs/reports/assets/2026-11-06-session-merge/`，两者不要混用。

![浅色静态设计稿](../reports/assets/2026-11-06-handoff-plane-and-merge/design/light-session-merge.png)

![深色静态设计稿](../reports/assets/2026-11-06-handoff-plane-and-merge/design/dark-session-merge.png)

图里的左栏是统一会话页自己的三组列表，不是应用最外层侧栏；外层入口的前后对照在第 6 节。中间是任务群的真实内容，右栏是轨迹和成员卡。所有头像、状态条、置顶分工、消息和轨迹都来自隔离夹具，不读取日常数据，也不调用模型。

## 9. 与实现的差距

这一节是 2026-11-06 对照当前代码复核的结果，作为第二期 A 收尾的输入。三栏骨架、左栏三组、数据不迁移和旧入口跳转都已经和设计一致；没对上的地方集中在旧群聊页的功能没搬过来、右栏的两个交互是空的。行号按复核当天的工作区计。

### 9.1 已经一致的部分

下面几项对照过代码，和第 2 到第 6 节一致，第二期 A 收尾时不用再动。

- 三栏布局：左栏 260pt、右栏 320pt，见 `WorkforceUI/WorkbenchSessions.swift:26-35`。
- 左栏私聊、常驻群、项目任务三组，由 `SessionMergeDesignSidebar.swift:34-38` 按 `RelaySessionSelection.sidebar` 列出。
- 项目任务中间栏“群聊 / 过程”切换，群聊用 `RelayTaskGroupChat`，过程用 `RelayRunThread(showsTrajectory: false)`，见 `WorkbenchSessions.swift:116-133`；页面上只有一个轨迹面板。
- 选择只存 `UserDefaults` 的 `workbench.session.selection`（`WorkbenchSessions.swift:11`），恢复规则在 `RelayCore/RelaySessionSelection.swift:53-67`，选择失效时先回退到第一个常驻群。
- 旧入口跳转：`WorkbenchShared.swift:25` 把 `.channels` 转成 `.sessions`，`:72-73` 的 `open(channel:)`、`open(taskGroup:)` 写会话选择。

### 9.2 缺口一：旧群聊页的功能没有搬进会话页

旧群聊页 `RelayWorkbenchChannels` 还在，`WorkbenchShared.swift:89` 也还有它的分支；但 `:25` 会把 `.channels` 立刻改成 `.sessions`，这个页面实际上已经进不去。结果是下面这些功能在界面上消失了，数据本身没丢。

- 新建常驻群：入口按钮在 `WorkforceUI/WorkbenchChannels.swift:69`，表单是 `:229` 的 `RelayChannelForm`。会话页左栏 `SessionMergeDesignSidebar.swift:24-28` 的标题行没有新建按钮。
- 项目群筛选和删除：筛选器在 `WorkbenchChannels.swift:74`，删除在 `:80` 和 `:112` 的 `deleteGroup`。会话页在 `WorkbenchSessions.swift:28` 把 `model.groupFilter` 传给左栏，但页面上没有能改它的控件，筛选永远停在“全部”。
- 常驻群右栏：旧页 `WorkbenchChannels.swift:148-179` 有任务统计、列表与看板切换、任务卡、带组长标记和“私聊”按钮的成员行、关联项目群。会话页选常驻群时右栏只有“这次对话没有任务轨迹”和员工卡（`WorkbenchSessions.swift:156-161`），第 2 节写的“这个群最近的请求”也没有。
- 移交：任务卡上的“移交”按钮在 `WorkbenchChannels.swift:220`，表单是 `:274` 的 `RelayHandoffForm`。会话页没有任何地方能打开它。
- 归档：“归档此群（保留消息，停止新派发）”在 `WorkbenchChannels.swift:176`，会话页没有对应入口。
- 项目群统计：旧任务群右栏 `WorkbenchChannels.swift:139-140` 的 `RelayGroupStatsRow` 在会话页也没有出现。

建议做法是把 `context(_:)`、`taskCard(_:)`、`member(_:lead:)` 和两张表单从 `RelayWorkbenchChannels` 里抽成独立视图，由会话页右栏和左栏标题行复用，不另写一套；全部搬完并验证后，再决定是否删掉旧页面。

### 9.3 缺口二：右栏轨迹的回调是空闭包

`WorkbenchSessions.swift:150-151` 给 `RelayTrajectoryPanel` 传的 `onSelect`、`onSelectRecord`、`onFocusLane` 都是 `{ _ in }`，`:148` 也没有传 `highlightLaneID` 和 `selectedNodeID`。所以在会话页点轨迹节点不会把中间的对话滚到对应那一段，点车道也不会筛选员工。

这和 `platforms/desktop/AGENTS.md:208` 的 R38 规则“点节点把左侧对话滚到对应那一段”不一致。单独打开过程页时是好的，接法在 `RelayRunThread.swift:52-65`：设 `selectedNodeID`、`selectedThreadID`，再递增 `scrollRequest`。会话页需要把这几个状态提到 `RelayWorkbenchSessions`，或给 `RelayRunThread` 和 `RelayTaskGroupChat` 加外部滚动请求，选“群聊”模式时也要能定位。

### 9.4 缺口三：成员卡没有 open 回调，成员没有列全

`WorkbenchSessions.swift:182` 创建 `RelayEmployeeCard` 时没有传 `open`，卡片上“当前任务”的点击落到默认的空闭包（定义在 `RelayTeamView.swift:303`）。旧页 `WorkbenchChannels.swift:143` 传的是 `{ model.taskRunID = $0 }`，点卡片能跳到那位员工正在做的任务；会话页应改成写 `model.selectedSession = .task(runID:)`。

`members(of:)`（`WorkbenchSessions.swift:190-196`）只取 `run.input` 里的规划、执行、测试、复审几个 id，再去 `run.roles` 里查。旧页直接列 `run.roles` 全部成员，所以经改派、移交或候选员工接手加入的人，在旧页能看到，在会话页会漏掉。这一点和纸飞机特效直接相关：接手人不在成员卡里，用户看不到飞机落到了谁身上。应改为按 `run.roles` 列出，必要时再按流水线顺序排序。

### 9.5 AGENTS.md 与代码的出入

`platforms/desktop/AGENTS.md` 这次不改，下面只记录，交给用户决定是否同步。

- `AGENTS.md:202` 写外层侧栏是“新建任务、工作台、会话、员工、后台工作、收件箱”，而 `RelayApp.swift:364` 的 `RelayNav.primary` 还有 Bot、自动化、业务模块、知识库。后几项来自 AGENTS.md 的其他小节，不是这次合并带来的，但这一行的列举已经过时。
- `AGENTS.md:208` 的 R38 节点定位规则，在会话页里没有做到，见 9.3。
- `AGENTS.md:200` 的“团队群聊并入统一会话”说任务群原样保留“分工改派”。中间栏确实保留了，但旧页任务卡上的“移交”入口没有跟过来，见 9.2。

## 10. 参考

导航和页面现状见 `platforms/desktop/AGENTS.md` 的“协作页面并入主窗口”“双层导航”“项目下的任务进入统一会话页”“会话合并”“会话右侧轨迹面板”几节。选择器在 `platforms/desktop/Sources/RelayCore/RelaySessionSelection.swift`，真实会话页在 `platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchSessions.swift`，左栏是 `SessionMergeDesignSidebar.swift`，中间复用 `WorkbenchPeople.swift`、`WorkbenchChannels.swift`、`RelayTeamView.swift`、`RelayRunThread.swift` 和 `RelayTrajectoryPanel.swift`。离屏夹具在 `platforms/desktop/Sources/Relay/RelayFixtureRenderer.swift`，真实页面截图在 [`docs/reports/assets/2026-11-06-session-merge/fixtures/`](/Users/dragonfly/codeproject/Dravion/docs/reports/assets/2026-11-06-session-merge/fixtures/)。

2026-11-06 用户确认采用第 7 节的三项推荐，实施边界和新 ADR 见 [ADR-044](/Users/dragonfly/codeproject/Dravion/docs/decisions.md)。实现没有迁移数据，也没有改调度器和存储；回退办法写在这条 ADR 里。
