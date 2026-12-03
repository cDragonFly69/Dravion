# 新工作区任务流水线交付报告

开始：2026-11-18；最终验收：2026-11-19。范围：R96／ADR-070 下 DSH2–DSH3 的任务迁移子项，承接 R19／R21／R23–R29／R38／R78／R82 的派单、并行工作树、控制、轨迹及文件撤销。

## 1. 一句话结论

新工作区已经能从聊天派发开发任务，完成规划、隔离并行执行、负责人审查、真实项目测试和本地合并，并在暂停、提问、重启和撤销异常时保留正确的执行保护。本批代码及隔离验收完成；完整产品迁移和正式发布仍未完成，日常使用目录没有切换。

## 2. 做完了什么

本批沿用当前聊天入口和唯一工作区业务权威。Swift 只提供系统能力，任务、授权、预算及完成状态由原工作区数据库和待执行队列管理。

**聊天派单与材料冻结。** 用户可在员工聊天使用派任务模式或 `/goal`，明确指定已有项目，或声明新建同级项目。收件时保存规格和 UTF-8 文本附件，重复发送不会重复派单；文件被修改后仍按原材料执行。附件合计上限为 128,000 bytes，调用前仍核对包含正文、引用和规格的整体上下文预算；伪造上传路径、符号链接、模型自行选择其他项目均被拒绝。实现见[派单与流水线](../../apps/desktop-client/host/workspace-runs.ts)。

**隔离并行工作树。** 输入框内的“隔离工作树”选项直接写进原草稿，切换员工后仍保留。宿主只接受用户正文中明确的开启声明，模型回复和附件不能授权。依赖已满足的任务分批执行，各员工使用独立工作树；负责人对整批只读审查一次，之后按顺序集成，再开始依赖该结果的批次。

审查保留验收条目、路径和固定提交，可按提交读取真实差异；员工只取得自己任务及已合并的依赖材料。项目测试在集成后的真实目录执行，只有同一受测提交才能快进到原分支。审查拒绝、测试失败、原分支移动均保留现场。工作树归属和版本校验集中于[工作树模块](../../apps/desktop-client/host/workspace-worktrees.ts)与[调用前检查](../../apps/desktop-client/host/workspace-admission.ts)。

**阶段、预算与人工确认。** 规划结果检查依赖和循环，执行后运行项目测试，可配置只读质检、复审、返工轮次及里程碑确认。目标步数和有效执行时间按实际活动计入，等待用户回答不消耗运行时间；重启后仍保存阶段和预算。缺少测试或独立审查时明确保留未充分验证状态，不用模型自报成功替代验收。

**暂停、恢复和授权。** 暂停或批次失败会取消整批，等待各执行器真实结束；未知调用不会在重启后自动重放。两个员工同时提问时，答案分别回到原员工和原生会话。连接、员工或账号身份改变会使旧队列失效，Claude 在同一配置目录换账号也不能继承旧授权。可核实归属的旧任务支持受控继续或明确新建重试，原失败聊天也能重试；缺失证据的旧任务会给出拒绝原因。

**轨迹与文件撤销。** 运行中、结束后及重启后的轨迹继续调用原 Swift 纯投影，历史导入、缺失和归档竞态有明确处理。真实文件撤销只执行一次；撤销结果未知时保留持久保护，重启后仍阻止冲突执行。仅系统明确报告尚未应用撤销时释放保护。实现见[文件快照与撤销](../../apps/desktop-client/host/workspace-checkpoints.ts)。

**聊天里的结果。** 原聊天直接显示中文派单结果和实际完成通知，保留原始派发回执供追溯。界面继续使用当前 Composer 和草稿，不新增项目管理页。复用说明及修改摘要已登记到[前端补丁记录](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。

## 3. 没做完什么

下面是本批明确保留的边界，不代表需要重新批准现有本地实施。完整 DSH0–DSH5 的未完成项继续列在阶段文档和十五域矩阵中。

**真实模型质量与全部 Agent 等价尚未验收。** 本批模型回复来自受控执行器或 localhost 合成模型，真实 Git、Swift 和 DSH 负责实际系统操作。这证明调度和门控，不能证明付费模型处理开放代码任务的质量。三类真实 Agent 共契约、长期异步交接、候补、账号额度、全工具和知识维护仍缺对应实现或验收；当前本地续作无需用户补充输入，外部模型验收按届时已授权配置执行。

**旧任务和附件仍有兼容边界。** 无法核对执行位置、原生会话、原授权的旧任务，以及缺版本的旧实验单工作树记录，不能安全继续，因此明确阻止并保留材料。用户遇到这类任务时，需要先处理原调用，再明确重新派单；系统不会偷偷从头重跑。派单附件本批只支持预算内 UTF-8 文本，其他媒体格式不能冒充已验。

**跨平台和正式交付尚未完成。** 当前实测为 Mac arm64 的源码构建与隔离工作区；没有安装新应用、迁移日常数据或发布生产包。Windows／Linux 实机、个人服务器、配对与云电脑仍缺完整结果；服务器阶段才需要指定主机和设备。GitHub 真实写入和批准后的 Issue／PR 操作未由本批验收。

## 4. 证据

本批完成时的验收基线保存在 `accepted-*` 和 `gui-accepted`；报告整理期间共享代码又有变更，补验结果单列于本节末尾。早期失败记录保留，各组存在重复测试，不能相加为不同测试总数；完整命令、源码指纹、退出码和耗时都在对应记录中。

### 流水线与工作区

流水线专项的三个测试组文件互不重复，共 243 项通过。系统组实际执行 Swift、Git、文件撤销和本地 DSH 集成，模型仍为合成输入。每个后端进程组保持 60 秒硬上限。

| 验证组 | 结果与耗时 | 原始证据 |
| --- | --- | --- |
| 任务、队列、授权及展示 | 200 项通过，7.560 秒 | [任务专项](assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-runs.txt) |
| 项目群与旧任务控制 | 21 项通过，7.564 秒 | [团队及历史](assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-teams-and-history.txt) |
| Swift、轨迹、工作树及控制 | 22 项通过，31.635 秒 | [系统专项](assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/workspace-system-pipeline.txt) |
| 旧库迁移及旧发布宿主封锁 | 8 项通过，2.938 秒 | [迁移](assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-migration.txt) |
| 工作区内核与 DSH | 55 项通过，2.396 秒 | [内核](assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-core.txt) |
| 完整桌面工作区组 | 169 项通过，30.195 秒 | [桌面工作区](assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-desktop.txt) |
| Swift 流式契约 | 7 项通过，2.926 秒 | [原生流式](assets/2026-11-18-workspace-task-pipeline/accepted-workspace/workspace-native-stream.txt) |

完整工作区运行还重验了同一系统专项，22 项通过、30.233 秒。这与上表以及桌面组中的系统测试重复，单独保留[工作区总记录](assets/2026-11-18-workspace-task-pipeline/accepted-workspace/verification.json)，不另外累计。流水线[总记录](assets/2026-11-18-workspace-task-pipeline/accepted-pipeline/verification.json)另包含 3.314 秒的类型检查。

### 构建与全仓验证

桌面类型检查和 UI／Electron 宿主构建分别为 1.980 秒、24.122 秒，均退出 0，见[构建记录](assets/2026-11-18-workspace-task-pipeline/accepted-build/verification.json)。Swift Debug 的[构建输出](assets/2026-11-18-workspace-task-pipeline/native-build.txt)和[实际产物指纹](assets/2026-11-18-workspace-task-pipeline/native-artifact.json)永久保留；二进制位于可清理的构建目录，没有生成本批生产安装包。

本批基线的全仓 `npm run verify` 退出 0，耗时 25.982 秒；83 个测试文件通过、1 个跳过，958 项测试通过、1 项在线测试默认跳过。还执行了边界、许可、架构、脚本测试及类型检查。见[全仓记录](assets/2026-11-18-workspace-task-pipeline/accepted-repository/verification.json)及[完整输出](assets/2026-11-18-workspace-task-pipeline/accepted-repository/repository-validation.txt)；共享变更后的最新全仓结果见下文。

### 原界面操作

以下截图来自真实 Chrome 无头窗口中的原 React 页面，连接真实 HTTP／SQLite 工作区及 Swift 系统进程。脚本从输入框发送、切换员工、检查草稿，再让两个工作树同时执行，负责人只读审查一次；共使用 5 次合成模型调用。它不是 Electron 安装包或付费模型验收。

最终测试提交和发布提交都为 `7a37fcb69881aae16de8eb82ba68365f3b779f09`，测试退出码为 0；工作树已清理。浅色、深色和 900×650 窗口通过，无页面错误，见[界面结果与指纹](assets/2026-11-18-workspace-task-pipeline/gui-accepted/ui-smoke.json)。

![原聊天中的任务完成与受测提交](assets/2026-11-18-workspace-task-pipeline/gui-accepted/task-result-light.png)

窄窗口仍能操作同一个派任务输入框和隔离选项。另有[深色完成状态](assets/2026-11-18-workspace-task-pipeline/gui-accepted/task-result-dark.png)和[浅色派单](assets/2026-11-18-workspace-task-pipeline/gui-accepted/task-dispatch-light.png)可查看。

![900×650 深色窗口中的隔离工作树选项](assets/2026-11-18-workspace-task-pipeline/gui-accepted/task-dispatch-compact.png)

### 失败修复与清理

首次全仓校验发现[架构清单过期](assets/2026-11-18-workspace-task-pipeline/final-repository/repository-validation.txt)，通过已有快照脚本刷新。随后暴露取消失败与断线同时报告未知状态时的命令身份冲突；现在按诊断内容去重，只建立一份未知保护和聊天提示，不同诊断保留独立观察事件。[失败原文](assets/2026-11-18-workspace-task-pipeline/final-repository-verified/repository-validation.txt)保留，新增内核回归已通过。

同轮两个测试分别假定模型同步启动、遗漏系统能力回执；修正测试的等待与明确能力声明后，完整工作区和全仓均通过。[旧失败记录](assets/2026-11-18-workspace-task-pipeline/final-workspace/workspace-desktop.txt)没有覆盖。最终验收不降低断言、不放宽测试时限，也不把旧失败轮统计成通过。

本次 GUI 的浏览器、HTTP 服务和 Swift 宿主已关闭，临时数据已删除，见[清理回执](assets/2026-11-18-workspace-task-pipeline/gui-accepted/fixture-cleanup.json)。源码指纹、文档链接、空白和凭据模式统一通过复用脚本核对，结果见[最终交付核对](assets/2026-11-18-workspace-task-pipeline/final-validation.json)。

### 共享工作区补验

整理报告时，另一会话正在实现员工状态、额度和交接，修改了共享投影、HTTP 接线及聊天工具。上述基线已按原指纹保留，没有覆盖其他会话代码；补验不将这些功能计作本批新增成果。

共享投影变更后，任务 200 项、团队及历史 21 项、系统 22 项再次通过，耗时分别为 5.975、4.183、31.054 秒。该轮类型检查因为并行开发的额度组件尚未落盘失败，完整状态如实保留在[补测记录](assets/2026-11-18-workspace-task-pipeline/shared-projection-pipeline/verification.json)，不把整轮记为通过。

组件补齐后，类型检查 1.746 秒、构建 17.734 秒均通过，见[补验构建](assets/2026-11-18-workspace-task-pipeline/shared-build-verified/verification.json)。HTTP、投影及员工多会话的 234 项兼容回归通过，1.793 秒，见[共享宿主回归](assets/2026-11-18-workspace-task-pipeline/shared-host-regression/verification.json)；集合与前述任务测试重叠。

原派单 GUI 随新构建再次通过，浅深色、窄窗口及清理均正常；测试和发布提交同为 `877792fd84a67fa2ac93327601c384450b1772c9`。见[补验结果](assets/2026-11-18-workspace-task-pipeline/gui-shared-verified/ui-smoke.json)、[窄窗口](assets/2026-11-18-workspace-task-pipeline/gui-shared-verified/task-dispatch-compact.png)及[清理记录](assets/2026-11-18-workspace-task-pipeline/gui-shared-verified/fixture-cleanup.json)。

最新全仓 `npm run verify` 在 20.572 秒内通过：88 个测试文件通过、1 个跳过，1,027 项测试通过、1 项在线测试默认跳过。见[最终补验](assets/2026-11-18-workspace-task-pipeline/shared-repository-final/verification.json)和[原始输出](assets/2026-11-18-workspace-task-pipeline/shared-repository-final/repository-validation.txt)。新增数量包含其他会话的测试，不能解释为本批另增 1,027 项。

补验期间架构清单随共享接线变化而过期，已复用快照命令刷新；另一会话新增的交接用例曾错误读取用户消息上的运行状态，该会话改为核对实际 assignment 后，最新全仓通过。[这次失败](assets/2026-11-18-workspace-task-pipeline/shared-repository-verified/repository-validation.txt)保留，不覆盖成成功。

共享工作区仍在并行开发，最终核对记录逐个列出基线与当前源码差异，不声称所有目录始终等于同一快照。原生宿主及本批 GUI 脚本保持一致；其他会话再次构建后的前端入口指纹变化也记录于[产物复核](assets/2026-11-18-workspace-task-pipeline/shared-artifact-check.json)，本报告图片只证明各自保存指纹对应的验收版本。

## 6. 怎么自己复核

需要 Mac arm64、Xcode、已安装的仓库依赖、固定 DSH 及 native sidecar。先构建 Debug 宿主与测试，随后明确指定该目录，避免其他会话的 Release 构建记录改变验收对象。证据目录每轮使用新的名称；下面命令仅操作隔离样例，不迁移日常库。

```sh
cd /Users/dragonfly/codeproject/Dravion
node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 scripts/verify-dsh-desktop.py --suite workspace-runs \
  --native-binary-dir /Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug \
  --evidence-dir /tmp/dravion-pipeline-recheck-20261119
python3 scripts/verify-dsh-desktop.py --suite workspace \
  --native-binary-dir /Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug \
  --legacy-host '/Users/dragonfly/codeproject/Dravion/apps/desktop-client/release/mac-arm64/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' \
  --evidence-dir /tmp/dravion-workspace-recheck-20261119
python3 scripts/verify-dsh-desktop.py --suite desktop-build \
  --evidence-dir /tmp/dravion-pipeline-build-recheck-20261119
python3 scripts/verify-dsh-desktop.py --suite repository \
  --evidence-dir /tmp/dravion-pipeline-repository-recheck-20261119
```

旧发布宿主只用于验证升级目录拒绝旧写入者；其固定 SHA-256 在工作区记录中。复核该用例需要保留对应旧包，缺少旧包不能宣称该项已执行。GUI 另需本机 Chrome，脚本始终清理本次启动的浏览器、服务和临时目录。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
DRAVION_DSH_DESKTOP_NATIVE_DIR=/Users/dragonfly/codeproject/Dravion/platforms/desktop/.build/out/Products/Debug \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-pipeline-gui-recheck-20261119 \
node --import tsx scripts/smoke-workspace-task-pipeline.ts
```

## 7. 参考

当前结果已同步回原方案，旧报告按原日期保留历史口径。R92 项目群迁移来自另一批工作，本批仅回归共享入口，不将它重新计为新增交付。

- [需求与并行工作树要求](../requirements.md)、[ADR-070](../decisions.md)
- [DSH 阶段完成记录](../milestones/DSH-local-first.md)、[十五域现状](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)
- [源码复用登记](../source-provenance.md)、[前批业务迁移报告](2026-11-16-dsh-workspace-migration.md)、[R92 项目群专项](2026-11-18-workspace-project-teams.md)
- [并行控制集成测试](../../apps/desktop-client/test/workspace-worktree-controls.integration.test.ts)、[真实文件撤销测试](../../apps/desktop-client/test/workspace-system.integration.test.ts)
- [GUI 验收脚本](../../apps/desktop-client/scripts/smoke-workspace-task-pipeline.ts)、[分组验证脚本](../../scripts/verify-dsh-desktop.py)、[证据核对脚本](../../scripts/audit-workspace-evidence.py)

本批留在 `desktop/scheduler-visuals`，没有提交或推送。共享工作区中的其他会话改动完整保留。
