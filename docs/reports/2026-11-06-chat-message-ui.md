# 聊天消息排版优化

日期：2026-11-06。范围：R55，员工私聊、常驻群、私人管家。

## 1. 一句话结论

聊天消息已改为清楚的正文排版，粗体、列表和代码不再显示为原始标记。新版已完成构建、自动验证和浅深色原生窗口检查；日常应用仍有任务执行和排队，本次不重启它。

## 2. 做完了什么

**正文更容易读。** 员工回复使用无外框的阅读区域，正文为 14 点系统字体，增加行距和段落留白，宽度最多 720 点。用户消息保留右侧浅灰气泡；作者、正文和底部操作分开呈现。

**内容有自己的层级。** 支持标题、粗体、列表、嵌套列表、引用、行内代码、代码块和表格。代码、宽表格在自己的区域横向滚动；表格中间的空单元格保留列位置。链接用下划线标识，正文仍可选择。

**原有入口继续可用。** 每条消息底部保留原文复制，新增时间提示；代码块可单独复制。图片、附件和“查看交付”继续调用原有组件。员工私聊、常驻群和私人管家使用同一消息组件，正文变化不写回聊天记录。

## 3. 交付边界

日常应用检查时仍显示执行中的任务及排队任务，因此没有退出、覆盖或重启正在工作的应用。本轮已验收的签名产物单独保留于 `platforms/desktop/release/chat-message-ui/Dravion.app`，构建号为 `20261106105305`，避免其他并行构建覆盖它。需要等当前工作结束后切换到新版，日常窗口才能显示此次改动。

本次范围是截图对应的共用消息组件。任务会话里的过程日志、旧报告卡片和知识库阅读页不属于此次改排范围，未将它们计为已优化。

## 4. 证据

截图分为用户提供的原图、使用实际 SwiftUI 组件的隔离离屏渲染和原生窗口检查。离屏图证明排版与颜色，不单独证明点击或滚动行为；原生检查的实际范围另记在验证摘要中。

### 前后对比

原图里的粗体、列表与代码标记直接露出，正文挤在一张宽气泡里。下面的新版使用同类长中文回复，检查了连续段落和多行列表。

![用户提供的原图](assets/2026-11-06-chat-message-ui/before-user.png)

![浅色消息](assets/2026-11-06-chat-message-ui/light-message.png)

![深色消息](assets/2026-11-06-chat-message-ui/dark-message.png)

### 结构化内容与窄宽度

标题、引用、表格、代码和链接使用实际正文组件。420 点夹具宽度验证消息区域缩小时的换行；它是组件尺寸测试，不表示整个应用可以缩到手机宽度。

![格式化内容](assets/2026-11-06-chat-message-ui/light-message-formats.png)

![窄宽度消息](assets/2026-11-06-chat-message-ui/light-message-narrow.png)

### 自动验证

新增六项正文投影测试通过，覆盖中文段落与行内样式、嵌套列表和续段、代码空白、表格空列、标题引用及图片引用、未闭合语法与空消息。原生全量命令退出码为 0，三个套件组汇总 422 项，其中一项既有的夹具生成测试按原条件跳过。

根目录 `npm run verify` 通过边界、许可和类型检查，28 个文件的 231 项测试通过。完整日志在 `.build/` 和 `.dravion/`，会随构建目录清理；可长期读取的摘要、构建身份和截图清单见 [验证记录](assets/2026-11-06-chat-message-ui/validation.md)。

### 原生窗口

签名包在隔离数据下确认了三个聊天入口、整条消息复制原文、选择正文复制、代码单独复制与横向滚动、图片预览和 Esc 返回。两个测试实例均正常退出，没有发送测试消息或调用模型。

![浅色真实窗口](assets/2026-11-06-chat-message-ui/live-light-people.png)

![深色真实窗口](assets/2026-11-06-chat-message-ui/live-dark-people.png)

本次没有执行真实交付回执的接收操作，也没有点击外部链接跳转；交付仍调用原有回调，链接地址保留由单元测试确认。历史阅读时收到新消息的跟随行为沿用原来的 `RelayFollowBottom`，未将动态新消息滚动列为此次现场通过项目。

## 6. 怎么自己复核

需要 macOS、Xcode，以及该仓库既有依赖。以下命令使用临时目录生成测试数据，不调用真实模型，也不写真实聊天记录。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
swift build --build-tests
swift test --skip-build --filter RelayMessageDocumentTests
CHAT_FIXTURE_DIR="$(mktemp -d /tmp/dravion-chat-ui.XXXXXX)"
.build/debug/RelaySmoke ui-fixture "$CHAT_FIXTURE_DIR" .sidecars codex-cli
RELAY_DATA_DIR="$CHAT_FIXTURE_DIR/data" \
RELAY_RENDER_DIR="$CHAT_FIXTURE_DIR/shots" \
RELAY_RENDER_MESSAGES=1 .build/debug/Relay --ui-test --render-fixture
```

真实窗口可用同一隔离目录启动，先看员工“Claude · 总调度”的私聊，再切常驻群“消息排版 · 界面验证”和私人管家。员工“Codex · 工程师”的私聊另有表格、长代码与图片样例。复制后粘贴到输入框核对原文，核对结束清空草稿、关闭测试窗口。

```sh
RELAY_DATA_DIR="$CHAT_FIXTURE_DIR/data" RELAY_UI_APPEARANCE=light \
RELAY_UI_WORKBENCH=员工 release/chat-message-ui/Dravion.app/Contents/MacOS/Relay --ui-test
```

## 7. 参考

本次实现复用系统 Markdown 解析与原有消息附件组件，没有新增第三方依赖。正文使用系统可回收内存缓存，配置为 128 条、2 MiB 原文大小预算，不进入数据库。

- 需求：[R55](../requirements.md)。完成记录：[前端阶段](../milestones/E-frontend-integration.md)。复用说明：[来源登记](../source-provenance.md)。
- 消息外观：`platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchShared.swift`。
- 正文投影与显示：`platforms/desktop/Sources/Relay/RelayMessageDocument.swift`、`platforms/desktop/Sources/Relay/RelayMessageBody.swift`。
- 夹具与测试：`platforms/desktop/Sources/Relay/RelayMessageFixture.swift`、`platforms/desktop/Tests/RelaySessionTests/RelayMessageDocumentTests.swift`。

保留已有工作区改动，未提交、未推送。其他会话正在进行的移交、动效和 Windows 工作不计为本次成果。
