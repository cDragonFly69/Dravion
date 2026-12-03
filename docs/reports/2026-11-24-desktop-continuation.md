# 桌面会话用量与压缩续接报告

2026-11-24 后续：新版本已经完成包内验收并安装，真实多智能体与更新源等限制仍在。[续接验收报告](2026-11-24-desktop-continuation-followup.md)记录了最新结果。

日期：2026-11-24  
范围：U 阶段，细化 R18／R29／R77／R78／R82／R96。

## 1. 一句话结论

本轮已接好会话用量展示、部分执行器的自动压缩配置，并完成新建和历史会话入口的隔离窗口验收。真实多子智能体验证超时，部分连接的实际压缩仍待确认；更新入口也需要真实发布源。候选包正在验收，本轮功能尚未安装。

## 2. 做完了什么

**查看 Token 用量。** 模型回复显示实际回执中的输入、输出和缓存用量，会话或项目任务显示按调用账本累计的总量；未上报、部分上报和失败调用不会伪装成零。用量穿过 DSH 回执、Workspace 投影与聊天视图，详情见[专项报告](2026-11-24-deepseek-token-usage.md)。

**调整自动压缩。** Claude 沿用原有百分比配置；Codex 增加独立配置，0 表示使用客户端默认值，其他有效值为 30–95。指定 Codex 阈值时保留模型输出空间；DSH 的压缩预算根据模型上下文窗口计算，避免上游固定预留值使小窗口无法运行。执行器能力表同步区分已接入配置的 CLI／App Server、本地 DSH 和尚未确认的共享 Codex 服务。压缩保留原生会话，不通过新建会话冒充压缩。

**管理会话和设置。** 总助手和员工聊天头部的新建及历史入口已在隔离窗口验证，切换会话保留各自消息和草稿。应用更新入口会显示真实版本，缺少更新源时说明不可检查；翻译 API、网络设置及消息悬浮操作沿用各自现有入口。详见[应用更新和 Bot 会话报告](2026-11-24-app-update-bot-sessions.md)。

**检查 WorkBuddy 模型来源。** WorkBuddy CLI 在隔离环境读取临时自定义模型配置，确实把所选模型发给本机合成接口；现有额度接入也有一次只读账号元数据记录。对已安装 CC Switch 的 REA 和 Craft 检查未能还原本机二进制源码，公开版本说明和本机字符串只用于印证配置交接，不作为完整行为证明。

## 3. 没做完什么

**多子智能体实测未完成。** 一次隔离的真实 Codex CLI 试验在 150 秒后超时，没有收到两个子线程的完成回执。该试验直接调用 CLI，并非完整的 Dravion 员工运行链；选中的员工没有显式模型，CLI 因而采用自己的默认模型，日志中“遵守模型时段”的字段只能说明匹配空模型的配置通过，不能证明实际默认模型的时段。复用脚本现已要求明确模型并检查该连接的所有模型时段。订阅账号路径仍保持原有限制：Codex 子智能体可以覆盖模型或推理等级，不能仅靠提示词保证用户设置的模型时段和权限；旧原生路径的同等约束也尚未证明。需要能强制继承策略的执行边界，再用真实员工链验证两个子线程结果。

**不是所有连接都已证明发生自动压缩。** WorkBuddy 的安装配置包含压缩阈值和压缩代理，但本次未观察到实际长会话压缩事件；其 App 和 Gateway 适配也没有可核验的压缩事件。Claude、Codex 的参数和 DSH 上游压缩流程有隔离测试，不代表所有连接、所有真实会话都已完成线上验收。需要对应连接提供可验证事件，或使用隔离长会话验证。

**发布源与真实服务验收缺失。** 没有已确认的 Dravion 更新清单地址，因此更新检查保持不可用；提供可信 HTTPS 清单后才能核验实际发布。DeepSeek 用量和 WorkBuddy 自定义模型使用合成回执验证，尚未发起真实付费模型请求；要核对线上回执，需要在有可用连接与额度的环境单独验收。

**首次草稿异常未定位。** 设置窗口第一次烟测在关闭设置后发现草稿前多一个空格；加入操作前后断言后，两次复验均通过，没有重现。失败日志已保留，不能据此断言原因已经修复；需要再次复现才能定位具体触发条件。

## 4. 证据

能力表修正后，仓库 `npm run verify` 在 60 秒上限内再次通过，142 个测试文件通过、3 个跳过，1,859 项通过、10 项跳过，见[整库记录](assets/2026-11-24-context-compaction/repository-verify-after-capability.json)。Codex／Claude 压缩及 DSH 配置专项共 36 项通过，见[专项记录](assets/2026-11-24-context-compaction/codex-claude-compaction-final.json)。桌面构建通过，见[构建记录](assets/2026-11-24-context-compaction/desktop-build-final.json)。

首个候选包完成构建和严格签名校验后，发现能力表仍沿用旧的压缩状态，因而主动停止后续包验收；该候选不作安装依据。[中止记录](assets/2026-11-24-context-compaction/desktop-candidate.json)和[清理记录](assets/2026-11-24-context-compaction/interrupted-candidate-cleanup.json)均保留，本次隔离窗口及调试进程已关闭。修正后的能力表及 Codex CLI／App Server 参数传递通过[原生专项测试](assets/2026-11-24-context-compaction/capability-swift-actual.log)，其中包含两个测试定义和六组参数。

DSH 上游合成测试实际触发了步骤间压缩；另一项隔离集成测试启动真实桌面系统宿主和 DSH，见[上游流程](assets/2026-11-24-context-compaction/dsh-upstream-compaction.json)与[桌面集成](assets/2026-11-24-context-compaction/dsh-desktop-integration.json)。原生配置测试 3 项、原生事件和工具测试 17 项通过，见[宿主配置](assets/2026-11-24-context-compaction/native-host-tests-xcode.log)与[事件测试](assets/2026-11-24-context-compaction/swift-core-actual.log)。

下面是使用合成调用回执的浏览器截图，显示会话累计与逐条用量；它不证明真实供应商接口已调用。浅深色和项目任务截图、零付费调用及清理结果见[专项报告](2026-11-24-deepseek-token-usage.md)。

![隔离环境中的会话 Token 用量](assets/2026-11-24-desktop-continuation/conversation-tokens.png)

隔离 Electron 的[会话入口](assets/2026-11-24-context-compaction/employee-conversations-final/result.json)和[设置入口](assets/2026-11-24-context-compaction/settings-consolidation-repeat/result.json)通过；[首次草稿异常](assets/2026-11-24-context-compaction/settings-consolidation-final.log)另行保留。窗口、调试端口和测试数据按各自清理记录关闭和移除。

研究记录包括[Codex 与 Claude 的 REA 摘要](assets/2026-11-24-context-compaction/native-study.json)、[Craft 静态扫描范围](assets/2026-11-24-context-compaction/craft-summary.json)、[多子智能体超时记录](assets/2026-11-24-context-compaction/live-codex-subagents.log)、[WorkBuddy 压缩审查](assets/2026-11-24-desktop-workflows/workbuddy-compaction-audit.json)和 [CC Switch 对照](assets/2026-11-24-desktop-workflows/ccswitch-static-findings.json)。静态分析无法代替运行时验证。

## 6. 怎么自己复核

先在仓库根目录安装项目依赖，并在 macOS 上准备项目既有的原生构建工具。以下前两项覆盖整库及压缩配置；窗口验证使用隔离临时数据并自动关闭测试进程。

```sh
npm run verify
cd apps/desktop-client
npx vitest run --config vitest.config.ts test/workspace-codex-agent.test.ts test/context-compaction.test.ts test/dsh-compaction-profile.test.ts test/workspace-claude-process.test.ts
cd ../..
DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --employee-conversations
DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --settings-consolidation
```

## 7. 参考

需求与完成记录见[需求细化](../requirements.md#desktop-continuation-20261124)及[桌面阶段记录](../milestones/U-universal-desktop.md#desktop-continuation-20261124)。侧栏与知识库位置、账号额度、翻译和网络的既有安装记录分别见[输入区与导航报告](2026-11-23-composer-model-controls.md)、[账号额度报告](2026-11-23-account-quota-monochrome.md)和[翻译与网络报告](2026-11-23-translation-network-composer.md)。

本次保留仓库原有未提交工作，未提交或推送。源码与用户数据均未因验证重置。
