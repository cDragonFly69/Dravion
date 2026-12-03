# Magpie 实现方式调研

日期：2026-11-21。范围：R11／R19／R29／R82 的只读实现调查，与 CA 账号管理阶段关联。

## 1. 结论

Magpie 把多账号、客户端配置和模型协议转发集中在本机 Go 服务中，再用 Wails 承载网页界面。最适合 Dravion 借鉴的是账号状态的区分、紧凑的操作布局，以及快照和额度刷新机制。本次已用 REA 与 Craft Anything 完成选定源码的静态调查，没有把这些机制接入 Dravion，也没有完成真实登录、换号或性能实测。

## 2. 调研结果

本次将用户所说的 Magpie 按 yetone/magpie 调查，并在开始时说明了这个假设。本机常用应用目录未找到 Magpie 应用；已有 WebKit 目录只能证明历史使用痕迹，不能证明当前安装版本。

公开源码固定在提交 `d84f764ac0ca7d72cdcda4f0445b38997bf5f943`，提交时间为北京时间 2026 年 11 月 21 日 18:04:54。从未截断的仓库文件树中选取 50 个关键文件，合计 4,564,341 字节；每个文件都核对 Git blob 和 SHA-256。下文 Magpie 路径均相对[源码归档](assets/2026-11-21-magpie-implementation-research/selected-source.tar.gz)中的 `selected-source/`，逐文件来源见[清单](assets/2026-11-21-magpie-implementation-research/source-manifest.json)。

### 桌面界面与网关各自负责什么

桌面壳使用 Go 和 Wails v3，选定版本的依赖声明为 Go 1.26.8、Wails 3.0.0-beta.24。界面主要由原生 JavaScript、HTML 和 CSS 组成，通过本地 `/api/...` 读取状态、提交操作；原生窗口、托盘和生命周期由 Go 管理。

后台启动本地模型网关，并预热额度、模型目录和官方模型列表。界面模块有按需加载入口，但主要交互仍集中在约 1.35 MB 的 `app.js` 中。Dravion 已有 React 界面和 Workspace 宿主，整体复制这个前端会造成两套状态与交互维护。

```mermaid
flowchart TD
  UI[Wails 内的 HTML、CSS、JavaScript] --> API[本地 Go 界面 API]
  API --> Account[账号、额度、配置管理]
  Client[Claude、Codex 等外部客户端] --> Gateway[本地模型网关]
  Account -. 配置与账号状态 .-> Gateway
  Gateway --> IR[统一请求与流式事件]
  IR --> Claude[Claude Code 进程与 MCP 桥]
  IR --> Codex[Codex HTTP / WebSocket 后端]
  IR --> Provider[其他服务商协议适配]
```

这是源码关系示意，未执行目标程序。定位：`go.mod:1–25`、`internal/gui/app.go:424–460`、`internal/gui/backend.go:45–95`、`internal/gui/api.go:1219–1238,1379–1405`。

### 多账号的关键是身份和用途分开

Magpie 没有用一个“当前账号”状态代表全部事实。账号至少区分原客户端当前登录、参与网关调用、暂停、登录失效和恢复后返回等含义，因此“已登录”不自动等于“正在承担本次请求”。

| 字段 | 实际含义 | 对 Dravion 的启发 |
| --- | --- | --- |
| Active | 原客户端当前登录身份 | 与员工所选账号、本次实际调用身份分开展示 |
| On | 处于使用集合，可参与网关调用 | 与登录状态分别表达 |
| Paused | 当前登录账号被网关暂时跳过 | 暂停不应显示成退出登录 |
| Lapsed | 保存的登录无法刷新，需重新登录 | 提供明确的重新登录操作 |
| Returns | 额度恢复后准备切回的账号 | 属于网关策略，不能默认搬到 Dravion |

它还区分原客户端自有登录、setup-token 和只保存 access token 的账号。保存结构包含稳定 ID、顺序以及凭据内容；因此不能根据某个文件的旧注释得出“Magpie 不保存凭据”的结论。

切号时有进程内锁和 Claude 目录占用检查，刷新 token 采用移交语义，避免多个持有者互相失效。历史请求归属要由当时记录的身份确认，不能拿当前登录身份补写历史。定位：`internal/provider/logins.go:44–120,1451–1585`、`internal/provider/session_identity.go:21–52`。

Dravion 已有独立目录、冻结的账号身份／配置版本及占用保护，Workspace 只保存非敏感元数据，凭据继续由官方 CLI 管理。这些现有约束应保留；借鉴的是状态表达，不是重新建立一份凭据库。

### 账号界面为什么更容易操作

账号行优先呈现启用标记、名称、套餐、当前／优先状态和主操作。登录失效时直接显示重新登录，范围和限制等已设置内容可以留在行内，更多操作按需展开。Use、Make first、Pause、Remove 分别代表不同动作，避免一个按钮同时承担切号和路由排序。

界面还区分“只切换原客户端登录”与“通过网关路由”，前者提示既有会话可能需要重开。操作完成后消费后端回执更新状态，并保留错误和正在编辑的内容。登录表单按需导入，客户端管理支持搜索与批量隐藏，隐藏不等于断开连接。

定位：`internal/gui/assets/app.js:1627–1698,13676–13820,13955–14005,15064–15107`，以及 `signsheets.js`、`agentsmanager.js`。这是控制逻辑调查，没有打开 Magpie 实机页面，因此不把这些结论当作动画或视觉效果的验收。

### Claude 和 Codex 采用不同接入路径

Claude 登录分支创建权限为 0700 的临时独立目录，设置 `CLAUDE_CONFIG_DIR` 后调用官方 `claude auth login --claudeai`，收集授权地址。Codex 的选定实现包含自行构造的 OAuth PKCE、state 和本机回调，另有设备码分支；不能概括为全部通过 app-server 登录。

Claude 订阅转发的 headless 分支保持官方 Claude Code 进程，使用 stream-json 输入输出，把调用方工具经 MCP 桥交给该进程，并用后续请求的工具结果续接同一轮。源码还存在 TUI 分支，本次没有逐一验证全部执行模式。

该 headless 分支禁用大部分内置工具，并含 `--dangerously-skip-permissions` 参数。它的工具代理和权限假设与 Dravion 不同，不能仅复制启动参数；Dravion 的审批、工具授权和调用占用仍须由原宿主控制。

Codex 通过 `openai_base_url` 指向本地 `/backend-api/codex`。原生模型与 Magpie 模型走不同转发路径，并处理 Responses HTTP／WebSocket；app-server 的账号和配置变化管理是另一部分，不能把它当作所有模型请求的唯一执行器。

定位：`internal/provider/claude_signin.go:151–220`、`internal/provider/signin.go:335–386,844–878`、`internal/gateway/claude_subscription.go:1–28,3990–4025`、`internal/gateway/codex_backend.go:37–112`、`internal/provider/codex_app_server.go:1–85`。

### 流式过程显示来自结构化事件

网关用中间表示统一 Chat Completions、Responses、Anthropic Messages 和 Gemini。内容部分区分文字、图片、文件、工具调用／结果、thinking、签名与密封内容；流式事件也分别表达文字、思考摘要、工具参数、用量、错误和图片。

对 Dravion 的启发是继续按真实事件渲染过程和产物，保留未知、失败及来源。密封的 reasoning 不代表可展示的完整思考文本，不能通过猜测补出“完整思考链”。定位：`internal/gateway/ir.go:1–95,183–217,465–534`。

Magpie 的候补策略覆盖多类认证、限流和服务端错误，上下文超长则不靠换号处理；队列等待能发送 SSE keepalive。这套策略比 Dravion 生图区“明确官方额度耗尽才换账号”的条件宽，不能直接替换现有政策。定位：`internal/gateway/fallback.go:2057–2088,3768–3815`。

### 加载与额度刷新如何避免阻塞和覆盖

启动读取可以先返回上次状态，再刷新。快照与应用版本绑定，排除设置和一次性通知；内容未改变就不重写。它是可丢弃的显示缓存，不负责决定真实请求如何执行。

窗口恢复时合并 focus 与 visibilitychange 触发的读取，隐藏时减少刷新，菜单打开时避免重绘；15 秒轮询检查的是配置变化。额度刷新另行合并请求，用请求序号及逐卡合并阻止旧响应覆盖新结果，历史曲线单独读取，不阻塞当前额度。

当额度响应标记仍在读取时，前端采用 1.5 秒间隔、最多 20 次的有限重取。这里核实的是减少重复工作和数据竞态的机制，没有测出启动或点击耗时，也不能据此声称 Magpie 比 Dravion 快多少。

定位：`internal/gui/laststate.go:16–27,61–136`、`internal/gui/assets/app.js:16253–16298,24499–24542`、`internal/provider/quota_refresh.go:28–55,192–242`。Dravion 已有按数据库 readVersion 失效的读取缓存，应在这个通路上完善刷新，不另建业务数据库。

### 客户端配置修改有预览与外部变化检测

连接客户端时，Magpie 修改指定配置字段，并记录自己写入的值，以便识别外部程序的后续修改。断开预览在临时副本上调用实际 Disconnect 实现，再生成差异；不支持预览的路径明确报错。

这比根据预期动作拼一个说明更可靠。Dravion 如增加同类连接功能，可借鉴“实际变更预览和外部修改提示”，但本次没有改写用户任何客户端配置。定位：`internal/agent/claude.go:27–35`、`codex.go:40–72`、`applied.go:24–40`、`preview.go:25–34,90–145`。

### 给 Dravion 的具体建议

推荐先改善已有账号界面的信息顺序，再完善刷新一致性。以下是调研建议，不是已经实施的改动，也不替代原定的 Claude 配色方案。

| 顺序 | 建议采用 | 保留的现有约束 |
| --- | --- | --- |
| 1 | 提供商分组、紧凑账号行、一个主操作、更多项展开 | 真实套餐／未知额度、官方登录、暂停和占用保护 |
| 2 | 显示上次状态与更新时间，后台刷新、请求合并、拒绝旧响应 | Workspace readVersion 缓存和唯一写入权威 |
| 3 | 对客户端连接修改展示真实差异及外部修改提示 | 明确的修改范围、授权和失败回执 |
| 4 | 确有跨客户端路由需求时再评估独立网关 | 员工调度、调用绑定、权限、预算和并发仍由 Dravion 管理 |

Magpie 使用浅灰／白卡片、深灰层次和中性选中标记，但强调色仍包含靛蓝。Dravion 可借它的密度、留白和操作层级；继续使用用户已确认的暖纸、炭灰和陶土色，不把蓝色强调色带回来。定位：`internal/gui/assets/app.css:1–110`、`theme.js:1–29`。

## 3. 本次未验证的范围

本次只读调研已完成，真实运行验证不在本轮交付范围内。本机未找到可核对版本的 Magpie 应用，因此没有安装、启动或对实机界面作动态验收；如果另指同名产品，需要先确定该产品身份。

真实账号登录、token 刷新、候补切换、模型可用性和端到端性能均未测试，因为本轮没有使用账号或执行目标程序。这里没有把静态分支存在写成真实调用成功，也没有提高 CA4 双账号实测的完成状态。

Go 的关键分支由直接源码阅读核对。工具对 Go 的导入主要证明文件清单与摘要，不等于完整调用图；JavaScript 图也明确是部分覆盖。Dravion 产品源码、安装包、配置和数据未由本次调研修改，因此未运行产品构建或全仓测试。

## 4. 证据与覆盖

REA 6.8.0 和 Craft Anything 0.6.1 均实际运行了源码导入与 JavaScript 分析。四次命令退出码均为 0，命令回执保存了完整参数、耗时、stderr 与结果位置。

| 操作 | 实际范围 | 边界 |
| --- | --- | --- |
| REA import-reference-source | 50 个文件完成 hash，57 个条目、73 个关系 | inventory_state 为 partial |
| Craft app-source-import | 50 个选定文件，11 个脚本分析 | complete 仅针对这份选集 |
| REA analyze-javascript-application | 5 个指定 JS；4,634 个 AST 节点；0 解析失败 | 7 个相关文件未选；语义图有 1,292 个 unknown |
| Craft js-app-map | assets 中 12／13 个文件；2,882 个节点、7,649 条边 | coverage 为 partial；未动态运行 |

REA 五个文件是 kernel、signsheets、quotaall、agentsmanager 和 theme。Craft 同时分析了 app.js 等模块。两者没有发现 Electron IPC 或 BrowserWindow，不能由此断言不存在桌面交互，因为原生层使用 Wails。

Craft 的统计包含 23 个 endpoint 观察，其中包括普通 URL 字面量，摘要另列 6 个 endpoint；二者都不能当成 Go HTTP 路由总数。完整局限保留在原输出，没有把 unknown 自动改成“不存在”。

证据入口如下，所有资料都在仓库报告目录内。源码归档只作公开研究证据，未被产品 import，原 MIT 许可完整保留。

- [分析摘要与 39 处源码定位](assets/2026-11-21-magpie-implementation-research/analysis-summary.json)、[来源身份](assets/2026-11-21-magpie-implementation-research/source-identity.json)、[逐文件来源与哈希](assets/2026-11-21-magpie-implementation-research/source-manifest.json)。
- [REA 源码导入命令](assets/2026-11-21-magpie-implementation-research/rea-source-command.json)与[摘要](assets/2026-11-21-magpie-implementation-research/rea-source-summary.json)；[Craft 导入命令](assets/2026-11-21-magpie-implementation-research/craft-source-command.json)与[原输出](assets/2026-11-21-magpie-implementation-research/craft-source-import.json.gz)。
- [REA JS 命令](assets/2026-11-21-magpie-implementation-research/rea-ui-command.json)与[图](assets/2026-11-21-magpie-implementation-research/rea-ui-graph.json.gz)；[Craft JS 命令](assets/2026-11-21-magpie-implementation-research/craft-ui-command.json)与[图](assets/2026-11-21-magpie-implementation-research/craft-ui-graph.json.gz)。
- [公开源码归档](assets/2026-11-21-magpie-implementation-research/selected-source.tar.gz)、[归档摘要](assets/2026-11-21-magpie-implementation-research/archive-manifest.json)、[MIT 许可](assets/2026-11-21-magpie-implementation-research/LICENSE.txt)、[完整文件树](assets/2026-11-21-magpie-implementation-research/source-tree.json.gz)。
- [Dravion 对照文件快照](assets/2026-11-21-magpie-implementation-research/dravion-comparison-manifest.json)、[清理回执](assets/2026-11-21-magpie-implementation-research/cleanup-verification.json)、[离线完整性验证](assets/2026-11-21-magpie-implementation-research/validation.json)。

网络获取遇到本机代理失效、Python CA 配置问题、完整归档超时和 raw 站连接失败，后改用系统 curl 验证 TLS，通过 GitHub Git blob API 获取选集。没有关闭 TLS 校验；失败记录见[获取失败回执](assets/2026-11-21-magpie-implementation-research/raw-fetch-failures.json)及来源身份中的过程说明。

## 6. 自己复核

只需 Python 3 和 Git，无需联网、账号、REA 或 Craft。下面的命令不解压或执行 Magpie 代码，会核对归档、全部源码摘要、Git blob、工具结果、JSON 和文档链接。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 docs/reports/assets/2026-11-21-magpie-implementation-research/verify-evidence.py
```

需要阅读源码时可以直接从归档输出指定文件。例如下面显示账号结构的相关行，不会写入目录或启动目标应用。

```sh
tar -xOf docs/reports/assets/2026-11-21-magpie-implementation-research/selected-source.tar.gz selected-source/internal/provider/logins.go | sed -n '44,120p'
```

四份命令回执保留当时临时输入位置，临时文件已清理。若需要重新运行分析，先在新的临时目录展开归档，使用同版本工具替换命令中的路径；不要直接重用已删除的临时路径。

## 7. 参考与追踪

需求、阶段记录和来源登记共同记录本次范围。所有建议仍须在实际实施时按原架构验收，研究报告不替代产品功能验收。

- [需求记录](../requirements.md#magpie-research-20261121)、[CA 阶段完成记录](../milestones/CA-claude-accounts.md#magpie-research-20261121)、[来源登记](../source-provenance.md#magpie-research-20261121)。
- Dravion 现有[Claude 账号宿主](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/workspace-claude-accounts.ts)、[Codex 账号宿主](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/workspace-codex-accounts.ts)、[读取缓存](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/workspace-data.ts)。
- Dravion 现有[Claude 账号面板](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/ClaudeAccountsPanel.tsx)与[Codex 账号面板](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/renderer/CodexAccountsPanel.tsx)；对照哈希对应共享工作区读取时刻，不代表这些文件已提交。

本次留在已有 `desktop/scheduler-visuals` 分支，保留其他任务改动，没有提交、推送、创建新会话或跨聊天发消息。临时分析目录、Craft 项目和不完整下载已清理；预检启动的专用代理已停止，用户日常浏览器未被关闭。

<a id="reverse-proxy-followup"></a>

## 8. 追问：反代如何实现、可以用在哪里

Magpie 的反代是带模型路由、账号选择和协议转换的本地模型网关。客户端把模型请求交给它，它选择真实上游，并把结果按客户端原先使用的协议返回。本节沿用上述固定源码快照，补查相关分支，没有重新运行 REA／Craft，也没有启动服务或使用账号。

### 一次请求怎样经过它

默认监听地址是 `127.0.0.1:3425`。客户端通过 base URL 接入，常用入口包括 `/v1/chat/completions`、`/v1/responses`、`/v1/messages` 和 Gemini 路径。入口串联调用方、只读权限、key 限额与并发等处理，再读请求中的模型名。

模型可以指向一个服务商，也可以指向路由组。账号或 API key 被展开为候选，结合用户顺序、路由模式、限额和暂时休息状态选择。通用候补逻辑以尚未向客户端交付回复为切换条件，避免把不同模型的两段输出拼成一次成功回复；上下文超长不会靠换同模型账号解决。

下游已经支持客户端协议时，可优先走按原协议转发的分支，仍会处理模型、认证和兼容字段。跨协议时先解析为统一 Request／Part，随后按目标协议构造请求；返回的文本、工具参数、思考摘要、用量与终态再编码回调用方协议。SSE 支持边收边发，Codex 对应路径还处理 Responses WebSocket。

### 三种上游路径要分别理解

API key、本地模型和订阅并不共用一种转发方式。订阅执行路径的存在也不能证明任意账号或模型在当前环境可用。

| 上游类型 | 固定源码中核实的方式 | 接入时要保留的含义 |
| --- | --- | --- |
| 普通 API／本地模型 | 按 provider 的 base URL 与协议创建 HTTP 请求，再处理返回流 | 模型能力与认证仍取决于该 provider |
| Codex／ChatGPT | 本地 Codex backend 区分原生模型和 Magpie 模型，前者可转发原后端，后者进入路由；支持 HTTP／WebSocket | 网关 key 与 ChatGPT 登录身份是不同凭据；不能据此当成无限制官方 API |
| Claude 订阅 | 已核实的分支启动真正的 Claude Code，以 stream-json 通信，通过 MCP 桥交接调用方工具 | 工具调用返回原客户端执行，工具结果再续接原进程；并非把 token 直接贴到普通 API 请求上 |

以 Claude 桥为例，模型要调用原客户端的工具时，MCP 桥等待，把 tool_use 返回原客户端；原客户端执行并在下一次 HTTP 请求提交 tool_result，桥随后解除等待，让原 Claude Code 会话继续。这样保留的是模型对话和工具往返，原客户端仍承担自身工具权限与执行环境。

### 可用位置与 Dravion 的选择

只要调用方能配置相应模型 API 的 base URL，并且使用的能力有兼容路径，就有接入价值。以下应用位置是基于接口和源码的建议，不是本轮已完成的集成验收。

| 使用位置 | 能解决的问题 | 适用边界 |
| --- | --- | --- |
| Dravion 的助手、员工、翻译和知识问答 | 统一 provider 入口，集中模型目录和调用计量 | 保留 Workspace 的会话、权限、任务调度和真实账号归属 |
| Pi、OpenCode、DeepSeek Harness 等编码执行器 | 执行器保留自己的工具循环，通过网关选择其他模型 | 协议兼容不等于原生工具、压缩、子代理和密封数据完全等价 |
| 支持自定义模型接口的聊天工具、脚本和工作流 | 复用同一套 provider 与模型配置 | 需要核对接口类型、工具 schema 和流式终态 |
| 知识库检索、图片和语音功能 | 源码登记了 embeddings、rerank、图片和音频等接口 | 路由存在不代表所选账号具备能力；向量化、索引和检索仍需业务实现 |
| 局域网多设备 | 官方说明支持局域网共享、命名 key 和用量限额 | 需显式启用共享和鉴权；默认本机回环地址不能供其他电脑直连 |

对 Dravion，建议首先把它作为可选的模型连接接在现有宿主下方。已有 Claude／Codex 原生执行通路继续负责原生能力；协议网关用于需要统一供方的模型调用。接入账号池时必须固定账号，或把实际选择的账号与模型返回原调用记录，避免界面显示 A、后台实际由 B 执行。

本轮依据是源码而非实测，不能保证接入后自动提速、增加额度或获得原客户端全部功能。精确位置及本次复核结果见[反代补充证据](assets/2026-11-21-magpie-implementation-research/proxy-followup.json)。

<a id="workbuddy-proxy-followup"></a>

## 9. 追问：本机 WorkBuddy 能否反代给 Dravion

技术上有现成适配，但本次没有用用户账号验证。固定版本的 Magpie 已把 WorkBuddy 与 WorkBuddy AI 的订阅调用迁到 `@magpie-community/opencode-workbuddy-auth` 插件，不能把留下的 Go 账号迁移代码当作完整调用实现，也不能把本机安装了 WorkBuddy 等同于账号可用。

两种接入要按实际用途区分。它们提供给 Dravion 的能力和执行主体不同。

| 方式 | 谁调用模型、执行工具 | 适用目的 |
| --- | --- | --- |
| WorkBuddy 订阅作为 Magpie 上游 | Magpie 插件接入订阅；Dravion 的执行器负责自身工具与任务 | 为聊天、翻译、知识问答等提供可选模型来源，具体能力待逐项验证 |
| Dravion 现有 WorkBuddy 任务桥 | WorkBuddy 接受完整任务并执行，Dravion 接回结果 | 让 WorkBuddy 作为员工完成工作，不把它伪装成纯模型 API |

源码里的原生宿主创建 `RelayProviders`，`workbuddyApp` 分支进入 `RelayWorkBuddyApp`，默认再使用 `RelayWorkBuddyGateway`。后者提交 `/api/v1/runs` 并接回运行流或同次会话结果；这是现有源码接线的确认，不是本轮真实执行验收。入口见[当前系统宿主](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift)、[执行分派](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Providers.swift)和[任务桥](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift)。

Magpie 的 `workbuddy.html` 文档讲的则是反方向：通过 `models.json` 让 WorkBuddy 使用 Magpie 的模型。它不能单独证明 WorkBuddy 账号可以反代给其他应用；本次订阅支持的依据是 provider 与迁移源码。把订阅作为模型来源，也不会自动移植 WorkBuddy 的工作区、工具、记忆和子智能体。

账号风险有明确上游证据。Magpie 的界面常量与专门测试均提醒：腾讯可能限制在 WorkBuddy 之外使用的账号，上游记录了国际版账号通过其他 Agent 使用后被封的反馈；调整 Agent 提示词也不能保证避免。登录前须点“仍然登录”才会请求后台。这是项目方的警告与测试设计，不是本轮复现、封禁概率统计或腾讯对反代的授权。

本机仅核对 `/Applications/WorkBuddy.app` 的应用元数据，版本为 5.11.3。没有读取账号文件、安装插件、开启代理或发起模型调用。新增四份公开文件共 60,189 字节，逐个匹配原 Git tree 的 blob SHA-1，并记录 SHA-256；原 MIT 许可随[补充源码包](assets/2026-11-21-magpie-implementation-research/workbuddy-source.tar.gz)保留。[补充清单](assets/2026-11-21-magpie-implementation-research/workbuddy-followup.json)记录来源和本机源码身份，原有 REA／Craft 四次结果保持原范围，本次未重跑。

原有离线验证脚本已覆盖补充包，校验通过，回执见[WorkBuddy 证据验证](assets/2026-11-21-magpie-implementation-research/workbuddy-validation.json)。验证范围是源码身份、许可与文档完整性；本轮没有产品代码变动，不以这份回执代替构建或真实账号测试。

<a id="workbuddy-login-followup"></a>

## 10. 追问：接好后在哪里登录

如果采用 Magpie 模型反代，用户应从 Magpie 的 WorkBuddy 供应商入口选择浏览器账号登录，在打开的腾讯 WorkBuddy 登录页完成自己的账号验证；个人或企业身份也在该页选择。这里登录的是 WorkBuddy 账号，Magpie 负责发起登录并保存所得授权。Dravion 接入的是本机网关地址和网关密钥。

本机此前只读确认的 WorkBuddy 版本是 5.11.3。插件当前文档明确说明，5.6 及以后桌面登录采用加密存储，插件的“使用桌面登录”方式无法读取，需要改用浏览器登录。因此不能把“本地 WorkBuddy 已登录”当成 Magpie 反代已经完成鉴权，也不应要求关闭凭据保护。

浏览器登录的令牌由 Magpie 插件保存、刷新，用户无需手动复制令牌。登录失效时，在 Magpie 对应 WorkBuddy 账号重新登录。若采用 Dravion 原有的任务桥，则仍使用本机 WorkBuddy 应用自身的登录，这与模型反代不同。

本次直接读取插件仓库 `packages/workbuddy/README.md` 的登录说明，正文身份与 GitHub 目录记录的 blob SHA-1 一致；说明、行号和哈希见[登录方式证据](assets/2026-11-21-magpie-implementation-research/workbuddy-login-followup.json)。本轮没有执行登录或修改应用配置，以上步骤来自上游文档，具体安装版本的界面名称仍应以实际显示为准。

<a id="safe-magpie-connection"></a>

## 11. 追问：怎样接入更安全、方便

建议复用 Dravion 已有的“添加本地 DSH”模型连接，把 Magpie 独立运行在本机。Magpie 管理 WorkBuddy 的浏览器授权；Dravion 只保存该连接专用的网关密钥，继续由自己的宿主管理会话、工具权限和任务。以下是经源码核对的接入配置，尚未安装或完成真实调用。

| 设置 | 建议值 |
| --- | --- |
| 连接名称 | Magpie · WorkBuddy |
| 执行器与协议 | Dravion 本地 DSH，OpenAI Chat Completions |
| 模型 API 地址 | `http://127.0.0.1:3425/v1`，端口按 Magpie 实际配置 |
| API 密钥 | 在 Magpie 网关页面创建的专用受限密钥，由 Dravion 保存到系统钥匙串 |
| 模型 ID | 取 Magpie 模型目录中的精确 ID，先限定少量实际可用模型 |
| 账号与并发 | 初始固定一个 WorkBuddy 账号、一次一个调用，明确选择模型，不自动跨供应商切换 |

在 Magpie 关闭局域网共享，保持回环监听；专用密钥限定账号、模型和用量，不授予管理或签发其他密钥的能力。请求正文存档、S3 同步和 OTLP 导出保持关闭，隐私设置关闭每日计数。这些设置用于减少暴露、误用与意外消耗，不能当作降低封号概率的证据。

必须明确本机信任边界：Magpie 默认允许本机程序使用任意 key；`magpie-dravion` 只是调用来源标识。正式受限密钥约束持该密钥的调用，但不会让本机的其他程序都必须经过它，也不能把这一配置描述成严格进程隔离。应用的 CORS 防护与本机程序的信任不是同一个边界。用户需要防范不可信本机进程时，应另行设计隔离运行及强制鉴权，不能只换一把更长的密钥。

使用体验可以依托已有模型连接入口完成：用户在 Magpie 打开的腾讯页面登录，配置一次 Dravion 连接，以后从 Bot 或员工模型菜单选用。凭据失效回到 Magpie 重新登录；Magpie 未运行、模型被限制、额度不足和账号受限必须显示真实错误。Dravion 当前“检测”只验证运行组件，不能据此认定网关账号或模型已经可用。

实施验收需覆盖：监听地址确实只有本机；只读读取服务身份与允许的模型；专用密钥的账号、模型、额度与撤销行为；一条小文本真实返回；停止 Magpie 后明确报错；错误信息不包含密钥。普通任意 key 在默认本机模式仍可能被接受，这不是验收遗漏，应与密钥撤销的实际行为分别记录。通过这些检查仍不代表 WorkBuddy 允许订阅反代或不会限制账号。

本轮重新核对六份上游文件，均匹配固定提交的 Git blob；Dravion 复用入口和来源身份见[接入方案证据](assets/2026-11-21-magpie-implementation-research/safe-connection-followup.json)。常用两个应用目录未发现 Magpie App，不排除其他路径或 CLI 安装。没有更改产品代码、现有连接、账号、监听设置或安装包；本节是配置与验收方案。
