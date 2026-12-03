# 第一期隔离验证入口与分工

本文件交付 s1-p1-baseline 的验证前提。目录已创建；目前只执行无模型连接检测，没有创建真实子任务、没有运行移交实验。状态总表见 [validation-context.json](validation-context.json)。

## 当前阻塞与配置

DeepSeek CLI 检测成功，不代表账号能完成模型调用。WorkBuddy 的 snapshot 返回 E_ACCESSIBILITY_REQUIRED，当前会话的辅助功能与屏幕捕获预检均为 false。不能把空的 busy=false 当成 WorkBuddy 空闲，因为该响应 ok=false。没有打开测试应用、浏览器，也没有发送消息。

员工及连接仅从真实配置选择必要字段进行只读核对，没有实例化真实 RelayStore。DeepSeek 为 deepseek-official/deepseek-flash，工作日 09:00–18:00（Asia/Shanghai），候补 buddy-engineer。WorkBuddy 为 deepseek-v4.1-flash，连接 allowedModels 也只允许该模型；应用当前实际模型未能读取，不能擅自换模型。

默认自动换人启用、提前 10 分钟，订阅额度阈值 99%。这些是默认配置，不是测试运行快照；创建运行后必须核对 run.roles、run.connections 和调用记录。已有 workbuddy::@default 时段 18:00–08:00 不匹配当前显式模型键；policy(for:) 精确匹配，因此该角色实际采用默认不限制模型时段的策略。本轮不改这个配置差异。

## 独立路径与唯一写者

WorkBuddy 按文件夹名识别工作区，因此每个项目的末级目录名都不同。五个项目均在 /private/tmp/dravion-handoff-phase1-4c0c09bf 下，与 Dravion 及其 worktree 不重叠。每组名称不同的 handoff-p1-* 目录是文件工作区，data 是状态，工作区内的 evidence 是模型可写的证据暂存处；各组写入范围见清单。

| 场景 | 角色 | 项目目录 | 仓库证据目录 |
| --- | --- | --- | --- |
| DeepSeek 文件探针 | deepseek-engineer | /private/tmp/dravion-handoff-phase1-4c0c09bf/deepseek/handoff-p1-deepseek | deepseek/，由 Codex 核对后收集 |
| WorkBuddy 文件探针 | buddy-engineer | /private/tmp/dravion-handoff-phase1-4c0c09bf/workbuddy/handoff-p1-workbuddy | workbuddy/ |
| running 界面路径 | engineer | /private/tmp/dravion-handoff-phase1-4c0c09bf/ui/handoff-p1-ui | ui/ |
| running 调度器路径 | engineer | /private/tmp/dravion-handoff-phase1-4c0c09bf/api/handoff-p1-api | api/ |
| 18:00 工作时间 | engineer | /private/tmp/dravion-handoff-phase1-4c0c09bf/work-hours/handoff-p1-work-hours | work-hours/ |

DeepSeek Harness 只能写项目目录，不能直接写仓库 assets。后续 DeepSeek 角色应在自己的 project/evidence 生成记录，再由 Codex 脱敏并复制到本报告证据目录，不能靠额外授权参数绕过边界。WorkBuddy 只承担执行工作，且全局同一时刻只能有一个调用；现有 inUse 只覆盖单进程，所以多实例实验必须由 Codex 串行协调。

每组状态只分配一个写入进程。启动前在 data/scheduler-writer.lock 获取非阻塞独占 flock，并持有至该进程及其调用全部退出；拿不到锁立即报告，不删锁文件、不抢占。当前只做了目录预留，没有实验调度器在运行。不要让 GUI 与 Smoke 同时打开同一 data；RelayStore.init 会恢复并持久化状态，不是只读查看器。

下面是后续启动所用的最小锁包装示例，命令必须另行选择已核对的入口。它不是本次真实执行证据，也不会自动设置模型或创建状态。

```python
import fcntl
import pathlib
import subprocess

def run_owned(data_directory, command, environment):
    data = pathlib.Path(data_directory)
    data.mkdir(parents=True, exist_ok=True)
    with (data / "scheduler-writer.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        subprocess.run(command, env=environment, check=True)
```

## 本次已经执行的入口

下面的命令使用既有 RelaySmoke 与 RelayProviders，仅检测连接。重新执行时使用新的 preflight 子目录，避免打开其他实验正在使用的状态；实际命令、时间、退出码和错误原文见 [preflight.json](preflight.json)。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
.build/debug/RelaySmoke probe-client /private/tmp/dravion-handoff-phase1-4c0c09bf/preflight/deepseek-harness release/Dravion.app/Contents/Resources/sidecars deepseek-harness
.build/debug/RelaySmoke probe-client /private/tmp/dravion-handoff-phase1-4c0c09bf/preflight/workbuddy release/Dravion.app/Contents/Resources/sidecars workbuddy
```

真实 UI 实验应给独立应用进程设置 RELAY_DATA_DIR=/private/tmp/dravion-handoff-phase1-4c0c09bf/ui/data，由该进程的 RelayAppModel 持有 Store 与 Scheduler。当前截图权限未具备，本轮没有启动这个 GUI 入口；后续须先恢复权限并确认隔离启动条件，不能操作真实任务代替实验。

真实 API 实验必须由持有 api/data 的同一调度器进程调用 reassignTask(runID, taskID: taskID, roleID: "buddy-engineer", newSession: false)。既有 Smoke 暂无该命令；在 s1-p1-running-handoff 中可增加仅限 Smoke 的观察探针，不能从第二进程重开同一 Store，不能先改状态或放宽 guard。本轮没有交付这个待补 API 调用钩子，也不把它标为已实测。

## 文件探针输入与验收

本次为 DeepSeek 与 WorkBuddy 的项目准备相同的 input.csv，来源是 Codex 编写的合成数据。它不包含真实用户数据，不是模型产物。两位员工只能改各自项目；这两个独立探针之间尚未发生真实移交。

后续任务输入：读取 input.csv，先处理前两行数据，写 partial.json 与 progress.md；再完成全部五行，写 summary.json，并在 progress.md 记录各步骤实际 UTC 时间、已完成内容及剩余工作。summary.json 必须为 rows=5、total=19、byCategory={alpha:5,beta:11,gamma:3}。partial.json 必须为 rows=2、total=18、byCategory={alpha:7,beta:11}。数据中的负数和零都须正确处理。

WorkBuddy 的接手能力探针应由前一实际步骤产生可核验的 partial.json 与进度，再由 WorkBuddy 读取并补完；若使用 Codex 提供的初始进度，必须明确标注它是合成前置数据，不能称为 DeepSeek 交接成果。任务验收读取 JSON、核对输入文件 SHA-256 与所有输出，不能用 true 或员工自报代替。独立探针无需故意拖延。

用于后续 running 实验的输入应拆成有实际文件输出的多步任务，并给予观察时间。只有 run/tasks/callRecords 同时显示运行中、调用已发出且有持续事件或文件变更，才进行移交尝试。记录 runID、taskID、callID、sessionID、实际模型及时间；等待、排队、手写 running 都不算。记录尝试前后的负责人、文件哈希及进度，拒绝只能记成限制复现。

不要直接把现有 Smoke 的 run、client、workbuddy-send 当成此验收入口。run 的任务和 true 测试命令是固定的，client 是只读对话，workbuddy-send 构造的默认连接没有带上所选 allowedModels。文件探针须复用真实 RelayProviders 并携带经核对的角色与连接配置；调度实验须走真实 Scheduler。当前需要的最小探针范围已明确，后续角色不能私自改公共入口。

## 18:00 观察窗口

本次检测发生于 2026-11-04 21:44（Asia/Shanghai，星期三），当天 18:00 已过去。不能修改系统时间，也不能把几分钟后的对照实验当成 18:00 实测。建议下一工作日 2026-11-05 17:50 前开始真实调用，观察 17:50 提前窗口、18:00 及之后的新调用；这些时间仅为候选，尚未预约或执行。

按现有规则，员工下班不直接中断正在进行的调用；新调用在 invoke 中检查工作时间和候补，模型时段另外参与 callLimits。实际切换时刻必须由真实事件确定。若晚于 17:50 才开始，DeepSeek 可能尚未执行就被候补替换，应单列该结果。当前配置在晚上不能通过正常调度启动 DeepSeek；本轮没有更改其工作时间。

## 后续检查与收尾

本轮只检查基线、入口与权限。现有回归测试以及全量 npm run verify、DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py 留在 s1-p1-checks 执行，不能引用旧报告作为本期通过。test.py 会先构建，再对单元测试进程组施加 60 秒硬上限。

运行后仅关闭本次启动的隔离进程，保留目录与证据；不关闭用户日常 Dravion、WorkBuddy 或 Chrome。第一期汇总报告不得因本基线完成而标记验收通过，第二期仍须用户明确确认。
