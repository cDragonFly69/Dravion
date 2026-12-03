# Codex 原生工具接入验证记录

日期为 2026-11-09，时区 Asia/Shanghai。测试使用本地协议夹具，没有真实模型调用、用户配置修改或日常应用安装。下面保留实际通过、失败和待核验的区别。

## 已通过

本次变更已通过编译、连接器定向回归与根仓库验证。参数化用例按 Swift Testing 汇报的测试数量记，不另外累加参数展开数量。

| 命令／范围 | 退出码 | 输出结论 |
| --- | --- | --- |
| 首轮 `swift build --build-tests` | 0 | `Build complete! (11.25秒)` |
| 首轮 `swift test --skip-build --filter 'RelayCodexTests\|WorkforceProgressTests\|CodexCLITests'` | 0 | `Test run with 41 tests in 3 suites passed after 7.970 seconds.` |
| 最终当前源码 `swift build --build-tests` | 0 | `Build complete! (44.84秒)` |
| 最终当前源码上述 3 个 suite 定向复核 | 0 | `Test run with 41 tests in 3 suites passed after 7.431 seconds.` |
| `npm run verify` | 0 | 边界、许可、类型检查通过；`Test Files 28 passed (28)`；`Tests 231 passed (231)`；16.21 秒 |
| 首轮失败的 6 项定向复核 | 0 | `Test run with 6 tests in 5 suites passed after 0.357 seconds.` |
| 两轮失败用例合计 7 项定向复核 | 0 | `Test run with 7 tests in 6 suites passed after 0.343 seconds.` |

新增测试包含父线程新建／续接、协作工具开始与结束各 9 项消息、4 种活动、事件重复去重、外来线程／轮次过滤、子回复不能覆盖父回复、子任务结束后父连接断开仍失败。CLI 通过既有收集器验证；进度解释覆盖全部目标完成、仅部分完成、状态缺失、错误、中断和未知值。

首轮编译发现测试把 `[String: Any]` 传给 `Encodable` 编码器，不符合 Swift 类型约束；已改为测试局部的 `JSONSerialization` 后重新构建通过。生产逻辑没有为测试增加 fallback。

最终核对发现其他会话在同一连接器与进度文件中加入调用接收通知、工具结果解析提取和活动监测，均已保留，不列作本轮成果。随后针对当前源码重新构建并运行上述 41 项测试；`Sources`、`Tests` 下 642 个 Swift 文件的 SHA-256 在这次验证前后及最终复核时一致，验证期间没有源码变化。

## 原生全量未通过

对测试进程组保留 60 秒硬上限。两次全量均正常返回失败退出码 1，没有被硬超时杀掉；失败表现为已有调度等待或回环 HTTP 请求超时。单独复核通过不能证明全量稳定，当前未定位全量并发下的根因。

首轮总耗时 47.554 秒，四目标分别报告 22、85、554、5 项；核心目标 44.073 秒、6 个 issue。两项原有条件测试跳过：`aDispatchedRunGoesThroughTheRealServer`、`writesTheWorkbenchFixture`。

首轮失败用例为：

- `schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks`：等待 reviewing 超时。
- `realHTTPPagesContainMetadataAndNeverReadSkillBodies`：本地 HTTP 请求 -1001。
- `completeGoesThroughTestsBeforeTheGoalCompletes`：等待 executing 超时。
- `approvalCreatesARunAndWritesItsIDBack`：等待 reviewing 超时。
- `realHTTPDescriptionRechecksRevisionOwnershipAndEnabledState`：本地 HTTP 请求 -1001。
- `oneMessageResumesAPausedRun`：等待 testing 超时。

第二次全量总耗时 47.354 秒，核心目标 43.195 秒、6 个 issue；其他三个目标通过。失败清单中 `approvalCreatesARunAndWritesItsIDBack` 本次通过，改为 `resumingDuringADrainingCallDropsThatCallsWriteback` 等待 reviewing 超时，其余五项重复失败。未放宽等待时限、未跳过失败测试、未修改这些测试或调度／HTTP 实现。

两轮失败清单取并集后的 7 项随后一起定向复核，全部通过。它们并非本轮新增的用例，但没有在冻结基线中复现，不能据此断言是既有故障或已确定由环境引起。

## 本机官方程序核对

`codex-cli 0.167.0` 在 Dravion 使用的 `--disable apps --disable plugins` 参数下，仍报告 `multi_agent stable true`；`multi_agent_v2` 为 false。这里只证明功能开关状态，不证明当前账户能成功执行任意模型或子 agent。

协议由官方程序生成；字段、枚举与 `ItemCompletedNotification.json` 的 SHA-256 见 [protocol.json](protocol.json)。没有复制完整协议源码作为项目依赖，没有读取或保存凭据。

## 可复现命令与临时产物

原生构建和测试使用 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`。测试由 Python `Popen(start_new_session=True)` 运行，`wait(timeout=60)` 超时后对其进程组 SIGKILL 并回收；本次各轮均在上限内结束。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
cd /Users/dragonfly/codeproject/Dravion
npm run verify
```

完整构建／测试输出位于 `/private/tmp/dravion-codex-tools-20261109-*.log`，协议临时目录为 `/private/tmp/dravion-codex-tools-20261109-schema`，均会随系统临时目录清理。上述结论和失败用例已摘录到本文件，长期证据不依赖这些临时文件。

真实模型调用、共享桌面服务联调、原生子 agent 用量／取消传播和运行版 UI 均未验收。没有提交、切分支、推送或部署。
