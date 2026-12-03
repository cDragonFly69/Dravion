# 会话视频读取与本机证据处理

## 一句话结论

源码已接入完整的本机媒体处理流程，并通过真实视频的抽帧、文字识别与缓存验收。日常安装版未更新；重新联网下载和真实语音识别仍有验证限制，不能将它们算作已验收。

## 做完了什么

Bot、员工私聊、群聊和任务聊天现在共用链接入口，只读取用户本轮原话中的链接。隔离浏览器打开第一个链接，当前员工确认页面和视频后，启动本地媒体处理；处理结果仍回到当前会话，没有新增调度模型或另派任务。

新增的 `dravion_media` 提供启动、状态、分页证据、指定画面、刷新缓存和取消六个工具。取得文件后自动进行媒体探测、按时间抽帧、OCR，并在本机有依赖且视频有音轨时转写。执行进度复用原有会话过程记录。

Codex CLI、App Server 的新建与续接，以及 Claude 的新建与续接均接入相同工具配置。既有显式工具白名单保留；无关 MCP 不会因此开启。前序六个 Codex 示例角色和原生协作工具继续保留，参见 [前序角色报告](2026-11-09-codex-example-agents.md)。

媒体缓存按员工、会话和来源隔离，复核源文件与每张画面的 SHA-256。缓存损坏或过期会明确报错；刷新不能与正在写入的处理并行。接管、关页或本轮结束会撤销工具能力并取消处理。签名媒体地址只在内存和下载进程参数中使用，不进入证据正文。

## 没做完什么

本轮没有安装、重启或部署 Dravion，日常版仍不会获得这些新增代码。用户要求禁止部署，因此这里只交付源码、构建和验证结果。

本轮未验收“重新打开抖音、联网取得视频、由真实员工生成最终总结”的整段在线流程。使用的是用户此前提供的同一视频的本地缓存；网页获取未返回有效正文，本机也未找到 yt-dlp。公开视频无法直接取得时，产品会明确报告依赖或访问限制，并保留浏览器已有的真实取帧能力。

本机未找到 whisper-cli 和转写模型，而且这份视频本身没有音轨。已验证转写协议、字幕解析、缺依赖、失败和超时保留画面的行为；这些夹具不能证明真实语音识别准确率。验收真实语音需要已有本地 whisper.cpp 模型、命令和一份用户有权使用的带音轨视频，未自动下载或上传任何音频。

一次调用仍只读取第一个分享链接，沿用当前单页面浏览器边界；本次没有扩成多页面批量采集。新增流程也不代表知识库 K3 的所有采集器、分析卡片和证据门控均已完成。

## 证据

验证包含生产代码构建、真实本机媒体处理，以及不调用模型的隔离客户端和浏览器测试。最终结果见 [验证摘要](assets/2026-11-09-media-pipeline/checks.json) 和 [仓库验证](assets/2026-11-09-media-pipeline/repository-check.json)。

| 验证 | 结果与边界 |
| --- | --- |
| Swift 构建 | 桌面端与测试目标构建通过；没有打包安装 |
| 媒体、Codex、浏览器 | 51 项测试通过，包括真实本机 HTTP、无效令牌、分页、接管撤销、缓存篡改、转写超时、CLI／App Server 配置及 Claude 调用 |
| 聊天与权限回归 | 116 项测试通过，覆盖 Bot、聊天、原有工具白名单、进程隔离和能力目录 |
| 根仓库验证 | 边界、许可、类型检查以及 231 项测试通过 |
| 真实视频 | 500.033333 秒、720×1280、43,862,881 字节；101 帧，100 帧识别到文字；无音轨，缓存复读通过 |

真实媒体结果只证明从已有本地视频开始的处理。源文件 SHA-256 为 `74228ce21e0915c5c2cbb7284cc8350f6041c3489dbb5751ebf529a8405c67f5`，来源标记为 explicit-local-file，不冒称本轮下载。采样时间、文件指纹和阅读边界见 [媒体证据摘要](assets/2026-11-09-media-pipeline/media-evidence.json)。

420 秒画面与识别文字已人工核对；图中可以看到项目规矩、测试、CI 和权限。OCR 将 CI 识别成 CH，说明结果必须保留原图供核验，不能把识别文字当成精确逐字稿。

![420 秒的实际采样画面](assets/2026-11-09-media-pipeline/sample-420.jpg)

最初验证发现临时目录符号链接解析与路径比较问题，修正为先解析已存在的祖先目录，并按规范路径检查。首次 Vision 冷启动超过夹具八秒等待，调整了有界等待；Codex 原夹具只允许固定提示词，补上媒体提示词的断言。失败及修正摘要见 [问题记录](assets/2026-11-09-media-pipeline/verification-notes.json)。后端测试进程每组硬上限为 60 秒，真实视频 smoke 独立限制为 240 秒。

## 用户怎么自己复核

需要 macOS、Xcode、已解析的 SwiftPM 依赖和 ffmpeg／ffprobe。固定回归不访问个人数据库，不调用真实模型；下面脚本先构建，再运行两组测试，每组最长 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 platforms/desktop/Scripts/verify-media.py
```

需要复核本地视频时，显式传入有权使用的文件及原来源链接。脚本会在新的临时目录运行生产媒体管道并验证缓存复读；输出目录会打印出来。

```sh
python3 platforms/desktop/Scripts/verify-media.py \
  --video /private/tmp/dravion-video-progress-20261108/video.mp4 \
  --source-url https://www.douyin.com/video/7705093598487809334
```

上面的样片路径只是本机已有临时文件，清理后需替换为实际授权文件。媒体命令可放到应用 sidecars 或 PATH；真实转写还需要 whisper-cli，以及 data/media/models/ggml-base.bin 或 DRAVION_WHISPER_MODEL 指定的已有模型。

## 参考

本次对应 R33、R71、G3，未提交、切分支、推送或部署。已有改动保留，源码范围与哈希见 [验收源码](assets/2026-11-09-media-pipeline/source-hashes.json)。

与开工前备份比较，Providers 和 WorkforceHost 还包含其他会话追加的执行过程与 GitHub 工具改动，均已保留。本报告只归纳媒体接入；源码指纹记录的是验收时的共享工作区内容，不表示这些文件全部由本轮修改。

- [需求细化](../requirements.md)
- [K 阶段完成记录](../milestones/K-knowledge-base.md)
- [源码来源与许可](../source-provenance.md)
- [桌面端实现说明](../../platforms/desktop/IMPLEMENTATION.md)
- [媒体实现](../../platforms/desktop/Sources/RelayCore/Media/MediaPipeline.swift)
- [会话工具](../../platforms/desktop/Sources/RelayCore/Media/MediaService.swift)
- [用户消息链接入口](../../platforms/desktop/Sources/RelayCore/Workforce/UserReadLinks.swift)

长构建／测试日志和完整媒体缓存在 `/private/tmp/dravion-media-pipeline-20261109/`，会随临时目录清理。报告目录只保留可复核摘要、源码指纹和一张必要画面，没有复制原视频、全部逐帧文字、凭据或个人聊天数据。
