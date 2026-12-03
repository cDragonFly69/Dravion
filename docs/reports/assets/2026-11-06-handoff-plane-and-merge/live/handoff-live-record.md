# 进行中移交真实验证记录

日期：2026-11-06（Asia/Shanghai）。结论先说：DeepSeek 的真实模型调用没有启动，失败发生在 DSH 写 profile 之前；调度器探针完成了 running 拒绝和正常 handoffFrom 事件两段实际调用，但它们是调度器探针，不是两次 DeepSeek 会话。

## 1. 实际尝试

真实 DeepSeek 尝试使用隔离目录 `/private/tmp/dravion-handoff-live-dsh.fnHpn6`，角色 `deepseek-engineer`，预期两个席位是 `deepseek-engineer` 和 `deepseek-engineer~2`。命令在 2026-11-06T03:08:52Z 执行，退出码 1，没有创建会话，也没有产生模型调用。

DSH 的原始错误如下：

> Error: EPERM: operation not permitted, open '/Users/dragonfly/.dsh/profiles/headless/cordis.yml'

错误发生在 `prepareProfile` 写 headless profile 的阶段，早于登录、会话建立和模型请求。因此本轮没有可记录的 DeepSeek sessionID、callID 或真实文件进度。配置写入被拒绝，没有成功修改配置，也没有复制凭据；DSH 在启动阶段可能刷新了自己的 `~/.dsh/llm-deepseek` 缓存，但没有读写任务数据或凭据。没有启动 WorkBuddy。

## 2. 调度器探针

为了不让状态判断停在源码阅读，我加了一个只用于 Smoke 的 `handoff-probe`。它使用真实的 `RelayScheduler`，不注册模型执行器，`modelCalls` 为 0。数据目录是 `/private/tmp/dravion-handoff-live2.8M7kcI`。

运行中的任务被拒绝，原文和界面代码一致：

> 这项子任务正在执行，等它结束或先暂停任务再改派。

随后把同一条子任务从 `deepseek-engineer` 移交给第二个席位 `deepseek-engineer~2`，调度器写入了真实的 `handoffFrom` 事件：

| 字段 | 实际值 |
| --- | --- |
| runID | `probe-normal-f96733fc-2ea5-4fa1-8ff6-a2d522407440` |
| eventID | `35459271-1CD1-4C07-8090-E7007DB0E2C8` |
| fromRoleID | `deepseek-engineer` |
| toRoleID | `deepseek-engineer~2` |
| eventDate | 2026-11-06T03:09:14Z |
| message | 「探针子任务」从 DeepSeek · 工程师 改由 DeepSeek · 工程师 #2（新开一个会话） 负责。 |

`RelayHandoffTrail` 读出了 1 条 transition，`RelayHandoffPlaneTracker` 接受了这条事件并只播放一次。这是判定与事件链路的验证，不是窗口里的真实纸飞机截图；本轮没有把夹具图当成真实运行。

## 3. 界面入口

界面点击未执行。真实运行没有启动，running 子任务在界面上本来就不显示改派菜单，源码在 `platforms/desktop/Sources/Relay/RelayTeamReport.swift` 第 739 行只允许 pending、paused 和 failed。尝试用 AppleScript 做界面自动化时，系统在点击前返回权限违例 `-10004`，没有窗口被操作。

## 4. WorkBuddy

本轮没有启动、检测或调用 WorkBuddy。WorkBuddy 的时段键问题只记录、不处理：已保存的 `workbuddy::@default` 时段绑定默认模型键，而员工实际使用 `deepseek-v4.1-flash`，精确键查找不会命中，实际采用无限制策略。本轮没有重新读取或修改这项配置。

## 5. 没有完成什么

真实 DeepSeek 的 running 调用、两个真实会话的席位 ID、真实文件进度与真实纸飞机播放都没有发生。原因是 DSH 在写 `~/.dsh/profiles/headless/cordis.yml` 时被当前执行沙箱拒绝，错误早于登录和模型调用。要完成这部分，需要在允许 DSH 写 headless profile 的隔离执行环境里重跑，例如正常启动的隔离 Dravion 应用；不能把调度器探针或夹具截图写成真实运行。

## 6. 证据

- `handoff-live-record.json`：本文的结构化版本，含时间、路径、席位、拒绝原文和事件字段。
- `scheduler-probe.json`、`scheduler-probe.log`：真实 `RelayScheduler` 探针的输出。
- `deepseek-live-attempt.log`、`deepseek-live-attempt-result.json`：DSH 原始失败日志与结果，没有 session 或模型输出。
- `ui-entry.json`：界面入口未执行的来源与自动化失败原文。
- `source-evidence.json`：当前文件哈希与两处状态 guard 的行号。
- `checksums.txt`：以上证据文件的 SHA-256。

## 7. 复核命令

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
D=$(mktemp -d /tmp/dravion-handoff-recheck.XXXXXX)
.build/debug/RelaySmoke client "$D" .sidecars deepseek-harness deepseek-official/deepseek-flash
```

在允许 DSH 写 profile 的环境里，预期不再出现 EPERM；如果仍失败，按 `deepseek-live-attempt.log` 的原样记录，不要改用户配置。调度器探针可以重跑：

```sh
D=$(mktemp -d /tmp/dravion-handoff-probe.XXXXXX)
.build/debug/RelaySmoke handoff-probe "$D" .sidecars none
cat "$D/handoff-probe.json"
```

## 8. 参考

隔离与单写者规则沿用 `docs/reports/assets/2026-11-04-handoff-phase1/probe-runbook.md` 和 `validation-context.json`。移交读取与绘制位于 `platforms/desktop/Sources/RelayCore/Trajectory/RelayHandoffTrail.swift`、`RelayHandoffPlaneTracker.swift` 和 `platforms/desktop/Sources/Relay/RelayHandoffPlane.swift`。
