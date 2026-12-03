# 五个 Agent 工作台横向对比：Dravion 该借鉴什么

2026-11-03 复核说明：后续已增加 EvoFlow，并核实固定提交的实现和测试源码。Dravion 已有 ACP、设备租约和 H0–H4；Orca 所引维护方案清理缓存而非删除工作树。当前基线、借鉴顺序与验收以[六项目质量复核](agent-workspaces-quality-2026-11-03.md)为准，本文保留作历史记录。

调研日期：2026-11-02。对象：T3 Code、Lancer、Orca、HiFox、Codeg。

**没有拷贝任何代码，没有运行这些应用。** 事实来源是各仓库 README、`docs/` 目录、官网问答页；凡未核实到的内容在文中标注「未核实」，不做推测。

**一句话结论：这五家在解决「怎么把别人的 CLI Agent 接进来、并在同一个界面里并行跑」，Dravion 在解决「怎么让一支有编制的员工队伍长期把活干完」。前者缺的是接入协议和隔离执行，后者我们已经有了雏形。所以真正该抄的只有三件：ACP 接入、能力矩阵、插件的权限分档；其余要么我们已经领先，要么是另一个产品的护城河。**

---

## 1. 事实层

| 项 | T3 Code | Lancer（上游） | Orca | HiFox | Codeg |
| --- | --- | --- | --- | --- | --- |
| 仓库 | `pingdotgg/t3code` | `raylee-ai/lancer` | `stablyai/orca` | 闭源，`hifox.com` | `spacering-net/codeg` |
| 体量 | ★39,909 / 676 MB | ★228 / 11 MB | ★113,161 / 2,109 MB | 商业产品 | ★4,281 / 122 MB |
| 许可证 | **MIT** | **MIT** | **MIT** | 闭源（官网称「产品本身完全免费」） | **Apache-2.0** |
| 技术栈 | TS，pnpm monorepo | TS，Electron | TS，Electron + 插件体系 | 未公开 | Rust（Tauri）+ Next.js |
| 创建 | 2026-02-08 | 2026-10-31 | 2026-03-17 | — | 2026-02-09 |
| 定位 | 多厂商 Agent 控制面 | 桌面 AI 工作区（pi-gui 衍生） | 个人多 Agent 编程舰队 | **团队协作层** | 多 Agent 编程工作台 |
| 执行谁 | 本机已装的 9+ 种 CLI | pi（订阅 / API / 自定义端点） | 任意 CLI Agent（20+） | 30+ Runtime，**保留用户原工具** | 20 种内置 + 任意 ACP |
| 端 | 桌面 / 网页 / 手机 | macOS 为主 | 桌面 / 手机 / SSH 远程 | 网页 + IM 入口 + 手机 | 桌面 / 自托管 / Docker / iOS / Android / IM |

Lancer 上游 README 的一句话值得单独记下来，它把我们 R38 的判定钉死了：

> 「**GitTree**：右侧同时查看多条会话线、分支、合并和交付节点；可聚焦当前会话。**它是任务事件图，节点不都代表 Git 提交。**」

这和我们在 `docs/requirements.md` §8 里核出的结论一致：那张图是 Lancer 这个 fork 自扩的展示层，语义就是「任务事件图」，不是 Git history。同时也说明上游还有一件我们没做的：**任务可派生子分支和孙分支，结果回到父会话汇总**——这正是轨迹面板第一版留待后续的「返工分支 / 项目群汇总」。

---

## 2. 按能力轴对比，不按项目对比

用户的问题是「该借鉴什么」，所以下面按能力轴切，每条轴给「谁做得最好 / Dravion 现在在哪 / 差多少」。

### 轴 1 · 执行器接入：协议边界 vs 硬编码

| | 做法 |
| --- | --- |
| Codeg | 全部走 **ACP（Agent Client Protocol）**，一个协议吃 20 个 agent；不在列表里的可以从公共 ACP registry 选，或粘 distribution JSON，Codeg 负责装、验启动、当成内置的用 |
| HiFox | Runtime 抽象 + **允许用户自己填启动命令**注册自定义 ACP Runtime（图标、名称、启动命令、测试连接） |
| T3 Code | `packages/provider-*` 一厂商一包，加 agent = 加包 |
| Orca | 每个 CLI agent 单独适配，但把差异收进统一的终端分屏 |
| **Dravion** | `Models.swift` 里 `connections` 硬编码 4 个：`codex` / `dsh` / `workbuddy` / `deepseek`(API)，加一个执行器要动 Swift 代码、重新打包 |

**这是最大的代差。** Dravion 的 R26 写着「执行器能力与运行地点统一表达」，但代码里还没有一个「执行器契约」。现在 `Scheduler.swift` 已经有 2,087 行，里面开始出现按连接器分支的逻辑（例如给 DeepSeek Harness 单独写「只能写任务目录本身，额外授权的目录不生效」的中文提示）。每加一个执行器，这种分支就多一处。

### 轴 2 · 能力矩阵 vs 散落的 if

T3 Code 把 provider 的差异做成了一张**表**：11 组能力（是否支持原生会话恢复、审批、取消、用量、图片、工具审批……），上层按表决定给不给这个按钮、走不走这条路径。

Dravion 现在是**问连接器字符串**。差别不在代码美观，而在**行为正确性**：能力判断散在调用点，新加一个执行器时总有一处漏判，于是出现「按钮点了没反应」或「把不支持的功能当成支持」。

### 轴 3 · 会话模型的分层

| | 模型 |
| --- | --- |
| T3 Code | 四层：`AppThread`（用户看到的会话）→ `Run`（一轮）→ `ExecutionNode`（一次工具/步骤）+ `ProviderThread`（厂商侧真实会话 ID） |
| Lancer | 会话 → 子分支 → 孙分支，父会话汇总 |
| Codeg | Session（可导入、可搜索、**可移交给另一个 agent**）+ 对话内 `@` 委派 + 待办队列 |
| **Dravion** | 一个 `RelayRun` 既当会话又当一轮；`RelayStage`（planner/executor/tester/reviewer）是角色阶段，不是轮次 |

Dravion 缺的是「轮次」这一层显式实体。这带来的真实后果：R43–R47（跨模块场景测试、epoch 对账、工具白名单、目标续跑、员工值班）全都要往 `RelayRun` 上挂新字段，`RelayRun` 会越来越胖。**但我不建议现在推倒重来**（见 §5 不借鉴第 1 条）。

### 轴 4 · 并行与隔离

| | 做法 |
| --- | --- |
| Orca | 并行 worktree，五路 fan-out 比稿后合并胜者；有专门的 `reclaim-space` 去做 worktree 存储回收（7 天闲置、进程引用检测、HEAD 未动才删） |
| HiFox | 「Temporary 隔离模式（基于 Git Worktree）」+「Specified 驻留模式」；Agent 在独立 worktree 产出变更，不覆盖主工作区 |
| Codeg | 待办队列「在自己的 worktree 里无人值守跑」，你只审改动 |
| Dravion | **没有 worktree 管理**。只有「额外授权目录」这种手工放行（`Scheduler.swift:473`），而且 DeepSeek Harness 还不生效 |

Orca 那份 `worktree-storage-maintenance.md` 是这轮调研里**最实用的一份工程文档**：并行 worktree 的难点不是创建，是**回收**（谁在用它、能不能删、删错了怎么办）。Dravion 如果做 worktree，这张判据表可以照抄思路——前提是我们真的做并行。

### 轴 5 · 团队协作层（HiFox 独占）

HiFox 是五家里唯一**不做执行、只做协作层**的：

- **Task 是主工作单元**，承载目标、负责人、被指派的 Agent 或 Crew、评论、执行状态、轨迹、结果；
- **Agent 是保存的工作配置**（指令 + Runtime + Skills + 仓库 + 环境 + 运行设置），不是一次性 prompt——「把一个人打磨好的配置变成团队可以分配的东西」；
- **Crew（小队）**：Agent 组队干活；
- **Autopilot**：按计划或事件自动跑（定时、任务状态变化、评论、Webhook），结果进收件箱；
- **Computer**：本地机 / 远程服务器 / 容器 / 云主机都能注册成执行主机，按个人、空间、团队分配；本地小型服务连上来、探测可用 Runtime、准备任务目录、启动 Runtime、流式回传；
- **和 20+ 任务系统双向同步**（Jira、TAPD、Linear、Asana、ClickUp、禅道、云效、PingCode、ONES），**IM 里 @ 建单派活**（飞书、企微、钉钉、Slack、Teams）。

**2026-11-02 更正**：私有化部署已核实存在。官网有独立页面 `/solutions/private-deployment/`，写明 Docker Compose 承载服务端（Go backend、REST、WebSocket）、PostgreSQL 17 + pgvector、S3 兼容附件、`/livez` 健康检查，执行端是 install token 注册的 Computer 通过本地 service 连本机 Agent CLI。原文按「未核实」处理是因为当时只看了首页问答页，未访问该页面。详见 `docs/reports/2026-11-02-competitor-source-level-review.md` §2。

对照 Dravion：Task、Agent 配置、Crew、Autopilot、Computer **我们全有对应物**（`RelayAssignment`、`RelayRole`、群聊/移交、`RelayAutomation`、本机/服务端双调度）。**2026-11-02 更正**：设备注册与租约层已经实现（`apps/api/src/device-routes.ts` 的九个端点、`packages/contracts/src/device.ts` 的 `DeviceCapabilities`、`DravionKit` 的 `DravionRunner`），原文「没有设备注册表」的说法不成立；真实差距是能力描述太薄（只有 vendor、version、available 与目录列表），派发时无法按能力筛选。外部系统同步我们确实一个都没有。

### 轴 6 · 扩展体系：插件清单的权限分档

Orca 的 `orca-plugin.json`（manifest v2）值得整段看，它把「第三方扩展」这件事的安全边界做成了声明式的：

- `execution` 四档，**按所需权限从低到高**：`data`（主题/语法/翻译）< `declarative`（命令/快捷键/配方）< `sandboxed-ui`（面板）< `trusted-worker`（main、事件、hooks）。**超出档位的贡献直接校验失败**；
- 每类贡献有**数量上限**（面板 64、命令 256、事件 4、hooks 8、设置 64、状态栏 8），防滥用；
- `engines.orca` 版本门：老版本宿主拒载；
- 发布者身份从**仓库所有者**推导（像 Go module 用仓库路径命名），保留发布者 `stablyai/official/anthropic/openai/github` 和 `orca-` 前缀只许官方目录安装；
- `contributes.agentHarnesses` / `skills` / `mcpServers` / `taskSources` 先占位、**必须为空直到格式定义**——把未来的扩展点先锁住。

Dravion 的 `packs/*/pack.yaml` 已经有更细的东西——**工具级**的 `effect: read|write` 和 `approval: never`，这在语义上比 Orca 更精确（Orca 管的是插件整体，我们管到单个工具）。**我们缺的是外层那圈**：没有整体权限档、没有版本门、没有发布者身份、没有「技能/模板从哪来、谁签的」。

而 R41（按模块安装的自动化）、R42（流程模块）已经在往「别人写的模块装进我的客户端」走了，`RelaySkills.swift` 现在是**扫文件系统找 `SKILL.md`**，没有任何来源与权限声明。这条路走下去迟早要补这层。

### 轴 7 · 证据与可信

| | 做法 |
| --- | --- |
| Codeg | Token 用量（趋势、缓存命中率、活跃热力图、按目录/agent/模型/会话拆分、按 API 标价折算成本）；对话可 fork、可往运行中的轮次插话 |
| T3 Code | 模型级 eval（`evals/`） |
| Dravion | `RelayUsage`（用量与花费）、完成判定分策略（turn / receipt / verified，R24 设计）、回执与分支回执（R21/R23） |

这一轴 **Dravion 不落后，甚至更严**：Codeg 的用量统计更花哨（热力图、缓存命中率），但「完成判定」它没有我们这套三档语义。**别被热力图带跑**——那是展示，不是可信度。

---

## 3. Dravion 现在站在哪

按上面的轴，逐条对现状（引用真实文件，不是印象）：

| 轴 | 现状 | 差距 |
| --- | --- | --- |
| 执行器接入 | 4 个硬编码连接器（`Models.swift` `connections`） | **大**：缺执行器契约 |
| 能力表达 | 按连接器字符串分支（`Scheduler.swift`） | **中大**：缺能力表 |
| 会话/轮次 | `RelayRun` 一体 | 中：缺轮次层，但可增量加 |
| 并行隔离 | 无 worktree；只有手工额外授权目录 | **大** |
| 团队协作 | 员工有职责/记忆/时段/候补、群聊移交、派活（R19–R21、R37 已实现） | **领先**：HiFox 的商业化卖点我们有原型 |
| 外部系统 | 无 Jira/Linear/GitHub 同步 | 大，但**不该现在补** |
| 远程/移动 | 微信远程做「通知 + 确认」，不是完整手机端 | 中：够用，非优先 |
| 扩展体系 | `pack.yaml` 工具级 effect/approval；技能无来源声明 | 中：缺外层分档 |
| 证据与可信 | 三档完成判定、回执、用量 | 持平或领先 |

**反向提醒**：看完这五家容易产生「我们什么都缺」的错觉。实际上五家里没有一家有「员工有编制、有候补、有工作时段」这种东西——HiFox 的 Agent 是配置，Orca 的 Agent 是 CLI 进程，T3 Code 的 Agent 是 provider，Codeg 的 Agent 是 ACP 端点。**Dravion 的定位是「一支有编制的队伍」，不是「一个更好的 Agent 启动器」。** 借鉴时不能把这层定位借丢了。

---

## 4. 该借鉴什么

按「现在做值不值」排序，不按项目排序。

### P0 · 执行器契约（借 Codeg 的 ACP + T3 Code 的能力矩阵）

**借什么**：定义 `RelayExecutor` 协议——`capabilities`（表，不是 if）、`spawn/attach`、`events`（统一事件流）、`resume`（原生会话恢复）、`cancel`、`usage`。内置连接器改成这个协议的实现；ACP 作为其中一个实现，一次接入 Codeg/T3 Code 用得上的那一批 agent。

**为什么现在做**：`Scheduler.swift` 已经 2,087 行、开始出连接器分支。再拖，每加一个执行器都要改调度器内核。R26 本来就要求这件事，只是还没落到代码。

**落点**：`platforms/desktop/Sources/RelayCore/` 新增 `Executor/`（协议 + 能力表 + ACP 适配 + 现有 4 个连接器的实现），`Scheduler` 只依赖协议。

**代价**：真实工作量在 ACP 适配层（stdio JSON-RPC 与现有进程事件流的桥接）和 4 个老连接器的回归。**不是一周的事，但不做会一直付利息。**

**与现有约束的冲突**：无。不改界面、不动侧栏、不新增执行权威（执行权威仍是 Scheduler，只是它对下依赖协议而不是具体连接器）。

### P0 · 插件的权限分档（借 Orca 的 manifest）

**借什么**：`pack.yaml` 外层加 `execution` 档位（`data` / `declarative` / `ui` / `trusted`）、`engines.dravion` 版本门、`publisher`（从来源推导，保留名只许官方）、以及技能/模板的**来源与签名**字段。工具级的 `effect`/`approval` 保持不动——那比 Orca 细，是我们的优势。

**为什么现在做**：R41（按模块安装自动化）、R42（流程模块）已经在做「别人写的东西装进我的客户端」，而技能现在只是扫 `SKILL.md`。分档是要在**装第一个第三方模块之前**就定下来的，之后再加就要迁移。

**落点**：`packs/*/pack.yaml` 的 schema、`RelaySkills.swift` 的来源解析、安装前的校验。

**代价**：小到中。schema 与校验是纯函数，可测。

### P1 · Computer 注册表（借 HiFox 的执行主机概念）

**借什么**：把「本机 / 服务端 / 远程机器 / 容器」做成**可注册、可探测能力、可分配**的资源，而不是「本机调服务端」这一条硬连线。登记：主机标识、可达性、可用执行器、并发上限、归属（个人/空间）。

**为什么**：R18 的「服务端可以调用桌面端执行」现在没有设备这一层实体，等于每次调用都要现找。这也是 HiFox 唯一值得我们抄的结构性设计。

**落点**：`RelayCore` 新增 `ExecutionHost` 模型 + 注册与心跳；`Scheduler` 按主机能力派活。

**代价**：中。牵涉平台侧的注册接口，不只是桌面端。

### P1 · worktree 回收判据（借 Orca 的 `reclaim-space` 思路）

**只借判据，不借实现**：worktree 何时算「闲置可删」——没有运行中进程引用、HEAD 未移动、无改动/未跟踪文件、目录 mtime 超阈值；删前重新校验 Git 跟踪状态与目录身份；符号链接和含跟踪文件的目录一律保留。

**为什么**：如果做并行（轴 4），难点会从「创建」变成「回收」，Orca 踩过的坑写得非常清楚。现在不写代码，先把判据记在文档里，做并行那天直接用。

### P2 · 轮次显式化（借 T3 Code 的分层，但**不推倒** `RelayRun`）

**借什么**：只借「一轮 = 一次用户输入到一次收口」这个概念，给 `RelayRun` 加 `epoch`（R44 已计划）+ `turnIndex`，让轨迹面板能画返工分支，让 R43 的场景测试有轮次边界。

**不借**：四层实体拆分。理由见 §5。

### P2 · 会话移交（借 Codeg 的「session travels」）

Codeg：导入、搜索、续接各 agent 磁盘上的历史，**然后把它交给另一个 agent**。Dravion 有 Handoff 设计（R21），但只在员工之间移交**任务**，没有「把一段会话连同上下文交给另一个执行器」。等 P0 做完 ACP，这件事几乎是免费的（同一份统一事件流换个端点）。

---

## 5. 不该借鉴什么

### 1. 不推倒 `RelayRun` 去学 T3 Code 的四层实体

四层（AppThread / Run / ExecutionNode / ProviderThread）是对的，但迁移成本极高：`RelayRun` 现在是持久化格式（`state.json` 全量写）、是调度器的派发单位、是轨迹面板的数据源、是回执的挂载点。拆它等于同时改四个子系统，而 R43–R47 已经在现有模型上排了队。**增量加字段能拿到 80% 的收益，推倒只有 20% 的额外收益却要付 100% 的迁移风险。**

### 2. 不做 Orca 的 fan-out 五路比稿

看起来最酷，成本最不划算：一个任务 5 倍 token、5 个 worktree、5 份 diff，最后还要人来判哪份好——「自动选胜者」没有可靠判据。Dravion 有任务级预算和模型时段，用户对花费是敏感的。**可以借「同一任务多方案并排看」的展示，不要借自动 fan-out。**

### 3. 不现在做 HiFox 的 20+ 任务系统双向同步

这是团队协作平台的护城河，工作量是 N 个平台的 OAuth + 字段映射 + 冲突解决 + 增量同步，做完还是别人的形状。**如果一定要做一个，做 GitHub Issues**——代码任务的上下文本来就在仓库里，而这个仓库本来就托管在 GitHub。线性/Jira 等有真实需求再说。

### 4. 不学 Codeg 的「无限画布」

把对话、文件、终端、便签摊在一块无限画布上，是给「一个人盯多个会话」设计的。Dravion 的主界面是**工作台 + 任务会话**，画布会和 R40（工作流画布）打架。R40 的三列流程画布已经有明确语义（阶段推进），不需要一个自由摆放的无限平面。

### 5. 不学「十二套主题 / 桌面宠物」这类消费级装饰

R30 定死了「原有前端保持不变、配色不改」。这类东西是给开源增长用的，不是给工作流用的。

### 6. 不把「GitTree 上游有了」当成我们又发现新东西

`raylee-ai/lancer` 的 README 明确写了并行子分支/孙分支与父会话汇总。**这是我们 R38 第一版主动留待后续的部分**（`requirements.md` §9「实际返工分支、项目群汇总和时间轴回放继续留待后续」）。它是同一件事的下半场，不是新项目的新发现；优先级应按 R38 的延续排，不按「竞品有」排。

---

## 6. 许可证与复用边界

| 项目 | 许可证 | 本轮的处置 |
| --- | --- | --- |
| T3 Code | MIT | 可复用（保留版权声明 + 登记）；本轮**未拷贝代码**，只作设计参照 |
| Orca | MIT | 同上。manifest 字段语义可参照，**不拷贝其 schema 文件** |
| Codeg | Apache-2.0 | 可复用（保留 NOTICE）；ACP 是公开协议，**按协议实现，不抄它的适配层** |
| Lancer 上游 | MIT | 与现有 fork 同源，`docs/source-provenance.md` 已有条目；本轮无新增拷贝 |
| HiFox | 闭源商业产品 | **只作产品设计参照**。不反编译、不抓其前端资源、不复制文案 |

需要追加到 `docs/source-provenance.md` 的条目：T3 Code（MIT，已登记）、Orca（MIT，新增）、Codeg（Apache-2.0，新增）、HiFox（闭源，参考条目，无代码）。ACP 本身是协议规范，实现不受上述仓库许可证约束，但应在来源登记里写明「按 ACP 规范实现」。

---

## 7. 待拍板

1. **执行器契约（P0）现在做还是排到 H 阶段之后？** 现在做会碰 `Scheduler.swift` 这个 2,087 行的核心；不做则每加一个执行器都付利息。我倾向「先只抽协议 + 能力表，不接 ACP」，把风险压在一次性重构上，ACP 适配单独一期。
2. **插件分档（P0）要不要在 R41/R42 的模块安装落地之前插进来？** 我倾向要——顺序反了就要迁移。
3. **Computer 注册表（P1）是桌面端先做，还是等平台侧接口？** 它天然跨端，桌面端单独做会做成半成品。
4. **GitHub Issues 同步**要不要作为「外部系统」的第一个（且唯一一个）试点？我倾向先不做，等有真实任务流再定。
