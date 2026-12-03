# 知识自动带入与 @ 选员工 报告

日期：2026-11-02
范围：`docs/milestones/K-knowledge-base.md` 的 K4 自动带入，以及任务会话、协作群聊和私聊的 @ 选员工
结论：功能已实现并通过自动测试，签名应用已构建；真实窗口里的点击、按键和重启回读还没有验收。

## 1. 一句话结论

员工在任务、私聊、群聊、工作流和直连 App 里被调用前，现在会先检索知识库，把相关卡片作为有上限的知识块放进上下文；调度设置和员工设置各有一个开关。输入 @ 会弹出员工头像列表，可以键盘选择。自动测试和离屏截图都完成了，但真实窗口里的操作还没有走一遍，所以现在只能说“实现完成”，不能说“验收完成”。

## 2. 做完了什么

**任务调用前自动带入知识。** 每次调用员工前，调度器用任务目标、当前子任务和该员工的补充要求检索知识库，把命中的卡片拼成“相关知识”块，默认最多 5 张、估算不超过 1500 tokens，超出的卡片会整张丢弃或截短并标记。块的内容哈希写进会话检查点，同一个会话内容没变时不会重复发送。真正发送时，执行记录里会多一条“带入知识 N 张：标题…”。

**私聊、群聊和直连 App 也会带入。** 这三种输入共用同一条 prompt 路径，知识块放在请求之前；`RelayThread` 记录上一次的 `knowledgeHash`，续接同一会话且内容相同时跳过，会话换新或内容变化时重新带入。WorkBuddy App 超过 6000 字时写说明文件的逻辑仍然保留，完整知识块会随说明文件一起写入。

**两个开关。** 调度设置的“省 token”区域下方新增“调用前自动带入相关知识”卡片，可以改卡片数上限和 token 上限；员工设置的角色编辑器新增“知识库”一节，可以单独关闭某位员工的自动带入。两个开关都写入现有的 `state.json` 保存路径，缺字段的旧状态按开启处理。

**输入 @ 选员工。** 群聊、私聊和项目会话的输入框在输入 @ 后会显示浮层候选列表，每行有头像、职责、连接和实时状态，支持 ↑↓、回车、Tab、Esc 和鼠标点击。项目会话和任务群聊选中后会同步原有收件人下拉；私聊和协作区群聊把“@名字”写回要求，沿用现有的点名派发逻辑。原群聊的收件人下拉、附件、图片和拖放都保留。

## 3. 没做完什么

**真实窗口里的点击、按键和重启回读没有验收。** 本次只做了离屏渲染和自动测试，没有在真实窗口里逐项点击 @ 候选、试 ↑↓／回车／Esc，也没有切换开关后重启应用回读。原因是本次没有申请辅助功能或屏幕录制权限，也没有操作真实桌面。需要在有权限的会话里补做，才能把“实现完成”改成“验收完成”。

**没有真实窗口截图。** 报告里的四张图都是离屏渲染，能证明布局、控件和候选列表长什么样，不能证明真实窗口的焦点、动画和鼠标点击。离屏渲染还有已知的颜色失真，判断颜色要看像素值和实际窗口，不要只看放大图。

**原样运行测试和打包命令会被外层沙箱拦截。** 这台机器的执行环境在 SwiftPM 清单阶段报 `sandbox-exec: sandbox_apply: Operation not permitted`，测试和打包都没有开始。报告里的数字是用临时 PATH 包装器给 `swift` 补 `--disable-sandbox` 后跑出来的，`Scripts/test.py` 和 `Scripts/bundle.py` 本身没有改。需要你在自己的终端里原样跑一次，确认是否只是执行环境的限制。

## 4. 证据

### 测试

在临时 PATH 包装器下，`Scripts/test.py` 退出码 0。两个测试目标分别报告：`RelayCoreTests` 230 项、18 个套件，23.803 秒；`RelaySessionTests` 12 项、3 个套件，0.007 秒；两边都是 0 失败。新增的 `KnowledgeRecallTests` 8 项和 `RelayMentionTests` 6 项都在这次全量里通过。

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer \
  swift test --disable-sandbox
```

完整日志已复制到 `docs/reports/assets/2026-11-02-knowledge-recall-and-mentions/native-tests.log`，截图和日志的校验和在同目录的 `SHA256SUMS.txt`。

### 构建

签名包版本 1.1.0，构建号 `20261102173552`，`codesign --verify --deep --strict` 通过，可执行文件 SHA-256 是 `f06b0a0fe162267806f26b1d9c5a97a4a8ae0bc70b5de42f2db32f63e3475909`。构建信息原文在 `docs/reports/assets/2026-11-02-knowledge-recall-and-mentions/bundle-info.txt`。

### 截图

知识开关在调度设置里，默认开启；截图里开关旋钮在右侧，表示开启。离屏渲染的开关轨道颜色不可信，判断状态看旋钮位置。

![调度设置里的知识自动带入开关，浅色](assets/2026-11-02-knowledge-recall-and-mentions/light-knowledge-recall-settings.png)

![调度设置里的知识自动带入开关，深色](assets/2026-11-02-knowledge-recall-and-mentions/dark-knowledge-recall-settings.png)

@ 候选列表由真实的输入框和 `RelayMentionModifier` 渲染，不是手画的示意图。列表里有头像、职责、连接和实时状态，标题使用 Phosphor 的 at 图标。

![输入 @ 后的员工候选列表，浅色](assets/2026-11-02-knowledge-recall-and-mentions/light-mention-picker.png)

![输入 @ 后的员工候选列表，深色](assets/2026-11-02-knowledge-recall-and-mentions/dark-mention-picker.png)

### 代码位置

| 位置 | 内容 |
| --- | --- |
| `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeRecall.swift` | 检索打包、token 估算、截短和内容哈希 |
| `platforms/desktop/Sources/RelayCore/Scheduler.swift` | 任务上下文追加“相关知识”并记录带入事件 |
| `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift` | 私聊、群聊、工作流和直连 App 的 prompt 带入 |
| `platforms/desktop/Sources/RelayCore/Workforce/RelayMention.swift` | @ 查询识别、拼音过滤、替换和点名解析 |
| `platforms/desktop/Sources/Relay/RelayMentionPicker.swift` | 候选浮层和键盘处理 |
| `platforms/desktop/Sources/Relay/RelayConfigurationViews.swift` | 调度设置的知识开关卡片 |
| `platforms/desktop/Sources/Relay/RelayForms.swift` | 员工设置里的单人开关 |
| `platforms/desktop/Tests/RelayCoreTests/KnowledgeRecallTests.swift` | 知识打包与旧状态兼容测试 |
| `platforms/desktop/Tests/RelayCoreTests/RelayMentionTests.swift` | @ 识别、拼音、替换、点名和路由测试 |

## 5. 怎么自己复核

先在自己的终端原样跑测试；如果这里不报沙箱错误，就不需要 `--disable-sandbox`：

```sh
cd platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 Scripts/test.py
```

打包后打开 `release/Dravion.app`，进入调度设置看知识开关，进入员工设置的“知识库”一节看单人开关，再到项目会话、任务群聊和私聊输入 @，用键盘选择员工。最后切换开关并重启，确认设置仍然保留。

重新生成报告里的离屏图：

```sh
cd platforms/desktop
swift run --disable-sandbox RelaySmoke ui-fixture /tmp/phase1-fixture .sidecars fixture
RELAY_DATA_DIR=/tmp/phase1-fixture/data \
RELAY_RENDER_DIR=/tmp/phase1-shots \
RELAY_RENDER_PHASE1=1 \
release/Dravion.app/Contents/MacOS/Relay --ui-test --render-fixture
```

## 6. 参考

- 知识库阶段文档与完整完成记录：`docs/milestones/K-knowledge-base.md`
- 桌面端完成记录：`docs/milestones/D-desktop-client.md`
- 决策：ADR-037、ADR-038、ADR-039
- 呈现规范：`docs/reporting.md`

---

代码未提交，分支仍是 `desktop/scheduler-visuals`，没有切分支或推送。截图和日志已复制进报告目录；构建目录里的原图只作为中间产物。
