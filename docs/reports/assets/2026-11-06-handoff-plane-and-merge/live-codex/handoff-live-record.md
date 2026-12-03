# Codex 两会话真实移交验证记录

日期：2026-11-07（Asia/Shanghai），下文时间均为 UTC。这一轮的真实验证没有做成：Dravion 通过 `codex app-server` 发出的每一次模型请求都被上游拒绝，所以执行中移交、第二个会话 `engineer~2` 接手、真实纸飞机三步都标为“未执行”。结构化版本见 [handoff-live-record.json](handoff-live-record.json)。

本项原属 Codex · 工程师，因为 Codex 员工本身返回 403，改由 claude·执行 单线程完成，范围和证据路径不变。DeepSeek 和 WorkBuddy 全程没有启动。

## 1. 报错原文

四次请求里有三次走的是 Dravion 的 Codex 连接，三次都返回同一条错误。app-server 本身正常启动并建好了会话，没有出现上一轮的 Operation not permitted，失败发生在会话的第一次模型请求上：

> unexpected status 403 Forbidden: {"error":{"message":"This account only allows Codex official clients","type":"forbidden_error"}}

上游随后回了 `response.failed`，模型名 `gpt-6-astra`。网关域名在证据里替换成了 `<codex-gateway>`，其余原文保留。

## 2. 每一步做了什么

前两步是连接往返，第三步是官方客户端对照，第四步才是给员工派真实任务。

| 步骤 | 时间 | 结果 | 会话 id |
| --- | --- | --- | --- |
| 1. `RelaySmoke client codex-cli` | 16:47:00–16:47:12 | 403，退出码 1 | `01a1b1c1-a776-7c81-aa96-b3e000949cad` |
| 2. 复跑一次排除偶发 | 16:47:25–16:47:36 | 403，退出码 1 | `01a1b1c2-06b3-7152-99c1-82748af53666` |
| 3. 对照：`codex exec` 只读一句话 | 16:47:36–16:48:02 | 回复 OK，退出码 0 | `01a1b1c2-336f-7e30-a7ed-76756b60c0bc` |
| 4. `RelaySmoke run codex-cli`，员工 `engineer` | 16:48:24 派发，16:48:36 暂停 | 403 后任务暂停，0 token，未写文件 | `01a1b1c2-efd5-7810-bfef-60dceb46b7f2` |

第 1 步之前还有一次误操作：provider 名写成了 `codex`，Smoke 在 16:46:52 直接报 `Unknown smoke mode or provider.`，没有启动任何进程。

第 3 步说明同一账号和网关本身可用，拒绝只针对 Dravion 的连接方式。Dravion 在握手时自报客户端名 `dravion`（`platforms/desktop/Sources/RelayCore/CodexConnector.swift:108`），而这个网关只放行官方客户端。把它改成冒充官方客户端，属于绕过服务方限制，也超出“不改网关配置”的范围，所以没有改。

## 3. 第 4 步的细节

这一步用的是真实的 `RelayScheduler` 和 `RelayProviders`，数据目录 `/private/tmp/dravion-handoff-codex-run.E3q9VY/data`，项目目录在同级的 `project/`。任务要求在 README.md 末尾追加一行。

- **运行：** runID `3E99A304-DC40-40AC-B8D7-30C9293A754C`，子任务 `direct-task`，调用 `FB85B78E-875E-4DB2-94CD-D6B316161A40`。
- **失败：** 16:48:25 调用开始，16:48:36 写入错误事件 `308CEFC6-7C53-480B-9DAA-6491DC95D8CE` 和暂停事件 `EF5F134C-6B09-454A-BBB8-55AACF9BD567`。
- **结果：** run 和子任务都停在 paused，README 没有变化，token 为 0。Smoke 等满 420 秒才退出，那是等终态超时，任务实际在 16:48:36 就停了。

子任务只在等待被拒请求的大约 11 秒里处于执行状态，这是按事件时间推断的。那段时间里没有模型在干活，也就不存在“执行中的工作”可以移交。

## 4. 没有执行的步骤

下面三步都没有执行，原因相同：第二个会话也走 app-server，会得到同样的 403。

- **执行中从界面移交：** 没有真实的 running 可以操作。Smoke 进程是这个数据目录唯一的写者，按单写者规则不能再开 GUI 打开同一目录。
- **执行中调用 `reassignTask(newSession: true)`：** `run` 入口没有在执行中调用它的钩子，按要求不为此改代码。上一轮调度器探针里的拒绝原文用的是合成状态，不计作这一轮的真实结果。
- **暂停后正常移交给 `engineer~2`：** 能写入 handoffFrom 事件，但第二个会话不可能真正接手执行，做了也证明不了验收要的东西。所以没有 handoffFrom 事件 id，没有 `engineer~2` 的 session id，也没有真实纸飞机截图。

`fixtures/` 和 `package/` 目录里的纸飞机图都是夹具，不属于这份记录。

## 5. 要完成这一项需要什么

只要 Dravion 的 Codex 连接能拿到模型回复，这一项就能重跑。可行的路有两条，都需要用户决定：一是给 Codex 员工换一个允许第三方客户端的账号或网关；二是改用别的员工（例如 Claude Code）做两会话接手。重跑命令见下一节。

## 6. 证据文件

- `handoff-live-record.json`：本文的结构化版本。
- `attempt1-client.log`、`attempt1-client-result.json`：第 1 步原始输出。
- `attempt2-client.log`、`attempt2-client-result.json`：第 2 步原始输出。
- `control-codex-exec.log`：第 3 步对照输出。
- `attempt3-run.log`、`attempt3-run-result.json`、`attempt3-run-events.jsonl`、`attempt3-run-state-excerpt.json`：第 4 步的输出、事件流和运行状态摘录。
- `checksums.txt`：以上文件的 SHA-256。

## 7. 复核命令

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
D=$(mktemp -d /private/tmp/dravion-handoff-codex.XXXXXX)
.build/debug/RelaySmoke client "$D" .sidecars codex-cli
R=$(mktemp -d /private/tmp/dravion-handoff-codex-run.XXXXXX)
.build/debug/RelaySmoke run "$R" .sidecars codex-cli
```

## 8. 没有动过的东西

`~/.codex` 的配置和凭据、网关配置、日常数据目录和真实任务都没有改，也没有改任何代码文件。所有运行都在新建的 `/private/tmp` 隔离目录里，没有提交、切分支或推送。
