# 聊天正文加粗与文件链接排版修复

日期：2026-11-25。范围：U 阶段，细化 R29／R82 的桌面消息显示。

## 一句话结论

中文加粗和正文中的文件链接已修复并安装，签名包内的实际窗口验收通过。正式窗口的最后一次目视复核因电脑锁屏未完成。

## 做完了什么

中文标点后直接接正文时，加粗能正常解析。例如 `**有限制：**普通文字` 会显示加粗标签，不再露出双星号。复用已有 DSH 解析扩展，正文、表格和流式片段使用相同规则，代码、转义星号及原始消息不改写。

正文中的文本和 PDF 文件入口改为透明、无边框的紧凑链接，与相邻文字共用行高，长文件名可以换行。图片仍保留缩略预览；点击文件、错误提示、重试、下载入口和 Esc 关闭后的焦点返回沿用原组件。

## 证据

下面两张图来自真实 Electron 窗口中的隔离合成消息，不包含个人聊天。浅色与深色下，链接和正文均为 24px 行高，文字上下边界一致，长文件名没有横向溢出。

![浅色消息排版](assets/2026-11-25-message-markdown/packaged-markdown-layout/markdown-light.png)

![深色窄窗消息排版](assets/2026-11-25-message-markdown/packaged-markdown-layout/markdown-dark-narrow.png)

自动验证覆盖解析规则、文件权限、实际布局和交互。所有后端测试与窗口验收均使用 60 秒进程组上限，不调用真实模型。

| 验证 | 结果与证据 |
| --- | --- |
| 界面回归 | [672 项通过](assets/2026-11-25-message-markdown/validation-2/markdown-ui.txt)，其中本轮新增 13 项覆盖中文加粗、流式前缀、字面星号、代码、图片偏移和文件预览 |
| 文件接口 | [120 项通过](assets/2026-11-25-message-markdown/validation-2/message-file-host.txt)，保留消息归属、目录及敏感文件权限 |
| 类型与构建 | [类型检查](assets/2026-11-25-message-markdown/validation-2/desktop-typecheck.txt)和[前端／宿主构建](assets/2026-11-25-message-markdown/build-1/desktop-build.txt)通过 |
| 整仓验证 | [npm run verify](assets/2026-11-25-message-markdown/repository/repository-validation.txt)通过，1,937 项测试通过、1 项按原规则跳过 |
| 实际窗口 | [检查与几何数据](assets/2026-11-25-message-markdown/window-9/markdown-checks.json)确认 1440px 和 760px 窗口、表格、文本／PDF 预览、图片解码、Esc 焦点返回及刷新历史 |
| 窗口诊断 | [诊断](assets/2026-11-25-message-markdown/window-9/renderer-diagnostics.json)无页面异常、控制台错误或接口错误；[进程与数据清理](assets/2026-11-25-message-markdown/window-9/fixture-cleanup.json)通过 |
| 签名包内验收 | [四组全部通过](assets/2026-11-25-message-markdown/package-gates.json)：消息排版、工作区、输入框控件、长任务；[包内消息检查](assets/2026-11-25-message-markdown/packaged-markdown-layout/markdown-checks.json)与[无错误诊断](assets/2026-11-25-message-markdown/packaged-markdown-layout/renderer-diagnostics.json)可复核 |
| 安装与数据 | 已安装构建 `20261125191416`；[安装回执](assets/2026-11-25-message-markdown/installation.json)确认 388 条消息、174 项分工及配置、知识、文件摘要均保持一致，正式进程正常运行 |
| 独立交付复核 | [交付检查](assets/2026-11-25-message-markdown/delivery-review.json)核对实际安装包、源码指纹、签名、报告链接及本轮 13 组隔离窗口的清理 |

窗口脚本的早期失败及清理回执保留在同名证据目录的 `window-1` 至 `window-8`。修订内容涉及侧栏隐藏控件、分段正文定位、测试文件类型，以及 Electron 调试协议未返回响应体的取证方式；最终通过原消息文件接口读取合成文件，不放宽权限或内容安全策略。下载验证确认文件内容、下载链接及文件名，没有自动操作系统另存为窗口。

安装后，一份未由本轮修改的执行提示测试脚本发生更新，所以工作区全量摘要不再与构建时完全一致。[原始失败复核](assets/2026-11-25-message-markdown/delivery-review-initial.json)保留；[差异记录](assets/2026-11-25-message-markdown/post-build-test-change.json)确认仅这一文件变化，且它未进入客户端包、也未参与本轮四组验收分支。最终复核分别记录产品输入一致与测试脚本差异，不修改原构建回执。

## 未完成的复核

安装后尝试读取正式窗口时，电脑处于锁屏状态，CUA 无法继续，因此没有声称正式窗口已目视确认。[观察记录](assets/2026-11-25-message-markdown/installed-observation.json)保留这一限制；如需继续这一步，需要先解锁 Mac。安装包与正式安装文件的摘要已经一致，本文截图来自同一安装包的隔离窗口。

## 用户怎么自己复核

打开包含中文加粗和文件链接的消息，观察标签是否加粗、文件链接后面的文字是否仍在同一基线。点开文本文件或 PDF，按 Esc 关闭后，键盘焦点应返回原链接。

开发者可在已安装仓库依赖的本机执行以下命令。证据目录必须使用一个尚不存在的新路径，脚本不会覆盖已有结果。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite markdown --evidence-dir /tmp/dravion-markdown-review-new
python3 docs/reports/assets/2026-11-25-conversation-management/verify-window.py --root /Users/dragonfly/codeproject/Dravion --app /Applications/Dravion.app --suite markdown-layout --output /tmp/dravion-markdown-window-new
```

## 参考

实现与来源可从以下入口复核：[ChatMarkdown](../../third_party/openmausbot-ui/src/components/ChatMarkdown.tsx)、[文件预览样式](../../apps/desktop-client/renderer/message-file-preview.css)、[源码检查](assets/2026-11-25-message-markdown/source-review.json)、[DSH 原始来源与摘要](../../third_party/openmausbot-ui/shared/dsh/source-manifest.json)、[来源登记](../source-provenance.md)。完整交付回执见 [U 阶段完成记录](../milestones/U-universal-desktop.md#message-markdown-20261125)。
