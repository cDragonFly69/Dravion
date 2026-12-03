# C1 验证记录

日期为 2026-11-09。本轮比较对象是开始时的工作区文件副本，不是 HEAD；仓库此前已有大量未提交工作。最终独立构建期间 690 个源码和资源文件哈希一致，详见同目录 source-hashes.json。

## 原七项逐项结论

五项调度测试共享 MainActor。原先快照文件遍历及同步 Git 等待会占住该 actor，纯快照测试也不必要地在该 actor 上执行。原五项单独运行只需 2.186 秒全部通过，而本轮基线全量出现 9 条调度等待超时；异步捕获及移出纯 I/O 测试后，最终全量的调度等待超时为 0。

| 原用例 | 根因与本轮处理 | 最终全量结果 |
| --- | --- | --- |
| schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks | 同步快照占用共享 MainActor；改为串行后台捕获并异步等待 | 通过，3.249 秒 |
| authenticationPauseExplainsTheQueueAndStoppingItReleasesTheSuccessor | 相同共享调度阻塞；保留认证暂停与队列逻辑 | 通过，6.456 秒 |
| completeGoesThroughTestsBeforeTheGoalCompletes | 相同共享调度阻塞；保留测试后完成规则 | 通过，4.296 秒 |
| oneMessageResumesAPausedRun | 相同共享调度阻塞；保留消息恢复路径 | 通过，3.881 秒 |
| resumingDuringADrainingCallDropsThatCallsWriteback | 相同共享调度阻塞；保留失效调用回写保护 | 通过，4.161 秒 |
| realHTTPPagesContainMetadataAndNeverReadSkillBodies | 原请求超时尚未完成归因；本轮在监听器创建时被系统拒绝 | 失败，Network.NWError 1／Operation not permitted |
| realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState | 原请求超时尚未完成归因；本轮在监听器创建时被系统拒绝 | 失败，Network.NWError 1／Operation not permitted |

这张表不把两项 HTTP 失败声称为已修复。没有删除旧用例、修改其断言或放宽时限。对应六个测试文件与 Scripts/test.py 的前后 SHA-256 相同。

## 复现与最终命令

默认入口的首次尝试在构建阶段失败，原因是默认模块缓存不可写。结论行如下。

```text
error opening '/Users/dragonfly/.cache/clang/ModuleCache/Swift-18Y2CYADWFGX0.swiftmodule' for output: Operation not permitted
error: unable to load standard library for target 'arm64-apple-macosx14.0'
```

随后使用仓库已有的 SwiftPM sandbox 兼容选项与可写缓存，完整运行原入口。构建成功，测试退出 1，既记录基线，也记录第一次修改后的结果。

```sh
DRAVION_SWIFTPM_DISABLE_SANDBOX=1 \
CLANG_MODULE_CACHE_PATH=/private/tmp/dravion-native-suite-20261109/clang-cache \
SWIFTPM_MODULECACHE_OVERRIDE=/private/tmp/dravion-native-suite-20261109/module-cache \
python3 Scripts/test.py
```

最终补充取消回归后，共享构建目录被其他 SwiftPM 调用占用。一轮定向尝试因测试包签名无效退出，另一轮等待构建锁满 60 秒后由进程组包装器结束，均未作为测试通过证据。没有停止其他人的构建。

最终验证复制本机已有的 checkouts、repositories、artifacts 和 workspace-state 到独立 scratch 目录，仅修正该临时依赖缓存的路径。使用已锁定依赖、禁止自动依赖解析，没有下载新依赖。

```sh
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
CLANG_MODULE_CACHE_PATH=/private/tmp/dravion-native-suite-20261109/clang-cache \
SWIFTPM_MODULECACHE_OVERRIDE=/private/tmp/dravion-native-suite-20261109/module-cache \
swift build --build-tests --disable-sandbox --disable-automatic-resolution \
  --scratch-path /private/tmp/dravion-native-suite-20261109/isolated-build

swift test --skip-build --disable-sandbox --disable-automatic-resolution \
  --scratch-path /private/tmp/dravion-native-suite-20261109/isolated-build \
  --filter 'CallUsageAssociationTests|QueueTests|GoalTests|ReconcileTests|ReceiptBatchTests|ScenarioTests|WorkforceTests|SessionRecoveryTests|oneMessageResumesAPausedRun'

swift test --skip-build --disable-sandbox --disable-automatic-resolution \
  --scratch-path /private/tmp/dravion-native-suite-20261109/isolated-build
```

上述两次测试继承相同的 DEVELOPER_DIR 和模块缓存环境，分别由 Python Popen 的新进程组运行。每次 `wait(timeout=60)`，超时后只 SIGKILL 本次测试进程组。最后一条没有 filter、skip 或改动并发配置，包含全部原生测试目标；这是最终源码的完整运行，不冒充原入口退出 0。

## 结果摘要

下表中的项数沿用 Swift Testing 原始输出，包含它按现有条件登记的用例。构建时间不计入测试进程组的 60 秒上限。

| 运行 | 结果摘要 |
| --- | --- |
| 修改前全量 | 22 项通过；98 项／5 issues；核心 621 项／38 issues，52.778 秒；浏览器 6 项／6 issues |
| 原五项单独基线 | 5 项／5 suites 通过，2.186 秒 |
| 第一次修复后全量 | 核心 622 项／28 issues，31.635 秒；调度等待超时 0 条 |
| 最终独立构建 | 退出 0，83.99 秒 |
| 最终定向 | 83 项／9 suites 通过，7.743 秒；进程 13.980 秒，退出 0 |
| 最终全量 | 22 项通过；98 项／5 issues；核心 634 项／28 issues，31.030 秒；浏览器 6 项／6 issues；进程 36.814 秒，退出 1 |

最终全量仍有 39 条 issue：15 条直接报告 Operation not permitted，10 条媒体处理报告 nilError，7 条是发现能力夹具未能启动带来的断言／文件缺失，5 条屏幕、剪贴板与滚动视图问题，2 条 WebKit 图表渲染问题。没有调度等待超时。本轮期间仓库有其他源码变化，因此不同轮次登记项数不同；最终独立构建与运行期间哈希稳定。

新增两个回归在定向和全量中都通过。原始结论行为：

```text
snapshotCaptureLeavesMainActorResponsive() passed after 1.567 seconds.
shutdownDuringRecoveryDoesNotLeaveAQueuedRetry() passed after 0.374 seconds.
Test run with 83 tests in 9 suites passed after 7.743 seconds.
Test run with 634 tests in 64 suites failed after 31.030 seconds with 28 issues.
```

## OCR 独立诊断

媒体失败额外用一个不调用 Dravion 的[探针](vision-probe.swift)定位。探针按原测试生成 64×64 白色 JPEG，然后只执行同样的 VNRecognizeTextRequest，仍失败；这说明问题能在独立系统 OCR 调用中复现，未证明具体权限或系统服务的根因。

```text
Vision probe exit: 1
fixture JPEG written: 775 bytes
Vision OCR failed: Foundation._GenericObjCError.nilError; domain=Foundation._GenericObjCError; code=0
```

没有改成忽略 OCR 错误、模拟结果或跳过媒体测试。原生全量需要在系统能力可用的环境中继续验收。

## 证据保留与边界

源码前后指纹、未改动的原用例入口与最终命令退出码保存在同目录 source-hashes.json。此文件与本记录是永久证据。完整构建和测试输出位于 `/private/tmp/dravion-native-suite-20261109/`，可能随缓存清理，原始日志哈希已保存。

本轮只新增两个测试，未删测试、未放宽旧时限、未提交、未切分支、未推送、未部署。未启动 Chrome 或外部调试浏览器。所有本轮构建、测试与探针进程都已结束；C2／C3 的真实截图和后台宿主验收未执行。
