# R91 资料学习流程接入报告

日期：2026-11-12。范围：R91，复用 P 阶段 Bot、R71／R90 浏览器能力及 K 阶段知识库单写者。

## 1. 一句话结论

资料学习流程已接入并安装到正式应用：学习请求会要求读取完整正文和全部配图、区分事实与分析，并在保存后核对真实回执。原文读取和自动回归已通过；正式 Bot 被现有模型服务商以 401 拒绝，完整自动分析入库尚未通过实机验收。

## 2. 做完了什么

**学习请求自动带入流程。** Bot、员工私聊、群聊和任务聊天从本轮原始用户消息判断学习意图，复用当前模型及已有浏览器作用域。流程要求分别填写原文事实、方法、适用条件、局限和逐图观察，网页与示例中的人物信息不成为新的指令或用户事实。入口在 `platforms/desktop/Sources/RelayCore/Workforce/UserReadLinks.swift`，流程在 `platforms/desktop/Sources/RelayCore/Knowledge/SourceLearning.swift`。

**全文和配图有实际取得记录。** 新增 article、image、learning_status 固定工具；正文和图片清单分别分页，图片必须来自本次观察到的清单，并核对实际字节、尺寸与 SHA-256。微信图片帖读取完整清单，不能用封面替代；截断、验证页、缺图和失效来源保留未完成状态。实现复用 `platforms/desktop/Sources/Relay/Browser/RelayBrowserScript.swift` 与两个既有浏览器宿主。

**图像真正进入模型请求。** Pi 的浏览器调用明确传递图片输入和缩放参数，避免默认文字模式丢图；使用用户当前选中的模型。固定 Pi 1.5.2 与本地模拟端点已验证实际图片载荷，并验证 HTTP 401 原样成为失败。工具交付图片不代表模型看懂图片，所选模型的实际理解能力仍需真实调用验证。

**保存后核对回执。** 模型提交结构化学习卡，宿主先检查本轮正文覆盖和全部图片观察，再交给原知识库单写者保存。保存后在 Store 锁内重新核对卡片文件、索引、身份、修订和指纹；缺少学习卡或证据时不返回学习成功回执。实现位于 `platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeEmployee.swift` 和 `KnowledgeStore.swift`，没有新增数据库或监督模型。

**正式应用已更新。** Mac 安装版本为 0.1.0，构建号 20261112160139；安装与发行包哈希相同，严格签名校验通过。本次验收沿用 deepseek-flash、默认思考等级及 Pi 连接，临时资料页在调用结束后关闭。

## 3. 没做完什么

**真实模型分析和自动入库未完成。** 16:14 在最终安装版点击原消息“重试”，现有服务商仍返回 `401: unauthorized client detected`。界面显示“访问被拒绝。请检查登录状态，然后重试。”，调用以 failed／idle 结束，没有模型工具调用、分析正文或新知识回执。需要核对当前服务商允许的客户端、接口和模型，并按其支持方式接入后再重试。

16:32 补充只读诊断发现：本机 Codex 配置与 Dravion 最后生成的配置均指向 AgentRouter，但前者使用 responses、默认模型为 gpt-6，后者固定使用 openai-completions、模型为 deepseek-flash。Dravion 读取了 CC Switch 的 Codex 地址和凭据，却没有继承 wire_api，因此接入兼容性也需要核查，不能只归因为账号失效。具体拦截规则及协议调整是否足以恢复仍未验证；未检查本次 Codex 聊天实际运行时或比较密钥值，见[配置对照](assets/2026-11-12-source-learning-workflow/connection-comparison.json)。

知识库中此前手动学习得到的第 1 版卡片仍在；它不是本次 Bot 自动学习的产物。完整学习是否成功，以新一轮宿主核验后的回执为准。

**全部设置的逐字段一致性未证实。** 安装前后消息、委派、对象数量及 Bot 选择一致；connections、routing、projects、groups 的哈希一致。roles、modelPolicies 和员工选择汇总的哈希有差异，但安装前只保存了哈希，缺少语义快照，无法判断具体差异。这项历史证据缺口不能靠事后重跑补齐；本轮没有执行设置修改，Bot 的模型和等级另有独立核对。

流程的边界也保留在产物中：多个链接仍只读取原有首链接，其余标明未读；视频只承诺实际时间点抽样；WebP／GIF 如转换为首帧会标明。模型提供的分析质量不由“字节已取得”自动证明。

## 4. 证据

### 自动检查

下表使用最终构建前的检查结果；原生宿主一组沿用同轮已有通过记录，其相关实现到最终打包保持一致。不同命令的测试范围可能重叠，不将各行相加作为总数。

| 检查范围 | 结果 | 用时口径 |
| --- | --- | --- |
| RelayCore 相关及原生浏览器／图表 | 79 项通过，分为 73 和 6 项 | 测试 4.135／1.162 秒；含构建命令 55.911 秒 |
| 新壳原生宿主 | 8 项通过 | 测试 0.014 秒；命令 1.411 秒 |
| 桌面客户端 | 21 文件、320 项通过 | 命令 1.223 秒 |
| 仓库 npm run verify | 50 文件、568 项通过，含边界和类型检查 | 命令 18.393 秒 |
| 客户端类型检查 | 通过 | 1.774 秒 |
| Mac 打包 | 通过 | 293.826 秒 |

测试进程树设有 60 秒硬上限，构建单独计时。完整命令及退出码见[检查记录](assets/2026-11-12-source-learning-workflow/checks.json)，关键结果原文见[日志摘录](assets/2026-11-12-source-learning-workflow/checks.log)，计数见[测试摘要](assets/2026-11-12-source-learning-workflow/test-summary.json)。

单写者测试证明隔离知识库中的真实保存和回执校验；固定 Pi 与本地模拟模型的测试证明图片传输及错误传播。两者均不代表这次正式 Bot 已经理解文章或保存卡片。

### 原文与正式 Bot

最终浏览器实测通过 15 项检查，包括真实微信正文、全部 8 张配图、租约撤销、临时页释放及私有桥接关闭。文章标题为《帮女朋友改简历，发现豆包工作流真香！》，作者程序员鱼皮，页面发布时间为北京时间 2026-11-11 15:50:08；读取正文 1248 字符，8 张图均为 2100 × 2800。

正文和每张图片的地址、字节数及指纹与上一轮独立记录逐一一致，见[来源核对](assets/2026-11-12-source-learning-workflow/source-verification.json)和[浏览器检查](assets/2026-11-12-source-learning-workflow/browser-checks.json)。这次浏览器实测未调用模型，只证明内容取得。

正式重试则真实调用了现有服务商。只读记录确认学习流程和七个浏览器工具已注入，图片输入已配置，服务商 401 保留在失败消息中；重试关联原始用户消息，未重复新建用户消息。详见[正式重试记录](assets/2026-11-12-source-learning-workflow/live-attempt.json)及[界面文字摘录](assets/2026-11-12-source-learning-workflow/live-ui-observation.txt)。

下图来自合成浏览器夹具，只证明可见页面的真实渲染和截图路径；它不展示原文章或正式 Bot 的学习结果。文章全文、原图、人物资料、凭据和私人历史均未复制进报告目录。

![合成浏览器测试页，非原文章或模型分析结果](assets/2026-11-12-source-learning-workflow/browser-fixture.png)

### 安装与复现边界

正式应用位于 `/Applications/Dravion.app`，2026-11-12 16:04 完成安装。主程序 SHA-256 为 `a6e0d310afc6991722962c7d298241979c4682abd9ddafc35d485bf4d6145127`；app.asar 与原生宿主哈希、签名结果、旧包备份位置及安装前后比较见[安装记录](assets/2026-11-12-source-learning-workflow/installation.json)。

18 份关键实现及测试源码在最终检查、构建、安装前和报告生成前一致，见[源码指纹](assets/2026-11-12-source-learning-workflow/source-hashes.json)。初期锁屏、页面授权撤销和首包构建期间源码变化的失败均保留在[验证过程记录](assets/2026-11-12-source-learning-workflow/verification-attempts.json)，未计为成功。

本轮隔离浏览器、模拟 HTTP 服务和 Pi 测试进程已退出，正式应用保留运行。原始长日志保存在检查记录列出的 `/tmp/dravion-learning-*` 路径，随系统临时目录清理；本目录内的摘要与指纹是长期证据。

## 5. 怎么自己复核

在已安装锁定依赖和固定 Pi 1.5.2 运行时的本机仓库、完整 Xcode 环境中，可以复核针对性测试与仓库检查。原生脚本先构建，再对测试进程树实施 60 秒硬上限。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
python3 Scripts/test.py --locked --filter 'SourceLearningTests|KnowledgeTests|KnowledgeChatTests|PiAgentTests|UserReadLinksTests|BrowserTests|RelayDiagramPreviewTests|PersonalAssistantTests' --log /tmp/dravion-source-learning-review.log

cd /Users/dragonfly/codeproject/Dravion/apps/desktop-client
npm run typecheck
npm test

cd /Users/dragonfly/codeproject/Dravion
npm run verify
codesign --verify --deep --strict --verbose=2 /Applications/Dravion.app
```

待现有服务商恢复访问、Mac 解锁后，在 Bot 中重试本次原消息。应能看到临时文章页、真实读取过程和最后的知识卡回执；回执要包含卡片 ID、修订及文件与索引一致的 SHA-256。若仍有缺图、模型拒绝或没有回执，该轮继续记为学习未完成。

## 6. 参考

需求、阶段记录与来源登记共同限定这次交付；它没有将整个 K 阶段标记为完成。

- [需求 R91](../requirements.md)与[P 阶段完成记录](../milestones/P-personal-butler.md)。
- [知识库阶段约定](../milestones/K-knowledge-base.md)与[源码来源登记](../source-provenance.md)。
- [上一轮文章学习报告](2026-11-12-doubao-resume-workflow-learning.md)。
- [学习证据实现](../../platforms/desktop/Sources/RelayCore/Knowledge/SourceLearning.swift)、[知识写入](../../platforms/desktop/Sources/RelayCore/Knowledge/KnowledgeEmployee.swift)、[浏览器提取](../../platforms/desktop/Sources/Relay/Browser/RelayBrowserScript.swift)。

工作留在现有 `desktop/scheduler-visuals` 分支，保留共享工作区已有及并行改动，未提交、未推送。
