# U 本地插件与 MCP 安装报告

日期：2026-11-13。范围：R95、ADR-069、U 统一桌面客户端。

## 1. 一句话结论

本机 Dravion 已更新，七类本地插件全部安装并启用。侧栏“本地插件”可管理安装、启停、卸载、导入和导出；支持的模型连接会在下一轮取得相应 MCP 工具。

## 2. 做完了什么

文件、图片和 Git 已接入真实本地工具，可读取当前工作目录、返回实际图片、查看本地仓库状态与差异。知识、技能、自动化和浏览器复用原有宿主与授权，停用后旧调用立即失去访问权，重新启用只对新调用生效。

安装状态由原生宿主写入现有数据库，重启后保留。正式应用中七项均显示“已启用”，安装记录与插件内容指纹一致；Bot 仍使用 DeepSeek Harness。远程连接及聊天、员工、模型和调度配置核对一致。

分享文件已从签名包的真实宿主导出，集合为 [Dravion 本地插件 ZIP](assets/2026-11-13-local-plugins/Dravion-local-plugins-1.0.0.zip)。解压后在兼容 Dravion 中逐个导入 JSON，具体步骤见[安装说明](assets/2026-11-13-local-plugins/plugins/README.md)。应用内导出已验证真实文件保存，再将保存的文件导入安装；修改包内容会被拒绝。

## 3. 验证范围与边界

本轮完成 macOS 本机安装。插件文件是 Dravion 专用声明包，MCP 实现随应用交付，不能直接装进其他 MCP 客户端；Windows 宿主尚未实现，本轮没有把它显示为可用。

工具按当前会话和员工权限提供。文件、图片和 Git 限当前工作目录；知识不含私人记忆；自动化只启动已授权脚本，启动票据不代表执行成功，已启动脚本仍由原自动化页面管理。

验证包含真实 MCP 协议和本地工具执行，模型回复部分使用隔离夹具。没有向私人聊天发送测试消息，因此不将这些结果描述为线上模型已经实际使用或理解了全部工具。

## 4. 证据

下面各组验证均通过，彼此有重叠，数量不能相加成不重复总数。后端测试使用 60 秒硬上限，构建单独计时；原始结论摘录保存在[验证摘要](assets/2026-11-13-local-plugins/verification-summary.json)。

| 验证范围 | 结果 |
| --- | --- |
| 原生宿主 | 86 项测试、12 个套件；3.449 秒 |
| RelayCore 能力、技能、读图、浏览器与 Pi 回归 | 两个测试产品分别通过 46 项和 6 项；3.427 秒、1.004 秒 |
| 插件及原连接界面 | 19 项测试、3 个文件；进程 1.309 秒 |
| 桌面 TypeScript | 384 项测试、26 个文件；类型检查通过 |
| 根目录 `npm run verify` | 632 项测试、55 个文件；完整检查 18.759 秒 |
| 签名包界面与原生宿主 | 插件安装、真实下载与导入、两次原生进程重启均通过 |

标准 MCP SDK 客户端完成握手、工具发现、文本文件读取及原图 SHA-256 比对；越界读取与错误令牌被拒绝。原生测试还覆盖文件替换、特殊文件、Git 配置命令拒绝、授权撤销、知识卡片与自动化实际回执。

签名包的[界面验收](assets/2026-11-13-local-plugins/packaged-smoke.json)覆盖浅深色、窄窗口、导入检查及原连接入口；[进程重启验收](assets/2026-11-13-local-plugins/plugin-host-checks.json)覆盖全部七包和“全部卸载后不自动恢复”。隔离进程与测试数据均已清理。

### 构建与正式安装

已安装版本为 0.1.0，构建号 `20261113171825`。3,513 个源码输入在构建前后保持一致，严格签名校验通过，七个插件资源随包完整交付；详见[构建记录](assets/2026-11-13-local-plugins/build.json)和[资源核对](assets/2026-11-13-local-plugins/packaged-resources.json)。

| 产物 | SHA-256 |
| --- | --- |
| app.asar | `3d3173583ec64b63dd32065dd8d3c091cc16d71322089a80ad8ab18f92eef4f8` |
| DravionDesktopHost | `069bbbfa2bab3b5c8292a0b8e1d61c016663f6d147485959172b60bdbd4f7daa` |

安装器在没有运行中或待确认业务时正常退出旧版，将旧 App 移入废纸篓并打开正式安装。前后 283 条消息、118 条任务及配置摘要一致，数据库检查正常；主应用和宿主运行，无调试参数。额外候选副本已删除，见[安装记录](assets/2026-11-13-local-plugins/installation.json)。

随后通过正式界面安装文件、图片、Git 和知识库，保留原有技能、自动化与浏览器三项，观察到“已安装 7”。[正式界面核对](assets/2026-11-13-local-plugins/installed-ui-check.json)与[持久化核对](assets/2026-11-13-local-plugins/installed-plugin-checks.json)共同证明七项已启用，远程连接记录和原消息、配置未变。

### 界面截图

截图来自同一签名包的隔离数据，展示部分插件安装后的浅色、深色和窄窗口状态；正式应用七项安装状态以以上记录为准。截图没有包含私人聊天原文。

![浅色本地插件](assets/2026-11-13-local-plugins/local-plugins-light.png)

![深色本地插件](assets/2026-11-13-local-plugins/local-plugins-dark.png)

![窄窗口图片权限](assets/2026-11-13-local-plugins/local-plugins-narrow-dark.png)

## 6. 怎么自己复核

打开 Dravion 侧栏“本地插件”，可看到七项已启用。导出的包可在兼容应用中通过“导入插件包”核对并安装；停用后重新启用，需要新一轮调用才会提供工具。

开发验证需在 macOS 上准备本仓库依赖与 Xcode 命令行工具。下列隔离验收使用已安装的正式应用，不向真实会话发送消息，也不写正式安装状态。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm run test:connectors -w @dravion/desktop-client
node apps/desktop-client/scripts/test-native-unit.mjs
DRAVION_NATIVE_HOST='/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' node --import tsx apps/desktop-client/scripts/test-local-plugin-host.mjs
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion node apps/desktop-client/scripts/smoke-electron.mjs --local-plugins
```

完整构建与测试日志位于 `/tmp/dravion-local-plugins-z88nv9bj/`，会随临时目录清理。可持久查看的摘要、源码指纹、截图和分享包均已复制进本报告的证据目录。

## 7. 参考

实现与完整完成记录见 [U 本地插件记录](../milestones/U-universal-desktop.md#local-plugins-20261113)，需求见 [R95](../requirements.md)，决策见 [ADR-069](../decisions.md)，复用来源见[来源登记](../source-provenance.md)。

主要实现位于 `apps/desktop-client/native/Sources/DravionDesktopHost/LocalPlugins.swift`、同目录 `LocalPluginCatalog.swift` 与 `LocalPluginTools.swift`，前端位于 `apps/desktop-client/renderer/local-plugins.tsx`；MCP 调用租约接入 `platforms/desktop/Sources/RelayCore/CapabilityDiscovery.swift`。

本轮未提交或推送，保留 `desktop/scheduler-visuals` 分支及工作区其他已有改动。
