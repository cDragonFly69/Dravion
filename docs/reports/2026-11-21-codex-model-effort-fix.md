# Codex 思考等级与重复执行提示修复

日期：2026-11-21（上海时间）  
范围：R67、R82、R88；统一桌面客户端

## 1. 一句话结论

思考等级读取与切换、重连提示重复显示的问题已修复，新版 Dravion 已安装并重新打开。按用户确认取消了尚未执行的旧翻译，原文保留；消息、配置、知识库和附件均通过安装前后完整性核对。

## 2. 做完了什么

**可以独立切换思考等级。** 模型右侧新增紧凑入口，点击打开分档滑条、原生等级按钮和“恢复默认”。支持键盘、鼠标、关闭后焦点恢复及重启保存；浅色沿用暖纸与陶土色，深色沿用炭灰，窄窗口不会裁切。

“只能默认”的根因包括目录刷新没有调用原生模型查询，以及默认客户端与所选供应商的能力记录缺少正确关联。现在刷新会调用所选连接及供应商的 Codex `model/list`，按来源保存能力；只显示客户端实际报告的档位，不猜测或折算等级。运行中的回答保持原配置，修改用于后续调用。

**同一次重连只显示一条。** 原先 stderr 与协议错误分别成为界面消息，造成同一次重连重复。现在仅合并同次调用中相邻、次数与原因一致的记录；展开后仍能看到两份原文。不同原因、轮次或中间有正常进度的重连不会被误删。

**报错能读懂，也能追查。** 服务繁忙提示改为中文；最终失败保留失败状态及重试入口。未知模型资料提示保留具体模型名和原始日志，并明确只是缺少参数资料。执行预检、恢复会话和正式调用现在统一传入所选模型及显式思考等级。

**新版已在本机生效。** 正式安装为 `0.1.0 / 20261121210536`，主程序与原生宿主已重开。旧版移入废纸篓，没有清空；本轮额外候选副本已删除。取消翻译没有启动模型调用，也没有删除原文或消息。

## 3. 没做完什么

**上游繁忙没有被本地修复消除。** 本轮解决提示重复及理解困难，不声称恢复服务端可用性。没有发送真实模型任务，也没有消耗真实模型来证明此次繁忙已恢复。

**截图中的模型名不一致尚不能归因到唯一来源。** `Unknown model gpt-5.6-luna ... fallback model metadata` 表示该进程缺少相应模型资料，不能单凭此句认定实际请求已换模。已消除预检读取本地默认模型而正式调用使用所选模型的不一致；仓库没有硬编码该名称，但现有证据不能证明它就是截图中警告的唯一原因。

本轮验证的是用户截图涉及的本地 Codex 与 CC Switch 供应商路径。独立订阅账号目录、Windows／Linux 实机及真实服务响应不在本轮验收范围。

## 4. 证据

### 实际客户端元数据

2026-11-21 20:31（上海时间），已安装的 Codex CLI `0.171.0-alpha.13` 在当前本机配置下返回以下目录。查询只发送初始化与 `model/list`，进程正常退出，没有启动模型任务；记录未包含密钥。

| 模型 | 本次实际返回的等级 | 目录声明的默认档位 |
| --- | --- | --- |
| gpt-6-astra | low、medium、high、xhigh、max、ultra | low |
| gpt-6.2-astra | xhigh、max | max |

完整记录见[本机模型目录](assets/2026-11-21-codex-model-effort-fix/local-codex-model-catalog.json)。目录默认档位与本机配置覆盖是不同概念；Dravion 的“默认”不发送额外覆盖，让客户端沿用其配置。这是当前本机配置的观测结果，不代表所有提供方；CC Switch 目录在截图之后有更新，也不能据此倒推截图当时已具备同样档位。

### 自动化与界面

最终共享源码的整仓验证按每进程组 60 秒硬上限分四组运行，1,602 项通过、1 项既有跳过，边界、许可、架构及类型检查通过。复用另一任务的[整仓验证记录](assets/2026-11-21-codex-model-effort-fix/shared-repository-final/verification.json)，并保存[来源与复制摘要](assets/2026-11-21-codex-model-effort-fix/shared-repository-final/provenance.json)；本轮较早的 1,598 项结果也保留在证据目录中，两次不合并计数。

本轮宿主专项 183 项、等级 UI 专项 98 项及[提示相关渲染回归 401 项](assets/2026-11-21-codex-model-effort-fix/renderer-notices-tests.txt)通过；这些与整仓测试有重叠，不相加为总数。Swift 的模型目录、CLI、连接器相关套件通过；等级套件并行运行时出现内部 3 秒等待超时，单独重跑 8 项全部通过，保留原失败日志。临时执行器隔离边界测试也通过，真实 executable、外部符号链接和共享桌面 socket 均被拒绝。

开发版真实 Electron 窗口使用 Workspace 权威与真实 Swift 系统进程，通过[模型选择 15 项检查](assets/2026-11-21-codex-model-effort-fix/model-picker-final/result.json)及[执行提示 10 项检查](assets/2026-11-21-codex-model-effort-fix/execution-notices/result.json)。模型目录响应来自隔离的合成协议执行器，证明交互和请求链路，不证明上游服务可用性。所有验证窗口、端口及临时数据均已清理。

首次包因构建中六个源码输入变化被[一致性检查拒绝](assets/2026-11-21-codex-model-effort-fix/package-final/rejection.json)，无效候选已清理；第二次构建期间又发现共享翻译输入变化，因此主动停止自己启动的构建并保留[记录](assets/2026-11-21-codex-model-effort-fix/package-candidate2/rejection.json)。两次均未安装。随后只读等待并复用共同签名包，没有发送跨聊天消息。

### 最终签名包与安装

最终共同候选为 `0.1.0 / 20261121210536`，4,110 个源码输入在构建前后保持一致，严格签名验证通过。20 个本轮关键文件与包的构建输入逐项一致；ASAR SHA-256 为 `3344df3112342551257a1fc719450d6305e495685eee85d9cc4e614439401d24`。详见[构建记录](assets/2026-11-21-codex-model-effort-fix/package-shared/build.json)与[共同包独立核对](assets/2026-11-21-codex-model-effort-fix/shared-build-verification.json)。

使用该候选自身的 Electron 与包内 Swift 宿主，重新通过[等级与模型 15 项](assets/2026-11-21-codex-model-effort-fix/model-picker-packaged/result.json)和[执行提示 10 项](assets/2026-11-21-codex-model-effort-fix/execution-notices-packaged/result.json)检查。数据与模型协议响应仍为隔离夹具；这证明包内交互、持久化及系统通信，不能替代真实服务调用。源码、签名、截图摘要与窗口清理在[最终复核](assets/2026-11-21-codex-model-effort-fix/final-review.json)中记录。

用户明确选择“取消旧翻译并安装”后，21:22 正常退出旧应用，21:23 通过应用已有的 `WorkspaceEngine.stop` 命令取消该翻译。窗口自动化连接持续超时，因此使用同一领域命令的维护入口，并持有正常的独占写入租约；没有用 SQL 改业务状态，也没有启动执行器。该命令在一个事务内确认翻译仍为 queued／idle、执行尚未开始，并核对其余 58,791 条受保护记录未变。见[正常退出](assets/2026-11-21-codex-model-effort-fix/normal-shutdown.json)、[取消回执](assets/2026-11-21-codex-model-effort-fix/translation-cancellation.json)及[维护入口](assets/2026-11-21-codex-model-effort-fix/cancel-queued-translation.mjs)。

取消前另行通过[启动前取消回归](assets/2026-11-21-codex-model-effort-fix/cancellation-regression.json)，1 项通过、9 项未选择；只运行相关用例，硬超时为 60 秒。取消后[安装预检](assets/2026-11-21-codex-model-effort-fix/installation-preflight-after-cancellation.json)为 `activeOrUnconfirmed=0`，数据库完整性正常。原文、翻译对象和 336 条消息均保留。

现有安装器已完成替换、严格签名验证和重开。[安装记录](assets/2026-11-21-codex-model-effort-fix/installation.json)确认正式包与已验收候选一致，主程序和原生宿主运行，无远程调试、inspect 或 fixture 参数；消息、148 条分工、配置、知识库和附件摘要全部保持一致。21:26 的[重开后复核](assets/2026-11-21-codex-model-effort-fix/post-installation-check.json)再次确认翻译仍为取消、原文保留、源码匹配以及进程正常。

正式窗口的重新目视检查受自动化连接超时限制，因此窗口交互证据采用同一签名包此前完成的隔离验收，安装后的结果由进程、签名与数据检查证明。

下面截图直接来自最终签名包的真实窗口，账号和消息是合成验收数据，并非用户正式会话。

![独立思考等级与原生档位](assets/2026-11-21-codex-model-effort-fix/model-picker-packaged/effort-popover-light.png)

![重连合并后仍可展开原始诊断](assets/2026-11-21-codex-model-effort-fix/execution-notices-packaged/execution-expanded-light.png)

## 6. 怎么自己复核

安装后，在 Bot 输入区选择原 Codex 连接及对应供应商，点击模型右侧的思考等级，使用刷新按钮读取目录；选择任一档位，关闭并重新打开应用，确认保存值不变。“恢复默认”清除显式指定，由客户端决定，不表示自动选中最低档。

最终包验证需要 macOS、仓库已有 npm 依赖，以及当前已安装的 Dravion。以下命令只使用临时数据，完成后自动退出并清理；日志保存在指定临时目录中。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY="/Applications/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_OUTPUT="/tmp/dravion-effort-review" \
node apps/desktop-client/scripts/smoke-electron.mjs --model-picker
```

## 7. 参考

实现和证据对应[统一桌面阶段完成记录](../milestones/U-universal-desktop.md)，需求与来源分别见[需求文档](../requirements.md)及[源码登记](../source-provenance.md)。主要代码为 `apps/desktop-client/renderer/ReasoningEffortControl.tsx`、`apps/desktop-client/renderer/model-source-refresh.ts`、`apps/desktop-client/shared/execution-notices.ts`、`apps/desktop-client/host/workspace-runtime.ts` 和 `platforms/desktop/Sources/RelayCore/Providers.swift`。

继续使用现有 `desktop/scheduler-visuals` 分支；未提交、未推送，保留共享工作区其他任务的改动。Magpie 不在此次修改范围。
