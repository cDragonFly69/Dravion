# 聊天留白、原生过程与附件预览报告

日期：2026-11-20。范围：U 桌面聊天增量。状态：开发源码与隔离验收完成。

## 1. 结论

聊天留白、金色执行状态、Bot 视线和消息文件预览已完成开发与隔离验收，原生过程和阶段资料共用实际工具回执。输入图片仍因执行器能力未接通而禁止发送，本批没有替换日常安装的应用。

## 2. 做完了什么

聊天末尾与输入区之间使用独立的 2rem（32 px）留白，“直接执行”在浅深色界面均使用金色。侧栏与聊天顶部的 Bot 都能跟随窗口内鼠标移动；隐藏、减少动态或卸载时停止。已读历史工具失败不再持续覆盖当前状态，新执行优先，手选表情保留。

DSH／Claude 的文件写入、Claude 未附 status 的工具终态和 DSH 实际读取图片的回执统一处理，公开过程与阶段资料使用同一结果。文件结果按回执完成顺序合并，并按执行尝试隔离；公开过程保留原事件顺序。失败或缺少终态的写入不会成为成功产物。

聊天中的图像链接显示缩略图并可打开大图；文本和 PDF 使用预览对话框，HTML／Markdown 沿用已有预览。文件入口只接受该原生消息精确引用且位于冻结工作目录内的文件，或有成功产物回执的文件，继续经过既有符号链接、权限和大小边界。

本轮用 REA 和 Craft 对本机 Muyu 做静态调查，参考附件状态、工具结果和产物反馈；产品没有复制 Muyu 私有源码。文件引用解析复用 Apache-2.0 OpenMausBot 的既有实现，放在 `third_party/openmausbot-ui/shared/message-file-references.ts`。

消息文件入口位于 `apps/desktop-client/host/message-file.ts`，预览适配位于 `apps/desktop-client/renderer/message-file-preview.tsx` 与 `apps/desktop-client/renderer/message-file-preview.css`。回执归一化位于 `apps/desktop-client/host/workspace-tool-receipts.ts`；Bot 继续使用既有状态和头像组件。

## 3. 尚未完成与范围限制

输入图片可以附加和预览，但当前执行器 images 能力没有接通，界面明确提示并禁止发送。完成这项能力需要实现执行器契约并取得真实调用证据；本批没有把可预览记作模型已读图，当前无需用户补充操作。

冻结工作目录之外的旧临时文件，如果没有成功产物回执，仍会被拒绝。这是现有文件授权边界；模型文字里提到路径不会取得读取权限。

原生过程只展示公开事件与实际工具回执，不承诺完整隐藏推理。浏览器验收使用合成执行器，未调用真实模型；也没有本批正式安装包、Windows／Linux 实机或安装后桌面壳的验收证据。这些范围需分别验证，打开现有日常应用不能复核本轮源码。

## 4. 证据

以下结果来自最终源码的测试、独立构建和浏览器验收，原始结论均保存在报告同名资产目录。文档会话核对结果与指纹，没有重复运行产品测试。

| 检查 | 结果 | 永久证据与范围 |
| --- | --- | --- |
| 后端定向测试 | 4 文件、250 项通过，2.88 秒 | [测试摘录](assets/2026-11-20-chat-native-feedback/backend-tests.txt)，覆盖消息文件、投影、Workspace 与回执 |
| renderer 定向测试 | 21 文件、371 项通过，2.27 秒 | [测试摘录](assets/2026-11-20-chat-native-feedback/renderer-tests.txt)，覆盖界面逻辑 |
| 桌面类型检查 | 通过 | [类型检查记录](assets/2026-11-20-chat-native-feedback/typecheck.txt)，完整桌面 tsconfig |
| 根目录 npm run verify | 1,293 项通过、10 项跳过，16.04 秒；103 文件通过、3 文件跳过 | [全仓记录](assets/2026-11-20-chat-native-feedback/workspace-verify.txt)，架构清单已正常重建 |
| 独立 renderer／host 构建 | 通过；Vite 16.98 秒，host 660 个输入指纹一致 | [构建与源码指纹](assets/2026-11-20-chat-native-feedback/build-and-source-checks.json) |
| 浏览器 smoke | 8 组通过，退出码 0 | [浏览器记录](assets/2026-11-20-chat-native-feedback/browser-checks.json)，真实浏览器与 Runtime，合成执行器 |

后端的 MaxListenersExceededWarning 和 Vite 的既有大 chunk 警告均保留。后端补录包含确切命令、60 秒进程组硬超时与退出码 0，总墙钟时间为 3.43 秒。各组测试存在重叠，不能相加为新增总数；全仓结果也包含共享工作区其他任务的改动。

浏览器实测浅深色的末条消息与输入框间距均为 50.5 px，其中独立 padding 为 32 px；1000 px 高视口内，输入框底部位于 984 px。金色状态的文字对比度分别为 5.12:1 和 5.61:1。侧栏及顶部 Bot 的眼睛变换值均随鼠标改变，减少动态时采样 5 帧只有 1 个唯一帧。

该验收执行了 2 次合成调用，真实模型调用为零，页面异常和被阻止的外部请求均为零。它覆盖图片缩略图与大图、Esc 关闭与焦点恢复、冻结目录内精确文本引用、实际文件及图片回执、窄窗口和图片发送能力提示。PDF／HTML 的实际查看器行为没有单独列为这八组中的浏览器通过项。

验收前后 renderer SHA-256 均为 `d7cc6e477512f131cc14e6ce7eca52feaaa7281075676524157dad09932d5016`。完整文件指纹与独立 host／preload 指纹见构建记录。

浅色聊天和图片预览展示本批界面。截图中的会话与文件均为隔离样本。

![浅色聊天的末尾留白和金色直接执行状态](assets/2026-11-20-chat-native-feedback/chat-light.png)

![聊天中的图片大图预览](assets/2026-11-20-chat-native-feedback/image-preview.png)

其他截图包括[深色聊天](assets/2026-11-20-chat-native-feedback/chat-dark.png)、[文本预览](assets/2026-11-20-chat-native-feedback/text-preview.png)、[原生工具回执](assets/2026-11-20-chat-native-feedback/native-tool-receipts.png)、[Bot 视线](assets/2026-11-20-chat-native-feedback/bot-pointer.png)、[输入图片预览](assets/2026-11-20-chat-native-feedback/input-image-preview.png)、[图片能力提示](assets/2026-11-20-chat-native-feedback/attachment-preview-and-capability.png)和[窄窗口](assets/2026-11-20-chat-native-feedback/chat-narrow.png)。九张截图的 SHA-256 均在最终记录中，旧失败截图已移除。

[最终检查记录](assets/2026-11-20-chat-native-feedback/final-checks.json)保留验收退出码、源码审查范围、截图指纹及清理结果。本次 Chrome、宿主、Runtime 和夹具目录均已关闭或移除，没有残留调试进程；REA 临时提取目录也已清理。

Muyu 2.0.0 的[安全参考摘要](assets/2026-11-20-chat-native-feedback/reference-analysis.json)保留三个 Craft 输入、八个定向阅读文件及四份工具记录的指纹。Craft 的 complete 只针对各自单个输入文件，REA 完成提取也不证明运行行为；永久证据没有复制私有源码、用户数据或完整窗口记录。

## 5. 自己复核

复核需要本次源码、Node.js 22 或以上、已安装的仓库依赖（含 Vite、tsx 和 Playwright）、Python 3，以及本机已安装的 Google Chrome。脚本使用 Chrome channel，不会下载 Chromium。先构建独立渲染目录，再执行验收；复核截图写入构建目录，保留本次永久证据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm exec -w @dravion/desktop-client -- vite build --outDir .build/chat-native-feedback/renderer
DRAVION_SMOKE_RENDERER=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/chat-native-feedback/renderer \
DRAVION_SMOKE_OUTPUT=/Users/dragonfly/codeproject/Dravion/apps/desktop-client/.build/chat-native-feedback/recheck \
npx tsx apps/desktop-client/scripts/smoke-chat-native-feedback.ts
```

脚本创建隔离 Workspace 与临时文件，在 finally 中关闭本次 Chrome、宿主和 Runtime，并删除夹具目录。定向测试与全仓复核可用下列命令；每条命令各有 60 秒进程组硬上限，超时明确退出。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 - <<'PY'
import os
import signal
import subprocess

commands = [
    ["npm", "exec", "-w", "@dravion/desktop-client", "--", "vitest", "run", "--config", "vitest.config.ts",
     "test/server.test.ts", "test/projection.test.ts", "test/workspace-runtime.test.ts", "test/workspace-tool-receipts.test.ts"],
    ["npm", "run", "test:notices", "-w", "@dravion/desktop-client"],
    ["npm", "run", "typecheck", "-w", "@dravion/desktop-client"],
    ["npm", "run", "verify"],
]
for command in commands:
    process = subprocess.Popen(command, start_new_session=True)
    try:
        result = process.wait(timeout=60)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
        raise SystemExit(f"60 秒超时：{command}")
    if result:
        raise SystemExit(result)
PY
```

## 6. 参考

本批继续使用现有 Workspace 业务权威、消息身份与文件边界，需求和阶段状态可从以下记录追溯。

- [本轮需求](../requirements.md)与 [U 阶段记录](../milestones/U-universal-desktop.md#chat-native-feedback-20261120)。
- [源码来源登记](../source-provenance.md)与[静态参考证据](assets/2026-11-20-chat-native-feedback/reference-analysis.json)。
- [上一批账号、翻译与竖栏报告](2026-11-19-muyu-muse-integration.md)。

共享工作区与其他会话的知识库、长程任务及员工功能改动保留，本报告只归纳本批聊天反馈工作。
