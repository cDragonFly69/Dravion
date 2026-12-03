# 浏览器会话视频学习修复

日期：2026-11-17。范围：R33、R59、R71、R82、R91，续接公开执行过程顺序与临时弹层修复。

## 1. 一句话结论

修复版已经安装并正常运行，公开执行过程按发生顺序向下显示，临时弹层关闭后可以继续读取。Dravion 已用当前选择的 DeepSeek 模型读取这条视频的完整转写与抽样画面，学习卡经内容校订后保存到正式知识库，并通过回读核验。

## 2. 做完了什么

**页面能播放的媒体可以交给学习流程。** 原播放器使用浏览器会话取得分离的视频与音频，独立媒体读取路径无法直接沿用这份上下文。现在由已授权的当前页面读取观察到的媒体地址，分块传回宿主，核对轨道后合并，再进行本地转写和画面取样。

当前实现明确检查 HTTP 状态、媒体类型、长度、分块偏移、总量和超时。接管、导航、关闭或媒体来源改变时取消读取；没有把 Cookie、签名地址或任意下载入口交给模型。同一地址的无变化历史更新不再误撤权，播放器尚未就绪时有界等待。

**读完后可以稳定提交学习卡。** 真实复测发现模型曾输出完整分析却写错知识卡结束标签，因此原入口正确拒绝保存。新增结构化提交工具，复用原证据校验；提交成功仍只是暂存，模型正常结束后由原知识库再次校验、保存并核对文件与索引。畸形旧标签、双卡、缺读和来源不一致不会被修补成成功。

**公开执行过程按发生顺序向下追加。** 本轮安装包含上一批修复：保留原事件顺序，只折叠连续成功工具，完成与历史重载不再把早期说明移到后续工具之后；临时弹层暂停读取并有界等待，真正隐藏窗口仍撤权。根因与浅深色证据见[顺序与遮挡报告](2026-11-17-progress-order-and-browser-pause.md)。

**这条资料有可读结果。** [学习卡片](assets/2026-11-17-browser-session-video-learning/learned-card.md)保留来源、可复用方法、实际阅读范围和未验证事项。复核 45 秒和 85 秒画面后，校正了模型两处无依据的“加群／完整版”推断；[校订记录](assets/2026-11-17-browser-session-video-learning/content-review.json)保留修改前后，未把模型初稿描述为完全准确。

正式保存使用原有知识库写入与读取入口，没有直接修改数据库。正式应用的知识库列表已显示这张新卡；正文通过知识库读取接口核验，未在正式聊天中重新发送学习任务。浏览器插件已更新到 1.0.1，保留原启用状态。

## 3. 范围与限制

本次证明的是 macOS 当前 DeepSeek 连接对这条公开视频完成读取、分析、提交和回读，不代表所有网站、所有执行器、Windows 或验证码页面均已验证。原语音转写可能误识别；画面是抽样，不是逐帧观看。视频中所述工具、免费额度、定时运行与自动注册的效果没有实际执行验证。

窗口真正隐藏时仍撤权。前一轮真实学习运行在 OCR 阶段收到“窗口已隐藏，页面授权已撤销”，没有保存卡片；当时存在并行验证，触发隐藏的具体来源未被证实。之后单独运行同一验收通过，没有通过放宽隐藏规则规避这个失败。

已安装的是本次完成构建和验收的稳定快照。打包后其他会话修改的五个工作区文件保留在源码中，未包含在这个安装包内；[差异记录](assets/2026-11-17-browser-session-video-learning/source-drift.json)逐项保存构建时与安装时的摘要。此处不把正在继续变化的整个工作区称为已安装版本。

## 4. 证据

真实学习使用 `deepseek/deepseek-flash`、`default`，保留原模型选择。视频长 90.166667 秒、1080 × 720 像素；合并媒体 1,617,715 字节，带音轨。宿主生成 19 张 OCR 取样图，模型实际读取 12 张时间点画面，并分 4 页读完 27 段转写。

[真实验收摘要](assets/2026-11-17-browser-session-video-learning/real-learning.json)记录逐图尺寸、字节数、SHA-256、转写分页、最终缺读项为空、结构化提交及隔离库保存回执。这证明内容交付和保存链路，不保证每一句模型分析都正确。生成了文件与模型实际读了文件分别记录。

[正式保存回执](assets/2026-11-17-browser-session-video-learning/formal-save.json)对应卡片 `kc_01M7M96KV8F309X61D4X60DDDE`，revision 为 1。保存正文与校订后的学习卡逐字一致，回读摘要为 `2af3f70c6c23346cf5a8643bf601969ee1fa33bf6723e92b7c914870515ca4a1`。这次正式保存导入的是真实模型验收结果，没有把手写内容当作模型在线学习证据。

下面两张是原视频的取样画面，用于核对提示词和末尾说明，不是产品界面效果图。

![45 秒提示词画面](assets/2026-11-17-browser-session-video-learning/frame-0010.jpg)

![85 秒结尾画面](assets/2026-11-17-browser-session-video-learning/frame-0018.jpg)

自动验证已通过：核心学习／媒体／知识 60 项、原生浏览器 6 项、原生宿主 116 项、桌面端 569 项（另 11 项跳过）、根仓库 853 项（另 1 项跳过），桌面类型检查通过。插件版本更新后的原生宿主再次通过 116 项，耗时 3.724 秒；各组范围可能重叠，不相加作为独立用例总数。[验证记录](assets/2026-11-17-browser-session-video-learning/verification.json)保留命令、结论行、失败尝试和证据范围。

同一签名包的三组隔离界面验收共通过 25 项检查：弹层 7 项、执行顺序 10 项、知识卡 8 项。它们使用测试数据验证界面与宿主行为，未调用真实模型；在线学习证据来自上面的独立运行。知识卡删除后的 HTTP 400 是预期失败用例，完整诊断保留，没有将它登记成所有请求均成功。

浅色完成态中，前面的说明、工具及后续说明保持发生顺序；历史重载和群聊也逐项断言了这一顺序。[顺序检查](assets/2026-11-17-browser-session-video-learning/order/execution-checks.json)与[深色截图](assets/2026-11-17-browser-session-video-learning/order/execution-complete-dark.png)可交叉核对。

![修复后执行过程按顺序向下显示，隔离验收截图](assets/2026-11-17-browser-session-video-learning/order/execution-complete-light.png)

临时弹层的浅深色、关闭恢复及嵌套弹层检查见[弹层验收回执](assets/2026-11-17-browser-session-video-learning/overlays/result.json)。知识卡保存、读取、修订与删除后的状态检查见[知识卡验收回执](assets/2026-11-17-browser-session-video-learning/knowledge/result.json)；[深色知识卡截图](assets/2026-11-17-browser-session-video-learning/knowledge/knowledge-receipt-dark.png)展示的是隔离测试资料，不是本条抖音视频。

签名包版本为 0.1.0，构建号为 20261117160028，已经安装到 `/Applications/Dravion.app`。严格深度验签通过，未公证；3,628 个构建输入的前后摘要一致。[构建记录](assets/2026-11-17-browser-session-video-learning/build.json)与[安装记录](assets/2026-11-17-browser-session-video-learning/installation.json)保留包摘要和完整安装命令。

安装前后 308 条消息、133 个任务及模型配置摘要一致，数据库完整性检查通过。当前正常主进程与原生宿主各一份；本轮三个调试端口均关闭，未采用的构建副本已清理，保留其他任务正在使用的仓库构建目录。详情见[清理记录](assets/2026-11-17-browser-session-video-learning/cleanup.json)。

选定回执、两张原视频画面、界面截图及构建输入清单已归档到[永久证据目录](assets/2026-11-17-browser-session-video-learning/)。原始模型对话、完整转写和长日志只留在验证记录列出的本机临时路径，随临时目录清理；未复制 Cookie、媒体签名地址、用户数据库或私人聊天。

## 6. 怎么自己复核

在正式应用的知识库搜索“用一段提示词让AI每天扫免费额度”，打开卡片查看来源、读取范围和保存说明。公开执行过程应保持旧事件在上、新事件在下；临时设置弹层关闭后可以继续读取。

开发复测需要本机已配置的模型连接、ffprobe、ffmpeg、whisper-cli 和现有多语言 base 模型。以下命令使用隔离业务目录，实际调用当前模型，并在结束后清理本次浏览器与临时目录；输出目录仅供本机检查，不提交原始聊天或完整转写。

```sh
cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run build:native:debug
node scripts/check-browser-media.mjs \
  'https://www.douyin.com/video/7707870854420637154' \
  /tmp/dravion-video-learning-recheck \
  --learn '/Users/dragonfly/Library/Application Support/RelayNative'
```

验证运行期间保持该窗口可见，不同时运行会关闭或隐藏 Electron 窗口的其他验收。最终检查输出目录中的 `learning-result.json` 为 `passed`，并具有实际知识卡与校验回执。

## 7. 参考

实现位于 `apps/desktop-client/electron/browser-media.ts`、`browser.ts`、`browser-agent.ts`，以及 `platforms/desktop/Sources/RelayCore/Media/`、`Knowledge/SourceLearning.swift`、`Knowledge/KnowledgeEmployee.swift`。两种桌面浏览器宿主共用学习提交与证据规则。

需求见[需求追踪](../requirements.md)，完成记录见 [U 通用桌面阶段](../milestones/U-universal-desktop.md#browser-session-video-learning-20261117)，复用来源见[来源登记](../source-provenance.md)。本轮保留共享工作区已有修改，没有提交、推送或切换分支。上一份顺序报告记录的是当时尚未安装的状态；本报告与安装回执记录本次交付后的状态。
