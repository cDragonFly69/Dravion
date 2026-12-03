# R97 参考 T3 Code 的用量总览报告

日期：2026-12-02  
范围：设置中的统计与用量总览；沿用既有入口与用量数据源  
结论：总览已接入 Tavro 原有设置页，费用和 Token 两种视图可以使用。

## 1. 一句话结论

Tavro 现在能在原来的统计与用量页面汇总 Claude、Codex、OpenCode 和 Muse 的本地用量，并用费用估算、每日 Token 趋势和型号统计呈现。

## 2. 做完了什么

**沿用原入口。** 总览是“设置 → 统计与用量 → 用量分析”中的默认选项，没有增加重复导航。用户提供的 T3 Code 截图作为布局参考；没有复制上游源码。

**合并用量视图。** 总览支持提供方、Tavro 工作树／全部本地记录和日期范围筛选，展示费用估算、Token 总量、每日 Token 趋势、输入／输出／缓存构成和型号明细。价格目录缺失时保留未知状态并说明费用估算不完整。

**沿用现有数据权限。** 页面读取各提供方原有的扫描结果，切换执行主机时仍由原宿主范围管理数据，不新建日志库或账号配置。

## 3. 没做完什么

**限制额度暂未合并进总览。** 当前额度是各提供方、各账号自己的实时窗口快照，没有统一的按日历史数据；将它们放进可选日期的趋势图会造成错误暗示。现有提供方额度入口保持可用；若之后要汇总，需先确定接受“仅显示当前快照、日期筛选不适用”的口径。

## 4. 证据

### 测试与检查

筛选聚合不变量测试 1/1 通过，耗时约 0.7 秒；目标文件的格式与 Oxlint 检查通过，Web 类型检查通过。

```sh
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm test src/renderer/src/components/stats/usage-overview-model.test.ts --maxWorkers=2
PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH" pnpm tc:web
```

增量门禁因本地 `origin/main` 与当前 HEAD 没有共同基线，首次未启动检查。按仓库支持方式改用 `--base=HEAD` 后，门禁纳入 84,718 个变更路径并选择 54 项检查。迁移目录缺失、全局 ratchet／本地化检查失败；关联单测阶段运行 15 分钟后达到外层超时。针对性检查通过，但完整增量门禁未通过。原始输出见[首次输出](assets/2026-12-02-t3-usage-dashboard/verification/check-changed.txt)和[HEAD 基线输出](assets/2026-12-02-t3-usage-dashboard/verification/check-changed-head.txt)。

### 构建

Electron Vite 构建通过：转换 14,679 个模块，生成 444 个 renderer chunk，并通过 preload 与 renderer boot graph 检查。完整输出见[构建记录](assets/2026-12-02-t3-usage-dashboard/verification/electron-vite-build.txt)。

### 截图

以下截图来自固定夹具数据，只证明页面排版、筛选控件和图表在浅色／深色主题下可渲染，不证明本机账号的实际用量或费用。

![浅色主题用量总览](assets/2026-12-02-t3-usage-dashboard/ui/stats__UsageOverviewPane--reference.light.png)

![深色主题用量总览](assets/2026-12-02-t3-usage-dashboard/ui/stats__UsageOverviewPane--reference.dark.png)

用户提供的 T3 Code 参考图保存在[参考截图](assets/2026-12-02-t3-usage-dashboard/stats__UsageOverviewPane--reference.dark.png)。

## 5. 怎么自己复核

在仓库根目录使用 Node 24 和项目 pnpm 12.18.0 工具链，可以重跑定向测试及双主题截图：

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
pnpm test src/renderer/src/components/stats/usage-overview-model.test.ts --maxWorkers=2
pnpm fixtures:shot stats/UsageOverviewPane:reference --theme both --out docs/reports/assets/2026-12-02-t3-usage-dashboard/ui
pnpm fixtures:shot --stop
```

## 6. 参考

- 阶段文档：[OT 桌面阶段](../milestones/OT-desktop.md#t3-usage-dashboard-20261202)
- 需求编号：[R97 用量总览需求](../requirements.md#r97-t3-usage-dashboard-20261202)
- 呈现规范：[任务报告规范](../reporting.md)
- UI 规范：[STYLEGUIDE](../STYLEGUIDE.md)
