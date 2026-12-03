# 私人管家交互与界面优化

日期：2026-11-06。范围：R56，延续 R50、R51、R53、R55。

补验更新：解锁后的真实窗口检查与辅助功能崩溃修复见[记忆交互补验报告](2026-11-06-butler-memory-validation.md)。下文保留首次交付记录；其中构建 `20261106112909` 的独立包已由后续安装清理移除，不再作为当前可下载产物。

## 1. 一句话结论

私人管家已改成以聊天为中心的界面，并生成签名新版。开场和输入区的真实窗口检查通过；深色和记忆布局已通过离屏核对，部分现场操作检查因 Mac 锁屏未完成。

## 2. 做完了什么

打开管家后，可以从“理清今天、一起做决定、安排学习、随便聊聊”开始。建议会填入草稿，已有文字会保留；选择和编辑之后再发送。标题区只保留页面切换与知识库入口。

输入区把多行文字、回答员工、项目背景和圆形发送按钮放在一起。输入获得焦点时有轻微光晕；尚未选择可用员工时有说明，发送按钮保持禁用。聊天和记忆之间切换会保留未发送文字。

记忆页支持标题／内容搜索、五类记忆筛选与启用状态筛选。每条记忆按类型、正文、用户原话、修订和操作分层；可以停用、查看与修改，删除入口收进更多菜单。搜索复用已有知识库索引，不调用模型。

本轮背景估算收进“本轮参考”浮层，解释估算口径。聊天继续使用上一轮的 Markdown 正文和原文复制；生成与排队状态使用已有宿主状态。建议、搜索、筛选和界面效果不增加模型请求。

视觉参考来自 21st.dev 的 AI Chats 收藏排序。AI Prompt Box 当次公开整数为 3061，是已核对候选中收藏最多的文字输入框；更高的图片画廊不适合此入口。采用其上下分层的输入结构，并复用本仓已有的聚光、发送和扫光组件。原页面许可为空，因此只做视觉参考，不引入 React 源码。具体比较见[筛选记录](assets/2026-11-06-personal-butler-ui/selection.json)。

## 3. 尚未完成的检查与切换

真实深色窗口的记忆搜索、停用、编辑和参考说明检查，被系统锁屏中断，尚未完成。需要手动解锁后补验；下方离屏图片只证明布局，不能代替这些操作的现场证据。隔离测试窗口和进程已关闭。

日常应用仍有排队任务和待确认事项，本次没有替换或重启。新版保存在独立发布目录，原安装版本仍为构建 `20261105204010`。

## 4. 证据

下图来自签名应用的隔离测试窗口，展示实际开场、员工与项目选择、输入聚焦。测试数据和真实账号数据分开，没有向模型发送消息。永久证据共 19 张图片：14 张离屏图、2 张真实窗口图、2 张来源页面图和 1 张优化前对比图；源码与图片哈希见 [manifest](assets/2026-11-06-personal-butler-ui/manifest.json)。

![真实浅色开场](assets/2026-11-06-personal-butler-ui/live-light-welcome.png)

记忆页与深色开场的下列图片来自生产视图的离屏渲染。另有 1020×700 窄窗口、聊天正文及减少动态／透明度预览，共 14 张离屏图；它们不证明动画手感或模型回答质量。

![记忆页](assets/2026-11-06-personal-butler-ui/light-memory.png)

![深色窄窗口](assets/2026-11-06-personal-butler-ui/dark-welcome-narrow.png)

验证使用既有测试与真实界面操作，没有为视觉样式增加只复述实现的单元测试。结果摘要保存在[测试记录](assets/2026-11-06-personal-butler-ui/test-results.json)。

| 检查 | 结果与证据口径 |
| --- | --- |
| 原生编译 | `swift build --build-tests` 成功 |
| 原生回归 | 串行命令退出 0；日志计数为桥接 14 项、界面附属 46 项、核心 362 项，合计 422 项，其中 2 项按既有条件跳过；46.55 秒，60 秒进程组硬上限 |
| 管家行为回归 | 13 项 PersonalAssistantTests 包含无项目聊天、换员工保留历史、记忆修订、停用／删除与上下文预算；它们不证明视觉 |
| 仓库验证 | `npm run verify` 退出 0，边界、许可、类型检查及 28 文件／231 项测试通过，16.33 秒 |
| 浅色现场交互 | 建议填入、已有草稿保留、切换记忆保留草稿、禁用时快捷键不发送、员工与项目选择已核对 |
| 设置持久化 | 从隔离数据库只读核对所选员工／项目，管家消息与委派数仍为 0；见[检查结果](assets/2026-11-06-personal-butler-ui/live-settings-check.json) |
| 打包与签名 | 版本 1.1.0／构建 20261106112909，严格签名验证通过；[产物记录](assets/2026-11-06-personal-butler-ui/build.json) |

两项跳过为 `aDispatchedRunGoesThroughTheRealServer()` 与 `writesTheWorkbenchFixture()`；本报告不将它们计为已通过。

已打包新版位于 `platforms/desktop/release/personal-butler-ui/Dravion.app`，可执行文件 SHA-256 为 `faafa299cee0df8b1873224f34a6eb4220f5eb1dc2b569d251f115e0f5effb96`。原始构建与测试日志在 `/tmp/dravion-butler-ui-build-tests.log`、`/tmp/dravion-butler-native.log`、`/tmp/dravion-butler-verify.log`、`/tmp/dravion-butler-ui-bundle.log`，随临时目录清理；永久摘要已放在本报告目录。

## 6. 用户怎么自己复核

以下命令在仓库的桌面端目录运行，需要 Xcode、已有 SwiftPM 依赖与 `.sidecars`。它生成独立测试数据和浅深色图片，不读取日常聊天。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --product Relay
swift build --product RelaySmoke
fixture_root="$(mktemp -d /tmp/dravion-butler-review.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$fixture_root" .sidecars codex-cli
RELAY_DATA_DIR="$fixture_root/data" RELAY_RENDER_DIR="$fixture_root/shots" RELAY_RENDER_ASSISTANT=1 .build/debug/Relay --ui-test --render-fixture
RELAY_DATA_DIR="$fixture_root/data" RELAY_UI_SECTION=assistant RELAY_UI_APPEARANCE=light release/personal-butler-ui/Dravion.app/Contents/MacOS/Relay --ui-test
```

最后一条打开“Dravion · 界面验证”。切到“我的记忆”，搜索“学习”，检查筛选与原话；关闭测试窗口会退出这个测试进程。只检查开场时，在渲染命令追加 `RELAY_RENDER_ASSISTANT_EMPTY_ONLY=1`。不要同时用两个进程打开同一测试目录。

## 7. 参考

需求见 [R56](../requirements.md)，阶段完成记录见 [P 私人管家](../milestones/P-personal-butler.md)，复用边界见[来源登记](../source-provenance.md)。本轮保留其他任务的未提交修改，没有提交或推送。

生产代码位于 `platforms/desktop/Sources/Relay/RelayAssistantView.swift`、`RelayAssistantWelcome.swift`、`RelayAssistantMemoryView.swift`；样例沿用 `RelayFixtureRenderer.swift` 的受控入口。原版对比图为[优化前界面](assets/2026-11-06-personal-butler-ui/before-assistant.png)。
