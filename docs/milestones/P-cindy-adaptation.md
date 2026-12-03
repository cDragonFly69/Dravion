# P：Cindy 参考方案实施

开始日期：2026-11-08。完成日期：2026-11-09。状态：已完成实施与隔离验收，已随共享发行包安装；真实模型收益未评测。来源：用户确认“做成开发文档然后落地执行”；需求 R72—R76，延续 R61、R64、R67—R71。

## 1. 目标与范围

本次在已有 Bot 和员工会话上补齐配置证据、按需能力发现、员工技能及受限结果组件，并验证后台回执不会形成自动对话循环。先完成配置和工具，再接技能与展示；手机远程、Cindy 服务端及自动模型降级不在本次范围。

参考固定为 Cindy `b6b668550e2cd276e047e666640ea3d727dac027`。源码与文档的核对依据在 [调研报告](../reports/2026-11-08-cindy-reference.md)。其 TypeScript 客户端不直接导入 SwiftUI 产品；复用本仓库已有能力，新增代码只承载原生适配和宿主不变量。

## 2. 用户可见行为

配置显示分为员工默认、本轮请求、客户端报告和下轮生效。指定模型及原生思考等级始终原样传递；未报告明确显示未知。运行中修改只影响下一次调用；过期的异步设置不能覆盖较新的选择，已结束记录不会随员工默认改变。

员工技能与事实记忆分开。用户可为员工新增、查看、编辑、启用及停用做事方法，每条保留来源和版本。读取目录只提供名称与用途，需要时再读取正文；技能内容不授予工具、文件或网络权限。模型提案不得直接覆盖用户技能或恢复停用项。

支持经过验证的 MCP 注入的执行器获得两个只读入口：列出能力、读取具体说明。目录只包含当前员工和本轮允许看到的能力，分页有上限；读取正文时重新核对员工启用、条目启用和版本。自动化执行仍走原脚本宿主，不因“发现”而自动执行。未接入的客户端明确保留原有说明路径，不声称支持动态发现。

Bot、员工会话和项目任务共用受限的结果展示。独立 `dravion-result` 代码块可声明表格、柱图和文件卡；仅解释员工输出，不解释用户消息、引用和文件正文。错误保留原文，任意 HTML、JavaScript、命令及未知组件一律不执行。

自动汇报继续由确定性代码处理。回执、工具状态、后台通知不能冒充用户消息触发一轮模型；用户显式消息和既有已启用触发器照常执行，保留身份与次数记录。QR4 已明确派发的子任务回执继续按批次身份向父任务投递一次，不将这个既有流程误删为普通后台通知。

## 3. 实现方案

每类状态继续只有一个写入方。下表列出改动范围及复用点。

| 能力 | 实现位置 | 复用与约束 |
| --- | --- | --- |
| 配置证据 | RelayCore 的调用记录、Workforce 宿主；统一原生配置视图 | 复用 RelayCallRecord，按 attempt 保存不可变请求及可选客户端报告；员工默认只从 Store 读取 |
| 配置并发 | Persistence、Scheduler | 内存请求代次与角色变化失效；异步校验后拒绝旧代次，不回写旧快照；任务与默认一次落盘 |
| 能力发现 | RelayCore 的 CapabilityDiscovery、Providers | 复用既有回环 HTTP/MCP 适配器；每次调用单独令牌，结束即撤销，不注册常驻外部服务 |
| 员工技能 | Workforce/EmployeeSkills 与员工详情 | 独立 SQLite 对象，乐观版本检查，目录不包含正文，停用后禁止新的读取 |
| 结果组件 | RelayMessageBody、RelayMessageDocument、RichResult | 复用已有 Markdown 表格与图片/Mermaid 预览，原生柱图和只读文件卡 |
| 唤醒控制 | 既有消息路由、回执与合批测试 | 不引入监督模型或第二套循环；测试覆盖员工输出和系统回执不触发用户消息规则 |

新字段使用可选字段兼容旧数据。旧消息没有调用证据时不显示配置卡；已有调用没有客户端报告时明确显示“未报告”，不从当前员工配置补造历史。来源和版本记录不含密钥、用户记忆正文或真实会话内容。

## 4. 验收标准

自动测试使用隔离数据库、临时技能与确定性执行器，不向真实模型发送消息。必须在接口边界验证行为，不能只测试格式化字符串。

| 编号 | 验收要求 |
| --- | --- |
| C1 | 调用中改等级后，本轮请求不变、下一轮采用新值；报告与请求分别保存；重启及旧数据不伪造证据 |
| C2 | 两个异步设置乱序完成时，旧请求被拒绝；任务结束、员工删除或配置变化也拒绝旧写入 |
| C3 | 目录不含正文/参数全集，具体读取返回匹配版本；停用、跨员工、伪造 ID、过期令牌和结束后的请求被拒绝 |
| C4 | 技能新增/编辑/停用可持久化，旧版本更新被拒绝；事实记忆不被修改；技能不能改变原权限 |
| C5 | 三个消息入口使用同一结果协议；用户消息/引用不解释；未知类型、超限、坏路径、不可读文件显示明确错误 |
| C6 | 员工回执不调用额外模型；用户消息合批、显式立即回答、重试和已有触发仍保留原边界 |
| C7 | 针对性测试、60 秒硬超时原生测试、npm run verify、签名构建及浅深色/窄窗口检查完成，证据进报告目录 |

## 5. 交付与完成记录

完成后在本节写入实际实现、测试命令、结果、构建和原生验证范围，并链接长期报告。未执行的真实模型对照不得标为通过，不能把设计状态当成完成状态。

2026-11-08：已完成源码现状核对与开发文档，开始实现。原工作区已有并行改动，保留原分支；本轮源码基线另存构建目录供生成最终差异，交付证据将进入 `docs/reports/assets/2026-11-08-cindy-adaptation/`。

### 2026-11-09：实施、原生交互与发行包复核完成

五项能力均已接入原生产品，未引入 Cindy 服务端、远程控制、模型降级或第二套调度循环。需求 R72—R76 对应本节 C1—C7；人可读交付见 [落地报告](../reports/2026-11-08-cindy-adaptation.md)。

| 退出条件 | 实现与验证 |
| --- | --- |
| C1 | `CallConfigurationTests.currentRequestNextDefaultAndClientReportStaySeparateAcrossRestart`、`legacyRecordsNeverInventTransportOrClientConfirmation` 通过；attempt ID 持久化，历史消息按 usage.callID 精确关联；过期回执被拒绝，接入方式改变清除旧客户端报告。 |
| C2 | `ConfigurationChangeTests.laterChoiceWinsWhenPreflightsFinishInReverseOrderAndBothPlacesPersist`、`concurrentChangesRejectThePendingSelection`、`failedPersistenceLeavesTaskAndEmployeeUnchanged` 通过；覆盖乱序、ABA、任务结束、员工删除和磁盘失败。 |
| C3 | `CapabilityDiscoveryTests` 五个测试函数通过，含成功/失败参数用例；真实回环 HTTP 验证分页、正文隔离、版本、归属、停用、UTF-8 字节上限、结束关闭及旧令牌拒绝；假 Claude 进程读取实际注入的 MCP 配置，未调用真实模型。 |
| C4 | `EmployeeSkillsTests` 十个测试函数通过；覆盖独立持久化、事实及权限不变、版本冲突、停用编辑、跨员工读取、限制、脱敏、失败事务和上下文失效。原生界面完成中文新增、编辑、停用、启用，最终发行包重启后正文/版本/状态保留。 |
| C5 | `RichResultTests`、`RichResultDocumentTests`、`RichResultFilePreviewTests` 通过；原生 Bot、私聊、项目群聊均显示相同结果，Markdown 文件保持原文，Mermaid 复用右侧预览，结果文件无默认应用执行入口。 |
| C6 | `AssistantInboxTests` 普通回复/工具状态/系统通知不新增调用；用户合批、立即回答、重试及 `ReceiptBatchTests` 原有批次幂等流程通过。 |
| C7 | 102 项针对性测试通过；原生完整清单 659 项覆盖一次，657 执行通过、2 条件跳过；npm 231 项及边界/许可/类型检查通过；签名发行包、14 张离屏图及浅深色原生操作完成。 |

#### 命令与结果

原生测试拆成五个互不重叠的进程组，每组以 `swift test --skip-build --no-parallel --filter <filter>` 执行，进程组硬超时为 60 秒。完整 filter 和 suite 列表见 [native-shards.json](../reports/assets/2026-11-08-cindy-adaptation/native-shards.json)，清单见 [test-list.txt](../reports/assets/2026-11-08-cindy-adaptation/test-list.txt)。

| 验证 | 实际结果 |
| --- | --- |
| `swift build --build-tests` | exit 0，最后构建耗时 15.84 秒 |
| 针对性测试 | 21 项 UI + 81 项 Core，共 102 项通过 |
| 原生第 1 组 | 191 项清单，30.693 秒，exit 0；真实服务端测试按条件跳过 |
| 原生第 2 组 | 125 项，7.038 秒，exit 0 |
| 原生第 3 组 | 112 项，16.406 秒，exit 0 |
| 原生第 4 组 | 119 项清单，37.702 秒，exit 0；界面夹具生成测试按条件跳过 |
| 原生第 5 组 | 112 项，7.474 秒，exit 0 |
| `npm run verify` | 边界、许可、类型检查通过，28 文件 / 231 项通过 |
| `codesign --verify --deep --strict` | 共享发行包及本轮隔离副本 exit 0 |

两项跳过为 `aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture`。默认并发全量曾因 MainActor/HTTP 短超时失败，单进程全串行曾超出 60 秒被终止；这些记录未被改写为成功。第四组首次的 Codex 假客户端启动预算不足已仅在测试中由 0.4 秒改为 1.5 秒，整体小于 3 秒的断言保留，重编译后该组通过。

完整原始输出位于 `platforms/desktop/.build/cindy-adaptation-20261108/` 的 `build.log`、`targeted-tests.log`、`npm-verify.log`、`native-shard-1.log` 至 `native-shard-5.log`；失败输出为 `native-tests-concurrent.log`、`native-tests.log` 和 `native-shard-4-startup-failure.log`。原始文件随构建目录清理，[永久摘要](../reports/assets/2026-11-08-cindy-adaptation/validation-summary.txt) 留下结论与日志 SHA-256。

#### 原生界面与安装

浅色验收使用签名 debug 包 `20261108233801`，完成新增技能、编辑正文、启停、Bot 结果及只读 Markdown/Mermaid 预览。直接 AXValue 写入 TextField 未提交绑定，随后改用原生粘贴和焦点提交完成保存；没有将失败的输入步骤记作成功，也没有修改产品代码适配自动化工具。

2026-11-09 以已安装发行包 `1.1.0 / 20261108235644` 的独立副本深色启动同一隔离数据库，确认三条技能及各自 v1/v4/v2、正文和启停保留，并检查私聊与项目群聊结果。所有连接均为 `/usr/bin/false`，没有真实模型请求。两次本轮 QA 进程（47563、80974）均已正常退出。

发行二进制 SHA-256 为 `bf7f606d022b95bd1cae63b96b797486e0a92dd5a0998ea3132e773e5b2a7969`。共同安装证据见 [installed-build.json](../reports/assets/2026-11-08-bot-video-progress/installed-build.json)：消息/委派/任务数量一致；完整设置语义等价性因安装前仅有顺序不稳定的 JSON 哈希而未证明，不沿用早期“全部摘要一致”的结论。

原生实际操作、截图及辅助功能快照存于 [证据目录](../reports/assets/2026-11-08-cindy-adaptation/)。14 张离屏图覆盖配置、技能、结果、拒绝边界的浅深色，以及 400/740 点组件宽度；仅作为布局证据，不替代模型行为验证。源码范围及 SHA-256 见 [source-manifest.json](../reports/assets/2026-11-08-cindy-adaptation/source-manifest.json)。

本轮未评测真实模型 token、时延或质量收益。未导入 Cindy 源码、未增加 npm 依赖；原分支 `desktop/scheduler-visuals` 和并行改动保持，未提交、未推送。
