# 纸飞机实现核对记录（s1-p1-codex-plane-audit）

核对时间是 2026-11-07，执行者是 claude·执行。原定由 Codex · 工程师做，因为 Codex 上游返回 403（This account only allows Codex official clients），这一项改由 claude·执行单线程完成，范围和证据路径不变。行号以 `platforms/desktop/` 为根，按本次修改后的工作区计。

结论：七项里有六项原样符合要求，第 6、7 项在界面层有一个缺口。“换人”和“候选员工接手”之后，任务群状态条上没有原员工头像，轨迹图也可能没有原员工的车道。纸飞机按规则在锚点缺失时不发射，所以这两条路径在界面上飞不起来。缺口已修，补了 3 个用例，`--filter Handoff` 共 19 个用例全部通过，退出码 0。

## 逐条结论

**1. 判定只读 `handoffFrom`，不解析状态文字：符合。** `RelayHandoffTrail.transitions`（`Sources/RelayCore/Trajectory/RelayHandoffTrail.swift:21-31`）只读 `event.handoffFrom` 和 `event.roleID`。`RelayHandoffPlaneTracker`（`Sources/RelayCore/Trajectory/RelayHandoffPlaneTracker.swift:32-34`）只接受这份结构化轨迹。界面三处调用都传这份轨迹：`RelayTrajectoryPanel.swift:41`、`RelayTeamView.swift:168`。

**2. 历史未就绪时只建基线：符合。** tracker 在 `ready == false` 时清空基线并且不播放，第一次 `ready` 只记基线（`RelayHandoffPlaneTracker.swift:21-29`）。下面三处都是 `loadEvents(fullHistory: true)` 成功后才置 `historyReady = true`，失败时保持 false：

- `RelayTeamView.swift:112-120`（任务群）
- `RelayRunThread.swift:278-281`（会话线程）
- `WorkforceUI/WorkbenchSessions.swift:103-113`（统一会话页右栏）

**3. 同一 eventID 只播一次，自己交给自己、文字伪装不播：符合。** `seen` 是累积并集，事件离开投影再回来也不会重播（`RelayHandoffPlaneTracker.swift:25-28`）。`from == to`、空值、缺字段都在 `RelayHandoffTrail.swift:23-24` 过滤。界面层在 `RelayHandoffPlane.swift:110-121` 先记“已见”再判断能否播放，所以跳过的移交以后也不会补播。

**4. 绘制复用 R38 几何与 Phosphor 图标：符合。** 曲线用 `RelayLightGeometry.curve`（`RelayHandoffPlane.swift:219`），飞行进度用 `RelayLightGeometry.flight`（`:171`、`:191`），时长用 `flightSeconds`/`landingSeconds`。锚点经 `relayHandoffPlaneAnchor` 原样转到 `relayLightAnchor`（`:230-232`）。图标是 `DravionIcon(name: "paper-plane-tilt")`（`:83`、`:139`）。没有第二套曲线算法，`arc` 只挑 seed 变体。

**5. 减少动态效果、窗口不活动、锚点缺失时不发射，空闲时没有帧循环：符合。** 只有 `!emissions.isEmpty && !reduceMotion && scenePhase == .active` 时才建 `TimelineView`（`RelayHandoffPlane.swift:73`），否则没有帧循环。发射前再查一次这两个条件（`:113`）；条件变化时清空飞行中的动画（`:98-99`）。锚点缺失、尺寸为零或超出所属视口时 `endpoints` 返回 nil，不发射（`:153-163`）。窗口活动判定和 `RelayLightLayer` 一致（`RelayLightEffects.swift:27`、`:47`）。

**6. 改派、移交、候选员工接手三条路径各触发一次：判定层符合，界面层有缺口，已修。** 三条路径都写入 `handoffFrom`：改派在 `Sources/RelayCore/Scheduler.swift:668`、`:690`，换人和候选接手共用 `handOver`（`:820`）。tracker 用例 `reassignReplaceAndStandInEachEmitOnce`、`aSecondSeatHandoffFliesOnce`（`Tests/RelayCoreTests/HandoffPlaneTrackerTests.swift:119`、`:133`）证明各播一次、不重播。

缺口出在画面上能不能找到原员工头像：

- `handOver` 会把原员工从 `plannerID`/`executorIDs` 等职责字段替换掉（`Scheduler.swift:797-804`），`removeMember` 还会把他从 `executorIDs` 删掉，没有剩余子任务时再从 `run.roles` 删掉（`:734-735`）。
- 状态条原来只列职责字段里的人（旧 `RelayTeamReport.swift` 的 `members`）。所以换人或候选接手之后，原员工头像不在状态条上，起点锚点缺失，纸飞机不发射。
- 轨迹图只保留有节点的车道（`RelayTrajectory.swift:111-112`）。原员工如果还没产生过节点，例如任务暂停在开始前就移交了，他的车道会被滤掉，同样没有起点。

修法是在 RelayCore 加一个纯函数，两处界面共用，不改判定规则，也不放宽“锚点缺失不发射”：

- `RelayHandoffTrail.memberIDs(base:events:)`（`RelayHandoffTrail.swift:33-40`）：先列职责字段里的人，再按轨迹顺序补上每次移交的原员工和新员工，去重、去空。
- 状态条（`Sources/Relay/RelayTeamReport.swift:264-274`）改用这个函数。已经离开任务的人从员工列表找回头像。只因移交出现、手上没有未完成子任务的人显示“已交接 · 工作已交给 某某”（`:291-295`）。
- 轨迹图（`RelayTrajectory.swift:106-110`）把移交两端的车道一并保留。已移出的员工沿用原来的“已移除员工”标题。没有移交事件的任务，车道和以前完全一样。

**7. 统一会话页仍能收到播放：符合，且受第 6 项修复覆盖。** 会话页“群聊”模式直接嵌入 `RelayTaskGroupChat`（`WorkforceUI/WorkbenchSessions.swift:173`），状态条和纸飞机层都随它走，用它自己的 `historyReady`。右栏 `RelayTrajectoryPanel` 传入了 `events`、`historyReady`、`runID`（`:193-196`），面板内部挂了纸飞机层（`RelayTrajectoryPanel.swift:69-75`），层上有 `.id(runID)`，切换任务时基线会重置。“过程”模式传 `showsTrajectory: false`（`:175`），不会在线程里再叠一层。右栏轨迹回调是空闭包（`:195-196`），这一点在设计文档第 9 节作为第二期 A 的缺口登记。它影响的是点节点定位对话，不影响纸飞机。

## 新增用例

新增的 3 个用例都在 `Tests/RelayCoreTests/HandoffPlaneTrackerTests.swift`：

- `memberIDsAppendBothEndsAfterDutiesWithoutDuplicates`（`:167`）：职责字段在前、移交两端补在后，去重去空，自己交给自己不算。
- `everyPathKeepsBothAvatarsOnStatusBarAndTrajectory`（`:179`）：用真实 `RelayScheduler` 走改派、改派到第二个会话 `engineer~2`、换人、移出后候选员工接手四种情况。每种都检查状态条成员和轨迹车道同时含原员工与新员工，并确认移出路径确实把原员工从 `executorIDs` 删掉了。
- `trajectoryWithoutHandoffsKeepsOnlyUsedLanes`（`:210`）：没有移交时车道过滤规则不变。

按代码推断，修复前第二个用例的轨迹断言会失败，因为四个任务里原员工都没有节点。修复前的版本没有实际跑过这个用例，这里不把它写成“已复现”。

验收要求的覆盖面和用例对应如下：

| 要求 | 用例 |
| --- | --- |
| 只在真实移交时触发 | `proseSelfAndMissingEndpointsNeverFly`，以及 `HandoffTrailTests.readsOnlyTheStructuredFieldAndDeduplicates` |
| 历史不重播 | `historyIsABaselineAndNeverReplays`、`completingOlderHistoryAfterAPartialLoadNeverReplays` |
| 同一事件只播一次 | `eachEventFliesAtMostOnce`、`aSecondSeatHandoffFliesOnce` |
| 无效事件不触发 | `proseSelfAndMissingEndpointsNeverFly`、`HandoffTrailTests.rejectsMissingOrEqualEndpoints` |
| 三条路径各触发一次 | `reassignReplaceAndStandInEachEmitOnce`；界面锚点由 `everyPathKeepsBothAvatarsOnStatusBarAndTrajectory` 覆盖 |

## 测试结果

命令在 `platforms/desktop` 下运行：`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --disable-sandbox --filter Handoff`。原样输出见同目录的 `plane-tests.txt`，开始于 2026-11-07 00:42:13 +0800。

- 结果：`Test run with 19 tests in 4 suites passed`，退出码 0，没有失败或跳过的用例。
- 构建：`Build complete! (54.08秒)`。输出里的警告来自 `CheckpointStore.swift`、`WorkforceDatabase.swift` 等其他文件，和本次改动无关。
- 因为改了 `RelayTrajectory.build`，另外跑了 `--filter "Trajectory|Light|GroupStatus|Session"`：Swift Testing 47 个用例、XCTest 40 个用例全部通过，退出码 0。这次输出没有存档，只记在这里。

完整的 `Scripts/test.py` 不在这一项范围内，由 s1-p1-codex-test-package 运行。

## 改动范围

本项只改了四个文件，没有回退已有实现和其他未提交修改，没有提交、切分支或推送：

- `Sources/RelayCore/Trajectory/RelayHandoffTrail.swift`
- `Sources/RelayCore/Trajectory/RelayTrajectory.swift`
- `Sources/Relay/RelayTeamReport.swift`
- `Tests/RelayCoreTests/HandoffPlaneTrackerTests.swift`

状态条多出了“已交接”的员工卡，这是界面上可见的变化，需要在 s1-p1-codex-test-package 的浅色和深色截图里核对。
