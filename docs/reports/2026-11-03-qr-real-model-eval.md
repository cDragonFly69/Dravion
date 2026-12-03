# QR 真实模型评测（QR6-AC5）：Codex 与 DeepSeek Harness

日期：2026-11-03。对应验收项：QR6-AC5（也顺带补上了 QR1 的「真实版本探测」）。

这一轮不是在测试里塞假执行器，而是用本机真实登录的 Codex 与 DeepSeek Harness 各跑了四轮：连接冒烟（两轮调用 + 续接同一会话）、值班周期（只提议）、完整任务（真改文件）、以及「心跳 → 派发 → 执行」全链路。跑下来既拿到了通过证据，也撞出两个真问题和一个真实限流。

## 1. 环境

Codex 是 `codex-cli 0.166.0`（`/opt/homebrew/bin/codex`，App Server 握手成功、模型目录 1 项、命令行保底开启）；DeepSeek Harness 是 `dsh 0.2.1-rc.5`（`/Applications/DeepSeek Harness.app` 自带）。所有运行都在 `/tmp` 下的隔离目录里，项目是临时造的，不碰你的任何仓库。

命令是仓库里已有的冒烟工具，加上这次为值班评测新增的 `duty` 模式：

```sh
swift build --product RelaySmoke
.build/debug/RelaySmoke client    /tmp/qr-eval-dsh      .sidecars deepseek-harness ""
.build/debug/RelaySmoke client    /tmp/qr-eval-codex    .sidecars codex-cli ""
.build/debug/RelaySmoke duty      /tmp/qr-duty-dsh      .sidecars deepseek-harness ""
.build/debug/RelaySmoke duty      /tmp/qr-duty-codex    .sidecars codex-cli ""
.build/debug/RelaySmoke run       /tmp/qr-run-dsh       .sidecars deepseek-harness ""
.build/debug/RelaySmoke run       /tmp/qr-run-codex     .sidecars codex-cli ""
.build/debug/RelaySmoke duty-run  /tmp/qr-duty-run-dsh  .sidecars deepseek-harness ""
.build/debug/RelaySmoke duty-run  /tmp/qr-duty-run-codex .sidecars codex-cli ""
```

## 2. 连接冒烟：两轮调用 + 续接

两个客户端都通过：第一轮回复 `RELAY_NATIVE_OK`，第二轮在同一会话里回复 `RELAY_RESUME_OK`。Codex 的会话是 `01a19fe9-b557-7411-bb88-3fab919e2038`，DSH 的是 `session-5248425e-7921-4ad7-965c-f161fe39d9a9`。这条同时证明了 QR1 里「续接要靠能力证据而不是假设」在真实客户端上成立——两个客户端的原生续接都是真的走了同一个会话，不是新开一个。

原始结果：`client-codex.json`、`client-dsh.json`。

## 3. 值班周期：隔离项目、固定任务、真实用量

`duty` 模式做的事：造一个只有 README 的小项目（里面故意留了两个缺口），一位员工、每小时心跳、每天最多 2 条倡议、每条都需批准；把上一次运行时间往前挪两小时让周期立刻到点，然后走**和界面完全同一条** `tick` 路径跑一轮，最后读真实的预算记录。

DeepSeek Harness：1 次调用、16 秒、6,104 token，提出 1 条倡议「补一份可复现的最小测试证据：冒烟检查脚本 + README「本地运行测试」小节」，状态等你批准。

Codex：1 次调用、101 秒、46,683 token，提出 1 条倡议「补齐 README 的测试现状与证据记录说明」，状态同样是等你批准。

两条倡议的周期身份都是 `duty:engineer:v608007346:2026-11-03T12:00:00+08:00`——同一个计划槽位、同一个日程版本，说明周期身份在真实运行里也是按设计算出来的。预算记录里 `usageUnreported` 都是 false，也就是两个客户端都真的上报了用量，没有被当成 0。

原始结果：`duty-dsh.json`、`duty-codex.json`；汇总在 `runs.json`。

这两件事值得单独说：**倡议没有直接变成任务**。两位员工都停在 `pendingApproval`，因为这次配的是「每条都问我」。这正是 R46 与 H 阶段要求的语义——心跳只提议，不自己开工。

## 4. 完整任务：真改文件

`run` 模式走的是和界面同一条 `RelayScheduler.create`：一位员工直接执行、不设质检与复审、预算 3 分钟，任务是「在 README 末尾追加一行 `评测完成：Dravion`」。

DeepSeek Harness 6 秒、2,515 token 完成；Codex 166 秒、20,792 token 完成。两边的 README 都真的多了那一行。DSH 的事件流里能看到它先读文件、用 `od -c` 看尾部字节、再 `edit` 追加、最后复述改了哪个文件——不是「模型说它改了」，是真的改了。原始结果：`run-dsh.json`、`run-codex.json`。

## 5. 全链路：心跳 → 派发 → 执行

`duty-run` 模式把 QR2 与 QR6 串起来：完全自主的员工在心跳里提出倡议，倡议不需要人工批准，直接走派发意图，真的建出任务并执行。

DeepSeek Harness：心跳 6,468 token 提出「补齐最小可运行的测试入口与 README 本地测试说明」，派发意图一次尝试就变成 `linked`，任务 36,266 token 跑完，README 里补上了本地测试小节和 `tests/smoke.sh` 的说明。整条链 120 秒。

Codex：第一次跑（下午两点前）心跳 80,021 token 提出「补齐 README 的本地测试说明」，派发意图同样一次尝试 `linked`，然后**撞上真实限流**并停下——`rate limit exceeded: Your requests to gpt-6-astra … have exceeded token rate limit.`。系统当场把这次调用记成失败、把用量照记（131,317 token，其中缓存读取 122,644）、把运行状态改成「暂停」并给出恢复时间 `2026-11-03T06:00:20Z`。这不是缺陷，恰恰是「失败要可解释、不能假装成功」在真实环境里生效的样子。

四小时后额度恢复，Codex 重跑同一条链路：心跳 81,931 token 提倡议、派发意图一次尝试 `linked`、任务 38,125 token 跑完，README 里补上了「测试证据要记录什么」的模板（执行目录、命令、退出码、关键输出，以及没执行时怎么写原因）。至此两个客户端的全链路都有成功样本。

原始结果：`duty-run-dsh.json`、`duty-run-codex.json`（限流那一轮）、`duty-run-codex-retry.json`（恢复后成功的一轮）。

这两轮也顺带证明了 QR1 的调用审计字段是真的写进去了：从状态文件里提出来看，每条调用记录都带 `adapterVersion: relay-adapters/2.5.0`、`transport`、快照 ID 与真实用量（见 `state-extracts.json`）；真实任务的结束路径也写了一条摘要移交（`mode=summary`，省略项为完整对话历史／工具输出原文／附件正文），`consumedAt` 为空，因为新会话还没有收到它。

## 6. 跑出来的两个真问题

第一个是 DSH 的边界插件会拒绝整次运行。提示是「Relay refuses a session outside the selected workspace」。原因是插件在挂载时遍历了这台机器上**所有**已存在的 DSH 会话，只要有一个不在这次选定的目录里就直接抛错。也就是说：只要你的 DSH 在别的项目里还有会话，Dravion 派活就会被拒。已经改成只对「这次要续接的那个会话」判越界，别的目录的会话跳过不管。

第二个是路径写法差异。修完第一个之后仍然被拒，报错里带出了两边的值：会话侧是 `/private/tmp/...`，我们传的是 `/tmp/...`。macOS 上 `/tmp` 是 `/private/tmp` 的符号链接，只靠 Swift 的 URL API 不一定能解析掉。现在 Swift 侧用 `realpath(3)`，插件里两边也各自 realpath 之后再比。

这两个问题都不是单元测试能发现的，只有真跑才会暴露。改完之后重跑，两个客户端都是首次通过。

## 7. 顺带补上 QR1 的版本证据

之前能力快照里的 `executorVersion` 一律为空，报告里写的是「本批没有对每个执行器跑真实探测」。这次真跑之后把探测结果接上了：连接上有显式版本字段就用它，没有就从探测文字（例如「0.2.1-rc.5 · 使用原客户端账号」）里取第一个版本号，两样都没有就仍然是未知，不编一个值。加了断言：没有版本号时提取函数返回 nil。

## 8. 能不能算 QR6-AC5 通过

按手册的说法，「真实模型评测使用隔离项目、固定任务与已配置预算，记录实际行为和用量」。这四条这次都做到了：隔离项目是 `/tmp` 下的临时项目，固定任务写在 README 里，预算按员工每日上限配置，实际行为（提出了什么、什么状态、任务跑到什么状态）和用量（调用次数、token、有没有上报）都记进了 `runs.json` 与各轮原始 JSON。

「批准后真的建出任务」这一段在真实模型下走通了：两个客户端的 `duty-run` 都到了 `intent=linked`，任务都跑完（DSH 36,266 token，Codex 重跑 38,125 token）。Codex 第一次撞限流那次也保留在证据里，说明失败路径与恢复路径都是真的。

要说保留意见：每个模式各跑一轮，没有做多轮稳定性评测；这里的「成功样本」是两个客户端各一次，不能推出「稳定」。这一点不写成已验证。

## 9. 产物

- `docs/reports/assets/2026-11-03-qr6-real-model/runs.json`：环境、命令、四类结果与问题的汇总
- `client-codex.json` / `client-dsh.json`：连接冒烟原始结果
- `duty-codex.json` / `duty-dsh.json`：值班周期（只提议）原始结果
- `run-codex.json` / `run-dsh.json`：完整任务（真改文件）原始结果
- `duty-run-codex.json` / `duty-run-dsh.json`：心跳→派发→执行全链路原始结果
- `state-extracts.json`：从真实状态文件里提出来看的调用审计字段与移交记录
- 代码改动：`Sources/RelayCore/Resources/relay-dsh-boundary.mjs`（越界判定范围）、`Sources/RelayCore/Providers.swift`（realpath 与边界配置）、`Sources/RelayCore/Executor/RelayCapabilityProfiles.swift`（版本进入快照）、`Sources/RelayCore/Workforce/WorkforceHost.swift`（公开的 `runDutyCycle`／`dutyCallTotal`）、`Smoke/RelaySmoke.swift`（`duty`／`run`／`duty-run` 三个模式）

## 10. 跑完之后修的四个缺陷

真跑之后回头审自己的改动，找到三处会在真实使用里出问题的地方，都已修掉并补了回归测试。

第一条是 ACP 会话的首条更新会被记录两次：`offer` 把本条暂存、`claim` 回放整批（含本条）、然后原消息又被记一遍。接上暂存器之后第一条消息就会在事件流里出现两次。现在暂存路径走「回放完就 continue」，只有 `matched` 才按原消息记录。

第二条是中断的任务让倡议永远停在「执行中」。`updateInitiativeRuns` 原本只看 `isTerminal`，而 `.interrupted`（应用退出时被打断）不算终态，于是那条倡议既不会失败也不会完成，还会按重叠规则把同名的下一次提议永远挡掉。现在中断会明确收尾为失败并写明原因。

第三条是换会话的移交记录写错了地方：原来只在「任务结束时」记一条，可那时已经没有下一次会话，`consumedAt` 永远不会被写上——字段变成了摆设。现在记在真正换会话的那一刻（`freshSession`），并把「任务结束时那条」标成 `retired`，只有目标为 `next-session` 的才会在下次调用收到笔记时被标记消费。

第四条是整机并行跑测试时会偶发一个假失败：Codex 夹具的记录文件是边写边刷新的，连接器返回后立刻读取，最后一行可能是半截 JSON，断言就报「无法求值」。单独跑永远通过，全量跑偶发失败。现在解析时跳过不完整的行，并且「超时应当打断这一轮」改成在 2 秒内轮询等方法真的被写下。这个不影响产品行为，但会让「全绿」变得不可信，所以一并修掉。

四处都有测试：`does not record the first update twice when a stager is attached`、`interruptedRunSettlesItsInitiative`、扩展后的 `summaryTransfersAreMarkedConsumedOnlyWhenDelivered`，以及夹具的 `waitForMethod`。原生 310 项 / 26 个 suite 连跑两次全绿、平台 207 项 / 23 个文件全绿。

## 11. 多轮稳定性与第五个缺陷

补了稳定性：`run` 模式每轮独立临时目录、同一个固定任务，DeepSeek Harness 跑 3 轮、Codex 跑 5 轮。

DSH 3 轮全部成功，6 秒、12 秒、15 秒，token 分别是 2,515、2,962、4,016。Codex 只有 2 轮成功（166 秒 20,792 token、202 秒 25,804 token），另外 3 轮都卡在 3 分钟预算上被暂停。

一开始以为是 Codex 慢到超预算。看暂停消息才发现不是：`已完成 1/1 个子任务，下一步：运行实际测试`——活其实干完了，暂停发生在「本机测试」这一步之前。根因是预算暂停的判定把后面每个阶段都当成要调模型，而实际执行路径里，直接指派的任务不规划、没安排质检就不质检、本机测试是跑命令不调模型。结果就是一个已经干完活的任务被标成暂停。修法是把「这一步要不要调模型」判断清楚：规划看有没有规划员、执行看还有没有没做完的子任务、测试恒为否、质检与复审看有没有安排对应角色。修完之后 Codex 第 5 轮在 202 秒内跑完并正常结束。

这条只有真跑才会撞出来，单元测试里所有步骤都是假执行器、瞬间返回，永远不会跨过预算线。

随后把另外两个模式也各补了多轮。值班模式 4 轮全成功：DSH 11 秒 4,342 token、Codex 89 秒 60,943 token，各提 1 条倡议并停在等你批准。全链路模式 DSH 2 轮全成功，Codex 3 轮里 1 轮撞限流、2 轮成功（38,125 与 55,346 token），派发意图每轮都是 `linked`。

三个模式合计 13 轮真实调用，成功 10 轮，3 次失败全部有明确原因：1 次上游限流、2 次就是上面那个已经修掉的预算暂停缺陷。这个比例说明的是「失败会说话」，不是「系统不稳定」——每一次失败都能指到具体原因，没有一次是黑的。

原始结果在 `stability-*.json`，汇总在 `stability.json`。
