# D／FE 中文导航、收纳菜单与 GitHub 榜单修复

日期：2026-11-09  
范围：R65、R33、R79，D 桌面端与 FE 导航展示  
状态：新版已安装，导航、榜单与终端实机验收完成；数据核对的具体范围见第 3、4 节。

## 1. 一句话结论

新版已经安装并重新打开。侧栏图标已增加常驻中文名称，“后台工作”和“收件箱”固定收进“更多”。GitHub 榜单可以从失败或空数据恢复，项目卡片能展开用途说明；本机终端继续位于输入框下方。

## 2. 做完了什么

**图标下方能直接看懂入口。** 默认 Bot 显示“助手”，GitHub 榜单显示“开源榜”，本机工作空间显示“本机”。其余名称沿用现有中文，完整名称继续用于悬停和无障碍；助手的自定义名字保留。主入口可滚动，设置和本机固定底部。

**指定入口收进“更多”。** 当前侧栏直接显示 9 个入口，菜单内按原顺序显示“后台工作”“收件箱”，两页仍使用原有页面和状态。其余入口达到 12 个时才保留前 8 个并收纳后续入口，指定收纳的两项不计入这个门槛。分区由唯一入口列表推导，没有增加重复入口或第二套导航状态。

**榜单遇到临时错误可以恢复。** 504、部分临时网关错误及短暂断线最多尝试 3 次，每次最多 15 秒，间隔 1 秒、2 秒。失败时保留上次成功数据，并分别显示两份榜单的真实成功更新时间。失败、空数据或跨日数据在重新打开页面时尝试更新，两次自动尝试至少间隔 60 秒；切换页内榜单不会取消正在进行的页面抓取。

**项目有用途说明。** 两榜最多各显示 50 项；总星榜请求前 50 项，今日最热按 GitHub Trending 实际返回数量展示。卡片显示作者简介，点“查看完整说明”可读全文、了解集成后的使用方式并打开项目文档。作者未写简介时会明确说明，原文不经过模型自动改写；抓取继续使用原公开来源和系统网络设置。

**本机终端随安装版交付。** 右上角终端按钮展开真实 PTY 面板，位置在聊天输入框下面。收起和切换页面保留 shell 与未发送草稿；关闭标签及退出应用回收所属终端进程。完整终端实现和此前专项验收见 [本机终端报告](2026-11-09-local-terminal.md)。

## 3. 验证范围与限制

本轮没有重跑原生全量测试，也没有把历史全量运行中的调度／本地 HTTP 时序超时记为已解决。相关功能通过定向测试；全量问题的原始记录保留在本机终端报告中，无需用户为这次界面调整更改配置。

本轮实测 GitHub 今日榜返回 9 项，总星榜返回 50 项。页面会说明今日榜来源不足 50 项；这不是空榜或截断。榜单是抓取时的公开快照，联网验证不保证上游以后不再出现 504。

**连接和模型时段尚无逐字段一致性结论。** 安装前的核对脚本只保存摘要，没有保存字段副本；这两组安装后的原始摘要不同，尚未确认具体差异。时段包含无序星期集合，启动也会刷新模型目录，但这些机制不能代替完整对比。没有为让摘要相同而改写配置，也不需要用户先做操作；本报告只声明已经取得证据的数据保留范围。

## 4. 证据

### 自动验证

最终定向测试实际通过 24 项，另有 2 项联网条件测试默认跳过，用时 6.008 秒，覆盖导航入口与收纳阈值、空榜重新打开、独立成功日期、重试与取消、50 项解析、集成边界和真实 PTY。测试进程组保持 60 秒硬上限。仓库验证 16.486 秒退出 0，边界、许可、类型检查和 28 个文件中的 231 项测试通过。

真实只读联网测试另外运行，确认今日 9 项、总星 50 项；直接检查官方日榜响应也得到 HTTP 200 和 9 个项目节点。命令、耗时与结果见 [测试摘要](assets/2026-11-09-navigation-github-fix/completion-tests.json) 和 [结果原文](assets/2026-11-09-navigation-github-fix/completion-test-results.txt)。

### 构建、安装与实机

最终 Release 为 1.1.0，构建号 `20261109172244`，已安装到 `/Applications/Dravion.app`。打包用时 201.64 秒；发行包、安装副本和浅深色验证副本的严格深度签名均通过，737 个登记源码文件在构建和安装期间没有变化。安装版主程序 SHA-256 为 `7a3c2d7b542df2a7da52f162b20202ac4317f9fb21b07f1803ef842ed92fd22b`。

正式应用刷新成功，显示今日 9 项、总星 50 项，错误列表为空；菜单内只有后台工作和收件箱。消息 148 条、委派 40 项、任务 29 项的数量与状态保持。路由、项目、分组摘要一致；员工设置的差异已通过复现安装前摘要确认仅为工时星期集合的保存顺序。

实机窗口验证中文标签、两个菜单入口、完整说明和总星榜第 50 项可见。浅色终端收起并换页后仍为同一个 shell，草稿和目录保留；浅深色验证应用正常退出后，所属 shell 均已消失。正式应用已回到助手页，没有发送新的模型消息或执行第三方依赖安装。

完整命令与核对边界见 [验证记录](assets/2026-11-09-navigation-github-fix/completion-validation.md)。原始摘要分别见 [构建](assets/2026-11-09-navigation-github-fix/completion-build.json)、[安装](assets/2026-11-09-navigation-github-fix/completion-installation.json)、[运行与榜单](assets/2026-11-09-navigation-github-fix/completion-runtime.json)、[数据核对](assets/2026-11-09-navigation-github-fix/completion-data-preservation.json) 和 [终端进程](assets/2026-11-09-navigation-github-fix/completion-terminal-interaction.json)。此前不带 `completion-` 前缀的同目录证据保留为历史记录。

### 截图

下面是最终 Release 验证副本的真实原生窗口，尺寸为 1020×700 点，使用隔离数据。副本只增加验证启动器、更换应用标识和外观后重新签名；移除签名后的主程序摘要与正式 Release 相同。截图证明界面和实际操作，不代表模型任务的端到端验收。

![浅色：中文标签和只包含后台工作、收件箱的更多菜单](assets/2026-11-09-navigation-github-fix/completion-more-light.png)

![深色：最小窗口中的中文导航和更多菜单](assets/2026-11-09-navigation-github-fix/completion-more-dark.png)

![项目说明：作者简介、使用方式和文档入口](assets/2026-11-09-navigation-github-fix/completion-project-description.png)

![总星榜：第50项可滚动访问](assets/2026-11-09-navigation-github-fix/completion-stars-50.png)

![终端：输入框下方执行真实命令，换页后草稿和目录仍在](assets/2026-11-09-navigation-github-fix/completion-terminal-light.png)

深色终端和两种外观的完整导航截图及哈希见 [界面核对清单](assets/2026-11-09-navigation-github-fix/completion-ui-checks.json)。所有截图与摘要已进入仓库，构建目录中的安装回退包和完整日志仍会随构建清理。

## 6. 怎么自己复核

打开已安装的 Dravion，查看左侧图标下方的中文名称。点“更多”分别进入后台工作和收件箱，再返回“开源榜”，点击“立即更新”，检查数量和项目的“查看完整说明”。

回到助手页，在输入框保留一段未发送草稿，点右上角终端按钮。执行 `pwd` 后收起终端，切换页面再回来展开，确认草稿与目录仍在。终端操作的是本机；停止前台命令用 Ctrl+C，结束会话用关闭标签。

复跑测试需要本机现有 Xcode、Swift 和已准备的桌面依赖。先完成构建，再运行带进程组硬超时的定向测试，不要与另一轮 SwiftPM 构建同时执行。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests
python3 - <<'PY'
import os, signal, subprocess
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer')
process = subprocess.Popen(
    ['swift', 'test', '--skip-build', '--filter', 'GitHubRankingTests|KnowledgeNavTests|RelayTerminalTests'],
    env=env, start_new_session=True)
try:
    raise SystemExit(process.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit('测试超过 60 秒，已停止测试进程组')
PY
```

## 7. 参考

本轮继续完成两个旧聊天遗留的榜单恢复、说明与安装工作，并落实本聊天的中文标签及指定入口收纳要求。需求与证据分别归入下面的记录。

- [需求 R65／R33／R79](../requirements.md)、[决策 ADR-051／ADR-056](../decisions.md)。
- [D 阶段完成记录](../milestones/D-desktop-client.md)、[FE 阶段完成记录](../milestones/E-frontend-integration.md)。
- [导航组件](../../platforms/desktop/Sources/Relay/RelayNavigation.swift)、[入口分区](../../platforms/desktop/Sources/Relay/RelayApp.swift)、[榜单页面](../../platforms/desktop/Sources/Relay/RelayGitHubView.swift)、[抓取与恢复](../../platforms/desktop/Sources/RelayCore/GitHub/GitHubRanking.swift)。

工作保留在 `desktop/scheduler-visuals`，没有提交、推送或切换分支。其他任务已有的工作区改动保留。
