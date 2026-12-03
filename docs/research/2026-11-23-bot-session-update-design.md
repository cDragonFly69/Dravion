# 应用更新与 Bot 会话入口设计

日期：2026-11-23。状态：只读设计，尚未实施或运行界面验收。本轮仅新增本文，生产源码、脚本和构建产物保持冻结。

## 结论

会话入口应直接放回每个 Bot 聊天页头，常显“新建会话”和“历史会话”；列表继续使用现有双栏会话页。当前不只是入口深：会话控件已挂到其 React 上下文之外，实际会返回空内容。

应用更新放在设置“数据与维护”的首个分组，显示真实版本、构建号、检查结果与操作。当前没有 Dravion 更新服务和发布源配置，不能只接通现有按钮，也不能把尚未检查或不可用显示成“已是最新”。

本方案细化 R19、R29、R65、R66、R82、R96，沿用统一设置、员工多会话、单写者和会话隔离要求。私人 Bot 多会话已受现有宿主支持，不需要新增数据模型。

## 现状与根因

### 会话控件跨出了上下文

`third_party/openmausbot-ui/src/components/ChatView.tsx:1033` 用 `EmployeeConversationWorkspace` 包住聊天内容。该组件保存列表开合、创建中和错误等瞬时界面状态，读取传入的权威 Bot 投影。

实际按钮 `EmployeeConversations` 位于 `apps/desktop-client/renderer/chat-tools.tsx:57`，再由 `DravionExtension.tsx:268` 的右栏调用。`third_party/openmausbot-ui/src/App.tsx:471` 将整个扩展挂在 `Shell` 旁边，它不是 ChatView 的后代，因此读不到 `WorkspaceContext`。该按钮组件又在 `EmployeeConversations.tsx:66` 对私人 Bot 显式返回空值。

现有单元测试把 Provider 和控件直接包在一起，能验证控件行为，无法发现实际 App 中的挂载断裂。后续必须增加真实头部集成覆盖，不能只改原组件的 isolated harness。

### 会话状态和后端已经完整存在

`EmployeeConversations.tsx` 已有搜索、最近活动排序、当前会话标记、创建防重、错误恢复、Esc 焦点恢复。列表只读 `bot.tasks`，选择只使用 `bot.threadId`。`employee-conversations.css` 打开列表后隐藏原员工侧栏，保留原聊天和输入框，并没有另建聊天渲染器。

`third_party/openmausbot-ui/src/state/store.tsx:2984` 的 `newTask` 与 `switchTask` 处理异步导航版本、创建去重和宿主返回。`apps/desktop-client/host/server.ts:478` 已接受 Bot 新会话请求，Workspace 权威分支调用 `conversation.create`；切换只写原 `selected:<botID>`。

`apps/desktop-client/host/workspace-conversations.ts` 的 `create` 已处理 `botID === "assistant"`，继承回答员工和所选项目，将归属写到 Channel。`conversationUI` 从 Channel 派生旧索引，`projection.ts:454` 统一投影主会话及旁聊。`test/workspace-conversations.test.ts:186` 已有私人 Bot 新会话归属测试，本轮只读检查了测试源码，没有重跑。

### 更新入口存在，但能力未接入

统一设置已有七类导航。`third_party/openmausbot-ui/src/components/SettingsModal.tsx` 将 `updates` 映射为“数据与维护”，其中 `SettingsSimplePages.tsx:148` 的 `SimpleUpdatesPage` 会优先使用桌面 updater，否则落到服务器更新组件。

Dravion 的 `electron/preload.cjs` 未暴露 `ogb.updater`，因此当前走 `/api/updates/check`；`host/server.ts` 没有该路由。现有 `AppSettingsRows.tsx:25` 的 `UpdatesRow` 还会将未检查的 `idle` 显示成“最新”，不能不加区分地复用其状态文案。

版本有三处来源：`package.json` 为 `0.1.0`，preload 写死 `0.1.0`，Vite 的 `__APP_VERSION__` 写死 `0.1.0-dravion`。真实主进程已用 `app.getVersion()` 写启动诊断；Mac 构建号写入 `resources/macos-package.json` 和 Bundle Info.plist，可复用这些构建元数据。

### 原生更新器不是 Dravion 外壳更新器

`platforms/desktop/Sources/Relay/RelayClientUpdates.swift` 管理 Codex、Claude、DSH 等外部客户端；`APIUse/App/AppUpdate.swift` 是沿用 APIUse/Pulse 身份和源的 Sparkle 更新器。它们都不能直接作为 Electron Dravion 外壳的更新入口。

本机 `/Users/dragonfly/codeproject/OpenMausBot/electron/updater.mjs`、`updater-coordinator.mjs` 和相邻错误处理模块提供可复用实现。其默认自动检查、自动下载及空闲安装不等于本次用户要求，应在 Dravion 的明确交互与退出协调下裁剪，并登记来源。

当前 `apps/desktop-client/package.json` 仅配置 Mac/Windows 的 `dir` 产物，没有 Dravion `publish` 源；Mac 使用 development 签名且关闭 notarize。仓库 fetch origin 为 `git@github.com:cDragonFly69/Dravion.git`，push 地址被本地禁用。

2026-11-23 只读访问该仓库的公开 GitHub API：`/repos/cDragonFly69/Dravion/releases?per_page=10` 和 `/tags?per_page=10` 均成功返回空数组。仓库内也未找到 Dravion appcast、latest YAML 或已配置发布地址。这证明本次可见的公开 Releases/Tags 为空，不证明用户另有私有源；产品应显示“尚未配置更新源”，不能默认推导该仓库为更新渠道。

本机 OpenMausBot 候选来源提交是 `f9c25dd2400c62e7e322c894cef32b5203096cbf`，本次读取的 updater、coordinator、错误模块与 electron-builder 配置无工作区改动。签名更新兼容性与真实升级仍未验证。

## 最小完整交互

### 每个 Bot 的入口

在聊天头部的 `data-chathead-controls` 内挂载现有会话控件，放在右侧辅助操作之前，使用当前 30px 中性按钮。桌面常显“新建会话”和“历史会话 3”，不依赖右栏、悬停或更多菜单；私人 Bot 与普通员工使用相同入口。窄窗允许头部换行，保留文字和可访问名称。

“新建会话”继续调用 `dispatch({ type: "newTask", botId })`，宿主确认前不清空原聊天、草稿或附件。防重仍由组件 pending 和 Store 的 `createNewTaskOnce` 共同承担；错误沿原组件显示并允许重试。缺少回答员工等业务错误由宿主明确返回，不伪造空会话。

“历史会话”打开现有双栏列表，显示该 Bot 的全部可用会话，包括当前会话。搜索、排序、状态与选中身份保留；点击历史项继续 `switchTask`，右侧还是原 ChatView。列表选中后保持打开，返回按钮改为“返回聊天”，以适用私人 Bot 和员工。

移除右栏中不可达的 `EmployeeConversations` 挂载。右栏的员工状态、账号额度、交接和电脑入口继续承担原职责。本轮不用侧栏逐项加按钮或新增全局快捷键，以免再建入口控制状态。

只保留一份会话列表开合状态；不加自定义事件、全局 conversation store 或 localStorage 会话副本。当前组件按 Bot ID 重建列表搜索状态，业务选中仍由原 Store 与宿主保存。已有侧栏列表、深链和前进后退继续汇入同一 Store。

### 应用更新入口

保持七类设置结构，在“数据与维护”顶部明确标出“应用更新”。首行显示“Dravion 版本号（构建号）”，右侧为“检查更新”；其下用一行显示检查状态和最近一次成功检查时间。设置搜索增加“更新／检查更新／升级／版本”，帮助与关于提供滚动至该分组的同页入口。

更新状态只由 Electron 主进程产生，页面只订阅快照。建议独立契约涵盖 `idle`、`checking`、`upToDate`、`available`、`unavailable` 和 `error`；加入下载能力时再增加下载与安装阶段。`idle` 显示“尚未检查”，只有成功读取、验证并比较受支持发布后才能显示“当前已是最新版本”。

检查操作去重，检查中按钮禁用。发现新版本显示目标版本、简短发布说明和明确操作；源缺失、无匹配平台资产、认证要求、网络失败和无正式发布分别给真实结果。失败保留已安装版本及上次成功检查时间，不把旧结果冒充本次成功。

先完成真实“检查并打开该版本发布页”的完整链路；该模式下操作应叫“查看更新”或“获取更新”，不能叫“重启并更新”。发布页来自受控 Dravion 源的已验证响应，不能沿用 OpenMausBot 或 Pulse 的地址，也不允许渲染进程任意指定下载 URL。

若本轮要求应用内下载替换，则同时完成 Dravion 发布源、对应平台更新资产、签名身份兼容、版本递增和退出协调。只有完整链路实测后才显示“下载更新／重启并更新”；当前源码不足以宣称自动更新已可用。检查本身不下载、不安装、不重启。

### 更新状态与版本的唯一来源

主进程服务依赖注入 `app.getVersion()`、平台、架构、构建元数据、受控发布源和网络请求。复用现有 `NetworkService` 的代理、阻止与失败语义；不得绕开网络设置或代理失败后静默直连。

通过现有 `trusted(event)` 保护的 IPC 提供读取、检查、订阅和打开已验证发布页。每个窗口订阅时先获得当前快照，组件卸载释放监听；多个入口共享同一次检查，不各自轮询。开发版及未配置发布源的包也显示版本和不可用原因。

删除 preload 与 Vite 的手写版本常量，构建时从 package 元数据派生页面备用值；桌面显示以主进程报告的安装版本为准。构建号和版本用途分开：发布系统必须明确比较规则，不能因为每天构建号变了而假定 semver 更新器会识别仍为 `0.1.0` 的新包。

安装阶段必须进入原 `before-quit` 生命周期，等待业务宿主、服务和网络关闭；不能另起替换进程绕过正在执行、排队或未确认工作的保护。是否允许自动检查和自动安装是独立产品选择，本次最小方案不新增这两个开关。

## 精确实施文件范围

会话部分不需要改宿主数据模型。生产改动可以限制在以下四个文件，相关测试另列。

| 文件 | 改动职责 |
| --- | --- |
| `third_party/openmausbot-ui/src/components/ChatView.tsx` | 在现有 Provider 内的头部挂载会话操作 |
| `apps/desktop-client/renderer/EmployeeConversations.tsx` | 允许私人 Bot；历史会话文案与通用返回名称 |
| `apps/desktop-client/renderer/employee-conversations.css` | 头部窄窗、长名称、焦点与按钮布局 |
| `apps/desktop-client/renderer/chat-tools.tsx` | 导出头部会话组件，删除右栏死挂载 |

更新部分建议由 Dravion 胶水承载，不把应用自己的发布逻辑写进 Workspace 业务宿主。最低实现文件如下，新增文件在实施时才创建。

| 文件 | 改动职责 |
| --- | --- |
| `apps/desktop-client/shared/app-update.ts`（新增） | 更新状态、元数据和 IPC 返回校验契约 |
| `apps/desktop-client/electron/app-update.ts`（新增） | 单份状态、受控检查、版本比较、网络与错误处理 |
| `apps/desktop-client/electron/main.ts` | 注入版本/网络/发布源、注册受保护 IPC、释放监听 |
| `apps/desktop-client/electron/preload.cjs` | 暴露窄更新桥，去除手写版本 |
| `apps/desktop-client/renderer/desktop-api.ts` | 声明更新桥类型；不可借用仅限 Mac 的 `desktopBridge()` 限制 Windows |
| `apps/desktop-client/renderer/app-update.tsx`（新增） | 复用 SettingRow 的应用更新分组、订阅和显式状态 |
| `apps/desktop-client/renderer/DravionSettingsPages.tsx` | 导出更新分组给原设置容器 |
| `third_party/openmausbot-ui/src/components/SettingsSimplePages.tsx` | 桌面使用真实更新分组；帮助链接同页定位 |
| `third_party/openmausbot-ui/src/components/SettingsModal.tsx` | 更新检索中文词与分组名称 |
| `apps/desktop-client/vite.config.ts` | 从 package 元数据派生页面版本 |

如果实施应用内下载替换，额外范围应单独列入打包协调：`apps/desktop-client/package.json`、根锁文件、`scripts/build-host.mjs`、签名及资源脚本、所导入的上游 updater 模块。先读取具体模块依赖再确定最小导入集合；本设计不授权拷贝签名文件、凭据或上游发布配置。

实施时同步 `third_party/openmausbot-ui/DRAVION-PATCHES.md`、`docs/source-provenance.md`、需求、U 阶段完成记录及交付报告。本轮遵从只写本文的范围，没有提前改这些文件。

## 验证边界

源码阅读足以确认上述挂载关系、路由缺失和状态来源，不能证明当前安装包行为。以下是实施后最小验收，所有业务请求使用隔离夹具，真实发布检查和真实升级分别记录。

会话组件测试覆盖私人 Bot 与普通员工头部可见、一次创建、失败恢复、历史选择、焦点返回、长名称和当前项。增加真实 ChatView 集成测试，确保 Provider 和操作处于实际应用树中；不能只给按钮再包一个测试 Provider。

沿用 `renderer/employee-conversations.test.tsx`、`employee-conversation-restore.test.tsx`、`test/workspace-conversations.test.ts` 和 `test/server.test.ts` 的归属用例，扩展私人 Bot 的主会话／旁聊切换、重载和跨 Bot 拒绝。后台回复、草稿、附件、目录与模型配置必须留在原线程。

沿用 `scripts/smoke-employee-conversations.mjs`，在右栏关闭、员工侧栏收起时从头部完成新建和历史查找。覆盖两个 Bot、多会话、快速切换、旧响应迟到、浅深色与 900×640 窗口；确认零真实模型调用。

头部集成测试应明确查询当前主聊天 `data-chat-thread` 下的“新建会话／历史会话”，先断言右栏关闭且按钮可见，再点击历史入口。私人 Bot 的测试数据同时含主会话和两个旁聊，搜索切换后校验列表仍在、正文来自所选线程、输入草稿恢复；另一个员工的会话不得出现。

创建失败用原 API 错误回执验证：旧 threadId、正文和草稿未变化，错误可见，重试只有一个新会话。快速 A/B 选择采用既有可控延迟响应，验证最后选择获胜；打开历史、关闭列表本身不发起创建或模型调用。

更新服务测试覆盖未配置源、首次未检查、成功无更新、有更新、平台/架构不匹配、无正式发布、无效版本、错误 URL、超时、代理失败、重复检查及订阅清理。UI 必须断言 `idle/unavailable/error` 均不出现“最新版本”。版本显示与包元数据一致。

更新测试文件建议新增 `test/app-update.test.ts` 与 `renderer/app-update.test.tsx`，设置入口覆盖扩展现有 `DravionSettingsPages.test.tsx`。主进程依赖使用假的版本提供器和受控 HTTP 响应；按钮测试不访问真实 GitHub、不下载、不退出。未配置源时断言网络调用为零、原因可见且检查不可执行；两个订阅者同时检查时只产生一次请求并收到同一终态。

GUI 复用 `scripts/smoke-settings-consolidation.mjs` 增加版本、构建号、中文检索和“帮助与关于”跳转断言。真实包从资源元数据读取期望值，不能写死 `0.1.0` 作为通过条件；发布检查依旧使用隔离源。实施中的 `ChatView.tsx` 改动只限导入和头部控件，不进入消息气泡区域，以避免与消息操作任务重叠。

后端单测遵守 60 秒硬超时，随后运行针对性 UI 测试、类型检查和 `npm run verify`。构建与 Electron GUI 等共享流程只由主任务串行执行。完成后把可复核结果和截图复制进报告 assets；开发夹具通过不等于签名发布或升级通过。

自动更新仍待明确且验证的条件是：真实 Dravion 更新源、安装包资产、现有安装身份兼容、版本发布策略，以及有执行任务时的升级阻止或退出流程。没有这些证据时，产品最多可声明“可以检查并查看更新”。

## 额度 native select 的旁查线索

本轮没有复测或修改额度代码。当前 `ProviderQuotaRail.tsx` 的轨道 ArrowRight/Tab 会显式把焦点放到 select；select 只定制 Shift+Tab，正向 Tab 交给浏览器。全局失焦会关闭卡片，`usePopoverDismiss` 在 window 上处理 Esc。

如果 CDP 失败发生在原生下拉已展开时，应先分清原生弹出层按键和 DOM 焦点链；`selectOption` 能验证 change 与账号切换，不能单独证明原生下拉的方向键行为。原生弹出时是否触发 window blur、事件是否回到 DOM 都还没有证据，不能据此放宽验收断言。

## 查阅依据

本设计使用仓库内既有实现和本机上游源码作为主要证据。没有新开聊天、浏览器、GUI、构建、安装或模型调用。官方更新文档检索没有返回可引用内容，因此不以它证明发布能力；公开 GitHub API 的 Release/Tag 空结果则已实际读取。

源核对可通过以下只读命令重复。环境没有 `gh`，因此实际采用 curl；两项结果均为 `[]`，退出码均为 0。

```sh
curl --silent --show-error --fail-with-body --max-time 20 -H 'Accept: application/vnd.github+json' 'https://api.github.com/repos/cDragonFly69/Dravion/releases?per_page=10'
curl --silent --show-error --fail-with-body --max-time 20 -H 'Accept: application/vnd.github+json' 'https://api.github.com/repos/cDragonFly69/Dravion/tags?per_page=10'
```

- `docs/requirements.md`：统一设置、员工多会话与会话隔离细化。
- `docs/development-guidelines.md`、`docs/reporting.md`、`docs/agent-scheduling.md`：复用、证据和协作边界。
- `docs/architecture.md`、`docs/decisions.md`、`docs/milestones/U-universal-desktop.md`：共用前端、Workspace 权威和现有验收范围。
- `platforms/desktop/AGENTS.md`：私人 Bot、单一会话身份、原客户端更新与检查不安装。
- `apps/desktop-client/host/workspace-conversations.ts`、`host/projection.ts`、`host/server.ts`：会话创建、归属、投影与切换的真实路径。
- 本机 OpenMausBot 的 `electron/updater.mjs`、`electron/updater-coordinator.mjs`、`electron-builder.yml`：候选复用模块及其现有发布配置，尚未导入。

## 2026-11-24 实施补充

方案已按主协调确认接入生产，22 个源文件与测试文件按局部 hunk 合并，ChatView 只涉及导入和头部。合并后服务及会话回归 20 项、UI 与设置回归 72 项、类型检查通过；GUI 和构建仍由主协调串行执行。交付与永久证据见[报告](../reports/2026-11-24-app-update-bot-sessions.md)。

可选配置为 DRAVION_UPDATE_FEED_URL，必须是无凭据、无 fragment 的 HTTPS URL；未设置时零请求，隔离 fixture 忽略该配置。清单格式如下，示例域名仅描述契约，不是产品默认源。

```json
{
  "appId": "ai.dravion.desktop.universal",
  "releases": [
    {
      "version": "1.2.3",
      "platform": "darwin",
      "architecture": "arm64",
      "releaseUrl": "https://updates.example.test/releases/1.2.3",
      "notes": "本次更新说明"
    }
  ]
}
```

platform 允许 darwin／win32，architecture 允许 arm64／x64，每份清单最多 100 条正式发布；版本为无前导零的安全三段数字。releaseUrl 必须与清单 origin 一致，notes 可省略。响应最多 256 KiB、超时 15 秒，不接受重定向；有更新时只打开经过验证的发布页。构建号用于识别安装包，不参与稳定版本比较，真实发布应递增 version。
