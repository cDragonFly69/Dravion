# 工程师会话切换验证记录

本记录对应 R63、R65、R66 的既有会话交互修复。环境为 macOS 27.2、Xcode 27.2；分支保留 `desktop/scheduler-visuals`，没有提交或切换分支。

## 复现与原因

正式应用中，从没有消息的 DeepSeek 工程师切回 Codex，标题与滚动条更新，消息区没有可见内容。拖动内容区滚动条后消息出现。该观察仅用于排错，没有保存正式聊天正文或截图。

隔离夹具只创建合成消息：多条短消息、两条约 42 行的长用户消息、带折叠执行过程的短系统回复，以及另外两位工程师的短回复和较长历史。`before-light-empty.png` 与 `before-light-ax.txt` 记录旧布局下切换后内容区为空。

原布局把所有消息与末尾定位点放在同一个 `LazyVStack`，底部定位依赖未测量行的高度估算。在复现窗口中，内容高度被估算为 18,116 点，视口偏移 17,540 点，视口内没有消息。改变滚动目标声明、增加首次 `scrollTo` 或扩大默认锚点范围均不能修正该复现；这些实验修改全部移除。

最终布局在首次进入时实际测量最近 20 条消息；之前的历史仍用 `LazyVStack`，当前会话后续新增回复加入已测量部分。分界在当前会话内保持稳定，不因每次追加把现有消息移入另一棵视图树。消息身份、执行过程折叠、草稿与原有跟随组件继续复用。没有延迟刷新、模拟滚轮、重复数据或新增依赖。

## 自动回归

新增 `RelayConversationSwitchTests` 使用实际 `RelayDirectMessageList`、`RelayWorkbenchMessage`、`RelayFollowBottom` 与原生 `NSHostingView`／`NSScrollView`。切换后先等原生显示提交，再读取屏幕坐标内的可见消息，测试不主动调用布局或滚动来触发修复。

修复前同一混合消息样例在八次切换中四次无法显示长会话最后回复，测试退出 1，见 `regression-before.txt`。修复后切换测试覆盖 906×744 点浅色与 686×624 点深色内容区域；另一个用例验证新增回复、同一回复持续变高、翻到最早历史后后台继续输出而阅读位置保持。

最终联合命令为：

```sh
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift test --skip-build --filter 'RelayConversationSwitchTests|RelayFollowBottomTests|RelaySessionNavigationTests|RelayNavigationHistoryTests|RelayMessageDocumentTests|RelayInputHistoryKeysTests'
```

构建先执行 `swift build --build-tests`。测试通过 Python `Popen(start_new_session=True)` 运行，整个测试进程组硬限 60 秒；超时 `killpg(SIGKILL)`。实际 24 项测试通过，其中会话切换用例包含两个尺寸，进程耗时 7.001 秒；完整名称见 `targeted-results.txt`，命令及退出码见 `targeted-result.json`。

仓库 `npm run verify` 通过边界、许可证、类型与 29 个文件的 242 项测试，总耗时 17.459 秒，同样设置 60 秒进程组限制。见 `repository-result.json` 与 `repository-results.txt`。原生全量未重复运行。

## 开发候选实测

修复后的 debug 候选在同一合成消息数据上，经鼠标点击从短会话到长会话立即显示末尾两条回复；另做 Claude、Codex、WorkBuddy、Codex 四次往返均有内容。没有在切换后操作消息滚轮。`debug-light-after.png` 为原生窗口截图，修复前后使用相同夹具。

所有测试使用隔离数据和 `/usr/bin/false` 执行器，没有发送真实模型请求。验证副本在检查后退出。正式包、最终浅深色验收与安装记录另存对应 JSON 和截图文件，不将开发候选结果当成正式包验收。

## 最终发行包与原生窗口

`python3 Scripts/bundle.py` 串行完成，退出 0，耗时 210.744 秒。版本 1.1.0／20261110095658；669 个登记构建输入在构建及交付核对时均未变化，见 `build-result.json`、`build-inputs.json` 与 `delivery-input-check.json`。发行和正式安装的 Relay SHA-256 均为 `220b5a61a6afaab371e00f62e35d10493c8dee06857b1014e19066c6867a27e9`，两处严格深度验签通过。

最终 QA 从发行包复制，改变 bundle ID 并重签名以使用隔离数据；主程序 `__TEXT,__text` SHA-256 与发行包均为 `ed94415b3f5d490f8fe867e1496cf48e4a29bc1671ad5c3bd065ae3d1a8889fc`，见 `candidate.json`。该核对证明主程序机器码一致，不将更改过身份和签名的 QA 整包声称为字节一致。

浅色 1240×820 点、深色 1020×700 点分别点击 Codex、WorkBuddy、Claude、Codex，再打开空 DeepSeek 会话并切回 Codex。两种外观共十项结果均为消息立即可见，无消息滚轮操作；Claude 的隔离草稿往返保留，深色重启后也恢复。结果见 `ui-checks.json`，最终四张图为 `release-light-after.png`、`release-light-empty-to-long.png`、`release-dark-after.png`、`release-dark-empty-to-long.png`。

## 正式安装与数据核对

安装前与正常退出旧应用后均确认没有执行、排队或未确认调用。旧正式 build 为 20261110085730，PID 45641 正常退出；先复制新包到 staging 并验签，再保留旧包并替换。备份为 `platforms/desktop/.build/session-switch/installed-backup-20261110085730.app`，属于本机构建产物，不作为永久交付证据。

新版通过原生界面工具启动，PID 98978。使用正式数据点击 DeepSeek 空会话、Codex、WorkBuddy、Codex，均直接显示对应内容；只保存角色 ID 和控件数量到 `installed-ui-checks.json`，正式正文及截图没有进入仓库。

`data-before.json` 与 `data-after-quit.json` 全部相同。启动后的 `data-after.json` 与安装前比较：158 条消息和 44 项委派完整对象摘要一致，29 项任务数量和状态一致；连接、上下文交接、分组、托管会话、模型可用性、项目、路由、数据版本八个顶层字段摘要一致。

员工设置的原始摘要变化。只在内存里排列唯一的 `weekdays` 集合，120 种候选中第 83 种精确还原安装前整个 roles 摘要，证明该字段只有集合编码顺序变化，结果见 `weekday-order-check.json`；未写回配置。任务快照与模型时段的整体摘要也变化，其中包含多个 `Set<Int>` 星期集合，但缺少安装前逐字段或语义摘要，不能将其全部归因为顺序变化。该验证限制保留在 `data-comparison.json`，`installation.json` 的 `postLaunchDataEqual` 如实为 false。

只读核对使用 SQLite 的 `mode=ro`，没有复制正文、密钥、配置或数据库作为证据；永久记录仅含计数、状态和 SHA-256。安装器没有直接修改用户数据目录。

## 清理与验证边界

隔离 debug／Release QA 均已退出，交付时进程检查没有任何 `.build/session-switch/` 下的 Relay 实例；正式 PID 98978 保持运行，见 `qa-cleanup.json`。本轮没有启动调试浏览器或子 agent。

修改集中在私聊消息布局、回归测试与合成夹具。共享 `WorkbenchShared.swift` 与开工备份 SHA-256 均为 `9198348930ed39a4a690b704f50b6896a1cea3b4547239f4444eb103b7a63216`，首次强制滚动等实验代码未保留。没有新增第三方运行时；未扩大到群聊、Bot 或任务调度重构。

实测 macOS 27.2（26B123）、Xcode 27.2（27B52）；没有 macOS 14／15 的实机结果。原生全量未重跑，既有全量测试的时序问题未被本记录视为修复。编译完整日志在 `platforms/desktop/.build/session-switch-build.log`、`platforms/desktop/.build/session-switch-bundle.log`，随构建目录清理；永久测试原文、摘要与图片均在本目录。
