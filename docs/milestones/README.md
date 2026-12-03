# 阶段开发文档索引

当前桌面开发从 [OT 阶段](OT-desktop.md)进入。Orca 源码迁移、根目录验证与旧代码清理的[交付报告](../reports/2026-11-27-orca-migration.md)已提供；下表和日期记录保留历史系统与其他平台的追踪依据。

每个阶段文档的结构相同：目标（对应需求编号）→ 范围 → 复用来源 → 设计 → 任务清单 → 验收标准 → 风险 → 需要用户提供 → 完成记录。需求编号的定义见 `docs/requirements.md`。

R97／ADR-076 接续此前 DSH0–DSH5 的桌面工作。DSH 阶段提供本地执行与数据兼容基线，个人服务器与团队部署沿用各自阶段。

2026-11-17 的[工作区迁移报告](../reports/2026-11-16-dsh-workspace-migration.md)记录新业务权威、离线交接、原前端、新旧 DSH 界面、技能租约、回执文件、配置删除与员工多会话。日常数据和生产安装包尚未切换；完整范围以[十五域迁移矩阵](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md#4-全功能清单及现状)和 DSH 完成记录为准。

| 阶段 | 文档 | 周 | 平台 | 覆盖需求 | 状态 |
| --- | --- | --- | --- | --- | --- |
| UA0–UA4 | [统一「新建智能体」入口、按需建树与子工作区审查合并](UA-unified-agent-workspace.md) | 2026-12-02 实施与安装 | 桌面、本地与远程主机 | R97（统一入口与按需建树）、ADR-083 | 源码、11 项测试、10 张组件截图及本机 ARM64 签名安装（`1.4.214-local.1796199996460.c276d0b22a8a`）已完成并启动；远程实机待验收 |
| CA0–CA4 | [Claude 账号与使用观察](CA-claude-accounts.md) | 2026-11-17 | Workspace；Mac 入口隔离验证 | R19／21／22／26／29、R81–84、R96 | 账号、会话、计划与界面已实现；真实双账号及正式安装未验收 |
| DSH0–DSH5 | [DSH 本地首版与可选个人服务器](DSH-local-first.md) | 2026-11-14 起，按退出条件推进 | 现有前端、本地宿主、个人服务器 | R96、G2、G3、G6、R05、R18–R29、R31、R77／78、R82、R84–R86、R92、R94／95 | Mac 新业务权威、离线迁移、原前端及 DSH、技能、资料与工作流已有证据；十五域完整迁移、长期协作、服务器及最终发布未完成 |
| FT1–FT6 | [FredTalk 借鉴功能](FT-reuse-features.md) | 2026-11-14 追加范围 | 桌面、按需模块、多端 | R18、R23、R26、R29、R33、R71、R78、R84、R91、R95 | FT1–FT4 本地规格快照、阶段副本、逐项人工核对和 DSH 插件已实现并验收；FT5 视频 Pack／FT6 个人服务器未交付 |
| M1 | [内核骨架](M1-kernel.md) | 1 | ③ | G1、G3、R04、R12、R13、R15 | ✅ 已完成 |
| M2 | [运行时与基础设施](M2-runtime.md) | 2–3 | ③ + 基础设施 | G2、G6、R05、R13、R15 | ✅ 已完成 |
| M3 | [模型网关与工具网关](M3-gateways.md) | 4 | ②④ | G3、R02、R07、R10、R16 | ✅ 已完成 |
| M4 | [统一管理平台改造](M4-admin-platform.md) | 5–6 | ①⑤ | R01、R03、R08、R09 | ✅ 验收通过，收尾已合并 |
| M5 | [总 Agent、自动化与写操作](M5-supervisor-and-writes.md) | 7–8 | ③④ | G4、R02、R04、R11、R12、R16 | 🟡 进行中（5.1 子任务、5.2 自动化、5.3 审批已完成；5.4–5.5 Codex 进行中） |
| M6 | [用户工作台](M6-workspace.md) | 9–10 | ① | R01、R03 | 用户网页冻结（ADR-029）；已有页面保留，新用户能力在 D／E 原生桌面 |
| M7 | [代码 Agent 与凭据模式](M7-code-agents-credentials.md) | 11 | ②③ | G2、R02、R06、R10 | 未开始 |
| D | [桌面客户端（CS）](D-desktop-client.md) | 与 M6 / M7 并行 | ①③ | R18、R03、R38、G2、R06、G3 | 🟡 D1 可用；R38 图例／事件／光线和输入 @ 选员工已集成；D5／D6 首版已完成，完整联调归 E7 |
| M8 | [交付与架构验收](M8-delivery.md) | 原第 12 周 | 全部 | G6、G7、R05 | 旧平台清单保留、未开始；个人首版交付按 DSH5 |
| E0–E8 | [数字员工、群聊与后台工作流](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-digital-workforce.md) | 2026-11-01 追加范围，按依赖推进 | 桌面＋③④⑤ | R19–R29、G1、G2、G3、G6 | E0／E1／E2／E4 主链路及 E3 本机快照已有自动验证；独立后台宿主与 E5–E8 待做，详见阶段完成记录 |
| F1–F3 | [工作流画布与自动化模块](/Users/dragonfly/codeproject/Dravion/docs/milestones/F-flow-and-automation.md) | 2026-11-02 追加范围 | 桌面 | R40、R41 | 实施中 |
| K0–K5 | [个人知识库](/Users/dragonfly/codeproject/Dravion/docs/milestones/K-knowledge-base.md) | 2026-11-01 追加范围 | 桌面＋③ | R31–R36 | 🟡 K0／K1、阅读工作台和 K4 自动带入第一期已实现并自动验证；实际点击待解锁，K2／K3／K5 待做 |
| FE0–FE7 | [保留原界面的前端增量集成](/Users/dragonfly/codeproject/Dravion/docs/milestones/E-frontend-integration.md) | E 的前端子计划 | 原生桌面 | R30、R19–R29 | 文档已纳入；UI01–UI17、界面基线与验收待实施 |
| H0–H4 | [自主员工：场景评测、启动对账、工具白名单、目标续跑与值班倡议](/Users/dragonfly/codeproject/Dravion/docs/milestones/H-autonomous-employees.md) | 2026-11-02 追加范围，H0 到 H4 串行 | 桌面 | R43–R47 | ✅ H0–H4 已完成（2026-11-02）：206 项原生测试通过；真实模型心跳与真实窗口点击未验收 |
| Q | [能力与模块规范](Q-executor-capability-and-module-trust.md)；[源码复用执行手册](Q-source-reuse-execution.md) | 2026-11-03 六项目复核与开发交接 | 桌面＋③④ | R26、R41、R42、R43–R47；E 的关联需求见手册 | ✅ QR0–QR6 已完成（2026-11-03）：七批代码、证据与报告齐全，原生 313 项／平台 209 项通过；真实模型评测用 Codex 与 DeepSeek Harness 跑了 13 轮。未验收项（跨进程 UDS 夹具、原生分叉、Windows）写在报告里 |
| S0–S5 | [客户端按能力分工与异常接手](S-client-employee-routing.md) | 2026-11-10 追加范围 | 桌面 | R81 | 功能已安装；155 项回归通过，Codex 快测 6/6，Claude 认证隔离适配待完成 |
| U0-U6 | [统一桌面客户端](U-universal-desktop.md) | 2026-11-10 开始，2026-11-11 完成记录与合并安装 | Mac、Windows 共用界面 | R82 | 两端目录包完成；Mac 最新包已安装并复验，浏览器右栏、精简连接页、员工失败重试、WorkBuddy 后台静默自动化与员工工作时间详情已接通；最终安装包只新增一条用户消息和一条 WorkBuddy 员工正文；45 个文件、542 项仓库测试和 907 项原生测试通过；Windows 实机未验收 |
| R | [私人助手与工作流信息架构](R-assistant-workspace.md) | 2026-11-11 | Mac、Windows 共用界面 | R83 | 已实现、打包并覆盖安装；构建 `20261111230116` 通过严格签名、安装版专项／默认 smoke 和真实数据启动检查；对话自动建项与 Windows 实机待后续 |

## 完成报告索引

2026-11-17 [Claude 账号与使用观察](../reports/2026-11-17-claude-accounts-implementation.md)记录 Workspace 账号管理、独立 CLI 配置、身份与续接版本、预算与原工作流的实现。111 项定向、12 项 UI、831 项仓库测试通过；真实渲染使用合成 CLI，Mac Electron 入口确认未创建旧业务库，不替代真实双账号或安装验收。

2026-11-15 [DSH 插件与本地兼容补齐](../reports/2026-11-15-dsh-plugins-and-compatibility.md)记录原生 DSH 插件机制、同目录数据恢复、五类旧接口、四类调用的规格快照和阶段资料。核心六组、真实 DSH 桥及原生往返、全仓 667 项 Vitest 通过；DSH 与 Pi 在线使用相同 DeepSeek 模型完成文件／续聊对照。最终 Mac 包、四组 GUI 和清理后的独立启动已通过，另按用户要求删除无用代码及约 10.47 GB 构建产物。十五域及三类 Agent 的证明范围、未完成边界均在报告中。

2026-11-14 [DSH 本地首版](DSH-local-first.md)按 R96／ADR-070 交付首批独立运行底座。最终构建与真实启动、41 项 Node 和 4 项 Python 测试通过，其中 8 项使用真实 DSH 与官方本地合成模型；永久证据见[首批交付报告](../reports/2026-11-14-dsh-local-first-start.md)。DSH0 整体验收、DSH1 桌面迁移及 DSH2–DSH5 仍未完成，全仓验证超时未取得通过。

2026-11-14 [FT 借鉴功能](FT-reuse-features.md)完成任务续聊验收条件与插件工具目录撤权的两项兼容修复，33 项定向测试及隔离宿主冒烟通过。完整规格、阶段资料包、视频 Pack 和多端实例继续按计划推进；整体 DSH／个人服务器范围现已按 R96／ADR-070 确认。见[本轮报告](../reports/2026-11-14-fredtalk-reuse-plan.md)与[产品整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。

2026-11-11 [R 私人助手与工作流信息架构](R-assistant-workspace.md)完成 R83／ADR-062。顶部 Bot 归位为私人助手，头像详情承载回答员工设置；个人收件箱快捷位改为知识库；工作流、自动化和待处理合并；项目任务手工入口与浏览器导航退出。根仓库 547 项测试、桌面 299 项测试、默认／回归／工作流／Mac 四组隔离 smoke 通过，最终安装包构建 `20261111230116` 已覆盖 `/Applications/Dravion.app` 并通过安装位置专项与默认 smoke。界面与证据见[交付报告](../reports/2026-11-11-assistant-workspace.md)。

2026-11-11 [U 统一桌面客户端](U-universal-desktop.md)记录 R82／ADR-061 的实现。OpenMausBot 原前端、Dravion 功能和品牌头像共用同一界面；Mac 的 RelayCore 与 Windows 的 Portable 核心各自负责执行。窗口恢复、交互动效与十二款角色头像已合并进日常安装包；安装后的隔离复验、哈希与限制见[合并安装报告](../reports/2026-11-11-merged-desktop-install.md)。初轮 18 张隔离窗口截图、静态头像总览、两端产物哈希与未接入项见[统一桌面报告](../reports/2026-11-10-universal-desktop.md)。

2026-11-10 [S 客户端按能力分工与异常接手](S-client-employee-routing.md)已实现 R81，ADR-059 为 Accepted，手动设档、独立能力评测、负责人执行与改派、额度人工处理均由原宿主承载。GitHub 五项研究仅作方法参考，实际使用内置合成题和原生外部验收器；155 项原生定向回归通过，Codex 快测 6/6 首轮独立通过。Claude 因认证隔离不兼容保留暂停且没有有效分数，标准测尚未实际运行。安装状态与证据见[交付报告](../reports/2026-11-10-client-employee-routing.md)。

阶段文档的“完成记录”是证据原文，写全用例名、命令输出、哈希和日志路径，用于追溯。面向用户的摘要写在 `docs/reports/`，两边一一对应，规则见 `docs/reporting.md`。

| 日期 | 报告 | 覆盖 |
| --- | --- | --- |
| 2026-11-15 | [DSH 插件与本地兼容补齐](../reports/2026-11-15-dsh-plugins-and-compatibility.md) | R96／FT1–FT4；官方插件、数据恢复、五接口、规格及阶段资料、十五域保留、真实 DeepSeek 与 Mac 包 |
| 2026-11-14 | [DSH 本地运行底座首批交付](../reports/2026-11-14-dsh-local-first-start.md) | R96／ADR-070；固定源码、真实启停与运行控制、权限／恢复和关闭修复；完整产品迁移未验 |
| 2026-11-14 | [FredTalk 兼容修复与开发方案](../reports/2026-11-14-fredtalk-reuse-plan.md) | FT2／FT4 两项兼容修复及原始验证；完整功能按 FT 阶段推进 |
| 2026-11-11 | [私人助手与工作流信息架构](../reports/2026-11-11-assistant-workspace.md) | R83；助手头像详情、知识快捷位、工作流中心合并、项目任务与浏览器入口收敛 |
| 2026-11-11 | [WorkBuddy 后台自动化与员工可用性](../reports/2026-11-11-workbuddy-background-automation.md) | R82；WorkBuddy 本机 Gateway 后台调用、SSE 竞态与会话历史回填、旧调用恢复、DeepSeek 工作时间详情和最终安装验收 |
| 2026-11-11 | [WorkBuddy 思考等级与消息重试修复](../reports/2026-11-11-workbuddy-effort-retry.md) | R82；显式恢复不支持的思考等级、接通员工私聊同一消息重试、修复 WorkBuddy 长提示词粘贴，并收到真实正文 |
| 2026-11-11 | [模型连接与全链路修复](../reports/2026-11-11-model-connections.md) | R82；沿用旧 Dravionbot 连接、精简连接页、修复 DeepSeek 启动器、持久化检测结果，并用最终安装包收到真实员工回复 |
| 2026-11-11 | [桌面客户端缺陷修复](../reports/2026-11-11-desktop-bugfixes.md) | R82；修复员工状态、通知、额度账户、会话标题、项目路径、用量首次读取、浏览器地址栏与设置中文化，并完成安装后复验 |
| 2026-11-11 | [浏览器右栏修复](../reports/2026-11-11-browser-right-panel.md) | R82；按 OpenMausBot 原布局将浏览器改为可调整的右侧面板，完成包内回归、安装和实机打开 |
| 2026-11-11 | [消息发送与回复修复](../reports/2026-11-11-message-reply-fix.md) | R82；失败回执改为可见卡片，接通单次重试，并用真实模型收到正文回复 |
| 2026-11-11 | [桌面安装清理与实机巡检](../reports/2026-11-11-desktop-cleanup-and-bug-review.md) | R82；清理旧应用与产物、保留唯一最新安装版，并登记实机巡检发现的 8 个问题 |
| 2026-11-11 | [桌面端兼容修复与角色头像合并安装](../reports/2026-11-11-merged-desktop-install.md) | R82；窗口恢复、交互动效、头像招呼与十二款角色头像的合并安装和安装后复验 |
| 2026-11-11（任务始于 11-10） | [统一桌面客户端与品牌头像](../reports/2026-11-10-universal-desktop.md) | R82；共用原前端、平台适配、头像与独立浏览器，区分隔离验收和目标平台验收 |
| 2026-11-03 | [Q 批次真实模型评测](../reports/2026-11-03-qr-real-model-eval.md) | QR6-AC5 与 QR1 版本探测：Codex、DeepSeek Harness 各四类共 13 轮真实调用；跑出并修掉两个环境缺陷与四个自审缺陷 |
| 2026-11-03 | [源码复用开发文档交付](../reports/2026-11-03-source-reuse-handoff.md) | 四家源码、EvoFlow 设计补强；QR0–QR6 执行任务、固定文件与验收 |
| 2026-11-03 | [六个 Agent 项目对 Dravion 的质量改进调研](../reports/2026-11-03-agent-workspaces-quality.md) | 六项目含 EvoFlow、Lancer 上游与用户 fork；Q 规范修订、固定来源与现有基线验证 |
| 2026-11-02 | [个人知识库 K0 / K1 验收报告](../reports/2026-11-02-k0-k1-knowledge-base.md) | K0 数据层、K1 界面与采集入口 |
| 2026-11-02 | [自动化：放开员工调用，让员工自己沉淀脚本](../reports/2026-11-02-automation-scripts.md) | R41 自动化脚本的调用链与脚本来源 |
| 2026-11-02 | [自主员工 H0–H4：场景、对账、白名单、目标与值班](../reports/2026-11-02-h-autonomous-employees.md) | R43–R47 的实现、测试与截图；未做的真实模型和点击验收也写在报告里 |
| 2026-11-02 | [知识自动带入与 @ 选员工](../reports/2026-11-02-knowledge-recall-and-mentions.md) | K4 的检索打包、任务与聊天接入、两个开关；群聊、私聊和项目会话的 @ 选员工与测试截图 |

## 需求 → 阶段

| 需求 | 阶段 |
| --- | --- |
| G1 通用基座 | M1（不变量）、M3（Pack 机制）、M8（核心零改动验收） |
| G2 复用任意 Agent | M2（Pi）、M7（Codex、Claude Code） |
| G3 可验收可审计 | M1、M3、M6 |
| G4 真实账号代操作 | M5 |
| G5 生态 / 市场 | M3（Pack 清单与注册表）；市场在 MVP 后 |
| G6 本地首版、可选个人服务器 | DSH0–DSH5；原 M2／M8 平台能力保留，团队共享与 SaaS 后置 |
| G7 3 个月 MVP | 全部；M8 验收 |
| R01–R16 | 见 `docs/requirements.md` §4 |
| R19–R29 | E0–E8；阶段任务与 AC01–AC26 见 E 文档 |
| R31–R36 | K0–K5；验收 KAC01–KAC22 见 K 文档 |
| R30 | FE0–FE7；原界面保留 FK01–FK08、能力 UI01–UI17、验收 UI-AC01–UI-AC30 见前端文档 |
| R43–R47 | H0–H4；验收 HAC01–HAC22 见 H 文档 |
| R82 | U0-U5；统一桌面入口、平台能力边界、品牌头像与验收证据见 U 文档 |
| R83 | R；私人助手归位、知识快捷位、工作流中心合并和浏览器入口收敛 |
| R84／R96 | A2.1 P0 审计作为基线；DSH0–DSH5 承接已确认的新运行底座、迁移与部署，权限和恢复语义继续有效 |

E 文档按用户最新决定扩展 G3 与 ADR-013：新 Routine／普通对话采用 turn，委派分支采用 receipt，旧任务保持 verified。M1、M5、D 的既有完成记录是历史证据，不按新语义追溯改写。

前端布局与接入位置按 R30／ADR-036：原主窗口保持，新增独立协作工作台承载扩展。E 功能范围与数据契约仍由 E 文档定义，具体前端交付由 FE 子计划定义。

2026-11-10 的 R82／ADR-061 另行授权统一桌面壳，原客户端源码与历史完成记录继续保留。新壳的能力和验收归 U 阶段，不以共用界面代替各平台功能验证。
