# U 功能与动效慢速验收录屏

日期：2026-11-14。范围：U 桌面客户端，细化 R27／R53／R61／R82／R89，并演示既有文件、协作与本机功能。

## 1. 一句话结论

已用隔离 mock 数据重新操作实际 App，录成约六分半钟的连续功能演示。关键详情留有阅读时间，包含头像、输入反馈、轨迹飞线和交接纸飞机，可直接播放复核。

## 2. 做完了什么

视频保留完整窗口，分辨率为 1552 × 1072，与用户提供的参考录屏相同。实际时长 6 分 35.59 秒，文件约 27.34 MB；没有缩放、调色、补帧或加速，只无损封装为 MP4 并剪掉系统录制末尾的空等。

演示分为 18 段。输入逐字显示，常规操作前的光标提示约 1.1 秒，主要阅读页停留 8 秒，日志和差异详情停留 10 秒。片头、片尾和章节卡均明确标注 mock。

- 执行过程：进度、工具输入输出、模型警告、重连次数、历史重载与最终失败。
- 聊天与文件：五种头像的招呼动作、空发送反馈、流式回复、图片与报告、PDF、五个文件的变更及重命名和删除差异。
- 协作与动效：建立隔离项目群并汇总，实际任务事件产生飞线，改派任务产生运动中的纸飞机，暂停和继续动画。
- 本机功能：真实 PTY 命令、多标签和高度调整，知识笔记写入与读回，七类本地插件及权限说明，Token 与账户额度样例。

这些步骤复用现有隔离验收脚本和原生宿主，没有另做展示页面。mock 控制执行器回复与连接事件；本地文件操作、项目分工、任务事件、终端和知识写入实际发生在本次临时目录中。

## 3. 验证边界

完整录制、预演和媒体校验已完成。总仓库 `npm run verify` 在应用测试阶段触及 60 秒硬上限；边界、许可、架构、脚本测试和类型检查此前已通过。单独运行 `npm test` 仍在 60.02 秒中止，没有取得完整应用测试结论。日志未给出可确认的超时根因，本轮未把该检查记为通过，也未修改无关后端代码。

录屏使用现有安装包，不包含真实模型、远程 MCP、在线网站、麦克风或 Windows 实机验收。随后反馈的浏览器 HTTP 401 与页面加载超时需要独立复现和修复，不能由这份 mock 录屏证明已经解决；录屏本身无需用户补充操作。

## 4. 证据

以下视频是 macOS 对本次隔离 App 窗口的连续录制，包含 Electron 原生 PDF 子视图。MP4 内嵌章节，另有[分段时间表](assets/2026-11-14-acceptance-walkthrough/chapters.txt)。

![Dravion 功能与动效验收](assets/2026-11-14-acceptance-walkthrough/dravion-acceptance.mp4)

本轮使用已安装的 Dravion 0.1.0，构建号 20261113184652。没有重新构建或替换应用。以下结果分别证明操作、媒体与资源清理，不能互相代替。

| 证据 | 本轮结果 |
| --- | --- |
| [完整录制验收](assets/2026-11-14-acceptance-walkthrough/result.json) | 15 项功能检查及 3 项异常／资源清理检查通过 |
| [预演结果](assets/2026-11-14-acceptance-walkthrough/rehearsal-result.json) | 相同流程取消阅读停留后通过 |
| [节奏与章节](assets/2026-11-14-acceptance-walkthrough/recording.json) | completed=true，rehearsal=false，在线模型调用为 false |
| [系统录制结果](assets/2026-11-14-acceptance-walkthrough/native-recording.json) | 独立窗口录制，正常退出 0，未丢弃 |
| [媒体校验](assets/2026-11-14-acceptance-walkthrough/media-verification.json) | H.264，12193 帧，完整解码无错误；分辨率与颜色元数据保留 |
| [检查摘要](assets/2026-11-14-acceptance-walkthrough/validation.json) | 录制、抽帧核对通过；根应用测试超时单独记录 |
| [源码语法检查](assets/2026-11-14-acceptance-walkthrough/script-checks.json) | 6 个脚本及 2 份 JSON 夹具通过 |
| [安装与清理](assets/2026-11-14-acceptance-walkthrough/install-and-cleanup.json) | 本轮 App 进程组、CDP 端口与录屏退出；正式 App 保留 |

下面两张图直接从交付 MP4 抽取，分别展示真实右栏差异与交接动画的一帧。工具、PDF、知识库与结束页的抽帧也保存在同一证据目录。

![文件差异](assets/2026-11-14-acceptance-walkthrough/frame-04-file-diff.png)

![交接纸飞机](assets/2026-11-14-acceptance-walkthrough/frame-05-handoff-plane.png)

## 6. 怎么自己复核

播放上方视频即可检查节奏和实际界面。需要重新录制时，前置条件是 macOS、已安装的 Dravion、本仓库依赖和屏幕录制权限；导出还需本机已有的 ffmpeg／ffprobe。请为每次录制使用新的输出目录，避免覆盖证据。

在仓库根目录执行以下命令。普通 smoke 仍有 60 秒上限；慢速全流程录制单独限时 720 秒，系统原始录像固定录 600 秒。操作结束后需等待系统自然封装，不能中途终止。

```sh
DRAVION_SMOKE_OUTPUT=/tmp/dravion-walkthrough-new node apps/desktop-client/scripts/record-acceptance.mjs
node apps/desktop-client/scripts/finish-acceptance-recording.mjs /tmp/dravion-walkthrough-new /tmp/dravion-walkthrough-export-new
```

只预演流程时给第一条命令加 `--rehearse`；只验证录屏可用性时使用 `--calibrate`。这两个模式均不能作为完整正式录像交付。正式输出目录中的失败信息会保留，脚本不会将失败录制导出成通过结果。

## 7. 参考

需求记录见[执行器日志收纳需求](../requirements.md)，原始完成记录见[U 阶段文档](../milestones/U-universal-desktop.md)。录制入口为 `apps/desktop-client/scripts/record-acceptance.mjs`，流程为 `record-execution-notices.mjs` 与 `walkthrough-features.mjs`，系统捕获与导出分别为 `native-window-recording.mjs`、`finish-acceptance-recording.mjs`。

节奏和演示内容保存在 `apps/desktop-client/test/fixtures/execution-notices-demo.json`、`acceptance-walkthrough.json`。复用现有 smoke 场景与定位器，未引入外部源码。临时试录和长日志留在 `apps/desktop-client/.build/acceptance-walkthrough-20261114/`，可随构建目录清理；关键证据已复制到本报告同名 assets 目录。

本轮保留原分支与并行改动，没有提交、推送或创建工作树。
