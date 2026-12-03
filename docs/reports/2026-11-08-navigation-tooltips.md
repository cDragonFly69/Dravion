# 侧栏悬停提示优化

日期：2026-11-08。范围：R65 左侧图标栏的 Tooltip。

## 1. 当前结果

侧栏悬停提示已更新到正式应用并正常运行。用户在隔离验证窗口中确认能看到“员工”提示，界面保持简洁。

同日补充：用户进一步指出提示遮挡图标。上一轮离屏图只验证文字样式，没有覆盖实际浮层定位；真实定位问题及修正见 [提示位置修正报告](2026-11-08-navigation-tooltip-position.md)。下文保留本轮原始验证范围，用户确认“能看到”不代表位置正确。

## 2. 改了什么

鼠标停在图标上约 350 毫秒后，右侧显示简短名称；移开或点击后隐藏。Bot、工作台、会话、员工、后台工作、收件箱、知识库、应用、更多、设置和本机工作空间使用相同样式。界面没有增加常驻说明或二级标题。

提示使用中性背景、12pt 文字、细边框和轻阴影，随浅色与深色外观变化。提示不参与布局、不接收鼠标点击；图标栏置于内容侧栏上方，避免文字被邻列遮住。打开菜单、控件禁用、窗口失活或视图退出时取消待显示提示；减少动态时不播放淡入。

旧实现已有 `.help`，因此问题不是缺少提示文字。该实现没有控制侧栏提示的出现时机、位置和退出行为。本次改为侧栏共享的悬停状态与可取消延迟；不再同时叠加旧系统提示。无障碍名称和必要的操作说明继续保留。没有将尚未复现的系统内部原因写成定论。

## 3. 验证与证据

用户用真实鼠标停留后回复“能看到提示”。原生工具没有单独的鼠标移动操作，工具发出的点击、滚动不能当作真实悬停证据。按钮点击、更多菜单和深色 1020×700 窗口的侧栏收起／页面切换已核对，隔离应用已退出。记录见 [验证清单](assets/2026-11-08-navigation-tooltips/verification.json)。

正式应用为 1.1.0／构建 `20261108145011`，已安装至 `/Applications/Dravion.app`。运行进程路径、程序摘要与验收包一致，严格签名检查通过；应用更新入口加载正常，核对后恢复到 Bot 页面。见 [安装记录](assets/2026-11-08-navigation-tooltips/installation.json) 和 [构建记录](assets/2026-11-08-navigation-tooltips/build.json)。

下图由最终包中的真实 SwiftUI 提示组件离屏渲染，仅证明样式、文字和浅深色对比，不证明鼠标事件时序。透明原图合成浅深背景后已查看，原图保留在同一证据目录。实际窗口的退出状态另见 [浅色点击后](assets/2026-11-08-navigation-tooltips/light-after-click.png) 和 [深色收起侧栏后](assets/2026-11-08-navigation-tooltips/dark-collapsed-click.png)。

![浅色提示样式](assets/2026-11-08-navigation-tooltips/light-tooltip-labels.png)

![深色提示样式](assets/2026-11-08-navigation-tooltips/dark-tooltip-labels.png)

`npm run verify` 退出 0，边界、许可、类型检查及 28 文件／231 项测试通过。原生测试脚本退出 0；共享日志出现并行执行输出，未把重复输出重复计数。独立 UI 回归 65 项通过，用时 0.813 秒，完整命令用时 2.951 秒。两次补跑因其他 SwiftPM 进程占锁而在 60 秒上限终止，实际执行 0 项；保留该记录，不计为通过。摘要见 [测试记录](assets/2026-11-08-navigation-tooltips/test-summary.txt)。

测试使用隔离夹具和 `/usr/bin/false` 执行器，不请求真实模型，不写入用户会话。首次把 Debug 可执行文件放入应用包时，因缺少 Sparkle 运行路径启动失败；随后改用完整签名发行包验证，未修改库加载规则绕过失败。

共享发行目录被另一轮构建替换时曾出现一次签名检查失败。根据构建号找回本轮验收包并固定保存后，程序摘要完全匹配，签名检查通过；正式安装使用的是该固定包。

## 4. 自己复核

打开 Dravion，将鼠标停在左侧“员工”或“设置”图标上片刻。右侧应出现短提示，移开后消失；点击图标应正常切换页面。快速掠过图标时不应闪出提示，打开“更多”时提示不应盖住菜单。

自动检查需完整 Xcode 与已有依赖：仓库根运行 `npm run verify`，桌面目录运行 `python3 Scripts/test.py`。离屏样式验证使用独立 `RELAY_DATA_DIR`、`RELAY_RENDER_DIR` 和 `RELAY_RENDER_NAVIGATION_TOOLTIPS=1`，执行应用的 `--ui-test --render-fixture`；不能把离屏图当作悬停实测。

## 5. 参考

需求见 [R65](../requirements.md)，阶段记录见 [桌面完成记录](../milestones/D-desktop-client.md)。实现位于 `platforms/desktop/Sources/Relay/RelayNavigationTooltip.swift`，由 `RelayNavigation.swift` 使用；`RelayRootView.swift` 负责侧栏层级，`RelayFixtureRenderer.swift` 只增加样式取证入口。

复用现有 `RelayStyle`、`RelayInteractionMotion` 和原生 SwiftUI。已检索本机提示实现与 GitHub 的 AxisTooltip 候选，本次只需侧栏名称、取消延迟和既有生命周期边界，没有引入新的第三方库。未提交、推送或切换分支，保留其他工作区改动。
