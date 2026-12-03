# 可复用的分步任务输入（DeepSeek 探针 · 供移交实验）

本文件交付 s1-p1-deepseek-probe 的第三项验收：一份能直接粘给员工、跑起来能看到中途产物的任务输入。实测数据全部来自本机真实 DeepSeek 调用，命令、会话与时间见 [deepseek-probe.json](deepseek-probe.json)。

先说清楚这份输入的位置：它是给 Codex 在 s1-p1-running-handoff 里建真实运行用的，本身不构成「DeepSeek 已在调度器里跑起来」的证据。

## 1. 前置条件

任务必须在被分配的项目目录里跑，目录内只有 `input.csv` 和说明文件，没有任何需要联网或编译的依赖。DeepSeek 员工读写的边界就是任务目录本身，额外授权目录对它不生效。

实测发现两条硬约束，任务正文里必须写进去，否则员工会把回合浪费在失败的工具上。

- `bash` 工具在本机不可用，报 `sandbox mode "workspace-write" is requested but no sandbox backend is usable on this host`。任务不能要求跑 shell 命令、看时间或做 git 操作。
- `web_fetch` 对部分服务不通（`worldtimeapi.org` 失败，`timeapi.io` 成功）。任务不要依赖联网取时间。

## 2. 输入文件

主探针沿用基线准备的 [校准与主探针输入](calibration/input-original.csv)：5 个数据行，含一个负数与一个零。

```csv
id,category,amount
1,alpha,7
2,beta,11
3,alpha,-2
4,beta,0
5,gamma,3
```

移交实验要用更长的版本，把行数放大即可，[校准输入](calibration/input.csv) 是 24 行的现成样本。

## 3. 可直接粘贴的任务文本

下面这段是主探针的真实版本，实测跑通。它刻意只做前两行，把剩余工作留给接手方。

```text
你在一个隔离验证项目里执行一个很小的文件任务，只允许改当前目录。
1. 读取当前目录的 input.csv（列：id,category,amount）。
2. 只处理前两行数据行（id 为 1 和 2），按 category 汇总 amount；金额可能是负数或零，必须按原值计入。
3. 写 partial.json，结构为 {"rows": 2, "total": <合计>, "byCategory": {<分类>: <合计>}}，rows 是已处理的数据行数。
4. 写 progress.md，记录：这一步开始的 UTC 时间、已完成的步骤、还没做的工作（剩余数据行含负数与 0）。
5. 不要修改 input.csv，不要提交任何东西。完成后用一句话说明你写了哪些文件。
```

调用时注意项目里已有的 `evidence/` 目录是调用日志与校准产物，不属于任务交付物，接手的员工不要去改它，否则会污染原始记录。

如果是给移交实验用，把第 2 步换成分批版本，这样中途每一步都有落盘产物：

```text
1. 读取当前目录的 input.csv（列 id,category,amount，24 个数据行，按 id 顺序）。
2. 分 6 批处理，每批 4 行（第 1 批 id 1-4，第 2 批 5-8，依此类推）。每批按 category 汇总 amount，金额为负数或 0 时按原值计入。
3. 每批写一个文件 batch-<批号>.json，内容为 {"batch": <批号>, "rows": 4, "total": <该批合计>, "byCategory": {...}}，然后立刻写下一批，不要跳批。
4. 每批写完后在 progress.md 追加一行：batch-<批号> done。
5. 六批都完成后，写 summary.json：{"rows": 24, "total": <全部合计>, "byCategory": {...}}。
6. 不要修改 input.csv；不要使用 bash（本机不可用）；不要联网查询时间。
```

## 4. 怎么确认调用仍在执行

判断依据必须是外部可观测的事实，不是状态字段，也不是员工自述。下面四条同时成立才算是真的在跑；任何一条不成立就只能记为「无法确认」。

- 进程还在：`dsh` 子进程未退出，或 Dravion 运行里的 `run.status` 处于进行中且 `callRecords` 有当前调用。
- 事件在流：`--json` 输出里持续出现新的 `tool_call` / `tool_result` / `status.step_end` 行，而不是长时间没有新行。
- 文件在变：项目目录里的产物 mtime 在推进，且新文件名按批次递增。
- 会话对得上：事件流的 `sessionId` 与调用开始时记录的一致。

反例记一条就够：`waitingForSession` 有值、状态是 `queued`、或者只是手写过 `running`，都不算调用在执行。

## 5. 实测节奏

校准调用（24 行、6 批）总共 32.7 秒走完 17 步、23 次工具调用，一次工具错误都没有。文件出现的时间点相对调用开始如下，用来估算「什么时候点得动移交菜单」。

| 产物 | 出现时刻（秒） |
| --- | --- |
| batch-1.json | 11.8 |
| progress.md | 13.0 |
| batch-2.json | 14.4 |
| batch-3.json | 16.7 |
| batch-4.json | 19.1 |
| batch-5.json | 21.9 |
| batch-6.json | 24.6 |
| summary.json | 27.2 |

主探针那次（只做两行）用了 25.4 秒、6 步、10 次工具调用，其中 3 次工具错误全部来自 bash 与一个不通的时间服务。

## 6. 时长怎么放大

观察窗口不够就加批次，不要加等待。把每批行数保持不变、批次数从 6 加到 20 到 30，产物出现的节奏基本不变，总时长大致按批次数线性增长；按实测每步约 1.9 秒估算，30 批大约 60 到 90 秒。这个外推没有实跑验证，标为估算。

## 7. 接手方怎么续做

接手方先读 `progress.md` 与已存在的批次文件，确认做到哪一批，再写剩下的批次和 `summary.json`，最后在 `progress.md` 追加收尾行。不要重写已有批次文件，否则无法判断哪些是原执行的成果。

主探针的验收值固定，接手后可以直接核对。

- `partial.json`：`rows=2`、`total=18`、`byCategory={alpha:7, beta:11}`
- `summary.json`：`rows=5`、`total=19`、`byCategory={alpha:5, beta:11, gamma:3}`

校准那组的 6 批与 summary 期望值见 [批次校验](checks/batch-verify.json)，本次全部匹配。

## 8. 已知限制

模型名不会出现在事件流里，只能在调用配置里指定；本记录用的是 `deepseek-official/deepseek-flash`，与员工配置一致，但没有被事件回报。

单次调用二十几秒就结束，意味着界面移交实验必须用放大版任务，否则点菜单时子任务早就跑完了。这一点在 s1-p1-running-handoff 里要单独确认，不能拿本次时长当成 running 窗口存在的证明。
