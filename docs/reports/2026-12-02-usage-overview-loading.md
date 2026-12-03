# R97 用量总览的加载与空数据提示

日期：2026-12-02。范围：T3 Code 用量弹窗、统计设置页及本机用量读取。

## 一句话结论

用量界面确实复用了 T3 Code 源码，本机也已有可读的 Codex 用量。旧界面会在初次加载或扫描期间提前显示“尚未找到”，弹窗还遗漏了读取失败提示。源码已修正并完成构建和隐藏渲染验证，当前系统安装包尚未更新这项提示修复。

## 做完了什么

**核实数据来源。** 弹窗、图表与格式算法移植自 T3 Code 固定提交 `34846ca8d66b90e6da7323c447e24c2631e50cf9`，保留 MIT 许可；本地日志发现、扫描、去重及宿主读取沿用 Tavro 的服务。来源已登记在[源码清单](../source-provenance.md#t3-usage-source-20261202)。

**核实本机真实记录。** 从正在运行的本机宿主只读调用 `usage.call / codexUsage:getSnapshot`，Tavro 范围、近 30 天返回 632 个会话、28,135 条事件和 3,613,590,078 Token，包含 8 天的记录。最近扫描耗时 41,795 毫秒，成功完成且没有扫描错误。Claude、OpenCode 和 Muse 的统计当前关闭。本轮没有开启其他提供方，也没有复制会话正文、原始日志或凭据。[聚合回执](assets/2026-12-02-usage-overview-loading/verification/live-usage.json)

**纠正反馈状态。** 设置页和弹窗共用 `UsageOverviewFeedback`。初次读取显示加载，扫描期间显示扫描中；读取或扫描失败显示错误并保留刷新入口。有已确认的数据时，刷新失败仍显示原有用量；只有成功完成扫描且当前筛选没有记录时，才显示空数据提示。[源码差异](assets/2026-12-02-usage-overview-loading/source-changes.diff)

## 没做完什么

**安装包中的新提示尚未更新。** 本轮完成的是源码、渲染构建与验证；验证时系统安装版为 `1.4.214-local.1796215752510.c276d0b22a8a`。正在运行的旧版宿主已经可以返回上述数据，重新打开用量或点击刷新会重新读取。新的状态提示需在包含本补丁的安装包中生效。

**整仓检查未通过。** 增量检查共 54 类，33 类失败，包含类型、格式、本地化、存量约束及关联测试；关联测试在 60 秒上限退出。日志中没有诊断行提到本轮五个源码和夹具文件，但这不等于全仓检查通过。[完整输出](assets/2026-12-02-usage-overview-loading/verification/check-changed.txt) · [归属检查](assets/2026-12-02-usage-overview-loading/verification/gate-analysis.json)

## 证据

已有用量聚合测试通过；五个修改文件的格式与 lint 检查通过，renderer 构建通过。11 组组件夹具生成了明暗主题共 22 张截图，没有渲染错误。另用真实宿主返回的聚合结果，在隐藏浏览器中验证加载提示切换为 `3.61B / 632 个会话`，并验证刷新失败保留图表，共 11 项断言通过。[测试](assets/2026-12-02-usage-overview-loading/verification/targeted-tests.txt) · [lint](assets/2026-12-02-usage-overview-loading/verification/lint.txt) · [构建](assets/2026-12-02-usage-overview-loading/verification/build-renderer.txt) · [状态与数据验证](assets/2026-12-02-usage-overview-loading/verification/feedback.json)

下图由开发组件夹具接收真实宿主的汇总与每日数据后渲染，未保存项目明细、模型明细或最近会话列表。它证明数据与新界面可以衔接，不是系统安装版窗口截图。费用列是现有算法的估算，不是订阅账单。

![真实聚合数据在用量弹窗中的显示](assets/2026-12-02-usage-overview-loading/screenshots/live-codex-overview.png)

最初验证脚本因缺少 Playwright 自带浏览器、随后因 Vite 路径错误各失败一次；改用本机已安装 Chrome 并修正路径后通过，原失败输出保留。首次 lint 的夹具大括号问题也已修正。所有本次启动的浏览器和夹具服务均已关闭。[验证过程](assets/2026-12-02-usage-overview-loading/verification/feedback.txt) · [清理回执](assets/2026-12-02-usage-overview-loading/verification/cleanup.txt)

## 怎么自己复核

当前版本重新打开用量，选“所有提供方 / Tavro 工作区 / 30 天”，点击刷新。Codex 已启用并有上述记录；其他三个提供方只有在各自启用并扫描后才会加入总览。源码环境使用仓内 Node 24 工具链，在仓库根执行：

```sh
.dravion/orca-toolchain/node_modules/.bin/node --import tsx docs/reports/assets/2026-12-02-usage-overview-loading/verify-live-usage.mts
```

## 参考

本轮保留 `desktop/scheduler-visuals` 分支与原 HEAD，未提交或推送。归属 [R97 需求](../requirements.md#r97-usage-overview-loading-20261202)与 [OT 完成记录](../milestones/OT-desktop.md#usage-overview-loading-20261202)。源文件校验值见[指纹](assets/2026-12-02-usage-overview-loading/source-hashes.json)。
