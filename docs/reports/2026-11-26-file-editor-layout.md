# 文件查看、紧凑输入框与会话待答提示

## 一句话结论

新版已安装并正常重开。可以在中央标签或右栏平铺阅读文件。Bot 需要用户回答时，可以从侧栏找到对应会话，点选项或输入自己的回答，接续原来的工作。

## 做完了什么

这次按原会话的六项需求逐一核对。

1. 中央文件标签和右栏预览共用平铺的源码查看器。路径、正文和底栏分开，横向阅读长行时行号固定，纵向滚动长文时仍能找到复制入口。
2. 输入框默认最大宽度为 896 px，短草稿约三行高。长草稿可以继续增长，达到高度上限后在编辑区内滚动。翻译开关位于底部工具栏。
3. Claude 侧栏、会话标签和欢迎页使用同一个透明橙色放射星标。用户选择的自定义头像继续优先。
4. 消息中的工作空间外 JSON 在右栏显示完整路径。点击“打开此文件”后由系统确认读取，取消可以重试，打开后可下载原文。文件丢失或受保护时显示具体原因。
5. 侧栏员工显示“需要输入”和待答数，顶部标签及会话列表显示各自的待答数。点击员工直达原会话，选择或自由输入会接续原问题，提交后普通聊天草稿仍然保留。
6. 顶部标签右端和相邻空隙纳入控件区。点击当前标签时直接保留当前会话，标题栏其余空白仍可拖窗。

## 验证范围

原生宿主的隔离回归复现了旧一轮已回答却仍显示待回执的问题。修复后，回答继续使用同一任务和原生会话，续跑完成后员工回到空闲。投影测试还覆盖已读但未答、同一员工的多个会话、私人助手，以及项目内两个分工使用相同问题标识。

标签问题在原图标出的位置检查按下、松开、原生拖动命中和会话切换请求。旧版静止点击时页面坐标保持稳定，空隙却命中拖窗，点击已有标签也会重复请求切换。窗口回归使用 Chromium 指针事件，未另行模拟 macOS 系统级鼠标拖动。

## 证据

候选包的中央查看器使用 180 行文件验证横向和纵向滚动。外部 JSON 先取消、再确认，最终落盘 132 字节，内容与源文件逐字节相同。399 px 宽的右栏工具区实测高 63 px。隔离脚本选择原生确认框的按钮，读取和保存使用实际磁盘。[文件查看记录](assets/2026-11-26-file-editor-layout/final/workspace-files.json) · [外部文件记录](assets/2026-11-26-file-editor-layout/final/message-files.json) · [外部 JSON 截图](assets/2026-11-26-file-editor-layout/final/external-file-dark.png)

![工作空间文件在中央标签平铺显示](assets/2026-11-26-file-editor-layout/final/workspace-files-light.png)

标准宽度下，三行草稿的编辑区为 80 px。十二行草稿增长到 132 px，内部内容高 268 px，可以滚动。浅深色、窄窗以及星标的路径、色值和透明背景均在窗口中核对。[尺寸记录](assets/2026-11-26-file-editor-layout/final/welcome-geometry.json) · [Claude 欢迎页](assets/2026-11-26-file-editor-layout/final/welcome-day-light.png)

同一员工的两个会话分别用选项和自由文字回答。两次都只生成一条回答，继续执行的尝试留在原会话，同步清除对应标号。隔离执行器复用原生连接协议，全程没有调用在线模型。[回答回执](assets/2026-11-26-file-editor-layout/final/conversation-questions.json) · [回答后窗口](assets/2026-11-26-file-editor-layout/final/question-answered.png)

![选项、补充回答、普通草稿和待处理标号](assets/2026-11-26-file-editor-layout/final/question-text.png)

单标签和多标签窗口分别检查标签右端、加号前空隙以及相邻标签间隙。按下、抬起前后的窗口、消息区、输入框位置一致，重复切换请求为零。[修复前命中记录](assets/2026-11-26-file-editor-layout/final/label-pointer-before.json) · [修复后命中记录](assets/2026-11-26-file-editor-layout/final/conversation-tabs-pointer.json)

整仓 2,105 项通过，10 项按原配置跳过。聊天界面 858 项、员工侧栏 48 项分别通过，Swift 的 9 项测试覆盖 Claude 问题事件、Codex 中断交还、选项说明和历史身份。另行启用原生宿主集成用例，核对同一会话续跑和员工空闲。[测试回执](assets/2026-11-26-file-editor-layout/final/tests.json)

macOS 构建 `20261126194931` 通过严格签名验证。安装前后 402 条消息、181 项分工，以及配置、知识和附件的摘要一致，主进程与原生宿主已正常启动。签名后调整了三份包外下载验收脚本，核对了改动清单、应用归档和宿主哈希。[构建记录](assets/2026-11-26-file-editor-layout/final/build.json) · [安装回执](assets/2026-11-26-file-editor-layout/final/installation.json) · [验收脚本摘要](assets/2026-11-26-file-editor-layout/final/acceptance-script-changes.json)

候选包和正式安装版各通过五组窗口验收。安装版复测得到相同的下载内容、草稿尺寸和待答状态。每个测试窗口都正常退出，并清理了本次临时工作区。[候选包验收](assets/2026-11-26-file-editor-layout/final/candidate-windows.json) · [安装版实测](assets/2026-11-26-file-editor-layout/final/installed-windows.json)

## 自行复核

在 Dravion 的“员工”页打开会话，点击右上文件夹，选择一个项目文件即可在中央查看。切回会话后，普通聊天草稿仍在。Bot 询问选择时，先切到其他会话，再点带“需要输入”的员工，便能返回发问处。

已安装仓库依赖的 macOS 可在仓库根目录复跑五组窗口验收。命令使用临时工作区，并把截图和回执写到新目录。

```sh
python3 docs/reports/assets/2026-11-26-file-editor-layout/verify-windows.py \
  --app /Applications/Dravion.app \
  --expected docs/reports/assets/2026-11-26-file-editor-layout/final/build.json \
  --output "/private/tmp/dravion-file-editor-check-$(date +%s)" \
  workspace-files conversation-welcome message-files conversation-questions conversation-tabs
```

## 参考

需求及阶段记录可追溯到 D 桌面客户端。交互复用已有的问题卡、源码查看器和原生执行器。[需求记录](../requirements.md#file-editor-layout-20261126) · [阶段记录](../milestones/D-desktop-client.md#file-editor-layout-20261126) · [问题投影](../../apps/desktop-client/shared/conversation-questions.ts) · [回答入口](../../apps/desktop-client/renderer/ConversationQuestions.tsx)
