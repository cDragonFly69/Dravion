# U 桌面执行过程扫光与文件预览修复

日期：2026-11-13。范围：WorkBuddy 分享续作，以及 R27／R53／R55／R82／R89／R93 的过程呈现、文件预览与私人 Bot 连接。

## 1. 一句话结论

Mac 新版已经安装并正常启动。执行中的公开阶段说明和工具标题会扫光，结束后停止，过程保留在聊天历史；生成图片和文档可以在右栏查看。私人 Bot 已改用用户选择的 DeepSeek Harness，真实的新会话和续接均返回成功。

## 2. 做完了什么

**能看见正在做什么。** Codex 提供的公开阶段说明按事件顺序显示在工具步骤之间，最新执行文字和正在运行的工具标题使用原有文字扫光。最终回复、失败或停止后不再扫光；重载仍保留过程。系统开启减少动态效果、窗口失焦或内容离屏时沿用既有暂停规则。实现集中在 [公开过程组件](../../apps/desktop-client/renderer/chat-progress.tsx) 与 [消息投影](../../apps/desktop-client/host/projection.ts)。

**生成文件可以直接查看。** 当前会话新生成的图片、Markdown、文本和 PDF 自动打开右栏，同名文件更新后读取新版本。可以按 Esc、点击关闭，再从聊天顶部“生成文件”重开；Markdown 中记录过的相对图片和 PDF 链接也能查看。右栏遮住原浏览器时保留它的标签、输入及控制状态。实现位于 [文件预览](../../apps/desktop-client/renderer/artifact-preview.tsx)。

**历史不会误弹、文件不会串会话。** 成功文件回执固定执行时的路径，读取接口按具体会话授权。打包验收发现迟到的会话通知可能覆盖另一会话的文件列表，现已在既有 Bot 和群状态更新边界修复；切回历史只恢复列表，不自动弹出旧报告。相关代码位于 [宿主读取接口](../../apps/desktop-client/host/server.ts)、[Bot 状态](../../third_party/openmausbot-ui/src/state/store.tsx) 和 [群状态](../../third_party/openmausbot-ui/src/state/room-frames.ts)。

**私人 Bot 继续使用 DeepSeek。** 已将其连接改为 DeepSeek Harness，模型为 `deepseek/deepseek-flash`，界面显示 DeepSeek V4.1 Flash，思考等级保持默认。隔离的真实客户端验证连续两轮分别返回 `RELAY_NATIVE_OK` 和 `RELAY_RESUME_OK`，使用同一原生会话；没有向用户私人聊天添加测试消息。

## 3. 没做完什么

本轮 Mac 范围已交付，以下是当前能力边界，无需额外确认才能使用新版。

Office 文件尚未接入内嵌渲染，面板会明确提示并提供下载。超过 8 MB 的文件会明确报错；读取失败不会显示成成功。公开步骤取决于执行器实际提供的事件，普通问候可能只有最终回复，不补造步骤或展示私有推理。

Windows 没有在本轮进行实机验收，因此这里的安装与界面结论只适用于 Mac。安装包通过 Apple Development 签名校验，未做公证。

## 4. 证据

测试证明投影、会话归属、文件读取与生命周期规则；签名包隔离验收证明真实 Electron 窗口中的交互。界面夹具不调用真实模型，DeepSeek 的真实连接结果单独记录，二者不混用。

| 验证范围 | 结果 |
| --- | --- |
| 仓库 `npm run verify` | 55 个测试文件、619 项通过；测试阶段 14.83 秒，边界、许可、架构与类型检查通过 |
| 桌面宿主 | 26 个测试文件、371 项通过 |
| 文件预览、会话归属、公开过程 | 3 个测试文件、19 项通过 |
| RelayCore 文件回执、图片、过程 | 3 个套件、35 项通过 |
| 原生桌面宿主 | 7 个套件、70 项通过 |
| 签名包文件与扫光验收 | 8 组检查通过 |
| 签名包原功能回归 | 11 组检查通过，含图标、头像、两轮聊天、历史和浏览器 |

以上范围可能重叠，不相加为一个测试总数。原始结果摘要见 [test-results.txt](assets/2026-11-13-workbuddy-progress-preview/test-results.txt)，各项边界见 [verification.json](assets/2026-11-13-workbuddy-progress-preview/verification.json)。完整构建与测试日志留在 `/tmp/dravion-workbuddy-followup.w43DP5/`，随临时目录清理；复核所需的结果、图片与安装信息已复制到本报告的仓库证据目录。

### 扫光与历史

下面来自签名包的隔离窗口。截图显示公开说明与工具步骤；[动态采样](assets/2026-11-13-workbuddy-progress-preview/artifact-checks.json)另行证明扫光背景位置从 `168.167%` 变为 `128.365%`，完成后正在运行的过程行与工具扫光均为零。静态截图本身不作为动画移动的证明。

![执行中显示公开说明与工具扫光](assets/2026-11-13-workbuddy-progress-preview/tool-progress-light.png)

历史重载后四条公开说明仍然存在，旧文件不自动弹出。点击“生成文件”才重开第二版报告，深色效果如下。

![深色历史与第二版报告](assets/2026-11-13-workbuddy-progress-preview/artifact-history-dark.png)

### 图片与 PDF

夹具实际写入文件，再经宿主接口读取。图片成功解码，Markdown 的相对图片和表格可见；PDF 查看器实际显示正文，下载返回 `application/pdf`、attachment 文件名和 `%PDF-` 内容签名。

![生成图片自动预览](assets/2026-11-13-workbuddy-progress-preview/artifact-image-light.png)

![PDF 在右栏显示正文](assets/2026-11-13-workbuddy-progress-preview/artifact-pdf-light.png)

完整逐项结果见 [文件与过程验收](assets/2026-11-13-workbuddy-progress-preview/packaged-artifacts.json) 和 [原功能回归](assets/2026-11-13-workbuddy-progress-preview/packaged-baseline.json)。所有本次隔离窗口、进程及测试数据均已清理。

### 安装与真实连接

安装版本为 `0.1.0`，构建号 `20261113115554`。安装版与验收包的 `app.asar` SHA-256 一致：`4facec75b8ce6bf20e6844d8247b730ccd4a2cf0bef94c37c39b490391860cf4`。安装前正常退出旧版，暂存副本通过签名校验后替换；旧版保留为可恢复备份，安装程序不写业务数据。

安装、备份位置和原生宿主摘要见 [installation.json](assets/2026-11-13-workbuddy-progress-preview/installation.json)。启动后主进程及原生宿主正常，没有调试参数，界面确认私人 Bot 的 DeepSeek 配置和空待回复队列，见 [安装版复核](assets/2026-11-13-workbuddy-progress-preview/installed-ui-check.json)。真实两轮连接耗时 4.34 秒，脱敏结果见 [deepseek-connection.json](assets/2026-11-13-workbuddy-progress-preview/deepseek-connection.json)。

## 6. 怎么自己复核

直接打开安装好的 Dravion，给 Codex 或 Bot 一项会读取、修改或生成文件的具体任务。观察公开说明和工具标题在执行时扫光、结束后静止；生成图片或文档后，关闭右栏，再点击“生成文件”，并切换聊天检查历史。只有执行器实际发出的公开事件才会显示为步骤。

自动复核需要 macOS Apple Silicon、已安装的新版应用，以及本仓现有 Node/npm 依赖。以下命令使用隔离数据和本地夹具，不调用真实模型，也不向私人聊天发消息；脚本在 60 秒内结束并清理本次进程。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/tmp/dravion-artifacts-review \
node apps/desktop-client/scripts/smoke-electron.mjs --artifacts

codesign --verify --deep --strict /Applications/Dravion.app
```

## 7. 参考

需求与实现沿用既有桌面入口和执行权威，没有增加另一套 Agent Loop、消息存储或文件授权路径。

- [需求补充](../requirements.md)：2026-11-13 公开过程说明、文字扫光与生成文件预览。
- [U 阶段完成记录](../milestones/U-universal-desktop.md#公开阶段说明文字扫光与生成文件预览完成记录2026-11-13)。
- [来源登记](../source-provenance.md)及 [OpenMausBot 适配说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)。
- [共享文件 schema](../../apps/desktop-client/shared/artifacts.ts)、[成功回执](../../platforms/desktop/Sources/RelayCore/Workforce/TurnChanges.swift)、[原生进度](../../platforms/desktop/Sources/RelayCore/Workforce/WorkforceProgress.swift)。
- [可重复的 Electron 验收](../../apps/desktop-client/scripts/smoke-artifacts.mjs)及 [会话竞态回归](../../apps/desktop-client/renderer/artifact-thread.test.ts)。

代码保留在已有 `desktop/scheduler-visuals` 分支。没有提交或推送，保留了工作区中其他任务的已有改动。
