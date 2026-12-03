# 会话与工作台输入框：光球输入框样式

日期：2026-11-06。范围：R30（桌面端交互），延续 21st.dev 交互优化。

## 1. 一句话结论

会话和工作台的输入框都换成了你给的“AI Thinking Orb and Input”的输入框样式，@ 员工和发送文件的功能都保留。新版已经装好。

## 2. 做了什么

你给的组件是 React + Tailwind 写的，Dravion 桌面端是 SwiftUI，没法直接拷进来，所以照着它的输入框部分用原生代码重写，放在 `RelayOrbShell`。按你说的“只作为输入框”，光球飞行、点阵球和回答卡片那套动画都没有用。

保留下来的效果有四个：
- 输入框里有三团很淡的品牌色流光；
- 聚焦时边框变成慢慢旋转的渐变光环，底部有一层光晕，左侧星芒变成彩色；
- 打字时光环短暂变亮；
- 内容为空时按发送，输入框左右抖一下。

流光只在聚焦时移动，窗口没在用时不耗电。系统开了“减弱动态效果”时停止移动，开了“降低透明度”时去掉光晕，只保留中性边框。

换上新样式的输入框有五处，原有功能都没动：

| 位置 | 保留的功能 |
| --- | --- |
| 群聊、员工私聊 | 回形针选文件、拖入文件、附件标签、输入 @ 选员工、“作为任务”、⌘↩ 发送 |
| 任务群聊（统一会话页） | 回形针、拖入、图片缩略图、“@ 负责人”下拉、输入 @ 选员工 |
| 任务会话与工作台的输入条 | 输入 @ 选员工、右侧指定员工下拉 |
| 工作台首页 | “+” 打开附件、项目与角色，语音输入 |

## 3. 没做完什么

截图是离屏渲染的。离屏没法真的给输入框焦点，所以“聚焦”那几张是用同一个外壳和同样的控件摆出来的，静止状态那几张是真实组件。光环转动、流光漂移、打字闪亮和抖动这些动态效果，需要你在真实窗口里点进输入框看。

改动都还没有提交。

## 4. 证据

全量 389 项原生测试通过。新版构建号 20261106215517，`codesign --verify --deep --strict` 通过，主程序 SHA-256 为 `ffc74e977e6beb0991f4540023033e68c18f02802c681744551aa97c419d5c45`，本机仍只有 `/Applications/Dravion.app` 一个应用。

第一版的流光用了模糊滤镜，截图里色块边缘发硬，深色模式下也偏重。现在改成了径向渐变，本身就是柔边，也调低了浓度。

| 外观 | 完整效果 | 减弱效果 |
| --- | --- | --- |
| 浅色 | ![](assets/2026-11-06-orb-input-composers/light-orb-input.png) | ![](assets/2026-11-06-orb-input-composers/light-orb-input-reduced.png) |
| 深色 | ![](assets/2026-11-06-orb-input-composers/dark-orb-input.png) | ![](assets/2026-11-06-orb-input-composers/dark-orb-input-reduced.png) |

放在真实页面里的样子，左边是群聊，右边是深色的任务群聊：

| 群聊 | 任务群聊 |
| --- | --- |
| ![](assets/2026-11-06-orb-input-composers/light-session-channel.png) | ![](assets/2026-11-06-orb-input-composers/dark-session-task-chat.png) |

## 5. 用户怎么自己复核

在真实应用里逐个检查：
- 打开任一群聊或私聊，点进输入框，看边框光环是否转动、底部是否有光晕；
- 输入 @，确认员工选择弹窗照常出现，选人后能正常发送；
- 点回形针选一个文件，或直接拖一个文件进来，确认出现附件标签，发出后员工能收到路径；
- 输入框为空时按回车，看它是否抖一下；
- 在任务会话、工作台首页各发一次，确认行为和以前一致。

离屏截图命令（在 `platforms/desktop` 下执行）：

```sh
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay && swift build --product RelaySmoke
D="$(mktemp -d /tmp/dravion-orb.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$D" .sidecars codex-cli
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_ORB_INPUT=1 .build/debug/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/sessions" RELAY_RENDER_SESSIONS=1 .build/debug/Relay --ui-test --render-fixture
open "$D"
```

## 6. 参考

- 外壳与星芒：`platforms/desktop/Sources/Relay/RelayOrbInput.swift`
- 群聊与私聊输入框：`platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchShared.swift` 的 `RelayWorkbenchComposer`
- 任务群聊输入框：`platforms/desktop/Sources/Relay/RelayTeamView.swift` 的 `composer`
- 任务输入条与工作台首页：`platforms/desktop/Sources/Relay/RelayRootView.swift` 的 `RelayInstructionBar`、`RelayPromptBox`
- 截图模式：`platforms/desktop/Sources/Relay/RelayFixtureRenderer.swift` 的 `RelayOrbInputGallery`
- 规则：`platforms/desktop/AGENTS.md` 界面规范第 10 条；来源登记：`docs/source-provenance.md`
