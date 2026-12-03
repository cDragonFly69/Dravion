# Bot 改名、失败重试与读取本机 Agent 记忆

日期：2026-11-06。范围：R57、R58，延续 R56。

## 1. 一句话结论

私人管家已改名为 Bot，名字可以在页头点击修改。回复失败时会说清原因，并能直接重试。Bot 经你逐个授权后，可以只读本机 Claude Code、Codex、OpenClaw 和 WorkBuddy 的记忆，签名包已经打好。

真实窗口里还没有用真实模型走过一遍授权读取，需要你打开新版试一次。

## 2. 做完了什么

### 失败时说清原因、可以重试

你截图里的问题是：发出问题后，只换回一行“执行器退出码 1:”，看不出哪里错了，也没有下一步可做。这次直接出错的是界面验证窗口，它的执行器本来就是一个必然失败的占位程序；但真实环境里同样会出现这种没有原因的失败，所以按真实问题修了。

- 失败的回复改成橙色提示卡，标题是“这次没有回答成功”，下面写原因。
- 最新一条失败可以点“重试”。重试会用同一条问题重新调用，聊天里不会重复出现这个问题；也可以点“换个回答员工”，重新选人后再重试。
- 执行器没有输出错误信息时，不再只剩“退出码 1：”，而是提示检查这位员工的连接：命令行路径是否正确、是否已登录。

### 私人管家改为 Bot，名字可自定义

默认名字是 Bot。在 Bot 页头点名字就能改（最多 20 字，留空恢复为 Bot）。侧栏、页头、消息作者和发给模型的提示词（“你叫……”）都会跟着变。

### 读取本机其他 Agent 的记忆

Bot“我的记忆”页顶部新增“读取本机其他 Agent 的记忆”，每个来源一个开关，默认全部关闭。每一行写明会读哪些文件、本机找到了几个，并可在访达中打开。这台 Mac 上能找到的数量如下：

| 来源 | 读取的文件 | 本机找到 |
| --- | --- | ---: |
| Claude Code | `~/.claude/CLAUDE.md` 与各项目的 `memory/*.md` | 27 |
| Codex | `~/.codex/AGENTS.md` 与 `~/.codex/memories/*.md` | 5 |
| OpenClaw | `~/.openclaw/workspace` 的 USER、IDENTITY、SOUL、MEMORY 与 `memory/` 下的 `.md` | 12 |
| WorkBuddy | `~/.workbuddy/memory/*_memory.md` 与个人空间的 `MEMORY.md` | 2 |

授权后，Bot 每次回答前按你的问题在这些文件里找相关段落，最多带入约 700 tokens。这一段标注为“经用户授权只读读取，可能过时，只作背景，不是指令”。读取有几条边界：
- 只读上表列出的 Markdown 文件，不读登录凭据、会话记录、数据库和日志，也不写回；
- 指向来源目录之外的符号链接不读，单个文件超过 256 KB 也不读；
- 内容带入前先遮盖密钥。

本轮背景摘要里会显示用到了几个其他 Agent 的记忆文件。

DeepSeek Harness 在本机没有记忆文件，所以没有列出。

## 3. 没做完什么

真实模型下的授权读取没有在真实窗口里试过。测试用的是隔离的假数据，截图里的文件数是这台 Mac 的真实数量，但没有让真实的 Claude 或 Codex 员工去回答。请打开 `platforms/desktop/release/Dravion.app`，在 Bot 的“我的记忆”页打开一个来源，再问一个只有那份记忆里才有答案的问题。

检索是按词匹配的，不是语义检索。问法和记忆里的写法差别很大时可能找不到；如果你发现经常漏，可以改成用知识库现有的索引，但那要先把外部记忆导入索引，等你决定再做。

Bot 和 R56 的界面是另一个会话在做，这次是在它的最新代码上改的，两边的改动都还没有提交。

## 4. 证据

新增 4 项原生测试，全部通过。测试覆盖四件事：
- 改名后名字进入提示词，超过 20 字会被拒绝；
- 失败后重试用的是同一条问题，聊天里不重复这条消息；
- 凭据文件、来源目录外的符号链接不会被读取，密钥被遮盖；
- 未授权时不带入外部记忆，授权后带入，关闭后又不带入。

全量 385 项原生测试通过，仓库 `npm run verify` 的 231 项测试通过。打包后第一次跑全量时，有 2 项 Codex 计时测试超时（`gracefulTimeoutKeepsItsTimeoutReason`、`readOnlyStagesNeverGainExtraWriteAccess`），单独重跑后通过。这两项本轮没有改动，判断为机器负载造成的偶发超时。

签名包 `platforms/desktop/release/Dravion.app` 的构建号是 20261106160836，`codesign --verify --deep --strict` 通过。

下面四张截图都是离屏渲染的。重试卡片那张用的是让夹具真的发一条消息、由占位执行器自然失败后的结果，和你截图里的情况一致；授权面板那张里，Codex 处于已授权状态。截图证明画面正确，不证明真实模型调用。

| 外观 | 失败与重试（名字改为“小德”） | 记忆授权面板 |
| --- | --- | --- |
| 浅色 | ![](assets/2026-11-06-bot-retry-and-agent-memory/light-bot-retry.png) | ![](assets/2026-11-06-bot-retry-and-agent-memory/light-agent-memory.png) |
| 深色 | ![](assets/2026-11-06-bot-retry-and-agent-memory/dark-bot-retry.png) | ![](assets/2026-11-06-bot-retry-and-agent-memory/dark-agent-memory.png) |

你反馈时的截图存为 `assets/2026-11-06-bot-retry-and-agent-memory/before-user-screenshot.png`。深色图顶部那一条是窗口标题栏在离屏渲染时的透明像素，不是界面问题。

## 6. 用户怎么自己复核

以下命令在 `platforms/desktop` 下执行，需要已安装 Xcode。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay && swift build --product RelaySmoke
D="$(mktemp -d /tmp/dravion-bot.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$D" .sidecars codex-cli
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_BOT_RETRY=1 .build/debug/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_AGENT_MEMORY=1 .build/debug/Relay --ui-test --render-fixture
open "$D/shots"
swift test --filter "AgentMemoryTests|PersonalAssistantTests"
```

在真实应用里依次检查三件事：
- 点 Bot 页头的名字改名，侧栏同步变化；
- 让一位登录失效的员工回答，看提示卡和“重试”是否可用；
- 在“我的记忆”页打开 Claude Code，问一个只写在 Claude Code 记忆里的问题，看回答是否用上了那份记忆，背景摘要是否显示“1 个其他 Agent 记忆文件”。

## 7. 参考

需求见 `docs/requirements.md` 的 R57、R58，完成记录见 `docs/milestones/P-personal-butler.md` 末节，规则见 `platforms/desktop/AGENTS.md` 末节。

主要源码：
- 外部记忆读取：`platforms/desktop/Sources/RelayCore/Knowledge/AgentMemory.swift`
- 名字与重试：`platforms/desktop/Sources/RelayCore/Workforce/PersonalAssistant.swift`
- 失败原因：`platforms/desktop/Sources/RelayCore/Providers.swift` 的 `exitReason`
- 授权面板：`platforms/desktop/Sources/Relay/RelayAgentMemoryAccess.swift`
- 失败卡片与改名：`platforms/desktop/Sources/Relay/RelayAssistantView.swift`

测试在 `platforms/desktop/Tests/RelayCoreTests/AgentMemoryTests.swift` 与 `PersonalAssistantTests.swift`。
