# E 员工回复速度修复报告

日期：2026-11-13。范围：R23／R29／R61 的员工续聊与会话恢复。

本报告记录当时的交付。当前安装构建及旧 App 清理结果见[浏览器续读与安装报告](2026-11-13-browser-reading-and-app-cleanup.md)。

## 1. 一句话结论

员工续聊重复发送固定说明的问题已修复，并已安装到本机；同线程的 mock 验收视频也已补齐。原来的模型、思考等级和连接方式保持；实际回复仍受模型处理量和官方命令行的整段返回方式影响，目前没有证据表明它已达到 Codex App 的回复速度。

## 2. 做完了什么

**减少续聊的重复内容。** 同一个原生会话在固定说明未变化、连接器明确支持续接时，后续请求只带当前消息、引用、步骤摘要和动态工具信息。模型、连接、工作目录或说明变化后重新附带说明。实现位于 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift`。

**保留恢复所需的信息。** 只有成功完成才保存说明指纹。会话失效、旧数据没有指纹，或 Pi 因技能变化改开会话时，完整说明会补回一次。共用处理位于 `platforms/desktop/Sources/RelayCore/Providers.swift`，持久字段位于 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceModels.swift`。

**查明慢在哪里。** 一轮既有调用总计约 42 秒，其中本地准备约 4 秒，进入调用至返回约 38 秒；目录检查和 MCP 列表分别只有 0.036 秒与 0.027 秒。该轮累计输入含缓存为 182,545 tokens，不能把它当成单次上下文长度。只保存了[脱敏诊断](assets/2026-11-13-employee-reply-latency/diagnosis.json)，没有保存用户原话。

该员工与本机 Codex 默认都使用 gpt-6-astra／max，不能把差异归因于两边等级不同。另一个可确认的区别是：当前官方 CLI JSONL 路径在段落完成后才交付消息，界面无法提前逐字显示尚未收到的内容。

**补了一段可慢看的验收视频。** 视频使用隔离执行器回放 mock 事件，依次展示正常进度、工具命令与输出、模型提示、2/5 重连原文、历史重载和最终失败。每个关键画面停留 8–10 秒，没有调用在线模型，也没有向用户现有会话发送测试消息。录制入口位于 `apps/desktop-client/scripts/record-execution-notices.mjs`。

## 3. 没做完什么

本轮没有同条件的真实模型 A/B 计时，因此不报告“回复快了 64%”或“与 Codex 同速”。已测量的约 64% 是合成续聊中应用生成请求的字节减少比例，不包括原生会话历史，也不是耗时变化。

没有替换官方 CLI 连接，也没有降低用户选择的思考等级。已有连接方式继续生效；使用已安装修复不需要用户修改配置。

## 4. 证据

合成测试同时覆盖私聊和群聊。修复前两个回归用例出现 5 个断言问题；修复后同范围及会话恢复测试通过。原始结论行与日志摘要保存在[测试记录](assets/2026-11-13-employee-reply-latency/test-results.json)。

| 续聊范围 | 修复前请求 | 修复后请求 | 减少比例 |
| --- | ---: | ---: | ---: |
| 私聊 | 5,190 字节 | 1,855 字节 | 64.26% |
| 群聊 | 5,235 字节 | 1,855 字节 | 64.57% |

计数口径及原值见[请求大小比较](assets/2026-11-13-employee-reply-latency/request-size-comparison.json)。最终核心回归为 118 项／9 组通过，13.253 秒；每个后端测试进程硬上限 60 秒，编译独立进行。覆盖身份变化、失败不推进指纹、旧数据、会话失效及 Pi 技能刷新。

补充的[执行过程 Mock 验收视频](assets/2026-11-13-employee-reply-latency/execution-notices-demo/execution-notices-demo.webm)为 VP9 WebM，1920 × 1280、30 fps、1 分 59.3 秒，SHA-256 为 `e0dc71b0f27cad418a3fc9ea118a36d855b1a79de80b6287a1e9581bf6a8888e`。录制共收到 3,075 帧，实际耗时 118.439 秒；ffmpeg 在 0、20、40、60、80、100、118 秒各解码出一张完整画面，证明文件从开头到结尾都可读取。

录制流程的五项界面断言全部通过，最终结果没有 renderer 异常，隔离宿主正常退出并清理临时业务数据。首轮因缺少 Playwright ffmpeg、第二轮因同名文字匹配到侧栏、第三轮因刷新后回到 Bot 首页而失败，三次原始诊断均保留在[录制证据目录](assets/2026-11-13-employee-reply-latency/execution-notices-demo/)；修正后重新完整录制，没有改写失败历史。

补充录制脚本后重新执行 `npm run verify`，退出码为 0：57 个测试文件、651 项测试全部通过，测试耗时 15.14 秒，完整命令 19.436 秒，执行进程硬上限为 60 秒。结论摘要保存在[视频校验记录](assets/2026-11-13-employee-reply-latency/execution-notices-demo/video-validation.json)。

![历史重载后的执行过程](assets/2026-11-13-employee-reply-latency/execution-notices-demo/07-history.png)

同一交付包的仓库验证、类型检查、构建及真实 Electron 验收也通过。已安装版本为 0.1.0／20261113141521，签名和两个执行文件摘要与验收包一致，见[构建记录](assets/2026-11-13-turn-file-changes/build.json)及[安装记录](assets/2026-11-13-turn-file-changes/installation.json)。

安装前后 276 条消息的完整聚合摘要一致。首次检查的配置原始摘要不同；追加正常重启逐字段复核只发现星期集合的数组排列变化，配置含义及此前观察的模型选择一致，见[重启复核](assets/2026-11-13-turn-file-changes/restart-check.json)。首次仅保存总摘要，不能据此还原首次重启的全部字段差异。

## 6. 怎么自己复核

前置条件是本机 macOS、Xcode 命令行环境和已安装的仓库依赖。以下用例使用隔离执行器，不发送真实模型请求；脚本先编译，再对测试进程实施 60 秒上限。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'SessionRecoveryTests|PiAgentTests' \
  --log /tmp/dravion-reply-latency-recheck.log
```

正常使用时继续现有员工会话即可。第一次成功执行会登记说明指纹，满足续接条件的后续轮次才省略相同说明。

视频可沿用现有签名包和隔离夹具重新录制。前置条件是 `npx` 可用、Playwright ffmpeg 已安装，并且 `/Applications/Dravion.app` 仍是本轮签名版本：

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npx playwright install ffmpeg
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-execution-notices-demo \
node apps/desktop-client/scripts/smoke-electron.mjs --record-execution-notices
```

录制脚本只接受临时目录和 `fixture: true` 的快照；结束后会关闭本次 Electron、Playwright 会话并删除隔离数据。视频中的重连、工具输出和失败都是本地 mock 回放，不是真实模型结果。

## 7. 参考

需求、完成记录和来源可以分别追溯到 [requirements.md](../requirements.md)、[E 阶段](../milestones/E-digital-workforce.md)、[U 阶段](../milestones/U-universal-desktop.md)与[源码来源](../source-provenance.md)。本轮文件摘要见 [source-sha256.json](assets/2026-11-13-employee-reply-latency/source-sha256.json)。

模型处理量说明参考 [OpenAI reasoning 文档](https://developers.openai.com/api/docs/guides/reasoning)；CLI 行为参考 [Codex exec JSONL 实现](https://github.com/openai/codex/blob/rust-v0.167.0/codex-rs/exec/src/event_processor_with_jsonl_output.rs)。完整测试日志保留在测试记录列出的 `/tmp/dravion-reply-latency-*.log`，随临时目录清理；可审阅结论已进入仓库。

录制素材说明见[视频校验记录](assets/2026-11-13-employee-reply-latency/execution-notices-demo/video-validation.json)，脚本与场景参数摘要见[源码摘要](assets/2026-11-13-employee-reply-latency/source-sha256.json)。本轮保留 `desktop/scheduler-visuals` 分支和全部既有工作，未提交或推送。
