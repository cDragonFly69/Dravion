# Claude 风格账号入口与界面层次

发起日期：2026-11-20。交付复核：2026-11-21。范围：R29／R82、U 阶段的账号入口与配色。

## 当前结果

账号入口与整体配色已经落地，当前安装的 Dravion 包含这些改动并已打开。账号行更紧凑，浅色采用温润纸色，深色采用炭灰层次，发送按钮统一使用陶土色。

## 做完了什么

左下角改为头像、原资料显示名、工作区状态和下拉箭头，旁边独立打开桌面组件。点击展开带身份信息的菜单，可进入模型账号、额度、外观和原有设置；长名称省略，折叠侧栏、方向键及 Escape 返回焦点均可用。

Claude 截图中的 Free 不是 Dravion 的订阅状态，因此本地工作区显示“本地”。Claude／Codex 的真实套餐与认证信息仍在各自面板中读取，不根据截图编造；原登录、退出、暂停、账号绑定和调用权限保持原路径。

深色聊天背景为 #191919、侧栏为 #262626、输入区为 #303030；浅色聊天区为 #faf9f5、侧栏为 #f0eee6、输入区为 #fffefa。三级文字、细边框、菜单和账号目录同步调整，发送按钮不再跟随员工身份色变蓝。十三套主题与跟随系统继续使用原存储。

## 证据与验收范围

本轮使用 frontend-design 与 apple-design，并复用已有 Playwright／Electron 隔离验收。截图来自最终签名应用的真实窗口；用户名、账号和分工为合成夹具，不代表用户的真实订阅或模型调用。

| 验收 | 结果 |
| --- | --- |
| 账号与侧栏 | [正式包九项检查通过](assets/2026-11-21-employee-status-and-account/gui-packaged/result.json)，含八个功能页面、草稿保持、键盘、长名称、窄窗口和折叠侧栏 |
| 外观 | [正式包十八项检查通过](assets/2026-11-21-employee-status-and-account/appearance-packaged/result.json)，含十三套主题、系统跟随、持久化、文字对比度及实际发送按钮 |
| 自动回归 | [续作专项 76 项及类型检查通过](assets/2026-11-21-employee-status-and-account/targeted-verification.json)；[整仓验证](assets/2026-11-21-employee-status-and-account/repository-final/verification.json) 1,571 项通过、1 项既有跳过 |
| 当前安装核对 | [本次只读复核](assets/2026-11-20-claude-account-surface/delivery-recheck.json)确认严格签名与 275 个前端文件摘要匹配已验收产物，主程序和原生宿主正常运行且没有调试参数 |
| 安装与清理 | [共同安装记录](assets/2026-11-21-employee-status-and-account/installation.json)确认 320 条消息、139 条分工及其他数据摘要保持；旧包移入废纸篓，测试夹具和候选副本已清理 |

版本为 0.1.0，基础构建号为 20261121161859，前端修订时间为北京时间 2026-11-21 17:34:38。归档 SHA-256 为 `6caf9742cd202c79351dd07b37305230cd735a10c1e22236fb64065401a271cd`。

中断期间，[续作](2026-11-21-employee-status-and-account.md)已把这些界面改动与员工状态修复一同打包、验收和安装。这里复用其冻结产物及测试结果，没有重新覆盖安装；当前共享源码还有后续修改，不能把整个工作区声称为已安装包的构建输入。

本次只交付账号入口与界面质感，不将视觉验收当成真实账号认证、额度、翻译或生图质量验证。Windows／Linux 没有本轮实机证据。原迁移方案的其他缺项仍以各阶段文档为准。

下面是最终包的浅色账号详情和深色账号菜单，原图已复制进本报告的永久证据目录。

![浅色账号详情](assets/2026-11-20-claude-account-surface/final-accounts-light.png)

![深色账号菜单](assets/2026-11-20-claude-account-surface/final-account-menu-dark.png)

## 自行复核

打开 Dravion，点击左下角账号行，进入“模型与连接”查看账号，再到“外观与主题”切换浅色、深色。收起菜单后原聊天草稿应保留，长用户名不会遮挡右侧桌面组件按钮。

若要重跑隔离检查，需要 macOS、已安装的 Dravion 和当前仓库的 Node 依赖；命令启动自己的临时 App，结束后自动清理，不登录真实账号。

```sh
cd /Users/dragonfly/codeproject/Dravion
DRAVION_SMOKE_BINARY='/Applications/Dravion.app/Contents/MacOS/Dravion' \
DRAVION_SMOKE_OUTPUT=apps/desktop-client/.build/account-surface-recheck \
node apps/desktop-client/scripts/smoke-window-lifecycle.mjs --sidebar-account
```

## 参考

需求见[账号入口与界面层次](../requirements.md#claude-account-surface-requirements-20261120)，完成记录见[U 阶段](../milestones/U-universal-desktop.md#claude-account-surface-delivery-20261121)。实现位于 [DravionSidebarFooter](../../apps/desktop-client/renderer/DravionSidebarFooter.tsx)、[账号样式](../../apps/desktop-client/renderer/claude-accounts.css)、[交互配色](../../apps/desktop-client/renderer/interaction-palette.css)与[上游主题](../../third_party/openmausbot-ui/src/styles.css)。来源与许可见[登记](../source-provenance.md)。本轮未提交或推送。
