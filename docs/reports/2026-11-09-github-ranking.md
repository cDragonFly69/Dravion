# GitHub 榜单与一键集成工具

2026-11-09 后续修订：导航改为不足 12 个主入口时全部显示，两榜上限提高到 50，并补齐临时 504 重试及独立成功时间。本文保留最初交付的验证结果；当前行为与安装情况见 [导航和榜单修复报告](2026-11-09-navigation-github-fix.md)。

日期：2026-11-09。范围：桌面端“更多”菜单新页面，复用 R41 自动化脚本体系。

同日后续已把两榜上限改为 50，并补齐临时失败重试、空榜重新打开恢复、各榜真实更新时间和项目用途说明。最新安装版本为 1.1.0／20261109172244，“开源榜”直接显示在中文导航栏，后台工作与收件箱收进“更多”。最新验收见 [续做报告](2026-11-09-navigation-github-fix.md)；下文保留首版前 10 项及旧入口的历史记录。

## 1. 一句话结论

桌面端新增“GitHub 榜单”页，每天 09:00 由自动化抓取 GitHub 今日最热和总星榜前 10。每个项目旁边有“集成”按钮，点了就把源码下载进 Dravion。之后 Bot、员工和执行任务的 Agent 都能在说明里看到这个工具，并直接调用。抓取不调用模型，不花 token。

## 2. 做了什么

入口在左侧图标栏的“…”菜单，和“自动化”“业务模块”放在一起。页面分三栏：

| 栏目 | 内容 | 来源 |
| --- | --- | --- |
| 今日最热 | 按今日新增 star 排序的前 10 | `github.com/trending?since=daily` 页面 |
| 总星榜 | 按总 star 排序的前 10 | GitHub 公开搜索接口 |
| 已集成 | 下载进来的工具，以及目录、依赖、入口和版本 | 本机 |

每天抓取是新的内置自动化脚本“更新 GitHub 榜单”（`github-trending`），装上即定时每天 09:00。页面右上角的开关就是它的快捷方式，想改时间可以去自动化页。如果某个来源失败（断网、限流、页面改版），会保留上一次的列表，并在页面上写明原因，不会清空。

点“集成”时，Dravion 会做三件事：
- 用 `git clone --depth 1` 把源码下载到 Dravion 数据目录的 `github/tools/<作者>__<项目>`，下载过程不运行项目里的任何代码；
- 根据项目里的文件判断类型（Node.js、Python、Rust、Go、Swift、Makefile 或资料类），并给出对应的依赖安装命令；
- 把这个工具登记进所有 agent 的说明，写明目录、README、入口和依赖是否已装。

依赖安装（例如 `npm install`、`pip install`）会执行项目自带的脚本，所以不会自动运行。要你在“已集成”里点“安装依赖”，看过命令并确认后才执行。工具卡的“…”菜单里还可以在 Finder 中显示、拉取最新版本或移除。

agent 能通过四条路径看到集成的工具：

| 谁 | 怎么看到 |
| --- | --- |
| 执行任务的 Agent（Claude Code、Codex 等） | 任务说明里附带的工具清单 |
| 员工聊天 | 已安装脚本说明后面附带的工具清单 |
| Bot | 每次回复前带入的工具清单 |
| 支持能力目录的接入 | `github:<作者>/<项目>` 条目，详情里有 README 开头 |

## 3. 没做完什么

真实应用里还没有点过“集成”。下载会写进你的数据目录，所以我只在临时目录里做了联网验证，见第 4 节。

工具清单只告诉 agent “有这个工具、在哪、怎么装”，不会额外开放权限。员工能不能真的运行它，仍然取决于它原有的执行权限。

依赖安装功能有单元测试覆盖，但没有用真实项目跑过，因为那会执行第三方代码。

改动都还没有提交。

## 4. 证据

联网端到端测试在临时数据目录里跑了一遍真实流程，完整输出见 [live-run.txt](assets/2026-11-09-github-ranking/live-run.txt)。具体结果：
- 今日最热抓到 9 个（GitHub 当天 Trending 页只列了 9 个），第一名是 `sherlock-project/sherlock`，今日 +2,373；
- 总星榜抓到 10 个，第一名是 `codecrafters-io/build-your-own-x`，★561,109；
- 真实仓库 `sindresorhus/slugify` 集成成功，识别为 Node.js，依赖命令为 `npm install`，并出现在给 Agent 的说明里。

新增 `GitHubRankingTests`，共 7 项。6 项默认就跑，不联网：
- 用真实页面片段解析 Trending，用接口样例解析总星榜；
- 拒绝会越出目录的项目名；
- 定时脚本抓取成功，以及失败时保留旧列表并写明原因；
- 集成后 agent 说明和能力目录能看到它；测试项目带了 `postinstall` 脚本，以此确认集成过程没有执行它；
- 按标记文件判断项目类型。

第 7 项是上面的联网测试，默认不跑。

截图是离屏渲染的，用一份固定数据（取自当天的真实榜单）：

| 外观 | 今日最热 | 总星榜 | 已集成 |
| --- | --- | --- | --- |
| 浅色 | ![](assets/2026-11-09-github-ranking/light-github-trending.png) | ![](assets/2026-11-09-github-ranking/light-github-stars.png) | ![](assets/2026-11-09-github-ranking/light-github-tools.png) |
| 深色 | ![](assets/2026-11-09-github-ranking/dark-github-trending.png) | ![](assets/2026-11-09-github-ranking/dark-github-stars.png) | ![](assets/2026-11-09-github-ranking/dark-github-tools.png) |

全量测试和安装结果见第 5 节。

## 5. 构建与安装

全量原生测试跑了两遍。第一遍有一项是我造成的：导航测试写死了“更多”菜单只有“自动化、业务模块”，已经把“GitHub 榜单”加进去。

剩下的都是等待超时，两遍里各有 3 到 4 项，测试名不完全相同：
- `realHTTPPagesContainMetadataAndNeverReadSkillBodies`（本机 HTTP 请求超时）；
- `schedulerPersistsDistinctCallIDsForConsecutiveEmployeeTasks`、`completeGoesThroughTestsBeforeTheGoalCompletes`、`oneMessageResumesAPausedRun`（等任务状态超时）。

这几项都不涉及榜单或集成的代码。单独连跑两次全部通过，各用时不到 0.5 秒。全量跑时机器负载在 10 左右，另一个会话也在编译，所以判断是负载导致的超时，不是这次改动引起的。其余 580 多项全部通过。

中途编译曾被另一个会话正在改的终端代码卡住（`hasKeyboardFocus` 还不存在）。我没有改它的代码，等它自己改好后再继续。

`Scripts/bundle.py` 打包通过，构建号 20261109111857，替换了 20261109004709。安装前确认没有正在进行的 Bot 回复或任务：当时有一条员工回复正在进行，等它结束才装。`codesign --verify --deep --strict` 通过，主程序 SHA-256 为 `b763edb63ec10cd1f1ff8e7e0a37f66b6a6f49ff40e539b36bc4a1e7d3b91dee`。`ranking.svg` 已在安装包里，应用已重新打开，`/Applications` 下仍只有 `Dravion.app` 一个应用。

每日定时默认没有替你打开，需要在页面右上角拨一下开关。这样做是因为应用运行时是数据的唯一写入者，我不从外部改你的自动化安装记录。

## 6. 用户怎么自己复核

1. 打开 Dravion，点左侧图标栏的“…”，选“GitHub 榜单”。第一次打开会自动抓取一次。
2. 打开右上角“每天 09:00 自动更新”，再到“自动化”页看是否多了“更新 GitHub 榜单”，并且定时为每天 09:00。
3. 挑一个小项目点“集成”，完成后切到“已集成”，确认目录、依赖和入口都显示出来。
4. 给 Bot 或员工发一句“用刚集成的 xxx 做 …”，看它是否先读 README 再在工具目录里运行。这一步会消耗模型额度。

截图命令（在 `platforms/desktop` 下执行）：

```sh
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay && swift build --product RelaySmoke
D="$(mktemp -d /tmp/dravion-github.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$D" .sidecars codex-cli
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_GITHUB=1 .build/debug/Relay --ui-test --render-fixture
```

联网测试：`DRAVION_GITHUB_LIVE=1 swift test --filter liveListsAndIntegration`。

## 7. 参考

- 抓取、解析与集成：`platforms/desktop/Sources/RelayCore/GitHub/GitHubRanking.swift`
- 页面：`platforms/desktop/Sources/Relay/RelayGitHubView.swift`；导航入口在 `RelayApp.swift` 的 `RelaySection.github`
- 自动化脚本 `github-trending`，以及 agent 说明：`Automation/AutomationModules.swift`、`Workforce/TaskDispatch.swift`、`Workforce/EmployeeCapabilities.swift`、`Workforce/WorkforceHost.swift`
- 测试：`platforms/desktop/Tests/RelayCoreTests/GitHubRankingTests.swift`
- 规则：`platforms/desktop/AGENTS.md`“GitHub 榜单与集成工具”；来源登记：`docs/source-provenance.md`
