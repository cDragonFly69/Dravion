# 五个编程 Agent 工作台的源码级复核，以及 Dravion 该借什么

2026-11-03 更新：本文保留历史报告。后续已纳入 EvoFlow，并复核运行实现、上游测试源码和 Dravion 基线；“只有三件事”“首次安装之前”等结论不再作为当前实施前提。最新入口是[六项目质量调研报告](2026-11-03-agent-workspaces-quality.md)，详细纠错见其配套研究。

日期：2026-11-02
范围：T3 Code、Lancer、Orca、HiFox、Codeg 五个项目的设计文档与契约文件；对照 Dravion 桌面端与设备租约层现有代码
结论：值得借的只有三件事，其中两件必须在装第一个第三方模块之前落地

## 1. 一句话结论

这五家解决的是同一个问题：怎么把别人写的 CLI Agent 接进来、在同一个界面里并行跑、并且不让它们的差异漏到上层。Dravion 解决的是另一个问题：让一支有编制的员工队伍长期把活干完、按策略收口。所以能借的不是它们的产品形态，而是它们为「接入多种执行器」被迫发明的那层抽象。真正该抄的三件是执行器能力表、能力缺失的显式降级、模块权限分档；其余要么我们已经有了，要么是别人的护城河。

## 2. 和今天早先那份调研的差别

先说明这次做了什么：没有运行这五个应用中的任何一个，没有拷贝任何代码。事实来源是仓库里的设计文档、JSON Schema、README，以及本仓库的 Swift 与 TypeScript 源码。上一份调研（`docs/research/agent-teams-comparison-2026-11-02.md`）主要按 README 写，这次有三处需要更正或加强。

**HiFox 的私有化部署是真的。** 官网有独立的私有化页面，写明了拓扑：Docker Compose 承载服务端（Go backend、REST、WebSocket、Vite 前端），PostgreSQL 17 加 pgvector，附件走 S3 兼容存储，执行端是成员电脑上注册过的 Computer，通过 install token 注册、由本地 service 连接本机 Agent CLI。上一份文档标「未核实」，这次可以确认。

**Dravion 不是「没有设备这一层」。** `apps/api/src/device-routes.ts` 已经有注册、列表、吊销、presence、长轮询租约、claim、heartbeat、events、outcome 九个端点；`packages/contracts/src/device.ts` 已经有 `DeviceCapabilities`。桌面端 `DravionKit` 也有对应的客户端。所以 HiFox 的 Computer 模型我们不是没有，是**有了骨架但能力描述太薄**：现在只记 `clients[]`（vendor、version、available）和 `directories[]`。上一份文档判「缺设备注册表」，这个结论要改。

**T3 Code 真正值钱的不是 README 上那句「11 组能力矩阵」。** 它有一整套 `docs/orchestration-v2/` 设计文档，八篇：能力系统、核心图与数据模型、实体 ID 与关联、功能生命周期、线程血缘与上下文移交、provider 切换与上下文交接、编排 MCP server、测试策略。这份东西的结构和 Dravion 的 E、H 阶段想做的事高度同构，而且它把「能力缺失怎么办」写成了可执行的策略表。这是本轮最大的收获。

## 3. 按能力轴对比

表格只写核实过的内容，括号里是证据位置。

| 能力轴 | T3 Code | Orca | Codeg | HiFox | Lancer | Dravion 现状 |
| --- | --- | --- | --- | --- | --- | --- |
| 执行器接入 | 一厂商一包，`packages/provider-*`，另有 `provider-acp`、`effect-acp` | 每 CLI 单独适配，差异收进终端分屏 | 全部走 ACP，任意 ACP agent 可加入 | Runtime 抽象，可注册自定义 ACP Runtime | 只接 pi | 5 个硬编码连接器（`Models.swift:763`） |
| 差异表达 | 11 组 capability 类型，adapter 启动时上报，带版本 | manifest 声明 `execution` 四档 | 以 ACP 规范为准 | 未公开 | 无 | 按 `connection.kind` 分支（`Scheduler.swift:188/219/494/1414/1774`） |
| 能力缺失 | 强制声明降级策略，UI 拿到类型化结果 | 超出档位直接校验失败 | 按协议能力协商 | — | — | 一句中文提示（`Scheduler.swift:495`） |
| 会话与轮次 | AppThread → Run → ExecutionNode，provider 会话 ID 只是引用 | 无显式轮次层 | Session 可导入、可移交 | Task 为主工作单元 | 父会话 + 子分支 + 孙分支 | `RelayRun` 一体，已有 `round`、`attempts`、`parentRunID` |
| 并行隔离 | worktree 概念在 source-control 包内 | 并行 worktree + 五路比稿 + 空间回收判据 | 待办在独立 worktree 无人值守跑 | 临时隔离模式（Git Worktree） | 会话分支 | 无 worktree，只有手工授权目录（`Scheduler.swift:472`） |
| 扩展权限 | 无第三方插件体系 | manifest v2：四档执行档、贡献数量上限、`engines` 版本门、发布者从仓库所有者推导 | 无 | 无 | 无 | `pack.yaml` 工具级 `effect`/`approval`，无外层档位 |
| 设备与远程 | devices、remote、t3-connect、tailscale 包 | 桌面 / 手机 / SSH | 桌面 / 自托管 / iOS / Android / IM | Computer 注册 + install token | macOS 为主 | 设备 + 租约已实现，能力描述薄 |

一句话读法：横着看会发现，**只有 T3 Code 和 Orca 把「差异」做成了数据；Codeg 把它交给协议；HiFox 交给执行主机；Lancer 干脆不做**。Dravion 现在把它写在了 if 里，这是唯一一个会随规模恶化而付利息的差距。

## 4. 该借鉴的五件事

### A. 执行器能力表与适配器契约（P0）

**借什么。** T3 Code 的 `ProviderCapabilities` 由十一组子结构组成：会话、线程、轮次、流、工具、审批、计划、子 Agent、上下文、检查点、身份。每组都是布尔或枚举，adapter 在会话启动时上报并带版本。配套的 `ProviderAdapter` 契约只有八个方法：取能力、开会话、确保线程、发轮次、可选 steering、中断、回应请求、读快照/回滚/分叉、推事件流，**可选方法必须由能力位守着才能调用**。

**我们现在的病在哪。** `Scheduler.swift` 里五处按 `connection.kind` 分支，其中三处是行为差异而不是展示差异：WorkBuddy 的 app 传输不许做非执行阶段、DeepSeek Harness 的额外目录不生效、Codex 的限流要单独识别。这类判断散在调用点上，意味着每加一个执行器就要重新审一遍这五处，漏一处就是「点了没反应」。

**落点。** `RelayConnection` 增加 `capabilities`（先取 Dravion 真实用到的子集：原生会话恢复、流式工具事件、审批回调、取消、用量、缓存命中、MCP 配置注入、限流信号、可写目录范围），`Scheduler` 里那五处改成查表。契约侧把 `DeviceClient` 扩成同一张表的线上投影，租约派发按能力过滤。T3 Code 的 `docs/internals/adding-a-provider.md` 可以直接当「新增执行器验收清单」的骨架。

**代价。** 抽表和改五处判断是小工程，属于一天到两天。真正贵的是给每个现有连接器如实填能力位，填错比不填更糟，需要逐个跑一遍验证。

### B. 能力缺失必须显式降级，而不是报错或假装支持（P0）

**借什么。** T3 Code 给每种能力缺失写了策略：不支持中断就在允许时停会话、否则标 unsupported；不支持分叉就用应用侧投影做合成分叉；不支持审批就在既定沙箱策略下跑、不给审批 UI；不支持嵌套检查点就只记根轮次。原则是一句话：**UI 应该收到类型化的能力结果，而不是 provider 的报错。**

**我们现在的病在哪。** 最典型的是 `Scheduler.swift:495` 那句「DeepSeek Harness 只能写任务目录本身，额外授权的目录不生效，要改请换给 Claude、Codex 或 WorkBuddy」。这句话本身写得挺诚实，但它是一段硬编码中文，出现在用户已经点了授权之后。等价的能力声明应该出现在用户点授权之前，让按钮本身带上「该执行器不支持」的原因。

**落点。** 能力表之上加一层 `RelayDegradation`：能力位为假时返回「不可用 + 原因 + 建议替代执行器」，界面按它置灰并显示原因。同一段中文文案从调度器搬到能力表，只留一处。

**代价。** 小。前提是 A 先做，否则没有地方挂。

### C. 模块与插件的权限分档（P1，但顺序不能反）

**借什么。** Orca 的 `orca-plugin.json` v2 有四件东西值得整段搬语义：`execution` 四档按权限从低到高（data 数据类、declarative 命令快捷键、sandboxed-ui 面板、trusted-worker 主进程与 hooks），**贡献超出档位直接校验失败**；每类贡献有数量上限（面板 64、命令 256、事件 4、hooks 8）；`engines.orca` 版本门让老宿主拒载；发布者身份从仓库所有者推导，保留名只许官方目录安装。它还把未来扩展点（agentHarnesses、skills、mcpServers、taskSources、connections、sidebarCards）先占位、**强制为空直到格式定义**。

**我们现在的病在哪。** `pack.yaml` 的工具级 `effect: read|write|execute` 加 `approval` 比 Orca 更细，这是我们的优势，不能丢。缺的是外面那一圈：没有整体执行档、没有版本门、没有发布者与来源、没有数量上限。而 R41（按模块安装的自动化）、R42（流程模块）已经在做「别人写的东西装进我的客户端」，`RelaySkills.swift` 现在只是扫文件系统找 `SKILL.md`。

**落点。** `packs/*/pack.yaml` 外层加 `execution` 档、`engines.dravion` 版本门、`publisher` 推导规则；技能与自动化模块安装前校验来源与档位。

**代价。** 中偏小，纯函数加校验，可测。**顺序要求：必须在装第一个第三方模块之前定下来，反了就要迁移已装模块。**

### D. 轮次与血缘显式化，但不推倒 `RelayRun`（P2）

**借什么。** 只借两个概念：`Run.ordinal`（第几轮，用户可见的计数单位）和 `ContextTransfer`（fork、执行器切换、子 Agent 共用的来源点记录，先记血缘，真正的解析推迟到下一轮开始时）。T3 Code 的不变量里有一条直接适用于我们：**子执行的完成永远不关闭父轮次。**

**我们现在的病在哪。** `RelayRun` 同时是会话、轮次、派发单位、持久化格式、轨迹数据源和回执挂载点。R43 到 R47 五个新能力全都要往它身上挂字段，它会越来越胖。但拆成四层要同时改持久化、调度、轨迹面板和回执四个子系统，而 H 阶段已经排在现有模型上了。

**落点。** 增量加 `turnIndex` 和 `lineage`（fork 来源、覆盖轮次范围、移交方式），不动持久化格式的其余部分。好处是 R38 轨迹面板留待后续的「返工分支」有了数据基础，H3 的目标续跑也有了轮次边界。

**代价。** 小。收益是让后续五个需求有地方挂，不是立刻可见的功能。

### E. 设备从「登记的机器」变成「可查询能力的执行资源」（P2）

**借什么。** HiFox 的分工表述最干净：服务端只做协作与分派，本地 service 负责连本机 CLI 并执行，Computer 用 install token 注册，代码变更保持隔离、由团队审核后交付。私有化拓扑也给了一份可执行的清单：Compose、PG 17 + pgvector、S3 兼容附件、`/livez` 健康检查。

**我们现在的病在哪。** 注册和租约都有了，但 `DeviceCapabilities` 只有 vendor 列表和目录列表，派发时无法回答「这台机器上的 Codex 现在能不能跑、支不支持恢复会话、额度时段是否可用」。`DeviceClient.available` 是个布尔，语义是「模型时段内且没超额」，这已经是对的思路，只是没扩成完整能力表。

**落点。** 把 A 的能力表复用到 `DeviceCapabilities`，服务端派发前按能力过滤，桌面端 presence 上报真实能力。不新增实体，只加字段。

**代价。** 中。跨桌面端与 API 两侧，但要和 A 一起设计，分开做会做两遍。

## 5. 明确不借鉴的四件

**Orca 的五路 fan-out 比稿。** 一个任务五倍 token、五个 worktree、五份 diff，最后还要人来判哪份好，「自动选胜者」没有可靠判据。Dravion 有任务级预算和模型时段，用户对花费敏感。可以借「同一任务多方案并排看」的展示，不要借自动 fan-out。

**HiFox 的二十多个任务系统双向同步。** 这是协作平台的护城河，工作量是每个平台一套 OAuth、字段映射、冲突解决和增量同步，做完还是别人的形状。真要做，只做 GitHub Issues 一个，因为代码任务的上下文本来就在仓库里。

**Codeg 的无限画布与消费级装饰。** 给「一个人盯多个会话」设计的东西，会和 R40 的三列流程画布抢语义。十二套主题这类装饰与 R30「原有前端不变」冲突。

**T3 Code 的 source-control 全家桶与四层实体推倒重来。** 它有 GitHub、GitLab、Bitbucket、Azure DevOps、Forgejo、GitCafe 六套源码托管适配，加 ssh 和 tailscale 两个包，仓库 691 MB。这是广度优势，不是我们缺的东西。四层实体同理：增量加字段能拿八成收益，推倒要付全部迁移风险。

## 6. 已确认但优先级往下压的

**ACP 本身。** 五家里两家（Codeg 全量、T3 Code 有 `provider-acp` 包）都用它当接入边界，说明它是事实标准，R26 也早就写了。但它不是这轮的新发现，而且它的价值完全依赖能力表：没有能力表，接进来二十个 agent 也只是把「不知道它能干什么」放大二十倍。所以顺序是 A 在前、ACP 在后。

**会话移交。** Codeg 的「导入、搜索、续接，然后交给另一个 agent」确实漂亮。等 A 做完，同一份统一事件流换个端点，这件事几乎是免费的。现在做等于先造两套。

**模型级 eval。** T3 Code 有 `evals/`。Dravion 的 turn / receipt / verified 三档完成语义在可信度这一轴上不落后，eval 属于锦上添花。

## 7. 需要你拍板的三件事

**能力表什么时候做。** 现在做只碰 `Scheduler.swift` 和 `RelayConnection`，两三天；等 H 阶段一起做，要同时动 H2 工具白名单、H3 续跑、H4 值班心跳三处。我倾向现在做，而且只做表加改五处判断，不接 ACP。

**模块权限分档要不要插在 R41、R42 前面。** 我倾向要。模块安装一旦对外开放，档位再补就要迁移已经装上的模块。

**设备能力表是这轮一起做还是留到 E7。** 它和 A 共用一张表，一起设计几乎免费；分开做要设计两遍。但设备侧跨桌面端和 API，会拖慢 A 的合入。我倾向 A 先落桌面端，能力表结构按将来要上线上报的形状设计，E7 再接服务端。

## 8. 怎么自己复核

仓库元数据与文档清单（需要能访问 GitHub API）：

```sh
curl -sS https://api.github.com/repos/pingdotgg/t3code/contents/docs/orchestration-v2
curl -sS https://api.github.com/repos/stablyai/orca/contents/docs/schemas/plugins
curl -sS https://api.github.com/repos/spacering-net/codeg/contents/docs
```

T3 Code 的能力系统原文（284 行）：

```sh
curl -sS -H "Accept: application/vnd.github.raw" \
  https://api.github.com/repos/pingdotgg/t3code/contents/docs/orchestration-v2/provider-capability-system.md | less
```

Orca 的 manifest 语义（`orca-plugin.v2.schema.json` 53 KB，另有 `docs/reference/plugin-manifest.md`）：

```sh
curl -sS -H "Accept: application/vnd.github.raw" \
  https://api.github.com/repos/stablyai/orca/contents/docs/reference/plugin-manifest.md | less
```

Dravion 侧的三处事实：

```sh
grep -n "connection.kind ==" platforms/desktop/Sources/RelayCore/Scheduler.swift
sed -n '755,775p' platforms/desktop/Sources/RelayCore/Models.swift
sed -n '12,25p' packages/contracts/src/device.ts
```

## 9. 参考

- 上一份按 README 写的横向对比：`docs/research/agent-teams-comparison-2026-11-02.md`
- 来源登记（五个来源均已有条目）：`docs/source-provenance.md` 的 REF-T3CODE、REF-ORCA、REF-CODEG、REF-HIFOX、SRC02
- 需求落点：R13（源码复用优先）、R26（执行器能力统一表达）、R41、R42、R43 到 R47
- 外部文档：
  - https://github.com/pingdotgg/t3code/tree/main/docs/orchestration-v2
  - https://github.com/stablyai/orca/blob/main/docs/reference/plugin-manifest.md
  - https://github.com/spacering-net/codeg
  - https://hifox.com/solutions/private-deployment/
  - https://github.com/raylee-ai/lancer

---

本轮只写报告，没有改任何代码，也没有导入任何源码。涉及的文件都是只读核对；下一步是否开工取决于第 7 节的三件事怎么定。
