# Codex 示例角色验证记录

日期：2026-11-09。当前分支为 desktop/scheduler-visuals，没有提交或切换分支。工作区此前已有大量改动；本轮以文件级基线核对增量，不将整仓差异认作本次成果。

## 构建与定向验证

`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests` 首次退出 0，18.49 秒。首次定向失败 41 个 issue，均由旧测试包内缺少新 CodexAgents 资源引起。产出的顶层资源 bundle 已有六个文件，但 XCTest 内的资源副本还是旧版。

仅移除 `.build/out/Products/Debug/` 下四个生成的 XCTest 包中的 `RelayNative_RelayCore.bundle`，再由 SwiftPM 重建；没有手工填入假资源或更改生产路径。重建退出 0，0.54 秒，四个测试包资源更新。默认全量再次自动构建也通过。

定向命令为 `swift test --skip-build --filter 'CodexCLITests|RelayCodexTests|ProcessIsolationTests|WorkforceProgressTests|BrowserTests'`，由 Python 进程组包装器施加 60 秒硬上限。退出 0：核心 57 项／5 suites、6.637 秒；当前工具链另执行浏览器目标 5 项／2 suites、0.859 秒，全部通过。

关键用例包括 nativeToolsAreEnabledWithoutReenablingUnrelatedMCP（新建／续接 × 可写／只读）、nativeToolConfigurationSurvivesThreadCreationAndResume、roleResourcesCannotOverrideParentConfiguration、missingRoleResourcesFailBeforeARequestCanRun、explicitShareCreatesAnIsolatedReadOnlyLeaseAndKeepsTheBusyPage 和 readOnlyAndAllowlistedEmployeesCannotGainActions。源码、配置和资源在验证期间 582 个文件校验和一致。

## 仓库级与默认全量

根目录 `npm run verify` 退出 0，边界、许可、类型检查和 28 文件／231 项测试通过，测试 14.90 秒。摘要见同目录 test-summary.txt。

桌面默认 `python3 Scripts/test.py` 退出 1，未突破其 60 秒单测硬上限。核心 570 项／57 suites、43.054 秒，7 个 issue；其他三个目标分别 22、85、5 项通过。失败如下，根因未定位，不归咎于未经验证的外部因素。

| 用例 | 失败 |
| --- | --- |
| realHTTPPagesContainMetadataAndNeverReadSkillBodies | 本地 HTTP 请求超时 |
| schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks | 调度等待超时 |
| authenticationPauseExplainsTheQueueAndStoppingItReleasesTheSuccessor | 调度等待超时 |
| realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState | 本地 HTTP 请求超时 |
| completeGoesThroughTestsBeforeTheGoalCompletes | 调度等待超时 |
| oneMessageResumesAPausedRun | 调度等待超时 |
| resumingDuringADrainingCallDropsThatCallsWriteback | 调度等待超时 |

## 官方运行时核对

已打开官方 Subagents 原文，读取固定版本 rust-v0.167.0 的配置 schema、角色加载器、角色权限应用和工具注册源码。六份 TOML 经 Python tomllib 解析，名称与文件名一致，只含 name、description、developer_instructions；哈希保存在 role-config.json。

两套本机官方程序 0.167.0 与 0.166.0-alpha.6 均用六个 `-c agents.dravion_<职责>={ config_file = <资源绝对路径> }` 参数执行 `app-server --print-startup-config`，退出 0、无错误输出。此项证明配置预检接受注册，不证明实际子 agent 已运行。

曾额外尝试 `--strict-config`，被用户已有配置中的 `disable_response_storage` 字段拒绝；未修改用户配置，改按生产相同的非 strict 入口核对。`debug prompt-input` 不包含工具列表，没有把它当作角色被模型看见的证明。

## 真实 CLI 验收

调用使用生产 RelayProviders，版本 0.166.0-alpha.6、gpt-6-astra／low、全新临时目录，明确要求 agent_type 为 dravion_pr_explorer。新验收逻辑必须从官方 thread/read 中核对真实子线程 agentRole，不允许用提示词提及角色或默认子 agent 代替。

本轮失败：云端持续返回账号并发超限，中间出现一次 network error: error decoding response body。420.016 秒到达验收上限，退出 1、子结果未验证、MCP 读取 0 次；生产正常调用的时长规则未改。失败证据保存在 native-role-result.json。

CLI、App Server 的配置传递均有无模型测试，但真实 App Server、六个角色逐个执行、角色读取内置浏览器和实际抖音链接均未通过本轮端到端验收。没有虚构成功，没有更换模型、账号或关闭用户其他调用以规避并发限制。

## 日志与文件

可审阅的长期证据为本目录内的 JSON 与 test-summary.txt。详细临时日志为 `/private/tmp/dravion-codex-roles-build.log`、`/private/tmp/dravion-codex-roles-targeted-v2.log`、`/private/tmp/dravion-codex-roles-verify.log`、`/private/tmp/dravion-codex-roles-cli.log`；默认全量日志位于桌面 `.build/native-tests.log`，均可能随缓存清理，不作为唯一证据。

只保存本轮源码校验和、角色字段、测试结论和脱敏失败原因；没有复制用户会话正文、配置、凭据或知识库内容。浏览器回归使用临时页面，测试结束关闭其页面和服务；本轮没有操作用户的日常浏览器。
