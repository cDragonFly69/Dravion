# 侧栏分隔、模型思考滑条与上下文圆环

日期：2026-11-23。范围：U 阶段，细化 R29／R67／R72／R82／R96，包含此前侧栏调整与本次输入区控件。

## 1. 一句话结论

侧栏细分隔线、独立思考等级滑条和上下文圆环已完成，正式版本 0.1.0／20261123191629 已安装并正常重开。模型控件 23 项、侧栏 5 项包内检查及当前整库验证通过，安装前后消息、分工、配置、知识与附件保持一致。

## 2. 做完了什么

**侧栏入口更清楚。** 图标栏右侧增加随主题变化的一像素细线，顶部重复的知识库入口移除。竖栏知识库入口继续支持点击和键盘，会话侧栏收起后仍可用，窄窗口没有横向溢出。实现复用原 Sidebar 与活动栏样式。

**思考等级可以直接调节。** 输入框保留紧凑模型名称，旁边的等级按钮打开小浮层，蓝紫渐变滑条支持拖动、方向键、Home／End 和恢复默认。浮层内的模型名称可以打开原模型目录，Escape 关闭后焦点回到入口。

滑条只提供当前来源实际声明的等级；不支持的旧值明确提示，保存仍走原会话与员工配置。已经开始的调用保留冻结配置，新等级从下一次调用生效。原模型菜单继续负责连接、供应商、模型与等级的显式应用、搜索和分页目录。

**上下文读数有明确来源。** 模型前的圆环在悬停或聚焦时显示已用和剩余比例、已用 token 与窗口容量。Codex 读取客户端最近一次请求的用量和报告的窗口容量，再经原生宿主、持久化和会话投影传给界面。

读数按当前会话及模型、连接、供应商身份校验，切换后隐藏旧值。未报告用量或容量时显示未知；累计消耗和员工配置的上限不作为窗口容量。数据通过既有调用与快照传递，没有增加第二份业务存储。

## 3. 没做完什么

**未做真实模型或 Windows 实机验收。** 本次所有模型调用均为零，专项中的界面数据和原生协议响应均为受控夹具。已完成的证据覆盖 macOS 开发构建、正式签名包、安装重开及分层测试，不包含真实供应商响应质量、付费调用或 Windows 安装结果。

## 4. 证据

### 自动验证

验证结果按层保存，避免用界面截图代替协议或持久化证据。以下时长分别按记录中的命令墙钟或测试运行器口径标注。

| 检查 | 结果 | 证据与范围 |
| --- | --- | --- |
| 模型控件回归 | 105 项通过，命令 1.926 秒 | [定向检查](assets/2026-11-23-composer-model-controls/checks.json)，覆盖控件与模型配置 |
| 侧栏回归 | 64 项通过，命令 2.117 秒 | [定向检查](assets/2026-11-23-composer-model-controls/checks.json)，覆盖现有侧栏行为 |
| 桌面类型检查 | 退出码 0，命令 2.238 秒 | 同一份定向检查记录 |
| 上下文投影与持久化 | 投影 140 项、持久化专项 1 项通过 | [上下文验证摘要](assets/2026-11-23-composer-model-controls/context-validation.json)，验证冻结身份与重开恢复；未保留的时长明确为空 |
| Codex 原生协议 | 27 项通过，测试运行器 16.722 秒 | 同一份上下文摘要；真实连接器消费合成协议，后端测试硬超时 60 秒 |
| 原生宿主调试构建 | 退出码 0，Swift 构建 37.81 秒 | 同一份上下文摘要；不代表正式包已签名或安装 |
| 开发构建模型窗口专项（历史） | 23 项检查通过 | [开发窗口结果](assets/2026-11-23-composer-model-controls/ui-final/result.json)，Workspace 隔离环境、未打包构建 |
| 开发构建侧栏窗口专项（历史） | 4 项界面检查及无渲染异常检查通过 | [开发侧栏结果](assets/2026-11-23-sidebar-divider/navigation-passed/result.json)，浅深色、窄窗口与收起状态 |
| 正式包模型控件窗口专项 | 23 项检查通过 | [包内模型结果](assets/2026-11-23-composer-model-controls/packaged-model/result.json)，同一受控签名包的隔离副本 |
| 正式包侧栏窗口专项 | 5 项检查通过 | [包内侧栏结果](assets/2026-11-23-composer-model-controls/packaged-sidebar/result.json)，浅深色、窄窗口、收起状态及无渲染异常 |
| 当前整库验证 | 1,757 项通过、1 项跳过，命令 35.141 秒 | [共享验证复用记录](assets/2026-11-23-composer-model-controls/repository-shared.json)，297 份记录指纹均匹配，本任务未重跑 |

当前整库结论复用同仓共享任务的 `npm run verify`：退出码 0，135 个文件通过、1 个跳过，1,757 项测试通过、1 项跳过，命令耗时 35.141 秒。复用前核对的 297 份记录指纹全部一致，来源和复用范围见[复用回执](assets/2026-11-23-composer-model-controls/repository-shared.json)；这不是本任务重新执行的结果。

历史失败继续保留。[此前清单检查](assets/2026-11-23-composer-model-controls/repository-delivery.json)在 2.135 秒停于架构清单过期，未进入测试；[更早整库测试](assets/2026-11-23-composer-model-controls/repository-final.json)为 1,739 项通过、1 项失败、10 项跳过，失败于 Codex 账号的一秒轮询。该文件[独立复核](assets/2026-11-23-composer-model-controls/account-recheck.json)28 项通过。这些回执记录当时事实，不再作为当前整库状态。

### 协议与界面证据的边界

原生单元测试让实际 Codex 连接器读取合成的 `thread/tokenUsage/updated`，覆盖最近一次用量、缺失容量和非法容量。投影测试验证仅显示当前线程最新、身份匹配的读数；持久化专项验证驱动传入的身份不能覆盖冻结调用身份，关闭重开后读数仍一致。

上下文窗口截图采用另一层验证：在浏览器收到 `/api/bots` 的正常响应后，仅向私人助手任务注入 56,000／258,000 的上下文及不同的 990,000 累计用量。界面显示 22% 已用、78% 剩余，切换真实选中模型后旧读数消失。它证明显示和身份隔离，**不是真实模型端到端测试**；[专属回执](assets/2026-11-23-composer-model-controls/packaged-model/composer-context-checks.json)明确标记 `endToEnd: false`。

模型目录专项则由本次临时供应商接口和 Python 元数据夹具提供目录、分页及思考等级。它通过实际宿主配置命令保存选择，验证 CCS 全局选择未改；[原生目录记录](assets/2026-11-23-composer-model-controls/packaged-model/effort-native-refresh.json)与[供应商接口记录](assets/2026-11-23-composer-model-controls/packaged-model/supplier-api-requests.json)均标明没有真实模型调用。

此前未通过的脚本轮次涉及旧原生宿主、过时选择器与语言断言、应用设置遮挡、窄视口布局和路由拦截认证。最终复用账号菜单进入外观页，并在正常 fetch 响应后注入上下文；失败轮次不计入成功结论，不另保存长日志。[最终诊断](assets/2026-11-23-composer-model-controls/packaged-model/renderer-diagnostics.json)没有渲染器或接口异常。

### 截图与清理

下面是同一受控签名包在隔离副本中的实际 Electron 窗口截图，已逐张查看。安装后的应用归档和原生宿主摘要与该受测包一致；旧开发构建结果保留在上表作为历史记录。

![侧栏浅色分隔线与知识库入口](assets/2026-11-23-composer-model-controls/packaged-sidebar/sidebar-light.png)

思考等级浮层在浅色与深色窄窗口均保留滑条、模型目录入口和默认恢复。更多状态见[深色侧栏](assets/2026-11-23-composer-model-controls/packaged-sidebar/sidebar-dark.png)、[窄侧栏](assets/2026-11-23-composer-model-controls/packaged-sidebar/sidebar-narrow.png)及[收起侧栏](assets/2026-11-23-composer-model-controls/packaged-sidebar/sidebar-collapsed.png)。

![浅色思考等级浮层](assets/2026-11-23-composer-model-controls/packaged-model/thinking-slider-light.png)

![深色窄窗口思考等级浮层](assets/2026-11-23-composer-model-controls/packaged-model/thinking-slider-dark-narrow.png)

上下文示例中的数字是受控测试值，用于验证比例、文案和布局。[切模型后截图](assets/2026-11-23-composer-model-controls/packaged-model/composer-context-model-changed.png)显示“当前会话尚未报告上下文用量”。

![浅色上下文读数](assets/2026-11-23-composer-model-controls/packaged-model/composer-context-light.png)

![深色上下文读数](assets/2026-11-23-composer-model-controls/packaged-model/composer-context-dark.png)

模型专项进程正常退出，临时业务目录和夹具目录均已移除，见[清理回执](assets/2026-11-23-composer-model-controls/packaged-model/fixture-cleanup.json)。[侧栏专项](assets/2026-11-23-composer-model-controls/packaged-sidebar/result.json)也记录正常退出和临时目录删除；本轮调试窗口没有留给后续聊天。

## 5. 构建与安装

本任务此前三次候选构建均因构建前后的源码指纹不一致而被拒绝，均未安装。之后复用账号额度任务产出的受控稳定包，避免重复打包；下面保留前三轮的拒绝原因。

| 候选轮次 | 构建期间变化 | 结果 |
| --- | --- | --- |
| 第一轮 | 聊天工具、右侧栏冒烟、服务器测试及群聊回执，共 4 个文件 | 源码指纹变化，拒绝安装 |
| 第二轮 | 翻译配置、设置页面、共享契约及测试，共 5 个文件 | 源码指纹变化，拒绝安装 |
| 第三轮 | 桌面命令、Electron 主入口、活动栏及测试，共 5 个文件 | 源码指纹变化，拒绝安装 |

[三次构建摘要](assets/2026-11-23-composer-model-controls/build-attempts.json)保存每轮输入数量、前后 SHA-256 和变化文件名，没有复制构建日志。

正式版本为 0.1.0、构建号 20261123191629。构建前后 4,160 个源码输入一致，严格签名通过；隔离验证副本的应用归档和原生宿主摘要均与构建回执一致，见[构建回执](assets/2026-11-23-composer-model-controls/delivery/build.json)及[共享包复用核对](assets/2026-11-23-composer-model-controls/delivery/shared-build-reuse.json)。包内模型控件 23 项、侧栏 5 项检查全部通过。

应用已安装到 `/Applications/Dravion.app` 并正常重开，主进程和原生宿主均在运行，无调试参数。安装前后 362 条消息、161 项分工，以及配置、知识、知识文件和附件摘要全部一致；旧应用可从本轮专属废纸篓恢复，废纸篓未清空。完整记录见[安装回执](assets/2026-11-23-composer-model-controls/delivery/installation.json)。

[最终核对](assets/2026-11-23-composer-model-controls/delivery/final-check.json)确认安装身份与受测包一致，源码输入仍无变化，测试进程、夹具目录和额外验证副本均已清理，证据中没有日志、数据库或环境凭据文件。三份被拒绝的构建包已移入本轮专属废纸篓，源码指纹继续保留，见[拒绝包清理记录](assets/2026-11-23-composer-model-controls/delivery/rejected-package-cleanup.json)。

## 6. 怎么自己复核

在本机 macOS 仓库根目录执行，前提是已安装锁文件对应的 Node 依赖、Xcode 与 Swift 工具链。下面前四条只做测试；两条窗口命令使用隔离数据和模拟来源，不操作日常工作区。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npm run test:sidebar -w @dravion/desktop-client
npm run typecheck -w @dravion/desktop-client
python3 platforms/desktop/Scripts/test.py --locked --filter RelayCodexTests
npm run build:native:debug -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --model-picker
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --sidebar-navigation
```

脚本默认把新产物写入本地构建目录并负责关闭调试进程；本报告引用的是已复制到仓库证据目录的结果。手动复核时可打开等级浮层，试方向键与恢复默认，再悬停圆环；当前客户端未报告读数时，看到未知提示就是预期结果。

## 7. 参考

本轮需求和完成记录使用同一编号，源码继续复用现有聊天、模型目录、弹层定位与宿主协议。

- [需求 R29／R67／R72／R82／R96](../requirements.md#composer-model-controls-20261123)与 [U 阶段完成记录](../milestones/U-universal-desktop.md#composer-model-controls-20261123)。
- [模型与上下文控件](../../apps/desktop-client/renderer/ComposerModelControls.tsx)、[控件样式](../../apps/desktop-client/renderer/composer-model-controls.css)、[活动栏细线](../../apps/desktop-client/renderer/muse-activity-rail.css)与 [Sidebar](../../third_party/openmausbot-ui/src/components/Sidebar.tsx)。
- [Codex 协议解析](../../platforms/desktop/Sources/RelayCore/CodexConnector.swift)、[系统宿主](../../apps/desktop-client/native/Sources/DravionDesktopHost/SystemHost.swift)、[持久化投影](../../apps/desktop-client/host/workspace-projection.ts)与[会话投影](../../apps/desktop-client/host/projection.ts)。
- [模型专项脚本](../../apps/desktop-client/scripts/smoke-model-picker.mjs)、[上下文专项脚本](../../apps/desktop-client/scripts/smoke-composer-context.mjs)、[来源登记](../source-provenance.md)及 [ADR-061／ADR-073](../decisions.md)。

当前工作保留在已有 `desktop/scheduler-visuals` 分支；未为本任务创建分支、提交或推送。
