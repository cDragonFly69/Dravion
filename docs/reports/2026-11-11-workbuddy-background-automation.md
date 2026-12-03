# WorkBuddy 后台自动化与员工可用性报告

日期：2026-11-11
范围：R82 统一桌面客户端的 WorkBuddy 调用、DeepSeek 员工可用性和安装验收
结论：WorkBuddy 已改为后台静默自动化，安装版能把用户消息和最终正文写回 Dravion；DeepSeek 暂不接单的原因也已显示在员工详情中。

## 1. 一句话结论

WorkBuddy 不再操作前台窗口，也不会把输入、发送或轮询步骤写进 Dravion 聊天。最终安装版已经用真实 WorkBuddy Gateway 收到“Dravion 后台自动化正常”，并在同一个私聊里生成一条员工正文。

DeepSeek 不能接单不是连接故障，而是员工配置了周一至周五 09:00–18:00 的工作时间；点击员工头像后的详情现在会直接显示该原因、时区、星期和时段设置。

## 2. 做完了什么

**后台自动化已接管 WorkBuddy。** Dravion 从已登录 WorkBuddy 的自带本机 Gateway 发现实际回环端口，提交运行并读取最终 Markdown，不激活 WorkBuddy 窗口。鉴权密码只从进程环境读取，不写磁盘、不写日志，也不进入前端。实现位于 `platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift`。

**消息只呈现在 Dravion 的消息框。** 原调度和消息存储继续由 `RelayWorkforceHost` 负责，用户消息只插入一次，最终回复作为 `buddy-engineer` 的员工消息写回 `dm:buddy-engineer`。正常调用不产生 WorkBuddy 操作步骤，也没有新增第二套聊天或调度权威。

**处理了 Gateway 的异步流竞态。** WorkBuddy 接受运行后，任务流可能尚未注册而返回 404。Dravion 会短暂重试 SSE；如果上游流映射仍不可用，则读取同一 Gateway 的当前 session history。回填前会记录相同提示词的历史基线，只有出现新记录才采用，避免把以前的重试结果冒充为本次回复。运行不会被重复提交。

**旧调用可以安全解除。** 之前前台桥留下的 `unconfirmed` 调用会在员工详情显示恢复卡片。用户核对 WorkBuddy 后点击“已确认停止”，只解除会话锁和项目锁，不自动重发原消息。

**DeepSeek 可用性进入头像详情。** 员工详情新增接单状态，读取真实排队原因。DeepSeek 当前配置为 `Asia/Shanghai` 周一至周五 `09:00–18:00`，非该时段直接显示“不在工作时间”，并展开已有工作时间设置。界面位于 `apps/desktop-client/renderer/DravionEmployeeDetails.tsx`，时间判断位于 `apps/desktop-client/shared/employee-availability.ts`。

## 3. 没做完什么

**WorkBuddy 必须正在运行并已登录。** 后台调用依赖 WorkBuddy 自带的本机 Gateway；应用关闭或登录失效时会明确提示打开 WorkBuddy。Dravion 不会静默回退到辅助功能操作前台窗口。

**旧失败回执仍保留为历史。** 调试过程中产生的 404 失败卡片仍能在聊天历史中看到，用于说明当时真实失败；最新重试已有最终正文，用户消息没有复制。没有删除历史系统消息，避免绕过原消息审计边界。

**Mac 包仍未公证。** 当前使用 Apple Development 签名并通过严格校验，但没有 Developer ID 公证；这不影响本机安装，换机分发前仍需正式签名和公证。

## 4. 证据

### 测试

仓库验证为 45 个测试文件、542 项测试通过。桌面原生全量验证为 907 项：WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 765 项、浏览器 6 项；其中 WorkBuddy App 21 项，包含后台 Gateway 注入、实际端口发现、历史新记录选择和旧调用恢复。

```sh
npm run verify
cd platforms/desktop
python3 Scripts/test.py
```

真实 Gateway 测试也单独通过，调用约 2.9 秒，只返回最终正文，没有进度事件：

```sh
cd platforms/desktop
DRAVION_LIVE_WORKBUDDY=1 swift test \
  --filter liveBackgroundGatewayReturnsOnlyTheFinalReplyWithoutProgress
```

原始日志见 [root-verify.log](assets/2026-11-11-workbuddy-background-automation/root-verify.log)、[native-tests.log](assets/2026-11-11-workbuddy-background-automation/native-tests.log) 和 [workbuddy-live-gateway.log](assets/2026-11-11-workbuddy-background-automation/workbuddy-live-gateway.log)。

### 构建与安装

最终安装包为 `0.1.0 / 20261111213921`，`app.asar` 和原生宿主的安装版哈希与 release 包一致。`codesign --verify --deep --strict` 通过，数据库 `quick_check=ok`。

| 内容 | 最终值 |
| --- | --- |
| 安装位置 | `/Applications/Dravion.app` |
| 构建号 | `20261111213921` |
| `app.asar` SHA-256 | `bbc2fa278aa6040d3ce0e0b5ae33f515c3090a405518d782d8c94d1e26297f0f` |
| 原生宿主 SHA-256 | `bff6ee0e0fce23ca537d012aabaeaa08364fed3cbbd16057119010abdf995453` |
| 基础 smoke | 10 项通过 |
| 旧缺陷与连接页 regression | 8 项通过 |

机器可读安装信息见 [installed-app.json](assets/2026-11-11-workbuddy-background-automation/installed-app.json)，签名输出见 [codesign.log](assets/2026-11-11-workbuddy-background-automation/codesign.log)，smoke 结果见 [baseline](assets/2026-11-11-workbuddy-background-automation/smoke-baseline/result.json) 与 [regression](assets/2026-11-11-workbuddy-background-automation/smoke-regression/result.json)。

### 消息与调用

最终用户消息为 `msg-b490977e-0f0`，频道 `dm:buddy-engineer`，序号 18。最终 employee 回复为 `msg-c73ccf65-aee`，序号 22。最新 assignment 为 `asg-1012e583-528`，状态 `completed`、`callState=idle`、`execution=ended`；原用户消息的 assignment 列表记录多次重试，但没有复制用户消息。

WorkBuddy 运行 `ddf65106-0635-4cd9-89f3-266ab6f9cc70` 在后台完成并生成 15 字正文；本轮 SSE 返回 404 后由 session history 回填，没有创建第二个运行。数据库摘录见 [message-flow.txt](assets/2026-11-11-workbuddy-background-automation/message-flow.txt)，脱敏恢复信息见 [gateway-recovery.json](assets/2026-11-11-workbuddy-background-automation/gateway-recovery.json)。

### 截图

WorkBuddy 最终回复截图来自安装版当前会话。它证明用户消息和最终正文出现在同一 Dravion 私聊；本次新路径没有在两者之间写入 WorkBuddy 操作步骤。

![WorkBuddy 最终回复](assets/2026-11-11-workbuddy-background-automation/workbuddy-background-reply.png)

DeepSeek 详情截图分别取自深色和浅色外观。两张图都显示“不在工作时间”、完整时区与每周工作时段，可在头像详情内直接编辑。

![深色 DeepSeek 工作时间](assets/2026-11-11-workbuddy-background-automation/deepseek-work-hours.png)

![浅色 DeepSeek 工作时间](assets/2026-11-11-workbuddy-background-automation/deepseek-work-hours-light.png)

调用前后前台应用均为 Dravion，WorkBuddy 没有被激活。记录见 [foreground.json](assets/2026-11-11-workbuddy-background-automation/foreground.json)。

## 5. 需要你决定的问题

DeepSeek 当前工作时间已经明确，本轮没有擅自改动。你可以保留现有 `09:00–18:00`，也可以从头像详情改成更晚或全天可用；保存后排队消息会按原调度规则继续。

## 6. 怎么自己复核

确认 WorkBuddy 已打开并登录，然后打开 Dravion 的“WorkBuddy · 工程师”私聊，发送一条只要求固定文本的短消息。正常情况下只会出现用户消息和最终员工正文，WorkBuddy 窗口不应被切到前台。

点击“DeepSeek · 工程师”头像，详情右侧会显示接单状态和完整工作时间。把结束时间改为当前时间之后并保存，等待下一次调度 tick，即可看到排队消息开始处理。

## 7. 参考

- 阶段文档与完整完成记录：`docs/milestones/U-universal-desktop.md` 第 19 节
- 呈现规范：`docs/reporting.md`
- 需求编号：R82
- 后台适配器：`platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift`
- 员工详情：`apps/desktop-client/renderer/DravionEmployeeDetails.tsx`
- 时间判断：`apps/desktop-client/shared/employee-availability.ts`

---

本轮没有提交、切分支、创建 worktree、推送或部署。旧安装包保留在废纸篓备份目录；本轮 `release`、`.build`、`dist`、`resources` 已移至 `/Users/dragonfly/.Trash/Dravion-workbuddy-background-artifacts-20261111-2146`，最终应用停留在 WorkBuddy 成功回复页。
