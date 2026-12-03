# K 个人知识库开发文档

> 状态：需求与方案已确认（2026-11-01）；**K0、K1 已完成（2026-11-01），阅读工作台已落地并通过自动化及离屏布局验证（2026-11-02），实际鼠标点击验收仍受 Mac 锁屏阻塞；K2 未开始**。对应需求 R31–R36，决策 ADR-037–039。
> 平台：桌面端（`platforms/desktop`，本机权威）＋ ③ Dravion API（K5 账号同步）。

## 0. 结论

Dravion 增加一个**只属于用户本人、绑定 Dravion 账号**的知识库。它同时是：

1. **用户的第二大脑**：对话、提问、开发中遇到的问题、分析过的抖音视频、GitHub 开源项目、Skill／工具，凡是有价值的都**自动入库，不需要用户确认**（R32、ADR-038）。
2. **员工的共享记忆**：所有数字员工干活前自动带上相关知识，也能通过 MCP 工具随时查、随时写回（R34、ADR-039）。
3. **随时可用的成长工具**：搜索与问答、按主题和时间线浏览、面试题与间隔复习、每周成长回顾（R35）。

存储采用 **Markdown 卡片文件 ＋ 本机 SQLite 索引（全文＋向量）**，本机是唯一可写权威，登录账号后同步到平台做多设备与备份（ADR-037）。

## 1. 目标与需求

| 需求 | 内容 | 原话 | 阶段 |
| --- | --- | --- | --- |
| R31 | Dravion 专属个人知识库，跟用户账号绑定；服务开发、面试、个人成长与认知 | “这个知识库是独属于 Dravion 的……跟自己账号可绑定在一起的。方便我以后在开发，或者实际面试，对个人成长以及个人的认知会有所帮助” | K0、K5 |
| R32 | 自动入库，不找用户确认；对话、用户的询问、开发问题、任务结果都可纳入 | “凡是觉得有价值的知识和东西，都可以纳入知识库，包括跟我的对话，我的询问”；“入库不需要找我确认，自己入库即可” | K1、K2 |
| R33 | 分析型采集：抖音视频、Skill 及其他工具、GitHub 开源项目 | “让他去分析这个抖音视频，skill 或者其他的东西，分析 github 上面的开源项目，还有对应的开发中遇到的问题” | K3 |
| R34 | 员工可复用知识库 | “主要是员工可以复用” | K4 |
| R35 | 用户随时可用：搜索、问答、浏览、面试、成长回顾 | “也可以随时使用” | K1、K4 |
| R36 | 账号绑定与多设备同步 | “跟自己账号可绑定在一起” | K5 |

### 1.1 默认取值（用户未单独指定，可在设置里改）

| 项目 | 默认 | 说明 |
| --- | --- | --- |
| 存储格式 | Markdown 卡片＋SQLite 索引 | 卡片可用 Obsidian 直接打开；导出就是文件夹 |
| 同步时机 | 先本机（K0–K4），K5 接账号同步 | 未登录也能完整使用 |
| 整理模型 | 设置里选一个员工作“知识整理员”，默认用 DeepSeek API 连接 | 遵守模型时段规则和每日预算 |
| 嵌入模型 | 任一 OpenAI 兼容 `/embeddings` 的 API 连接 | 没配置时只用全文检索，功能不降级为不可用 |
| 视觉模型（视频分析） | 设置里选一个支持图片输入的 API 模型 | 未配置时视频只做转写和元数据 |

## 2. 用户流程

### 2.1 自动入库（不确认）
- 用户在私聊、群聊、微信远程、新建任务时说的话与员工的回答，全部作为**原始资料**归档；整理员在每轮结束后提炼出有价值的卡片直接入库。
- 开发任务里出现“失败 → 修复”，自动生成**问题复盘卡**（现象、原因、解决、教训、涉及文件）。任务完成时生成**交付摘要卡**。
- 用户在任意对话里说“记下来：…”，原文立即入库（不经过价值判断）。
- 自动入库的每一次新增、合并、修改都留**修订记录**，可在“入库记录”里撤销；用户删除的内容不会被自动重新加入（墓碑记录）。

### 2.2 分析型采集
- 在任意对话里发 **抖音／视频链接**、**GitHub 仓库链接**、**Skill 文件或工具文档**，或说“分析一下 …”，由对应采集器分析并入库，完成后在对话里回一句摘要和卡片链接。
- 也可以在知识库页面点“采集”粘贴链接或拖入文件。

### 2.3 随时使用
- 侧栏外层导航新增“知识库”（与群聊、员工并列），页面分：**问答与搜索**、**浏览**（类型／标签／项目／时间线）、**面试**、**成长**、**入库记录**、**设置**。
- 任意对话里也能问：“知识库里关于 X 有什么”“我之前遇到过 Y 吗”“出 10 道关于 Z 的面试题”。
- 卡片详情显示正文、来源原文（可展开）、关联卡片、修订历史；可编辑、删除、合并。

### 2.4 员工复用
- 员工每次被调用前，Dravion 按这次的请求自动检索，把最相关的几张卡片作为“相关知识”带上（有 token 上限，可关闭）。
- 支持 MCP 的客户端（Claude Code、Codex、OpenCode）可以主动调用 `knowledge_search`／`knowledge_get`／`knowledge_add` 等工具。
- 豆包 App、WorkBuddy App 这类直连员工只用自动带入，它们的回答照常进入采集。

## 3. 复用来源（先找再写）

| 来源 | 许可证 | 用法 | 状态 |
| --- | --- | --- | --- |
| Lancer `packages/video-learn-process`（本机 `test/`） | MIT | 视频学习门控流程：`download.ok → media.ok → analysis.ok`、帧清单、分析回执、六种错误码；按其契约在 RelayCore 实现采集器 | 已核对本机源码；导入时登记 |
| Lancer 豆包桥（已在 `Helpers/DoubaoBridge`） | MIT | 不直接用于知识库；豆包员工的回答经采集管道入库 | 已导入 |
| Mem0（`mem0ai/mem0`） | Apache-2.0 | 采纳其记忆提炼与更新决策（ADD／UPDATE／DELETE／NOOP）的提示词与流程，移植为 Swift；不引入 Python 运行时 | 许可证已查证；导入时登记版本与文件 |
| sqlite-vec（`asg017/sqlite-vec`） | MIT 或 Apache-2.0 | SQLite 向量检索扩展，作为 C 源码编入 | 许可证已查证；仍是 v1 前版本，导入时固定版本号 |
| SQLite FTS5 | 公有领域（系统自带） | 全文检索，中文用 trigram 分词 | — |
| FSRS（`open-spaced-repetition/swift-fsrs`，备选 `4rays/swift-fsrs` MIT） | 官方仓库许可证待核对 | 面试题间隔复习调度 | 导入前核对许可证 |
| Basic Memory（`basicmachines-co/basic-memory`） | AGPL-3.0 | **只做设计参考**（Markdown＋WikiLink＋观察／关系的卡片格式、MCP 工具命名）；按 ADR-010 不拷代码 | 许可证已查证 |
| Khoj | AGPL-3.0 | 只做设计参考 | — |
| yt-dlp | Unlicense | 视频下载，作为外部可执行程序调用 | 需要用户安装 |
| ffmpeg／ffprobe | LGPL／GPL | 媒体探测与抽帧，只作为外部程序调用，不链接 | 需要用户安装 |
| whisper.cpp | MIT | 本机语音转写（可选；未安装时改用 API 转写或跳过） | 可选 |

导入任何源码前按 `docs/development-guidelines.md` 再次核对版本和许可证，并登记到 `docs/source-provenance.md`。

## 4. 架构与权威

```
采集入口（对话轮次／任务事件／“记下来”／链接／文件）
        │  RelayKnowledgeCapture（队列，持久化）
        ▼
原始资料 Source（不可变，带 sha256）──► 整理员提炼（Mem0 式决策：新增／更新／合并／忽略）
        │                                   │
        ▼                                   ▼
 sources/<id>/                       cards/<type>/<yyyy>/<slug>-<id>.md  ◄─ 用户编辑
        └──────────────► index.sqlite（FTS5＋sqlite-vec＋关系＋修订＋任务队列）
                                   │
          ┌────────────────────────┼─────────────────────────┐
          ▼                        ▼                         ▼
 知识库页面（问答／浏览／面试／成长）  员工自动带入（RelayContextPacket）   MCP 服务 DravionKnowledgeMCP
                                                                     （Claude Code／Codex／OpenCode）
                                   │
                                   ▼ K5
                    Dravion API /v1/knowledge/*（按账号，多设备）
```

- **权威（ADR-037）**：本机 `RelayKnowledgeStore` 是唯一可写权威，单写者（与 E 的后台宿主同一模式）。MCP 服务、页面、采集器都经它读写，不直接改文件。平台副本是同步镜像，不是第二份可写真相；冲突按修订号处理。
- **数据目录**：`<RelayHostPaths.root>/knowledge/<accountKey>/`。未登录时 `accountKey = local`；首次绑定账号时由用户点“绑定到当前账号”把 `local` 归入该账号（只问这一次）。
- **写卡片文件**：先写临时文件再原子替换；索引事务提交后才算入库。启动时校验文件与索引，用户在外部编辑器改过的卡片会重新索引。
- **成本控制**：采集队列按“知识整理员”的模型时段和每日 token 预算执行（默认每日 300k tokens，可改），超出预算就排到第二天，不丢弃；“记下来”不受预算限制（不调模型）。

## 5. 数据契约

### 5.1 原始资料 `KnowledgeSource`
| 字段 | 说明 |
| --- | --- |
| `id` | `src_` + ULID |
| `kind` | `conversation`、`question`、`task`、`problem`、`video`、`repo`、`skill`、`file`、`web`、`note` |
| `origin` | 来源定位：会话／群聊／任务 ID，URL，文件路径 |
| `capturedAt`、`author` | 时间；`user`、员工 ID 或 `system` |
| `contentPath`、`sha256` | 原文文件与哈希（文本、转写、README 快照、帧清单等） |
| `meta` | 视频：标题、作者、时长、帧清单、分析回执；仓库：URL、提交、许可证、星数 |
| `allowedUse` | 视频等外部内容：`personal-learning`（默认） |

### 5.2 卡片 `KnowledgeCard`（Markdown＋YAML 头）
```markdown
---
id: kc_01J...
type: problem          # concept | qa | problem | project | video | skill | insight | delivery | review
title: Codex App Server 断开后不能换命令行重跑
tags: [codex, 调度, 幂等]
project: Dravion
sources: [src_01J..., src_01J...]
links: [kc_01J...]      # 关联卡片（WikiLink 同步）
importance: 0.8         # 整理员打分 0–1
createdBy: knowledge-curator
revision: 3
createdAt: 2026-11-01T20:30:00+08:00
updatedAt: 2026-11-02T09:10:00+08:00
---
## 现象
…
## 原因
…
## 解决
…
## 教训
…
```
各类型的固定小节：

| 类型 | 小节 |
| --- | --- |
| `concept` 概念 | 一句话定义、要点、例子、易混淆 |
| `qa` 问答／面试题 | 问题、答案要点、追问、出处 |
| `problem` 问题复盘 | 现象、原因、解决、教训、涉及文件 |
| `project` 开源项目分析 | 定位、架构、亮点、可复用点、许可证、与 Dravion 的关系 |
| `video` 视频要点 | 核心观点、步骤／方法、关键帧引用、可借鉴做法 |
| `skill` 技能／工具 | 用途、用法、适用场景、坑 |
| `insight` 观点／认知 | 观点、依据、变化（与旧观点的对照） |
| `delivery` 交付摘要 | 目标、改动、验证、遗留 |
| `review` 周期回顾 | 本期学到的、反复出现的问题、下一步 |

### 5.3 索引表（`index.sqlite`）
`cards`、`sources`、`card_sources`、`links`、`tags`、`revisions`（每次自动或手动修改的前后内容与原因）、`tombstones`（用户删除过的指纹，防自动复活）、`fts_cards`（FTS5 trigram）、`vec_cards`（sqlite-vec）、`capture_jobs`（状态、重试、预算）、`reviews`（FSRS 复习状态）、`usage`（采集用量）。

## 6. 采集管道（R32、R33）

### 6.1 通用流程
1. 入口产生 `CaptureJob(kind, origin, payload)` 并持久化；同一来源用指纹去重（例如同一轮对话只采一次）。
2. 写原始资料（先遮掉密钥：`RelayStore.redact` 加通用密钥正则）。
3. 整理员按类型提示词提炼出 0–N 张候选卡，并给出 `importance`。低于阈值（默认 0.35）只留原始资料、不出卡。
4. **去重与合并（Mem0 方式）**：每张候选卡先检索相似卡（向量＋标题全文），由整理员在 `ADD`／`UPDATE`／`MERGE`／`NOOP` 中选择；`UPDATE`／`MERGE` 写修订记录。命中墓碑的不再新增。
5. 写卡片文件、更新索引、建立关联；在“入库记录”出现一条，可撤销。

### 6.2 各采集器
| 采集器 | 触发 | 产出 |
| --- | --- | --- |
| 对话 | 私聊／群聊／微信远程每轮结束；新建任务的目标 | 原始资料必存；问答卡、观点卡、概念卡 |
| 用户的提问 | 同上（用户消息单独标注为 `question`） | 问答卡（问题按用户原话） |
| 开发问题 | 任务事件里“失败／测试不通过 → 后续成功”；员工报告里的根因 | 问题复盘卡 |
| 任务交付 | 任务完成（`completed`／`partial`） | 交付摘要卡；关联项目卡 |
| GitHub 项目 | 对话或页面里的仓库链接 | 浅克隆到采集缓存（只读），读 README、目录树、依赖清单、LICENSE、关键入口文件，生成项目分析卡；缓存 7 天后清理 |
| Skill／工具 | `SKILL.md`、技能文件夹、工具文档、`RelaySkills` 里启用的技能 | 技能卡 |
| 抖音／视频 | 视频链接或本地视频文件 | 按 Lancer 门控：`download.ok`（yt-dlp，哈希）→ `media.ok`（ffprobe、ffmpeg 抽帧）→ 转写（whisper.cpp 或 API）→ `analysis.ok`（视觉模型，帧引用必须属于已抽帧集合）；失败用六种错误码说明，不签发下游门控 |
| 手动 | “记下来：…”、页面粘贴、拖入文件、网页链接 | `note` 原始资料＋对应卡片（“记下来”不经价值判断） |

### 6.3 外部内容合规（C5）
只处理用户自己提供的链接；不绕过登录、验证码和风控；需要登录才能下载时明确报错，让用户自己下载后拖入文件。来源与 `allowedUse` 留在原始资料里。

## 7. 员工复用（R34、ADR-039）

### 7.1 自动带入
- 每次调用员工前（调度器各阶段、员工私聊／群聊／后台工作），用这次的请求（目标、子任务、用户消息）检索：向量与全文混合排序，再按项目、时间新近度加权。
- 取前 N 张（默认 5 张、合计不超过 1,500 tokens），以“相关知识（来自你的知识库）”块放进 `RelayContextPacket`，内容没变的块不重复发送，遵守现有“省 token”规则。
- 开关：调度设置里的全局开关、每位员工的开关、每个任务新建时可关。

### 7.2 MCP 工具（`DravionKnowledgeMCP`）
- 独立可执行目标（stdio），只读写当前账号的知识库，通过本机单写者接口提交写入。
- 工具：`knowledge_search(query, type?, project?, limit?)`、`knowledge_get(id)`、`knowledge_related(id)`、`knowledge_recent(days?)`、`knowledge_add(title, type, body, tags?, sources?)`（写入记 `createdBy=<员工>`，同样走去重合并）。
- 接入：Claude Code 的 `--mcp-config` 只放这一个服务（仍保持 `--strict-mcp-config`）；Codex 在禁用其他 MCP 的同时启用它；OpenCode 写进其 `mcp` 配置。DeepSeek Harness 视其 MCP 支持情况接入，不支持时只用自动带入。

### 7.3 写回
员工的最终回复、问题报告和交付都会经采集管道自动入库；员工也可以用 `knowledge_add` 主动记录。

## 8. 随时使用（R35）

| 页面 | 内容 |
| --- | --- |
| 问答与搜索 | 输入问题：先检索，再由整理员（或用户选的员工）基于卡片回答，回答里每个要点带卡片引用，可点回原文 |
| 浏览 | 按类型、标签、项目、时间线；卡片详情含来源原文、关联卡片、修订历史；编辑、删除、合并 |
| 面试 | 从问答卡、项目分析卡、问题复盘卡生成题目；FSRS 安排每日复习；“模拟面试”让一位员工用知识库当面试官，结束后把薄弱点写回成卡片 |
| 成长 | 每周回顾（作为 E4 后台工作的 Routine，默认周日 21:00）生成 `review` 卡；主题地图、入库趋势、反复出现的问题 |
| 入库记录 | 最近自动入库／合并／修改，逐条可撤销；采集失败与原因；今日预算用量 |
| 设置 | 知识整理员、嵌入模型、视觉模型、每日预算、价值阈值、排除的项目或群聊、自动带入开关、导出、账号绑定与同步 |

界面遵守 `platforms/desktop/AGENTS.md` 的界面规范：侧栏单色 Phosphor 图标（如 `books`／`brain`，按规则同时拷贝 regular 与 duotone），主页面黑色正文，分类用 `RelayPalette` 柔和色，弹层用 `model.present`，不使用 `.sheet`。

## 9. 隐私与安全
- 知识库只属于当前账号；本机文件权限 `0700`；同步走设备凭据（D6），平台按账号隔离。
- 入库前遮掉密钥（API Key、令牌、钥匙串内容、`.env` 值）；不采集 `.env`、密钥文件、数据库文件。
- 排除名单：用户可排除某些项目、群聊或员工的内容；“忘记”命令删除卡片和原始资料并写墓碑。
- 导出：一键导出为 Markdown 文件夹（含 sources），可以直接用 Obsidian 打开。

## 10. 代码落点

| 位置 | 内容 |
| --- | --- |
| `platforms/desktop/Sources/RelayCore/Knowledge/` | `KnowledgeModels.swift`、`KnowledgeStore.swift`（单写者、文件＋索引）、`KnowledgeIndex.swift`（FTS5＋sqlite-vec）、`KnowledgeCapture.swift`（队列与采集器）、`KnowledgeCurator.swift`（提炼与 Mem0 式决策）、`KnowledgeRetrieval.swift`（混合检索与知识包）、`KnowledgeVideo.swift`（Lancer 门控流程）、`KnowledgeRepo.swift`、`KnowledgeReview.swift`（FSRS） |
| `platforms/desktop/Helpers/KnowledgeMCP/` | `DravionKnowledgeMCP` stdio 服务 |
| `platforms/desktop/Sources/Relay/Knowledge/` | 知识库页面各视图；侧栏 `RelayNav.primary` 增加“知识库” |
| `platforms/desktop/third_party/sqlite-vec/` 或 SwiftPM 目标 | sqlite-vec C 源码（固定版本，登记来源） |
| `apps/api/src/knowledge-routes.ts`、`packages/db`、`packages/contracts` | K5 同步接口、表结构、契约 |
| `docs/source-provenance.md` | 每批导入登记 |

## 11. 分阶段任务与退出条件

| 阶段 | 任务 | 退出条件 |
| --- | --- | --- |
| **K0 骨架** | 数据模型与目录；`RelayKnowledgeStore` 单写者；Markdown 读写（YAML 头）；SQLite 表与迁移；FTS5 trigram；修订与墓碑；导出；账号键（`local`） | 单元测试覆盖：写卡→索引→检索、外部编辑重新索引、撤销修订、墓碑阻止复活、导出可被 Obsidian 读取（结构校验） |
| **K1 随时可用** | 侧栏“知识库”与页面（搜索、浏览、卡片详情、编辑删除合并、入库记录）；“记下来”命令（私聊、群聊、微信远程）；手动采集（粘贴、拖入、网页链接） | 打包运行，截图核对浅色与深色；在私聊里说“记下来：X”后页面能搜到 X；删除后不再出现 |
| **K2 自动采集** | 采集队列与预算；知识整理员；对话／提问／开发问题／交付摘要采集器；Mem0 式去重合并；嵌入与向量检索（未配置时降级全文） | 真实跑一段私聊和一个包含失败重试的任务，自动出现问答卡和问题复盘卡；同一知识第二次出现时是合并而不是重复；预算用尽时排到次日 |
| **K3 分析型采集** | GitHub 仓库分析；Skill／工具分析；抖音／视频（yt-dlp、ffprobe／ffmpeg、转写、视觉模型、门控与错误码） | 用一个公开 GitHub 仓库生成项目卡（含许可证）；用一个用户提供的抖音链接走完三道门控并生成视频卡；缺 yt-dlp 时报 `E_PROBE_MISSING` 而不是假成功 |
| **K4 员工复用与成长** | 自动带入知识包（含省 token 规则）；`DravionKnowledgeMCP` 与 Claude Code／Codex／OpenCode 接入；员工写回；问答页；面试题与 FSRS；模拟面试；每周回顾 Routine | 员工执行时执行记录里能看到带入的卡片；Claude Code 与 Codex 各真实调用一次 `knowledge_search`；复习队列按 FSRS 排期；回顾卡按时生成 |
| **K5 账号同步** | `/v1/knowledge/*`（设备凭据鉴权，按账号隔离）；Postgres 表；附件进对象存储；增量同步与冲突；`local` 归入账号；第二台设备恢复 | 两个本机数据目录模拟两台设备，增删改互相同步；冲突保留双方修订；断网期间本机照常使用 |

每个阶段结束后更新本文件“完成记录”，并按根目录 `AGENTS.md` 跑验证。

## 12. 验收矩阵

| 编号 | 验收内容 | 需求 |
| --- | --- | --- |
| KAC01 | 未登录也能完整使用知识库；数据只在本账号目录 | R31 |
| KAC02 | 卡片文件是合法 Markdown＋YAML，外部编辑后自动重新索引 | R31 |
| KAC03 | 对话轮次结束后无需确认自动入库，入库记录可撤销 | R32 |
| KAC04 | 用户的提问单独标注并能生成问答卡 | R32 |
| KAC05 | “记下来：…”立即入库且不调用模型 | R32 |
| KAC06 | 失败→修复的任务自动生成问题复盘卡，含原因和涉及文件 | R32 |
| KAC07 | 重复知识被合并，修订记录完整；删除的不会自动复活 | R32 |
| KAC08 | 采集遵守整理员的模型时段与每日预算，超预算延后不丢 | R32 |
| KAC09 | 密钥在入库前被遮掉；排除名单生效 | R32、R31 |
| KAC10 | GitHub 仓库分析卡包含架构、可复用点和许可证 | R33 |
| KAC11 | 视频分析三道门控按顺序成立，帧引用合法；任一失败给出六种错误码之一，不签发下游门控 | R33 |
| KAC12 | Skill／工具分析生成技能卡 | R33 |
| KAC13 | 员工调用前自动带入相关卡片，受 token 上限约束，未变化的块不重复发送 | R34 |
| KAC14 | Claude Code、Codex 能通过 MCP 检索与写入知识库；其他 MCP 仍被禁用 | R34 |
| KAC15 | 豆包、WorkBuddy 等直连员工的回答也进入采集 | R34 |
| KAC16 | 问答页回答带卡片引用，可点回原文 | R35 |
| KAC17 | 面试题按 FSRS 排期，模拟面试结束后薄弱点写回 | R35 |
| KAC18 | 每周回顾按时生成 `review` 卡 | R35 |
| KAC19 | 界面符合桌面端界面规范，浅色与深色截图核对 | R35 |
| KAC20 | 账号同步多设备一致，冲突保留修订；断网可用 | R36 |
| KAC21 | 一键导出可被 Obsidian 打开 | R31 |
| KAC22 | 现有功能（任务、群聊、员工、连接器、额度、时段）回归通过 | R29 |

## 13. 验证命令

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py   # RelayCore 测试（本机命令行工具链加载不了 SwiftUI 宏，需用 Xcode 工具链）
python3 Scripts/bundle.py                                                          # 打包签名
cd ../.. && npm run verify                                                          # K5 起：边界、许可证、类型检查、测试
```
界面改动后打包运行，截图核对浅色与深色；真实采集验收用临时目录和用户提供的链接，测试完删除临时目录。

## 14. 风险

| 风险 | 应对 |
| --- | --- |
| 自动入库产生大量低价值卡片 | 价值阈值、去重合并、入库记录可撤销、墓碑；每周回顾里提示清理 |
| 整理与嵌入的 token 成本 | 每日预算、模型时段、非高峰执行、“记下来”不调模型 |
| 抖音下载受登录或风控限制 | 明确报错，支持拖入本地视频；不绕过 |
| sqlite-vec 处于 v1 前 | 固定版本、单独封装，未加载时降级全文检索 |
| 带入知识挤占上下文 | token 上限、按需关闭、未变化块不重复发送 |
| 知识库包含敏感对话 | 本机 0700、遮掉密钥、排除名单、导出与删除可控、同步按账号隔离 |

## 15. 需要用户提供
- 视频分析：安装 `yt-dlp` 与 `ffmpeg`（`brew install yt-dlp ffmpeg`），可选 `whisper.cpp`；选一个支持图片输入的 API 模型。
- 嵌入：一个 OpenAI 兼容 `/embeddings` 的 API 连接（可选）。
- K3、K5 验收用的真实链接（一个抖音链接、一个 GitHub 仓库）和 Dravion 账号。

## 16. 完成记录

### 2026-11-09 · R33／R71 会话视频证据处理（未提交、未部署）

本轮补齐从本轮用户链接到当前员工媒体证据的生产接线，复用隔离 WebKit、现有进程运行器、回环 MCP 和调用生命周期。Bot、私聊、群聊、任务聊天从数据库原始用户消息提取链接；委派、工作流、模型回执和记忆不能产生授权。原有六个 Codex 示例角色配置保持，本次不新建员工或任务。

实现见 `platforms/desktop/Sources/RelayCore/Media/`、`Workforce/UserReadLinks.swift`、`Providers.swift` 和浏览器宿主。工具包含 prepare／status／evidence／frame／refresh／cancel，支持后台固定流程、有界分页、同源写锁、员工会话隔离、源文件与帧 SHA-256 校验、接管撤销与取消。ffprobe、ffmpeg、Vision OCR 使用真实媒体；有音轨且依赖可用时调用本地 whisper.cpp，超时保留画面证据。Lancer 固定来源与 MIT 许可见 `third_party/lancer-video/source-manifest.json`。

最终运行 `python3 platforms/desktop/Scripts/verify-media.py --output /private/tmp/dravion-media-pipeline-20261109/final-checks --video /private/tmp/dravion-video-progress-20261108/video.mp4 --source-url https://www.douyin.com/video/7705093598487809334`。构建 exit 0；媒体与浏览器两目标分别 45、6 项测试通过；聊天与权限 116 项通过。每组单测进程硬上限 60 秒，实际分别 8.877、10.826 秒。真实视频 smoke exit 0，用时 26.219 秒，硬上限 240 秒。

视频源指纹 `74228ce21e0915c5c2cbb7284cc8350f6041c3489dbb5751ebf529a8405c67f5`；文件 43,862,881 字节，500.033333 秒，720×1280，无音轨。管道生成 101 帧，100 帧有 OCR，第二次命中缓存并复核哈希。420 秒处原图与 OCR 已核对，CI 被识别为 CH 的误差如实保留。没有用标题或播放器当前位置冒充已读画面。

根目录 `npm run verify` exit 0，边界、许可、类型及 28 个文件内 231 项测试通过；`git diff --check` 通过，导入原文哈希与打包脚本语法复核通过。首次临时目录／符号链接检查缺陷、Vision 冷启动等待不足和旧客户端提示词夹具失败均保留摘要；修正后最终检查通过。测试证明工具与执行器协议、生命周期及本地管道，不证明本轮真实账号最终总结或线上站点下载成功。

本机未找到 yt-dlp、whisper-cli 或语音模型，本轮没有重新联网下载成功记录；真实视频来自同一用户授权素材的既有本地缓存，取得方式标记 explicit-local-file。转写成功／缺依赖／失败／超时分支采用隔离命令夹具，不能替代真实识别验收。没有更新日常安装版、提交、切分支、推送、部署或直接写知识库；不据此关闭整个 K3 阶段。

可读交付与原始命令摘要见 [报告](../reports/2026-11-09-media-pipeline.md)、[最终运行记录](../reports/assets/2026-11-09-media-pipeline/checks.json)、[媒体元数据与帧指纹](../reports/assets/2026-11-09-media-pipeline/media-evidence.json)、[源码指纹](../reports/assets/2026-11-09-media-pipeline/source-hashes.json)。长日志和完整媒体仅留本轮临时目录，报告资产不含原视频、完整 OCR、凭据或个人聊天。

每完成一个阶段，在此记录日期、提交、测试与截图证据、未完成项。

这一节是证据原文，写全用例名、命令输出、哈希和日志路径。面向用户的摘要报告在 `docs/reports/2026-11-02-k0-k1-knowledge-base.md`，带可看的截图。两者的分工见 `docs/reporting.md`。

### K0 骨架 —— 2026-11-01 完成（未提交）

**落点**

| 文件 | 内容 |
| --- | --- |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeModels.swift` | 卡片／原始资料／修订／入库记录模型，卡片类型与固定小节，`cards/<type>/<yyyy>/<slug>-<id>.md` 路径，`RelayKnowledgeMarkdown` 的 YAML 头读写（容忍 Obsidian 的块列表、单引号、注释，未知键原样保留） |
| `.../KnowledgeIndex.swift` | `index.sqlite`：`cards`、`sources`、`card_sources`、`links`、`tags`、`revisions`、`tombstones`、`fts_cards`（FTS5 `trigram`）；`PRAGMA user_version` 编号迁移，来自更新版本的索引拒绝写入 |
| `.../KnowledgeStore.swift` | 单写者 `RelayKnowledgeStore`（`knowledge.lock` + `flock`），目录与文件 `0700`／`0600`，原子写，索引事务提交后才算入库；新增／更新／合并／删除／撤销、墓碑、`reconcile`（外部编辑重新索引、收养、移动、外部删除）、`export` |
| `.../KnowledgeCapture.swift` | “记下来／记一下／记住”识别，密钥遮罩（`RelayStore.redact` + 通用令牌正则），`.env`／密钥／数据库文件拒收，粘贴／文件／网页三个入口，HTML 正文提取 |
| `platforms/desktop/Tests/RelayCoreTests/KnowledgeTests.swift` | `KnowledgeTests` 10 个用例 + `KnowledgeChatTests` 1 个用例 |

账号键默认 `local`（`RelayKnowledge.localAccount`），数据目录 `<root>/knowledge/local/`。

**验证**

```sh
cd platforms/desktop
swift build --disable-sandbox --build-tests
swift test --disable-sandbox --skip-build
```

结果：**120 tests / 8 suites 全部通过，21.775 秒**；其中 `KnowledgeTests` 0.053 秒、`KnowledgeChatTests` 0.287 秒全通过（日志 `.build/kb-test.log`，不提交）。

**`Scripts/test.py` 在本机这一轮没能直接跑通，原因不在代码**：它调用 `swift build --build-tests`（没有 `--disable-sandbox`），在这个执行环境里编译 `Package.swift` 清单时被外层沙箱拦下，报 `sandbox-exec: sandbox_apply: Operation not permitted`，1 秒即退出。上面两条命令只多了 `--disable-sandbox`，编译与测试内容完全相同。**需要在用户自己的终端里再跑一次 `python3 Scripts/test.py` 确认**；若同样报这个错，就把 `--disable-sandbox` 加进脚本（未改脚本，留给用户决定）。

**K0 退出条件 → 用例**

| 退出条件 | 用例 |
| --- | --- |
| 写卡 → 索引 → 检索 | `writeIndexAndSearch`（trigram、短词 LIKE、多词、标题／标签／类型过滤、`0700`、入库记录） |
| SQLite 表与迁移 | `schemaMigratesOnceAndHasOneWriter`（迁移一次、单写者、新版本拒绝） |
| Markdown＋YAML 读写 | `markdownHeaderRoundTripsAndReadsObsidianEdits` |
| 外部编辑重新索引 | `externalEditsAreReindexedAndRecorded`（外部编辑、丢弃文件收养、文件移动、外部删除） |
| 撤销修订 | `revisionsUndo`（撤销一次、后续修改阻断、撤销新增后不再自动加回、撤销删除恢复文件） |
| 墓碑阻止复活 | `tombstonesStopAutomaticRevival`（同内容、文件被放回、来源墓碑；用户显式重记允许） |
| 导出可被 Obsidian 读取 | `exportOpensAsObsidianVault`（结构、README WikiLink、sources、无数据库文件） |
| 遮密钥与拒收敏感文件 | `secretsAreMaskedAndSecretFilesRefused` |
| 合并 | `mergeAndUndoMerge` |
| 采集入口（K1 的一部分提前落地） | `captureCommandsAndPages`、`rememberInDirectChatAndChannelSkipsTheModel` |

**未完成项**

- K0 没有界面，未做打包与浅色／深色截图；`Scripts/bundle.py` 与界面截图留到 K1 一起做。
- `vec_cards`、`capture_jobs`、`reviews`、`usage` 四张表与 sqlite-vec 按计划留给 K2／K4，本轮未建。
- 微信远程的“记下来”、知识库页面与侧栏入口属 K1，尚未开始。
- 账号绑定与多设备同步（K5）未开始，账号键固定 `local`。
- 代码按用户要求**未提交、未切分支、未推送**，全部留在 `desktop/scheduler-visuals` 分支的工作区里。

#### K0 复核 —— 2026-11-02（未提交）

本轮只补 K0 的验证与单测，不改 `Sources/RelayCore/Knowledge/` 生产代码；代码仍未提交、未推送。

**补测与加强**

新增 2 个用例、加强 7 个已有用例，全部在 `Tests/RelayCoreTests/KnowledgeTests.swift`。

| 退出条件／KAC | 用例 | 本轮动作 |
| --- | --- | --- |
| 写卡 → 索引 → 检索（FTS5 trigram、短词） | `writeIndexAndSearch`、`fullTextSearchUsesTrigramAndFallsBackToLike`、`browseAndSearchApplyAllFiltersBeforeLimiting` | 新增 trigram DDL、3 字子串、2 字 LIKE 回退、FTS／LIKE 特殊字符转义；补卡片文件 `0600` |
| Markdown＋YAML 头往返（KAC02） | `markdownHeaderRoundTripsAndReadsObsidianEdits` | 补 `updatedAt`／`createdBy`／`revision` 往返；补未知头（`aliases`、`cssclasses`）经 Store 重写后仍保留 |
| SQLite 表与迁移 | `schemaMigratesOnceAndHasOneWriter` | 重开当前版本后 `user_version` 仍为 1、卡片行仍在；99 版仍拒绝 |
| 外部编辑重新索引（KAC02） | `externalEditsAreReindexedAndRecorded` | 无需新增；已覆盖外部编辑、丢弃文件收养、移动、外部删除与墓碑 |
| 修订与撤销 | `revisionsUndo`、`mergeAndUndoMerge` | 合并补双方修订行、被合并卡墓碑、重复采集返回 `.existing`、撤销后墓碑移除 |
| 墓碑阻止复活（KAC07） | `tombstonesStopAutomaticRevival`、`revisionsUndo`、`externalEditsAreReindexedAndRecorded` | 补用户显式重记后，自动采集同内容返回 `.existing`；原有同内容、文件放回、来源墓碑断言保留 |
| 导出可被 Obsidian 读取（KAC21） | `exportOpensAsObsidianVault` | 补 `source.json` 随导出；仍断言无 `sqlite/lock/tmp/wal/shm`、卡片可解析、README WikiLink 可解析 |
| 账号键 `local`、目录 0700／文件 0600（KAC01） | `accountDirectoryIsPrivateAndLocalDataStaysInsideIt`（新增）、`writeIndexAndSearch`、`secretsAreMaskedAndSecretFilesRefused` | `knowledge/local` 目录、`cards`／`sources` 0700，卡／索引／锁／source 文件 0600，另一个账号目录隔离，非法账号键（`..`、`../evil`、`a/b`、超长）全部拒绝 |
| 密钥遮罩与 `.env`／密钥／数据库文件拒收（KAC09 的 K0 部分） | `secretsAreMaskedAndSecretFilesRefused`、`captureCommandsAndPages` | 补 source 的 sha256 对应遮罩后文本；新增 `.env.production`、`id_ed25519`、`server.p8`、`deploy.p12`、`notes.sqlite-wal` 拒收断言 |

KAC09 的“排除名单”和 KAC07 的自动 Mem0 去重属 K2／K4，K0 未实现，不写成已覆盖。

**实际测试**

只读过滤运行（本机仍须 `--disable-sandbox`，原因同 2026-11-01 记录）：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --disable-sandbox --filter Knowledge
```

结果：**15 tests / 2 suites 全部通过，0.108 秒**（`KnowledgeTests` 14 项、`KnowledgeChatTests` 1 项）；日志 `.build/k-verify-20261102/k0-knowledge-tests.log`。原样 `swift test --filter Knowledge` 在 SwiftPM 清单阶段被沙箱拦下，未进入测试，日志 `.build/k-verify-20261102/k0-exact-command.log`。

`Scripts/test.py` 原样执行仍在 `swift build --build-tests` 的清单阶段失败（`sandbox-exec: sandbox_apply: Operation not permitted`）；用不修改脚本的临时 PATH 包装器只给 `swift build`／`swift test` 补 `--disable-sandbox` 后：

- **`RelayCoreTests`：153 tests / 11 suites，0 failures，21.485 秒**
- **`RelaySessionTests`：11 tests / 2 suites，0 failures，0.008 秒**
- 合计 **164 tests / 13 suites，0 failures**；构建 `Build complete! (0.94秒)`（增量）
- `KnowledgeTests` 14 项 0.100 秒、`KnowledgeChatTests` 1 项 0.379 秒，均通过
- 日志：`.build/k-verify-20261102/k0-test.log`；原样失败日志：`.build/k-verify-20261102/k0-test-exact.log`
- `Scripts/test.py` 未改。

**打包与截图**

`Scripts/bundle.py` 原样执行同样在 `swift build -c release` 的清单阶段被沙箱拦下；用同一临时 PATH 包装器后成功，脚本未改。

| 项目 | 结果 |
| --- | --- |
| 版本／构建号 | `1.1.0` / `20261102095057` |
| `codesign --verify --deep --strict release/Dravion.app` | 通过（exit 0） |
| 可执行文件 SHA-256 | `c1be9af00e8d13d54b688d9913ed6cdba9d61b144cafb203e1814b7a392df58f` |
| 打包日志 | `.build/k-verify-20261102/k0-bundle.log`；原样失败日志 `k0-bundle-exact.log` |
| 截图 | `.build/k-verify-20261102/k0-shots/`：根目录 20 张审阅图，`reading/`、`workbench/`、`default/` 共 92 张原始图；`manifest.tsv` 含文件名、尺寸、SHA-256 与逐张结论 |

夹具用 `RelaySmoke ui-fixture` 写到 `/tmp`，执行器全部 `/usr/bin/false`，不读真实知识库、不调用模型；三种渲染模式各用新夹具。截图覆盖知识库阅读工作台、卡片详情、采集浮层，以及工作台（任务）、群聊、员工、连接器、额度五个页面和完整侧栏的浅／深色。

**侧栏对比（与上一版 `.build/knowledge-ui-20261102/screenshots`）**

- 上一版：工作台 → 群聊 → 员工 → 后台工作 → 收件箱 → 知识库 → 项目 → 设置。
- 本次：工作台 → 群聊 → 员工 → 后台工作 → **自动化** → 收件箱 → 知识库 → 项目 → 设置。
- 原有入口的相对顺序保留，知识库仍在最外层末尾；但当前比上一版多出 F／R41 的“自动化”入口（`RelayNav.primary` 中 `.page(.automation)`，AGENTS 2026-11-02 已确认在收件箱上方）。K0／K1 没有新增它；“只新增知识库”相对这组上一版截图不成立，是否计入 K 的保留验收需确认。
- 图标为 Phosphor；知识库选中走 `books-duotone.svg`，未选中 `books.svg`；截图没有蓝色主题色，深色为浅字深底。

**来源与图标**

- 知识库使用的 11 个 Phosphor 图标、22 个 regular／duotone 文件与 npm `@phosphor-icons/core@2.1.1` 逐字节一致（含 `books`、`files`、`chats-circle`、`git-diff`、`folders`、`desktop`、`terminal-window`、`chart-bar`、`package`、`clock-countdown`、`paper-plane-tilt`）。
- SQLite／FTS5 使用系统 `libsqlite3`，未拷入 SQLite 源码，K0／K1 未导入 sqlite-vec；`vec_cards` 仅存在于注释／文档。
- gitleaks 仅参考规则形态，未拷贝源码或配置；提交号 `5f6ec56c` 未复核，登记已注明。
- 知识库代码无 AGPL 片段、无 `.sheet(`、无 `Color.blue`／`.accentColor`／`.tint(.blue`。
- `docs/source-provenance.md` 只追加一行（第 62 行）登记知识库类型图标复核，未改已有行。

**未完成项与观察**

- `vec_cards`、`capture_jobs`、`reviews`、`usage` 四张表与 sqlite-vec 仍留给 K2／K4，本轮未建。
- 账号绑定与多设备同步（K5）未做，账号键仍为 `local`。
- **K1 的真实点击验收不在本轮 K0 复核范围**：上述截图是离屏 `cacheDisplay`，没有真实窗口点击、滚动、拖放、输入或弹层关闭；`light-kb-card-detail` 底部超出 900px 视口，是否可滚动需真实窗口确认；群聊截图中的“需要你确认”浮层和深色轮次的状态差异是夹具行为。K1 的真实私聊“记下来 → 搜索 → 删除 → 不复活”验收留待下一里程碑。
- `RelayKnowledgeUI.icon(_:)` 已定义 10 种卡片类型（含 `note`）的 Phosphor 图标映射，但当前没有调用点，列表只显示彩色类型标签；属 K1 界面细节，本轮按只读要求未改。
- 代码未提交、未切分支、未推送。

### K1 随时可用 —— 2026-11-01 完成（未提交）

**落点**

| 文件 | 内容 |
| --- | --- |
| `Sources/Relay/Knowledge/RelayKnowledgeView.swift` | 知识库页面：四个统计块、搜索框、类型胶囊／标签／项目筛选、卡片列表、入库记录（逐条撤销）、粘贴文字与网页链接两个浮层、整页拖入文件；`RelayKnowledgeUI`（类型配色、预览、轻量 Markdown 分块） |
| `Sources/Relay/Knowledge/RelayKnowledgeDetail.swift` | 卡片浮层：正文（标题／分隔线／引用的轻量渲染）、来源原文、关联卡片、修订历史、编辑（写修订）、删除（二次确认 + 墓碑）、合并到…、在访达中显示 |
| `Sources/Relay/RelayApp.swift` | `RelaySection.knowledge`（图标 `books`）；`RelayNav.primary` 末尾新增“知识库”，其余入口与顺序不变；`RelayAppModel.knowledge`（`RelayHostPaths.root` + `store.redact`，单写者）；启动时后台 `reconcile()`；`knowledgeTick` 让页面在任何写入后重读 |
| `Sources/Relay/RelayRootView.swift` | 只增加 `.knowledge` 一个分支，其他页面不动 |
| `Sources/Relay/RelayInbox.swift` | 新动作 `remember`（微信远程“记下来”，不调模型） |
| `Sources/Relay/RelayWeChat.swift` | 远程技能表格新增“记下来 / 记下来：” → `{"action":"remember","text":…}` |
| `Smoke/RelayUIFixture.swift`、`Sources/Relay/RelayFixtureRenderer.swift` | 隔离夹具里写入 5 张真卡片（含一次“记下来”、一次修改、一次合并）并渲染知识库截图 |

界面遵守桌面端规范：侧栏单色 Phosphor 图标（`books` regular，选中 duotone），正文 `.primary`，类型用 `RelayPalette` 柔和色，弹层走 `model.present`（未使用 `.sheet`），没有蓝色主题色。

**验证**

单测（`.build/kb-test5.log`）：

```sh
cd platforms/desktop
swift build --disable-sandbox --build-tests
swift test --disable-sandbox --skip-build     # 121 tests / 8 suites passed（22.2 秒）
```

新增 `browsingRecordsAndWeChatNotes`：类型／标签／项目浏览与计数、搜索按类型收窄、`remember(origin: "wechat")` 的来源、入库记录分组与撤销、后改过的卡片不可撤销。

打包与截图：

```sh
cd platforms/desktop
python3 Scripts/bundle.py                     # 本机需在 PATH 前置一个加 --disable-sandbox 的 swift 包装、并用 python3 -S 绕开 WorkBuddy 的 site 钩子
./.build/debug/RelaySmoke ui-fixture /tmp/kb-fixture .sidecars fixture
RELAY_DATA_DIR=/tmp/kb-fixture/data RELAY_RENDER_DIR=.build/kb-shots RELAY_RENDER_WORKBENCH=1 ./.build/debug/Relay --ui-test --render-fixture
```

- 产物：`release/Dravion.app`（签名与 `codesign --verify` 通过）。
- 截图（`.build/kb-shots/`，不提交）：`light-knowledge.png`、`dark-knowledge.png`、`light-knowledge-full.png`、`dark-knowledge-full.png`（含入库记录）、`light-knowledge-card.png`、`dark-knowledge-card.png`（卡片浮层）。浅色与深色都核对过，深色为浅字深底，无蓝色主题色。
- 说明：离屏截图顶部有一条浅色带，是 `RelayRootView` 在无窗口标题栏时的渲染表现，改动前的工作台截图同样如此，不是本次引入。

真实走一遍（打包后的 `Dravion.app`，隔离数据目录 `/tmp/kb-real`，通过收件箱调用）：

| 步骤 | 结果 |
| --- | --- |
| `{"action":"remember","text":"测试知识一条：…"}` | 返回 `ok`、`cardID`，生成 `cards/note/2026/测试知识一条-….md`，FTS5 `MATCH '测试知识'` 命中 |
| 同一句再说一次 | 返回“知识库里已经有这一条”，卡片数仍为 1（不重复建卡） |
| 删除卡片文件后重启 | `cards` 0、`fts_cards` 0，墓碑两条（内容指纹 + 来源指纹，理由“文件在 Dravion 之外被删除”） |
| 把文件放回再重启 | 仍是 0 张，重新索引时被跳过，删除过的内容不再出现 |

回归：`light-window.png` 与各 `workbench-*.png` 显示原有页面、入口与顺序未变，侧栏只在末尾多了一行“知识库”。

**未完成项**

- “在私聊里说记下来”只做到 host 层自动化（`KnowledgeChatTests` 覆盖私聊与群聊，不调用模型），没有做点击级 UI 验收；页面的删除／编辑通过单测 + 截图核对，未做鼠标点击回放。
- 微信远程需要在“调度设置 → 微信远程”里重新安装／更新技能，才会带上“记下来”这一行。
- 页面只有 K1 要求的四块（搜索、浏览、卡片详情、入库记录）；问答、面试、成长与“设置”（整理员／嵌入模型／每日预算）属 K2–K4。
- 正文只渲染标题、分隔线与引用，没有完整 Markdown（不新增依赖）；`---` 分隔线用细线表示。
- 代码未提交、未切分支、未推送。

### K1 界面细节调整 —— 2026-11-01（未提交）

按截图逐项修的一轮，只动界面层（`Sources/Relay/Knowledge/`、`RelayStyle.swift`、`RelayFixtureRenderer.swift`），核心存储与索引没有改动。

| 问题 | 处理 |
| --- | --- |
| 卡片行里类型胶囊把长标题挤到右侧、元信息与摘要混在一行 | `RelayKnowledgeRow` 重排成三行：标题独占一行 → 类型胶囊／项目／标签／时间／修订 → 两行摘要 |
| 所有类型的左侧图标都是 `books` | 新增 `RelayKnowledgeUI.icon(_:)`，按类型用已登记的 Phosphor：`files`／`chats-circle`／`git-diff`／`folders`／`desktop`／`terminal-window`／`chart-bar`／`package`／`clock-countdown`／`books` |
| 每张卡片中间有一条 640×3 pt 的灰色横线（浅色最明显） | 元信息行原来用 `ForEach` 输出标签，在 `Button` 的 `HStack` 里会画出这条多余的线；改为把标签拼成一个 `Text`（`tagLine`），线消失 |
| “记下来”的卡片标题和摘要是同一句话，重复显示 | `showsSnippet`：摘要与标题相同时不显示第三行 |
| 空状态用的是 SF Symbol | `RelayEmpty` 增加可选 `icon:`（Phosphor 优先、`symbol` 作回退），知识库三处空状态改用 `books` |
| 入库记录的“撤销”是纯文字按钮，折叠箭头在页面最右边 | 撤销改胶囊按钮（`surface` 底 + `border` 描边）；箭头移到计数右侧，与卡片里的“来源原文／修订历史”一致 |
| 详情浮层固定整屏高，短卡片下面一大片空白 | 改用既有的 `RelayFitScroll`：内容短就贴合内容，窗口太矮才滚动 |
| 详情里的 `---` 用 `Divider().opacity(0.5)`，几乎看不见 | 换成 1 pt 的 `Rectangle`（`RelayStyle.border`）+ 上下 4 pt |
| 详情底部“删除”与“编辑”同样式 | 改为 `Button("删除", role: .destructive)`，与全应用其它删除按钮一致（不用自选色） |
| 粘贴浮层铺满整屏 | 编辑区 `minHeight: 220 / maxHeight: 340`，变成居中的紧凑对话框；空态加提示“把一段文字贴进来：第一行会当标题，密钥会被遮掉。” |

验证：

```sh
cd platforms/desktop
swift build --disable-sandbox --build-tests
swift test --disable-sandbox --skip-build      # 121 tests / 8 suites passed（22.3 秒）
RELAY_DATA_DIR=/tmp/kb-dbg/data RELAY_RENDER_DIR=/tmp/kb-shots3 RELAY_RENDER_WORKBENCH=1 ./.build/debug/Relay --ui-test --render-fixture
```

- 截图 28 张，知识库相关 8 张：`light/dark-knowledge.png`、`-full.png`、`-card.png`、`-capture.png`（新增的粘贴浮层）。
- 复核方式：先按行扫描截图里的整数灰度，确认卡片中部不再有横线（只有卡片自身的描边）；再放大裁切核对标题／元信息／摘要三行的排布。
- 顺带记一笔：本机一次构建在 `UsageStore.swift` 上报 `cannot find 'nextAsk' in scope`，与本次改动无关（该文件在同一秒被外部改写），重试即通过。

### K1 阅读工作台 —— 2026-11-02（续接交付，未提交）

对应 R35、R29；用户在“设计知识库 UI 布局方案”聊天中选定阅读工作台，本次续接该聊天中断的实现与交付检查。此记录更新 K1 的界面形态，不把 K2–K5 计为完成。

**实现范围**

| 位置 | 行为 |
| --- | --- |
| `Sources/Relay/Knowledge/RelayKnowledgeView.swift` | 左侧知识列表、右侧内嵌阅读；主题／类型／标签／项目筛选；浏览、问答与搜索、面试复习、成长、入库记录、设置六个入口。内容宽度小于 720 pt 时采用列表进入正文并可返回；带卡片 ID 打开时直接进入阅读 |
| `Sources/Relay/Knowledge/RelayKnowledgeDetail.swift` | 正文、来源与引用、修订三个标签；关联卡片在同一阅读区打开；编辑与采集继续使用 `model.present` 浮层，删除／合并／撤销沿用 Store |
| `Sources/Relay/Knowledge/RelayKnowledgeLearning.swift` | 用已有卡片自测；成长页展示真实标签计数及近期复盘。没有生成模拟问答、掌握度或复习排期 |
| `Sources/RelayCore/Knowledge/KnowledgeStore.swift` | 搜索与浏览共用筛选谓词，在 SQL 分页前应用；修复搜索忽略项目／标签的行为，所有值仍参数化 |
| `Sources/Relay/RelayRootView.swift` | 知识库作为独立滚动的完整内容区，列表与阅读各自滚动；其余页面沿用既有入口 |
| `Sources/Relay/RelayFixtureRenderer.swift` | 增加阅读布局、窄窗口正文、六个页面、来源、采集和编辑的截图；独立视图补齐与宿主相同的背景，消除透明 PNG 黑底。夹具状态写入失败现在向上传递，不吞错 |

问答页当前提供全文搜索，设置明确标注自动提炼、员工复用、智能问答和账号同步尚未启用；正文仍沿用轻量 Markdown 渲染。

**验证与交付证据**

- `python3 -S Scripts/test.py`：142 项／10 套件通过，20.905 秒；使用既有脚本的 60 秒测试进程上限。本次直接运行成功，不需要 K0 记录中的 Swift 沙箱包装。
- 根目录 `npm run verify`：边界检查、26 项来源许可检查、类型检查通过；20 个测试文件、163 项测试通过，13.70 秒。
- `browseAndSearchApplyAllFiltersBeforeLimiting` 覆盖项目、标签、主题类型、短词搜索、分页前过滤、带引号的值与空类型集；既有编辑、删除、合并、撤销、来源及“记下来”测试继续通过。
- `python3 -S Scripts/bundle.py` 生成 `release/Dravion.app`，`codesign --verify --deep --strict` 通过；版本为 `1.1.0`，本轮最终构建号及可执行文件 SHA-256 保存在 `.build/knowledge-ui-20261102/evidence.json`。
- 使用最终签名应用的 `--ui-test --render-fixture` 模式，`RELAY_RENDER_READING=1` 生成 30 张浅／深色 PNG（含 R38 会话轨迹）；核对双栏、640 pt 列表与阅读、来源、采集／编辑浮层、各子页面和轨迹图例／事件列表。截图目录：`.build/knowledge-ui-20261102/screenshots/`；主预览为 `light-reading-workspace.png`、`dark-reading-workspace.png`。
- 本轮日志、修复前失败用例和校验清单集中在 `.build/knowledge-ui-20261102/`，不提交；夹具使用隔离临时目录、执行器为 `/usr/bin/false`，结束后删除夹具数据。未读取真实知识库、未调用模型。

**验收边界**：桌面在两次实际检查时均锁屏，无法进行真实窗口鼠标／键盘回放，因此不把离屏截图写成点击验收或实际采集验收。K2 自动采集、K3 分析、K4 员工复用／FSRS／智能问答、K5 同步仍未完成。代码留在已有 `desktop/scheduler-visuals` 工作区，未提交、未推送。

### K1 复核 —— 2026-11-02（未提交）

本轮只补 K1 的验证缺口，不改知识库功能范围；新增 3 个 Store／采集用例和 1 个侧栏顺序用例。代码仍未提交、未推送。

**K1 范围／KAC → 用例**

| K1 范围／KAC | 用例 | 本轮处理 |
| --- | --- | --- |
| 搜索（全文、短词、项目／标签／类型筛选） | `writeIndexAndSearch`、`fullTextSearchUsesTrigramAndFallsBackToLike`、`browseAndSearchApplyAllFiltersBeforeLimiting` | 无需新增；K0 复核的 trigram／短词／转义继续通过 |
| 浏览、计数、分页前筛选 | `browseAndSearchApplyAllFiltersBeforeLimiting`、`browsingRecordsAndWeChatNotes` | 无需新增 |
| 卡片详情与来源 | `browsingRecordsAndWeChatNotes`（来源 origin）、`captureCommandsAndPages`（网页 source）、`secretsAreMaskedAndSecretFilesRefused`（遮罩后的 source） | 无需新增；视图本身无单测，视觉由截图核对 |
| 编辑写修订 | `revisionsUndo`、`browsingRecordsAndWeChatNotes` | 无需新增；覆盖修订号、before/after、撤销阻断 |
| 删除写墓碑、重启不复活 | `tombstonesStopAutomaticRevival`、`deletedCardStaysGoneAfterReopeningTheStore`（新增）、`revisionsUndo` | 新增重启用例：搜索为空、自动 add `.blocked`、文件放回仍为空 |
| 合并与撤销合并 | `mergeAndUndoMerge` | 无需新增；覆盖双方修订、墓碑、重复检测、撤销恢复 |
| 入库记录与撤销 | `browsingRecordsAndWeChatNotes`、`revisionsUndo`、`mergeAndUndoMerge` | 无需新增 |
| 粘贴文字 | `captureCommandsAndPages` | 无需新增 |
| 拖入 `.md`／`.txt` 文本文件 | `droppedTextFilesAreCapturedAndSearchable`（新增）、`secretsAreMaskedAndSecretFilesRefused` | 新增 md/txt 可搜索；原有 `.env`／密钥／数据库／二进制拒收继续通过 |
| 网页链接 | `captureCommandsAndPages` | 无需新增；真实网络 `fetch` 未在单测中调用 |
| 私聊／群聊“记下来”不调模型 | `rememberInDirectChatAndChannelSkipsTheModel` | 无需新增；`NoCalls` 断言 `calls == 0`，不建 assignment |
| 微信远程“记下来” | `wechatRemoteRememberMapsStoreOutcomes`（新增）、`RelayInbox` 前后 diff | 新增 Store 函数与测试：新增、重复、空文本、删除后显式重记 |
| 侧栏顺序与知识库入口 | `KnowledgeNavTests.knowledgeIsTheLastPrimaryEntry`（新增） | 断言完整顺序、知识库最后、图标 `books` |
| KAC03（对话轮次自动入库） | `rememberInDirectChatAndChannelSkipsTheModel`、`browsingRecordsAndWeChatNotes` | K1 只覆盖显式“记下来”；轮次结束后的自动采集属 K2 |
| KAC05（立即入库、不调模型） | 私聊／群聊用例、`wechatRemoteRememberMapsStoreOutcomes`、`captureCommandsAndPages` | 已覆盖 |
| KAC07（去重合并、修订完整、删除不复活） | `mergeAndUndoMerge`、`tombstonesStopAutomaticRevival`、`deletedCardStaysGoneAfterReopeningTheStore` | 已覆盖；自动 Mem0 去重属 K2 |
| KAC09（遮密钥、排除名单） | `secretsAreMaskedAndSecretFilesRefused` | 遮罩与敏感文件拒收已覆盖；排除名单 K2／K4 未实现 |
| KAC19／KAC22（界面、现有页面回归） | `s2-k1-bundle-shots` 截图与全量测试 | 离屏部分完成；真实窗口点击未完成，见下 |

**微信 remember 小改动**

`RelayInbox.swift` 的 `remember` 分支不再自己裁剪和映射，改为调用 `RelayKnowledgeStore.remoteRemember(_:)`（`KnowledgeCapture.swift`）。返回字段仍是 `cardID`、`title`、`summary`；文案仍是“已记入知识库：…”“知识库里已经有这一条：…”“remember 需要 text。”；blocked 仍以原 reason 抛出。新增用例覆盖新增、重复、空文本、删除后显式重记。前后 diff：`.build/k-verify-20261102/k1-relayinbox.diff`。

**设置页图标**

知识库设置行的 5 个 SF Symbol 改为 Phosphor，通过 `DravionIcon` 渲染：

| 行 | 原 SF Symbol | 现 Phosphor |
| --- | --- | --- |
| 保存位置 | `folder` | `folder` |
| 采集知识 | `plus.square` | `plus-square` |
| 自动提炼 | `sparkles` | `sparkle` |
| 员工复用与智能问答 | `quote.bubble` | `quotes` |
| 账号同步 | `externaldrive` | `hard-drives` |

10 个 regular／duotone SVG 均从 npm `@phosphor-icons/core@2.1.1` 原样拷贝，`cmp` 全部一致（`.build/k-verify-20261102/k1-icons-cmp.log`）。`docs/source-provenance.md` 第 63 行追加登记。搜索放大镜、清除、`ellipsis`、`chevron`、`arrow.up.right` 仍是系统控件。知识库目录 grep `.sheet(`／`Color.blue`／`.accentColor`／`.tint(.blue` 均为 0。

**测试结果**

`Scripts/test.py` 原样执行仍在 `swift build --build-tests` 的 SwiftPM 清单阶段失败（`sandbox-exec: sandbox_apply: Operation not permitted`），测试未开始；日志 `.build/k-verify-20261102/k1-test-exact.log`。用不修改脚本的临时 PATH 包装器补 `--disable-sandbox` 后：

- **`RelayCoreTests`：156 tests / 11 suites，0 failures，21.482 秒**
- **`RelaySessionTests`：12 tests / 3 suites，0 failures，0.008 秒**
- 合计 **168 tests / 14 suites，0 failures**；构建 `Build complete! (8.94秒)`
- `KnowledgeTests` 17 项 0.103 秒、`KnowledgeChatTests` 1 项 0.241 秒、`KnowledgeNavTests` 1 项 0.001 秒，全部通过
- 日志：`.build/k-verify-20261102/k1-test.log`；`Scripts/test.py` 未改，临时包装器已删除

**打包与截图**

`Scripts/bundle.py` 原样执行同样在 `swift build -c release` 的清单阶段失败；用同一临时包装器后成功，脚本未改。

| 项目 | 结果 |
| --- | --- |
| 版本／构建号 | `1.1.0` / `20261102100854` |
| `codesign --verify --deep --strict` | 通过（exit 0） |
| 可执行文件 SHA-256 | `023bb88641e14cbc77bc221870f686887df7221aa1e2b2a0012c0d2684494f83` |
| 日志 | `.build/k-verify-20261102/k1-bundle.log`；原样失败 `k1-bundle-exact.log` |
| 截图 | `.build/k-verify-20261102/k1-shots/`：24 张审阅图、`reading/`／`workbench/`／`default/` 共 92 张原始图、`manifest.tsv`、`README.txt` |

截图覆盖知识库阅读工作台、卡片详情、采集浮层（粘贴与网页链接）、入库记录、设置页，以及任务、群聊、员工、连接器、额度五个页面和完整侧栏的浅／深色。设置页 5 个 Phosphor 图标已核对；知识库选中态使用 `books-duotone`（放大图 `k1-shots/details/detail-selected-knowledge-4x.png`）。

侧栏与 K0 截图逐像素一致（浅色、深色；知识库侧栏区域也一致）。侧栏仍为：工作台 → 群聊 → 员工 → 后台工作 → 自动化 → 收件箱 → 知识库 → 项目 → 设置。“自动化”是 F／R41 的已确认改动，不是 K 引入；K0/K1 两版截图都有它。

**真实窗口走查（未完成）**

前提检查：`ioreg -n Root -d1` 显示 `IOConsoleLocked = No`，CoreGraphics 会话字典没有 `CGSSessionScreenIsLocked`；但 `osascript -e 'tell application "System Events" to get name of first process'` 返回权限违例 `-10004`（exit 1），辅助功能权限被拒绝，无法点击或键盘输入。

因此以下真实窗口步骤**全部未完成**，没有用离屏截图或单测冒充：

- 打开员工 → 私聊输入“记下来：测试知识一条” → 回复“已记入知识库”
- 知识库搜索“测试知识”命中 → 打开卡片删除 → 再搜为空
- 退出并用相同 `RELAY_DATA_DIR` 重启 → 再搜仍为空、入库记录看到删除
- 该流程的 `sqlite3` cards／fts_cards／墓碑查询（流程未产生目标数据）
- 任务、群聊、员工、连接器、额度五个真实窗口页面；浅／深色真实外观

隔离实例通过 `RELAY_DATA_DIR=/tmp/dravion-k1-real/data` 启动，`lsof` 显示只打开 `/tmp` 下的知识库；本轮隔离实例已停止。屏幕截图里显示的是**启动前已存在的真实实例**（PID 84247，Version `20261102093350`，09:39 启动），不是本轮签名包；含真实任务列表的截图已删除。真实知识库没有本轮写入（`find … -newermt '-20 minutes'` 为空，`index.sqlite` mtime 00:03:50）；真实 `state.json` 的更新来自既有实例的正常运行。`/tmp/dravion-k1-real` 已删除。证据：`.build/k-verify-20261102/k1-real/`。

**未完成项**

- 真实窗口点击验收未完成（上述全部步骤）；需在有辅助功能权限的会话重做。
- 五个页面的真实窗口回归未完成；只有离屏截图。
- `RelayKnowledgeUI.icon(_:)` 已定义 10 种类型（含 `note`）的图标映射，但当前没有调用点，列表仍只显示彩色类型标签。
- 正文仍是轻量 Markdown（标题、分隔线、引用），不是完整 Markdown。
- 问答、面试、成长与自动提炼属 K2–K4；K5 账号同步未做，账号键仍为 `local`。
- 微信远程需在“调度设置 → 微信远程”重新安装／更新技能，才会带上“记下来”这一行。
- 网页链接采集浮层的 2 张截图由临时测试夹具补充（共享 renderer 只有 paste 模式），其余 22 张来自签名包；临时测试文件已删除。
- 代码未提交、未切分支、未推送。

### 2026-11-02 · K4 知识自动带入（第一期）

**实现位置。** `Sources/RelayCore/Knowledge/KnowledgeRecall.swift` 新增 `RelayKnowledgeRecall`，复用 `RelayKnowledgeStore.search` 的排序结果，默认最多 5 张、估算不超过 1500 tokens；放不下时整张丢弃或截短正文并标“已截短”，输出标题、类型、标签、正文摘要、卡片 ID 和内容哈希。估算口径是非 ASCII 字符按 1 token、ASCII 每 4 个字符按 1 token，注释里已写明。`Models.swift` 增加 `RelayRouting.knowledgeRecall/recallLimit/recallTokens` 和 `RelayRole.knowledgeRecall/recallLimit/recallTokens`，nil 按开启；旧 `state.json` 缺字段照常解码。

**任务调用。** `Scheduler.context` 用任务目标、当前子任务和本次角色补充要求作查询，追加名为“相关知识”的块。块始终进入 `RelayContextPacket` 以保留检查点哈希，同一会话内容不变时由现有逻辑跳过正文；只有正文真正发送时才写“带入知识 N 张：标题…”执行记录。跨任务或换新会话时检查点重建，会重新带入。

**私聊、群聊和直连 App。** `WorkforceHost` 在 prompt 前追加同一块，`RelayThread` 新增可选 `knowledgeHash`；续接会话哈希相同不重复，会话换新或内容变化时重新带入并保存。豆包 App 和 WorkBuddy App 走同一条 prompt 路径；WorkBuddy 超过 6000 字写说明文件的逻辑保留，并有测试确认完整 prompt 写入文件。

**界面。** `RelayConfigurationViews.swift` 新增 `RelayKnowledgeRecallSettingsCard`，开关默认开启，可调卡片数和 token 上限；`RelayForms.swift` 的 `RelayRoleEditor` 新增“知识库”一节，单人开关写回 `RelayRole.knowledgeRecall`。两个开关都走原有保存路径，不新增第二份配置。

**验证。** `KnowledgeRecallTests` 8 项覆盖最多 5 张、1500 tokens 上限、单张过长、无命中、哈希稳定、墓碑不出现和旧状态解码；`RelayCoreTests` 的 `taskContextAttachesKnowledgeOncePerUnchangedSession`、`knowledgeRecallRespectsGlobalAndEmployeeSwitches`，以及 `WorkforceTests` 的私聊、群聊、豆包 App、WorkBuddy 说明文件和旧线程解码用例均通过。全量结果与证据见 [2026-11-02 报告](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-02-knowledge-recall-and-mentions.md)。真实窗口点击、按键和重启回读未验收，原因是没有申请辅助功能／屏幕录制权限。

### 2026-11-12 · WorkBuddy 知识库实机续验

用户要求 Dravion 在 WorkBuddy 只回复过程说明后继续执行、读取知识库并回答。真实运行确认知识库本身可读，问题在 WorkBuddy Gateway 的超时值溢出和同消息重试边界；K0–K4 的存储、检索和自动带入路径没有改成第二套实现。

修复后，原用户消息 `msg-d2a65f3a-2a4` 被重试复用，WorkBuddy 实际读取 `~/Library/Application Support/RelayNative/knowledge/local/`，回答“能读，当前 3005 张卡片”，按类型报告 note 3001、skill 2、problem 1、delivery 1，并抽读一张 problem 卡核对正文与 YAML 头。assignment `asg-4460ceb0-66f` 为 `completed / idle / ended`，回复消息 `msg-40bfc072-f17` 为 `succeeded`。

仓库总验证为 47 个测试文件、549 项测试通过；桌面原生总计 931 项通过，WorkBuddy 专项新增超时上限和最新中断轮次重试测试。安装包构建号为 `20261112110423`，签名严格校验通过。证据见 [WorkBuddy 知识库续答报告](../reports/2026-11-12-workbuddy-knowledge-continuation.md)与[验证记录](../reports/assets/2026-11-12-workbuddy-knowledge-continuation/verification.md)。

### 2026-11-12 · 知识库总数汇总与有限列表（R87）

统一桌面知识库原先由宿主一次传入最多 500 张卡片，React 页面再显示全部结果。用户确认只需要顶部显示准确总数，不需要把全部卡片一次展开，因此宿主投影改为 `knowledgeTotal` 加最近 60 张卡片。macOS 总数来自 `RelayKnowledgeStore.cardCount`，Windows 总数来自 Portable 本地知识数组长度；两端的列表都按更新时间从新到旧排列。

页面顶部显示“共 N 条知识”；总数超过 60 时补充“当前显示最近 60 条”，搜索框明确提示只搜索当前 60 条，避免局部搜索被误认为全库搜索。旧版 protocol v1 宿主没有 `knowledgeTotal` 时，前端只回退到已加载数量，不推算未知总数。

TypeScript 投影、Server 和 Portable 相关的 3 个测试文件共 173 项通过，其中新增 65 张卡片场景验证总数为 65、实际投影为最近 60 张。桌面客户端 TypeScript 类型检查、Renderer/Host 构建和原生宿主测试通过。隔离 Electron 验收在浅色和深色下确认顶部汇总文案可见、无渲染异常并正常退出；证据见 [知识库汇总报告](../reports/2026-11-12-knowledge-summary-count.md)。

### 2026-11-20 · 知识库 Linear 风格 UI（R35／R82／R87／R89）

本轮完成统一桌面知识库展示层整理：标题集中显示准确总数，搜索和类型筛选明确限于最近 60 条；细分隔列表与正文独立滚动，阅读操作固定，概览保留类型入口与最近更新。内容区域不超过 640 像素时切换列表与正文，返回恢复滚动及焦点。空库和无匹配结果分别显示，筛选保留编辑草稿，保存失败显示实际错误并保留输入。[交付报告](../reports/2026-11-20-knowledge-linear-ui.md)提供截图与复核命令。

实现复用 `apps/desktop-client/renderer/knowledge.tsx` 及现有组件、Markdown 和主题变量，专用样式移入 `knowledge.css` 并由 `DravionExtension.tsx` 引入；旧知识库样式从 `styles.css` 移除。原有知识 Store、来源、修订、合并与撤销后端不计为本轮新增功能，没有新依赖。

知识专项 3 个文件、16 项测试通过，renderer 独立类型检查和独立 Vite 构建通过。`apps/desktop-client/scripts/smoke-knowledge-linear.ts` 以真实 Chrome、HTTP、WorkspaceRuntime 与临时 SQLite 完成 7 组验收，覆盖 1440／1024／768／414／375 像素、浅深色、Markdown、草稿保留、真实并发删除后的保存 404、返回焦点及减少动态。18 处文字对比度最低 5.23:1，页面异常、外部请求、真实模型调用均为零。命令和结果见[验证汇总](../reports/assets/2026-11-20-knowledge-linear-ui/validation.json)、[原始输出](../reports/assets/2026-11-20-knowledge-linear-ui/validation-output.txt)及[浏览器记录](../reports/assets/2026-11-20-knowledge-linear-ui/ui-smoke.json)。

验收独立 renderer 的 HTML／JS／CSS 整体 SHA-256 为 `5aa5c60e24b99f34e09eabe31cd64f3667d610ca4d2ef84f15c8986066c62372`，验收前后一致。最新全仓 `npm run verify` 因 `docs/architecture/evidence/p0-source-inventory.json` 过期停止，完整桌面类型检查因其他任务的 `workspace-opencode-quality.live.test.ts:94` 读取不存在的 `changes.files` 而失败；不以早期全仓通过替代最新结果。本轮未替换日常安装包，浏览器、宿主、Runtime 和临时目录均已清理，见[清理记录](../reports/assets/2026-11-20-knowledge-linear-ui/cleanup.json)。
