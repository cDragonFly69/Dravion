# 桌面端交互效果优化（参考 21st.dev）

## 1. 一句话结论

桌面端的输入框、表单、发送按钮、统计块、运行中文字和空状态已经加上 21st.dev 风格的交互反馈，签名包已经打好，可以使用。原有页面排版没有变化。剩下的只有一件事：鼠标悬停和动画的手感需要你在真实窗口里试一下。

## 2. 做完了什么

21st.dev 的组件都是 React + Tailwind，桌面端是 SwiftUI，所以没有拷贝任何代码，只借了视觉思路，用 SwiftUI 原生重写成 7 个可复用组件，统一放在 `platforms/desktop/Sources/Relay/RelayInteractionEffects.swift`。所有动效都会在系统开启“减少动态效果”或窗口不在前台时停下。

### 输入与发送

发送是用户最常做的操作，所以先改这里。四处输入栏的发送按钮统一成 `RelaySendButton`：输入框有内容时按钮会轻轻弹出变成墨色，按下有回弹，发送时箭头（或纸飞机）向上飞出再从下方回落。

- 调度台底部输入栏、空调度台的大输入框：聚焦时出现中性描边和一圈很淡的品牌渐变光晕（参照 21st.dev 的 glowing AI input）。
- 群聊输入栏：发送按钮换成同一组件，判断能否发送的逻辑没变。
- 协作工作台聊天输入框：只加了聚焦光晕，按钮形状保持原样。

### 表单输入框

全部 20 处表单输入框（`relayField()`，如任务名称、搜索、知识库标题）聚焦时描边变深，并带一圈比聊天输入框更淡的光晕。焦点由组件自己管理，调用方不需要改。

### 统计与数字

标题行的四个统计块和 `RelayStatTile` 统计块加了跟随鼠标的聚光（spotlight card），靠近鼠标的边框会亮一点；按下有轻微回弹。数字变化时改为滚动过渡（number ticker），里程碑进度环也会平滑走动。

### 运行状态与空状态

“正在思考”“正在回复”和当前调用胶囊里的“执行中”文字加了扫光（shiny text），一眼能看出还在跑。这个效果第一版在真实界面里其实不显示：SwiftUI 修饰器里的 `content` 拿去再做遮罩时会画成空白。第二轮改成单个文字配一条移动的渐变色（`RelayShimmerLabel`），截图确认浅色、深色都可见。原有的品牌色标题扫光 `RelayShimmerText` 没动。所有空状态的图标背后加了一层从中心淡出的点阵（dot pattern）。运行控制的圆形图标按钮加了按压回弹。

## 3. 没做完什么

悬停和动画的手感没有实测。我没有能操作鼠标的工具，离屏渲染也只能画出固定的一帧，所以聚光是否跟手、发送按钮的飞出动画是否顺滑，只能由你打开 `platforms/desktop/release/Dravion.app` 试。觉得哪项太显眼，告诉我调哪一项。

发送按钮的飞出动画没有逐帧截图。它用的是关键帧动画，离屏渲染时停不到中间帧；按钮的“有内容”和“空”两种静止状态已在截图里。

## 4. 证据

356 项 RelayCore 原生测试和 40 项附属测试全部通过，证明调度逻辑没有被界面改动影响，但不覆盖视觉效果。第二轮打包后第一次跑测试有 2 项 Codex 子进程测试超时（`aQuestionInterruptsTheTurnAndReturnsToTheUser`、`readOnlyStagesNeverGainExtraWriteAccess`），这部分代码本轮没有改动，重跑后全部通过，判断为机器负载造成的偶发超时。

`python3 Scripts/bundle.py` 生成签名包 `platforms/desktop/release/Dravion.app`，构建号 20261106100815，`codesign --verify --deep --strict` 通过。这证明真实应用能构建和签名，不证明交互手感。

效果展示截图由新增的 `RELAY_RENDER_EFFECTS` 夹具离屏渲染，各效果固定在悬停、聚焦或扫光中途的状态，证明组件在浅色和深色下都能正确绘制，不证明动画手感。

| 外观 | 效果展示 | 调度台整页（核对排版未变） |
| --- | --- | --- |
| 浅色 | ![](assets/2026-11-06-desktop-interaction-effects/light-effects.png) | ![](assets/2026-11-06-desktop-interaction-effects/light-window-dashboard.png) |
| 深色 | ![](assets/2026-11-06-desktop-interaction-effects/dark-effects.png) | ![](assets/2026-11-06-desktop-interaction-effects/dark-window-dashboard.png) |

扫光的三个时刻（光带在 10%、45%、80% 处，上为浅色、下为深色）单独放大如下，可以看到光带只落在文字笔画上：

![](assets/2026-11-06-desktop-interaction-effects/shimmer-crops.png)

完整测试日志在 `platforms/desktop/.build/native-tests.log`，随构建目录清理。

## 6. 用户怎么自己复核

以下命令在 `platforms/desktop` 目录下执行，需要已安装 Xcode。第一段重新生成截图，第二段打包后在真实窗口里试悬停、聚焦和发送。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay && swift build --product RelaySmoke
D="$(mktemp -d /tmp/dravion-effects.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$D" .sidecars codex-cli
RELAY_DATA_DIR="$D/data" RELAY_RENDER_DIR="$D/shots" RELAY_RENDER_EFFECTS=1 .build/debug/Relay --ui-test --render-fixture
open "$D/shots"

python3 Scripts/bundle.py --open
```

也可以直接打开已经打好的 `platforms/desktop/release/Dravion.app`。

在真实窗口里重点看四件事：鼠标在统计块上移动时聚光是否跟手；点进底部输入框和表单时光晕是否太亮；员工“正在思考”时扫光是否太快；发送时箭头动画是否干扰视线。

## 7. 参考

源码在 `platforms/desktop/Sources/Relay/RelayInteractionEffects.swift`，接入点在 `RelayRootView.swift`、`RelayStyle.swift`、`RelayTeamView.swift`、`RelayAssistantView.swift`、`WorkforceUI/WorkbenchShared.swift`，展示夹具在 `RelayFixtureRenderer.swift`。界面规则新增第 9 条，见 `platforms/desktop/AGENTS.md`；来源登记见 `docs/source-provenance.md` 的“21st.dev 交互效果”一行；完成记录见 `docs/milestones/D-desktop-client.md`。
