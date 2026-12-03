# DSH 工作区业务迁移报告

日期：2026-11-16；更新：2026-11-17。覆盖 R96／ADR-070、DSH0–DSH3 的工作区迁移子项，以及 FT1–FT4 的规格、资料与工具边界。

2026-11-19 续作说明：本文测试数量与结论保留 11 月 17 日的历史口径。聊天 `asTask`、任务流水线、并行工作树、有效运行时间／步数预算、轨迹及受控恢复现已另批验收，见[任务流水线报告](2026-11-18-workspace-task-pipeline.md)；R92 两协作者／四调用见[项目群专项](2026-11-18-workspace-project-teams.md)。完整迁移仍未完成。

## 1. 一句话结论

新工作区已经能独立接收消息、调用真实 DSH、保存技能和文件证据，并在重启后续接原生会话；原前端也已接入并通过隔离操作验证。完整功能迁移仍未完成，当前不能把它当作已替换全部日常功能的新版产品。日常数据没有升级，本批没有安装或发布生产包。

## 2. 做完了什么

本批把业务写入权落到一个工作区宿主，并验证了数据、执行和前端之间的真实连接。以下能力来自本次代码与证据，不沿用旧 Swift 主链的验收结果冒充迁移完成。

**单一业务权威与离线迁移。** 新 SQLite 保存员工、任务、分工、命令、事件和执行副作用，直接调用固定 Super-agent Engine。迁移完整保留旧对象、消息、未知字段、附件、知识及原生会话引用；重复收件不再次执行。新版与旧版共用互斥边界，旧版本遇到升级后的目录会拒绝写入，失败可从备份恢复。

**前端与系统适配。** 原 React／Electron、HTTP／SSE 继续使用；有效迁移标记选择 `WorkspaceRuntime`，未迁移目录仍使用原宿主。Swift `--system` 提供原执行器、凭据、浏览器、终端和听写，不创建旧业务 Store／Scheduler。修复了启动适配表漏注册 `dsh` 的问题，真实系统进程已能调用包内 DSH。

**正文和文件展示。** 修复 DSH 文本增量被当成完整快照、导致回复前留下单独尾字符的问题；不同模型步骤仍分别保存。原生进度中的文件回执、缺失数量和目录随终态与重启保留，原页面的文件卡片与历史预览继续可用。只有明确成功的工具结果才显示完成。

**员工多会话。** 原双栏列表、搜索、历史分页、独立草稿与刷新恢复已在新工作区验收。创建会话、选择和审计在同一事务里完成，并发请求各自得到自己的会话；失败整笔回滚。后台回复留在发起会话，不同会话的原生上下文隔离，重启后仍续接各自会话。

会话归属写入原 channel 记录，界面列表由它生成，不能通过界面偏好伪造归属。旧列表一次性转入原记录并保留原名称、显示标题与选中项；重复归属或多人群冲突拒绝启动，原数据不改。缺失的旧列表引用保留在迁移记录中。员工私人记忆只进入该员工拥有的私聊，频道及项目范围继续过滤，停用记忆会撤销旧队列和原生上下文。

**执行恢复和完成判定。** 新宿主持久保存执行接收、用量、回执和资料交付状态。未知调用不自动重放，停止等待真实取消回执；已完成调用在等待回执或验收时被停止，仍保留“执行已结束”的事实。`turn`、`receipt`、`verified` 分开，旧尝试、旧规格和停止后的迟到批准都不能完成新工作。

**队列、提问和工作流。** 保留重复 sendID、引用、失败重试、单次立即执行、暂停排队消息、用户确认未知调用，以及问题与原 ticket／native session 的续接。工作流复用现有图和触发器规则，保存版本、门控、等待、停止、重启恢复、重叠策略和触发去重。导入的不支持节点会显示明确原因，不阻断其他聊天和工作流，也不静默运行。

**员工技能与权限撤销。** 技能保存 owner、revision 和启用状态，每轮只暴露摘要目录，按精确版本读取正文。真实 MCP SDK 提供每次调用的内存令牌；员工停用、权限或技能变更、模型时段结束、停止和执行结束都会使旧令牌失效，恢复设置不会复活旧令牌。不支持 MCP 的执行器不会伪造可读技能的能力。

**知识、规格与交付文件。** 知识正文保存不可变版本、来源和删除记录；员工私人记忆不进入群聊。项目规格在收件时冻结正文、hash、revision 和需求编号，必需材料超过上下文预算就拒绝发送。文件证据只依据已确认成功的 write／edit 回执收取，拒绝越界、敏感和符号链接路径；交付后文件变化不会改变已保存副本，缺失资料显示 partial。

**真实模型用量。** 在线验收发现 DSH 的 `cacheReadTokens` 与桌面 `cachedInputTokens` 契约不同，已在适配边界修正。按事件序号去重后累计，未上报或不完整的用量保持未知；模型真实身份仍标为未独立核实，不从请求名称推断。

**配置删除。** 新宿主支持删除不再使用的员工、连接和项目，复用原配置依赖规则。排队、未知调用、待回执、当前工作流及仍在运行的冻结版本会阻止删除；历史消息、冻结规格和项目文件保留。删除身份不能复用，防止旧会话或权限重新生效。连接凭据清除失败会保留删除门控，重启后可明确重试；保存与删除按连接串行。

启停与思考等级命令只接受自己的字段，员工编辑补充名称、职责、时区、候补与模型允许范围校验。导入配置存在旧候补缺失时仍允许暂停；配置删除及审计记录在同一事务中，写入失败不会只删一半。这不代表所有配置表单的完整等价校验已经迁完。

## 3. 没做完什么

以下是完整方案的剩余范围，不能因为本批通过而提升为完成。当前没有需要用户重新批准的本地开发决策。

**全功能主入口切换尚未完成。** 11 月 17 日验收时，只有已完成离线迁移的目录选择新权威，经典开发 `asTask` 返回 501。11 月 19 日续作已接入 `asTask`、任务流水线和可核对旧任务的受控恢复，原 501 结论不再表示当前状态；旧 assignment 全部控制、活动任务暂停后自动恢复仍有缺项。日常库未切换，当前本地续作不需要用户提供输入。

**完整协作、预算与候补尚未完成。** 11 月 17 日已有模型时段、连接并发、项目占用、员工启停与 Claude 两用途席位限制。之后的独立专项已验证 R92 两协作者／四调用及一次汇总；11 月 19 日任务续作补齐目标步数与有效运行时间预算。长期员工异步交接、候补和账号额度仍未完成。Claude 账号模块及 R92 的独立成果不计入本文原批交付。

**全部工具和知识功能尚未迁完。** 本批的新 MCP 目录只提供员工技能。官方 DSH 插件管理仍由原 PluginManager 保留，但全部 Dravion 插件工具租约、GitHub 写入、媒体学习、自动化脚本、主动工作、知识 FTS／reconcile／merge／undo、个人 memory，以及 quota／companion 边界仍需逐项适配。部分入口明确返回未支持，不能把技能目录当作全工具目录。

**配置与附件还有兼容缺口。** 全部配置字段及引用关系、完整模型能力校验、全部附件流程还没有新权威下的等价证据。员工多会话、删除规则与单字段命令已补齐，其余按十五域矩阵继续实施；无需用户补充运行输入。

**跨平台与发布尚未验收。** 本次实测为 Mac arm64；Windows／Linux 已迁移工作区不会回退打开旧库，但还没有等价入口与实机结果。三类真实 Agent 共契约、最终生产包、个人服务器、配对与云电脑仍未完成。真实服务器阶段才需要指定主机与设备；当前本地工作无需等待这些输入。

## 4. 证据

所有下面的文件都在仓库的报告证据目录中。合成数据、真实执行器、真实在线模型和 GUI 证据分别说明，不互相替代。

### 数据与宿主

迁移测试实际执行了 8 项，包括旧打包二进制的版本拒绝；没有沿用此前跳过旧二进制的结果。其余 54 项覆盖内核和真实 DSH 集成，102 项覆盖桌面工作区、系统进程、技能租约、配置删除、员工多会话与启动归属，7 项覆盖原生 DSH 流式契约。共 171 项通过。

| 验证组 | 结果 | 证据 |
| --- | --- | --- |
| 离线迁移 | 8 项通过，3.222 秒 | [迁移日志](assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/workspace-migration.txt) |
| 内核、领域与 DSH | 54 项通过，2.910 秒 | [内核日志](assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/workspace-core.txt) |
| 桌面与系统进程 | 102 项通过，20.026 秒，含 16 项配置与 11 项多会话回归 | [桌面日志](assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/workspace-desktop.txt) |
| 原生 DSH 流式契约 | 7 项通过，6.341 秒 | [原生日志](assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/workspace-native-stream.txt) |
| 命令、耗时、源码与旧二进制指纹 | 每组硬超时 60 秒 | [验证记录](assets/2026-11-16-dsh-workspace-migration/workspace-conversations-verified/verification.json) |

测试使用隔离 fixture，证明迁移规则和执行边界；没有读取、迁移或替换日常聊天数据。失败记录保留在同一证据根目录下，不覆盖成通过结果。

### 真实 DeepSeek

在线验收使用已授权的本机 DeepSeek 配置，只发送合成任务。新 TypeScript 权威经原 HTTP／SSE 直接调用固定 DSH，读取技能和 `input.json`，准确写入 `1002\n`；关闭宿主并重新打开后，第二轮从同一原生会话回答先前口令。每轮重复收件没有多发调用。这一在线组不经过 Electron／Swift，完整桌面链的性质见后面的界面验证。

| 轮次 | 实测耗时 | 输入／输出 token | 缓存读取／写入 token |
| --- | --- | --- | --- |
| 技能、文件与回执 | 8.094 秒 | 1,209／320 | 23,680／0 |
| 重启续聊 | 1.526 秒 | 335／14 | 4,480／0 |

进程总耗时 10.250 秒。完整工具名、用量、文件 hash、SSE 字节数和原会话检查见[真实结果](assets/2026-11-16-dsh-workspace-migration/deepseek-workspace-usage-fixed/live-result.json)、[验证记录](assets/2026-11-16-dsh-workspace-migration/deepseek-workspace-usage-fixed/verification.json)和[实际文件](assets/2026-11-16-dsh-workspace-migration/deepseek-workspace-usage-fixed/answer.txt)。这是单个功能样例，不是模型质量或性能基准。

首次在线失败保留在[失败日志](assets/2026-11-16-dsh-workspace-migration/deepseek-workspace-first/tests.txt)：调用成功，但缓存字段不匹配使桌面用量明细缺失。修复后新增缓存读取／写入、重复用量事件及未知用量回归，再完成两轮全断言。

### 构建与全仓检查

桌面类型检查与 UI／Electron 宿主构建均通过，分别耗时 1.806 秒与 18.207 秒，见[构建记录](assets/2026-11-16-dsh-workspace-migration/desktop-build-conversations-final/verification.json)。Swift Debug 宿主与测试二进制构建退出 0，耗时 23.351 秒，见[原生构建](assets/2026-11-16-dsh-workspace-migration/native-stream-fixed/result.json)。没有生成包含本批迁移的生产安装包。

产物在构建目录中，可随缓存清理；永久日志及实际二进制指纹保存在报告目录。GUI runner 自动保存 Electron、Swift、宿主 JS、前端资源与测试脚本的 SHA-256，并确认执行期间未变化。

最终全仓 `npm run verify` 通过，22.257 秒，76 个通过文件、864 项通过测试，另有 1 项在线测试默认跳过，见[全仓日志](assets/2026-11-16-dsh-workspace-migration/repository-conversations-final/repository-validation.txt)和[最终记录](assets/2026-11-16-dsh-workspace-migration/repository-conversations-final/verification.json)。在线项由上一节单独执行，不混入离线测试口径；另含架构审计、依赖准备及清理脚本检查。171 项专项与全仓集合重叠，不相加。

此前全仓失败有明确原因：首次架构清单过期；刷新后，Temporal 的隐式下载触发 60 秒上限，分组仍因同一下载失败。未提高测试时限；独立准备依赖后重跑原命令通过。[准备记录](assets/2026-11-16-dsh-workspace-migration/temporal-test-setup/result.json)不计作测试证据。

### 原前端隔离操作

原 Electron 窗口已通过两轮发送、刷新保留历史、文件工具展示、技能保存、配置删除命令和实际取消回执检查。`workspace-authority` 使用真实 Swift 系统进程与合成执行器，未调用付费模型；不存在旧业务库，退出后回收进程并清除临时数据。

`local-dsh` 则从原窗口经 TypeScript 权威、Swift 系统适配、固定真实 DSH 到 localhost 合成模型，真实 MCP 查询能读取所保存的 `DSH_GUI_SKILL`；两轮续聊、停止后再发送、认证失败不重放及浅深色通过。它验证整个桌面连接，不证明真实模型质量。结果和逐组二进制指纹见[新权威界面验收](assets/2026-11-16-dsh-workspace-migration/gui-workspace-configuration-guarded/flow-verification.json)。

原 Swift 业务权威的 `local-dsh` 另行回归，24.360 秒通过，见[旧链记录](assets/2026-11-16-dsh-workspace-migration/gui-legacy-stream-final/flow-verification.json)。这证明共享流式修复未破坏旧入口，不计作新业务迁移。

浅色图展示新工作区产生的回复和文件工具。深色图展示同一历史与确认停止的结果；页面没有重设计。

![新工作区浅色会话](assets/2026-11-16-dsh-workspace-migration/gui-workspace-configuration-guarded/workspace-authority/workspace-authority-light.png)

![新工作区深色会话与停止](assets/2026-11-16-dsh-workspace-migration/gui-workspace-configuration-guarded/workspace-authority/workspace-authority-dark.png)

![真实 DSH 在新权威中的两轮回复](assets/2026-11-16-dsh-workspace-migration/gui-workspace-configuration-guarded/local-dsh/dsh-chat-light.png)

首次流式失败的 [红灯日志](assets/2026-11-16-dsh-workspace-migration/workspace-stream-before/workspace-desktop.txt)保留额外尾字符；[首次新权威 DSH 窗口](assets/2026-11-16-dsh-workspace-migration/gui-workspace-dsh-first/local-dsh/dsh-chat-light.png)也能看到残留。修复通过前没有覆盖这些证据。配置续作的首次类型错误保留在[初次检查](assets/2026-11-16-dsh-workspace-migration/configuration-first/result.json)，修正联合类型后通过完整检查。

配置回归还保留一次[断言错误](assets/2026-11-16-dsh-workspace-migration/workspace-configuration-guarded/workspace-desktop.txt)：更新会调整员工数组位置，测试错误地读取首项；改为按员工 ID 核对后，最终 91 项桌面回归通过，没有为测试修改产品排序。

### 员工多会话续作与清理

原 HTTP／投影与新增多会话首轮合计 233 项通过；最终多会话 11 项已纳入上表 102 项桌面组。覆盖并发、事务失败回滚、归属拒绝、原生会话隔离、后台回复、重启、记忆撤销和旧列表导入。[首轮记录](assets/2026-11-16-dsh-workspace-migration/conversations-first/verification.json)保留当时指纹，最终产品代码以最新工作区专项为准。

最新 Electron 多会话组使用新 TS 权威、真实 Swift 系统宿主和合成执行器，16.040 秒通过；没有调用真实模型。结果、实际二进制指纹和清理记录见[窗口验证](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/flow-verification.json)及[进程退出](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/employee-conversations/fixture-cleanup.json)。

![新权威下员工双栏会话与独立草稿](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/employee-conversations/employee-conversations-light.png)

另可查看[深色](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/employee-conversations/employee-conversations-dark.png)和[窄窗口](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-final/employee-conversations/employee-conversations-narrow.png)。首次窗口失败是全页选择器把右侧历史摘要当成聊天正文；[原截图](assets/2026-11-16-dsh-workspace-migration/gui-workspace-conversations-before/failure.png)显示正文为空，后续测试改为检查原聊天正文区域，未修改界面布局。

首次工作区预览因路径别名断言失败遗留 shell 缓存，已用日志中的端口和 browser ID 精确匹配并删除；原业务数据此前已清理，详见[清理记录](assets/2026-11-16-dsh-workspace-migration/first-fixture-cleanup.json)。源码指纹差异、文档链接、空白、凭据模式扫描和本次调试进程检查由可复用脚本生成[最终核对](assets/2026-11-16-dsh-workspace-migration/final-validation.json)；其他会话改动逐文件记录，不声称整个共享工作区始终等于旧测试快照。

## 6. 怎么自己复核

需要 Mac、Xcode、仓库已安装依赖、固定 DSH 构建与 sidecar。Node 必须支持本仓 SQLite 接口。下面命令只重跑隔离测试，不执行日常数据迁移；证据目录必须使用未存在的名称。

```sh
cd /Users/dragonfly/codeproject/Dravion
node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 scripts/verify-dsh-desktop.py --suite workspace \
  --legacy-host '/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' \
  --evidence-dir /tmp/dravion-workspace-recheck-20261117
python3 scripts/verify-dsh-desktop.py --suite desktop-build \
  --evidence-dir /tmp/dravion-workspace-build-recheck-20261117
python3 scripts/verify-dsh-desktop.py --suite repository \
  --evidence-dir /tmp/dravion-workspace-repository-recheck-20261117
```

在线复核会使用本机 `~/.dsh/.credentials.yaml` 已保存的 `DEEPSEEK_API_KEY`，并产生模型费用。脚本要求文件仅当前用户可读，日志会脱敏；普通离线测试不需要凭据。

```sh
node scripts/verify-dsh-deepseek.mjs --authority workspace --agent dsh \
  --model deepseek-flash --evidence-dir /tmp/dravion-workspace-live-recheck-20261117
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_NATIVE_HOST=/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug/DravionDesktopHost \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-workspace-gui-recheck-20261117 \
node apps/desktop-client/scripts/verify-flows.mjs workspace-authority local-dsh employee-conversations
```

## 7. 参考

任务范围和未完成条件继续以原方案为准。阶段记录保留逐项证据，来源登记说明复用与许可；当前分支为 `desktop/scheduler-visuals`，本批没有提交或推送，其他会话已有改动保留。

- [DSH 阶段与完成记录](../milestones/DSH-local-first.md)
- [整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)
- [源码来源](../source-provenance.md)
- [工作区内核](../../packages/workspace-core/src/engine.ts)、[桌面宿主](../../apps/desktop-client/host/workspace-runtime.ts)、[离线迁移](../../scripts/workspace-migration.py)
- [按次工具入口](../../apps/desktop-client/host/workspace-tools.ts)、[交付证据](../../apps/desktop-client/host/workspace-evidence.ts)、[系统适配](../../apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift)
- [配置删除与依赖保护](../../apps/desktop-client/host/workspace-configuration.ts)、[对应回归](../../apps/desktop-client/test/workspace-configuration.test.ts)
- [私聊归属与原子创建](../../apps/desktop-client/host/workspace-conversations.ts)、[多会话回归](../../apps/desktop-client/test/workspace-conversations.test.ts)、[最终证据核对脚本](../../scripts/audit-workspace-evidence.py)
