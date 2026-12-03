# R48 浮层文字遮挡修复

日期：2026-11-05。范围：桌面状态浮层的测试隔离、窗口退出行为，以及显示开关的现场核对。

## 1. 一句话结论

截图中的文字遮挡已修复，正式应用已重新启动。测试浮层现在默认显示在屏幕右侧，关闭测试主窗口时会一起退出。

组件也可以从菜单或设置中隐藏，再从同一入口重新开启，应用会记住这个选择。

## 2. 做完了什么

**找到了遮挡来源。** 截图中的“完善桌面调度 · 界面夹具”和问题均来自界面测试数据。测试浮层与正式应用的“已就绪”浮层占用了同一位置；单独显示时，员工名和状态文字本身是完整的。

**分开测试与日常显示。** 测试模式通过现有位置计算默认停靠右侧中部，窗口标题增加“界面验证”。正式应用继续使用原有位置偏好。

**关闭测试窗口即可清理。** 旧版关闭测试主窗口后仍保留浮层，本次已现场复现。现在先回收测试浮层及监听，再按应用原有异步退出流程结束测试实例。

**可隐藏并重新显示。** 菜单栏“显示”中的“刘海屏任务状态”，与“设置”的“调度设置”页内同名开关共用一个偏好。关闭时隐藏组件，重新开启后按原来的空闲与外接屏设置显示；“展开任务状态”也能直接重新显示组件。这次追加核对沿用已有实现，无需新增源码改动。

## 4. 证据

### 修复前后

下图是用户提供的原始截图，顶部同时出现任务状态和“已就绪”。来源定位及旧版关闭窗口后的观察记录见 [复现记录](assets/2026-11-05-notch-display-fix/reproduction.json)。

![用户反馈的重叠遮挡](assets/2026-11-05-notch-display-fix/reported-overlap.png)

下图是修复后同一问题的真实窗口截图，仅裁去周围留白。员工名、状态、任务标题和问题文字均可见；[浅色原图](assets/2026-11-05-notch-display-fix/live-light-panel.png) 与 [深色原图](assets/2026-11-05-notch-display-fix/live-dark-panel.png) 均保留。

![修复后的测试浮层](assets/2026-11-05-notch-display-fix/live-light-panel-crop.png)

浅色和深色各执行一次关闭测试主窗口，随后均确认进程退出。两次均未用强制结束代替退出验证，记录见 [浅色](assets/2026-11-05-notch-display-fix/live-light.json) 和 [深色](assets/2026-11-05-notch-display-fix/live-dark.json)。本次验证使用不能调用真实模型的夹具。

### 自动验证与应用版本

最终原生回归通过 393 项，其中状态浮层相关测试 21 项；仓库通过 231 项测试，以及类型、边界和来源许可检查。测试进程组均有 60 秒硬上限。结论原文见 [测试摘录](assets/2026-11-05-notch-display-fix/test-summary.txt)，完整元数据与文件哈希见 [验证记录](assets/2026-11-05-notch-display-fix/verification.json)。

本次签名构建为 `20261105133917`，浅深色测试窗口及自动退出检查对应这一构建。验证期间，同仓库的另一项开发生成了 `20261105134632`；正式应用启动的是后一构建，已核对签名、本次修复的编译符号与实际显示。两个修复文件仍与已测试的补丁一致，随后重新运行原生全量测试通过。

旧正式实例正常退出后才启动新版，并恢复到原来的“设置 · 连接器与会话”页面。本次测试实例均已退出，其他开发任务的验证应用没有被清理。下面是正式浮层的真实截图。

![正式应用的完整浮层](assets/2026-11-05-notch-display-fix/release-panel-crop.png)

这些证据验证本机窗口显示及退出行为，不代替实体刘海、多屏热插拔等硬件验收。完整构建和测试日志保留在 `platforms/desktop/.build/notch-display-fix/`，随构建目录清理；本报告所需证据已保存在仓库内。

### 隐藏与重新显示

正式应用已实际走过“设置关闭、菜单开启、菜单关闭、展开恢复”的操作。两个入口状态同步，关闭时仍保留空闲和外接屏选项的原值；结束时恢复原来的开启状态，并回到“设置 · 连接器与会话”。[界面状态摘录](assets/2026-11-05-notch-display-fix/visibility-check.txt) 和 [核对记录及截图哈希](assets/2026-11-05-notch-display-fix/visibility-verification.json) 已保存。

下图是关闭后的设置卡片，子选项随之禁用；[开启状态截图](assets/2026-11-05-notch-display-fix/visibility-settings-on.png) 可作对照。截图只裁去周围设置和用户内容。

![关闭后的组件设置](assets/2026-11-05-notch-display-fix/visibility-settings-off.png)

从“展开任务状态”重新开启后，实际组件窗口恢复如下。

![重新开启的组件](assets/2026-11-05-notch-display-fix/visibility-panel-restored.png)

开关通过 `UserDefaults` 保存；已通过的 `RelayNotchTests.explicitDisplayPreferencesSurviveARestart` 验证重新创建偏好对象后仍读到关闭状态。该用例包含在前述原生测试中，这次追加核对没有重新构建、重跑测试或重启正式应用。

## 6. 怎么自己复核

使用已安装依赖、Xcode 工具链及签名证书的本机环境，可重新执行以下验证。打包前需要按桌面端约定准备 sidecars。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py
python3 Scripts/bundle.py
```

在正式应用中选择“显示 → 展开任务状态”，检查顶部内容完整。复核测试窗口时，先准备一个新建的隔离数据目录，再运行以下命令。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
swift build --product RelaySmoke
NOTCH_DISPLAY_CHECK_DIR="$(mktemp -d /tmp/dravion-notch-check.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$NOTCH_DISPLAY_CHECK_DIR" .sidecars codex-cli
RELAY_DATA_DIR="$NOTCH_DISPLAY_CHECK_DIR/data" RELAY_UI_NOTCH=1 RELAY_UI_APPEARANCE=light \
release/Dravion.app/Contents/MacOS/Relay --ui-test
```

测试浮层应默认出现在右侧。关闭“Dravion · 界面验证”主窗口后，测试浮层和该测试进程应一起退出，命令返回终端。将外观参数改为 `dark` 可复核深色。

复核显示开关无需构建：在“设置”的“调度设置”页关闭“刘海屏任务状态”，确认组件隐藏；再从菜单栏“显示”中的同名选项重新开启。若关闭了“空闲时也显示”，可选择“展开任务状态”立即查看组件。

## 7. 参考

本次沿用 R48 的原生窗口与位置实现，没有新导入第三方代码。详细记录与源码如下。

- [D 阶段完成记录](../milestones/D-desktop-client.md#2026-11-05r48-测试浮层遮挡修复)
- [FE 完成记录](../milestones/E-frontend-integration.md#2026-11-05r48-测试浮层遮挡修复)
- [窗口与退出流程](../../platforms/desktop/Sources/Relay/RelayApp.swift)
- [浮层控制器](../../platforms/desktop/Sources/Relay/Notch/RelayNotchController.swift)
- [显示偏好与保存](../../platforms/desktop/Sources/Relay/Notch/RelayNotchLayout.swift)
- [设置开关](../../platforms/desktop/Sources/Relay/Notch/RelayNotchView.swift)
- [显示偏好持久化测试](../../platforms/desktop/Tests/RelaySessionTests/RelayNotchTests.swift)

工作保留在 `desktop/scheduler-visuals` 分支，未提交、未推送，保留已有及同期改动。
