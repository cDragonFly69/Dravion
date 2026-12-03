# Dravionbot 内嵌用量监控与 Mac 安装

日期：2026-11-11。范围：R82、ADR-061、U 阶段第 11 节。

## 1. 一句话结论

Dravionbot 已装上内嵌的 Token、额度与余额监控，查看用量不再打开旧的独立设置窗口。真实账户读取和一次真实模型回复已验证，原消息及任务数据保留。系统小组件已登记并获得新宿主的数据更新，系统添加和点击跳转还没有完成实机验收。

## 2. 做完了什么

**用量直接在 App 里看。** 打开“Dravion 功能”，选择“额度与用量”，即可切换 Token 消耗、账户额度和会话用量。可以查看输入、缓存读写、输出、消耗趋势、客户端及模型分布，也可以按客户端和时段筛选、逐页查看会话。

**监控口径保持原样。** 继续使用已有账本和计价，费用标为参考值；没有价格、来源缺项和真实零值分别显示。额度只显示剩余，余额账户显示金额。没有返回额度的账户保留原因，Dravion 项目任务统计单独折叠，并提示不能和本机客户端统计直接相加。

**只迁入监控能力。** 新宿主移除了打开旧设置窗口的命令。DragonAPI 的其他插件、完整设置与更新入口不再随此页面接入；原源码及兼容入口仍保留。独立 DragonAPI 应用和它的数据没有被删除。

**小组件由 Dravionbot 提供数据。** 安装包内保留额度、Token、花费、会话及任务小组件，品牌和跳转使用 Dravionbot。额度与用量小组件的链接指向内嵌页面，任务链接仍定位相应任务。运行中的新宿主持续更新原 App Group，独立 DragonAPI 无需运行。

**安装保留原数据。** 新版本已替换 `/Applications/Dravion.app`，构建号为 20261111135811。备份中的 176 条消息逐条比较一致，2 个项目、7 个角色、29 个任务保持原语义；本次真实验收只增加一问一答及对应调用记录，原有任务没有被继续执行。

安装前的应用、业务目录、偏好与 App Group 备份保存在本机 `/Users/dragonfly/Library/Application Support/Dravion Backups/20261111-132205-universal-mac`，目录权限为 0700。备份校验覆盖 18,749 个文件和符号链接，没有导出钥匙串。

## 3. 没做完什么

**系统小组件添加与点击。** 扩展已登记到安装版，发布文件也已更新；但安装后桌面自动化工具在连接应用时反复返回 `timeoutReached`。因此安装后的窗口再验、系统添加和实际点击不记为通过。用户可从应用程序打开 Dravion，再通过桌面“编辑小组件”选择 Dravionbot 核对；旧应用的小组件不会因新包签名检查而视为已迁移。

前序 Mac 验收中的真实麦克风听写仍未测试，本轮没有开启录音；该项需要用户在场进行一次语音输入。Windows 用量能力尚未接入，也没有 Windows 实机结果。Mac 包使用开发签名，未公证。

## 4. 证据

测试、签名包实机操作、安装后数据核对分别留证，证明范围不混用。下表链接均指向仓库内保留的结果，原始长日志留在构建目录并随其清理。

| 验证 | 本轮结果 | 证据 |
| --- | --- | --- |
| 原生桌面服务 | 32 项测试、5 组，通过；执行 2.671 秒，60 秒硬截止 | [测试摘要](assets/2026-11-11-mac-usage-and-install/validation.md) |
| 桌面契约与类型 | 240 项测试通过，619 毫秒；类型检查通过 | [测试摘要](assets/2026-11-11-mac-usage-and-install/validation.md) |
| 仓库验证 | 边界、许可、类型检查及 488 项测试通过；测试 14.90 秒 | [测试摘要](assets/2026-11-11-mac-usage-and-install/validation.md) |
| 包内原生 smoke | 7 组检查通过，使用隔离执行器 | [协议验收](assets/2026-11-11-mac-usage-and-install/packaged-native-smoke.json) |
| 内嵌页面 | 样例浅深色、筛选、分页、监控开关通过；同一签名包真实读数和第二页通过 | [样例操作](assets/2026-11-11-mac-usage-and-install/fixture-ui-verification.json)、[真实操作](assets/2026-11-11-mac-usage-and-install/release-ui-verification.json) |
| 真实模型 | Codex 官方命令行 gpt-6-astra 返回指定文本；输入 20,129、输出 104 tokens | [调用用量](assets/2026-11-11-mac-usage-and-install/real-model-usage.json) |
| 原数据与安装 | 原消息、原 assignment 和状态语义保持；仅一个安装版原生写者 | [数据核对](assets/2026-11-11-mac-usage-and-install/data-preservation.json)、[安装结果](assets/2026-11-11-mac-usage-and-install/install-verification.json) |
| Widget | 安装版扩展唯一登记；五种数据文件在安装后更新 | [登记结果](assets/2026-11-11-mac-usage-and-install/widget-registration.json)、[数据发布](assets/2026-11-11-mac-usage-and-install/widget-publish-verification.json) |

外层、原生宿主与 Widget 的版本、App Group 和 SHA-256 见 [包元数据](assets/2026-11-11-mac-usage-and-install/package-metadata.json)。构建包、暂存副本及安装包均通过 `codesign --verify --deep --strict`。真实模型只有一次文本往返，不代表所有客户端和长任务均已验收。

以下图片来自开发预览的隔离样例，证明界面布局与浅深色显示，不是用户的真实账户金额或安装后的截图。签名包实机验证仅保留脱敏状态，未把真实会话名称、日志、账户数据或凭据复制进仓库。

![Token 消耗，浅色隔离样例](assets/2026-11-11-mac-usage-and-install/usage-light.png)

![账户额度，深色隔离样例](assets/2026-11-11-mac-usage-and-install/quota-dark.png)

其余视图可查看 [深色 Token](assets/2026-11-11-mac-usage-and-install/usage-dark.png)、[客户端与模型分布](assets/2026-11-11-mac-usage-and-install/usage-breakdown-dark.png)、[会话分页](assets/2026-11-11-mac-usage-and-install/usage-sessions.png)和[浅色额度](assets/2026-11-11-mac-usage-and-install/quota-light.png)。

## 6. 怎么自己复核

从应用程序打开 Dravion，进入“Dravion 功能”的“额度与用量”。依次切换三个页签，选择时段与客户端，再进入会话第二页；这些操作应留在同一主窗口。关闭 Token 监控后显示关闭状态，重新开启后恢复读取。

自动验证需要本仓依赖已安装，以及本机已有的 Node、Xcode 与 Swift 构建环境。从仓库根目录执行以下命令；原生脚本将编译和测试执行分开，对后者设置 60 秒硬截止。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm --prefix apps/desktop-client test
npm --prefix apps/desktop-client run typecheck
cd apps/desktop-client
node scripts/test-native-unit.mjs
codesign --verify --deep --strict /Applications/Dravion.app
```

## 7. 参考

实现继续由既有桌面宿主维护，详细命令、边界与完成记录位于阶段文档。

- [U 阶段第 11 节](../milestones/U-universal-desktop.md#11-dravionbot-内嵌用量监控与安装完成记录)、[R82](../requirements.md)、[ADR-061](../decisions.md)。
- [原生统计投影](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopSpend.swift)、[内嵌用量界面](../../apps/desktop-client/renderer/desktop-usage.tsx)、[额度宿主](../../platforms/desktop/Sources/Relay/DesktopBridge/RelayDesktopUsage.swift)。
- [原生用量测试](../../apps/desktop-client/native/Tests/DesktopHostTests/DesktopSpendTests.swift)、[来源登记](../source-provenance.md)。

工作保留在原 `desktop/scheduler-visuals` 分支，已有改动未覆盖，没有提交或推送。本次开发预览和隔离宿主已结束，安装版作为日常应用保持运行。
