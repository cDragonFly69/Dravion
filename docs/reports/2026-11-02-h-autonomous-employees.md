# H 自主员工：H0–H4 报告

日期：2026-11-02
范围：`docs/milestones/H-autonomous-employees.md` 的 H0–H4（R43–R47）
结论：H0–H4 的场景评测、启动对账、工具白名单、目标续跑、员工值班与倡议都已实现并通过自动测试，全量原生测试 206 项通过。

## 1. 一句话结论

调度器最容易被后续功能破坏的几条底线现在有测试兜着，应用重启后能自己救回一次中断的任务，员工可以按工具收窄权限。目标模式也能用了：员工每做完一步，控制器只在继续、等你、暂停、完成四个出口里选一个，自报完成必须再过实际测试、质检和复审。员工现在也能按心跳自己提出倡议，但只有批准或完全自主才会建任务。

## 2. 做完了什么

**四条跨模块规则有了可执行的名字。** 新增测试套件“Relay scenarios”，用真实的调度器、临时状态目录和现有假执行器跑完整流程。暂停后不再派新活、同一员工不并行、上游失败挡住下游、从失败处继续后下游解锁，四件事各有一个人能看懂的测试。代码在 `platforms/desktop/Tests/RelayCoreTests/ScenarioTests.swift`。

**重启后能救的中断任务会自动续上。** 启动时对上次退出留下的中断任务做一次对账。没有待回答问题、没有未确认的外部调用、项目不被占用、员工在岗且模型在时段内时，任务自动重试一次并排队执行。救不了的会转成暂停，暂停文案写明是次数到上限、等待回答、项目被占用还是员工不在岗。重试次数随状态文件持久化，同一项目只救创建时间较早的一个。

**迟到的执行结果不会覆盖新尝试。** 任务状态、事件和用量回写都带发起时的 epoch；恢复、自动恢复、从失败处继续和启动对账都会把 epoch 加一。旧执行再写时，存储层发现 epoch 不一致就丢弃，并留一条 status 说明。旧状态文件和旧事件没有这个字段，照常解码为 0。

**每名员工可以限定可用工具。** `RelayRole` 新增 `toolAllowlist`，空值保持原行为。Claude Code 与 WorkBuddy 命令行把职责默认工具和白名单取交集，同时用于 `--tools` 和 `--allowedTools`；只勾读工具时强制只读，交集为空拒绝派发。Codex、DeepSeek Harness、OpenCode 只有只读或可写档位：不含写工具时降为只读，含写工具时保持可写并在执行记录写明；WorkBuddy App 和豆包设置白名单会被拒绝。

**目标模式可以在新建任务时打开。** 目标挂在 run 上，记录原文、步数、上限、状态、上一出口和用户最近一次插话时间。控制器是纯函数，只有继续、等你、暂停、完成四个出口：第 0 步的 `<completed>` 不认，达到步数上限转等你，用户插话后不再合成续跑，自报完成只把任务送进实际测试、质检和复审。只有整条链路成功，目标才标记完成。代码在 `platforms/desktop/Sources/RelayCore/Goal/RelayGoal.swift` 和 `Scheduler.swift`。

**界面能看到目标走到了哪一步。** 任务会话标题下多一行“目标 · 第 N/M 步 · 状态 · 上一出口”；新建任务表单里多一个“目标模式”开关和步数上限，只在直接分配给一位员工时使用。样式沿用现有表单和状态行，没有新增配色。

**员工可以按心跳值班。** 员工设置里可以配置自主程度、KPI、心跳 RRULE 和每轮倡议上限。心跳复用原来的后台 tick，到点后用该员工的规划通道跑一轮只读思考，只产出倡议，不建任务、不改文件；每条倡议按自主档位和风险决定是否要你批准。

**倡议走审批再建任务。** 待批倡议出现在收件箱和“需要你确认”卡片里。批准后才调用调度器建任务，把 runID 写回倡议；run 结束后倡议自动转完成或失败。超过两小时没批自动转超时拒绝，不会自己开跑。完全自主的员工跳过审批，但仍走同一条“批准 → 建任务”路径。

## 3. 没做完什么

**没有用真实模型验证目标或心跳行为。** 单测里的执行器返回固定文本；真实模型会不会在第 0 步自报完成、会不会按续跑指令继续、会不会在值班时提出倡议，只能等真实任务验证。续跑指令目前是控制器里的固定文本，没有调用规划模型生成更贴合上下文的指令。心跳测试直接调用 `tick(now:)`，没有等真实 5 秒 ticker 跑满一个周期。

**没有在真实窗口点击目标模式、目标行或倡议审批按钮。** 截图只证明布局和文案；浅深色由离屏渲染生成，不证明按钮和开关的点击反应。

**没有真的结束进程再启动应用。** 启动对账用重新打开同一个状态目录来模拟重启，证明对账逻辑和持久化，不证明真实进程退出瞬间留下的半条调用。

**测试命令在当前 Agent 沙箱里不能原样跑。** 直接运行会在构建阶段报 `sandbox-exec: sandbox_apply: Operation not permitted`，原因是本会话运行时已经套了文件沙箱，SwiftPM 又试图再套一层。换成同样的脚本和同样的测试代码、只用一个临时 `swift` 包装追加 `--disable-sandbox` 后跑通。用户在普通终端里应当可以直接用原命令。

## 4. 证据

### 测试

全量原生测试 206 项、16 个套件、零失败，23.499 秒。H0 的“Relay scenarios”4 项、2.604 秒；H1 的“Relay startup reconciliation”9 项、1.314 秒；H2 的“Relay tool allowlist”11 项、0.059 秒；H3 的“Relay goal controller”9 项、2.112 秒；H4 的“Relay duty initiatives”8 项、0.750 秒。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  python3 Scripts/test.py
```

日志摘要：[h-final-test-summary.log](assets/2026-11-02-h-autonomous-employees/h-final-test-summary.log)；各期的历史摘要：[h0-test-summary.log](assets/2026-11-02-h-autonomous-employees/h0-test-summary.log)、[h1-test-summary.log](assets/2026-11-02-h-autonomous-employees/h1-test-summary.log)、[h2-test-summary.log](assets/2026-11-02-h-autonomous-employees/h2-test-summary.log)、[h3-test-summary.log](assets/2026-11-02-h-autonomous-employees/h3-test-summary.log)、[h4-test-summary.log](assets/2026-11-02-h-autonomous-employees/h4-test-summary.log)。原始日志随构建目录清理，结论行和用例时间已复制进以上摘要。

### 界面

员工设置页的工具权限，浅色：

![员工设置页工具权限，浅色](assets/2026-11-02-h-autonomous-employees/h2-light-employee-tools.png)

深色：

![员工设置页工具权限，深色](assets/2026-11-02-h-autonomous-employees/h2-dark-employee-tools.png)

浅色离屏渲染里勾选开关的圆点仍画在左侧，选中内容由同页“已选：Read、Glob、Grep”一行证明；深色里开关显示为开。

任务会话里的目标行，浅色：

![任务会话目标行，浅色](assets/2026-11-02-h-autonomous-employees/h3-light-goal-thread.png)

深色：

![任务会话目标行，深色](assets/2026-11-02-h-autonomous-employees/h3-dark-goal-thread.png)

新建任务里的目标模式开关，浅色：

![目标模式开关，浅色](assets/2026-11-02-h-autonomous-employees/h3-light-goal-composer.png)

深色：

![目标模式开关，深色](assets/2026-11-02-h-autonomous-employees/h3-dark-goal-composer.png)

截图由 `RelaySmoke ui-fixture` 生成隔离夹具，再用 `--ui-test --render-fixture` 离屏渲染。会话夹具把任务收口为已完成，所以目标行显示“第 1/8 步 · 已完成 · 上一出口：完成”；表单截图里目标模式默认关闭。

### 员工值班与倡议

值班设置，浅色：

![值班设置，浅色](assets/2026-11-02-h-autonomous-employees/h4-light-duty-settings.png)

深色：

![值班设置，深色](assets/2026-11-02-h-autonomous-employees/h4-dark-duty-settings.png)

收件箱里的倡议审批卡片，浅色：

![倡议审批，浅色](assets/2026-11-02-h-autonomous-employees/h4-light-initiative.png)

深色：

![倡议审批，深色](assets/2026-11-02-h-autonomous-employees/h4-dark-initiative.png)

值班设置用 760×2000 的长图，才能把工具权限下面的值班分组一起截到；倡议截图里同时有收件箱卡片和弹出的“需要你确认”浮层。

## 5. 怎么自己复核

在普通终端里跑全量测试：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  python3 Scripts/test.py
```

只跑 H 阶段这四组：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox --filter "ScenarioTests|ReconcileTests|ToolAllowlistTests|GoalTests|DutyTests"
```

截图用同一组夹具命令重新生成：

```sh
cd platforms/desktop
./.build/debug/RelaySmoke ui-fixture /tmp/h-fixture .sidecars fixture
RELAY_DATA_DIR=/tmp/h-fixture/data RELAY_RENDER_DIR=/tmp/h-shots \
  RELAY_RENDER_WORKBENCH=1 ./.build/debug/Relay --ui-test --render-fixture
```

## 6. 参考

- 阶段文档与原始证据：`docs/milestones/H-autonomous-employees.md` 的 H0、H1、H2、H3、H4 完成记录
- 呈现规范：`docs/reporting.md`
- 需求编号：R43、R44、R45、R46、R47
- 决策：ADR-040（EvoFlow 只做设计参考，不拷代码）
