# DSH：本地首版与可选个人服务器

2026-11-27 起，本页的桌面前端选型及实施顺序由 [OT 阶段](OT-desktop.md)接续。以下保留为既有功能与验收基线。

<a id="account-image-studio-20261120"></a>

## 2026-11-20 账号与生图批次增量

按 R19／R29／R69／R82／R93／R96 增加 Codex 多账号与生图区，复用既有 WorkspaceHost、排队授权、事务和占用回执；账号档案、批次记录与图片身份仍由一个工作区写入。没有新增调度器或业务数据库，没有改变旧业务数据迁移边界。

Codex 普通聊天使用独立 home 的 exec，生图使用官方 app-server，逐张 fresh session 且冻结账号身份。任务沿用原席位、时间策略及较短调用超时；明确限额后按用户所选池换号，网络或结果未知保护跨重启保留，已有图片按独立副本和摘要读回。真实 Runtime／HTTP／SQLite／离线子进程集成覆盖三个完整场景，详见[生图专项](../reports/assets/2026-11-20-account-image-studio/targeted-final/image-studio.txt)。

[整仓验证](../reports/assets/2026-11-20-account-image-studio/repository-final/verification.json)有 1,546 项通过、1 项既有跳过；[CA](CA-claude-accounts.md#account-image-studio-20261120)与 [U](U-universal-desktop.md#account-image-studio-20261120)记录账号和 UI 明细。本轮没有真实模型调用，不提高 DSH4 服务器、多平台实机、真实质量或公开发行的完成等级，当前本机交付状态见[报告](../reports/2026-11-20-account-image-studio.md)。

构建 `20261120204101` 已[安装重开](../reports/assets/2026-11-20-account-image-studio/installation.json)，原 Workspace 消息、配置、任务、知识及产物摘要保持；包内 Electron 的真实 Swift 系统进程配合合成执行器验证唯一业务权威。本轮旧应用移入废纸篓、临时调试及候选副本清理，未删除日常数据或扩大服务器／真实模型完成声明。

日期：2026-11-14；最近更新：2026-11-20。状态：本机日常数据已迁入新工作区，四条真实模型样例与最终包七组GUI验收通过，构建20261120153038已安装，旧App和构建产物已清理。用户已批准本地首版、可选个人服务器，团队共享与托管SaaS后置；依据是R96／ADR-070。当前结果见§10增量完成记录；长期协作、DSH4服务器实现、Windows／Linux实机与公开公证发行仍有未完成退出条件，DSH0–DSH5未整体完成。

## 1. 目标与需求追踪

保留现有前端，将固定版本 DSH 源码二开为 Dravion 自有运行底座，复用 Super-agent 的业务机制，支持长期员工独立工作和协作。先让个人能在本地完整使用，再提供同一产品的个人服务器选项；部署位置不改变权限、完成判定和恢复要求。

本阶段覆盖 R96、G2／G3／G6、R05、R18–R29、R31、R77／78、R82、R84–R86、R92、R94／95。完整职责与十五个功能域见[整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)，旧决策的修订范围见 [ADR-070](../decisions.md)。

## 2. 范围与原阶段衔接

已有功能必须逐项迁移或明确保留旧入口，未完成目标继续有归属。保留前端是继续使用当前 React／Electron 组件和产品入口，不新开一轮界面重设计；旧客户端、数据和报告也不因运行时迁移删除。

| 已有范围或计划 | 本次承接 | 保留边界 |
| --- | --- | --- |
| A2.1 P0、Q／QR 执行器契约 | DSH0 固定来源、兼容夹具与能力依据；DSH1–DSH2 接通契约 | 静态审计与真实运行分别留证，不另造空协议 |
| U 前端、私人 Bot、员工会话及模型连接 | DSH1 单 Bot 完整链路，DSH2 保留现有会话与适配能力 | 现有实体、消息、attempt、原生会话与所选配置保持可追溯 |
| E 长期员工、群聊、分工与 R92 项目群 | DSH2 保留已有行为，DSH3 扩展定向提问和异步交接 | 私人身份独立、明确负责人、允许名单和当前调用限额 |
| 知识学习、多模态、电脑／浏览器、插件、用量 | DSH2 按整合方案十五域逐项登记；FT3／FT4 承接阶段资料和资源生命周期 | 原知识权威、租约撤销、实际读图及用量归属；平台差异分别显示 |
| FT1 执行器事实、FT2 项目规格与验收 | DSH2 统一上下文与可核对事实 | 规格正文／版本、逐项证据及经典开发流水线已定向验证；三类真实执行器等价与付费模型整链仍需验收 |
| E／F／H 的工作流、自动化和目标续跑 | DSH2 保留定义、触发器和已验行为，再适配选定宿主 | 一个触发器一个权威；Temporal 的 WorkflowRun 不与新 Task 双写 |
| D5／D6、E7、FT6 的设备与多端 | DSH4 个人服务器、安全配对、可选云电脑和恢复 | 当前桌面前端先接；旧网页工作台仍冻结，受限网页／手机入口列后续 |
| M4／M8 全平台、团队与托管服务 | 原代码和交付清单保留，个人首版不以全套平台部署为前置 | 成员隔离、配额、运营和企业身份不能靠单人实例证据替代 |
| FT5 视频 Pack、其他未验收业务 Pack、SDK／市场 | 单列后续交付，复用本阶段的工具与产物契约 | 原已承诺能力不删除；有样例、材料、费用与验收后才声明可用 |

Grok 式协作是长期身份和沟通方式的产品目标，不表示已集成 Grok 服务或复用了其源码。多人各自拥有个人实例与多人共享同一实例是不同交付范围。

## 3. 源码复用与入口

DSH 优先通过现有插件和 bundle 扩展，确有缺口才改核心；业务机制复用 Super-agent 的任务、事务与事件。DSH 固定版本源码、Node 宿主库与 CLI 已构建，自有 profile／controller 已用真实 DSH 与官方本地合成模型通过定向验证；其余来源和能力继续按下表复用边界及实际证据登记。

| 来源／现有入口 | 使用方式 | DSH 阶段需证明 |
| --- | --- | --- |
| DeepSeek Harness：0.2.2-rc.3，39163dd30f703a79079e2d2446545cff3c453738 | 已导入 platforms/agent-runtime；Node 宿主、所需共享入口、CLI 与自有 profile 真实启停通过 | 旧数据迁移与旧写入者边界已定向验证；完整 MCP、全部模型配置及平台兼容仍待验 |
| Super-agent：8c32a9dc5d72c033816c6a8110b37f40cf94fba4 | 复用任务认领、事务、事件与执行接口，按仓库规则保留来源 | Ticket／Worker 原型与产品长期员工分开，未把原型直接当成员工产品 |
| apps/desktop-client 与 third_party/openmausbot-ui | 保留当前前端、Host 请求及事件投影；按需复用电脑模块 | 消息和停止回执来自真实调用，浏览器及桌面接管仍可撤权 |
| RelayCore、Portable、packages/contracts 及 Q／QR | 固定当前业务规则、外部执行器能力与数据迁移样例 | 相同夹具下权限、完成、恢复、用量行为一致，原状态无静默丢失 |
| A2.1、FT1–FT6 | 复用审计、规格／产物和模块契约 | 直接复用已有权威，完整功能的验收不借用局部修复结果 |

DSH [导入清单](../../platforms/agent-runtime/DRAVION-UPSTREAM.json)固定归档 SHA-256 为 `af30dee1ce01aa5b7f2706862638b394f709cc6929485d11e9f6dfda2917217c`，含 21,630 个原始文件／链接、154,245,668 bytes，保留 MIT 许可和第三方声明，仅排除两份 `.env.*.example`。导入后与宿主构建后的 `--verify` 均已通过。

最终 `node scripts/build-agent-runtime.mjs` 在 Node 26.12.1、pnpm 11.28.5 下退出 0，耗时 17.291 秒，包含宿主库、四个混合模块的 Node 入口、CLI 版本、真实 profile 启停与前后源码校验。41 项 Node 和 4 项 Python 测试通过，其中 8 项为真实 DSH 与官方 localhost 合成模型集成；永久证据已归档，见 §10。

本阶段不改根许可证，不把 AGPL／GPL 工具源码混入产品内核；既有独立服务／Pack 边界继续遵守。源码导入和构建成功不提升尚未完成的兼容、迁移与产品验收状态。

## 4. 设计与不变量

员工保存长期身份、职责、记忆、技能、权限和工作时间；Session／Turn 只承载一次可续接执行。DSH 管理 Session、Inbox、插件和 Agent loop；Dravion 业务内核保存 Task／Assignment、认领、预算、回执和验收。Agent 实现与模型连接分开，实际身份和能力必须由执行器证据确认。

个人工作区只由一个选定的本地或服务器宿主写入。业务 SQLite／文件、DSH 会话日志、外部 native session、凭据和前端投影有各自职责；任何一层都不能从日志或 UI 倒推并覆盖业务事实。具体表结构在 DSH0 迁移样例通过后固定，不先维护第二份可写任务状态。

旧任务在迁移前继续由原权威完成或显式收口。切换需保存版本、备份、核对员工／会话／任务／知识／附件关联并让旧写入者退出；回滚按数据版本恢复，旧程序不能直接写入已升级的新库。未确认的外部调用继续保持保护，不能通过切换宿主自动重发。

消息、命令和外部副作用使用稳定身份与事务记录。明确区分用户任务、员工提问、交接、进度和回执；通知不递归产生任务，重连只补读事件。`turn`、`receipt`、`verified` 沿用原语义，测试成功、模型自报、工具结束和原任务已完成都不能冒充本轮验收通过。

权限、模型时段、项目占用、席位、预算与未知用量保持现有约束。取消交给真实 SessionController 或执行器，RPC 超时不等于执行停止；电脑输入有独占租约，人接管时立即停止自动输入，重新交还仍核对原租约。GitHub 写入和插件权限继续执行 R94／R95。

## 5. DSH0–DSH5 任务清单

沿用整合方案的六个阶段。每阶段只依赖已经具备证据的前置能力，允许先完成兼容修复，但不能提前提升依赖它的迁移或发布状态。

| 阶段 | 必须交付的工作 | 进入下一阶段前的退出条件 |
| --- | --- | --- |
| DSH0 基线与契约 | 固定兼容源码版本及构建入口；隔离配置／插件；记录当前能力、数据样例、事件和性能基线；声明切换及回滚权威 | 同一组启动、工具、续聊、停止样例可复现；版本差异、迁移样例与旧写入者边界清楚 |
| DSH1 本地完整链路 | 当前前端接入随产品交付的自有 DSH；一名 Bot 的收件、流式、工具、结束、用量、错误和取消完整关联 | 开始、实际停止、重启后原会话恢复均有证据；凭据与日常数据隔离，失败不伪装成正常完成 |
| DSH2 功能保留与适配 | 按十五域登记已有功能及缺口；至少三类 Agent 通过同一契约；接入 FT1–FT4 的完整规格、阶段资料和模块能力 | 权限、身份、知识、规格、产物、用量及旧数据不回退；逐平台列可用、未支持及未验收项 |
| DSH3 长期员工协作 | 主 Bot、员工私聊、群聊 @、异步提问／交接、阶段负责人、预算和用户插话 | 同一任务的多人协作可回看；断线、重复消息和停止不会重复执行或无限互问，R92 当前限额仍有校验 |
| DSH4 个人服务器 | 固定版本部署、安全配对、凭据和设备撤销、按需云桌面／租约、事件续读、备份／升级／恢复 | 本机关闭后纯云任务继续，重连显示原任务，撤销生效；真实备份恢复后可继续查看和处理原工作 |
| DSH5 发布验收 | 按声明组合生成安装／部署产物；分别核对 Mac、Windows、Linux；同条件性能及质量对照、操作说明和完整报告 | 受支持组合各自通过，缺口明确；没有以 mock、静态审计、打包成功或其他平台结果代替实际验收 |

## 6. 验收标准

下面的编号用于关联测试、材料和阶段记录。实际执行结果要记录代码指纹、命令、退出状态、证明范围和失败原因；未执行的验收保持未验证。

| 编号 | 阶段 | 最小可复现证据 |
| --- | --- | --- |
| DSH-AC01 | DSH0 | 固定源码版本与启动入口，多个 MCP 插件独立生命周期；错误与不兼容配置明确拒绝，不绕过工具能力检查 |
| DSH-AC02 | DSH0／DSH2 | 隔离旧数据样例迁移后核对身份、消息、任务、知识、附件和 native session；同时启动旧写入者被拒，版本回滚可复现 |
| DSH-AC03 | DSH1 | 从现有前端发送一条任务，关联真实 DSH 会话、工具事件、最终正文与用量；重复请求和事件补读不重复执行 |
| DSH-AC04 | DSH1／DSH2 | 运行中停止、进程异常与重启续接；RPC 超时和外部结果未知保持原保护，明确失败不由结束事件覆盖 |
| DSH-AC05 | DSH2 | 至少三类 Agent 共用身份、模型、resume、cancel、usage、artifact、MCP 与执行地点契约；unsupported／unknown 不显示为通过 |
| DSH-AC06 | DSH2 | 同一项目规格在各真实调用入口固定版本，旧 attempt 不能验收新要求；阶段资料包含来源、MIME、hash、缺失范围和实际交付证据 |
| DSH-AC07 | DSH2 | 只读职责、文件边界、GitHub 写入确认、插件停用和知识访问回归；目录与 tools/call 共用租约，重新启用不复活旧调用 |
| DSH-AC08 | DSH3 | 私聊、明确 @、定向提问及交接，跨会话不泄露私人背景；负责人、材料版本、预算和回复位置可追溯 |
| DSH-AC09 | DSH3 | 重复或乱序消息、恢复、用户插话和取消；进度／回执不递归派单，不超出当前协作与托管调用限制 |
| DSH-AC10 | DSH4 | 配对、断网、重连及设备撤销；纯云任务在本机关机后继续，本机专属工具等待设备上线；无本地云端双主 |
| DSH-AC11 | DSH4 | 云桌面输入租约与人接管，版本升级和实际备份恢复；失效凭据不能继续读写原工作区 |
| DSH-AC12 | DSH5 | 各平台产物与实机记录；同模型、同任务和同验收下比较排队、首个有效输出、总时长、完整用量和成功率，不预报节省比例 |

## 7. 风险与处理

主要风险是源版本兼容、两个写入者、外部执行结果不明及平台能力不对等。以固定来源、旧数据样例、独立能力矩阵、明确退出条件和版本回滚处理；不能用静默 fallback 或重试掩盖问题。

服务器和云桌面有额外资源成本。整合方案的 4 vCPU／8–16 GiB／80 GB 仅是容量试验起点，具体支持声明以实测为准；本地源码导入或构建通过不证明云端容量与持续运行可用。

四份上游已跟踪的合成 fixture 在当前导入目录会被上游 `.gitignore` 忽略，原始文件仍完整存在。发布入 Git 时必须显式保留这些源码并复核导入清单，不能把 Git 的忽略结果误当成允许丢弃源码；本轮不操作 Git index。

## 8. 需要用户提供的运行输入

当前范围已经获得授权，本地实施不再等待方案确认。实际个人服务器部署时需要选定服务器、工作区和配对设备；真实模型验证使用当轮已授权的兼容配置，缺少输入时只将对应外部验收记为待提供，其他已授权实现继续推进。

团队共享、托管运营、SDK／市场和受限网页／手机入口另列后续任务，不阻塞本地首版。现有账号、隐私、订阅与写操作授权不会自动扩展给新的员工、设备或租户。

## 9. 验证与证据保存

复用现有测试、构建和隔离宿主入口，先检查契约及故障路径，再跑真实链路。Swift 构建由执行线程统一排队，后端单测遵守 60 秒硬超时；本地夹具、真实模型、GUI 与服务器证据分别标注。

每批代码与验证归入带日期的 `docs/reports/`，必要输出存入同名 assets 目录，不能只引用临时 `.build` 产物。新增证据不覆盖旧报告或旧 hash；历史素材不承担新版本通过的证明。记录入口为[首批运行底座报告](../reports/2026-11-14-dsh-local-first-start.md)和[桌面接入报告](../reports/2026-11-15-dsh-desktop-integration.md)，FT 两项修复继续引用其[原报告](../reports/2026-11-14-fredtalk-reuse-plan.md)。

## 10. 完成记录

<a id="delegation-confirmation-20261126"></a>

### 2026-11-26 项目协作派发确认（R80／R92／R96）

macOS Workspace 的 `project_team` 工具与声明提交统一保存提案。确认前由原会话显示分工和建议员工，不创建新群或调用。确认指向原尝试，并在同一工作区事务内再次校验权限、邀请名单和执行器能力，再沿用原有任务队列派发。选择原员工自己做后，由该员工在原会话用原上下文继续。完全托管需事先明确选择。

现有 Workspace 库的旧设置默认进入确认模式，已建项目群沿用原有分工事实。定向测试覆盖单写者、重启、重复提交、策略变化、换人和现有停止回执。[专项验证](../reports/assets/2026-11-26-delegation-freeze/delegation/verification.json)只使用本机合成调用。独立 Swift 旧宿主与 Windows Portable 未接入本次确认交互。

负责人原会话与接手员工的会话页面显示同一项目分工和最近一条公开进度。打开员工历史会话时仍可看到分工，点击后进入原项目群时间线。[分工进度交付记录](../reports/2026-11-26-live-delegation.md)

### 2026-11-19 员工状态、显式交接与共用账号额度

保留前端的前三项工作台改进已交付并安装。新工作区与原生宿主都复用已有消息队列接收用户确认的选定文本，在独立目标会话执行；工作状态、公开进展与账号读数来自原权威，不新增调度模型或额度抓取器。签名包的两种宿主完整流程均通过，正式数据保持一致。

范围与证据见 [U 阶段完成记录](U-universal-desktop.md#employee-workbench-20261119)及[交付报告](../reports/2026-11-19-employee-workbench.md)。本项落实 R19／R20／R29／R77／R78／R82／R92／R96 的桌面增量，不代表 DSH3 的全部长期协作、Windows 或个人服务器已验收。

### 2026-11-14 范围确认与实施启动

本次完成 R96／ADR-070、需求与架构范围同步、DSH0–DSH5 任务和验收定义，以及 FT／A2.1 的承接说明。用户此前要求的整体方案确认已经完成；本条仅证明范围与实施计划已落盘。

### 2026-11-14 首批本地运行底座交付

首批实现使用仓库内构建的 DSH，通过自有 profile 和 stdio 插件接入公开 SessionController、Agent、Inbox、文件工具与会话持久化。JSON-RPC 提供 session.create／resume／history、run.start／cancel 和 shutdown；回执只保存执行身份与输入摘要，不创建第二份产品 Task 权威。入口及协议见 [runtime README](../../apps/runtime-host/dsh/README.md)。

当前 ready 真实声明新建、恢复、历史、流式、取消、持久运行身份和单写者；nativeToolBridge、externalBots、internalDelegation、approvalBridge、automaticReplay 为 false，MCP 为 unknown。原 workspace-write／ask 权限保持，无审批应答器时明确返回 unavailable 并保留审计。

#### 源码、安装与最终构建

永久 [source-import.json](../reports/assets/2026-11-14-dsh-local-first-start/source-import.json)保存固定版本、归档和原始文件清单身份；原文件校验在最终构建前后及定向验证中均通过。四份被上游忽略规则匹配的合成 fixture 仍在磁盘和指纹清单中，本次未改 Git index。

| 项目 | 固定值或实际结果 |
| --- | --- |
| DSH 版本／commit | 0.2.2-rc.3／39163dd30f703a79079e2d2446545cff3c453738 |
| 归档 SHA-256 | af30dee1ce01aa5b7f2706862638b394f709cc6929485d11e9f6dfda2917217c |
| 原始源码清单 SHA-256 | 4dac3ddd85443a2e886967d426ef1cadb767b1b0c24174bf74a3c4b2a1f6aa18 |
| 源码数量与大小 | 21,630 个文件／链接，154,245,668 bytes；仅排除 apps/desktop/.env.macos.example 与 .env.windows.example |
| 原始许可 | MIT；保留 LICENSE、THIRD_PARTY_NOTICES.md 和依赖声明（文件名于 2026-11-15 核实修正） |
| 锁文件安装 | `pnpm install --frozen-lockfile --reporter append-only`，退出 0，52.636 秒 |
| 最终源码构建 | `node scripts/build-agent-runtime.mjs`，退出 0，17.291 秒；Node 26.12.1、pnpm 11.28.5，Mac arm64 |

安装使用 CI 与跳过 Electron／Playwright 浏览器下载的显式参数，原始记录和关键输出见 [source-install.json](../reports/assets/2026-11-14-dsh-local-first-start/source-install.json)及[安装摘录](../reports/assets/2026-11-14-dsh-local-first-start/source-install-excerpt.txt)。构建依次核对源码、编译 native system 与 host libraries，再生成 typert/registry、client/connection、client/file-upload、api/gateway 四个混合模块的 Node 入口，检查 CLI 版本并真实启动私有 profile，最后再次核对源码。

最终构建的逐步命令、退出状态、CLI 指纹和 ready 能力见 [runtime-build.json](../reports/assets/2026-11-14-dsh-local-first-start/runtime-build.json)、[总进程结果](../reports/assets/2026-11-14-dsh-local-first-start/runtime-build-result.json)与[关键原始输出](../reports/assets/2026-11-14-dsh-local-first-start/runtime-build-excerpt.txt)。此记录包含真实启动检查，不沿用早期仅完成宿主编译的时间；没有构建上游 UI 或 Dravion 安装包。

#### 定向验证

`npm run runtime:verify` 按文件启动独立进程组，每组硬限 60 秒，全部实际退出 0。41／41 项 Node 测试和 4／4 项 Python 测试通过，步骤合计 11.708 秒，包含源码校验；完整命令、时间和 24 个源码／脚本指纹见 [verification.json](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/verification.json)。

| 命令或文件 | 结果 | 进程耗时 | 完整用例与原始输出 |
| --- | --- | --- | --- |
| `python3 scripts/import-agent-runtime.py --verify` | 21,630 个原始文件校验通过 | 2.021 秒 | [源码校验](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/upstream-source.txt) |
| `python3 scripts/import-agent-runtime.test.py` | 4／4 通过 | 0.086 秒 | [导入器测试](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/source-import-tests.txt) |
| `node --test apps/runtime-host/dsh/client.test.mjs` | 8／8 通过 | 0.277 秒 | [环境与启动隔离](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/client-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/controller.test.mjs` | 13／13 通过 | 0.644 秒 | [运行控制](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-controller-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/ownership.integration.test.mjs` | 1／1 通过 | 1.795 秒 | [真实双宿主与旧取消](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-ownership.integration-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/profile.test.mjs` | 4／4 通过 | 0.203 秒 | [profile 与 PID 锁](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-profile-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/runtime.integration.test.mjs` | 3／3 通过 | 3.405 秒 | [真实会话、崩溃与 AUTH](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-runtime.integration-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/shutdown.integration.test.mjs` | 1／1 通过 | 0.928 秒 | [真实关闭](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-shutdown.integration-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/tools.integration.test.mjs` | 3／3 通过 | 2.151 秒 | [真实文件工具与审批审计](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-tools.integration-tests.txt) |
| `node --test apps/runtime-host/dsh/tests/wire.test.mjs` | 8／8 通过 | 0.198 秒 | [协议边界](../reports/assets/2026-11-14-dsh-local-first-start/runtime-verification/tests-wire-tests.txt) |

八项真实集成使用固定 DSH、公开 HarnessClient 和官方 localhost 合成模型服务。它们证明运行接口行为，不证明付费模型质量、任意模型兼容或现有桌面业务迁移。

| 完整用例名 | 证明的行为 |
| --- | --- |
| real SessionController supports two turns, idempotency, cancellation, isolated env and persistent resume | 两轮上下文、流式、模型持久化、幂等冲突、精准停止、显式恢复及环境隔离 |
| a killed real host recovers its PID lock and run identity without replaying consumed input | SIGKILL 后原执行身份及 unknown 保护保留，已消耗输入也不重放 |
| a real non-retryable provider failure stays failed and permits an explicit later run | AUTH 只请求一次并保持 failed，显式新 run 可以成功 |
| a second real host is rejected and stale cancellation cannot stop the current run | 同目录第二个真实 Host 被拒，旧 run 取消不影响新 run |
| real DSH file tool writes within the allowed workspace and publishes its result | 真实 write 落盘并产生原工具结果 |
| real DSH sandbox rejects an out-of-workspace file write even when the model later ends normally | 越界返回 FS_SANDBOX_DENIED，外部 fixture 未变，正常回合结束不覆盖工具失败 |
| real DSH escalation without an approval bridge fails promptly and preserves the approval audit | 无审批桥返回 SANDBOX_ESCALATION_UNAVAILABLE，保留 approval/asked 与 approval/decided=unavailable |
| explicit shutdown exits the actual host while the parent keeps stdin open | shutdown 后在父 stdin 仍打开时退出，并释放本次 Host 的锁 |

#### 关闭故障的前后证据

根因是自有 stdio 插件移除监听后仍保留 resumed stdin 句柄，导致 CLI 在已处理 shutdown 后继续存活。修改仅在插件停止与 flush 后 pause／destroy 自己拥有的 stdin；未改上游 SDK、未缩短超时，也未改变模型执行预算。

| 同一观察条件 | 修复前 | 修复后 |
| --- | --- | --- |
| shutdown 返回 stopped，父进程保持 stdin 打开 | 是 | 是 |
| 回执后观察到 Host PID 退出 | 2,001 毫秒内未退出 | 24 毫秒内退出，锁已释放 |
| SDK 随后清理 | 10,014 毫秒 | 0 毫秒 |
| 独立回归退出码 | 1 | 0 |

独立红绿用例的进程组硬限为 55 秒，命令、当时源码 hash 与原始输出分别保存在[修复前记录](../reports/assets/2026-11-14-dsh-local-first-start/stdio-shutdown-before.json)和[修复后记录](../reports/assets/2026-11-14-dsh-local-first-start/stdio-shutdown-after.json)。后续统一验证再次通过关闭用例；最终版本指纹以 verification.json 为准，不改写独立证据的历史 hash。这些数字只说明本地进程清理，不作为模型推理提速结论。

#### 全仓验证与最终清理

刷新架构 inventory 后重新执行 `npm run verify`，边界、许可、架构、两组脚本测试和 TypeScript 检查完成。后续全量 Vitest 含 Temporal worker，在 60 秒总进程组上限被 SIGKILL；实际 60.014 秒、退出码 -9，记录未报告功能断言失败，仍未取得全仓通过。结果及原始输出见 [repository-final-verify.json](../reports/assets/2026-11-14-dsh-local-first-start/repository-final-verify.json)和[日志](../reports/assets/2026-11-14-dsh-local-first-start/repository-final-verify.txt)。

全工作区 `git diff --check` 通过。最后核对的 24 个已测源码／脚本 SHA 仍一致，本次 source-built 私有 profile 残留 PID 为 0；没有停止其他应用，见[最终输入与进程检查](../reports/assets/2026-11-14-dsh-local-first-start/final-input-and-process-check.json)。保留原有工作区改动，未提交、推送、读取用户凭据／旧数据、替换 App 或部署服务器。

#### 阶段状态与剩余退出条件

本批交付的是独立本地运行控制与验证材料。DSH-AC01／04／07 的部分底层行为已有证据，完整阶段仍需下表中的产品和迁移条件；新 DSH 的双 Host 互斥不能代替旧业务写入者的迁移验证。

| 阶段 | 当前记录 | 待补证据 |
| --- | --- | --- |
| DSH0 | 首批源码、构建、profile／controller、权限与恢复定向验证通过；未整体验收 | 旧数据迁移、旧写入者隔离、完整 MCP 兼容及旧版基线 |
| DSH1 | 桌面迁移未做，未验收 | 当前前端和 Swift 租约桥接自有 DSH，完成产品调用、停止与重启恢复 |
| DSH2 | 已列实施任务，未验收 | 十五域迁移矩阵、三类执行器和 FT 完整功能回归 |
| DSH3 | 已列实施任务，未验收 | 长期员工协作、重复消息、预算及用户插话样例 |
| DSH4 | 已列实施任务，未验收 | 选定个人实例的配对、持续运行、接管与备份恢复 |
| DSH5 | 已列实施任务，未验收 | 支持组合的安装／部署产物、实机和性能质量对照 |

用户可按 `npm run runtime:build -- --install`、`npm run runtime:verify` 和 `npm run runtime:local -- --data-dir <私有目录> --workspace <独立工作区> --check` 复核，前置条件与隔离目录示例见[交付报告](../reports/2026-11-14-dsh-local-first-start.md#5-用户怎么自己复核)。本次不需要重复确认范围，后续按已批准阶段继续补齐缺口。

### 2026-11-15 Mac 桌面 DSH 接入与生产包交付

本批完成现有 React／Electron 前端到包内 DSH 的 Mac 接入、Swift MCP 租约、用量与执行事件、私人会话续接、实际取消和生产包验收。模型使用上游 localhost 合成服务及公开测试密钥；日常数据、旧业务库和付费账号未用于验收。可读入口为[桌面接入报告](../reports/2026-11-15-dsh-desktop-integration.md)。

本批是 DSH1 的 Mac 调用子项与 DSH5 的 Mac 打包子项，DSH0 的旧数据迁移等前置退出条件仍未完成。不能将一名 Bot 选择本地 DSH、MCP 样例通过或 App 打包成功写成 DSH0–DSH5 全部通过。

#### 实现和不变量

本地连接使用显式 `dshLocal` transport、手工模型目录、协议、基础地址与密钥引用。Swift 预检、模型菜单和实际执行共用模型校验；不支持无需认证、未知模型或未核实的思考档位。旧连接仍保持原 transport，跨执行器的旧 native ID 明确拒绝，不能隐式转换或重发。

`RelayLocalDSH` 和 `desktop-bridge.mjs` 将真实 SessionController、Agent loop、流式正文、工具和用量接回原 Workforce。Task／Assignment、认领和验收继续只有原业务写入者；`dsh-local-v1:<profile>:<nativeID>` 保存执行会话引用，运行回执不建立第二份任务库。

私人会话原先只允许 Pi 保留 native session；本批将包内 DSH 纳入同一保留条件，第二轮和宿主重启都续接原会话。取消核对当前 run／attempt，等待真实结束及持久化；未知执行不因进程重启而解除保护。撤权、工具失败、AUTH 及缺失用量都有独立事实，正常回合结束不能覆盖它们。

生产资源复用上游 `dsh-python-runtime-closure` 部署并加入同版本 SDK client pack，沿用链接实体化、workspace 包去重和依赖验证。布局明确声明 `deployed-runtime`；入口只从包内解析，版本不一致、非法路径和越界链接均拒绝。实际许可为 `LICENSE`、`THIRD_PARTY_NOTICES.md` 和 Node 许可，此处修正此前将 DSH 声明写为 `NOTICE` 的文件名。

GUI 验收先修正“模型菜单需要应用选择”和“工作目录等于 fixture 根目录”两处脚本问题，使用独立子工作区，保留隔离守卫。截图检查随后发现固定 Node 的 TypeScript 功能提示进入聊天；Swift 启动只禁用 `ExperimentalWarning`，其他 stderr 及结构化失败仍保留。修改后重新打包并复跑完整专项，旧失败和中间通过记录未覆盖。

#### 固定版本、生产包和指纹

最终产物为 `apps/desktop-client/release/mac-arm64/Dravion.app`，Apple Development 签名，没有公证。原生宿主、Widget、资源和严格签名检查都来自本次构建；它们不证明其他平台、公开发布或 Widget 的完整实机交互。

| 项目 | 实际值或结果 | 原始记录 |
| --- | --- | --- |
| DSH | 0.2.2-rc.3；39163dd30f703a79079e2d2446545cff3c453738 | [生产 manifest](../reports/assets/2026-11-15-dsh-desktop-integration/mac-package-final/dravion-dsh.json) |
| Node | 24.21.0；官方归档 SHA-256 bed7eea5325e1108f32ce5228ddd6a5f0f08a499ee42aa7442aea583702f6057 | 同上；按上游 primary-runtime 锁文件验证 |
| App | 0.1.0；构建号 20261115021518；Mac arm64 | [Mac 包 manifest](../reports/assets/2026-11-15-dsh-desktop-integration/mac-package-final/macos-package.json) |
| 最终打包 | npm run package:mac；退出 0；319.198 秒；MAC_PACKAGE_VERIFIED | [构建结果](../reports/assets/2026-11-15-dsh-desktop-integration/mac-package-final/result.json)、[原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/mac-package-final/build.txt) |
| 仓库外副本 | 完整 APFS clone；严格签名退出 0；五个关键文件 SHA-256 一致；9.832 秒 | [副本记录](../reports/assets/2026-11-15-dsh-desktop-integration/mac-package-final/relocated-app.json) |
| 最新原生测试构建 | node scripts/build-native.mjs --debug --tests；退出 0；19.130 秒 | [构建结果](../reports/assets/2026-11-15-dsh-desktop-integration/native-tests-build-final/result.json)、[原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/native-tests-build-final/build.txt) |

原始 21,630 个文件／链接再次校验通过，源码未改。签名后的关键二进制与桥接指纹如下；官方 Node 归档摘要与签名后二进制摘要是不同口径。

| 包内文件 | SHA-256 |
| --- | --- |
| Contents/MacOS/Dravion | e6aec4a466a52595eb5db46fa4bf575cefc2818ee8bb6a2ec828089c1af2629a |
| Contents/Resources/app.asar | 21d259b1653dab7c5da8c6ba60e685b289827fae13be491a52607bbd492244e1 |
| Contents/Resources/dravion/sidecars/dsh/node | 9762a70e09898646f73069376564f933056a8c2ec4c0206ecc61f16af523777c |
| Contents/Resources/dravion/sidecars/dsh/bridge/desktop-bridge.mjs | af852fe8c5c7fbaeead5b848586daa5ffa1fdb916ff5b08fdde7f48f194c0486 |
| Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost | e868958596f13bab52a8cdfcd8437595d04eba22cbe0e7e62457894b0a560524 |

`LocalDSH.swift` 的本轮源码 SHA-256 为 `4d9885992b76d3cb2ca402a17b7d133e952e046d22867a2a3f269d36a0111e80`；release 包和最新 debug 测试构建都记录该输入。其他源码、脚本与包内输入以最终验证 JSON 的逐文件指纹为准。

#### 最终验证命令与结果

先编译最新原生测试，再使用仓库外 App 的 DSH 和原生宿主运行专项。每个后端测试进程组硬限仍为 60 秒；构建耗时单独计量，以下时间均不是模型推理性能结论。

| 命令或分组 | 用例口径 | 退出码与进程耗时 | 完整命令及输出 |
| --- | --- | --- | --- |
| npm run runtime:verify -- --evidence-dir …/runtime-final | 62 项 Node、4 项 Python；原始源码校验；18 个执行步骤 | 全部 0；步骤合计 25.946 秒 | [运行时记录](../reports/assets/2026-11-15-dsh-desktop-integration/runtime-final/verification.json) |
| adapter-contracts | 38 项 Node 契约，属于上述运行时测试的重复复核 | 0；0.755 秒 | [原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/adapter-contracts.txt) |
| native-contracts | LocalDSHTests／AuthorityTests，25 项 Swift | 0；4.628 秒 | [原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/native-contracts.txt) |
| desktop-contracts | native-runtime／server／projection，217 项 TypeScript | 0；1.090 秒 | [原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/desktop-contracts.txt) |
| desktop-bridge-integration | 8 项真实 DSH 桥测试，使用仓库外 Node／runtime | 0；6.182 秒 | [原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/desktop-bridge-integration.txt) |
| real-desktop-dsh | 3 项真实 HTTP／NativeRuntime／Swift 宿主测试，使用仓库外二进制 | 0；6.290 秒 | [原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/real-desktop-dsh.txt) |
| node scripts/smoke-electron.mjs --local-dsh | 最终打包 GUI，五轮任务与两种主题 | 0；21.715 秒；正常退出并清理 fixture | [runner 记录](../reports/assets/2026-11-15-dsh-desktop-integration/gui-verified/runner-result.json)、[GUI 结果](../reports/assets/2026-11-15-dsh-desktop-integration/gui-verified/result.json) |

桌面五组由 `python3 scripts/verify-dsh-desktop.py --suite all --dsh-package <仓库外 App 的 dsh> --native-binary-dir <同一 App 的原生宿主> --evidence-dir …/desktop-final` 统一执行；实际绝对路径、完整 argv 和 60 个源码／脚本指纹保存在 [verification.json](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/verification.json)。它们与 runtime-final 的独立源码验证和 GUI runner 指纹共同构成本轮输入证据。

#### 真实集成用例与验收编号

下面保留完整用例名，方便从行为追溯到脚本。编号只关联该用例实际覆盖的子项，不能提升同编号中的迁移或其他平台要求。

| 完整用例名 | 证明范围 | 关联编号 |
| --- | --- | --- |
| desktop cancellation waits for real closure and ignores a stale run id | 等待实际结束，旧取消不影响当前执行 | DSH-AC04 |
| an unexpected native Host death remains unknown across desktop process restart and is never replayed | 异常死亡后保持 unknown，重启不重放 | DSH-AC04 |
| a real authentication error remains failed and missing usage never becomes zero | AUTH 保持 failed，未知用量不填零 | DSH-AC03／04 |
| the real desktop Agent discovers two independent native leases and retains a revoked tool failure | 两服务独立，撤权错误保留 | DSH-AC01／07 |
| real MCP Fiber disposal unregisters all tools and revoking one grant leaves the other usable | 清理注册，局部撤权不影响另一授权 | DSH-AC01／07 |
| the real desktop bridge checks without model traffic and resumes/idempotently replays a durable answer | 启动检测不调用模型，重复身份返回已有回执，原会话恢复 | DSH-AC03 |
| desktop read-only presets reject a real write and a completed turn preserves the failed tool | 真实只读拒绝，正常回合结束保留失败工具 | DSH-AC07 |
| desktop writable presets use the original DSH filesystem tool within the selected workspace | 原文件工具在指定目录真实落盘 | DSH-AC03／07 |
| sends through the frontend HTTP contract, calls a Swift MCP lease and resumes one session after restart | HTTP 收件幂等、Swift 目录调用、正文／用量、重启后一个 profile 续聊 | DSH-AC03／04 |
| confirms a real stop, preserves the session and ignores an old cancellation | 原生宿主停止确认、停止后继续、旧 attempt 取消无效 | DSH-AC04 |
| keeps a model authentication failure visible without repeating the request | 原会话错误可见，模型只请求一次 | DSH-AC03／04 |

HTTP 原生测试的[两轮事实](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/fixtures/desktop-two-turns.json)、[停止事实](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/fixtures/desktop-cancel.json)和[认证失败事实](../reports/assets/2026-11-15-dsh-desktop-integration/desktop-final/fixtures/desktop-auth-error.json)已单独保存。其中两轮共三个模型请求，profile 数量保持 1；消息 ID 在宿主重启前后保持一致。

#### GUI、失败历史和清理

GUI 通过真实产品入口创建并编辑连接、选定模型和原项目，第一轮调用 Swift MCP 并保存用量，第二轮请求包含第一轮文本，renderer 重载后仍能看到两轮历史。第三轮等待真实停止，第四轮继续成功，第五轮 AUTH 失败只调用一次。最终五个 Assignment 为三次 completed、一次 cancelled、一次 failed，callState 全部 idle，共六个合成模型请求，见[调用事实](../reports/assets/2026-11-15-dsh-desktop-integration/gui-verified/dsh-gui-evidence.json)。

浅深色连接、模型菜单、工具过程、两轮聊天、停止和 401 截图均保存在 `docs/reports/assets/2026-11-15-dsh-desktop-integration/gui-verified/`，图像入口见报告。最终聊天没有 ExperimentalWarning，renderer 未捕获异常为 0。

前两轮失败分别是验收漏点“应用选择”和误选 fixture 根目录；后者由原隔离守卫正确拒绝。原[第一轮失败](../reports/assets/2026-11-15-dsh-desktop-integration/gui/runner-result.json)、[第二轮失败](../reports/assets/2026-11-15-dsh-desktop-integration/gui-complete/failure-diagnostics.json)及其截图保留。`gui-final/` 是修正工作区后、清理 Node 提示前的中间通过记录；最终版本以 `gui-verified/` 为准。

GUI 记录同时保留 25 条 501 控制台错误，涉及 inbox、app-triggers、limit-resets、presence/active、attachment-storage 五类原前端接口。它们未适配，未改成空成功；[renderer 诊断](../reports/assets/2026-11-15-dsh-desktop-integration/gui-verified/renderer-diagnostics.json)明确区分控制台错误和未捕获异常。因此本轮不声称全部旧前端功能迁移通过。

最终 GUI 自行正常退出并删除隔离业务数据与浏览器缓存。两份本次临时 App 副本及相关进程在验收结束后清理，最终源码／脚本、发布包指纹与清理结果见[最终核对](../reports/assets/2026-11-15-dsh-desktop-integration/final-validation.json)。预先存在的用户 Chrome 和 CDP proxy 未被关闭。

#### 全仓验证与剩余阶段

刷新后的架构 inventory 为 60 routes、88 Zod schemas。`npm run verify` 完成边界、许可、架构、两组脚本测试和根 TypeScript；全量 Vitest 在 Temporal 测试期间达到 60 秒总进程组上限，SIGKILL，退出 -9，实际 60.017 秒。最新[失败记录](../reports/assets/2026-11-15-dsh-desktop-integration/repository-complete/verification.json)和[原始输出](../reports/assets/2026-11-15-dsh-desktop-integration/repository-complete/repository-validation.txt)保留，全仓未取得通过结果。

本批没有提交、推送、安装替换或服务器部署。各阶段的最新状态如下；已完成的局部证据不替代剩余退出条件。

| 阶段 | 本批实际进展 | 剩余退出条件 |
| --- | --- | --- |
| DSH0 | 固定源码、独立控制、生产闭包与版本／路径拒绝有证据 | 旧数据迁移、旧写入者切换、回滚和旧版性能基线 |
| DSH1 | Mac 单 Bot 前端调用、Swift MCP、正文／用量、实际停止及重启续聊子项通过 | DSH0 迁移前置、日常配置与完整本地兼容，整阶段不提升为全部通过 |
| DSH2 | 本地 DSH 与现有契约衔接已有部分证据 | 十五域迁移、五类 501 适配、三类 Agent、FT 完整规格及逐平台功能回归 |
| DSH3 | 保留现有私人身份与协作限额 | 长期员工异步沟通、协作、插话和重复消息完整样例 |
| DSH4 | 未部署个人实例 | 服务器、配对设备、持续运行、接管、升级和备份恢复 |
| DSH5 | Mac arm64 生产包、签名与仓库外 GUI 子项通过 | Windows／Linux 实机、公开发布条件、同模型任务的性能及质量对照 |

用户复核命令、固定依赖和安全模型输入条件见[桌面接入报告第 6 节](../reports/2026-11-15-dsh-desktop-integration.md#6-怎么自己复核)。个人服务器与实际模型测试分别需要相应运行输入，其他已批准本地实施继续按阶段推进。

### 2026-11-15 DSH 原生插件与本地兼容补齐

用户要求继续补齐本地缺项并保留 DSH 官方插件机制，随后明确允许用本机 DeepSeek 配置做真实模型验收。本批继续复用既有业务写入者，新增插件管理、规格／阶段资料、同目录备份恢复和五类前端兼容接口。可读入口为[本批报告](../reports/2026-11-15-dsh-plugins-and-compatibility.md)。

#### 插件实现与边界

`plugin-profile.mjs` 维护产品私有的上游 profile；`plugin-management.mjs` 直接调用 DSH PluginManager；`plugin-bridge.mjs` 和桌面 `DSHPlugins` 只管理 IPC 和本次子进程。安装复用上游 pnpm、版本兼容、依赖、构建脚本批准和失败回滚，默认停用，原 Dravion 工具声明格式保持独立。

执行数据各自隔离，插件选择共用 `dsh-runtime/plugins/profiles/dravion/`。桥接与真实 DSH 子进程各持共享读租约，修改需要独占；上一次包安装进程未停止也不能修改或开始执行。运行模型不能调用管理接口。正常退出释放进程；异常退出后的活 PID 仍阻止包变更。

官方 session-search 已真实加载、调用并在停用后从工具目录移除；本地 MIT fixture 经真实 pnpm 安装、启用、停用、卸载，不兼容版本恢复原 manifest。依赖 DSH 官方页面的组件没有全部迁入，Windows 插件管理明确拒绝；这些不因安装器可用而升级为兼容。

#### 数据、规格、资料和接口

`scripts/desktop-data.py` 使用原 Workforce 文件锁、SQLite backup、完整清单和内容摘要，恢复只允许原目录；中断保持标记且阻止所有业务写入。状态 v2、协作 schema v1／v2 有明确版本限制；过新版本在初始化写入前拒绝。真实原生宿主往返核对原身份、项目、任务、知识、消息、附件及会话关系，重复 sendID 仍幂等。未操作日常数据。

项目规格由 `RelayProjectContext` 统一装配，原 assignment 固定文本、hash、需求 ID 和修订。四类入口共用它，排队／重试保留原版，不同版本不合批；新规格使旧执行会话失效。必需内容超限、编码、缺失及越界明确失败。人工核对必须绑定实际 scope、attempt、revision 和文件证据；模型自报不会更新人工状态。

阶段资料由 `RelayStageArtifactStore`／`RelayStageRecorder` 保存不可变副本，复用描述符相对打开和文件 hash。普通文件、资料学习和媒体准备接到原 attempt；25 帧完整分页，转写失败保留已有证据，实际交付另记。回执读取并复核受管副本，证据 I/O 失败不使已经结束的执行继续 running。

以下五接口已经接回真实投影或明确能力状态。`app-triggers` 的 HTTP 200 表示能读取配置／状态，不表示外部触发服务已实现。

| 接口 | 本地语义 |
| --- | --- |
| GET /api/inbox | 回执、交接、问题、倡议和只影响展示的已读状态 |
| GET /api/app-triggers | 可读触发器状态；service.available 为 false |
| GET /api/limit-resets | 显式绑定账户的有效额度窗口，未知值保留 |
| POST /api/presence/active | 校验语言、时区与存在的会话，再保存活动状态 |
| GET /api/attachment-storage | 真实用量；上传单项 20 MiB、总量 512 MiB，显式清理有保护和失败数量 |

#### 可重复运行的契约验收

`scripts/verify-dsh-desktop.py` 分组运行，每个测试进程组硬上限 60 秒；Swift 必须发布非零测试数。一个进程内多个 test target 的摘要累加，不再只取末尾一组。core 使用构建后的 RelayCore 测试，unit 使用构建后的原生宿主测试，integration 显式启用真实 DSH 与桌面链路。

| 最新分组 | 方法口径或类型 | 进程耗时 | 证据 |
| --- | --- | --- | --- |
| core-collaboration | 56；ProjectTeam／Workforce／ConversationRouting／Queue／CallConfiguration；含素材导出跳过记录 | 10.122 秒 | [core-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/core-verified/verification.json) |
| core-agent-pi | 16；真实固定 Pi 与本地模型服务 | 4.541 秒 | 同上 |
| core-agent-codex | 46；模拟 CLI／App Server 协议 | 15.906 秒 | 同上 |
| core-capabilities | 63；三态能力、上下文、工具及文件回执 | 7.050 秒 | 同上 |
| core-employee-state | 49；预算、暂停、员工记忆及技能 | 5.683 秒 | 同上 |
| core-learning | 53；两个 target 的 47＋6；浏览器、读图、媒体、知识 | 4.947 秒 | 同上 |
| desktop-bridge-integration | 8 项真实 DSH 桥 | 8.356 秒 | [integration-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/integration-verified/verification.json) |
| real-desktop-dsh | 5 项：真实桌面 DSH、原生数据往返、真实插件目录响应 | 8.650 秒 | 同上 |
| repository-validation | 全仓 verify；59 个文件／663 项 Vitest，退出 0 | 20.006 秒 | [repository-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/repository-verified/verification.json) |

核心六组报告合计 283 项，并记录 `writesTheWorkbenchFixture` 因未设置导出目录跳过。桌面 TypeScript 检查退出 0，见[原始输出](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/desktop-typecheck-final.txt)。这次全仓通过取代之前超时的当前结论，旧失败保留。

新增关键用例把同一行为的正常和拒绝路径放在一起，完整输出保存在上述目录及本批最终生产包验收中。

| 完整用例名 | 证明范围 | 关联编号 |
| --- | --- | --- |
| restores real native identities, messages, projects, tasks, knowledge, files and session links | 真实 Swift 宿主备份／恢复与关联、重复收件 | DSH-AC02 |
| futureDatabaseIsRejectedBeforeAnyMutation | 过新数据库零初始化写入 | DSH-AC02 |
| interruptedRestoreBlocksEveryWriterBeforeOpeningDatabase | 中断恢复阻止业务写入 | DSH-AC02 |
| fourProductEntryPointsUseOneVersionAndUnboundChatStartsWithoutIt | 四类实际装配入口，同项目同版、未绑定不泄露 | DSH-AC06／FT2 |
| queuedMessagesKeepTheirVersionAndDifferentVersionsNeverBatch | 排队固定版本、变更不合批 | DSH-AC06／FT2 |
| immutableVersionsAllFramesPaginationAndScopeChecks | 版本副本、25 帧分页、scope 拒绝 | DSH-AC06／FT3 |
| nestedFilesSymlinksSecretsAndLimitsAreVisibleFailures | 嵌套目录、符号链接、凭据路径、上限均明确 | DSH-AC06／07 |
| uiCommandsPinSpecificationsRequireEvidenceAndRejectOldAttempts | 用户核对必须绑定证据与当前版本／attempt | DSH-AC06／FT2 |
| evidenceFailureCannotKeepFinishedExecutionRunning | 保存证据失败仍结算实际执行 | DSH-AC04／06 |
| receiptReadsManagedReportAndRejectsChangedFiles | 回执复核内容摘要后接受 | DSH-AC06 |
| dshWritesRequireTheirOwnExplicitSuccessfulReceipt | 仅匹配完成结果进入文件回执；拒绝错误、取消、缺状态和重复 | DSH-AC03／06 |
| workspaceAliasesKeepAbsoluteToolPathsRelativeWithoutResolvingLeafSymlinks | 文件创建前 POSIX 根别名与叶子链接边界 | DSH-AC06／07 |
| reads the real upstream plugin catalog through the desktop response contract | LocalizedText 两种形态、registry:null、两个按需官方 bundle 的安装目标 | DSH-AC01／07／FT4 |

#### 在线 DeepSeek 与修复记录

使用用户授权的本机 DeepSeek 凭据，仅向模型发送合成任务。两个执行器顺序使用 `deepseek-flash`、同输入和 R1；每轮重复发送同一 sendID，核对准确文件、第二轮口令、同 native session、实际用量和阶段副本。实际计时在 executor emit 捕获首个有效文本／工具输出，排队使用内存高精度时间，避免数据库秒级日期产生负值。

最终原生测试构建为 `node apps/desktop-client/scripts/build-native.mjs --debug --tests`，退出 0，36.284 秒；[构建记录](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/native-build-verified/result.json)与[输出](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/native-build-verified/build.txt)保存。最终 `TurnChanges.swift` SHA-256 为 `4b8f09ee0ba6076ee6fb63e8f96429e1b39e4e765cc7d0e80a0df19705941662`。

| 验收 | 进程耗时 | 两轮业务总耗时 | 上报总 token | 结果 |
| --- | --- | --- | --- | --- |
| DSH | 9.652 秒 | 6.741 秒 | 32,774 | [deepseek-dsh-posix](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-dsh-posix/verification.json)，通过 |
| Pi | 6.719 秒 | 4.926 秒 | 27,282 | [deepseek-pi-posix](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-pi-posix/verification.json)，通过 |

完整输入、四次测量、token 分项、质量校验与输入指纹见[同条件对照](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/deepseek-comparison.json)。两者文件与口令均正确；这不是统计基准，不能据单个样例宣称通用速度或 token 优势。

失败历史保留：`deepseek-first` 暴露未解析 DSH 成功写入回执；`deepseek-dsh-final` 和 `deepseek-dsh-verified` 暴露新文件在创建前返回 POSIX 路径。Foundation 对已存在文件会缩短 `/private/var`，原先只用已存在文件的回归漏掉该时序；新增固定用例先有三处失败，再以工作目录 realpath 修复，27 项通过。路径修复不会解析或放行叶子符号链接。

`gui-plugins-first`／`second` 暴露官方标题 union 和 registry:null 两处 schema 缺口；`gui-evidence-first`／`second` 是验收选择器未覆盖 label 中提示及选项的问题。`evidence-first`／`second` 保留阶段目录枚举及 fixture executor 修正记录。`temporal-first` 保留超时，`temporal-fixed` 六项实际工作流测试通过；这些中间结果不取代最终指定版本。

#### 最终生产包、GUI 和清理

最终 `npm run package:mac` 退出 0，128.006 秒，DSH 原始 21,630 个文件／链接的构建前后校验通过。包版本 0.1.0，构建号 20261115154834，Mac arm64，Apple Development 签名、未公证。APFS 副本放到仓库外后在 4.517 秒通过完整包校验，八个关键文件一致；见[构建记录](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/mac-package-final/result.json)与[仓库外复核](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/mac-package-final/relocated-app.json)。

正式部署先复用上游 dependency closure，再把 CLI 和 SDK client 的真实 pnpm pack 产物放入已物化的包内目录。上游由正式 CLI manifest 正确识别安装环境，两个按需官方子 Agent 包返回同版本安装目标。提取前拒绝越界路径，提取后检查名称、版本和 workspace 依赖残留；没有改写原始 DSH 源码。

以下为最新生产包专项，均退出 0；完整命令及源码指纹见 [packaged-final](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/packaged-final/verification.json)。先前的 packaged-verified、gui-*-package 保留为中间记录。

| 分组 | 数量 | 进程耗时 |
| --- | --- | --- |
| dsh-plugins | 5 项 | 25.863 秒 |
| data-backup | 6 项 | 0.312 秒 |
| adapter-contracts | 38 项 | 0.719 秒 |
| native-contracts | 36 项 | 6.678 秒 |
| desktop-contracts | 232 项 | 16.049 秒 |
| desktop-bridge-integration | 8 项 | 5.787 秒 |
| real-desktop-dsh | 5 项 | 6.429 秒 |

四组真实桌面交互均通过：插件 31.93 秒、工作资料 10.95 秒、项目群 14.75 秒、本地 DSH 15.25 秒。命令为 `node apps/desktop-client/scripts/verify-flows.mjs dsh-plugins work-evidence project-team local-dsh`，实际二进制、脚本和包指纹在 [GUI runner](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/gui-package-final/runner-result.json)。每组使用合成模型，正常退出并删除隔离数据与浏览器缓存；截图见本批报告。

最后诊断修复了三项实测问题。调度保留队列槽位但尚无 attempt 时读取 progress 导致发送返回 500；`currentProgress` 现在集中匹配真实 attempt，四个启动／缺进度／旧进度／匹配进度用例通过。插件长路径错误从 870 像素撑到 1027 像素，改为完整换行，最终宽屏与窄屏内部 scrollWidth 分别等于 870、530 像素。第三项是正式部署 manifest 残留 workspace 标记造成官方安装目标不可用，已由上述真实打包修复。

固定失败证据为 [projection-start-regression-before](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/projection-start-regression-before/result.json)、[official-install-target-before](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/official-install-target-before/result.json)和 [gui-diagnostics-before](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/gui-diagnostics-before/flow-verification.json)。最终 GUI 无未捕获异常或意外 5xx，保留无效包输入 400 与 Slack 管理未接入 501。`repository-final` 的 ENOENT 来自验证与打包并行扫描暂存目录，等待打包完成后串行重跑通过。

新增调度回归后的全仓 `npm run verify` 为 59 个文件、667 项 Vitest，另含 4 项清理保护测试，退出 0，20.302 秒，见 [repository-cleanup-verified](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/repository-cleanup-verified/verification.json)。桌面最终类型检查退出 0，1.668 秒，见[输出](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/cleanup/desktop-typecheck.txt)。前面 663 项是新增四例前的历史口径。

用户随后要求清理无用代码和构建垃圾。删除四份无引用根目录压缩代码共 3,757,589 字节，36 处构建目录／文件共 10,471,841,792 字节的文件系统分配量，以及 11 个空目录；原源码、当前发布包、sidecar、依赖、用户数据和其他 worktree 保留。清理工具默认预览，实际执行必须记录结果，并检查 Git 归属、符号链接、真实活进程和 inode 变更。其四项测试覆盖拒绝与保留路径，已加入全仓 verify。

清理后的发布包再运行 `verify-flows.mjs local-dsh`，21.54 秒通过，见[再次启动](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/gui-after-cleanup/flow-verification.json)。已删除构建输入中必要的五份清单先归档；本次两份临时 App、最终源码／发布包指纹、凭据与进程检查见[最终核对](../reports/assets/2026-11-15-dsh-plugins-and-compatibility/final-validation.json)。构建缓存已经清理，后续原生测试先构建再执行。

#### 本批阶段定位

本批完成上述本地执行与兼容子项，十五域和三类 Agent 的保留范围见报告矩阵。产品任务、调度和业务存储继续由 Swift RelayCore 管理，工作区业务权威迁移尚未实现；不能将这些子项写成 DSH0–DSH5 整体完成。

| 阶段 | 最新证据 | 仍需独立交付 |
| --- | --- | --- |
| DSH0 | 旧关联、原写锁互斥、同目录备份恢复及拒绝路径 | 向新业务内核导入数据并切换工作区写入权；任意旧版本／跨系统迁移 |
| DSH1 | Mac 前端到包内 DSH 的执行连接、真实 DeepSeek、续聊、取消和用量 | 工作区主入口改接新业务内核；其他平台和全部日常模型配置 |
| DSH2 | 原业务链的十五域保留矩阵、五接口、三 Agent 契约、规格及阶段资料 | 业务规则及存储迁至新宿主；各域原规划的未实现功能及逐平台对等 |
| DSH3 | 原宿主上的定向沟通、交接、插话、限额、恢复与 GUI 受控协作 | 新业务内核上的协作迁移；在线多人质量、长期负载与其他平台 |
| DSH4 | 本地恢复工具可复用 | 个人服务器、设备配对、云电脑、持续运行 |
| DSH5 | 最终 Mac 签名包、仓库外运行、清理后独立启动及在线同任务对照已通过 | Windows／Linux 实机、公开发布／公证 |

### 2026-11-15 业务权威复核与状态纠偏

用户指出本地架构仍保留 Swift 业务内核。本次只读核对确认该判断：`electron/main.ts` 在 Mac 上创建 `NativeRuntime`，`DesktopAuthority` 创建原 Store、Scheduler、Workforce、知识库和自动化宿主；`RelayLocalDSH` 只适配执行协议，不保存产品任务状态。当前工作区为 `desktop/scheduler-visuals`、HEAD `c83bdab4` 加未提交改动，RelayCore 有 126 个 Swift 文件，Relay 有 506 个；本地 Package.swift 使用源码 target。

运行进程来自构建号 `20261115154834` 的新发布包，仍包含 Swift 原生宿主；包内 DSH 的 Node、桥接脚本和来源清单均存在。日常私人 Bot 的 DSH 连接未设置 transport，按当前源码解析为 `cli`，并没有因打开新版转为 `dshLocal`。核对仅保留连接类型和 transport，没有复制凭据、消息或数据库。

已更新整合方案 §3 和本批报告，移除过期的“前端和安装包未迁入”现状描述，并将尚未完成的业务权威迁移列回最新阶段表。同目录备份恢复与原写锁互斥仍保留其实际证据，不再被表述为新旧业务内核的写入权交接。此次没有改产品代码、模型配置或用户数据，也没有重建缓存。

七个源码文件的行号与 SHA-256、安装包信息、进程及脱敏配置摘要见[只读证据](../reports/assets/2026-11-15-dsh-authority-status/inspection.json)。文档链接、证据一致性和空白检查见[核对结果](../reports/assets/2026-11-15-dsh-authority-status/validation.json)，可读说明见[业务权威报告](../reports/2026-11-15-dsh-authority-status.md)。

### 2026-11-17 工作区业务权威迁移与配置续作

本批从 11 月 16 日开始，完成新业务权威及其兼容子项，未升级日常数据、未安装或发布生产包。用户可读结论、截图与完整缺口见[工作区迁移报告](../reports/2026-11-16-dsh-workspace-migration.md)，F01–F15 的需求沿用原功能清单，当前状态统一更新在[十五域迁移矩阵](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md#4-全功能清单及现状)。前文 11 月 15 日的“仍为 Swift 业务内核”保留为历史，不能用它概括新工作区现状。

#### 实际权威与源码

`packages/workspace-core` 直接复用固定 Super-agent Engine，SQLite 事务承载任务、命令、事件、冻结配置与执行副作用。`WorkspaceHost` 管理交付持久化及未知调用保护；`WorkspaceRuntime` 提供原 HTTP／SSE 契约。Swift `--system` 只接执行器、凭据与系统方法，不创建旧 Store、Scheduler、Workforce 或知识业务库。

入口读取有效迁移标记后选择 TS；未迁移目录保留旧入口，迁移中、损坏标记或不对等平台拒绝打开新库。离线导入保留旧对象、未知字段、消息、附件、知识与原生会话；旧发布二进制不能写升级目录。固定 DSH 和 Super-agent 提交分别为 `39163dd30f703a79079e2d2446545cff3c453738`、`8c32a9dc5d72c033816c6a8110b37f40cf94fba4`。

工作流直接复用 core 的图、触发器和完成规则，记录存于原 `run` 对象族；版本、门控、等待、重叠、去重、停止及重启恢复通过验证。未支持的旧定义保留并显示原因。技能 MCP 直接使用官方 SDK 的无状态 HTTP，按次内存令牌每次重验员工、权限、模型时段及停止状态；撤销不能复活。

规格在收件时冻结正文／hash／revision／需求编号；回执与逐项验收核对冻结版本。文件副本只来自明确成功的 write／edit，拒绝敏感、越界、符号链接与迟到工具结果；缺失显示 partial。知识保留版本、来源及 tombstone，员工私人记忆不广播到群聊。

#### 本批实测问题与修复

真实在线验收暴露 `cacheReadTokens` 与桌面 `cachedInputTokens` 的映射差异，修复后保留重复事件去重和未知值语义。启动代理表补上 `dsh`，真实系统测试使用不可打开的 v99999 旧状态哨兵证明未实例化旧业务权威。

原生流式增量曾被作为完整文本快照发布，界面残留 `Y`／`NFIRMED` 等尾块；collector 现在按模型 attempt 累积，工具边界后的新步骤重置，终态正文校正且保留前置说明。`streamedChunksBecomeSnapshotsAndKeepSeparateModelSteps` 和新旧窗口回归通过。TS 投影也保留原生 changes、checkpoint、omitted 与 root，重启后的文件卡片不再丢失。

新增配置删除复用 `RelayStore` 依赖规则，并覆盖新 work、旧 run／assignment、当前与冻结工作流。删除事务同时保存审计和不可复用身份；已完成历史与文件保留。连接删除与保存串行，凭据清除失败留下持久门控，恢复后重试删除。16 项配置回归含未知执行、待回执、冻结工作流、失败恢复、并发保存及事务回滚。

单字段启停／思考命令拒绝夹带其他设置。员工编辑核对名称、职责、候补、时区及允许模型；导入配置存在旧失效引用时仍允许暂停。完整模型能力、项目字段、所有配置关系仍未迁完，不将本批校验称作全量等价。

#### 最终验证命令与结果

最终定向命令为 `python3 scripts/verify-dsh-desktop.py --suite workspace --legacy-host <旧发布宿主> --evidence-dir <新证据目录>`。旧发布宿主实际路径和 SHA-256 保存在记录中；每个测试进程组硬超时 60 秒。下列日志包含完整用例名，未跳过旧版本封锁测试。

| 验证组 | 实际结果 | 耗时 | 永久证据 |
| --- | --- | --- | --- |
| 迁移与旧写入者 | 8 项通过 | 3.594 秒 | [workspace-migration.txt](../reports/assets/2026-11-16-dsh-workspace-migration/workspace-configuration-verified/workspace-migration.txt) |
| 内核及 DSH | 54 项通过 | 3.196 秒 | [workspace-core.txt](../reports/assets/2026-11-16-dsh-workspace-migration/workspace-configuration-verified/workspace-core.txt) |
| 桌面／系统／配置 | 91 项通过 | 18.136 秒 | [workspace-desktop.txt](../reports/assets/2026-11-16-dsh-workspace-migration/workspace-configuration-verified/workspace-desktop.txt) |
| Swift 流式契约 | 7 项通过 | 2.592 秒 | [workspace-native-stream.txt](../reports/assets/2026-11-16-dsh-workspace-migration/workspace-configuration-verified/workspace-native-stream.txt) |
| 类型检查 | 退出 0 | 1.742 秒 | [desktop-build-configuration-guarded](../reports/assets/2026-11-16-dsh-workspace-migration/desktop-build-configuration-guarded/verification.json) |
| UI／Electron 构建 | 退出 0 | 18.914 秒 | 同上，记录每条命令及日志 |
| Swift 宿主／测试构建 | 退出 0 | 23.351 秒 | [native-stream-fixed](../reports/assets/2026-11-16-dsh-workspace-migration/native-stream-fixed/result.json) |
| 全仓 npm run verify | 75 文件／853 测试通过，1 在线项默认跳过 | 23.465 秒 | [repository-configuration-guarded](../reports/assets/2026-11-16-dsh-workspace-migration/repository-configuration-guarded/verification.json) |

定向合计 160 项，与全仓集合存在重叠，不能相加成不同测试数。全仓额外执行边界、许可、架构清单、类型检查及脚本回归；曾因架构清单过期和 Temporal 隐式下载失败，分别刷新清单及独立准备依赖后保持原 60 秒上限通过。

真实 DeepSeek 命令为 `node scripts/verify-dsh-deepseek.mjs --authority workspace --agent dsh --model deepseek-flash --evidence-dir <新证据目录>`。只使用已授权配置和合成输入，TS 经原 HTTP／SSE 直接调 DSH；两轮重复 sendID 各只执行一次，原生会话跨重启保留。第一轮工具、文件耗时 8.094 秒，token 输入／输出 1209／320、缓存读取／写入 23680／0；第二轮 1.526 秒，335／14、4480／0。模型身份 `modelVerified=false`。

实际文件为 `1002\n`，SHA-256 `8d2510d85c94c519a91dbab464e232a824442bc7f6ef8901d8b5534825373878`；第二轮回答原口令，SSE 收取 44972 字节。在线结果见 [live-result.json](../reports/assets/2026-11-16-dsh-workspace-migration/deepseek-workspace-usage-fixed/live-result.json)，不把单样例耗时当性能基准，也不把这条直接链当 Electron／Swift 在线实测。

GUI 最终命令在 `DRAVION_WORKSPACE_FIXTURE=1`、显式 Debug native host、隔离证据目录下执行 `node apps/desktop-client/scripts/verify-flows.mjs workspace-authority local-dsh`。前者使用合成执行器，12.710 秒；后者经过固定真实 DSH 与真实 MCP、使用 localhost 合成模型，15.110 秒；均通过。另设 `DRAVION_WORKSPACE_FIXTURE=0` 的旧权威 `local-dsh`，24.360 秒通过。

新窗口覆盖技能保存／发现、配置删除、两轮原生续接、刷新、实际文件卡、中文停止与认证失败不重放；旧链验证共享 collector 修复兼容。浅深图与结果见[新权威 GUI](../reports/assets/2026-11-16-dsh-workspace-migration/gui-workspace-configuration-guarded/flow-verification.json)、[旧权威 GUI](../reports/assets/2026-11-16-dsh-workspace-migration/gui-legacy-stream-final/flow-verification.json)。每组归档 `runner-inputs.json` 和 `native-build.json`，断言运行期间输入不变，并在结束后退出进程、清除隔离数据与缓存。

失败证据继续保留：`deepseek-workspace-first` 是缓存映射失败，`workspace-stream-before` 是正文尾块，`gui-workspace-first` 是 `/var` 与 `/private/var` 路径别名，`native-system-dsh` 是首版 Swift 分支类型错误，`configuration-first` 是 TypeScript 索引类型错误。`workspace-configuration-guarded` 的唯一失败是测试把更新后的员工仍当数组首项；按 ID 核对后通过，产品排序未改。

#### 阶段退出状态

本批建立了真实新业务权威，但没有据此提高完整阶段的完成等级。以下是继续实施的顺序与边界，当前本地工作无需用户提供新输入。

| 阶段 | 本批已取得的证据 | 尚未满足的退出条件 |
| --- | --- | --- |
| DSH0 | 固定来源、离线旧库迁移、新旧互斥、旧二进制封锁与回滚 | 全配置／MCP 兼容及同条件旧版性能基线 |
| DSH1 | 原前端到新权威、Swift、DSH 的隔离链与独立在线 DeepSeek；续聊／停止／历史 | 全功能升级体验、生产入口与日常配置覆盖 |
| DSH2 | 知识／技能／工作流／规格／资料、配置删除、员工多会话及十五域迁移矩阵 | 全工具、全部知识维护、三类真实 Agent 共契约、各平台等价 |
| DSH3 | 定向收件、问题续接、回执及停止保护 | R92 两协作者／四调用完整迁移、长期异步交接、预算／候补与汇总 |
| DSH4 | 新单写者与离线备份可作为前置基础 | 个人服务器、配对、云电脑、人接管、断开本机持续执行及恢复 |
| DSH5 | 本批 Debug 构建、真实窗口和永久指纹 | 最终生产包、Mac 公证／发布、Windows／Linux 实机和完整对照 |

经典 `asTask`、旧 assignment 全控制、普通任务预算、quota／companion、自动化脚本和主动工作也仍在对应域清单中。CLI／系统能力存在不代表所有产品工具已经迁入。另一会话实施的 Claude 账号与前端媒体修改保留，并由各自报告负责；本批未提交、推送或覆盖其他会话工作。

#### 2026-11-17 员工多会话续作完成记录

本次续接 R19／R29／R66／R82／R92 的员工多会话要求。原双栏界面、搜索、独立草稿与历史分页完整复用；新工作区保存私聊归属，原子创建 channel、选择和审计，消除三次独立写入之间的残留窗口。界面偏好不能重写归属，普通群聊即使名为旁聊也不能获得私人记忆。

旧 `threads:*` 索引在首次打开时转换为原 channel 的归属与显示标题；保留原名称、消息、选择和原生会话，旧索引全文及缺失引用保存在迁移记录。重复归属、多成员冲突整笔拒绝并保留原始数据。员工、频道与项目记忆分别校验，记忆撤销后旧队列不能携带旧上下文继续执行。

最终 [workspace-conversations-verified](../reports/assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/verification.json) 为 8 项迁移、54 项内核、102 项桌面、7 项 Swift，共 171 项；各组 3.222、2.910、20.026、6.341 秒。桌面组含新增 11 项会话契约；此前 HTTP／投影／会话合计 233 项通过，作为中间记录保留。所有后端进程组仍硬限 60 秒。

最终类型检查 1.806 秒、构建 18.207 秒，[记录](../reports/assets/2026-11-16-dsh-workspace-migration/desktop-build-conversations-final/verification.json)均退出 0。全仓 `npm run verify` 为 76 个通过文件、864 项通过，1 项在线默认跳过，22.257 秒，[完整证据](../reports/assets/2026-11-16-dsh-workspace-migration/repository-conversations-final/verification.json)已保存；不能与专项相加成不同测试数。

Electron 新权威多会话 [GUI 最终组](../reports/assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/flow-verification.json) 16.040 秒通过，覆盖后台回复原会话、独立原生上下文、草稿、搜索、刷新恢复和浅深／窄窗口。实际 Swift 宿主、前端及 runner 指纹存于同组；消息使用合成执行器，不冒充在线模型或生产包验收。

首次 GUI 断言误将右侧会话摘要计入聊天正文，原失败截图保留，测试改为检查正文容器后通过。更早路径别名断言遗留的 shell 缓存已按唯一调试端口与 browser ID 精确确认并清理，见[记录](../reports/assets/2026-11-16-dsh-workspace-migration/first-fixture-cleanup.json)。最新 runner 无论成败都会保存退出与目录清理结果。

人可读说明及全部截图继续归入[工作区迁移报告](../reports/2026-11-16-dsh-workspace-migration.md)。源码、文档链接、空白、凭据模式及测试进程最终核对使用 `scripts/audit-workspace-evidence.py` 参数化保存；不改日常数据、不安装生产包，整体 DSH0–DSH5 仍有上表退出条件未完成。

### 2026-11-19 聊天任务流水线、并行工作树及恢复交付

本批于 11 月 18 日开始，11 月 19 日完成最终验收，承接 R96／ADR-070 下 R19／R21／R23–R29／R38／R78／R82。用户可在原聊天派发目标，程序持久推进规划、执行、真实项目测试、可选质检／复审、返工及里程碑确认；实际范围与截图见[本批报告](../reports/2026-11-18-workspace-task-pipeline.md)。

TypeScript `WorkspaceRuntime` 仍为唯一业务写入者，执行沿用原 Engine outbox；Swift `--system` 提供工作树、测试、文件快照与轨迹纯投影，不创建旧业务 Scheduler。本批没有另造 Agent Loop 或调度引擎，没有提交、推送、安装或迁移日常工作区。

#### 规则与验收对应

下面列出本批实际验证的约束。用例原名、命令、完整输出和源码指纹在永久日志中，不能将这些子项通过提升为整个阶段退出。

| 需求／验收 | 实现及实际用例 | 证据 |
| --- | --- | --- |
| R23／R25／R29，DSH-AC03／06 | `deduplicates an HTTP goal before and after restart`、`keeps the received specification when the file changes during dispatch`；跨项目和明确新建项目、UTF-8 附件冻结、伪造及链接路径拒绝 | [任务专项](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-runs.txt) |
| R25，DSH-AC06／07 | 显式用户授权、独立树、依赖分批、整批一次只读审查、固定提交集成与真实测试；`requires the reviewed and tested commit before publishing: pass / reject / move / parallel` | [系统专项](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-system-pipeline.txt) |
| R24／R78，DSH-AC04／09 | `routes two simultaneous questions to their original employees and sessions after restart`、暂停和失败等待整批取消回执、两个未知调用重启不重放、旧单树实验记录拒绝 | [批次控制](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-system-pipeline.txt) |
| R19／R29，DSH-AC07 | 连接／员工授权冻结；`rejects a queued task after the same Claude directory logs in as a new account`，新显式派单才绑定新身份 | [账号及授权](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-runs.txt) |
| R24／R78，DSH-AC04 | `counts actual step time`、`counts goal steps`、真实 shell 超时、SIGKILL 后未知保护、等待提问时停止、缺历史授权拒绝 | [任务控制与预算](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-runs.txt) |
| R29／R38，DSH-AC02／04 | 当前和结束轨迹、重启、导入历史、缺失范围、超长历史临时文件清理及归档竞态；旧任务受控继续与明确新建重试 | [轨迹](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-system-pipeline.txt)、[旧任务](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-teams-and-history.txt) |
| R25／R29／R78，DSH-AC04／07 | `undoes a real file once; a known rejection releases protection while an unknown receipt survives restart`；pending／completed／审计按事务保存 | [真实撤销](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-system-pipeline.txt) |

工作树保存显式版本及 item 归属，缺失版本的旧单树实验记录不推断授权。任务执行不向员工广播兄弟正文，审查保存完整验收项和固定提交，报告摘要超过 600 code points 时显式标记截断，并保留读取真实差异的依据。原分支移动、审查拒绝或未知执行都不清理现场冒充成功。

#### 最终命令和结果

本批最终使用下列四个新目录，均为通过。三个流水线测试组文件互不重复，共 243 项；工作区和全仓组与其重叠，不合并成不同测试总数。每个后端测试进程组硬限 60 秒。

| 组别 | 结果及耗时 | 完整记录 |
| --- | --- | --- |
| `--suite workspace-runs` | 200 项／7.560 秒，21 项／7.564 秒，系统 22 项／31.635 秒，类型 3.314 秒 | [accepted-pipeline](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/verification.json) |
| `--suite workspace` | 迁移 8 项／2.938 秒，内核 55 项／2.396 秒，桌面 169 项／30.195 秒，Swift 7 项／2.926 秒，系统 22 项／30.233 秒；桌面与系统组亦有重叠 | [accepted-workspace](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-workspace/verification.json) |
| `--suite desktop-build` | 类型检查 1.980 秒，UI／Electron host 构建 24.122 秒 | [accepted-build](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-build/verification.json) |
| `--suite repository` | `npm run verify` 25.982 秒；83 文件通过、1 文件跳过，958 项通过、1 在线项默认跳过；含边界、许可、架构、脚本测试及类型 | [accepted-repository](../reports/assets/2026-11-18-workspace-task-pipeline/accepted-repository/verification.json) |

流水线和工作区命令显式传入 `--native-binary-dir /Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug`。工作区组另传原发布包中的 `--legacy-host`，8 项迁移测试包括真实旧二进制封锁，未因缺参数跳过。完整可复制命令在本批报告 §6。

Debug 宿主 SHA-256 为 `52a53906869d3f2203908423d11e69b1e411135dde39fa4add1832953606afb5`，134,533,776 bytes；旧发布宿主为 `accdd01306315013dd13666804842d8ff82df952c051527b4e48a4cc49922793`。实际输入身份见[构建及产物记录](../reports/assets/2026-11-18-workspace-task-pipeline/native-artifact.json)和工作区 JSON，不依赖其他会话写入的默认 Release 路径。

#### 界面、失败修复与最终清理

GUI 使用真实无头 Chrome、HTTP／SQLite、Swift 和 Git，执行原输入框派单、草稿恢复、两人并发、一次批次审查、实际项目测试与清理；模型为 5 次受控调用。浅色、深色和 900×650 窗口可操作，无页面错误。测试与发布提交同为 `7a37fcb69881aae16de8eb82ba68365f3b779f09`；[GUI 结果](../reports/assets/2026-11-18-workspace-task-pipeline/gui-accepted/ui-smoke.json)保存原生可执行文件、脚本及前端入口指纹，不宣称 Electron 生产包或真实模型质量验收。

全仓首次因架构清单过期失败，复用 `npm run architecture:snapshot` 刷新。随后发现同一 attempt 的取消失败和断线诊断使用固定幂等键而冲突，修正为按诊断摘要去重，只保留一份未知保护，额外观察写入 `execution.unconfirmed.observed`，并拒绝已结束调用的迟到错误。新增核心回归随 55 项内核与全仓验证通过。

两个旧测试分别假定执行器同步开始及未提供 `system.capabilities`；改为等实际启动并明确声明能力，完整工作区通过。失败记录仍在 `final-repository`、`final-repository-verified` 和 `final-workspace`，未覆盖、不计入最终通过口径。

GUI 的浏览器、服务与 Swift 进程已关闭，隔离目录已删除，[清理回执](../reports/assets/2026-11-18-workspace-task-pipeline/gui-accepted/fixture-cleanup.json)及[最终证据核对](../reports/assets/2026-11-18-workspace-task-pipeline/final-validation.json)永久保留。截图均在报告 assets 下，构建二进制可随缓存清理，不以 `.build` 作为唯一证据。

#### 阶段剩余条件

F03 本批补齐队列账号身份冻结，F06 补齐经典流水线和受控旧恢复，F09 补齐真实撤销及未知保护，F12 补齐目标步数与有效运行时间预算，F13 补齐聊天派单与工作树／测试流水线。R92 两协作者／四调用及一次汇总的新增实现归[独立专项](../reports/2026-11-18-workspace-project-teams.md)，本批仅回归，长期异步协作仍缺。

DSH0–DSH5 整体仍未完成：三类真实 Agent 共契约、付费真实模型工作树整链、全部工具／知识、候补／额度、旧任务全部控制与自动恢复、Windows／Linux 实机、个人服务器／配对、生产包及发布均保留未验或未实现状态。当前本地续作无需重新确认；实际服务器交付时再指定主机与设备。

#### 同日共享代码变更后的补验

报告整理期间，其他会话修改共享投影、HTTP 接线、聊天工具和界面 smoke。原 `accepted-*` 结果保留原指纹；本批保留这些改动，另外复核任务通知和调用链，不将其他会话的员工状态／额度／交接作为本批新增能力。

`shared-projection-pipeline` 的任务 200 项、团队及历史 21 项、系统 22 项均通过，分别 5.975、4.183、31.054 秒；当时类型检查因另一会话尚未写入额度组件失败，因此整个该轮仍记录为 failed。组件落盘后，[补验构建](../reports/assets/2026-11-18-workspace-task-pipeline/shared-build-verified/verification.json)类型 1.746 秒、构建 17.734 秒均通过；[HTTP／投影／会话兼容](../reports/assets/2026-11-18-workspace-task-pipeline/shared-host-regression/verification.json)234 项通过、1.793 秒，各集合不相加。

原派单流程随新构建完成第二次隔离 GUI 验收，测试及发布提交同为 `877792fd84a67fa2ac93327601c384450b1772c9`。浅深色与 900×650 通过，5 次合成模型调用、无页面错误，浏览器、HTTP、Swift 和临时目录已清理，见[结果](../reports/assets/2026-11-18-workspace-task-pipeline/gui-shared-verified/ui-smoke.json)及[清理回执](../reports/assets/2026-11-18-workspace-task-pipeline/gui-shared-verified/fixture-cleanup.json)。

共享接线变化后再次刷新架构快照；另一会话纠正其交接测试把用户消息当运行状态来源的断言后，最新全仓 [shared-repository-final](../reports/assets/2026-11-18-workspace-task-pipeline/shared-repository-final/verification.json) 20.572 秒通过，88 文件通过、1 文件跳过，1,027 项通过、1 在线项默认跳过。失败与指纹差异原样保存，新增测试数包含其他批次工作，不能计作本批全部新增。

后续并行构建改变了前端入口产物，原生与本批 GUI runner 指纹不变。[产物复核](../reports/assets/2026-11-18-workspace-task-pipeline/shared-artifact-check.json)明确记录该差异，截图只对应自身保存的构建。最终源码、链接及合成脱敏夹具核对见[交付核对](../reports/assets/2026-11-18-workspace-task-pipeline/final-validation.json)，不把一次测试快照扩大为共享目录永久不变。

<a id="muyu-muse-workspace-20261119"></a>

### 2026-11-19 账号登录与双向翻译的 Workspace 接入

本批承接 R96／ADR-070 下 R06／R19／R26／R29／R77／R78／R82／R93，开发实现与隔离验收完成。Claude 多账号继续使用已存在的 CA 业务；Codex 登录接原执行器和 `CODEX_HOME`；双向翻译复用 Workspace 队列、冻结连接与调用记录，不新增业务数据库、调度引擎或 Agent Loop。

翻译默认关闭，由用户选择 Claude 订阅或本地 DSH 员工。120 秒为单次上限，模型策略更短时服从更短上限；排队可取消，未知调用只有在显式核实后解除，不能自动重放。真实 Chrome、HTTP、Workspace 与 SQLite 链路在私聊验证草稿重载、失败重试的原文关联与回复原文切换，在群聊验证预览、采用、发送与完成回复译文显示；CLI／系统端口与模型响应均为合成，见[浏览器证据](../reports/assets/2026-11-19-muyu-muse-integration/ui-smoke.json)。

自动翻译只针对本次界面加载后完成的回复，历史回复需手动触发。缓存包括原文、通道、用途、源消息、语言、员工和执行身份版本；翻译使用独立 `translation:<uuid>` 会话，不续接原会话或进入工作流、交接路由。代码、已识别路径／链接及消息标记经逐字恢复，缺失或重复标记明确失败。

翻译调用明确关闭工具。固定真实 DSH 运行时配合本地合成模型，已通过 `text-only translation advertises no tools in the real pinned DSH runtime` 和 `text-only translation rejects a model-invented tool call without running it`；所在专项共 11 项通过、2.248 秒。该证据覆盖工具边界，不证明在线翻译质量、其他执行器或生产包等价。

最终账号／翻译四文件 TypeScript 专项为 51 项通过、7.42 秒；草稿恢复 26 项、DSH 宿主 7 项、原生 Codex 登录 2 项及聊天回归 354 项通过。桌面类型检查、UI／Electron 与原生 Debug 构建通过，全仓最终 1,152 项通过、6 项跳过，进程组 60 秒硬上限内结束。准确命令、源码和产物指纹见[最终验证记录](../reports/assets/2026-11-19-muyu-muse-integration/final-validation.json)，各组不相加。

DSH-AC03／04／07 对应的请求、取消、未知调用处理与工具拒绝已取得本批隔离证据；私聊和群聊共用翻译服务与渲染组件，浏览器共 6 次合成模型调用、0 次真实调用、无页面异常。最终使用独立 renderer 目录，183 个 HTML／JS／CSS 指纹在验收前后一致。附件渲染仅通过结构审查和聊天回归，未执行带附件翻译浏览器用例。本批不提高 DSH0–DSH5 的整体退出状态。

本轮没有迁移日常数据、操作真实账号或替换正式安装包；Windows／Linux 实机与真实模型翻译质量未验收。其他会话的员工状态、显式交接和额度投影保留并复用。本轮代理、smoke 和调试浏览器已清理，用户原有 Muse 窗口保留；界面、工具调查、来源和验收范围汇总在[实施报告](../reports/2026-11-19-muyu-muse-integration.md)。

<a id="long-task-batches-20261120"></a>

### 2026-11-20 长程分批任务完成记录

本批承接 R19／R23／R24／R29／R46／R78／R96 与 ADR-071。可选长程模式复用 WorkspaceRuns 与旧 RelayCore 的阶段状态、队列、预算和会话池；没有新运行时、监督模型、定时模型轮询或日常数据迁移。原用户正文冻结模式与预算，原始目标不被模型派发摘要替换；旧任务缺省字段继续保持原行为。

自动与人工确认共享阶段转换；配置的实际测试必须通过，下一批清除上一批测试和审查结论。会话按任务与批次隔离，批内提问续接；未知调用、暂停和预算不被自动推进覆盖。计划投影同一权威 run，后续批次收到未完成事项和补充要求，每次调用前的计划进入原阶段资料。

`timeout -k 5 60 npm test -w @dravion/desktop-client -- test/workspace-runs.test.ts` 为 35 项通过；完整命令输出在 [workspace-runs.log](../reports/assets/2026-11-20-long-task-batches/checks/workspace-runs.log)。用例覆盖原始正文授权、自动两批、同批续接、跨批新会话、重启不重放、人工确认与补充要求、实际测试失败、预算、互斥模式及无测试拒绝。

`python3 platforms/desktop/Scripts/test.py --filter 'LongTaskTests|ScenarioTests' --locked --log .build/long-task-tests-focused-final.log` 为 19 项通过；[完整记录](../reports/assets/2026-11-20-long-task-batches/checks/native-final.log)包括旧数据、真实测试门禁、席位作用域、未知执行、预算及长报告有界上下文。扩大原生测试时出现两项旧 SwiftUI 滚动失败，各自独立复验仍失败；失败记录保留于 [native-wide-initial.log](../reports/assets/2026-11-20-long-task-batches/checks/native-wide-initial.log)、[单独跟随测试](../reports/assets/2026-11-20-long-task-batches/checks/long-task-scroll-follow.log)和[会话滚动测试](../reports/assets/2026-11-20-long-task-batches/checks/long-task-scroll-conversation.log)，不宣称全原生 UI 通过。

桌面专用类型检查、UI／Host 构建及原生 Debug 构建通过。刷新架构证据后，`timeout -k 5 60 npm run verify` 为 91 文件／1,157 项通过，2 文件／6 项原配置跳过，Vitest 15.49 秒；[完整记录](../reports/assets/2026-11-20-long-task-batches/checks/verify-final.log)。各组存在重叠，不累加。

当前工作资料的执行计划页补齐确认下一批、暂停恢复、回答问题、正预算追加与外部停止核实；[6 项入口测试](../reports/assets/2026-11-20-long-task-batches/checks/plan-controls.log)通过，随后类型检查、构建和[全仓 verify](../reports/assets/2026-11-20-long-task-batches/checks/verify-controls.log)再次通过。命令复用原宿主，不引入新控制状态。

隔离 Electron 的 `--long-task` 专项已通过原生聊天派单、两种模式各两批实际文件写入和 shell 测试、页面确认下一批、测试中暂停恢复、计划下载内容比对、保存补充要求不解暂停、阶段快照及浅深色 900×640 输入区边界。模型回复为合成，不证明真实模型长时质量；[通过回执](../reports/assets/2026-11-20-long-task-batches/development-smoke-controls/result.json)和[进程清理](../reports/assets/2026-11-20-long-task-batches/development-smoke-controls/fixture-cleanup.json)对应当时指纹。首次测试发现并修复单任务项目无法展开，另外两次测试选择时机与资料项错误保留诊断；最新正式包、安装及截图以[用户报告](../reports/2026-11-20-long-task-batches.md)的构建记录为准。本批不提高 DSH0–DSH5 的整体退出状态。

最终签名包 `20261120012743` 已于 2026-11-20 01:33（上海时间）安装。`DRAVION_SMOKE_BINARY=<候选包>/Contents/MacOS/Dravion` 下的 `smoke-electron.mjs --long-task`、`smoke-window-lifecycle.mjs --chat-layout` 和 `smoke-electron.mjs --avatar-greetings` 全部退出 0；[长程](../reports/assets/2026-11-20-long-task-batches/delivery-long-task/result.json)、[24 组窗口几何](../reports/assets/2026-11-20-long-task-batches/delivery-chat-layout/result.json)和[官方头像](../reports/assets/2026-11-20-long-task-batches/delivery-avatars/result.json)均为最终包。窗口旧脚本滚动早于标题换行留白，增加等待实际布局稳定后复验通过；产品布局未因此修改，失败原记录见报告。

源码输入 SHA-256 为 `32de4e36f662a3197d0272d69ffc6635985ae0e61165b10ed874a69866120a8e`，ASAR 为 `8a67c458e998f49be63bbc0a4a758e233ba347295135a151802a77c03cd1730f`，原生宿主为 `00ba7ee53ab0b8b0451b9136bc70745847307413992ff5220edb08d4203daea4`。21,176 项源码输入在构建前后和安装前均一致，严格签名通过。[安装记录](../reports/assets/2026-11-20-long-task-batches/installation.json)确认 312 条消息、135 项委派、零活动或未知调用、消息与配置指纹前后一致，主程序和宿主已启动且无调试参数；最终候选副本清理完成，旧包只移入废纸篓。


<a id="dsh-completion-20261120"></a>

### 2026-11-20 新工作区功能补齐、日常迁移与本机安装交付

本记录落实 R29／R47／R77／R78／R92／R94／R95／R96 的增量，按永久回执区分模块测试、原生集成、真实模型、最终包GUI和日常迁移。构建20261120153038已安装到本机，新工作区实际打开，旧App与构建产物已清理。报告见[DSH 本轮验收](../reports/2026-11-20-dsh-completion.md)，十五域现状见[产品方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。本次本机交付不代表DSH0–DSH5全部完成或公开公证发行。

知识迁移已提供过滤查询、来源／修订、merge／undo、reconcile与墓碑保护；memory保留员工／私人Bot授权、原生来源只读导入及同会话续接权限。查询采用可重建trigram索引，知识UI已支持全库标题／正文／标签／项目搜索、类型过滤和每页60条分页。值班复用原Host队列，审批和未知结果在原工作流待处理入口可见；普通任务候补和模型时段恢复保持冻结身份、原允许名单与人工暂停优先。

Host claim前memory准备已接通：普通聊天、任务及工作流在占用模型席位前异步读取，事务内复核冻结授权并更新上下文，同一员工串行；失败显式阻塞且普通ticker不重复读取。取消、改派、撤权及重启不提交过期准备。项目原生记忆仅进入匹配项目的任务／工作流，员工私人笔记不扩大可见范围。暂停期间接收后恢复、准备完成后重启的重复段落问题已修复，22项边界测试通过。

最终候选还修正记忆输出协议：一次性会话标记及明确不保存的信息不生成长期记忆块，严格JSON／代码输出不附加说明。57项回归及四入口真实模型复验覆盖此前Pi格式冲突。知识UI外部刷新保留页码和未保存编辑，21项测试通过。默认员工头像使用官方图标，迁移不强改已保存的自选头像。

#### 验收编号与本轮证明范围

各项只提升有证据的子范围。DSH0–DSH5不因表中局部通过而整体标记完成。

| 编号 | 已有证据 | 保留条件 |
| --- | --- | --- |
| AC01／07 | 最终包本地插件目录／租约、安装启停和重载GUI；知识、记忆、GitHub系统适配定向测试 | 全插件组合／专属页面、真实批准后GitHub写入未验 |
| AC02 | open-v7与rollback-v2演练通过；日常目录正式迁移58630记录0差异；新包安装前后配置、消息、知识和附件指纹一致 | 副本回滚有演练；正式日常目录保留新权威，没有在日常目录执行破坏性恢复验证 |
| AC03／04 | 最终包七组GUI通过；comparison-final-v2四入口真实文件／测试／取消／原生session重启与交付通过 | GUI使用合成执行器；真实模型结果限当前deepseek-flash合成项目 |
| AC05／06 | DSH直连、DSH原生、Pi、OpenCode各7轮26检查，冻结规格、MCP、artifact、341独立行为检查和失败返工通过 | Pi一次用量未知；不是所有配置／平台共契约完成；Codex／Claude仅认证状态可用 |
| AC08／09 | 原R92两协作者／四调用保留；工作树双问题续接后续11项、值班共享门控与unknown保护通过 | 长期异步协作／全部跨阶段汇总未完成；未知、用户、审批及预算暂停不自动重放 |
| AC10／11 | 本地单写者、系统适配和备份回滚作为可复用前置基础 | DSH4固定部署、远程权威接入、配对／撤销、云桌面租约及升级恢复整链仍有实现缺口，也无服务器实机验收 |
| AC12 | 最终四入口记录耗时、27次已知与1次未知用量；构建20261120153038的package／install／cleanup及实际窗口验证通过 | 首个有效输出等完整性能对照未完成；Windows／Linux未实机；Apple Development签名不代表公证公开发行 |

#### 本地测试、命令和历史失败

以下集合存在重叠，分别读取，不累加为一个通过总数。命令参数、退出码和硬限保存在同名JSON；源文件／二进制指纹随各组manifest保存，不能用旧哈希代替最终冻结源码。

| 用例范围 | 最终已记录结果及证据 |
| --- | --- |
| 知识与原回执展示 | 5文件61项，3.624秒；[knowledge-final.json](../reports/assets/2026-11-20-dsh-completion/knowledge/knowledge-final.json)／[日志](../reports/assets/2026-11-20-dsh-completion/knowledge/knowledge-final.txt) |
| memory／session与权限 | 10文件164项，5.974秒；[命令](../reports/assets/2026-11-20-dsh-completion/knowledge/memory-resume-regression.json)／[日志](../reports/assets/2026-11-20-dsh-completion/knowledge/memory-resume-regression.txt)；[原生9项](../reports/assets/2026-11-20-dsh-completion/knowledge/memory-native-final.txt) |
| 值班Host、协议及runtime | 7文件180项，7.403秒；[命令](../reports/assets/2026-11-20-dsh-completion/knowledge/duty-ui-final-backend.json)／[日志](../reports/assets/2026-11-20-dsh-completion/knowledge/duty-ui-final-backend.txt) |
| workflow待处理UI | 33项，1.031秒；typecheck 1.808秒通过；[清单与指纹](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/duty-workflow-entry/manifest.json) |
| routing／runs／R92／quota | 4文件86项，11.587秒；[清单](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/run-routing/manifest.json)，含全部失败诊断 |
| worktree／learning后续集成 | 3文件11项，18.730秒；[命令](../reports/assets/2026-11-20-dsh-completion/knowledge/worktree-learning-final.json)／[日志](../reports/assets/2026-11-20-dsh-completion/knowledge/worktree-learning-final.txt) |
| 原生DSH网页／视频学习 | 2项，3.459秒，真实读取与合成模型；[命令](../reports/assets/2026-11-20-dsh-completion/knowledge/learning-dsh-media-chain-v2.json)／[日志](../reports/assets/2026-11-20-dsh-completion/knowledge/learning-dsh-media-chain-v2.txt) |
| GitHub与OpenCode原生适配 | [GitHub 22项](../reports/assets/2026-11-20-dsh-completion/knowledge/integrated-native-github.txt)；OpenCode [TS 4项](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/opencode-followup/ts-repaired.json)、[Swift 4项](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/opencode-followup/swift-repaired.json) |
| 滚动／安装器回滚 | [Swift 6项，6.657秒](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/follow-bottom/summary.json)；[Python mock 24项，0.330秒](../reports/assets/2026-11-20-dsh-completion/model-quality/regressions/installer-rollback/summary.json)，不证明实际安装 |
| 记忆准备最终边界 | [22项](../reports/assets/2026-11-20-dsh-completion/knowledge/memory-preclaim-restart-project-v2.txt)，暂停／恢复、准备后重启和项目范围；v1失败保留 |
| 记忆输出协议 | [57项，2文件](../reports/assets/2026-11-20-dsh-completion/knowledge/memory-output-format-regression.txt)，4.184秒；命令内额外admission模式未匹配文件，不另计 |
| 知识外部刷新UI | [21项](../reports/assets/2026-11-20-dsh-completion/knowledge/knowledge-external-refresh-final.txt)，合成数据验证分页、筛选、过期响应和编辑保留 |
| 工作区综合重跑 | [workspace-final](../reports/assets/2026-11-20-dsh-completion/workspace-final/verification.json)：681项Vitest通过、1项跳过，8项Python迁移与7项Swift原生流通过；最慢组29.622秒，均硬限60秒 |
| 架构及类型 | [architecture-frozen](../reports/assets/2026-11-20-dsh-completion/knowledge/architecture-frozen.json)、[repository-types-frozen](../reports/assets/2026-11-20-dsh-completion/knowledge/repository-types-frozen.json)、[desktop-types-final](../reports/assets/2026-11-20-dsh-completion/knowledge/desktop-types-final.json)均退出0 |

[repository-current](../reports/assets/2026-11-20-dsh-completion/repository-current/verification.json)八个分片1404项通过、1项跳过，但当轮架构清单过期使整份验收failed。清单已刷新，最终架构复验通过，原回执不改写。[workspace-current](../reports/assets/2026-11-20-dsh-completion/workspace-current/verification.json)旧一轮9项worktree失败先由11项复验覆盖，再由workspace-final重新验证。run-routing中的长文本learning.finish诊断保留，不再当作现行未修复结论。

14:10的plugin/quota/runtime混合组保留64通过、1失败；14:24的[私人Bot/runtime 64项](../reports/assets/2026-11-20-dsh-completion/knowledge/assistant-private-boundaries-final.txt)覆盖其角色名称断言问题。workspace-final已重跑，随后提示规则改动另有57项回归及最终包验收；不把不同时间的分组合并为一次最终全仓测试。memory、knowledge首轮和GUI旧失败全部保留。滚动早期helper脱离进程组后超时已清理，该诊断不符合整体60秒要求，不计为通过。

#### 最终真实模型与GUI

[comparison-final-v2](../reports/assets/2026-11-20-dsh-completion/model-quality/comparison-final-v2/summary.json)于上海时间2026-11-20 15:32开始，使用最终包内sidecar、真实deepseek-flash及合成隔离项目。总耗时280.089秒，每入口7轮26检查全部通过；各项目独立运行341项行为检查，实际修改文件和运行测试，包含原session重启、失败返工、工具发现和真实子进程取消。

| 入口 | 进程耗时 | 已报告token，含缓存 | 已知／未知调用 |
| --- | ---: | ---: | ---: |
| DSH直连 | 69.582秒 | 207761 | 7／0 |
| DSH原生 | 87.589秒 | 274957 | 7／0 |
| Pi | 54.239秒 | 198262 | 6／1 |
| OpenCode | 67.404秒 | 230688 | 7／0 |

合计已报告911668 token、27次已知和1次未知，未知不记零。产品验收总预算1000秒、每入口240秒、每轮75秒；后端单测仍硬限60秒。四组hostClosed与fixtureRemoved均true，源码前后相同，binaryChangedDuringRun为空。该样例不能证明通用质量、速度或价格优势，Codex／Claude只核实登录状态。

[comparison-v4](../reports/assets/2026-11-20-dsh-completion/model-quality/comparison-v4/summary.json)的DSH原session续聊失败保留；[第一候选](../reports/assets/2026-11-20-dsh-completion/model-quality/comparison-final/summary.json)中Pi严格JSON输出被记忆块污染的失败也保留。修复后四条路径完整重跑v2通过，不用三条通过替代第四条失败。

[gui-packaged-v2](../reports/assets/2026-11-20-dsh-completion/gui-packaged-v2/summary.json)的workspace、long-task、plugins、tool-images、knowledge、avatars、chat-layout七组全部退出0，分别耗时21.218、20.489、10.763、10.815、12.390、22.985、11.792秒。旧首候选菜单定位失败保留，修正后同一最终包重跑。所有fixture正常退出并删除，未遗留本次调试终端。

GUI使用隔离合成执行器，实际验证文件、shell、插件、知识第二页及正文搜索；不替代真实模型质量。截图包括[知识搜索和编辑](../reports/assets/2026-11-20-dsh-completion/gui-packaged-v2/knowledge/knowledge-full-library-search-and-edit.png)、[待处理入口](../reports/assets/2026-11-20-dsh-completion/gui-packaged-v2/workspace/workspace-pending-work.png)、[900×640输入区](../reports/assets/2026-11-20-dsh-completion/gui-packaged-v2/chat-layout/chat-bottom-dark-900x640.png)。输入区覆盖浅深色、小窗口、多行草稿和100%–150%缩放。

#### 正式日常迁移、构建和安装

迁移目标为本机RelayNative日常目录，workspaceID为dragonfly-dravion。[迁移前备份](../reports/assets/2026-11-20-dsh-completion/migration/daily-backup-final.json)保存18871文件并核对一致；[正式迁移](../reports/assets/2026-11-20-dsh-completion/migration/daily-migration-final.json)完成后，[逐条验证](../reports/assets/2026-11-20-dsh-completion/migration/daily-import-verification.json)对照备份58630条记录的值和修订，0差异，数据库quick_check为ok，无自动重放。

58630包括索引与内部表，业务数据是314条原始消息、136项旧分工、3014条知识（3011普通、3私人）。9个角色身份、7个连接与29项runs由原始导入和配置审计保留。安装后实际窗口可见原员工和历史；知识库显示3011条，分页可用。观察没有发送模型消息或编辑业务数据，私人窗口正文不导出，见[installed-runtime](../reports/assets/2026-11-20-dsh-completion/package-final-v2/installed-runtime.json)。

[open-v7](../reports/assets/2026-11-20-dsh-completion/migration/open-v7/result.json)与[rollback-v2](../reports/assets/2026-11-20-dsh-completion/migration/rollback-v2.json)是副本演练：旧端拒绝、新端读取、原权威恢复及更新数据另存通过。第一候选原生宿主还完成[打包后副本打开](../reports/assets/2026-11-20-dsh-completion/migration/open-packaged-final/result.json)，0外部调用；与最终候选之间只改记忆提示，正式日常迁移及安装另有上述真实回执。

[最终构建](../reports/assets/2026-11-20-dsh-completion/package-final-v2/build.json)为0.1.0／20261120153038，bundleID ai.dravion.desktop.universal，耗时133.541秒。4036个源码输入在构建、模型验收及清理前后保持一致；构建后只有报告和证据更新，没有产品源码变动。

| 身份 | SHA-256 |
| --- | --- |
| 源码输入 | e18f2c9dcf7fe1c06ff240487304370808b60d0428a5fca0506d4acf9de62fe1 |
| app.asar | 5ce47877ba05ba014cf2562e598983ac9a535595ce483a00b8a9d5de3a4ff8e6 |
| 原生宿主 | 954e97027011e2f5e37e378029c5a5bcc11cce1717de35c74bfe3f665537bf27 |

[安装回执](../reports/assets/2026-11-20-dsh-completion/package-final-v2/install.json)记录2026-11-20T07:41:22.874591+00:00，即上海15:41安装到/Applications/Dravion.app。严格签名校验、应用与已验收包一致、主进程和--system宿主运行、无debug参数、数据前后指纹全部通过。Apple Development签名不代表notarization，没有公开发布或提交推送。

#### 旧产物清理与最终检查

已删除4个明确识别的旧App，构建号分别是20261117105755、20261119234315、20261120152114和20261120012743。[目标预览](../reports/assets/2026-11-20-dsh-completion/cleanup/old-apps-final-preview.json)、[第一轮](../reports/assets/2026-11-20-dsh-completion/cleanup/old-apps-removed.json)和[后续成功](../reports/assets/2026-11-20-dsh-completion/cleanup/old-apps-removed-v2.json)保留身份与删除结果。LaunchServices已无登记的返回值先导致停止，确认注册表无目标后才继续。安装器另删除最终候选副本，没有清空整个废纸篓。

[固定产物清理](../reports/assets/2026-11-20-dsh-completion/cleanup/build-artifacts-removed.json)删除33项，删除前allocatedBytes为6532632576，约6.53GB，activePIDs为空。[私人临时副本](../reports/assets/2026-11-20-dsh-completion/cleanup/private-fixture-removed.json)已移除；迁移前、正式迁移和演练备份均保留。源码、用户数据、报告、node_modules和运行sidecar保留。

第一次final-state因审计重新生成scripts/__pycache__失败，后续关闭字节码写入并[清除缓存](../reports/assets/2026-11-20-dsh-completion/cleanup/build-artifacts-removed-v2.json)。[final-state-v2](../reports/assets/2026-11-20-dsh-completion/cleanup/final-state-v2.json)全部通过：新App身份和签名、源码一致、业务数据和备份保留、旧App与构建产物不存在、release目录为空、真实模型宿主／fixture和GUI清理完毕。最终日常App保持打开。

#### 未满足的整体退出条件

DSH4的固定部署、远程单写者、设备配对／撤销、云桌面租约和升级恢复仍有实现缺口；尚无服务器实机证据，不能仅归因于缺服务器环境。Windows／Linux适配差异与实机验收、公开公证发行、长期异步协作和全部插件／模型组合仍未完成。用户已说明机器信息以后提供，本轮无新增审批问题。DSH0–DSH5不标记为全部完成。

<a id="workspace-cleanup-20261120"></a>

### 2026-11-20 ACP 核对与工作区清理

按 R18／R26／R29／R82／R96 的当日补充要求，核实 ACP 的实际入口，并删除已确认未使用的源码及旧产物。协议与保留边界见[清理报告](../reports/2026-11-20-workspace-cleanup.md)；本批不改变 DSH0–DSH5 的整体退出条件，不安装或发布新版本。

平台 `task-activities.ts` 调用 `runInSandbox`，其 NDJSON 流交给 `runAcpSession` 和 ACP SDK；Pi 沙箱镜像保留 `pi-acp`。当前桌面 DSH 继续使用 Workspace 适配、JSONL／JSON-RPC 桥接与 SessionController，原生执行器和外部 Agent 保留各自协议。

#### 删除与保留证据

删除 OpenMausBot 十个顶层预览入口，共 1,265 行；删除前引用检索排除了来源清单与文件自身，没有产品、构建或测试调用。同步移除七个文件内未使用导入／测试辅助函数，保留原始清单、许可和 NOTICE。

| 项目 | 原始证据 |
| --- | --- |
| 十个预览入口 | [文件名、行数、字节与 SHA-256](../reports/assets/2026-11-20-workspace-cleanup/removed-previews.json)；上游 `patch-manifest.json` 的 `removedFiles` 保存原始摘要 |
| Lancer 独立参考克隆 `test/` | [删除回执](../reports/assets/2026-11-20-workspace-cleanup/reference-checkout.json)：提交 `4dd8fe7134cd663a85f9a815ad90bb2685760da9`，干净工作树、无 stash、相对本机远端跟踪引用无未覆盖提交、无活动使用；1,006 个 Git 跟踪条目，其中 1,005 个普通文件保存 SHA-256 |
| 错误位置 Swift 构建、Windows 下载缓存及编译产物 | [删除回执](../reports/assets/2026-11-20-workspace-cleanup/obsolete-builds.json)：3 个目录、1,821,761,536 allocatedBytes、activePIDs 为空 |
| 当前桌面共享模块 | [真实构建输入](../reports/assets/2026-11-20-workspace-cleanup/build-inputs.json)：renderer 1,256、host 182 个仓内源码输入；删除预览不在输入中，Windows 共享核心与 Super-agent 核心仍在输入中 |

参考克隆为 1,799,352,320 allocatedBytes；与三个旧产物目录合计 3,621,113,856 字节，约 3.62 GB／3.37 GiB，不加计其他任务已清空间。根 `tests/`、已复用 Lancer 代码、Swift 原生／兼容能力、平台服务、运行 sidecar、依赖、数据及交付报告保留。

已有 `clean-build-artifacts.py` 改为读取根 tsconfig 引用，增加固定旧产物目标和可重复 `--target`；目标去重，继续拒绝跟踪文件、符号链接、路径身份变化和活动构建。验证后的清理被另一会话主题打包进程阻止，[回执](../reports/assets/2026-11-20-workspace-cleanup/verification-builds.json)记为 failed、removed 为空，未绕过保护。

#### 验证命令与结果

所有测试进程组均设置 60 秒硬超时，超时会终止整个进程组。以下为分别执行的结果，测试数量存在交集。

| 命令 | 结果 |
| --- | --- |
| `node node_modules/vitest/vitest.mjs run apps/runtime-host/test/acp-session.test.ts apps/desktop-client/test/projection.test.ts apps/desktop-client/test/workspace-runs.test.ts --maxWorkers=3` | 165 项、3 文件通过，6.190 秒；[回执](../reports/assets/2026-11-20-workspace-cleanup/focused/verification.json)及[完整输出](../reports/assets/2026-11-20-workspace-cleanup/focused/output.txt) |
| `npm run typecheck -w @dravion/desktop-client` | 1.894 秒退出 0；[回执](../reports/assets/2026-11-20-workspace-cleanup/desktop/verification.json) |
| `npm run build -w @dravion/desktop-client` | 18.058 秒退出 0；保留大分块警告，[日志](../reports/assets/2026-11-20-workspace-cleanup/desktop/2.txt) |
| `npm run verify` | 23.319 秒退出 0，1,484 项／116 文件通过，10 项／3 文件跳过；边界、许可、架构、类型和 6 项清理测试通过。[回执](../reports/assets/2026-11-20-workspace-cleanup/repository-final/verification.json)及[输出](../reports/assets/2026-11-20-workspace-cleanup/repository-final/output.txt) |

全仓第一轮因架构清单过期退出 1，[失败回执](../reports/assets/2026-11-20-workspace-cleanup/repository/verification.json)保留。用现有 `npm run architecture:snapshot` 刷新 60 条路由、88 个 Zod schema 后完整重跑通过。专项使用 ACP 协议与业务夹具；没有真实模型、线上沙箱或跨平台实机验收。

[清理前基线](../reports/assets/2026-11-20-workspace-cleanup/baseline.json)保存 188 个既有已修改跟踪文件摘要；[最终核对](../reports/assets/2026-11-20-workspace-cleanup/final-validation.json)记录删除结果、补丁摘要、相关验证指纹与共享工作区差异。并行图标和主题改动保留，原分支继续使用，没有提交、推送或启动本批调试浏览器。

最终核对中本批 App 与十个删除入口摘要一致，引用检索为零，98 个链接有效。非本批修改的 `shared/wire.ts`、`ChatMarkdown.tsx`、`SidebarTiles.tsx`、`TriggersPage.tsx` 与各自补丁清单摘要存在差异，记录而不覆盖；因此本批 passed 只表示声明的清理检查通过，不能解释为整个上游补丁清单一致。
