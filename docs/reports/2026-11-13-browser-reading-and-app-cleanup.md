# E／U 浏览器续读与旧 App 清理报告

日期：2026-11-13。范围：R59／R82／R85／R91 的资料续读、当前宿主入口与本机安装。

## 1. 一句话结论

视频分析不必先下载成完整文件。员工引用资料和继续任务时丢失原链接的问题已修复，新版已安装并打开；旧版及重复应用已移到废纸篓。直接浏览器取帧已通过隔离验证，用户原视频的在线分析结果尚未复验。

## 2. 做完了什么

**找回原始资料。** 截图发生时，主程序已经是当时最新构建；问题是当前消息只有引用或“继续”，旧逻辑没有把原用户链接交给浏览器。现在私聊、群聊、任务聊天和 Bot 共用一份来源解析，同时保留链接与学习意图。无关新任务会打断普通续接，模型回复和跨会话消息不能授予读取权限。

**直接读取页面和视频。** 员工的学习说明明确使用页面正文、字幕和实际时间点画面，不把下载脚本、yt-dlp 或 ffmpeg 当作前置条件。浏览器播放仍会加载媒体数据，但无需先另存整段视频。具体能读到什么取决于网页、登录态和媒体工具，模型不会自动提供这些客户端能力。

**使用当前 App。** 员工此前还尝试了旧构建中的自动化命令，触发旧程序钥匙串错误。能力说明现在直接使用当前宿主提供的入口，入口变化会使旧说明版本失效。没有安装视频下载依赖，也没有变更模型、思考等级或权限。

最终只保留 `/Applications/Dravion.app` 作为正常启动入口。共 34 个旧版或重复副本移到废纸篓，包括原先清理的 32 个、被本次安装替换的主程序，以及并行构建生成的较旧副本。废纸篓未清空；本次用于验收的额外构建副本已删除。

## 3. 没做完什么

本轮没有向真实员工会话重发消息或调用真实模型，因此没有用户原视频的新在线分析结果。页面登录、播放和字幕状态也未重新确认；在原会话继续任务时会使用修复后的链接链路，遇到站点限制仍须显示具体失败。测试视频只能证明工具取得了图像，不能证明模型已经理解视频。

验收范围为本机 Mac。视频工具沿用抽样精度，没有做逐帧完整观看或音频转写；Windows 未进行实机验收。

## 4. 证据

相关结果来自本轮实际执行，计数按独立运行器记录，不相加。完整用例结论见 [test-conclusions.txt](assets/2026-11-13-browser-reading-and-app-cleanup/test-conclusions.txt)，命令和时长见 [test-results.json](assets/2026-11-13-browser-reading-and-app-cleanup/test-results.json)。

| 验证范围 | 结果 |
| --- | --- |
| 引用、续接、能力说明及相关核心回归 | 64 项／6 套件，14.346 秒，通过 |
| 原生宿主回归 | 71 项／8 套件，3.154 秒，通过 |
| 仓库完整校验 | 55 文件／632 项通过，完整命令 19.148 秒 |
| 真实 Electron 浏览器 | 14 项检查通过，无模型调用 |
| 最终签名包启动与聊天 | 11 项检查通过，使用隔离执行器 |

新增链接用例在修复前出现 12 条断言失败，修复后通过。首次完整校验因生成清单过期停止，更新清单后通过；首轮打包因并行构建改变宿主记录而停止，等待结束并换用独立输出目录后通过。保留了[失败与处理记录](assets/2026-11-13-browser-reading-and-app-cleanup/failure-history.json)，没有关闭这些保护检查。

浏览器以只读临时页读取仓内视频，没有手动交接或单独下载器。请求的 0.5／2.5／4.5 秒对应实际解码帧 0／2／4 秒，均在现有一秒抽样范围内；每张图均为 640 × 360，已记录实际字节和指纹。见[取帧记录](assets/2026-11-13-browser-reading-and-app-cleanup/video-frames.json)及[第一帧](assets/2026-11-13-browser-reading-and-app-cleanup/video-frame-1.jpg)、[第二帧](assets/2026-11-13-browser-reading-and-app-cleanup/video-frame-2.jpg)、[第三帧](assets/2026-11-13-browser-reading-and-app-cleanup/video-frame-3.jpg)。临时页释放与浏览器进程退出均已核对。

以下截图来自最终签名包的真实 Electron 窗口，内容和执行器为隔离夹具。浅色与深色截图只验证本次包正常呈现；之前的文件差异配色验收仍见[原报告](2026-11-13-turn-file-changes.md)。

![最终签名包的隔离首页](assets/2026-11-13-browser-reading-and-app-cleanup/app-light.png)

[深色聊天截图](assets/2026-11-13-browser-reading-and-app-cleanup/app-dark.png)与[包内验收结果](assets/2026-11-13-browser-reading-and-app-cleanup/package-smoke.json)保存在同一目录。

最终版本为 0.1.0／`20261113152639`，安装包、实际安装和原生宿主摘要一致，严格深度验签通过。3,489 个输入在构建前后保持一致；安装前另一任务只改了未执行、也不进入包内的图片验收助手，该差异单独记录。见[构建记录](assets/2026-11-13-browser-reading-and-app-cleanup/build.json)、[安装记录](assets/2026-11-13-browser-reading-and-app-cleanup/installation.json)和[最终状态](assets/2026-11-13-browser-reading-and-app-cleanup/final-state.json)。

安装前后 281 条聊天记录、117 条任务记录计数及员工、连接、路由、模型时段配置摘要一致；`weekdays` 集合先排序再比较。安装和清理程序没有写业务数据。扫描覆盖应用、用户应用、桌面、下载、两个备份目录、临时目录及本仓库；两个无关应用的无效 plist 和系统只读挂载异常已记录，未作修改。最终扫描只有一个可识别的 Dravion 主应用，见[清理结果](assets/2026-11-13-browser-reading-and-app-cleanup/cleanup-after.json)。

## 6. 怎么自己复核

打开正式应用，在原来引用了资料的员工会话中继续任务。浏览器应取得原用户消息中的链接，资料读取不再要求先安装下载器；网站自身的登录或播放错误会按实际情况显示。

重跑下面的验证需要 macOS、Xcode 和已安装的仓库 Node／Swift 依赖。浏览器使用本地测试页面和视频，自动清理本次窗口；Swift 测试先编译，后端测试进程硬上限 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
env -u DRAVION_BROWSER_LIVE_ARTICLE -u DRAVION_BROWSER_LIVE_EXPECTATION \
  DRAVION_BROWSER_EVIDENCE=/tmp/dravion-browser-reading-recheck \
  node apps/desktop-client/test/browser-electron.run.mjs
python3 platforms/desktop/Scripts/test.py --locked \
  --filter 'UserReadLinksTests|EmployeeSkillsTests|SourceLearningTests|SessionRecoveryTests|CapabilityDiscoveryTests|AutomationTests' \
  --log /tmp/dravion-browser-reading-recheck.log
npm run verify
open -a /Applications/Dravion.app
```

## 7. 参考

需求见 [requirements.md](../requirements.md)，完成记录见 [E 阶段](../milestones/E-digital-workforce.md#browser-reading-and-app-cleanup-20261113)及 [U 阶段](../milestones/U-universal-desktop.md#browser-reading-and-app-cleanup-20261113)，复用说明见[来源登记](../source-provenance.md)。本轮独立补丁与文件指纹分别在 [changes.patch](assets/2026-11-13-browser-reading-and-app-cleanup/changes.patch)和[源码摘要](assets/2026-11-13-browser-reading-and-app-cleanup/changed-source-sha256.json)。

完整测试与构建日志位于证据中列出的 `/tmp/dravion-browser-*` 路径，随临时目录清理。关键结果和图片已进入仓库；没有复制用户数据库、聊天原文、运行日志或凭据。保留已有分支和并行改动，未提交或推送。
