# FredTalk 借鉴：执行器事实与模块生命周期缺口

日期：2026-11-14。先只读核对本仓源码、既有 T3 契约副本及已有报告，随后按主线程授权完成下述 MCP 目录修复。只修改两个 RelayCore 文件和一个原生测试文件；未修改配置、仓库文档、前端或其他模块。未运行 Swift 编译、测试、模型、浏览器或安装；测试由主线程统一运行，避免共享 .build 并发。Vorssaint 仅沿用已保存学习报告中的按需生命周期思路，本轮未取得或验证它的新源码。

## 结论

R95 已有真实工具撤权和调用取消。原缺口是：同一 MCP 会话里，插件停用或卸载后，重新 tools/list 仍返回已撤销工具的固定 schema。本次已在源码中补齐“工具目录与当前租约状态一致”，继续复用现有 generation、lease 和进程取消链；尚待主线程统一编译、运行回归测试，不能记作已验收。

T3 类能力事实也有明确展示缺口：RelayCore 已定义版本、传输、证据三态及调用身份，新壳没有对应的完整事实投影。它适合后续增加一个只读执行器详情面板；不能通过把上游能力布尔值统一改为 true 来解决，也不需要等待 DSH 架构迁移。

## 1. T3：事实已有，投影不完整

现有核心已经采用能力与证据分离，且保留请求身份与实际调用事实。问题主要在新壳的可核对展示，没有依据说整套身份机制需要重做。

| 核对点 | 当前事实与证据 |
| --- | --- |
| 能力契约 | [RelayExecutorCapabilitySnapshot](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Executor/RelayExecutorCapability.swift:192) 含 adapterVersion、executorVersion、transport、observedAt、expiresAt 与逐能力 evidence；state(of:) 将缺键、无引用的 verified 归为 unknown。 |
| 唯一能力表 | [RelayCapabilityProfiles.snapshot](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Executor/RelayCapabilityProfiles.swift:21) 按 kind / transport 生成能力快照，本身不启动进程或模型。version(of:) 优先连接缓存版本，其次解析旧 probeMessage。 |
| 配置身份 | [RelayEmployeeConfiguration](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Workforce/EmployeeWorkProfile.swift:38) 保存连接、提供方、请求模型、等级、传输、配置摘要与二进制指纹；版本来源明确为 cached。 |
| 二进制边界 | [executorBinaryFingerprint](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Executor/RelayExecutorBinaryIdentity.swift:149) 只对支持的 Codex / Claude 独立本地二进制提供身份；共享 Codex Desktop 返回 nil，不能用本地代理冒充远端进程身份。 |
| 调用事实 | [RelayCallRecord](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Connectors.swift:197) 保存 connectionID、请求 / 实际 transport、ccSwitchProviderID、请求 / 报告模型、sessionID、resumed、用量和能力快照引用；[Scheduler 调用前记录](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Scheduler.swift:2125) 写入能力快照 ID 与版本。 |
| 新壳投影缺口 | [DesktopAuthority.snapshot](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift:174) 向 employees 输出 role / profile / reasoning / skills；第 203 行是整机宿主能力。未输出每执行器的 RelayExecutorCapabilitySnapshot。[projectInstances](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/host/projection.ts:522) 只将 probeOK 变成 available / unavailable，附可选版本，随后给上游 InstanceInfo 一组固定 false 的功能标志。 |

这些 false 对应原 OpenMausBot 的具体接入接口，不能直接解释成“Dravion 员工完全没有图片、MCP、排队等能力”，更不能为了显示支持而置 true。应新增 Dravion 自己的只读事实投影，复用核心 capability 的三态、来源和原因。

同样要避免把 snapshot() 此刻生成的 observedAt 当作“刚刚运行检测”。代码表证据、历史连接探测、实际原生调用回执是三种来源。前端可展示“适配器已支持 / 明确不支持 / 尚无证据”“版本来自上次检测”，本轮无需读取凭据或探测真实模型。

可复用的一手参考是 [T3 provider-capability-system](/Users/dragonfly/codeproject/Dravion/third_party/t3-executor-contracts/upstream/docs/orchestration-v2/provider-capability-system.md:1)，尤其 capability-driven UI 与 typed capability results。此次没有建议复制其整套会话引擎。

## 2. 插件停用、卸载后的实际行为

当前七类本地插件是随宿主交付的声明适配器，安装包没有可执行 payload 或独立插件进程。按需产生的是每调用工具租约和短时工具进程；共享宿主、用户浏览器及独立自动化任务另有所有者。

| 层次 | 当前实现 |
| --- | --- |
| 安装状态 | [DesktopLocalPluginCatalog](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPluginCatalog.swift:120) 的 setEnabled / uninstall 先写数据库，再更新内存并 onChange；每次启停换 generation。关闭所有插件后重启不会重新默认启用。 |
| 真实工具撤权 | [DesktopLocalPlugins.init](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPlugins.swift:22) 收到变更后对所有活跃 lease 调 revoke，覆盖该插件工具名。[RelayLocalPluginLease.call](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/LocalPluginAccess.swift:33) 在调用前后检查 active / revoked；[revoke](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/LocalPluginAccess.swift:43) 取消对应 pending Task。 |
| 防止旧调用复活 | [DesktopLocalPluginSession.requireActive](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPlugins.swift:120) 再查 enabled、generation 与员工启用状态；停用后重新启用也不能复活旧 lease。 |
| 技能 / 自动化目录 | [capabilityFilter](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPlugins.swift:31) 冻结 generation 并复查启用；[Providers 的目录与详情读取](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Providers.swift:585) 将其同时用于 list 与 detail。 |
| 进行中的本地进程 | [Git 工具](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPluginTools.swift:101) 使用 RelayProcessRunner。[取消向进程传播](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/ProcessRunner.swift:153) 捕获 Task cancellation；[RelayCancellation](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/ProcessRunner.swift:62) 对自己持有的进程组 SIGTERM，仍存活时 1 秒后 SIGKILL。属于源码链路证据，本轮未实测 OS 进程回收。 |
| 浏览器 | [DesktopAuthority 插件回调](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/DesktopAuthority.swift:70) 调 revokeAgentAccess；[DesktopBrowser.revokeAgentAccess](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/DesktopBrowser.swift:115) 先清本地 lease 并换 generation，再异步 releaseRemote。失败保留清理错误。不是关闭用户手动浏览器的命令。 |
| 共享 MCP 生命周期 | [Providers.perform 中的 defer](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Providers.swift:577) 在原调用结束时 stop discovery；[RelayCapabilityDiscovery.stop](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift:101) 撤 token、close lease 并关闭 HTTP 服务。单个插件停用不应杀死承载其他工具的共享服务。 |
| 已启动自动化 | [automationCall](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/LocalPlugins.swift:222) 把脚本交给 DesktopAutomationBridge.submit，返回票据；[submit](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/AutomationBridge.swift:78) 持有独立 jobs。插件停用只撤其 MCP 能力，不自动取消已被宿主接收的脚本。shutdown 才走 [bridge.stop](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Sources/DravionDesktopHost/AutomationBridge.swift:102) 取消并等待 jobs。 |

因此，“插件工具不可再调用”已有实现；“停用一个插件后整个相关功能零后台资源”不能作为当前承诺。尤其自动化任务已经转交独立运行器，不属于原 MCP 请求的 pending Task。现有 [R95 交付边界](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-13-local-plugins.md:21) 也明确已启动脚本由原自动化页面管理。若用户以后要求停用插件同时终止这些脚本，应单独修改这项产品语义并按任务所有权设计取消，不能直接关整个共享 Bridge。

## 3. 可复用的 ModuleTrust 边界

ModuleTrust 解决内容身份与授权，不是进程管理器。[RelayModuleTrust.content / change](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Automation/RelayModuleTrust.swift:153) 从实际步骤计算权限、执行档位和指纹；能力增加或档位上升需重新授权，来源不由包自称。

脚本运行器在 [AutomationModules.run](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift:454) 的每个副作用步骤前调用 [revokedBeforeStep](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift:504)，复查脚本是否仍安装 / 启用、授权与新内容。[uninstall / update](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift:377) 不会立即终止正在执行的当前 shell 步骤；检查发生在下一步骤之前。不能把它写成所有运行中任务已即时停止。

本次修复继续使用这些现有权威：插件 Catalog 管安装与 generation，lease 管当前调用能力，ModuleTrust 管脚本内容授权，ProcessRunner 管自己启动的进程。未新增 enabled 表、授权路径或任务引擎。

## 4. 已实现：撤权后的 MCP 工具目录一致

修改前的源码使问题成立：schemas 是创建时固定数组；revoke() 只更新 revoked 并取消 pending，而 tools/list 每次直接拼入 localPlugins.schemas。因而同一会话停用 files 后，工具调用被拒绝，目录仍列出 files_read。

本次先补回归用例，保存“测试已补、生产代码未改”的快照，再修改生产代码。按主线程明确要求，子 agent 未启动编译或测试，因此这里是源码推导的失败依据，尚无实际红灯或绿灯运行结果。

| 实际修改 | 内容 |
| --- | --- |
| [LocalPluginAccess.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/LocalPluginAccess.swift:26) | 增加 availableSchemas，按租约 active / revoked 过滤；它与 requireActive 共用第 55 行的 allows 判断，未建立第二份权限状态。原 schemas、toolNames 保留，让缓存旧工具名的调用仍经过原 lease 并得到原撤权错误。 |
| [CapabilityDiscovery.swift](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift:120) | tools/list 改读 availableSchemas。仅这一行生产逻辑变动；tools/call 路由、start 时调用配置、token 与 HTTP 生命周期保留。 |
| [LocalPluginMCPTests.swift](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginMCPTests.swift:7) | 增加两项回归测试及一个 tools/list 结果读取 helper，保留原标准 SDK 和 pending cancellation 用例。 |

该实现只保证重新请求 tools/list 返回当前租约可用工具；当前 initialize 仍为 listChanged=false（第 111 行），不会主动通知客户端刷新缓存。插件重新启用不会恢复旧租约，新 acquire 才能恢复。共享 host / MCP 服务继续保留：停用单个模块只撤销它在各租约中的工具权限，并取消它对应的 pending 调用，其他模块的工具继续可用。已启动自动化任务的独立生命周期未变。

基线保存在 [manifest.json](/var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-module-lease-before-kklhp7f2/manifest.json)，同目录按仓库相对路径保存三份原文件及原始 SHA-256。先补的测试保存在 [LocalPluginMCPTests.regression-before-fix.swift](/var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-module-lease-before-kklhp7f2/LocalPluginMCPTests.regression-before-fix.swift)。这些都是临时研究证据，交付报告由主线程按项目规范整合。

相对本轮编辑前的完整三文件增量已保存为 [dravion-fredtalk-module-fix.patch](/tmp/dravion-fredtalk-module-fix.patch)，使用 a/、b/ 仓库相对路径。它用于审阅；共享工作区已含相同改动，不应再次应用，也未为运行红灯临时回滚共享源文件。

## 5. 回归入口与当前验证状态

本轮只完成基线 diff 静态审查，确认修改集中于上述三个文件；未执行任何 Swift 编译、测试或 OS 进程回收验证。三个目标文件在开始前均为 untracked，因此使用已保存原文件比较本次增量，不能只看普通 git diff。

新增测试在实际 discovery.handle 的 tools/list 响应上断言名称集合，工具执行和拒绝复用原 lease：

- [toolListFollowsPluginRevocationWithoutRevivingOldLeases](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginMCPTests.swift:7)：初始列出；停用后移除并拒绝旧调用；重新启用后旧租约仍失效；新租约恢复；卸载后两份旧列表均不再列出 files；期间 automation_list 仍可调用。修改前第 22 行会收到含 files 的原集合，与 remaining 不符。
- [closingLocalLeaseRemovesItsToolsFromSharedDiscovery](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginMCPTests.swift:46)：单独 close 本地 lease 后，共享 discovery 仍返回 list / describe，但移除 fixture 并拒绝其调用。修改前第 58 行会仍收到 fixture。

建议主线程统一运行原生测试入口，脚本会先构建，并对测试进程组施加 60 秒硬超时：

```sh
node /Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/test-native-unit.mjs
```

若主线程已完成最新测试构建，可定向运行下述命令；命令自身不设硬超时，须使用主线程现有的 60 秒进程组监督：

```sh
swift test \
  --package-path /Users/dragonfly/codeproject/Dravion/apps/desktop-client/native \
  --scratch-path /Users/dragonfly/codeproject/Dravion/platforms/desktop/.build \
  --disable-automatic-resolution \
  --skip-build \
  --filter 'LocalPluginMCPTests|LocalPluginCatalogTests'
```

相关既有入口包括 [LocalPluginCatalogTests](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginCatalogTests.swift:45)、[标准 MCP SDK 用例](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginMCPTests.swift:69)、[closeCancelsPendingLocalCallAndDiscardsLateSuccess](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/native/Tests/DesktopHostTests/LocalPluginMCPTests.swift:110)；核心包还有 [CapabilityDiscoveryTests](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Tests/RelayCoreTests/CapabilityDiscoveryTests.swift:1) 和 [ModuleTrustTests](/Users/dragonfly/codeproject/Dravion/platforms/desktop/Tests/RelayCoreTests/ModuleTrustTests.swift:1)。没有新增独立进程生命周期测试或改变 ModuleTrust。

## 6. 可单独排期的 T3 后续项

增加“执行器事实”只读详情：从 RelayCapabilityProfiles / RelayEmployeeConfiguration / 已记录 RelayCallRecord 投影连接身份、配置传输与实际传输、历史版本来源、会话恢复与取消 / MCP / 只读能力的三态和原因。复用 [native-snapshot.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/shared/native-snapshot.ts:24)、[projection.test.ts](/Users/dragonfly/codeproject/Dravion/apps/desktop-client/test/projection.test.ts:1) 和原生 ExecutorCapabilityTests / ExecutorBinaryIdentityTests。

它的关键验收是“不知道就显示未知、不把缓存当本轮实测、不把某客户端能力套给全部员工、旧记录缺字段仍可读”，无需启动模型。此项不与最小 MCP 修复捆绑，也不提前实现待确认的 DSH / BYOS 总体架构。
