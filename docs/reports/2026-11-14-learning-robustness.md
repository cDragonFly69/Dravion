# 员工续聊与视频学习可靠性修复

日期：2026-11-14。范围：U 阶段，细化 R29／R33／R59／R71／R82／R91／R95。

## 一句话结论

已修复可复现的服务商冲突、网页取材卡住和学习证据缺口，新版已安装并正常启动。原会话与配置保留，缺少音频文字的学习结果会明确标记范围。

## 做完了什么

当前正式版本为 0.1.0，构建号 20261114181013。它从固定的独立源码副本生成，签名检查和安装包验收通过后替换旧版；安装前后消息、配置摘要和任务数量一致。

**原会话能够按原服务商继续。** 恢复前只读取会话标识和服务商元数据，再把原服务商写入本次独立进程的启动配置。不会清空原会话、换模型或改全局配置。显式选择与原会话不兼容、原服务商已删除时明确拒绝，不用重复重试掩盖配置问题。

共享桌面进程可能保留配置修改前的服务商。已允许独立执行的续聊改用固定服务商的专属 App Server；禁用保底时保持原接入方式，不绕过用户设置。两个真实 Codex 版本的协议探针确认：仅补 RPC 参数不足以解决启动服务商不一致。

**页面读取使用一致的时间预算，并能真正取消。** 主文档等待上限为 30 秒，包含页面打开和返回的桥接预算为 50 秒；正文就绪不再等待无关慢图片。请求断开会取消正在进行的加载，失败后关闭本次临时标签。用户已接管的标签保留。

可见的 Electron 子页面也可能被后台节流，造成截图没有渲染表面、图片解码长时间不返回。图片、截图和取帧操作期间暂时保证渲染，结束后恢复原设置；图片下载、解码和转换共用原有 9 秒时限。视频来源变化会撤销媒体授权，后续响应不能重新激活旧授权。

**学习验收依据真正交给模型的内容。** 视频按时长分段检查取样，最多要求 24 个分布采样点；集中在开头的几帧不能通过。状态会列出缺失时间点，观察必须引用实际返回的帧时间。后台生成了文件、OCR 或转写，不等于模型已经读过；转写分页必须读完，重复读取同一页不增加覆盖。

有画面但缺少完整音频文字时，可以保存带有“部分学习”标记的笔记，标题、正文和回执都会披露范围。已读字幕不会因后续转写失败而被抹掉。采样仍不是逐帧观看，也不能保证模型理解绝无遗漏。

**本机补齐了本地转写。** Whisper、多语言 base 模型和 yt-dlp 安装在 Dravion 私有工具目录，不升级全局 Homebrew，也不使用云转写。模型和安装包经过哈希校验，原许可证保留。生产媒体管线已从自造中文音频识别出“先验证结果”这一条件，并验证了缓存复用。

## 未完成的验证

本次没有对用户截图中的抖音视频完成一轮在线模型学习，也没有同条件的 Codex App 对照；本轮验证使用隔离数据和合成材料，没有向真实员工发送测试消息。证据证明取材、续聊和验收路径按规则工作，不能据此宣称某个模型总结一定更完整。

需要登录、签名失效或受保护的视频仍可能无法取得音轨，这时会明确报错或保存部分学习笔记。已有媒体缓存需要重新处理时，沿用媒体工具的 refresh；本次没有清理用户缓存或改写历史知识卡。

全仓校验的边界、许可证、架构清单、辅助脚本和类型检查通过；全量 Vitest 在 Temporal 工作流测试期间触及 60 秒硬上限，被终止，未记录为通过。本轮相关回归、真实浏览器及本地转写另行验证，结果如下。

## 证据

下表区分协议测试、真实渲染和模型推理。浏览器与媒体样例均为本地合成材料，没有向真实员工发送测试消息。

| 验证 | 结果与证明范围 |
| --- | --- |
| Core 针对性测试 | 89 项、7 个套件通过；覆盖同线程续接、保底开关、证据分页与部分学习 |
| Electron 原生宿主 | 12 项通过；覆盖浏览器租约、媒体来源与撤权不可复活 |
| 旧 WebKit 入口 | 6 项、2 个套件通过；覆盖来源未就绪拒绝和原有授权规则 |
| 桌面 TypeScript | 类型检查通过，28 个测试文件、404 项测试通过 |
| 真实 Electron 浏览器 | 页面组 24 项、时间预算组 13 项通过；两组各自有 60 秒进程上限，部分基础检查重复 |
| 两版真实 Codex 协议 | 16 个隔离用例通过；仅元数据读写，没有发送 turn/start |
| 中文音频生产管线 | 7.2 秒合成视频生成 3 帧，转写完成并读到预设条件，缓存指纹复核通过 |
| 最终签名包 | 11 项检查通过；隔离启动、聊天记录回读、浏览器标签操作与进程清理均通过，未调用真实模型 |
| 正式安装 | 302 条消息、130 个任务记录及配置摘要前后一致；数据库完整性通过，主进程与原生宿主正常运行 |

浏览器实测的慢重定向主文档耗时 12.235 秒，无响应主文档在 30.008 秒结束。普通正文就绪约 4–5 毫秒，自动学习取得慢图片页面约 55–57 毫秒；这些是本地夹具数据，不代表外部网站或模型的响应速度。

完整记录见[测试摘要](assets/2026-11-14-learning-robustness/verification-summary.json)、[页面组](assets/2026-11-14-learning-robustness/browser.json)、[时间预算组](assets/2026-11-14-learning-robustness/browser.timing.json)、[视频帧](assets/2026-11-14-learning-robustness/browser.video.json)、[真实 Codex 协议](assets/2026-11-14-learning-robustness/provider-native-evidence.md)及[中文转写](assets/2026-11-14-learning-robustness/transcription-smoke.json)。

交付包的[构建与签名记录](assets/2026-11-14-learning-robustness/build.json)、[安装包检查](assets/2026-11-14-learning-robustness/package-smoke/result.json)及[安装前后核对](assets/2026-11-14-learning-robustness/installation.json)均已保存。旧应用移入本轮废纸篓目录，额外候选 App 已清理。Whisper 和下载器安装在本机私有工具目录，未装进应用包；构建摘要已将这两种状态分开记录。

[交付前复核](assets/2026-11-14-learning-robustness/final-review.json)确认 3789 个构建输入未变、主进程与原生宿主各一份且无调试参数，本轮调试端口已关闭，候选包进程和 App 副本均已清理。

初次打包因独立副本漏带 REA 许可证失败，修正复制清单后重新打包成功，保留[首次失败摘要](assets/2026-11-14-learning-robustness/package-initial-failure.txt)。全仓校验的失败阶段保留在[测试结论](assets/2026-11-14-learning-robustness/test-conclusions.txt)；临时详细输出位于 `/tmp/dravion-robust-full-verify.log`，随临时目录清理。

下面是浏览器真正返回的页面截图，证明渲染与工具回读；不是用户会话，也不证明模型理解质量。

![实际页面截图](assets/2026-11-14-learning-robustness/browser.png)

可以直接播放[合成中文视频](assets/2026-11-14-learning-robustness/synthetic-chinese-lesson.mp4)，对照转写记录。三张实际视频帧保留在同目录，返回的解码时间分别为 0、2、4 秒，而请求时间为 0.5、2.5、4.5 秒；观察应使用实际时间。

## 自行复核

前提是 macOS 已解锁、仓库依赖已安装，且没有另一个 Swift 构建占用同一构建目录。以下命令不会向真实模型发送消息。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/test.py --locked --filter 'SourceLearningTests|MediaTests|RelayCodexTests|CodexSessionProviderTests|CodexCLITests|ModelSourcesTests'
npm run typecheck -w @dravion/desktop-client
npm test -w @dravion/desktop-client
node apps/desktop-client/test/browser-electron.run.mjs
```

安装依赖的可复用程序为 [Whisper 运行时](assets/2026-11-14-learning-robustness/install-whisper-runtime.py)、[模型](assets/2026-11-14-learning-robustness/install-whisper-model.py)和[下载器](assets/2026-11-14-learning-robustness/install-downloader.py)。程序保留已有不同版本，遇到冲突明确停止，不自动覆盖用户工具。

## 参考

需求与实现追溯见[需求记录](../requirements.md)、[U 阶段完成记录](../milestones/U-universal-desktop.md#learning-robustness-20261114)和[来源登记](../source-provenance.md)。打包输入的[完整源码指纹](assets/2026-11-14-learning-robustness/source-after-build.json)保留了此次构建对应的文件版本。之前的故障边界见[视频学习质量排查](2026-11-14-video-learning-quality-audit.md)与[DSH MCP 生命周期修复](2026-11-14-dsh-mcp-lifecycle.md)。

协议核对参考 [Codex App Server](https://learn.chatgpt.com/docs/app-server)，本地后端发现规则参考 [ggml 官方实现](https://github.com/ggml-org/ggml/blob/master/src/ggml-backend-reg.cpp)，模型来自 [Whisper 官方模型仓库](https://huggingface.co/ggerganov/whisper.cpp)。

改动保留在当前工作目录，未提交或推送；原有未提交工作继续保留。
