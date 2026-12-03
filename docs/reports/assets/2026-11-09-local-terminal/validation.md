# 本机终端验证记录

日期为 2026-11-09，需求为 R79／ADR-056。本记录解释测试摘要的口径，并保留复核入口。

## 自动验证

根仓库命令为 `npm run verify`，09:59 轮次退出 0：边界、许可证、`tsc -b` 和 231 项测试通过；Vitest 报告 28 个文件、15.17 秒。完整临时日志为 `/tmp/dravion-terminal-verify.log`，可持久追溯的结果行在本目录 `test-results.txt`。

原生构建命令为 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests`，最新记录 `platforms/desktop/.build/local-terminal-build.log` 报告 `Build complete! (16.24秒)`。SwiftTerm 使用固定本地依赖，没有新增远程终端包解析。

原生全量命令为 `swift test --skip-build`，在 Python 进程组的 60 秒硬上限内执行。11:17 轮次总命令耗时 57.635 秒，退出 1；目标分别报告 22 项／0.011 秒、94 项／3.775 秒、585 项／43.821 秒、5 项／0.986 秒。完整日志为 `platforms/desktop/.build/local-terminal-full-tests.log`；三个已有条件跳过为 aDispatchedRunGoesThroughTheRealServer、liveListsAndIntegration、writesTheWorkbenchFixture。

终端六项全通过，其完整名称如下；具体耗时见同目录摘要。

- realPTYKeepsDirectoryAndEnvironmentAndHandlesUnicodePaths
- ctrlCResizeAndTabSwitchKeepTheInteractiveShell
- closingTerminatesForegroundAndBackgroundJobsWithoutTouchingOtherTabs
- exitStatusInvalidDirectoryAndFailedExecAreVisible
- nativeInputSupportsHistoryCompletionAndIMECommit
- ptyDoesNotInheritHostFilesOrBlockedTerminationSignals

全量六项失败分别是下列用例。两项本地 HTTP 请求报 NSURLErrorDomain -1001，四项调度用例等待 testing／reviewing 状态超时；失败没有被抹掉或放宽上限。

- realHTTPPagesContainMetadataAndNeverReadSkillBodies
- realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState
- schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks
- completeGoesThroughTestsBeforeTheGoalCompletes
- oneMessageResumesAPausedRun
- resumingDuringADrainingCallDropsThatCallsWriteback

复跑用 `swift test --skip-build --filter '<上述六个用例名以 | 连接>'`，同样由 60 秒进程组超时保护。第一次仅等待其他 SwiftPM 构建锁即达到上限，没有执行用例；构建锁释放后复跑退出 0，六项／五个 suite 在 0.327 秒内通过。完整日志为 `platforms/desktop/.build/local-terminal-timeout-recheck.log`。这说明它们独立可通过，不能证明全量时序问题已修复。

## 打包及来源

打包命令为 `python3 Scripts/bundle.py --configuration debug`，完整日志为 `platforms/desktop/.build/local-terminal-bundle-final.log`，退出 0。保留的签名包为 `platforms/desktop/release/local-terminal/Dravion.app`；版本、构建号、主程序 SHA-256、严格深度验签与资源清单见 `build-and-provenance.json`。

SwiftTerm 固定 v1.20.0／5d14406844143538cd8f8851d2d8a67c1fe443e5，原始清单共 65 个文件。逐个核对 SHA-256 后，仅 `Sources/SwiftTerm/Pty.swift` 和 `Sources/SwiftTerm/LocalProcess.swift` 与导入原文不同，符合 NOTICE 登记；本地 Package.swift 和固定版本标识属于新增适配文件。采用 CoreGraphics 渲染，Shaders.metal 以资源复制，不要求本机额外安装 Metal 编译工具。

## 真实窗口

验证应用标识为 `local.relay.terminal-check`，由本轮签名包复制、仅更换名称及标识后重新签名。使用 `--ui-test` 与独立 RELAY_DATA_DIR，连接指向无执行能力的测试命令，没有发送聊天消息。所有文件读写位于本轮测试目录。

浅色 1240×820 点窗口验证了右上角入口、输入框下方展开、原草稿保留、收起及跨页保留同一个 zsh PID、多标签独立环境和继承目录、Command+T、Command+W、Ctrl+C、高度调整。深色 1020×700 点窗口验证了 Control+反引号展开、真实中文文件读回与控件布局。证据为 `terminal-light.png`、`terminal-dark-narrow.png`、`native-interaction.json`。

两轮均用 Command+Q 正常退出，再由系统进程表确认验证应用及所属 shell 全部消失。没有关闭用户的日常 Dravion、Chrome 或其他应用。本轮没有启动浏览器调试会话。

## 改动复核

检查终端引擎、宿主生命周期、UI 接入和打包差异：进程保持在共享终端工作区中，面板收起只移除 AppKit 视图；退出回收不触及其他会话。OSC 52 使用默认拒绝行为，http／https／mailto 之外的链接不打开。原有只读执行日志保留，未增加 Agent 调度、网络控制或自动运行命令入口。

相关已跟踪文件的 `git diff --check` 退出 0。已有并行任务改动未被回退；完整构建日志、隔离数据和临时应用可能随 `.build` 清理，本目录中的截图与摘要是永久证据。
