# UA：统一「新建智能体」入口、按需建树与子工作区审查合并

## 1. 目标与当前状态

本阶段落实 [R97 统一入口与按需建树需求](../requirements.md#r97-unified-agent-workspace-20261202) 与 [ADR-083](../decisions.md#adr-083)。目标是在保留 Orca 工作区管理、远程执行、Git 与交付链路的前提下，提供单一「新建智能体」入口、先草稿后建树的轻量创建流程，以及子工作区回并父工作区的审查与合并能力。

当前状态：`UA0` 至 `UA4` 核心源码、不变量测试、真实 Git 合并回归、浅深色组件夹具截图、ARM64 签名安装包替换、旧版清理以及新版启动验证均已完成。远程主机跨机实测待后续连接环境后复核。

## 2. 范围与边界

本次计划覆盖五个连贯能力，并明确排除不纳入首期的事项。

纳入范围的内容如下：

- 单一「新建智能体」入口：统一替换侧栏项目加号、工作区上下文新建及命令面板中的分散入口，提供四种代码使用模式，并兼容非 Git 文件夹工作区。
- 会话草稿与按需建树：独立任务与独立子工作区先进入本地会话草稿，首次发送用户消息时再创建分支与 worktree，空白草稿不产生分支、目录或远端记录。
- 统一底层关联：工作区继续作为目录、分支、基准分支与父子谱系的唯一权威，会话仅关联 `worktreeId`，同一工作区可挂接多个会话。
- 完成转「待审查」与子工作区本地合并：智能体完成有效改动后转入 `in-review`，提供基于父工作区基准分支的 diff 审查、显式合并回父工作区、冲突交接与可选清理。
- 可配置自动合并规则：首期针对子工作区回并父工作区提供按项目或工作区显式开启的自动合并门控，外部 GitHub 或 GitLab PR 继续沿用现有流程。

明确不在首期范围内的内容如下：

- 不改写现有 GitHub 或 GitLab PR 的自动合并规则。
- 不引入第二套任务数据库、独立调度引擎或会话侧目录分支存储。
- 不做多机草稿云同步；草稿仅在当前桌面窗口内存在，物化后进入宿主工作区与会话目录，再自然同步给移动端与其它客户端。
- 不自动替用户解决 Git 合并冲突；遇冲突一律保留工作树现场并交由现有冲突处理界面或智能体人工处理。

## 3. 复用来源与现有源码映射

本阶段不引入新的第三方运行时，优先扩展当前仓库中已经验证的 Orca 原生能力。

| 能力模块 | 现有源码位置 | 本阶段复用与扩展方式 |
| --- | --- | --- |
| 侧栏项目加号与新建入口 | `src/renderer/src/components/sidebar/worktree-list/rows/header-create-workspace-target.ts`、`src/renderer/src/components/sidebar/worktree-list/rows/repo-header-project-actions.tsx`、`src/renderer/src/components/sidebar/worktree-list/listing/WorktreeList.tsx` | 改为统一唤起「新建智能体」入口，携带触发上下文（项目、当前工作区、主机） |
| 现有新建弹窗与表单状态 | `src/renderer/src/components/new-workspace/composer/NewWorkspaceComposerModal.tsx`、`src/renderer/src/hooks/useComposerState.ts` | 收敛为统一入口或草稿配置区，复用项目选择、主机选择、分支选择、脚本信任与高级选项 |
| 父子工作区谱系 | `src/renderer/src/components/new-workspace/branch-selection/ComposerParentWorktreePicker.tsx`、`src/shared/worktree/lineage-types.ts` | 复用 `parentWorktreeId`；在「独立子工作区」模式下同时将默认基准分支设为父工作区分支 |
| 待创建态与草稿移交 | `src/renderer/src/lib/workspace/creation/pending-worktree-creation.ts`、`worktree-creation-flow.ts`、`worktree-creation-structured-session.ts` | 在 `pendingWorktreeCreations` 之前或之上增加纯草稿阶段，首条发送时复用原物化与草稿/附件/技能交接链路 |
| 聊天输入区工作区显示与发送通道 | `src/renderer/src/components/native-chat/composer/controls/NativeChatComposerWorkspace.tsx`、`submit/native-chat-structured-composer-transport.ts` | 复用 `pendingCreationId` 展示待建分支与目标工作区，首条发送拦截并触发物化 |
| 已有工作区新建会话 | `src/renderer/src/lib/agent-session/launch/structured-agent-session-launch-intent.ts` | 直接复用 `createStructuredAgentSessionLaunchIntent`，支持同一工作区增加讨论会话或协作者 |
| Git worktree 创建与删除 | `src/main/git/worktrees/creation/worktree-add.ts`、`src/main/git/worktrees/removal/worktree-removal.ts` | 直接复用，不重写 Git worktree 底层命令 |
| Git 差异对比与冲突处理 | `src/main/git/source-control/comparisons/branch-compare.ts`、`branch-diff.ts`、`mutations/git-conflict-operation.ts`、`mutations/commit-changes.ts` | 复用子分支相对父分支的 diff 对比与合并冲突检测/中止能力；在 `mutations/` 下新增子工作区回并父工作区操作 |
| 工作区状态「待审查」 | `src/shared/workspace/status/workspace-status-defaults.ts`、`workspace-statuses.ts` | 复用既有 `in-review` 状态定义与侧栏/看板展示，补充智能体回合结束后的状态流转判定 |
| 文件夹工作区创建 | `src/renderer/src/components/sidebar/workspace-creation/folder/folder-workspace-composer-submit.ts` | 复用非 Git 目录创建路径，确保文件夹项目下模式优雅降级 |

## 4. 核心设计

### 4.1 统一数据权威

工作区是代码目录、Git 分支、基准分支和父子关系的唯一事实源。结构化会话只保存自身 `sessionId`、所属 `worktreeId`、`executionHostId` 及智能体运行选项，不复制目录路径或分支名称。

用户在同一工作区内开启多个智能体会话时，它们共享工作区的文件改动、终端面板与 Git 变更视图。草稿对象仅在首次发送之前存在于渲染进程状态中，不写入宿主工作区数据库，也不占用磁盘目录或 Git 引用。

### 4.2 四种代码使用方式与底层路由

单一「新建智能体」入口把用户的意图直接映射为四种明确行为，避免让用户自己拼装「新建工作区」和「新建聊天」两套概念。

| 用户选择的使用方式 | 适用前提 | 点击后的即时行为 | 底层调用路径 |
| --- | --- | --- | --- |
| 继续当前任务，换个智能体讨论 | 存在当前活动工作区 | 直接在当前工作区打开新结构化会话标签 | 复用 `createStructuredAgentSessionLaunchIntent(activeWorktreeId, agent)` |
| 开始一个独立任务 | 任意已注册项目（Git 或文件夹） | 打开本地草稿会话，可立即写需求并选模型；首次发送时再创建新分支和 worktree（文件夹项目创建文件夹工作区） | 首次发送时调用 `executeWorktreeCreation` 与 `launchStructuredWorktreeSession` |
| 给同一任务增加协作者 | 选择当前或任意已有任务工作区 | 直接把新智能体加入该目标工作区，共享同一目录与分支 | 复用 `createStructuredAgentSessionLaunchIntent(targetWorktreeId, agent)`，并记录工作区协作会话列表 |
| 让协作者独立尝试另一种方案 | 选定父工作区（Git 仓库） | 打开绑定 `parentWorktreeId` 与父分支基准的本地草稿会话；首次发送时创建子 worktree，完成后审查并合并回父工作区 | 首次发送时带 `parentWorktreeId`、`baseBranch=parent.branch` 调用 `executeWorktreeCreation`，完成后进入审查与回并流程 |

默认模式按触发上下文自动预选：在已有工作区内触发时默认选中「继续当前任务」或「增加协作者」，在侧栏项目标题加号触发时默认选中「开始一个独立任务」。用户始终可以在入口面板或草稿头部直接切换模式。

### 4.3 草稿到工作区的状态机与失败保护

本地草稿采用显式状态机，确保零副作用关闭与单飞幂等物化。

1. `draft`（草稿态）：仅存于渲染进程 store，允许编辑模式、目标项目、父工作区、分支名/基准分支、执行主机、智能体、模型和思考档位，以及输入正文、粘贴图片和选择技能。关闭标签或窗口直接丢弃，不留下任何 Git 分支或目录。
2. `materializing`（建树中）：用户首次点击发送后，以 `creationId` 锁定单飞锁并转入既有 `pendingWorktreeCreations` 流程。若涉及 `tavro.yaml` 钩子信任确认，沿用现有 `TavroYamlTrustDialog`；用户取消确认则退回 `draft`，输入内容完整保留。
3. `handed-off`（已移交）：worktree 创建完成并分配真实 `worktreeId` 后，通过既有 `launchStructuredWorktreeSession` 创建结构化会话并立即发出首条消息，随后清理草稿条目并激活正式会话标签。
4. `failed`（建树失败）：Git 错误、分支重名、主机离线或配额拒绝时保留用户输入、附件与所选配置，展示明确错误与「重试」或「回到草稿修改」操作；重试复用原草稿数据，不重复创建已成功但未绑定的孤立工作树。

### 4.4 「待审查」流转、本地合并与自动合并门控

工作区的「待审查」状态由宿主或运行态事件驱动，遵循保守、可解释原则。

当工作区中的结构化智能体会话正常结束一轮回复，同时满足以下条件时，将工作区状态更新为 `in-review`：该工作区当前没有其他处于运行中或排队中的智能体会话；该工作区存在相对基准分支的新提交或未提交改动；当前状态不属于用户已手动标记的 `completed`。若回合报错、被用户中断或未产生任何代码改动，则保持原状态。

对于带有 `parentWorktreeId` 的子工作区，审查面板直接以父工作区当前分支作为对比基准，展示变更文件列表、差异和测试结果，并提供三个显式操作：「审查差异」、「合并回父工作区」和「放弃并清理子工作区」。

宿主侧新增子工作区合并操作（同时通过本机 IPC 与远程主机 RPC 暴露），执行前完成以下确定性前置检查：

- 校验子工作区与父工作区位于同一仓库、同一执行主机，且两者均未处于其他 Git 变更锁或冲突态中。
- 校验子工作区工作树干净（若存在未提交改动，显式提示用户先提交或放弃，不静默丢弃未保存代码）。
- 校验父工作区工作树干净，且当前没有正在运行中的智能体正在修改父工作区文件。
- 按选定策略（默认普通合并或快进合并，支持 squash 选项）在父工作区执行合并；合并成功后刷新双方 Git 状态、记录合并来源提交，并在用户选择或规则允许时清理或归档子工作区。
- 若发生合并冲突，立即保留冲突现场（或按选项安全回滚 `--abort`），把冲突文件列表交由现有冲突处理界面呈现，禁止强行覆盖。

自动合并规则默认关闭，仅在用户于项目或工作区设置中显式开启后生效。子工作区转入 `in-review` 时，宿主按固定顺序评估规则门控：

1. 自动合并开关已开启且作用域匹配当前子工作区。
2. 子工作区与父工作区工作树均干净，且父工作区无运行中智能体。
3. 规则要求测试命令时，由宿主在子工作区真实执行命令并取得退出码 0；命令超时、失败或缺失环境一律视为未通过。
4. 合并预演无冲突（可通过无副作用检查或受锁合并验证）。

全部门控通过才自动执行合并并记录审计结果；任一项未通过则停留在 `in-review`，并在审查卡片上显示未通过的具体原因，等待用户手动处理。

### 4.5 跨平台、远程主机、移动端与文件夹工作区边界

- 跨平台与 WSL：所有 worktree 创建、分支对比、合并与冲突检测继续经过 `src/main/git/command-runner/` 的统一执行器与 WSL 路由，不在渲染层或新模块中直接调用裸 `git` 进程。
- 远程主机：草稿保存显式 `executionHostId`；物化建树、状态转 `in-review`、子工作区差异对比与本地合并都在所属执行主机上执行，绝不回退到本机。旧版配对远程服务器缺少子工作区合并 RPC 时，前端明确提示需升级远程主机并禁用该按钮。
- 移动端：本地未发送草稿只保存在桌面窗口，不污染宿主工作区列表；首条发送建树成功后，正式工作区与会话自动通过既有同步协议在移动端可见。
- 文件夹工作区：无 `.git` 仓库的项目只开放「当前工作区新会话」、「新建文件夹工作区」与「加入已有工作区」，明确隐藏或禁用依赖 Git 分支与合并的选项。

## 5. 分阶段实施计划

每个阶段独立可验证、可回滚，按顺序推进，前一阶段退出条件未达标前不进入下一阶段。

### UA0：统一状态模型与草稿态抽象

建立草稿会话与代码使用模式的共享类型、状态机与不变式，不改动现有界面入口。

- 在 `src/shared/workspace/creation/` 与 `src/renderer/src/store/` 中定义 `AgentLaunchCodeMode`（`current-workspace`、`new-independent-task`、`join-workspace`、`new-child-workspace`）和 `DraftAgentSession` 状态模型及单飞物化约束。
- 明确子工作区创建参数在 `CreateWorktreeArgs` 与 `WorktreeCreationRequest` 中的基准分支语义：当以「独立子工作区」模式创建时，默认绑定 `parentWorktreeId` 与父分支的 `baseBranch` / `compareBaseRef`。
- 补充共享校验纯函数：文件夹工作区模式过滤、跨主机父子关系校验、单飞物化状态转移不变量。
- 退出条件：新增状态转移与跨主机/文件夹过滤纯逻辑通过 Vitest 单测（每进程不超过 60 秒）；`pnpm tc:web` 与改动文件 `oxlint` 通过；现有创建流程行为零回归。

### UA1：统一「新建智能体」入口与四模式路由

统一侧栏与命令入口，先接通四种模式的入口选择与路由，让用户在同一个入口完成全部新建场景。

- 新增统一的「新建智能体」面板或弹窗组件，替换侧栏项目标题加号（`header-create-workspace-target.ts`、`repo-header-project-actions.tsx`）、工作区列表及快捷新建入口的旧调用点。
- 实现四种代码使用方式卡片及上下文自动预选，并集成智能体、模型、目标项目、目标工作区/父工作区选择；原有分支、远程主机、稀疏检出和工作项关联收敛进「高级选项」折叠区，不丢既有能力。
- 接通两种复用现有工作区的模式（继续当前任务、给同一任务增加协作者），直接调用 `createStructuredAgentSessionLaunchIntent` 并在侧栏与工作区标签中清晰呈现同工作区多会话。
- 退出条件：组件夹具截图（`pnpm fixtures:shot`）覆盖浅深色主题、Git 项目、文件夹项目、远程主机与窄侧栏下的统一入口；从同一入口实测四种模式的选择切换与前两种模式的真实会话创建。

### UA2：独立任务与独立子工作区首条发送按需建树

落实 T3 式轻量草稿体验，彻底消除空白草稿产生的孤立分支和目录。

- 在聊天工作台挂载 `draft` 状态的草稿会话视图，复用 `NativeChatComposerWorkspace`、`pendingCreationId` 草稿存储与附件暂存，用户进入后即可直接写需求、粘贴图片、切换模型与思考档位，并在底部确认即将创建的分支或父工作区。
- 拦截草稿态首条发送：触发单飞物化，调用既有 `executeWorktreeCreation` 创建独立工作区或子工作区，保留脚本信任弹窗与失败回退；建树完成后无缝移交到 `launchStructuredWorktreeSession` 并发出首条消息。
- 确保关闭未发送草稿不触发任何 Git 命令、目录创建或远程主机写入；确保重复按回车或连点发送不会建出两个 worktree。
- 退出条件：通过单测验证草稿关闭零副作用、单飞并发防重、建树失败保留正文与附件；通过隐藏窗口 Electron 实测完整链路（打开草稿并关闭确认无残余分支，再重新打开并发送首条消息，确认自动建树并收到回复），留存 CDP 截图与 Git 工作树前后清单证据。

### UA3：完成转「待审查」与子工作区本地审查和显式合并

打通子工作区方案完成后的审查与回并父工作区主流程。

- 在结构化会话回合结束观察点接入工作区状态流转逻辑：满足「回合正常结束 + 存在变更 + 无其他运行中智能体 + 未手动标为已完成」时自动转为 `in-review`（待审查）。
- 在 `src/main/git/source-control/mutations/` 新增子工作区回并父工作区的 Git 操作（含前置脏树检查、普通/快进/squash 策略、冲突检测与安全回滚），并接入本机 IPC 与远程主机 RPC（含旧版远端主机能力降级提示）。
- 在子工作区审查区提供相对父工作区基准分支的 diff 入口、「合并回父工作区」显式操作与「合并后清理/归档子工作区」选项；遇冲突时交接给现有冲突处理界面。
- 退出条件：使用真实临时 Git 仓库单测覆盖快进合并、三方合并、脏树拒绝、合并冲突保护与冲突中止；通过隐藏窗口验证子工作区自动进入「待审查」、查看 diff 及显式合并回父工作区的完整界面与证据。

### UA4：可配置自动合并规则与全场景收尾验收

为需要自动化流转的项目补齐显式配置的自动合并规则，并完成跨平台、远程与多端边界收尾。

- 在项目或工作区设置中增加「子工作区自动合并规则」配置项（默认关闭），支持配置启用范围、合并策略、是否要求测试命令通过及合并后是否归档子工作区。
- 在宿主侧实现确定性门控执行器：仅在子工作区转入 `in-review` 且全部门控条件通过时自动合并；测试失败、父工作区脏改、父工作区有活跃智能体或存在冲突时停留在 `in-review` 并记录可读阻塞原因。
- 完成整套端到端回归：非 Git 文件夹工作区、远程主机能力探测、Windows/WSL 路径规则核查、与外部 PR 流程互不干扰核查，以及增量门禁 `pnpm check:changed` 与生产构建验证。
- 退出条件：自动合并门控单测覆盖全部放行与阻塞分支；隐藏窗口验收并产出一套完整的阶段交付报告与 `docs/reports/assets/` 截图证据。

## 6. 主要风险与对策

- **草稿态与现有 `pendingWorktreeCreations` 状态耦合导致焦点或附件丢失。** 对策：草稿阶段复用现有的 `pendingCreationChatDraftScopeKey` 和附件暂存机制，仅在首条发送时把草稿升级为运行中的创建任务，避免引入第二套输入框组件。
- **子工作区合并回父工作区时，父工作区正被用户或另一名智能体编辑导致工作树冲突或丢改动。** 对策：合并前置检查强制要求父工作区工作树干净且无运行中智能体，并复用 `git-worktree-mutation-state.ts` 变更锁序列化写操作。
- **自动转为「待审查」在多会话并行或用户手动管理看板时显得突兀。** 对策：严格限定仅当同工作区所有智能体均空闲且有实际改动时触发，绝不覆盖用户手动设置的 `completed` 状态。
- **远程主机版本不一致导致新 RPC 不可用。** 对策：将子工作区合并能力纳入主机能力声明，旧版配对主机前端显式展示不支持提示并隐藏自动合并开关，不静默回退到本机。

## 7. 待用户确认事项

在开始 `UA0` 编码前，以下两项默认约定若无异议即直接按此实施：

1. **草稿自动命名策略**：独立任务或子工作区在草稿态尚未填写分支名时，首次发送默认根据首条用户消息或现有命名生成器自动生成工作区名与分支名，用户也可在发送前手动修改。
2. **「新建智能体」入口形态**：点击侧栏项目加号后默认直接打开带顶部轻量化模式切换条的会话草稿（省去二次弹窗），而高级分支、工作项关联和稀疏检出折叠在头部设置弹层中；若你更偏好先弹一个紧凑模式选择弹窗再进会话，请在确认时告知。

## 8. 完成记录

- 2026-12-02（规划）：基于分支 `desktop/scheduler-visuals`（HEAD `c276d0b22a8afa28490083d9a300300216298abc`）完成现有源码盘点、需求登记（`docs/requirements.md`）、架构决策（`docs/decisions.md` 中的 `ADR-083`）与 `UA0`–`UA4` 分阶段计划编写。规划报告见 [2026-12-02-unified-agent-workspace-plan.md](../reports/2026-12-02-unified-agent-workspace-plan.md)。
- 2026-12-02（实施）：完成 `UA0` 至 `UA4` 全部源码实现与验证。
  - `UA0`：新增 `src/shared/workspace/creation/agent-launch-code-mode.ts` 及 5 项不变量测试（`agent-launch-code-mode.test.ts`），覆盖文件夹项目过滤、触发默认模式、跨主机/跨仓库父级校验、单飞物化状态机、空草稿零副作用关闭和分支名安全清洗；扩展 `PendingWorktreeCreation` 支持 `status: 'draft'`、`codeMode` 与 `targetWorktreeId`。
  - `UA1` 与 `UA2`：新增 `src/renderer/src/lib/workspace/creation/draft-agent-session-flow.ts`、`draft-agent-session-submit.ts`、`src/renderer/src/components/worktree-creation/DraftAgentLaunchBar.tsx`、`draft-agent-mode-meta.ts` 及组件夹具 `DraftAgentLaunchBar.fixture.tsx`；扩展 `PendingNativeChatCreation.tsx`、`WorktreeCreationTabStrip.tsx`、`WorktreeSetupSteps.tsx` 与 `PendingWorktreeRow.tsx`，并将侧栏项目加号（`header-create-workspace-target.ts`、`repo-header-project-actions.tsx`）和工作区右键新建子工作区（`use-worktree-context-menu-commands.ts`）统一路由到「新建智能体」草稿入口。
  - `UA3` 与 `UA4`：新增 `src/shared/workspace/review/child-worktree-merge-types.ts`（2 组 2 项规则测试覆盖 `shouldTransitionWorkspaceToInReview` 与 `evaluateChildWorktreeAutoMergeGate`）、`src/main/git/source-control/mutations/child-worktree-merge.ts`（4 项真实临时 Git 仓库与真实 worktree 回归测试覆盖快进、压缩、脏树拒绝、自动回滚与冲突保留）、本机 IPC（`filesystem-git-commit-handlers.ts`）、Preload 桥接（`git-operation-api.ts`、`git-child-merge-bridge.ts`、`git-bridge.ts`）、Web 端不支持降级（`web-git-child-merge-api.ts`）、运行时路由客户端（`child-worktree-merge-client.ts`）、规则存储（`child-worktree-auto-merge-settings.ts`）、完成转待审查与自动合并观察器（`workspace-in-review-observer.ts`，挂入 `store-observer-installers.ts`），以及源码控制面板子工作区审查条（`ChildWorktreeMergeBanner.tsx`、`ChildWorktreeMergeBanner.fixture.tsx`，挂入 `panel-ready.tsx`）。
  - 验证回执：3 个测试文件共 11 项单测与真实 Git 测试全部通过（耗时 1.05 秒）；全部 34 个新增与改动文件 `oxfmt` 与 `oxlint` 0 错误；`pnpm tc:web` 通过（退出码 0）；`pnpm tc:node` 仅报 `src/main/updater/` 的 3 处既存错误，本轮主进程与预加载文件 0 错误；2 个组件夹具生成 10 张浅深色截图并保存在 `docs/reports/assets/2026-12-02-unified-agent-workspace-impl/`；`pnpm run build:electron-vite` 全量构建通过（主进程 7.58 秒、Preload 39 毫秒且通过沙箱校验、渲染层 14.96 秒共 446 个 chunk）。
  - 打包与安装（2026-12-02 16:29）：完成 `pnpm run build:desktop:assets` 与固定开发证书（Team `GLW4LC32UW`）ARM64 签名打包，版本 `1.4.214-local.1796199996460.c276d0b22a8a`，ASAR SHA-256 `3273ea6cb45d9dd23e28b7e3089cd38fd9e577128791193fb902599fc3cbc7c3`，通过 `codesign --verify --deep --strict` 校验并核对包内包含 `git:mergeChildWorktree`。正常退出旧版后原子替换 `/Applications/Tavro.app`，旧版 `1.4.214-local.1796199488713.c276d0b22a8a` 移入废纸篓，临时 `dist/mac-arm64/Tavro.app` 已清理，新版已启动运行（主进程 PID `35800`）。回执见 [installation.json](../reports/assets/2026-12-02-unified-agent-workspace-impl/installation.json)，交付报告见 [2026-12-02-unified-agent-workspace-impl.md](../reports/2026-12-02-unified-agent-workspace-impl.md)。
