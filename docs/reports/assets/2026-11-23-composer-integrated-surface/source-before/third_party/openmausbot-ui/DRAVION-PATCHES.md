# Dravion 对 OpenMausBot 前端的适配

2026-11-23 ModelPicker 在输入框内挂载 Dravion 自有 ComposerEffortControl 与 ComposerContextUsage：等级使用所选目录的原生档位，原 dispatch 与模型完整目录继续复用；上下文按会话、模型、连接和供应商匹配，只显示客户端报告。WireTask.context 与 store.Task 传递最近测量，独立于分页历史的累计费用。滑条、圆环、定位和无障碍操作由现有 React／CSS／Lucide 完成，未引入新依赖，见模型控件交付报告。

2026-11-23 的聊天刻度导航由 Dravion 自有 MessageNavigation 提供，ChatView／GroupView 挂载同一组件。原 useTranscriptViewport 与 focusMessage 负责窗口化历史定位，loadThroughMessage 对已有历史分页返回找到结果，拒绝重复游标，并接受可选的取消信号以在导航卸载时停止分页。WireTask／Bot／Group、任务更新与群聊回执传递 bookmarkMessageIds，旧数据默认空数组。书签随 thread UI 偏好保存，群聊串行保存并捕获操作线程，快照保留待确认结果。原消息、调度和存储权威继续复用。来源为用户截图及本仓库已导入的 OpenMausBot，详见消息导航报告。

2026-11-23 按用户的 Codex 截图移除 Sidebar 顶部重复的知识库快捷入口；知识库仍由 Dravion 自有竖栏及账号菜单打开。图标栏右侧细分隔线由 apps/desktop-client 的既有主题变量绘制，不改变列宽、知识数据或导航状态，未新增第三方依赖。

2026-11-22 的队列响应修复让 ComposerQueuedMessages 显示原 wire 中的 why，store.tsx 与控件统一使用 BotQueuedMessages 类型。原删除、编辑和停止后继续的入口保持，等待原因按纯文本显示。手动来源与员工排班、模型时段及调用保护由 Dravion 自有工作区宿主处理；没有迁入上游执行器或增加模型重试。

2026-11-22 的模型目录修复由 Dravion 自有 SourceModelMenu 按展开的供应商触发接口发现。wire 增加安全的目录状态、接口计数与配置模型来源；Pi 当前供应商可查询目录而不改成显式绑定。ModelPicker 沿用原保存流程，仅在刷新错误前加上来源名称。HTTP、CCS 只读凭据、分页、缓存、模型与等级校验均位于原 Dravion 宿主，原始许可和来源保持不变；这条修订此前非 Codex 只重读本地目录的行为。

2026-11-21 的原生思考等级修复由 ModelPicker 接入 Dravion 自有的小浮层，ChatView 的输入框显式使用 contained 布局；模型按钮与等级按钮并列，完整来源菜单仍共用原 modelSelection 保存流程。保留忙碌时修改后续调用与换 AI 入口，刷新按当前供应商读取原生等级，非 Codex 仅重读本地目录。滑条、恢复默认、未知值和刷新错误位于 apps/desktop-client；保留原来源与许可，未复制 Codex 私有界面。

2026-11-21 的翻译简化保留 Composer 原发送与失败恢复管线，移除 `onApply` 手动预览接线及 `rememberTranslatedDraft` 专用辅助。ChatView／GroupView 不再传入页面装载时间门槛，完成的回复由 Dravion 扩展自动翻译；原文切换、草稿与附件保持原管线。首次点击启用、固定中英方向、当前对话账号解析及旧设置迁移全部位于 `apps/desktop-client`，没有导入 Muyu 私有源码。

2026-11-20 的 Claude 参考界面继续复用原主题和账号菜单。默认 midnight／daylight 的表面与文字变量改为炭灰／暖纸层次，浅色用户消息取消已过时的反色局部变量。SidebarProfileMenu 的紧凑行显示原会话身份与工作区，SidebarPopoverMenu 增加可选身份头部；原焦点、键盘、菜单与通知保留。composer-simple 的调用／发送控件采用统一交互变量，避免员工身份色把发送按钮重新变蓝。自有页样式和右侧桌面组件入口位于 apps/desktop-client；原始清单、许可和来源未覆盖。

2026-11-20 的自动双向翻译沿用 Composer.tsx 原发送与失败草稿恢复管线。ComposerTranslation 通过有界提交接口在翻译成功后继续一次发送；等待期间重复提交不新建消息，草稿或会话变更使旧回调失效。实际请求带 translationID，输入框保留用户原文；工具、附件和线程引用仍从同一草稿序列化。翻译开关、执行、缓存和失败处理全部位于 Dravion 扩展，未复制 Muyu 私有代码。

2026-11-20 生图区底部输入框直接复用 `MentionTextarea` 与 `SidebarPopoverMenu`。后者为独立多选增加可选 `checkRole: "checkbox"`，生成 `menuitemcheckbox`；未指定时保持原有单选角色。多账号选择使用此能力，沿用菜单定位、键盘和关闭行为，原有模型等单选菜单不变。

2026-11-20 的生图区改版在 `store.tsx` 的现有 `activeView` 增加 `image-studio` 与 `showImageStudio`，沿用页面切换及聊天面板关闭逻辑。`App.tsx` 在主内容区挂载 Dravion 的 `ImageStudioWorkspace`，切页隐藏以保留本窗口草稿，生图列表的轮询随可见性暂停。原来的功能弹窗挂载移除；生成、额度、下载和账号业务继续由 Dravion 原宿主管理。布局、筛选和提示词复用留在 `apps/desktop-client/renderer`，原始许可和来源清单保留。

2026-11-20 的账号入口归并使 SidebarFooter、SidebarSimpleRail 和 Sidebar 的手机入口统一挂载 DravionSidebarFooter。SidebarProfileMenu 通过可选 managementItems 与 accountTitle 接收原工作空间功能，保留头像、帮助、设置、更新及焦点行为；移除独立连接卡、版本按钮和横杠入口。来源与许可保持，四文件当前摘要登记在 patch-manifest.json。

2026-11-20 按用户要求统一选中态与按钮为 Claude 风格暖色。交互变量放在 `apps/desktop-client/renderer/interaction-palette.css`，本目录只更新色卡的中英文说明，避免继续宣称钢蓝／藏蓝按钮。复用既有 skin 状态、主题预览与控件；没有导入 Claude 私有代码。

2026-11-20 的项目工作空间接线在 Sidebar 的项目分类提供“新建项目”，Composer 仅为 project 实体挂载 Dravion 的目录控件。项目创建、目录保存与会话归属由 apps/desktop-client 中的原宿主负责；普通聊天与上游 PlaceChip 的电脑选择保持原义。原始 LICENSE、NOTICE 和 source-manifest.json 保留。

2026-11-20 的主题入口修复复用 `ThemeRow`、`SkinPicker` 和 `skins.ts`。`ThemeRow` 补充方向键、Home／End 和单一 Tab 停靠点，并导出订阅实际主题的 Hook；`SkinPicker` 据此在“跟随系统”时同步更新选中色卡，避免只订阅固定的 system 字符串而漏掉系统深浅色变化。`en.json` 登记主题名称键，`zh.json` 补齐中文名称与配色说明。Dravion 的外观页面和侧栏入口放在 `apps/desktop-client`，两套入口共用原存储；没有新增主题引擎。详见 `docs/reports/2026-11-20-theme-permission-colors.md`。

2026-11-20 按用户要求清理未引用源码。删除十个顶层独立预览入口（`src/*preview*.tsx`），共 1,265 行；这些页面没有产品、测试或构建入口引用。`App.tsx` 同时移除未使用的欢迎页、引导、时区同步和通话宿主导入，原有可达功能保持。原始源码清单不重写，`patch-manifest.json` 增加 `removedFiles` 并保存原始摘要；删除依据及验证见 `docs/reports/2026-11-20-workspace-cleanup.md`。

2026-11-20 的模型选择可用性修复给 `ModelPicker.tsx` 中完整来源菜单单独设置 680 像素高度预算，继续由 `pickerPlacement` 限制到窗口内。`model-menu-keys.ts` 从实际搜索框读取回车条件，`bot-panel/BackupAis.tsx` 同步移除重复的 query 参数；保留原上下键、选择与关闭行为。滚动列表、选中反馈、ResizeObserver 和 Escape 清搜索放在 Dravion 自有 `SourceModelMenu`，没有复制选择器或权限路径。旧版复现、DOM 回归与真实 Electron 窗口证据见 `docs/reports/2026-11-20-model-picker-usability.md`。

2026-11-20 的参考界面调整在 `Composer.tsx` 接入 Dravion 的紧凑文件汇总，队列行复用原菜单与宿主取消、停止路径；`Sidebar.tsx` 和 `SidebarFooter.tsx` 的桌面简单模式接入 Dravion 连接状态卡与版本菜单，收起重复功能行。`SidebarProfileMenu.tsx` 增加可选的用户名与工作区说明，保留原账号菜单、头像和通知。状态投影与布局留在 `apps/desktop-client`，只参考 Muyu 的可见布局，不复制其私有代码、素材或账号数据。验证与原生分析边界见 `docs/reports/2026-11-20-codex-composer-reference.md`。

2026-11-20 在 `Composer.tsx` 的既有任务模式挂载长程推进方式与分钟预算，控件实现留在 Dravion `chat-tools.tsx`。选择写入同一原始草稿，不另存第二份模式；任务选项在独立可换行区域显示，保留原输入区纵向布局、官方默认头像、发送与草稿语义。`Sidebar.tsx` 让只有一项任务的项目也可以展开，避免首次派单后无法找到任务；普通聊天原规则保持。长程计划及下载复用 Dravion 工作资料面板。验证与支持边界见 `docs/reports/2026-11-20-long-task-batches.md`。

2026-11-19 的员工工作台在 `src/components/Sidebar.tsx` 的次要说明行挂载 Dravion 自有 `EmployeeActivity`，显示真实调用状态和公开进展，点击状态打开工作与账号额度；原头像与整行选择继续打开聊天。共享快照、交接选择与确认、账号绑定和额度投影均在 `apps/desktop-client`，没有导入第二套任务或账号服务。会话顶部按钮随容器宽度换行，保留原导航与详情入口。实现与隔离验收见 `docs/reports/2026-11-19-employee-workbench.md`。

2026-11-19 的新工作区任务流水线在现有 Composer 的派任务模式内增加“隔离工作树”复选框，控件实现位于 `apps/desktop-client/renderer/chat-tools.tsx`。选择结果写入同一份草稿的显式声明，沿用草稿恢复、发送与 HTTP 入口；宿主只从用户正文冻结授权，不由模型或附件决定。未增加项目管理页。隔离 Git、Swift 系统宿主、浅深色真实浏览器验收见 `docs/reports/2026-11-18-workspace-task-pipeline.md`。

2026-11-17 的执行过程顺序修复让 `src/lib/activity-runs.ts` 仅折叠同一轮连续成功工具，公开进度、失败和其他轮次均保持原位置，折叠 key 使用段首身份。`src/state/store.tsx` 让群聊沿宿主确认的消息父链恢复顺序并保留未确认发送；服务端重新出现的同 ID 消息可覆盖旧候选正文，迟到的 POST 回执仍不能覆盖新消息。复用既有 `visibleMessages` 与消息 reducer，没有新增排序时间戳或第二份聊天状态。回放、上游状态回归与签名 App 验收见 `docs/reports/2026-11-17-progress-order-and-browser-pause.md`，当前摘要单独记入 `patch-manifest.json`。

2026-11-15 的员工多会话入口复用原 `filterTasks`、`orderedThreadList`、相对时间与 Store 的新建／切换动作，界面位于 `apps/desktop-client/renderer/EmployeeConversations.tsx`。`ChatView.tsx` 只增加页面容器，打开时左侧显示会话列表，右侧保留同一个聊天、历史分页与输入框，切换后列表不关闭。`Sidebar.tsx` 与 `SidebarTiles.tsx` 通过既有 `openBot` 保留员工上次选中的会话；`store.tsx` 移除隐藏会话树时在首次加载强制回主会话的 effect，使宿主恢复的选择保持有效。消息、草稿、调用和线程身份沿用原路径，没有第二份业务存储。回归及隔离窗口证据见 `docs/reports/2026-11-16-employee-conversations.md`。

2026-11-14 的员工选择修复将 `Sidebar.tsx` 员工行的头像恢复为整行聊天入口的一部分，移除单独打开详情的按钮和事件。鼠标点击、Enter 和空格统一走既有聊天选择；顶部聊天标题、菜单和私人 Bot 的明确详情入口继续保留。复用原头像、工作状态与导航，不增加详情状态。验证见 `docs/reports/2026-11-14-workbuddy-session-and-employee-selection.md`。

2026-11-19 的输入框窗口内布局续修让 `ChatView.tsx`、`GroupView.tsx` 的输入区参加纵向 flex 布局，历史记录单独滚动，移除悬浮输入区所需的整块底部占位。高度测量仍用于跟随末尾、跳转按钮及页面预览。Dravion 自有终端组件观察聊天区、标题及输入区尺寸，以实际剩余高度限制终端，窗口缩放、多行草稿和会话侧栏共用这条约束。没有改变消息、草稿或发送路径；原生窗口与正式包证据见 `docs/reports/2026-11-19-chat-composer-viewport.md`。

本目录来自 OpenMausBot 0.1.151，提交 f9c25dd2400c62e7e322c894cef32b5203096cbf，初次导入于 2026-11-10。source-manifest.json 保存原始 2190 个文件的 SHA-256，不能用修改后的摘要覆盖；patch-manifest.json 单独记录当前变更。

2026-11-13 的学习回执优化在 `ChatMarkdown.tsx` 挂接 Dravion 的回执解析与知识卡组件。只拆分宿主已有的严格尾部回执格式，回答正文、原消息及复制内容保持原样；保存状态由本机知识库核对，点击才读取实际正文。样式、接口和错误处理位于 Dravion 自有目录，不向上游导入第二套知识存储或执行器。

2026-11-13 的实际读图预览在 `shared/wire-tool.ts` 保留可选的图片 metadata 与失败原因，`src/state/store.tsx` 将这些字段合并到原工具消息，`src/components/ToolActivity.tsx` 在展开后挂载 Dravion 的 `ToolImages`。组件复用原 `MarkdownImagePreview` 与放大弹窗；读取接口只接受会话、工具消息、图片序号和指纹，不向界面传入私有快照路径。旧记录未保存当时图片时明确提示无法还原，读图不进入生成物列表。实现、schema、权限与回归在 apps/desktop-client，三个文件的原始与当前摘要分别保留。

2026-11-13 的本轮文件变更展示在 `shared/wire.ts` 和 `src/state/store.tsx` 保留可选的 `fileChanges` 与原生消息身份，`ChatView.tsx`、`GroupView.tsx` 挂载 Dravion 的变更卡片，`activity-runs.ts` 不把带文件证据的回复折叠进过程说明。文件列表、增删行数及右侧差异面板位于 Dravion 自有目录，点击后读取该消息关联的冻结快照；不从模型正文猜测修改，不增加模型调用，也不修改上游原始清单。完成记录见 `docs/reports/2026-11-13-turn-file-changes.md`。

同日按参考图校准配色时，`CodeBlock.tsx` 将原有 Shiki 与语法加载过程提取为 `getCodeHighlighter`，供原代码块与 Dravion 差异区共用。原聊天代码块的主题、缓存及输出保持既有路径；差异区通过命名主题单独设色，避免影响其他代码块。

2026-11-13 的消息操作修复将 `MessageActions.tsx` 的菜单通过 React portal 放到文档顶层，复用原 `pickerPlacement` 计算视口内位置，保留触屏、忙碌状态、方向键与焦点恢复；菜单内的 Escape 先关闭当前菜单，中文组词不触发关闭。共享位置算法同时约束屏幕外按钮的上下坐标，避免缩小窗口或滚动后菜单越界。`config-status.ts` 增加宿主的历史编辑能力声明，`message-menu.tsx` 和 `ChatView.tsx` 据此禁用编辑菜单及快捷键并显示原因；相同原文的失败重试仍走原路径。置顶和回复引用由 Dravion 宿主持久化，不在上游组件中新建消息存储。DOM 回归及隔离窗口证据见 [本轮报告](../../docs/reports/2026-11-13-bot-protocol-message-actions.md)。

2026-11-13 的公开过程呈现在 `shared/wire.ts` 与 `src/state/store.tsx` 增加可选的 `publicProgress` 标记，`ChatView.tsx` 和 `GroupView.tsx` 挂载 Dravion 的 `PublicProgressRow`，`activity-runs.ts` 保留这些独立过程行。`ToolActivity.tsx` 只在真实 live 且未结束的工具标题上复用 `ShimmerLabel`。过程与最终回复的区分由 Dravion 宿主投影负责，未导入额外聊天、推理或动效框架；原始许可保留。

同轮打包验收发现 SSE 与会话切换响应的先后顺序会让其他会话的文件列表覆盖当前列表。`wire.ts` 为 Bot 和群声明可选的会话文件字段，具体条目继续由 Dravion 的共享 schema 校验；`store.tsx` 与 `room-frames.ts` 在既有会话更新边界保留正确归属，完整切换响应同时替换会话和文件。迟到的背景会话通知不能触发旧文件自动预览，也不能让已经观察过的版本丢失。

2026-11-12 的 R92 修订前述圆角方案：`SidebarTiles.tsx` 保留头像和名字，外磁贴透明，圆形悬浮及选中层由 Dravion 的 `sidebar-workspace.css` 提供。`Sidebar.tsx` 接入“员工／项目群聊”二级页签，分类和深链归属集中在新增 `src/lib/sidebar-workspace.ts`；切分类不变更当前会话或清空草稿，员工行保持 16px 圆角。`GroupView.tsx` 只挂载 Dravion 的项目协作状态与停止控件，业务仍在原宿主队列。没有复制上游执行器、创建新的消息存储或改变其他会话的完成语义。

2026-11-12 的首页圆角调整经并排对比后明确选择第二种圆形高亮，与 R92 一致。`styles.css` 只保留员工行的悬浮、选中底色及其状态点外圈变量，移除旧 22px 磁贴和重复的圆角、过渡规则；员工 16px 圆角、170ms 过渡与减少动态效果统一由 Dravion 的 `sidebar-workspace.css` 管理。Bot 的圆形背景和状态点外圈共用 `--tile`，名字不包进高亮。移除 `SidebarRowMarkers.tsx` 中不再使用的 `rowSurface`，并更新原有简单模式用例中的两处样式断言；保留现有导航、头像和会话行为。

2026-11-12 的项目卡片交互修复让 `Sidebar.tsx` 的 `GroupListItem` 主体与箭头共用原有展开状态，点击图标、名称或空白区域时切换一次，并保留当前项目任务。选中效果不覆盖这次主动收起；右键菜单、新建按钮和子任务保持独立，私聊与图标栏继续只选择会话。卡片补充原生按钮类型及 `aria-expanded`，验证复用 Dravion 的侧栏 DOM 测试与隔离 Electron smoke。

2026-11-21 的会话侧栏调整让 `ChatView.tsx` 的右上角只保留 Dravion 统一入口，移除独立电脑按钮；`ChatView.tsx` 与 `GroupView.tsx` 删除底部终端挂点。原文件、终端、浏览器及会话工具由 Dravion 自有面板承载，复用上游宽度拖动 Hook 和 ChromeRow；`Composer.tsx` 将现有翻译组件移到权限控件旁，沿用原草稿和发送门控。未复制 Muyu 私有代码，原许可保留；三份修改文件的摘要已更新到 patch-manifest.json。

2026-11-23 的输入框调整在 `Composer.tsx` 顶部挂载 Dravion 的 `ComposerWorkspaceToolbar`，将已有翻译入口移至工作文件夹旁，权限、模型和发送仍使用原输入框控件。目录绑定、运行中保护和翻译 API 配置位于 Dravion 自有宿主与渲染器；未新增上游业务状态。当前文件摘要已更新，原摘要与许可保留，验收见[本轮报告](../../docs/reports/2026-11-23-translation-network-composer.md)。

同轮将 `ChatView.tsx` 和 `RoomHeader.tsx` 的会话侧栏入口移到 Dravion 常驻面板层。全窗口始终只有一个固定开关，展开、收起或切换文件与工作流页面时不移动、不替换图标；上游不保留重复按钮。两份文件摘要同步更新，面板状态与键盘行为仍复用原 Dravion 实现。

原版 src、shared、public 和必要的纯函数依赖保留。server、完整 Electron 主进程、enterprise、用户数据、密钥、数据库、依赖目录与 Git 元数据未导入。package.json 是 Dravion 的前端依赖清单，原 package.json 保存在 upstream-package.json。

修改均已在文件顶部标注。App.tsx 和 Sidebar.tsx 加入 Dravion 功能面板及入口；browser/ChromeRow.tsx 接入 Dravion 浏览器的用户操作与 Agent 控制状态；styles.css 将 Dravion 页面加入 Tailwind 扫描范围。

2026-11-11 的 R83 信息架构调整只把私人助手设置插入现有头像详情，并把侧栏个人收件箱快捷行替换为知识库快捷行。主侧栏的助手磁贴新增独立头像按钮，头像打开详情，名称和其余磁贴区域继续进入聊天。员工、项目、任务、工作流、自动化、回执和浏览器数据没有迁入上游；设置仍由 Dravion host 的现有命令处理。助手页面退出 Dravion 功能弹层，工作流和自动化在 Dravion 自有渲染器内合并，浏览器继续由主界面与会话工具打开右侧面板。

2026-11-11 的 Mac 功能续作在 ChatView.tsx、GroupView.tsx 和 RoomHeader.tsx 增加终端挂点与会话浏览器按钮。终端、多标签进程与额度、刘海、听写适配位于 apps/desktop-client 和既有 RelayDesktop，共用原组件的页面、头像及主题。浏览器权限仍由 Dravion 的会话作用域、只读策略和人工接管控制，不导入上游执行器。

shared/wire.ts、state/store.tsx 和 state/bot-patch-queue.ts 增加可空的 brandAvatar 偏好；Avatar.tsx、avatar-editing.tsx、BotProfileAvatarCard.tsx、bot-panel/AvatarEditorCard.tsx 将品牌选择器接入原有头像组件和更新队列。自定义造型、上传头像与原编辑器继续保留。品牌素材及 Dravion 助手组件在本仓 assets/brand 与 apps/desktop-client，不作为上游原作。

2026-11-19 的个人版头像更新沿用上述偏好。SidebarTiles.tsx 允许主入口的经典球球在待机时播放原版表情；窗口失焦、减弱动态与离屏仍由 Dravion 组件统一暂停。其余员工仍按真实工作和切换事件播放动作。十二个内置保存编号对应的新动物画稿及经典球球引擎位于 Dravion 自有组件与独立来源目录。

2026-11-11 的头像续作复用现有 mascotMotion 事件，在 state/store.tsx 增加开始时间；Sidebar.tsx、SidebarTiles.tsx、PinnedCircleThreads.tsx、ChatView.tsx、ChatHeadPill.tsx 与资料头像传递同一时间，避免切换后不同位置各自重播。重复选择当前聊天保留原事件。BotAvatar 将真实 bot.busy 传给品牌组件的 working 属性，工作光环不根据简介推断的表情状态判断。Q 版素材、有限时长打招呼与统一动效样式留在 Dravion 自有目录；本轮证据见 docs/reports/2026-11-11-avatar-greetings.md。

同日的角色头像接线在 shared/bot-body.ts 将本仓 assets/avatars/characters/catalog.json 加入既有 body 枚举与校验；shared/bot-body.test.ts 检查旧造型、角色造型及 ID 去重。Avatar.tsx 接入 CharacterAvatar，BotProfileAvatarCard.tsx 和 bot-panel/AvatarEditorCard.tsx 接入 CharacterAvatarPicker，并按角色造型隐藏不适用的旧外观设置。

src/locales/en.json、pt-br.json 与 zh-tw.json 为 dounai、ggbond 两个角色选项补充显示名称。本记录描述组件、校验和文案接线，角色素材不作为 OpenMausBot 上游原作。2026-11-11 的桌面修复另在 zh.json 补齐通用设置、浏览器地址栏和通知说明，保留品牌名与客户端原生术语。

同日的动效恢复在 Composer.tsx 接入 Dravion 的 OrbDecoration、输入框根挂点和空发送反馈；ComposerSendButton.tsx 增加统一发送按钮动效类；TurnPresence.tsx 在过程卡片中接入 RunningBorder，沿用 visible 与 showWorking 状态。具体的输入、发送箭头、扫光、工作环和可见性门控位于 apps/desktop-client/renderer/interaction-effects.tsx、interaction-effects.css 与 interaction-motion.ts，复用本仓已登记的原生视觉和 Lancer 光线组件，不迁入另一套聊天或动效框架。

2026-11-11 的员工可用性续作在 bot-panel/DetailsTab.tsx 增加 Dravion 工作状态区块。点击任意员工头像打开详情时，会读取原宿主快照中的员工工作时间、真实排队原因和时区，并提供暂停、恢复、立即工作和工作时间设置；时间编辑使用独立弹窗卡片。相同区块仅在旧调用未确认时提供受控恢复入口；它要求用户先核对原客户端，再通过原生宿主解除锁，不自动重发。组件和纯时间判断位于 apps/desktop-client/renderer/DravionEmployeeDetails.tsx 与 shared/employee-availability.ts，不新增调度权威。

2026-11-11 的输入框全选反馈修复把聊天 mention-editor 的选区改为主题强调色，不再使用与深色 composer 几乎相同的 raised-hover。普通文本选区同步提高强调色占比；透明文字层仍保留原有 @ 高亮机制，选中文字继续使用主题 ink 色。

2026-11-12 的 Bot 输入框调整把模型选择和原生思考等级从聊天头部移回 composer 内部。`ModelPicker.tsx` 增加 composer 模式，模型名和当前思考等级合并在同一个胶囊中，仍打开原 provider／model 菜单；没有可验证等级时在模型名后显示“默认”，不制造档位。`ChatView.tsx` 把该控件作为 Composer 的 modelControls 传入，`Composer.tsx` 将胶囊放到输入框右下角操作组、麦克风与发送按钮之前。模型和 effort 仍走原 `setModel` 更新路径，本地所有者会把 effort 同步到 Bot 员工默认。

原 Apache-2.0 LICENSE、NOTICE、T3 Code MIT、noVNC 声明、Whop 许可及姓名数据许可均保留。未修改 noVNC 的 MPL 文件；其公开对应源码地址仍随应用附带。打包时按实际构建输入归档 npm 依赖的许可和版权文本，Electron 自身的声明由发行包附带。

2026-11-12 的浏览器弹窗修复将 `LocalVmWorkspace.tsx` 中已有的原生视图遮挡 Hook 提取到 `hooks/use-native-view-obscured.ts`，由原 VM 面板与 Dravion 浏览器共用。保留交叠菜单和浮层检测，补充原生 HTML dialog、alertdialog、隐藏属性与整窗模态背景；弹窗卡片即使没有直接碰到右栏，也不能让原生网页穿过遮罩。网页的暂停显示、恢复与关闭仍由 Dravion 的 BrowserController 处理，不修改上游应用连接功能。

界面启动由 apps/desktop-client/renderer/main.ts 明确关闭上游使用分析，再加载原 main.tsx；没有引入 OpenMausBot 的服务端或执行器。验证使用隔离数据目录与 Dravion fixture 执行器，初次迁移见 docs/reports/2026-11-10-universal-desktop.md，Mac 功能续作见 docs/reports/2026-11-11-mac-desktop-features.md。

2026-11-12 的帮助入口精简按用户要求删除侧栏账户菜单“帮助与支持”里的“帮助中心”和“发送反馈”。这两项原本分别打开上游文档站与 Discord 社群，Dravion 不提供对应服务，因此 `SidebarProfileMenu.tsx` 只保留键盘快捷键和关于；两个必需回调和它们的文案常量引用一并移除，`SidebarProfileMenu.test.ts` 的期望值随之改为 `shortcuts`、`about`。语言包里 `sidebar.menu.help` 与 `sidebar.menu.feedback` 两条文案暂留，以免影响其它语言的键完整性检查。

2026-11-12 的自动化归位把 Dravion 的内置自动化脚本搬进账户级“自动化”页，并删除 Dravion 功能弹层里那一页。`TriggersPage.tsx` 只在列表视图顶部挂一行 `@dravion/desktop-extension` 导出的 `DravionAutomationModules`（折叠状态，约 34px）——这一页仍然是它本来的样子：部门与 Bot 筛选、列表／日历、新建、以及“你的机器人可以自己做事”的空状态，全部按原逻辑只服务 routine，没有新增条件、没有把模块算进 `all`。展开那一行才出现脚本列表：安装、启停、按参数运行、卸载、删除自建脚本，执行步骤与最近运行也在里面。宿主命令仍是原有的 `automation.install / update / uninstall / run / save / remove`，Dravion 没有复制执行器，也没有把 routine 数据写进宿主。`DravionExtension.tsx` 移除自动化导航项与页面，旧的工作流／回执深链改为关闭弹层并 `showRoutines` 进入该账户页。脚本组件位于 apps/desktop-client/renderer/dravion-automation-modules.tsx，验证见 docs/reports/2026-11-12-account-automation.md。

2026-11-13 的执行器日志收纳在 `shared/wire.ts` 扩展既有公开进度字段，携带通知种类、原始详情与截断标记；`ChatView.tsx` 和 `GroupView.tsx` 将这些信息传给同一个 Dravion 过程组件。`ToolActivity.tsx`、`ActivityRun.tsx`、`TurnNarrationRun.tsx` 使用紧凑灰色单行与既有 Lucide 图标，保留原展开、输入输出加载及错误提示。事件分类、日志拆分、主题颜色和折叠详情位于 `apps/desktop-client`；原生宿主按标准错误通道保存诊断，不再拼入模型正文。没有更换执行器、模型或工具权限，验收与边界见 `docs/reports/2026-11-13-execution-log-presentation.md`。

2026-11-23 的账号额度与黑白主题修订继续复用 `SidebarProfileMenu.tsx` 的圆形头像和原菜单；由 Dravion 底栏传入“账号管理”标签，身份信息保留在菜单头部。`skins.ts` 将支持的主题收为 daylight／midnight，旧彩色主题与 system 选择按明暗解析；显式选择保存为对应的浅色或深色主题。`ThemeRow.tsx`、`SkinPicker.tsx` 和 `SettingsSimplePages.tsx` 同步只展示两种选择，主题行保留键盘切换。

中性色、侧栏入口布局、合并后的账号额度页和轮询胶水均位于 `apps/desktop-client`；账号认证、额度绑定及用量读取仍由原宿主管理。此条替代此前暖纸／陶土主题和底部账号行的呈现要求，没有引入新的第三方源码或运行依赖。五份文件当前摘要更新到 `patch-manifest.json`，原始摘要与许可保留；实施和验证见[交付报告](../../docs/reports/2026-11-23-account-quota-monochrome.md)。
