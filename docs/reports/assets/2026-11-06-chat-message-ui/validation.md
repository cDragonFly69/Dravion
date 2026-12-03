# R55 聊天消息验证记录

本记录只覆盖聊天显示改动。日期为 2026-11-06，工作区分支为 `desktop/scheduler-visuals`；同仓其他任务的改动保留，不作为本任务成果。

## 自动检查

以下均实际执行，测试命令使用独立进程组、60 秒硬超时。先完成测试构建再执行原生测试；发行构建曾等待同仓其他 SwiftPM 进程释放锁，最终正常结束。

| 检查 | 结果 |
| --- | --- |
| `swift build --build-tests` | 退出码 0 |
| `swift test --skip-build --filter RelayMessageDocumentTests` | 6 项通过，套件耗时 0.002 秒 |
| `swift test --skip-build --no-parallel` | 退出码 0；14 项桥接、46 项界面附属、362 项核心测试汇总 422 项；核心组包含 1 项既有条件跳过的夹具生成测试 |
| 原生各组耗时 | 桥接 0.015 秒，界面附属 0.714 秒，核心 41.208 秒 |
| `npm run verify` | 边界、许可、类型检查通过；28 个文件 231 项通过，Vitest 耗时 15.63 秒 |
| `python3 Scripts/bundle.py` | release 构建与签名完成 |
| `codesign --verify --deep --strict release/chat-message-ui/Dravion.app` | 退出码 0 |

新增用例覆盖真实渲染边界，名称如下。

```text
chineseReplyKeepsParagraphsAndInlineMeaning
nestedListsAndContinuationParagraphsDoNotDuplicateMarkers
fencedCodePreservesWhitespaceAndDoesNotInterpretMarkdown
tablesPreserveEmptyColumnsAndInlineFormatting
headingsQuotesRulesAndImageReferencesRemainSeparate
incompleteMarkdownAndEmptyMessagesRemainReadable
```

首轮编译发现头像缺少 `active` 参数、测试函数声明缺少空格，均修正后重新构建通过。最终构建还显示其他模块原有的 Sendable／无用标注等警告，未把它们标为此次已修复。全文日志留在 `platforms/desktop/.build/chat-message-*.log` 与 `.dravion/chat-message-verify.log`，会随构建目录清理。

## 构建身份

本轮验收应用保留在 `platforms/desktop/release/chat-message-ui/Dravion.app`，版本 1.1.0、构建 `20261106105305`。它复制自本轮签名产物，复制后再次严格校验签名。

主可执行文件 SHA-256：

```text
bb15e3efb4a50228f1a48ef882d716c4613e53893f322474c1d5f2afd637fb21
```

隔离数据目录是 `/tmp/dravion-chat-ui.d0TthW/data`，由 `RelaySmoke ui-fixture` 生成；所有执行器指向 `/usr/bin/false`，应用以 `--ui-test` 启动。真实聊天数据库、知识库和日常任务均未写入。

## 现场检查

这些结论来自签名应用的实际原生窗口，而非设计稿。浅色、深色两个测试进程都以退出码 0 结束；没有留下本轮测试窗口或浏览器。

| 操作 | 观察与证据 |
| --- | --- |
| 员工私聊 | 浅深色消息均正确渲染；`live-light-people.png`、`live-dark-people.png` |
| 常驻群 | 三栏下的窄消息区换行、缩进和复制区可见；`live-light-channel.png` |
| 私人管家 | 共用格式化正文与固定输入区；`live-light-assistant.png` |
| 复制整条消息 | 点击后显示“已复制”，粘贴到空输入框保留粗体、列表、反引号及段落；`copy-original-ax.txt` |
| 选择正文 | 双击正文中的 WorkBuddy，复制后输入框内容为 WorkBuddy；`text-selection.txt` |
| 复制代码 | 只复制代码内容，保留换行及文字；`code-scroll-copy-ax.txt` |
| 长代码横向滚动 | 原生水平滚动条从 0 设为 1 后显示代码末尾，正文位置及宽度保持；`live-code-scrolled.png`。该项通过辅助功能控制滚动条，未把一次普通滚动手势无位移记为通过 |
| 图片预览 | 点击缩略图打开原有图片预览，Esc 返回；`live-image-preview.png` |

所有粘贴只用于核对，之后清空草稿，没有按发送。没有点击外部链接、接收真实交付回执或验证新消息到达时的滚动；这些不记为现场通过。

## 截图性质

`before-user.png` 是用户提供的截图。`light/dark-message*` 为实际共用消息组件的离屏图，涵盖普通回复、420 点宽度、标题、引用、表格、代码及链接。`light/dark-chat-*` 为隔离夹具下的三入口整页离屏图；`live-*` 为原生窗口实景。所有 PNG 均保存在本目录。

日常应用检查时显示“1 执行 · 1 排队”，仍在运行移交相关工作；本轮没有退出或替换它。本记录不会把已打包写成日常应用已升级。
