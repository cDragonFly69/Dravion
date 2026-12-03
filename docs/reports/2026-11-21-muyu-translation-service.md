# Muyu 风格翻译改为独立本地模型

2026-11-22 状态更新：本地方案已按用户要求撤销，模型及专用环境已删除；以下为历史交付证据。当前使用选定的 DeepSeek 官方流式 API，见[新实现](2026-11-22-deepseek-streaming-translation.md)。

日期：2026-11-21。范围：U 阶段，细化 R29／R78／R82／R96。

## 1. 一句话结论

本地翻译模型和新版应用均已安装，Dravion 已重新打开。点击小号“译”即可使用自动中英往返，不需要 Muyu 或云端账号，也没有按字符或 token 计费的翻译 API 调用。

## 2. 做完了什么

点击输入框旁的小号“译”字即可开启。中文发送前自动译成英文，同一聊天收到英文并被要求用英文回答，完成后自动显示中文；可以切回原文。翻译中只在输入底栏显示小字及取消，没有大浮层、配置表单或额外员工任务。

翻译固定使用本机 Qwen3-4B-Instruct-2507 的 4bit 模型，与聊天模型、思考等级和账号无关。宿主串行启动独立进程，模型只从本地文件加载，禁止网络连接；完成、失败及取消都等待进程退出。模型文件留在磁盘，推理进程不会常驻占用内存。

继续复用 Workspace 保存原文及译文关联，共享进行中的请求、流式订阅和成功缓存。只有完整结果且代码／链接／路径保护校验通过，才会发送；失败保留草稿或原回复。旧员工翻译的未知调用保留原恢复方式，不自动重放。

本轮实际使用 REA 与 Craft Anything 核对 Muyu 的独立请求和缓存行为。它的客户端默认调用自己的 translations 接口，无法从客户端确认背后的模型供应商；Dravion 没有使用该接口、令牌或私有代码。详细事实见[行为分析](assets/2026-11-21-muyu-translation-service/reference-behavior.md)。

## 3. 没做完什么

这台 Mac 上的模型安装、包内验收和正式应用安装均已完成，无需用户再提供账号、密钥或执行安装命令。

Windows、Intel Mac 和较旧 macOS 没有完成本地模型适配。当前版本在这台 Apple silicon Mac 上验证，所固定的 MLX 运行库要求 macOS 26 及以上；这些平台没有被标记为已支持。聊天服务本身的联网和计费仍沿用原账号，本轮只把语言转换改为离线。

## 4. 证据

专项验证包含 159 项宿主测试、38 项界面／草稿测试，桌面类型检查通过；进程组硬超时为 60 秒。测试覆盖流式完成门控、共享订阅、失败、实际子进程取消和退出、串行推理、缺模型报错、凭据不传入翻译进程及旧记录兼容，见[专项回执](assets/2026-11-21-muyu-translation-service/targeted-local-final/verification.json)。

最终整库 verify 链全部通过，四个测试分片合计 1,602 项通过、1 项既有跳过；边界、许可、架构、集成设置、清理及类型检查也通过，各进程组保持 60 秒硬上限，见[整库回执](assets/2026-11-21-muyu-translation-service/repository-local/verification.json)。

真实模型四段样例在 14.084 秒内完成。首次调用 8.686 秒，其余短文本分别为 1.914、1.629、1.604 秒；这些是本机小样本耗时，不是所有文本的性能保证。race condition 译为“竞争条件”，否定要求、代码、链接与列表结构通过核对，见[原文与译文](assets/2026-11-21-muyu-translation-service/local-model-1/model/results.json)。轻量 Argos 模型因技术术语样例错误未采用，保留[比较结果](assets/2026-11-21-muyu-translation-service/local-model/argos-evaluation.json)。

真实浏览器使用两次本地模型翻译、一条合成聊天回复，完成输入中译英、回复英译中、原文切换、重载缓存、失败保留和浅深色／900px 窄窗口验证；页面异常为零，远程模型调用为零。账号和聊天服务是隔离夹具，不代表真实账号登录或聊天模型验收，见[完整往返回执](assets/2026-11-21-muyu-translation-service/ui-local/ui-smoke.json)。

最终候选构建为 20261121210536，4,110 个构建输入前后一致，严格深度签名通过，构建用时 387.037 秒，见[打包回执](assets/2026-11-21-muyu-translation-service/package-local/build.json)。六个包内翻译文件与源码逐字节相同，275 个渲染文件与受测产物一致，分别保留[翻译资源核对](assets/2026-11-21-muyu-translation-service/packaged-model-resources.json)和[前端核对](assets/2026-11-21-muyu-translation-service/packaged-renderer.json)。

正式应用已于北京时间 2026-11-21 21:23 开始安装并通过重开检查，构建号 20261121210536。安装前后 336 条消息、148 条分工及配置、知识库、附件摘要完全一致，数据库完整性正常；[共同安装回执](assets/2026-11-21-muyu-translation-service/installation-shared.json)与本轮[独立安装核对](assets/2026-11-21-muyu-translation-service/installed-local-verification.json)确认签名、归档、原生宿主及六个翻译文件均匹配受测包，正式进程没有调试参数。

第一次安装检查曾因一条旧版翻译排队而停止，本轮按用户选择保留它并等待，见[等待记录](assets/2026-11-21-muyu-translation-service/installation-waiting.json)。之后另一条模型菜单聊天通过应用取消命令结束旧请求、保留原文，再安装同一已验收包；本轮没有取消该请求或重复替换应用。旧请求原文及受保护记录保持的证据见[取消回执](assets/2026-11-21-codex-model-effort-fix/translation-cancellation.json)。

签名 Electron 的[九组窗口检查](assets/2026-11-21-muyu-translation-service/packaged-electron/result.json)通过，确认 14px“译”字、无配置弹窗、透明背景、键盘焦点、浅深色和窄窗口。另以包内渲染器及包内 worker 再做[真实本地往返](assets/2026-11-21-muyu-translation-service/ui-packaged-local/ui-smoke.json)，两次本地推理、零远程模型调用，回复为“发布版本已准备就绪，等待审核。”。宿主使用与该包输入一致的源码和合成聊天服务，不把此项写成真实账号调用。

以下截图来自包内渲染器的实际界面流程，展示底栏小字状态及中文回复。截图中的账号、聊天和草稿为合成验收内容，译文来自真实本地模型。

![浅色翻译中，员工仍空闲](assets/2026-11-21-muyu-translation-service/ui-packaged-local/translation-pending-light.png)

![深色窄窗口，中文回复与失败保留](assets/2026-11-21-muyu-translation-service/ui-packaged-local/translation-narrow-dark.png)

安装脚本固定模型提交及所有模型文件 SHA-256，保留依赖版本、原始许可和安装输出。权重约 2.26 GB，模型及运行环境清理后文件大小合计 2,708,356,404 字节，约 2.71 GB；运行会消耗本机内存和电量。[安装清单](assets/2026-11-21-muyu-translation-service/local-model/installation.json)不包含账号或聊天数据。初次完整下载连接中断，改为有界分段下载后整文件摘要匹配，未使用损坏的部分文件。

未采用的 Argos 环境、损坏下载片段和下载探针已删除，正式 Qwen 权重再次核对摘要一致，见[模型清理](assets/2026-11-21-muyu-translation-service/local-model-cleanup.json)。本轮临时提取、试用包和开发日志已挑选证据后清理，见[构建清理](assets/2026-11-21-muyu-translation-service/local-build-cleanup.json)。签名 App 验收正常退出，临时数据删除，见[窗口清理](assets/2026-11-21-muyu-translation-service/packaged-electron/fixture-cleanup.json)。

安装确认后已移除本轮候选 App 及打包副本，正式应用与本地模型保留，旧应用位于废纸篓且未清空，见[发布产物清理](assets/2026-11-21-muyu-translation-service/release-cleanup.json)。本轮验收 PID、终端 PID 和调试端口均已关闭，推理 worker 未常驻，见[进程复核](assets/2026-11-21-muyu-translation-service/verification-process-cleanup.json)。

Muyu 的一次 REA、七次 Craft 调用均有[命令和输出摘要](assets/2026-11-21-muyu-translation-service/analysis-runs.json)。临时私有提取目录已删除 36 个文件，共 49,026,524 字节，见[清理回执](assets/2026-11-21-muyu-translation-service/reference-cleanup.json)。此前 HTTP 方案的测试留作过程证据，不代表最终产品仍接云端。

原三个聊天已复查：已交付的“查看 Dravion 当前架构”和“你好”仍在归档，“你好继续完成这个任务”仍在处理既有未完工作，保持打开。此次没有重复归档、发送消息或创建聊天，见[状态复核](assets/2026-11-21-muyu-translation-service/thread-audit-recheck.json)；完整旧任务范围沿用[三条聊天核查](2026-11-21-three-thread-audit.md)。

## 6. 怎么自己复核

打开已安装的 Dravion，在聊天输入框权限控件右侧点击“译”，输入一段中文并发送。应先显示轻量文字进度，完成后正常发送；英文回复完成后显示中文，点击“查看原文”可还原。关闭“译”即恢复原发送方式。

开发复核要求仓库依赖已安装、本机模型已安装。证据目录必须使用不存在的新目录；真实模型测试禁止推理联网，不需要云端账号。

```sh
python3 scripts/verify-dsh-desktop.py --suite translation --evidence-dir docs/reports/assets/<新的专项目录>
python3 scripts/verify-dsh-desktop.py --suite translation-local --evidence-dir docs/reports/assets/<新的本地模型目录>
```

模型安装使用 scripts/install-local-translation.py，参数为 --evidence <证据目录>，有系统代理时可显式传入 --proxy。它负责模型下载、摘要校验和独立运行环境安装，不要求在聊天窗口粘贴密钥。

## 7. 参考

需求见[独立本地翻译](../requirements.md#local-translation-service-20261121)，来源和许可见[复用登记](../source-provenance.md#local-translation-service-20261121)，阶段状态见[U 阶段记录](../milestones/U-universal-desktop.md#local-translation-service-20261121)。实现位于 apps/desktop-client/host/local-translation.ts、workspace-translation.ts、renderer/translation-store.ts 与 local-translation/worker.py；安装脚本为 scripts/install-local-translation.py。

改动保留在 desktop/scheduler-visuals 分支，未提交或推送，保留其他任务已有修改。
