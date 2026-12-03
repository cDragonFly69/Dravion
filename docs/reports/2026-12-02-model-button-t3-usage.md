# OT 模型按钮选中态与 T3 Code 用量总览

## 交付结果

普通聊天和 Code 在用户手选模型前都只显示型号文字。明确选择并保存后，输入框才显示参考图中的紫边胶囊。设置中的用量总览直接复用 T3 Code 源码。2026 年 12 月 2 日实测通过的 macOS ARM64 签名包已安装到原位置。[安装回执](./assets/2026-12-02-provider-retry-routing/signed-ui/installation.json)

## 模型按钮

默认型号、运行时自动上报的型号，以及打开菜单或浏览来源都保持纯文字。手选当前默认型号也会记录选择，重新打开会话后仍显示胶囊。旧会话缺少手选记录时，重新点选一次即可。

品牌、型号、思考强度和 Fast 状态取自会话实际配置。支持五档的参考型号在 Max 档亮起五柱，降低强度会减少亮柱，关闭 Fast 会熄灭闪电。缺少相应能力的型号会省去该图标。[未选择](./assets/2026-12-02-model-button-t3-usage/model-button-default.png) · [关闭 Fast](./assets/2026-12-02-model-button-t3-usage/model-button-fast-off.png) · [窄栏](./assets/2026-12-02-model-button-t3-usage/model-button-narrow.png)

在最终签名包的模型菜单中，使用声明五档强度和 Fast 的本机测试目录，选 Max 并开启 Fast 后，全部五柱和紫色闪电均亮起。保存的会话为 `effort=max`、`serviceTier=fast`，按钮实测 214 × 36。[桌面按钮](./assets/2026-12-02-model-button-t3-usage/packaged/full-status/chat-max-fast-button.png) · [菜单状态](./assets/2026-12-02-model-button-t3-usage/packaged/full-status/menu-max-fast.png) · [会话和像素回执](./assets/2026-12-02-model-button-t3-usage/packaged/full-status/packaged-ui.json)

下图上方为用户原图，下方为同文案的生产组件实测，均放大三倍。按原始 264 × 53 像素测量，胶囊位于 (18, 6)，大小为 214 × 36。品牌、副标题、强度柱和箭头的像素边界重合。同文案下标题和闪电边缘最多相差 1 像素。签名包的目录型号使用连字符，实测标题右缘比原图多出 7 像素。[桌面截图像素测量](./assets/2026-12-02-model-button-t3-usage/packaged/full-status/reference-bounds.json)

![模型按钮原图与实测对照](./assets/2026-12-02-model-button-t3-usage/model-button-comparison.png)

## 用量总览

打开「设置」中的「统计和使用情况」，在「使用概述」可以切换费用和 Token，悬停查看某天各提供方的用量，点击模型查看费用、Token 和缓存命中率。总览、曲线与悬浮提示、占比条、日期表、模型表和模型明细来自 `pingdotgg/t3code` 的固定提交 `34846ca8d66b`。Tavro 接入现有扫描服务、筛选、翻译和主题。[上游文件与 Git blob 对照](../source-provenance.md#t3-usage-source-20261202) · [移植源码](../../src/renderer/src/components/stats/t3-code/) · [MIT 许可证](../../resources/licenses/t3-code/LICENSE)

下图使用合成账单。部分记录缺价时，日期表和曲线提示会标注「已知小计」。整天无价格显示「未定价」，有明确零费用的记录保留零值。[日期明细与 Token](./assets/2026-12-02-model-button-t3-usage/usage-tokens-days-light.png) · [悬浮提示](./assets/2026-12-02-model-button-t3-usage/usage-cost-hover.png) · [模型详情](./assets/2026-12-02-model-button-t3-usage/usage-model-detail.png) · [全缺价](./assets/2026-12-02-model-button-t3-usage/usage-unpriced.png)

![签名包在设置中扫描到四条合成账单的用量曲线](./assets/2026-12-02-model-button-t3-usage/packaged/usage-cost.png)

## 数据与检查范围

当前扫描服务提供逐日账单、整段时间的模型汇总及 Token 构成。小时费用、逐模型的每日曲线和各类 Token 的费用拆分需要更细的原始记录，目前页面只展示能从本地记录核实的数据。截图和金额验证均使用隔离的合成记录。

桌面构建和 Web 类型检查通过。仓库增量检查因当前分支与 `origin/main` 没有共同祖先而退出。此前改用 `HEAD` 比较时包含八万余个工作区变更。本次 Node 类型检查仍报更新器的三个已有错误。[构建摘要](./assets/2026-12-02-provider-retry-routing/signed-ui/build.txt) · [Web 与此前整仓检查](./assets/2026-12-02-model-button-t3-usage/checks.json) · [本次增量检查](./assets/2026-12-02-provider-retry-routing/signed-ui/check-changed.txt) · [Node 类型检查](./assets/2026-12-02-provider-retry-routing/signed-ui/node-typecheck.txt)

## 验证证据

签名包在 1440 × 960 的隐藏窗口中实测。普通聊天自动报告型号、手动只选来源时均为纯文字。手选模型后，普通聊天和 Code 实测均为 214 × 36。组件验证另覆盖浅深主题、键盘、窄栏和触屏，触屏点击区域高度为 44 像素。[未手选](./assets/2026-12-02-model-button-t3-usage/packaged/chat-default-button.png) · [聊天](./assets/2026-12-02-model-button-t3-usage/packaged/chat-selected.png) · [Code](./assets/2026-12-02-model-button-t3-usage/packaged/code-selected.png) · [交互与像素测量](./assets/2026-12-02-model-button-t3-usage/model-button-checks.json)

在实际设置页启用 OpenCode 并选「所有本地用量」，应用从隔离资料扫描出 4 天、4 条会话，合计 112,000 Token、12.50 美元。两个模型分别为 7.25 和 5.25 美元。四天的 Token 和费用均与原始记录吻合。[设置全页](./assets/2026-12-02-model-button-t3-usage/packaged/settings-cost.png) · [模型明细](./assets/2026-12-02-model-button-t3-usage/packaged/usage-models.png) · [按日明细](./assets/2026-12-02-model-button-t3-usage/packaged/usage-tokens-days.png)

安装版为 `1.4.214-local.1796187067299.c276d0b22a8a`。其 ASAR 哈希与桌面实测的签名包一致，安装后另核验了模型组件、样式、用量总览及许可证等十个包内文件。[最终桌面回执](./assets/2026-12-02-model-button-t3-usage/packaged/packaged-ui.json) · [安装包内文件哈希](./assets/2026-12-02-model-button-t3-usage/packaged/installed-content.json)

21 项会话测试覆盖手选标记、路由和 SQLite 重开。费用验证通过服务及 preload 的 6 个查询。合成记录中 Claude 为 7.185 美元，Codex 为 4.675 美元，OpenCode 分别返回 1.25 美元已知小计、明确的 0 美元及未定价。另有 1 项用量筛选聚合测试通过。[会话测试](./assets/2026-12-02-model-button-t3-usage/model-button-source-checks.json) · [费用验证](./assets/2026-12-02-model-button-t3-usage/daily-cost.json) · [聚合测试](./assets/2026-12-02-model-button-t3-usage/usage-aggregation-tests.txt) · [用量页交互](./assets/2026-12-02-model-button-t3-usage/usage-ui.json)

## 复核方法

在 macOS 仓库根目录，使用 Node 24 和项目依赖运行以下命令，可将安装版与报告记录的十个包内文件逐一比对。

```sh
evidence=docs/reports/assets/2026-12-02-model-button-t3-usage
node "$evidence/packaged/verify-content.mjs" /Applications/Tavro.app "$evidence/packaged/installed-content.json"
```

原始像素和交互使用仓内的组件脚本复核。最终签名包的桌面脚本则实际点击普通聊天、Code 和设置，并扫描隔离账单。[组件脚本](./assets/2026-12-02-model-button-t3-usage/verify-model-button.mjs) · [签名包桌面脚本](./assets/2026-12-02-model-button-t3-usage/packaged/verify-packaged.mts) · [设置与账单脚本](./assets/2026-12-02-model-button-t3-usage/packaged/verify-settings-usage.mts)

需求、阶段记录和第三方来源均已登记。改动位于本机 `desktop/scheduler-visuals` 工作区。[R97 需求](../requirements.md#r97-selected-model-t3-source-20261202) · [OT 完成记录](../milestones/OT-desktop.md#selected-model-t3-source-20261202) · [第三方声明](../../NOTICE)
