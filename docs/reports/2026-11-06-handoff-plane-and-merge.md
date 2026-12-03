# 任务移交纸飞机与群聊合并设计（第一期）

日期：2026-11-06，2026-11-07 补充第二轮
范围：R38 轨迹面板的移交纸飞机、R21 的真实移交验证、群聊与会话合并设计、测试与打包
结论：纸飞机和合并设计已经交付。第二轮补了纸飞机在“换人”“候选员工接手”两条路径上起点头像缺失的缺口，`Scripts/test.py` 默认运行退出 0，469 项中 467 项通过、2 项跳过、0 项失败，打包和签名校验通过。Codex 两个会话之间的真实接手仍然没有做成，原因是上游 403，详见第 4 节。

后续：2026-11-06 用户确认设计稿第 7 节推荐项，第二期 A 已实现，见 [群聊与会话合并（第二期 A）](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-06-session-merge.md)。

## 0. 第二轮（2026-11-07）做了什么

第二轮由 claude·执行 单线程完成全部四项。原计划里核对纸飞机、真实验证、测试打包三项归 Codex · 工程师，但 Codex 员工启动后上游返回 `403 This account only allows Codex official clients`，无法干活，所以改派给 claude·执行，范围、命令和证据路径（`codex/`、`live-codex/`）都没变。DeepSeek 和 WorkBuddy 全程没有启动。

- **纸飞机核对：** 七项里六项原样符合，第 6 项有缺口，已修并补 3 个用例。`swift test --disable-sandbox --filter Handoff` 是 19 项、4 个测试组，全部通过，退出码 0。
- **合并设计复核：** 设计文档新增第 9 节“与实现的差距”，列出三处缺口和 AGENTS.md 与代码的三处出入，作为第二期 A 收尾的输入。
- **Codex 两会话真实验证：** 未执行。四次尝试里三次走 Dravion 的 Codex 连接，都在第一次模型请求时被 403 拒绝；官方 `codex exec` 对照正常。
- **测试与打包：** `Scripts/test.py` 默认运行退出 0，没有用到沙箱开关。打包得到 1.1.0／`20261107005854`，签名校验退出 0，日常安装的应用没动。截图 10 张，全部是夹具。

## 1. 一句话结论

员工之间的真实移交现在会在轨迹面板和任务群状态条上飞一次纸飞机，历史不会重播，离屏夹具和打包后的浅深色截图都已留档。群聊与会话合并的设计文档和三栏静态设计稿也完成了，但真实 DeepSeek 的两个会话没有跑起来，`Scripts/test.py` 这条验收命令被当前沙箱挡在构建阶段，第一期还不能按“全部验收通过”结束。

第二轮之后，`Scripts/test.py` 这条验收命令本身已经跑通，纸飞机在三条移交路径上都能找到起点和终点头像。剩下没过的验收只有一项：两个真实会话之间的接手，DeepSeek 和 Codex 两次都卡在执行环境上，还没有一次真实运行。

## 2. 做完了什么

**第二轮：纸飞机起点头像的缺口。** 三条路径都正确写入 `handoffFrom`，判定层也只播一次；问题在画面上。换人后原员工从负责人里被替换，移出后还会从任务成员里删掉，状态条上就没有他的头像；轨迹图只保留有节点的车道，原员工没干过活就被移交时也没有车道。起点锚点缺失时按规则不发射，所以这两条路径以前飞不起来。

修法是新增纯函数 `RelayHandoffTrail.memberIDs(base:events:)`，先列负责人，再按移交顺序补上两端员工并去重。状态条和轨迹图共用它，判定规则和“锚点缺失不发射”都没放宽。手上没有未完成子任务的原员工在状态条显示“已交接 · 工作已交给 某某”。改动只在 `RelayHandoffTrail.swift`、`RelayTrajectory.swift`、`RelayTeamReport.swift` 和 `HandoffPlaneTrackerTests.swift` 四个文件，逐条结论和行号见 [plane-audit.md](assets/2026-11-06-handoff-plane-and-merge/codex/plane-audit.md)。

新增的 3 个用例里，`everyPathKeepsBothAvatarsOnStatusBarAndTrajectory` 用真实调度器跑了普通改派、改派给 `engineer~2`、换人、移出后候选员工接手四种情况。修复前的代码没有跑过这个用例，按代码推断会失败，但不算已复现。

**第二轮：合并设计与代码对齐。** 设计文档 `docs/design/2026-11-06-chat-session-merge.md` 顶部状态改为“部分实现”，新增第 9 节“与实现的差距”。三栏骨架、左栏三组、“群聊 / 过程”切换、数据不迁移和旧入口跳转都与设计一致，没对上的是下面三处：

- **旧群聊页功能没搬过来：** `WorkbenchShared.swift:25` 把 `.channels` 立刻转成 `.sessions`，于是新建常驻群、项目群筛选和删除、常驻群右栏、移交、归档在界面上都找不到了，数据本身没丢。
- **右栏轨迹回调是空闭包：** `WorkbenchSessions.swift:150-151`，点节点不会滚动对话，没做到 AGENTS.md 的 R38 定位规则。
- **成员卡点不动、成员没列全：** `members(of:)` 只按规划、执行、测试、复审几个固定 id 去 `run.roles` 查人，移交进来的人会漏掉；`:182` 也没传 `open` 回调。

AGENTS.md 与代码的三处出入只记在设计文档 9.5 节，`platforms/desktop/AGENTS.md` 这一轮没改。

**第二轮：测试与打包。** 见第 5 节，数字全部来自 `codex/` 下的原样输出。

**纸飞机效果。** 真实移交现在会在轨迹面板和任务群状态条上从原员工头像飞到新员工头像，带淡尾迹和落点光晕。判定只读 `RelayHandoffTrail` 从 `handoffFrom` 推导出的 transition，同一事件最多播放一次；历史不重播，减少动态效果、非活动窗口、锚点缺失或离屏时不发射，空闲时没有帧循环。绘制复用已登记的 Lancer Light UI 曲线和 `relayLightAnchor`，图标是 Phosphor `paper-plane-tilt`；落在 `platforms/desktop/Sources/RelayCore/Trajectory/RelayHandoffPlaneTracker.swift` 和 `platforms/desktop/Sources/Relay/RelayHandoffPlane.swift`。

**接入两个界面。** 轨迹面板在车道标题前加了 16pt 头像作为锚点，任务群把纸飞机层放在会话页整体上，锚点和视口仍取自状态条，避免 60pt 高的状态条裁掉弧线。两处共用同一个 `RelayHandoffPlaneLayer`，锚点统一为 `avatar:<roleID>`；没有改侧栏入口、页面宽度或布局。

**离屏证据。** 夹具任务里写入了一条真实的 `handoffFrom` 事件，历史打开时不播放；飞行中途、落点光晕、任务会话、任务群和车道头像都有浅深色图。所有夹具图都注明来源和固定帧，不冒充真实运行截图。

**群聊与会话合并设计。** 设计文档在 `docs/design/2026-11-06-chat-session-merge.md`，写清统一会话页三栏、任务群功能并入、只改视图和导航不迁移存储、旧入口跳转、侧栏前后对照和三个待确认决定点。真实侧栏、`RelayNav.primary` 和 `platforms/desktop/AGENTS.md` 的侧栏规则没有改动，设计稿只放在夹具和渲染器里。

**调度器探针。** 真实 DeepSeek 调用被 DSH 的沙箱错误挡住后，我用真实 `RelayScheduler` 补了一段不注册模型执行器的探针。running 子任务被拒绝，暂停后的同一子任务移交给 `deepseek-engineer~2` 并写入了 `handoffFrom` 事件。它是状态和事件链路的验证，不是两个 DeepSeek 会话的真实验证。

**测试与打包。** `Scripts/test.py` 退出 1，实际运行 0 项；补充的 `swift test --disable-sandbox` 退出 0，362 项中 360 项通过、2 项 skipped、0 项失败。打包在显式 SwiftPM 沙箱开关下成功，生成 1.1.0／`20261106111244`，严格签名校验通过；日常安装的应用没有覆盖。

为了让这条命令在当前沙箱里能跑，`Scripts/bundle.py` 增加了一个只在 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 时生效的开关，默认流程不变。

## 3. 没做完什么

**第二轮：Codex 两个会话的真实接手没有执行。** 执行中移交、`engineer~2` 接手、真实纸飞机三步都标为未执行，原因和报错原文见第 4 节。没有用夹具或调度器探针顶替。

**第二轮：“已交接”卡没有截图证据。** 打包截图用的夹具里，移交两端本来就是任务成员，任务也已结束，所以状态条显示“任务已结束”，新加的“已交接”卡没露出来。这张卡目前只有单元测试覆盖。

**第二轮：深色模式左栏对比度偏低。** 截图里左栏项目名和“归档全部已结束任务”在深色下难以看清。这不是本轮改动引起的，只记录，没修。

**第二轮：合并设计的三处缺口没有修。** 第 9 节的差距清单是第二期 A 收尾的输入，按任务要求第一期只写文档、不改代码。

**真实 DeepSeek 两个会话没有跑起来。** DSH 在 `prepareProfile` 阶段写 `~/.dsh/profiles/headless/cordis.yml` 时返回 EPERM，早于登录、会话建立和模型请求，因此没有真实的两个席位、sessionID、文件进度或窗口里的纸飞机。需要在允许 DSH 写 headless profile 的隔离执行环境里重跑；本轮没有绕过沙箱，也没有改用户配置。

**界面点击没有执行。** running 子任务在 `RelayTeamReport.swift` 的 `canReassign` 里本来就不显示改派菜单，AppleScript 也在点击前返回权限违例 `-10004`。没有真实窗口截图可以当作这次点击的证据。

**`Scripts/test.py` 本身没有跑起测试。** 失败在 `swift build --build-tests` 加载清单时，当前沙箱拒绝 SwiftPM 的 `sandbox-exec`，不是测试断言失败。要让这条命令本身通过，需要给 `test.py` 加同样的显式开关，或改到允许 SwiftPM 沙箱的会话里运行。补充运行的结果不能写成 `Scripts/test.py` 的结果。第二轮在默认环境下重跑，这次没被沙箱拦住，退出 0，见第 5 节。

**截至第一期，合并没有实现，第二期没有开始。** 设计稿只覆盖界面和导航方案，统一会话页、旧入口跳转、进行中子任务立即移交和定时移交当时都还没有写，真实导航和 AGENTS.md 侧栏规则也未改。2026-11-06 用户确认设计稿第 7 节推荐项后，第二期 A 已实现，见 [群聊与会话合并（第二期 A）](/Users/dragonfly/codeproject/Dravion/docs/reports/2026-11-06-session-merge.md)。

**WorkBuddy 时段键问题没有处理。** 只记录：已保存的 `workbuddy::@default` 时段绑定默认模型键，而员工实际使用 `deepseek-v4.1-flash`，精确键查找不会命中，实际采用无限制策略。本轮没有启动、检测或调用 WorkBuddy，也没有改这项配置。

## 4. Codex 两会话真实验证（第二轮）

这一项要验证的是：Codex 员工 `engineer` 执行中，把子任务移交给同一员工多开的第二个会话 `engineer~2`，看拒绝原文，再在暂停后正常移交，确认第二个会话真的接手并看到纸飞机。结果是一步也没能真实发生，因为 Dravion 的 Codex 连接发出的每次模型请求都被上游拒绝。

这次 `codex app-server` 正常启动并建好了会话，没有出现上一轮的 Operation not permitted。失败都在会话的第一次模型请求上，报错原文如下（网关域名在证据里替换成了 `<codex-gateway>`）：

> unexpected status 403 Forbidden: {"error":{"message":"This account only allows Codex official clients","type":"forbidden_error"}}

四次尝试的时间都是 2026-11-06 UTC：

| 步骤 | 时间 | 结果 |
| --- | --- | --- |
| 连接往返 `RelaySmoke client codex-cli` | 16:47:00–16:47:12 | 403，退出码 1 |
| 复跑一次排除偶发 | 16:47:25–16:47:36 | 403，退出码 1 |
| 对照：官方 `codex exec` | 16:47:36–16:48:02 | 回复 OK，退出码 0 |
| 真实派活 `RelaySmoke run codex-cli`，员工 `engineer` | 16:48:24 派发，16:48:36 暂停 | 403 后暂停，0 token，README 未改 |

真实派活用的是真实 `RelayScheduler`，数据目录 `/private/tmp/dravion-handoff-codex-run.E3q9VY/data`，runID `3E99A304-DC40-40AC-B8D7-30C9293A754C`，会话 `01a1b1c2-efd5-7810-bfef-60dceb46b7f2`。错误事件 `308CEFC6-7C53-480B-9DAA-6491DC95D8CE` 和暂停事件 `EF5F134C-6B09-454A-BBB8-55AACF9BD567` 都在 16:48:36 写入。子任务只在等被拒请求的约 11 秒里处于执行状态，期间没有模型在干活。

对照说明账号和网关本身可用，被拒的只是 Dravion 的接入方式。Dravion 握手时自报客户端名 `dravion`（`CodexConnector.swift:108`），这个网关只放行官方客户端。把名字改成冒充官方客户端等于绕过服务方限制，也违反“不改网关配置”，所以没有改。

因此下面三步都标为未执行，第二个会话走同一条连接，会得到同样的 403：

- **执行中从界面移交：** 没有真实的执行中状态可操作；Smoke 进程是这个数据目录唯一的写者，不能再开界面打开同一目录。
- **执行中调用 `reassignTask(newSession: true)`：** `run` 入口没有执行中调用它的钩子，按要求不为此改代码。上一轮调度器探针里的拒绝原文来自人工构造的状态，不计作这一轮的真实结果。
- **暂停后正常移交给 `engineer~2`：** 能写入事件，但第二个会话不可能真正接手，证明不了验收要的东西。所以没有 `handoffFrom` 事件 id，没有 `engineer~2` 的会话 id，也没有真实纸飞机截图。

完整记录见 [handoff-live-record.md](assets/2026-11-06-handoff-plane-and-merge/live-codex/handoff-live-record.md)。`~/.codex` 的配置和凭据、日常数据、真实任务和代码都没有动。

## 5. 证据

### 第二轮测试

默认的 `Scripts/test.py` 这次没被 SwiftPM 沙箱拦住，退出码 0，所以没有用 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 重跑，也没有开关运行的输出。终端只打印一行，明细日志在 `.build/` 里，已原样复制成 `test-log.txt`，下面的数字都从这份日志数出来。

- **默认运行：** 退出码 0，共 469 项，467 项通过、0 项失败、2 项跳过。分目标是 RelayCoreTests 398 项、RelaySessionTests 47 项、WorkBuddyBridgeTests 22 项、RelayBrowserTests 2 项；跳过的是 `aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture`。
- **开关运行：** 未运行，默认运行没被拦，不需要。
- **Handoff 过滤运行：** `swift test --disable-sandbox --filter Handoff` 退出码 0，19 项、4 个测试组全部通过。
- **未存档的补充运行：** 改轨迹图后另跑的轨迹、光线、会话相关测试 87 项（47＋40）通过，输出没有存档，只记在 plane-audit 里。
- **没跑的：** 仓库根目录的 `npm run verify` 不在本项范围，没有运行。

| 证据 | 内容 |
| --- | --- |
| [codex/test-output.txt](assets/2026-11-06-handoff-plane-and-merge/codex/test-output.txt) | `Scripts/test.py` 终端原样输出，退出码 0 |
| [codex/test-log.txt](assets/2026-11-06-handoff-plane-and-merge/codex/test-log.txt) | 明细日志的原样副本 |
| [codex/test-summary.md](assets/2026-11-06-handoff-plane-and-merge/codex/test-summary.md) | 分目标数量、跳过项和未运行项 |
| [codex/plane-tests.txt](assets/2026-11-06-handoff-plane-and-merge/codex/plane-tests.txt) | `--filter Handoff` 原样输出 |
| [codex/plane-audit.md](assets/2026-11-06-handoff-plane-and-merge/codex/plane-audit.md) | 纸飞机七项核对结论、缺口与修法 |

### 第二轮真实验证

四次尝试的原始输出、事件流和结构化记录都在 `live-codex/`，日志去敏只替换了网关域名、去掉了终端颜色码。

| 证据 | 内容 |
| --- | --- |
| [live-codex/handoff-live-record.md](assets/2026-11-06-handoff-plane-and-merge/live-codex/handoff-live-record.md) | 人可读记录 |
| [live-codex/handoff-live-record.json](assets/2026-11-06-handoff-plane-and-merge/live-codex/handoff-live-record.json) | 结构化记录 |
| [live-codex/attempt1-client.log](assets/2026-11-06-handoff-plane-and-merge/live-codex/attempt1-client.log)、[attempt2-client.log](assets/2026-11-06-handoff-plane-and-merge/live-codex/attempt2-client.log) | 两次连接往返的 403 原文 |
| [live-codex/control-codex-exec.log](assets/2026-11-06-handoff-plane-and-merge/live-codex/control-codex-exec.log) | 官方客户端对照 |
| [live-codex/attempt3-run.log](assets/2026-11-06-handoff-plane-and-merge/live-codex/attempt3-run.log)、[attempt3-run-events.jsonl](assets/2026-11-06-handoff-plane-and-merge/live-codex/attempt3-run-events.jsonl) | 真实派活的输出和事件流 |
| [live-codex/checksums.txt](assets/2026-11-06-handoff-plane-and-merge/live-codex/checksums.txt) | 以上文件的 SHA-256 |

### 第二轮打包与截图

`Scripts/bundle.py` 打包到 `platforms/desktop/release/Dravion.app`，版本 1.1.0，构建号 `20261107005854`。`codesign --verify --deep --strict` 报 valid on disk 并满足 Designated Requirement，退出码 0。`/Applications/Dravion.app` 打包前后都是 `20261106230704`，没有安装、替换或发布。

截图共 10 张，浅色深色各 5 张，全部是打包后应用在隔离数据目录里离屏渲染的夹具，没有真实运行的图。验收要的三组是任务会话 `*-session-handoff.png`、任务群状态条 `*-taskgroup.png`、纸飞机飞行中途 `*-plane-flight.png`（固定在 55% 那一帧）；另附落点光圈和单独轨迹面板。

![浅色任务会话（夹具）](assets/2026-11-06-handoff-plane-and-merge/codex/package/light-session-handoff.png)

![深色纸飞机飞行中途（夹具）](assets/2026-11-06-handoff-plane-and-merge/codex/package/dark-plane-flight.png)

| 证据 | 内容 |
| --- | --- |
| [codex/bundle-output.txt](assets/2026-11-06-handoff-plane-and-merge/codex/bundle-output.txt) | 打包原样输出 |
| [codex/package-verify.txt](assets/2026-11-06-handoff-plane-and-merge/codex/package-verify.txt) | 版本、构建号、签名校验和已安装应用构建号 |
| [codex/package/NOTES.md](assets/2026-11-06-handoff-plane-and-merge/codex/package/NOTES.md) | 10 张图逐张的性质、渲染命令和看图发现 |
| [codex/package/screenshots.json](assets/2026-11-06-handoff-plane-and-merge/codex/package/screenshots.json) | 截图清单 |
| [codex/checksums-test-package.txt](assets/2026-11-06-handoff-plane-and-merge/codex/checksums-test-package.txt) | 测试与打包证据的校验和 |

其余截图：[浅色任务群](assets/2026-11-06-handoff-plane-and-merge/codex/package/light-taskgroup.png)、[深色任务群](assets/2026-11-06-handoff-plane-and-merge/codex/package/dark-taskgroup.png)、[浅色飞行](assets/2026-11-06-handoff-plane-and-merge/codex/package/light-plane-flight.png)、[深色任务会话](assets/2026-11-06-handoff-plane-and-merge/codex/package/dark-session-handoff.png)。

### 第一轮测试

`Scripts/test.py` 的退出码是 1，实际运行 0 项测试，原因是 SwiftPM manifest 沙箱，不是用例失败。原始输出、构建日志和合并版本都在下面。补充的 `swift test --disable-sandbox` 退出 0，362 项中 360 项通过、2 项 skipped、0 项失败；skipped 是 `aDispatchedRunGoesThroughTheRealServer` 和 `writesTheWorkbenchFixture`。

| 证据 | 内容 |
| --- | --- |
| [test-output.txt](assets/2026-11-06-handoff-plane-and-merge/test-output.txt) | `Scripts/test.py` 的原样输出，退出码 1 |
| [test-build.log](assets/2026-11-06-handoff-plane-and-merge/test-build.log) | 脚本写入的构建日志，含 `sandbox-exec` 错误 |
| [test-output-combined.txt](assets/2026-11-06-handoff-plane-and-merge/test-output-combined.txt) | 原样输出与构建日志的合并版本 |
| [test-output-bypass.txt](assets/2026-11-06-handoff-plane-and-merge/test-output-bypass.txt) | 补充 `swift test --disable-sandbox` 的完整输出 |
| [test-result.json](assets/2026-11-06-handoff-plane-and-merge/test-result.json) | 退出码、通过、失败、跳过数量 |
| [test-summary.md](assets/2026-11-06-handoff-plane-and-merge/test-summary.md) | 人可读的测试摘要 |

### 第一轮真实移交

真实 DeepSeek 的错误、数据目录、预期席位、时间和未执行原因在 [handoff-live-record.md](assets/2026-11-06-handoff-plane-and-merge/live/handoff-live-record.md)。调度器探针的原始结果在 [scheduler-probe.json](assets/2026-11-06-handoff-plane-and-merge/live/scheduler-probe.json)，DSH 原始失败日志在 [deepseek-live-attempt.log](assets/2026-11-06-handoff-plane-and-merge/live/deepseek-live-attempt.log)，界面未执行的来源和自动化错误在 [ui-entry.json](assets/2026-11-06-handoff-plane-and-merge/live/ui-entry.json)，文件哈希在 [source-evidence.json](assets/2026-11-06-handoff-plane-and-merge/live/source-evidence.json) 和 [checksums.txt](assets/2026-11-06-handoff-plane-and-merge/live/checksums.txt)。

### 第一轮构建与截图

打包产物是 `platforms/desktop/release/Dravion.app`，版本 1.1.0，构建号 `20261106111244`，主程序 SHA-256 为 `d38940ca98659cbebd85019054a625086a206318a4d2a9647212554a90462a8d`。`codesign --verify --deep --strict` 通过；日常安装的 `/Applications/Dravion.app` 仍是 `20261105204010`，没有被覆盖。正常 `Scripts/bundle.py` 的输出在 [bundle-output-normal.txt](assets/2026-11-06-handoff-plane-and-merge/bundle-output-normal.txt)，成功运行在 [bundle-output.txt](assets/2026-11-06-handoff-plane-and-merge/bundle-output.txt)，版本与哈希在 [package-inventory.json](assets/2026-11-06-handoff-plane-and-merge/package-inventory.json)。

下面两张设计稿来自调试构建的离屏夹具；任务会话、任务群和纸飞机图来自打包后的应用。它们都不是真实运行窗口：

![浅色统一会话设计稿](assets/2026-11-06-handoff-plane-and-merge/design/light-session-merge.png)

![深色统一会话设计稿](assets/2026-11-06-handoff-plane-and-merge/design/dark-session-merge.png)

![任务会话与历史移交](assets/2026-11-06-handoff-plane-and-merge/package/light-session-thread.png)

![任务群状态条](assets/2026-11-06-handoff-plane-and-merge/package/light-taskgroup.png)

飞行中途和落点固定帧见 [light-plane-flight.png](assets/2026-11-06-handoff-plane-and-merge/package/light-plane-flight.png) 与 [light-plane-landing.png](assets/2026-11-06-handoff-plane-and-merge/package/light-plane-landing.png)。每张图的夹具性质和渲染命令见 [package/NOTES.md](assets/2026-11-06-handoff-plane-and-merge/package/NOTES.md) 与 [package/screenshots.json](assets/2026-11-06-handoff-plane-and-merge/package/screenshots.json)。

## 6. 第一轮时需要你决定的问题（已于 2026-11-06 确认）

下面五个问题是第一轮报告当时提的。用户已在 2026-11-06 确认设计稿第 7 节推荐项，第二期 A 已实现（ADR-044），这里原样保留作记录。

**合并方案是否按设计稿走。** 设计稿把私聊、常驻群、项目任务放进同一个左栏，中间是当前对话，右栏是轨迹和成员卡。另一种做法是只把任务群并入现有群聊页，不改私聊和员工页；前者入口更统一，后者改动更小。

**外层侧栏是否用“会话”替换“群聊”。** 推荐只替换这一项，保留“员工”负责工作、交付和设置，“项目”继续列出任务。也可以把“员工”一起并进会话页，入口更少，但员工的工作和设置需要新的落点。无论选哪种，确认后才会同步修改 `platforms/desktop/AGENTS.md`。

**项目任务是否还留在外层“项目”下。** 推荐保留项目文件夹和任务行，任务行直接打开统一会话页，同时在会话页左栏的“项目任务”组里也能找到。另一种做法是外层项目只保留文件夹，任务只在会话页里出现；这样侧栏更短，但从项目直接跳任务会多一步。

**打开会话页时默认选什么。** 推荐恢复上次选中的会话；没有记录时选第一个常驻群。另一种做法是每次打开都显示空白的选择页，由用户先点左栏；这样不会误入旧对话，但多一次点击。

**是否确认进入第二期。** 第二期包括按确认方案合并群聊与会话、进行中子任务立即移交、定时移交和对应的纸飞机特效。确认后才开始改真实导航和存储；不确认则第一期停在这里，现有页面保持原样。

## 7. 怎么自己复核

先看设计文档和截图，再按下面的命令复核代码与证据：

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --disable-sandbox --filter Handoff
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --disable-sandbox
```

第一条会跑纸飞机判定和已有移交轨迹，第二轮结果是 19 项全部通过。第二条是第一轮的补充全量运行，当时 360 项通过、2 项 skipped、0 项失败；第二轮之后用例数已经变了，以 `Scripts/test.py` 为准：

```sh
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

第二轮这条命令退出 0，469 项中 467 项通过、2 项跳过。如果在受限沙箱里被 SwiftPM 的 `sandbox-exec` 拦住，加 `DRAVION_SWIFTPM_DISABLE_SANDBOX=1` 再跑，并把两次结果分开记录。Codex 真实验证的重跑命令见 [live-codex/handoff-live-record.md](assets/2026-11-06-handoff-plane-and-merge/live-codex/handoff-live-record.md) 第 7 节，前提是 Codex 连接不再返回 403。

调度器探针可以单独重跑：

```sh
D=$(mktemp -d /tmp/dravion-handoff-probe.XXXXXX)
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift run --disable-sandbox RelaySmoke handoff-probe "$D" .sidecars none
cat "$D/handoff-probe.json"
```

真实 DeepSeek 复核需要先解决 DSH 写 profile 的权限，再按 [handoff-live-record.md](assets/2026-11-06-handoff-plane-and-merge/live/handoff-live-record.md) 的隔离步骤重跑。不要用夹具截图代替真实运行。

## 8. 参考

- 合并设计：`docs/design/2026-11-06-chat-session-merge.md`
- D 完成记录：`docs/milestones/D-desktop-client.md` 的 2026-11-06 条目
- E 完成记录：`docs/milestones/E-digital-workforce.md` 的 2026-11-06 条目
- 需求追溯：`docs/requirements.md` 的 D+ 与群聊合并设计两行
- 源码来源：`docs/source-provenance.md` 的 Lancer Light UI 与 Lancer GitTree 条目；本轮没有新增第三方源码
- 桌面规则：`platforms/desktop/AGENTS.md`；第二期 A 已同步侧栏规则，第二轮没有再改

## 9. 第二轮后需要你决定的事

第一期到这里停下，第二期的剩余工作都要等你确认后才开始。下面三件事互不依赖，可以分别回答。

**是否按差距清单开始第二期 A 收尾。** 清单在设计文档第 9 节：把新建常驻群、项目群筛选和删除、常驻群右栏、移交、归档搬进会话页，接上右栏轨迹的三个回调，成员卡补 `open` 回调并改为列出 `run.roles` 的全部成员。确认后由 Codex 实现，claude·执行 复审；不确认则这些功能继续在界面上找不到，但数据不受影响。AGENTS.md 9.5 节的三处出入是否同步也一并决定。

**是否接着做立即移交和定时移交。** 立即移交是在子任务执行中安全停下当前调用、保留文件修改、给接手人提示、写执行记录、界面确认一次；定时移交是到指定时间交给另一位员工或会话，任务结束则取消，两者都会触发纸飞机。这是第二期 B，改动调度器，现在 `canReassign` 对执行中的子任务一律拒绝。

**Codex 真实接手怎么补。** 一是给 Codex 员工换一个允许第三方客户端的账号或网关，按原计划重跑 `engineer~2` 接手；二是改用 Claude Code 等别的员工验证两会话接手，结论适用于调度器但不覆盖 Codex 连接。在这件事解决前，第二期 B 的真实验证也会卡在同一处。

另有两个小问题只记录：深色模式左栏对比度偏低，“已交接”卡还缺截图，可以并进第二期 A 收尾一起处理。

---

第一期停在这里，等待用户确认上面三件事。当前分支是 `desktop/scheduler-visuals`，没有提交、切分支或推送；日常安装的应用没有被覆盖。
