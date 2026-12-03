# OpenManus 机制适配验证记录

本记录对应 R68／R78／R80 与 ADR-060。用户已确认实施三项机制，本轮交付本机原生应用和仓库中的工具网关实现，不部署服务端，不扩大 D／E／FE 的其他阶段状态。

## 实现与来源

RelayStepBrief 复用已有估算、裁剪和上下文去重，五字段最多 500 估算 tokens。合批目标引用整批原文，完整用户要求仍只在原正文出现一次；结束的员工回复不等同测试通过。Scheduler 与 WorkforceHost 的既有调用记录保留摘要估算和一次性纠偏消费，role／task／step 与 route／retry 来源隔离。

RelayWorkforceActivity 只观察完整结果，不新增派发。完整工具调用输入参与指纹，原生 ID 排除事件重放，Claude 的 tool_use 与 tool_result 关联；片段、轮询和未知结果不据此重放。不同完整结果、新计划与快照确认的文件变化清除重复；持久状态只保留有界哈希，不另存原始内容。

工具网关先匹配完整输出末尾的错误，再截断每项文本，保留 structuredContent 与各项证据。宿主保留元数据不接受上游伪造；参数、执行失败、权限、待用户处理和未知结果都不自动重试。已保存结果的回读不再次截断，不修改原先省略字数。

OpenManus 固定提交为 3309bf4e416fb1c74b008f3e86494439a31bad53，只参考 base.py 与 toolcall.py 的机制，未导入第三方代码或 Python runtime。最初 curl 获取失败后通过已配置搜索工具读取固定源码，来源见主登记。代码复用已有 RelayCore、网关、R80 smoke 和报告脚本。

本轮 [差异](implementation.diff) 仅含保存过起点副本的源码与需求／决策，避免把先前未提交改动算成本轮；CapabilityDiscoveryTests 的副本保存较晚，未覆盖其新增测试差异，须以 [当前源码摘要](source-sha256.json) 和对应测试源码为准。最终报告、完成记录与 H5 替代说明另见当前文档，摘要列在 [交付检查](delivery-check.json)。没有修改或登记已有的 OpenMausBot 研究目录。

最终文档核对还修正了实施计划与 H 阶段中的旧 H5 待实施状态：旧草案的默认关闭开关、两次重复及新增观察结构已被 ADR-060 替代，保留为历史设计，不列为本次通过断言；H0–H4 其他未验收项没有改变。

## 最终自动验证

原生先执行 swift build --build-tests，6.262 秒退出 0，见 [构建记录](native-build.json) 与 [输出](native-build.log)。随后按相关功能分为两组，保留原断言、各组原有并发和 60 秒进程组硬上限。

- [原生定向命令](native-targeted.json)：47 项／8 组，退出 0，进程 11.674 秒，测试运行 10.055 秒；[全部用例](native-targeted.log)。
- [原生回归命令](native-regression.json)：171 项／11 组，退出 0，进程 13.837 秒，测试运行 12.622 秒；[全部用例](native-regression.log)。
- [网关命令](gateway-tests.json)：27 项／2 文件，退出 0，进程 1.847 秒；[全部用例](gateway-tests.log)。
- [类型检查](typecheck.json)：退出 0，0.552 秒；[输出](typecheck.log)。
- [仓库单测](repository-tests.json)：248 项／29 文件，退出 0，进程 15.305 秒；[输出](repository-tests.log)。网关用例包含于此。
- [完整门禁](repository-verify.json)：退出 1，1.562 秒，边界检查通过，许可登记失败；[输出](repository-verify.log)。

步骤核心用例包括 threeConsecutiveCompleteResultsTriggerOnceAndNativeReplayDoesNotCount、streamingAndWaitingAreNotCompleteResults、changedInputsAndNewEvidenceResetTheStreak、differentCompleteResultsClearTheOtherStreakEvenWhenSeenEarlier，以及 clientCompletedMessagesPreserveTheFinalWithoutCountingItsProjection 的 Claude／WorkBuddy 参数用例。

集成用例 schedulerUsesExistingRetriesAndKeepsCurrentStepWhileBackgroundIsDeduplicated 验证原有三次重试只有第二次附纠偏且未知用量不记零；pauseResumeAndRestartAttachCorrectionAtMostOnceWithoutNewMessagesOrAuthority 验证两次暂停、宿主重启、同一原消息与权限；finishedAndUnknownTurnsNeverDispatchBecauseOfRepetition 验证终态和未知结果不新增调用；employeeAndRouteBranchesGetTheirOwnStateAndSummaryUsesActualReceipts 验证分支隔离和真实夹具回执。

网关新增覆盖长输出末尾错误、混合 content／structuredContent、上游伪造保留元数据、参数与权限区分，及超时／断线／取消后的未知回执幂等回读。长输出重放断言使用原结果完全相等并检查未调用上游，拒绝只核对一个成功标志。

## 失败尝试与边界

第一次原生回归在两个用例上出现三条断言失败，见 [原文](initial-regression-failures.log)。合批步骤目标裁剪后重复了前两条用户原文，已改为引用整批；另一个断言仍要求非 Codex 一律禁止转派，与此前 R80 的限定 route 规则不一致，改为验证直接处理、仅使用明确提供的 route，且无授权时 request.route 为 nil。没有回退已确认的授权模型。

合并全部相关组的一次运行在快照 git 输出读取处抛 NSFileHandleOperationException，Bad file descriptor，退出信号 6，见 [命令](combined-native-crash.json) 和 [栈](combined-native-crash.log)。最终分组全部通过，但没有定位或修复这项并发崩溃，也没有声称原生全量通过。

补充长结果回读断言时复现了省略字数从 10,000 变成 46 的错误，见 [失败原文](truncation-regression-failure.log)。原因是对已截断的审计结果再次调用 boundResult；回读改为保留原已界定结果，再做既有凭据过滤。最终网关、类型和仓库单测已在此修正后重跑。

完整 verify 的唯一当前错误是 third_party/openmausbot is not registered in docs/source-provenance.md。该目录本轮前已存在，修改时间 2026-11-10 13:48:40，被根 .gitignore 第 19 行忽略，但许可检查仍枚举它。它是 OpenMausBot，含 enterprise/LICENSE；[检查依据](license-blocker.json) 已保留，不将 OpenManus 的 MIT 登记充当其授权。

## 真实模型对照

运行命令为 RelaySmoke step-guidance-benchmark，新建隔离目录、Codex CLI、gpt-6-astra、max、cli。原始 [JSON](benchmark.json) 和 [输出](benchmark.log) 记录两个 sample；两组关闭合批，各两条消息、两次调用、两份真实用量、两份原生接收回执，答案均满足 paid 总额 65 与 pending IDs 为 B。

无步骤组输入估算 1,840、非缓存输入 34,267、缓存读 45,248、输出 1,639 tokens，用时 78.396 秒；有步骤组输入估算 2,306、非缓存输入 34,316、缓存读 61,783、输出 1,215 tokens，用时 69.058 秒。顺序固定、缓存条件不同，不推导总体节省或真实开发成本。

对照运行在本轮较早版本。随后修正了多消息合批摘要、不同结果清除重复计数及网关长结果回读；该对照关闭合批、使用单条消息且无重复循环，步骤输入路径未改变。本轮没有为追求更好数字反复调用模型，最终原生与网关验证另有完整结果。

## 发行包与原生窗口

python3 Scripts/bundle.py 默认 release，212.618 秒退出 0，版本 1.1.0／20261110162856。见 [打包记录](release-build.json)、[输出摘录](release-output.txt) 和 [发行签名](release-signature.txt)。主程序 SHA-256 为 75448fe0c5335163c75fe02924264b32560fff856f25dc9902a1b8419f20e459；[1,038 个登记输入](build-inputs.json) 在安装前无增、删或哈希变化，见 [预检](install-preflight.json)。

浅色与深色 QA 从该发行包复制，使用独立 bundle ID、移除 QA 小组件及 URL 注册后重签名。两份 QA 与发行包的 __TEXT,__text SHA-256 均为 9039ab9d0e3c1df28427b56ccffd4c742d3fb7687af302b04f20314d63b1f808；只据此证明该机器代码节一致，不把重签名副本当原始签名包。细节见 [候选包](candidate.json)。

浅色 1240×820、深色 1020×700，macOS 27.2／Xcode 27.2。使用 RelaySmoke ui-fixture 的合成数据、所有连接 /usr/bin/false，并显式启用 --ui-test、RELAY_UI_CONVERSATION_QUEUE 与 RELAY_UI_STEP_GUIDANCE。项目为独立临时 Git 仓库，data/ 在夹具 .gitignore 中；执行器只能等待本轮放行文件，不能调用真实模型。

最终 [九项界面检查](ui-checks.json) 全部通过。浅色原请求 attempts=3，调用纠偏依次 false、true、false；完整流程七次隔离调用。深色原请求 attempts=2，只有第二次附纠偏；完整流程六次隔离调用。两组均五项 assignment 完成、全部 idle、一个协作者、一个汇总，汇总使用原 threadID。每次放行前断言下一调用尚未启动，见 [浅色状态](light-execution-checks.json)、[深色状态](dark-execution-checks.json) 及 [浅色](light-executor.log)／[深色](dark-executor.log) 执行事件。

第一次浅色夹具没有初始化项目 Git 忽略规则，宿主数据也被快照视为文件变化，重复计数因此正确清除，第二次调用未附纠偏。该不适用验收保留在 initial-light-* 文件。改用新建临时 Git 项目并忽略 data/ 后重验；没有改产品的文件证据规则或伪造纠偏记录。

退出浅色 QA 后读取 AX 状态时，工具自动将 QA 以不带夹具参数的方式重开，随即关闭，并改用进程列表核验退出。正式消息、委派、任务、调用记录和状态摘要在前后保持一致，见 [重开核对](qa-relaunch-check.json)。未操作其正式消息或将该窗口的内容归档；最终截图与 AX 文件均来自标题为“Dravion · 界面验证”的隔离窗口。截图原始字节是 JPEG，未改像素，见 [格式记录](screenshot-format.json)。

## 安装、数据保持与清理

旧版 20261110145137／PID 201 经原生退出操作正常结束，新包在暂存位置验签后替换。回退包位于 /Users/dragonfly/Library/Application Support/DravionBackups/20261110-openmanus-step-guidance/Dravion.app。新版 /Applications/Dravion.app 已启动，PID 86032，安装主程序摘要与发行一致，[严格深度验签](installed-signature.txt) 通过；[安装记录](installation.json) 已归档。

内容基线取自旧进程退出后、替换前。前后 164 条消息、47 项委派、29 项任务及 23 份输入历史内容摘要一致，状态配置全部摘要一致；七位员工对象仅 memoryImport 字段摘要变化，没有把全部对象写成“完全不变”。见 [基线](before-replacement.json)、[安装后](after-install-data.json)、[比较](data-comparison.json)。归一化只排序对象 key 和 weekdays 集合，其余数组顺序保留。

正式窗口只核对启动、会话与输入控件，未发送测试消息，未保存正式截图或 AX 原文，见 [正式界面摘要](installed-ui-checks.json)。初始、最终浅色与深色 QA 均退出，正式新版继续运行；未启动调试浏览器，先前存在的 Chrome／代理没有操作，见 [清理记录](qa-cleanup.json)。

[recheck.py](recheck.py) 可复核隔离测试，[data_snapshot.py](data_snapshot.py) 只读生成数据计数与内容摘要；两者完成语法检查，后者已实际用于安装前后核验。完整构建日志和中间夹具位于本机临时目录 /var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-openmanus-20261110-trdford_，可随临时目录清理，不作为唯一证据。

本轮未提交、推送、切分支或新建工作树。分支为 desktop/scheduler-visuals；[证据校验表](evidence-sha256.json) 覆盖本目录交付文件。
