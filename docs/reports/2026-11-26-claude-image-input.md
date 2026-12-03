# Claude 图片发送与附件信息修复

日期：2026-11-26。范围：U 统一桌面客户端，R29／R82／R96。

## 一句话结论

Claude 图片发送和附件信息排列已修复并安装到本机。图片可直接发送，文件格式和大小保持同一行，预览与历史读取正常。

## 做完了什么

原来界面与宿主只开放 Codex 图片输入，Claude 执行器只传纯文本，因此上传成功后仍无法发送。现在原生 Claude CLI 和已绑定订阅账号都发送包含真实图片的用户消息，新会话和续接会话均可用。上传目录、数量、大小及摘要校验继续生效，图片不会被悄悄替换成文字路径。

图片和文件卡片在一行内显示格式与大小，例如 PNG · 5.9 KB；上传中时同一位置显示进度状态。预览、移除、发送后清空，以及历史图片读取沿用现有流程。没有调整模型与思考等级的控件。

## 验证边界

协议验收使用本机官方 Claude CLI 2.1.319 和真实原生宿主，但接口响应由隔离回环服务提供，没有调用用户账号在线推理。它验证图片字节实际进入请求，不代表所有第三方供应商或模型都支持视觉。尚未接入的执行器、任务派发与独立文本翻译继续拒绝图片。

## 证据

测试和构建证据保存在本报告同名目录。发送、续接和已修改图片拒绝均有可复现记录。

最新专项验证通过宿主 370 项、模型菜单 127 项、输入工作区 12 项测试，整仓验证通过 1,968 项、跳过 1 项。安装版实际窗口的 19 项检查通过，包含本轮 5 项附件检查；初轮两个脚本断言按实际协议回执与预览可访问名称修正，窄窗历史预览先正常收起自动打开的产物侧栏。

本轮复用同工作区翻译任务生成的签名包 `20261126001339`，独立核对其 4,301 个构建输入全部与本轮验收源码一致。已安装到 `/Applications/Dravion.app`，严格签名、包与原生宿主摘要一致，安装前后聊天、分工、配置、知识库及附件摘要保持。正式安装版的原生宿主再次通过真实 Claude CLI 回环接口验证，测试进程与数据均已清理。

下图为安装版截图局部，图片为隔离测试像素，重点展示格式和大小的排列。

![深色附件信息](assets/2026-11-26-claude-image-input/attachments-dark-preview.png)

![浅色附件信息](assets/2026-11-26-claude-image-input/attachments-light-preview.png)

- [宿主测试](assets/2026-11-26-claude-image-input/unit/host.log)与[原生执行器测试](assets/2026-11-26-claude-image-input/unit/core.log)覆盖输入内容、会话复用与原有 Codex 参数。
- [原生附件边界](assets/2026-11-26-claude-image-input/unit/native.log)覆盖 Claude／Codex、文件变化、重复、大小及只允许文本的调用。
- [实际 Claude 协议回执](assets/2026-11-26-claude-image-input/protocol-verified/native-cli.json)固定主机和 CLI 摘要、输入图片摘要与两轮执行结果；[清理记录](assets/2026-11-26-claude-image-input/protocol-verified/cleanup.json)证明隔离宿主、端口和临时目录已关闭。
- [专项验证](assets/2026-11-26-claude-image-input/chat-regression/verification.json)、[整仓验证](assets/2026-11-26-claude-image-input/repository/verification.json)与[类型检查及构建](assets/2026-11-26-claude-image-input/build/verification.json)记录实际命令与结果。
- [开发窗口](assets/2026-11-26-claude-image-input/ui-final/result.json)、[元信息几何检查](assets/2026-11-26-claude-image-input/ui-final/attachments-checks.json)与[进程清理](assets/2026-11-26-claude-image-input/ui-final/fixture-cleanup.json)确认格式和大小同基线、无溢出，且预览和发送均经过真实交互。
- [安装版窗口](assets/2026-11-26-claude-image-input/installed-ui/result.json)、[安装版协议](assets/2026-11-26-claude-image-input/installed-protocol/native-cli.json)、[构建记录](assets/2026-11-26-claude-image-input/package/build.json)、[安装记录](assets/2026-11-26-claude-image-input/installation.json)与[最终核验](assets/2026-11-26-claude-image-input/delivery.json)固定本机实际交付状态。

## 用户怎么自己复核

打开 Claude 会话，粘贴或选择一张图片，检查下方是否显示 PNG · 文件大小，再点击图片预览。输入文字或直接发送图片，确认消息进入会话；重启后仍能打开已发送的图片。

开发者在仓库根目录可运行 `DRAVION_NATIVE_HOST=<已构建宿主绝对路径> node --import tsx apps/desktop-client/scripts/smoke-native-claude-images.ts`；前置条件为已安装 Claude CLI。脚本只用隔离目录与本机回环服务，不读取真实账号凭据。

## 参考

本轮需求见[需求记录](../requirements.md#claude-image-input-20261126)，完整记录见[U 阶段](../milestones/U-universal-desktop.md#claude-image-input-20261126)。实现位于 `apps/desktop-client/host/image-inputs.ts`、`apps/desktop-client/host/workspace-claude-agent.ts`、`platforms/desktop/Sources/RelayCore/ImageInput.swift` 和 `third_party/openmausbot-ui/src/components/ComposerAttachments.tsx`；来源沿用[登记](../source-provenance.md)。
