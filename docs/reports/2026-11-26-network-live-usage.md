# 额度读取与网络实时用量

日期：2026-11-26。范围：R29／R77／R78／R82／R96，U 统一桌面客户端。

## 1. 当前结论

已安装正式版本 `20261126091019`，包含额度读取修复、实时 Token 面板和本次 Muyu 实际窗口对照后的界面修正。账号额度不再被历史扫描拖住；聊天右侧“网络”可以切到当前会话的“Token 用量”。安装版验收通过，聊天、配置和附件数据保留。

继续任务后已完成 Muyu 实际窗口对照：修正次行行高、折叠行密度、字距和详情布局，补齐独立连接标记，并按实际行为在关闭后重置展开项。字体文件与参考应用相同；验收覆盖下述组件参数和交互，不宣称整窗截图零像素差异。

## 2. 做完了什么

**读取状态分离。** 原账号页把账号刷新、命令等待和所有客户端的历史扫描合成一个“读取中”，打开账号页还会启动扫描。因此账号来源失败后，另一项未结束的扫描仍使标题保持读取中。现在只有客户端 Token／会话用量页启动扫描；账号状态与扫描进度分别显示。

历史扫描等待上限为 30 秒，账号来源读取上限为 20 秒。失败保留上次成功读数，迟到结果不能覆盖新请求；同来源未退出前不会重复启动。更换统计范围会清除旧范围的汇总，防止旧数字挂在新筛选下。超时取消的是等待与可取消任务，不声称能强制终止所有第三方非协作读取器。

**网络与用量二级导航。** 网络工具内提供“网络／Token 用量”，当前会话显示供应商、API 主机与协议类型、模型、输入输出、缓存及调用状态。执行器的累计回执进入原调用账本，最终回执覆盖中途值，失败保留已报告消耗；未知显示“未报告”或横线，真实零仍是零。

可见页面每 1.5 秒串行刷新，切换页面、收起或应用隐藏时停止。读取失败保留上一份结果并提供重试，超过 10 秒结束界面等待；不可取消的 Electron 网络 IPC 共用同一个未结束请求。历史供应商目录按配置指纹缓存 60 秒，实时查询不重复扫描历史进度事件。API 地址在持久化事件前剔除凭据、路径、查询和片段。

**网络行与独立栏宽。** 网络工具默认宽度 360px，独立记忆拖动宽度；文档、浏览器和终端沿用原宽度。折叠行高 39px、内边距 4×6px、间隔 8px、域名 12px／15px、次要文字 11px／16px、字距 0.16px、路线标签 10px／500，代理绿色、直连黄色。浅色底为 #fafafa，深色底为 #171717。

详情按域名、端口、发起者、路线、开始、持续、数据两列展示，文字 12px／16px，行列间隔 4px／12px。右侧 24px 标记按钮独立于展开，悬停或键盘聚焦时出现，选中后保持可见。关闭网络或切到 Token 后重置展开项，标记保留在本次监控内；减少动态效果可用。

字体从官方 Geist 1.8.2 npm 包取得，先验证包完整性再提取；与 Muyu 的字体 SHA-256 相同，原 OFL 许可随应用资源交付。REA 与 Craft 只读研究了参考网络资源，没有把其私有 JS／CSS 导入产品。

## 3. 尚未完成与限制

**参考范围。** 已实际操作 Muyu 的代理、直连、多行展开、关闭与重开，并观察浅深色窗口。截图工具可能压缩图像，且 Dravion 的数据、来源名称和新增 Token 导航不同；证据支持已列参数与交互对齐，不支持整窗零差异。Muyu 的 AI 连接解释未引入，连接标记仅为本次监控状态；直连文案明确描述应用上游代理，不承诺绕过系统 VPN。

**实时读数取决于执行器回执。** Codex App Server、Claude、DSH 和 Pi 的既有读数通过统一桥接更新。部分 CLI 只在一次回复或终态报告 Token，期间显示等待回执；不会按文字长度估算。未报告的实际 API 地址保持未知，官方订阅默认地址没有凭空补写。

**真实来源失败原因没有被替代。** 本轮修复了状态混用与无限等待机制，未用真实账号发起模型调用，也没有将截图中的 WorkBuddy 单次失败归因为某个供应商故障。来源自身的登录／网络错误仍需按其实际回执判断。

## 4. 证据

本次实际窗口续验修正了前轮两个结论：次行应为 16px 行高，并非 13.75px；Muyu 关闭网络后会卸载列表，再打开时展开项重置。原测量记录保留，[实际观察与修正](assets/2026-11-26-network-live-usage/gui-reference/observations.json)为当前依据；参考裁切已遮掉域名、时间、流量、客户端和会话内容。

续验宿主 149 项、网络界面 25 项、账号界面 49 项及类型检查通过，见[专项](assets/2026-11-26-network-live-usage/gui-targeted-authorized/verification.json)；追加关闭重开断言后，[最终界面 25 项](assets/2026-11-26-network-live-usage/gui-ui-final/verification.json)再次通过。初次沙盒执行因回环监听权限失败，保留在 `gui-targeted`，没有当作产品故障或成功。

最终类型检查 2.106 秒、构建 19.225 秒，见[构建](assets/2026-11-26-network-live-usage/gui-build-final/verification.json)。整库 `npm run verify` 36.681 秒通过，1,995 项通过、1 项跳过，见[整库复验](assets/2026-11-26-network-live-usage/gui-repository/verification.json)。

开发编译产物的[窗口专项](assets/2026-11-26-network-live-usage/gui-window/result.json)通过，实测浅深色 39px 行高、16px 次行、0.16px 字距、24px 标记、详情间距以及无溢出。真实回环代理／直连、标记键盘切换、切页重置展开、动态 Token 120 到 285、暂停与减少动态均通过；[测量](assets/2026-11-26-network-live-usage/gui-window/network-live.json)和[清理](assets/2026-11-26-network-live-usage/gui-window/fixture-cleanup.json)可复核。

本次签名候选 `20261126091019` 用时 162.116 秒，4,335 个输入在构建前后一致，严格签名通过，见[构建回执](assets/2026-11-26-network-live-usage/gui-package/build.json)。相较前轮，只有网络面板、样式与对应两份测试共四个输入变化，见[变更摘要](assets/2026-11-26-network-live-usage/gui-source-changes.json)。使用包内原生宿主的[包内专项](assets/2026-11-26-network-live-usage/gui-packaged/result.json)通过；[清理记录](assets/2026-11-26-network-live-usage/gui-packaged/fixture-cleanup.json)确认临时数据、窗口与调试端口释放。

正式安装版使用隔离数据重跑同组[窗口专项](assets/2026-11-26-network-live-usage/gui-installed/result.json)通过，真实回环代理／直连、界面测量、合成实时回执和当前会话归属均正常。[安装版清理](assets/2026-11-26-network-live-usage/gui-installed/fixture-cleanup.json)确认正常退出且临时数据删除，没有发起真实模型请求。

前轮专项包含 149 项宿主测试、23 项网络／用量界面测试、49 项账号界面测试和 13 项原生测试，全部通过；桌面类型检查通过。原生测试覆盖卡住来源、取消不协作、迟到结果、重试、旧数据保留、筛选切换、累计回执和地址脱敏。各组有 60 秒硬超时，见[专项回执](assets/2026-11-26-network-live-usage/targeted-final/verification.json)。

最终桌面构建通过，类型检查 1.857 秒、UI 与宿主构建 17.748 秒，见[构建回执](assets/2026-11-26-network-live-usage/build-final/verification.json)。[原生调试测试构建](assets/2026-11-26-network-live-usage/build-final/native-build.log)通过；首次沙盒构建因 Swift 模块缓存写权限失败，获授权后完成，没有把权限失败记成代码失败。

首次签名打包因另一项构建改写共享原生构建记录而被保护检查中止，未生成可安装候选，见[失败日志](assets/2026-11-26-network-live-usage/package/package.log)。确认并行构建退出后重新打包，128.194 秒完成候选 `20261126024745`；4,335 个输入构建前后一致，严格签名通过，见[签名包回执](assets/2026-11-26-network-live-usage/package-retry/build.json)。包内字体及许可与源文件摘要一致，见[字体核对](assets/2026-11-26-network-live-usage/package-retry/font.json)。

整库 `npm run verify` 复验通过，1,995 项通过、1 项跳过。首次唯一失败是既有 DSH 进程夹具读到空 PID 文件，未修改测试断言；停止并行窗口验收后复验通过。两份原始记录均保留：[首次](assets/2026-11-26-network-live-usage/repository/verification.json)、[复验](assets/2026-11-26-network-live-usage/repository-recheck/verification.json)。

Electron 窗口检查使用临时 Workspace 数据。直连和代理来自真实本地 HTTP／CONNECT 流量；运行中的 Token 用合成 HTTP 回执验证 120 到 285 的更新，真实账本归属由宿主测试验证。浅深色、359px 内容区、900×640 窗口、展开保留、键盘切换、收起暂停、减少动态、重载及无异常通过。见[窗口结果](assets/2026-11-26-network-live-usage/browser-final/result.json)、[渲染测量](assets/2026-11-26-network-live-usage/browser-final/network-live.json)与[进程清理](assets/2026-11-26-network-live-usage/browser-final/fixture-cleanup.json)。

前轮同组窗口检查在签名候选中再次通过，使用包内宿主，`packaged=true`；见[包内结果](assets/2026-11-26-network-live-usage/packaged/result.json)、[实测数值](assets/2026-11-26-network-live-usage/packaged/network-live.json)与[清理回执](assets/2026-11-26-network-live-usage/packaged/fixture-cleanup.json)。以下为本次修正后窗口截图，内容均为隔离测试数据。

![浅色代理与直连](assets/2026-11-26-network-live-usage/gui-packaged/network-monitor-light.png)

![深色实时用量](assets/2026-11-26-network-live-usage/gui-packaged/live-usage-dark.png)

初次窗口测试缺少 CONNECT 代理夹具支持；补齐后发现深色选择器没有命中本项目主题、减少动态全局样式为 0.00001 秒。修正配色与正确验收阈值后复验。失败证据保留在同目录 `browser` 和 `browser-tunnel`，没有冒充通过。

参考证据只包含工具范围、文件摘要和样式测量，见[参考记录](assets/2026-11-26-network-live-usage/reference.json)。字体来源见[清单](../../third_party/geist-font/source-manifest.json)。

## 5. 自行复核

本机已安装项目依赖及 Xcode。以下专项使用合成数据，不发起付费模型调用；证据目录必须是新目录。

```sh
cd /Users/dragonfly/codeproject/Dravion
node apps/desktop-client/scripts/build-native.mjs --debug --tests
python3 scripts/verify-dsh-desktop.py --suite request-usage --native-binary-dir platforms/desktop/.build/out/Products/Debug --evidence-dir /tmp/dravion-network-live-recheck
npm run verify
```

打开聊天右侧“网络”，切换“Token 用量”。进入真实对话时，先核对供应商、请求／实际模型，再观察执行器回执到达后的计数。尚无回执的横线不是零消耗。

## 6. 参考与交付状态

需求位于 [requirements](../requirements.md#network-live-usage-20261126)，阶段记录位于 [U](../milestones/U-universal-desktop.md#network-live-usage-20261126)。主要入口为 `apps/desktop-client/renderer/network-panel.tsx`、`live-usage-panel.tsx`、`use-live-monitor.ts`，账本投影为 `host/workspace-usage.ts` 与 `host/workspace-request-usage.ts`，额度生命周期为 `platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopSpend.swift` 与 `RelayDesktopQuotaServices.swift`。

本次安装器将 `20261126024559` 更新为 `20261126091019`，状态 passed／verified。392 条消息、176 项分工及配置、知识、附件摘要保持，activeOrUnconfirmed=0、databaseQuickCheck=ok；正式应用与宿主正常启动且没有调试参数。旧版保存在独立废纸篓目录，额外候选副本已清理，见[安装回执](assets/2026-11-26-network-live-usage/gui-installation.json)。

最终[交付复核](assets/2026-11-26-network-live-usage/gui-delivery-review.json)核对安装身份、4,335 个当前源码输入、严格签名、报告链接以及本次所有隔离进程、端口和临时目录。实际 Muyu 观察已完成；原始窗口截图和私有资源已删除，共享证据仅保留测量摘要与脱敏裁切。

前轮安装器暂存候选时，另一任务已将正式应用更新为 `20261126024559`，身份保护在替换前中止操作，未移动正式应用或写入业务数据，见[中止记录](assets/2026-11-26-network-live-usage/installation.json)。随后核对两包的 4,335 个源码输入完全相同，界面 ASAR 摘要相同；正式原生宿主按其自身构建回执核验通过，因此当时复用已安装包。

前轮共享[安装回执](assets/2026-11-26-workbuddy-doubao-stability/installation.json)为 passed／verified，消息、配置、分工、知识与附件摘要均保持；[当时的安装版专项](assets/2026-11-26-network-live-usage/installed/result.json)及[清理回执](assets/2026-11-26-network-live-usage/installed/fixture-cleanup.json)通过。[历史交付核对](assets/2026-11-26-network-live-usage/shared-package-review.json)保留当时尚未完成参考窗口对照的状态，当前状态以上述续验记录为准。

本轮在原分支 `desktop/scheduler-visuals` 修改，保留其他任务的工作，没有提交或推送。重复候选、失败安装的暂存副本及本轮私有参考研究文件已清理；永久证据只保留摘要、测试回执和自有界面截图。
