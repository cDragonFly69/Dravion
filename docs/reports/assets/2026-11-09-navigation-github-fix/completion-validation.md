# 最终安装版验证记录

本记录对应 2026-11-09 的导航、GitHub 榜单和本机终端续做，最终安装版本为 1.1.0／20261109172244。当前分支为 `desktop/scheduler-visuals`，没有提交、推送、切分支或覆盖其他工作区改动。

## 源码与构建

最后一轮构建前登记 737 个源码及构建输入文件，构建后和安装后逐项 SHA-256 相同，完整清单见 [源码摘要](completion-source-hashes.json)。以下命令在 `platforms/desktop` 运行，并指定 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`。

| 命令 | 退出码 | 用时 |
| --- | --- | --- |
| `swift build --build-tests` | 0 | 12.841 秒 |
| `swift test --skip-build --filter 'GitHubRankingTests\|KnowledgeNavTests\|RelayTerminalTests'` | 0 | 6.008 秒 |
| `python3 Scripts/bundle.py` | 0 | 201.640 秒 |
| 根仓库 `npm run verify` | 0 | 16.486 秒 |

定向测试实际通过 24 项，另外 2 项联网条件用例默认跳过；根仓库 28 文件、231 项测试通过。测试进程组采用 60 秒硬上限，超时会终止整个测试进程组。具体用例名及原始结果行保存在 [测试原文](completion-test-results.txt)，机器可读结果见 [测试摘要](completion-tests.json)。本轮没有重跑原生全量，不消除终端旧报告记录的全量时序问题。

最终 Relay SHA-256 为 `7a3c2d7b542df2a7da52f162b20202ac4317f9fb21b07f1803ef842ed92fd22b`。浅色、深色验证副本重新签名，签名后的摘要会不同；在临时副本上移除签名后，两个验证副本与发行版都得到 `e657dc5e771643bf00b712d81cd16611062ca01c02c5301f339d4c641b55d4f4`。没有修改实际发行包的签名。

发行、安装与验证副本的 `codesign --verify --deep --strict` 均退出 0。版本、逐副本摘要和签名结果见 [构建记录](completion-build.json) 与 [安装记录](completion-installation.json)。完整构建日志在 `platforms/desktop/.build/github-completion/delivery-bundle.log`，该忽略目录会随构建清理；长期证明使用本目录摘要和结果原文。

## 实际窗口与联网

验证副本以 `--ui-test` 运行，使用隔离 `ui-data`，员工、连接、项目和任务为空；只读抓取真实公开榜单，终端使用真实本机 zsh。窗口为 1020×700 点，没有发送模型消息，也没有点集成或安装依赖。

浅深色均确认 9 个直接入口、图标下方的中文名称、固定底部设置／本机和独立“更多”。菜单只包含后台工作、收件箱，两项实际打开原页面。菜单文字采用真实按钮样式保持纵向排列，无障碍树中只有一个 `nav-more`；两个入口的最终状态原文见 [后台工作](completion-background-ax.txt) 和 [收件箱](completion-inbox-ax.txt)。

GitHub 日榜实际返回 9 项，总星榜 50 项；网页原始项目节点也为 9。只读联网测试用时 4.827 秒、退出 0。最终验证副本手动刷新成功，并打开项目说明；总星榜用真实滚动条拖至底部，看到第 50 项 `github/gitignore`。结果分别见 [联网快照摘要](completion-ui-ranking.json)、[项目说明状态](completion-project-description-ax.txt) 和 [末项截图](completion-stars-50.png)。

最终正式应用从安装位置启动，实际菜单与新导航存在；手动刷新后两榜为 9／50、错误列表为空，随后恢复助手页。正式应用仅保存去掉消息正文、账户和项目内容的导航状态，见 [安装版导航](completion-installed-navigation-ax.txt)、[恢复页面](completion-installed-restored-ax.txt) 和 [运行记录](completion-runtime.json)。

工具返回的原始截图为 JPEG，保存在对应 `completion-*-original.jpg`；供报告引用的 PNG 是容器转换，转换前后逐像素完全一致。8 张截图均为 1020×700 像素，原图和 PNG 摘要见 [界面清单](completion-ui-checks.json)。

## 终端和退出清理

浅色验证在本轮专用目录执行 `pwd`、写入及读回“本机终端正常”。收起终端、切至榜单、返回助手并展开后，再读相同文件与 PID：两次 shell PID 都为 15894，未发送草稿仍在。浅深色截图确认面板位于输入框下方。

两种外观的验证应用均正常退出，随后通过 PID 存活检查确认其 shell 消失，QA 主进程也不存在。读回内容、PID 与清理结果见 [终端交互](completion-terminal-interaction.json)。本轮未启动调试浏览器或 CDP 会话，没有关闭用户日常浏览器。

## 安装与数据核对边界

替换前的委派与助手调用全部结束，任务无执行、排队或未确认调用。通过应用正常退出；新包先复制到临时安装位置并验签，再保存旧包并替换。旧主程序退出后才更换文件，正式应用重新打开后恢复助手页。原安装包作为本地回退保留，路径见安装记录，不复制用户数据库或凭据。

安装前后消息 148 条、委派 40 项、任务 29 项及状态完全一致；路由、项目、分组三组原始摘要相同。员工设置原始摘要变化，已通过只排列一个工时星期集合复现安装前的完整员工摘要，证明该组只变了保存顺序。

连接、模型时段两组原始摘要不同。核对脚本没有保存安装前字段副本，因此没有完整逐字段证明；模型时段的星期为 Swift `Set`，应用启动会刷新 Codex 模型目录，但不能把这些机制直接写成全部差异的既定原因。尝试复用现有隔离目录的缓存字段没有复现旧摘要，没有因此写回或回退用户配置。详细匹配与未确认范围见 [数据核对](completion-data-preservation.json)。

这项限制只约束“设置完全不变”的证据声明；本轮未修改设置相关业务代码、手动配置或用户数据文件。初次全摘要相等断言未通过的事实保留于本记录，不把三个原始摘要差异抹去或报告成全等。

## 中间问题与最终修正

接续时遗留的 `url.appending(fragment:)` 无法编译，已改用 Foundation 的相对 URL 构造；榜单页面任务去掉随页内选择变化的 task ID，避免切换榜单取消抓取。新增空快照恢复和独立成功日期用例通过。

原生验证先发现系统常显滚动条挤窄侧栏，采用 `.scrollIndicators(.never)`；随后发现无边框菜单把自定义标签横排，改为按钮菜单并合并无障碍子元素。最终截图、定向测试与最后一轮发行包都在这些修正之后取得。同目录较早、不带 `completion-` 前缀的产物仍是旧聊天的历史证据。
