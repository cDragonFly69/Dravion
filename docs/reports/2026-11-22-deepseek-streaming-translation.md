# DeepSeek 流式翻译与本地模型移除

日期：2026-11-22。范围：U 阶段，R29／R78／R82／R96，ADR-072。

## 1. 一句话结论

本地翻译模型及专用环境已删除，独立 DeepSeek 翻译已安装并重新打开。样例首段译文约 0.25–0.38 秒出现，完整短句约半秒完成，已接近用户要求的快速显示效果。界面仍只需点击“译”，不用加载本地模型。

## 2. 做完了什么

**移除本地推理。** 删除此前安装的 Qwen 权重、MLX 专用 venv 和准备标记，合计 2,708,356,404 字节，约 2.71 GB。正在执行的本地 worker 数量为零；全局 Python、其他模型及业务数据保持。本地 worker、安装和性能诊断入口从产品源码移除，只保留带原许可的历史证据。

**使用用户选定的 API。** 按本轮选择读取 DeepSeeklglg 的现有 CC Switch 配置。工作区保存来源引用，凭据仅通过受限原生接口进入宿主内存，不写入前端、聊天、环境文件或证据。读取所选记录不会切换 CCS 当前供应商，也不轮换其他账号。

翻译固定请求 deepseek-flash，显式设置 thinking.disabled 和 stream=true，不提交工具、聊天历史或记忆。译文的文本增量立即进入既有 SSE 和消息渲染器；只有完整 stop／DONE 且代码、链接及路径标记校验通过，输入才会发送。原文切换、取消、成功缓存、共享请求和失败保留继续有效。

**实测速度。** 使用与上一轮本地模型完全相同的三段合成文本，测量从发起 HTTP 请求到首个文本增量及完整译文的耗时。数据来自这台 Mac 和所选官方 API，不含正常聊天模型的等待。

| 合成文本 | 原本地完整耗时 | DeepSeek 首段 | DeepSeek 完整耗时 |
| --- | ---: | ---: | ---: |
| 中文短句，27 字符 | 2.518 秒 | 0.384 秒 | 0.568 秒 |
| 英文短句，67 字符 | 1.324 秒 | 0.353 秒 | 0.525 秒 |
| 英文回复，674 字符 | 2.381 秒 | 0.255 秒 | 0.866 秒 |

用户看到的效果是译文很快开始逐步出现，而不是在本机加载模型。这组样例不代表所有网络、文本长度和服务端负载下都具有相同速度，也不能把异步网络请求描述成零等待。

## 3. 没做完什么

本轮 Mac 的删除、API、往返、打包与日常安装均已完成，无需用户继续配置或提供密钥。Windows、Intel Mac 和其他设备没有进行本次实机验证，不由共用前端推定通过。

本轮无法确认 Muyu 的具体后台模型。既有客户端证据只说明它调用自有翻译接口，没有暴露最终供应商；本次直接使用 DeepSeek 来达到所需体验，没有使用 Muyu 账号或私有服务。

DeepSeek 官方 API 按正常规则计费，用户已在选择来源时获知。本轮没有建立免费额度轮换平台，也没有承诺零费用。文本会发往用户选定的官方 API，不再是离线语言转换。

## 4. 证据

证据只使用合成文本、公开源码和状态摘要，未复制真实账号、API 密钥、聊天或数据库。[模型删除回执](assets/2026-11-22-deepseek-streaming-translation/local-model-removal.json)记录实际移除范围，[退役源码清单](assets/2026-11-22-deepseek-streaming-translation/retired-local-source/manifest.json)保留原代码及许可摘要，不包含模型权重或运行环境。

[真实 API 实测](assets/2026-11-22-deepseek-streaming-translation/live-api/results.json)保存三段原文、实际译文、首段与完整耗时，三次远程语言转换、零本地推理，代码／路径／链接保护和竞态术语核对通过。源码使用当前官方接口的 [非思考参数与 SSE 格式](https://api-docs.deepseek.com/api/create-chat-completion/)，费用口径见 [官方价格](https://api-docs.deepseek.com/quick_start/pricing/)；没有从 Muyu 的未知后台推算这些事实。

[最终专项回执](assets/2026-11-22-deepseek-streaming-translation/translation-final/verification.json)通过 175 项宿主测试、38 项 UI／草稿测试和桌面类型检查，覆盖完整结果、取消、坏流、状态错误、凭据脱敏、缓存身份及来源变更。[脚本类型检查](assets/2026-11-22-deepseek-streaming-translation/script-typecheck-complete.json)也通过，使用完整桌面声明环境，没有放宽类型规则。

原生 [凭据与官方来源测试](assets/2026-11-22-deepseek-streaming-translation/native-translation-tests.txt)通过两组、六个测试，其中包含五个错误 endpoint 参数用例，证明不会采用其他供应商、当前记录或注入的 SQL 条件作为替代。测试使用隔离 SQLite，真实凭据另通过上述 API 请求验证。

[完整 verify 回执](assets/2026-11-22-deepseek-streaming-translation/repository/verification.json)通过边界、许可、架构、集成设置、清理、类型和 1,618 项测试，1 项既有跳过。四分片分别用时 12.930、4.806、20.933、9.802 秒，各测试进程组保持 60 秒硬上限。

[真实聊天往返](assets/2026-11-22-deepseek-streaming-translation/ui-live-final/ui-smoke.json)使用两次真实 DeepSeek 翻译和一次合成聊天回复，完成中文发送、英文模型输入、中文回复、原文切换、重载缓存、重复 Enter、失败保留以及浅深色／900px 窗口核对，页面异常为零，整组 7.148 秒。账号登录与聊天模型仍为隔离夹具，不代表真实 Claude／Codex 登录或聊天验收。

首轮 UI 检查等待了原合成服务的固定译文，因真实译文不同而失败；已改为等待同一真实请求完成后核对实际结果，[首轮失败](assets/2026-11-22-deepseek-streaming-translation/ui-live/run.json)保留。首轮表驱动测试与独立脚本编译入口的问题同样保留，最终通过回执不代替失败记录。

最终构建为 0.1.0／20261122003925，4,107 个输入构建前后完全一致，严格深度签名通过，用时 368.276 秒，见[构建回执](assets/2026-11-22-deepseek-streaming-translation/package/build.json)。[包内核对](assets/2026-11-22-deepseek-streaming-translation/package-resource-check.json)确认独立 DeepSeek 入口、思考关闭、MIT 许可、275 个受测前端文件匹配，以及不存在本地翻译资源。签名 App 的[九项窗口检查](assets/2026-11-22-deepseek-streaming-translation/packaged-window/run.json)通过，16.725 秒，覆盖文字入口、键盘、浅深色、窄窗口、状态保留及实际进程退出；这组不调用真实模型。

[来源配置回执](assets/2026-11-22-deepseek-streaming-translation/source-configuration.json)确认在应用退出并取得既有写入租约后，仅新增所选翻译服务引用，未写密钥或修改原消息、分工、配置、知识和附件。[安装事务](assets/2026-11-22-deepseek-streaming-translation/installation.json)已完成覆盖安装与重开，338 条消息、149 项分工和保护数据摘要前后一致，数据库完整性正常，活跃或未知调用为零。

[安装后独立核对](assets/2026-11-22-deepseek-streaming-translation/installed-check.json)确认正式入口与受测包字节一致、保存的引用匹配用户选择、模型目录和本地资源均不存在，主应用及系统宿主正常运行且无调试参数。旧版应用在废纸篓，未清空用户其他内容。

以下截图来自实际浏览器流程，回复译文由真实 DeepSeek API 生成，账号、员工及聊天内容为合成验收数据。临时浏览器与原生配置读取进程均在该组验证结束后关闭。

![浅色中文回复与原文入口](assets/2026-11-22-deepseek-streaming-translation/ui-live-final/translation-chat-light.png)

![深色窄窗口的轻量翻译入口](assets/2026-11-22-deepseek-streaming-translation/ui-live-final/translation-narrow-dark.png)

## 6. 怎么自己复核

当前开发复核要求本机已有依赖和用户明确选择的 CCS 官方 API 配置。先构建原生配置读取适配器，再运行实测；真实实测会产生该账号的正常 API 调用费用，证据目录应使用不存在的新名字。

```sh
cd /Users/dragonfly/codeproject/Dravion
node apps/desktop-client/scripts/build-native.mjs --debug
node --import tsx apps/desktop-client/scripts/smoke-deepseek-translation.ts --provider-name DeepSeeklglg --native-host platforms/desktop/.build/out/Products/Debug/DravionDesktopHost --evidence-dir docs/reports/assets/deepseek-translation-recheck
```

在已安装的 Dravion 中点击输入框旁“译”，发送一段中文。应先翻译成英文发送，英文回复完成后逐步显示中文；可切回原文，关闭“译”后恢复原发送方式。

## 7. 参考

阶段记录见 [U 阶段](../milestones/U-universal-desktop.md#deepseek-streaming-translation-20261122)，决策见 [ADR-072](../decisions.md)，需求见[本轮修订](../requirements.md#deepseek-streaming-translation-20261122)。SSE 源码和许可见[来源登记](../source-provenance.md)及 [EventSource Parser 清单](../../third_party/eventsource-parser/source-manifest.json)。

实现复用 [WorkspaceTranslation](../../apps/desktop-client/host/workspace-translation.ts)，提供方为 [deepseek-translation.ts](../../apps/desktop-client/host/deepseek-translation.ts)，凭据边界为 [ModelSources.swift](../../platforms/desktop/Sources/RelayCore/ModelSources.swift) 与 [SystemHost.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift)。原本地性能数据见[历史报告](2026-11-21-local-translation-performance.md)。

改动保留在 desktop/scheduler-visuals 分支，未提交或推送；已有工作区改动保留。
