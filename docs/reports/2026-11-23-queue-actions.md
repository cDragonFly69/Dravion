# 队列操作与侧边聊天

开发日期：2026-11-23；安装确认：2026-11-24（Asia/Shanghai）。范围为 U 统一桌面客户端，细化 R29、R78、R80、R82、R96。

## 结论

队列操作和右侧独立会话已完成开发、包内验收及统一安装，正式应用为 `/Applications/Dravion.app`，构建 `20261123234952`。队列 9 组及导航 11 组包内检查通过，本机安装包哈希与验收候选一致；原有聊天、配置及附件数据保持完整。

## 做完了什么

**编辑与删除。** 编辑先确认取消原待发项，再恢复原文、引用及附件标记，与已有草稿合并；取消失败时原队列和草稿保持。删除会实际取消指定待发项，请求期间禁用冲突操作并显示处理状态。

**关闭排队。** 执行中按发送、回车或另一种发送快捷键均不提交，内容保留输入框；已有队列继续。设置在重载后保留，输入区可重新开启。翻译等待期间关闭排队，翻译返回也不会自动发出。

**在侧边聊天中打开。** 指定消息原子移入右侧独立会话，立即提交原调度器。原群成员、项目、规格、引用、翻译、附件和冻结权限随原工作保留，主聊天不切换；右侧可继续发送、查看实时回复、搜索、重载恢复、关闭或切到主区域。

移转后仍受员工串行、模型时段、目录锁及其他原执行限制，右侧显示等待原因。服务器提交成功但回执丢失时，刷新后可重新读取同一侧聊；本地恢复记录清理失败会明确提示，已确认的侧聊仍正常打开。切到其他右栏工具后，再恢复相同会话也会回到侧边聊天。

**停止并继续。** 沿用执行器真实支持的停止动作，原调用确认结束后继续原队列。下一条被模型时段阻挡时，按钮也会立即退出“正在停止”；没有把取消后续跑称作运行中注入。

两侧各自处理草稿、搜索快捷键、消息定位和预览关联。项目未保存主会话选择时也不会因新建侧聊而切走；侧聊负责人、模型及工作目录来自目标线程。复验同时修复助手详情关闭按钮被固定侧栏按钮遮挡的问题。

## 安装交付

本聊天没有独立打包或安装。统一打包任务于 2026-11-24 完成安装，构建从 `20261123220807` 更新为 `20261123234952`。签名、主进程、原生宿主及数据保留检查通过，应用无调试参数。安装后的 ASAR SHA-256 为 `9264deecde193876b12b2c786a1aedc9393c8a9957f1ab04e35e3cd307bb42e3`，本聊天已只读核对正式应用版本及同一哈希，39 项冻结输入全部匹配。

最终凭据见[统一安装回执](assets/2026-11-23-claude-proxy-toggle/installation.json)、[包来源核对](assets/2026-11-23-claude-proxy-toggle/candidate-proof.json)及[队列交付复核](assets/2026-11-23-queue-actions/installed-review.json)。正式包中的 renderer 共 275 个文件已逐项核对，包内复验使用同一提取结果。

本轮使用隔离数据和合成执行器，验证真实 UI、HTTP、事务、队列及状态更新，没有请求真实模型。因此不将这些结果表述为所有模型服务的实网执行成功。

## 证据

验证按以下口径分别记录，重叠测试不相加。所有命令使用现有 runner 的 60 秒进程组硬超时，完整命令、退出码及用时保存在各回执中。

| 验证范围 | 结果 | 证据 |
| --- | --- | --- |
| 宿主队列、会话、投影、运行时、项目协作 | 5 文件 218 项通过，新增移转用例 15 项 | [宿主记录](assets/2026-11-23-queue-actions/host/verification.md) |
| Workspace 核心接收与冻结绑定 | 19 项通过 | [核心日志](assets/2026-11-23-queue-actions/host/core-tests.log) |
| 聊天、线程缓存、草稿、定位、队列控件 | 36 文件 578 项通过，6.016 秒 | [最终聊天回执](assets/2026-11-23-queue-actions/notices-complete.json) |
| 桌面类型与独立 UI 构建 | 退出 0，2.270 秒及 17.648 秒 | [类型](assets/2026-11-23-queue-actions/typecheck-ready.json)、[构建](assets/2026-11-23-queue-actions/renderer-build-ready.json) |
| 整库边界、许可、架构、类型和测试 | 135 文件通过、3 文件跳过；1795 项通过、10 项原条件跳过，33.674 秒 | [整库回执](assets/2026-11-23-queue-actions/repository-verify.json) |
| 真实 Chrome 队列操作 | 9 组通过，7.513 秒，5 次合成调用 | [逐项结果](assets/2026-11-23-queue-actions/browser-ready-final/checks.json)、[命令回执](assets/2026-11-23-queue-actions/browser-ready-final.json) |
| 真实 Chrome 消息导航回归 | 11 组通过，21.851 秒 | [逐项结果](assets/2026-11-23-queue-actions/navigation-verified/checks.json)、[命令回执](assets/2026-11-23-queue-actions/navigation-verified.json) |
| 候选包内队列与导航 | 队列 9 组、导航 11 组通过，均已清理 | [包内队列](assets/2026-11-23-claude-proxy-toggle/packaged-queue-final/checks.json)、[包内导航](assets/2026-11-23-claude-proxy-toggle/packaged-navigation/checks.json) |
| 手动停止与后续时段阻塞 | 一次真实停止 HTTP，200 / requested；取消一次，后续调用未启动 | [停止证明](assets/2026-11-23-claude-proxy-toggle/packaged-queue-final/manual-stop-proof.json) |

整库验证先于最后的助手详情互斥小修；该改动之后重新通过类型、独立构建、578 项聊天及上述两组浏览器回归。随后相同侧聊重新打开的一行依赖修正，另经最终类型、构建及队列 9 组实际验证。统一打包阶段另核对了全部 4,200 项输入稳定，最终包内结果与此前独立构建证据分开保留。

最终浏览器记录页面异常和外网请求均为零；[队列清理](assets/2026-11-23-queue-actions/browser-ready-final/cleanup.json)及[导航清理](assets/2026-11-23-queue-actions/navigation-verified/cleanup.json)确认浏览器、宿主和临时工作区已关闭、删除。以下截图来自实际独立构建，深浅主题校验了真实 data-skin 和背景差异，窄窗口校验关闭按钮未越界。

![浅色侧边独立会话](assets/2026-11-23-queue-actions/browser-ready-final/side-chat-light-1440.png)

![深色窄窗口侧边聊天](assets/2026-11-23-queue-actions/browser-ready-final/side-chat-dark-800.png)

前期失败记录保留：主题夹具仅第一次写 system 导致深色截图仍为浅色，最终改为每次加载按系统色重新解析并断言；侧栏展开动画未结束时量几何产生误报，改为等待实际动画完成。助手详情按钮遮挡是真实产品问题，已修复，没有绕过点击。

首次包内队列复验暴露了尚未消除的时段计时竞争：无论越界 500 毫秒还是一分钟，在点击前推进时钟都会允许宿主先自动停止。最终仅修改永久证据目录中的验收副本，在真实停止请求进入合成执行器取消回调后、释放当前调用前推进时钟；原脚本和生产包保持。全部原断言保留，额外确认正确 turnId/queueId、一次取消、调用数 4→4、当前 cancelled、下一条 queued/idle。见[诊断](assets/2026-11-23-queue-actions/packaged-stop-diagnosis.md)、[副本精确改动](assets/2026-11-23-claude-proxy-toggle/queue-fixture-amendment.json)和[原失败](assets/2026-11-23-claude-proxy-toggle/packaged-queue/failure.json)。

两份独立审查见[宿主与回执](assets/2026-11-23-queue-actions/host/final-review.md)、[线程缓存与来源登记](assets/2026-11-23-queue-actions/store/final-review.md)。[本轮 UI 差异](assets/2026-11-23-queue-actions/ui-task-changes.patch)、[最终源码指纹](assets/2026-11-23-queue-actions/source-final.json)、[上游 17 项登记核对](assets/2026-11-23-queue-actions/store/vendor-registration.json)及[统一交接](assets/2026-11-23-queue-actions/handoff.json)供复核。

宿主专项验证后共享 runtime 合入两行 Claude 代理接入，内存撤销这两行后精确命中专项测试时的哈希，其余七项宿主文件一致；队列实现无额外漂移。原哈希没有覆盖改写，[精确增量](assets/2026-11-23-claude-proxy-toggle/runtime-integration.json)及最终浏览器对合并宿主的验证分别保留。

## 自行复核

前置条件是本仓依赖已安装，使用现有 Node、Python 3 和 Google Chrome。所有数据写入脚本生成的临时工作区；以下构建只写独立目录，不替换日常应用。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run test:notices -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
npm run build:ui -w @dravion/desktop-client -- --outDir ../../.build/queue-actions/renderer
DRAVION_SMOKE_RENDERER=.build/queue-actions/renderer DRAVION_SMOKE_OUTPUT=.build/queue-actions/recheck node docs/reports/assets/2026-11-23-claude-proxy-toggle/run-packaged-queue.mjs
DRAVION_SMOKE_RENDERER=.build/queue-actions/renderer DRAVION_SMOKE_OUTPUT=.build/queue-actions/navigation-recheck node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

队列复验入口校验冻结原脚本哈希，并仅在证据目录生成时序确定的副本；源码后续变化时会明确拒绝套用旧替换。安装后可在执行中发送另一条消息，打开输入框上方待发项的更多菜单，依次检查编辑、侧聊和关闭排队。关闭排队后先保留一段草稿，再按回车核对未发送；移入侧聊后应看到独立回复或实际等待原因，主聊天和原草稿保持。

## 参考

需求见 [队列细化](../requirements.md#queue-actions-20261123)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#queue-actions-20261123)，复用来源见 [源码登记](../source-provenance.md)。源码沿用 WorkspaceRuntime 和 WorkspaceConversations；界面主要在 renderer/SideChat、queue-actions 及 OpenMausBot 原 Composer、store 中。

未提交、推送或切换分支，保留共享工作区其他任务的改动。本轮队列交付已随统一构建安装，源码、包内验收和安装证据分别保留。
