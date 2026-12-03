# 悬停提示位置修正

日期：2026-11-08。范围：R65 左侧图标栏 Tooltip 的右侧定位。

## 1. 当前结果

提示遮住图标的问题已修正并更新到正式应用。文字框从按钮右侧向外展开，长短名称均保留间距，图标完整可见。

## 2. 改了什么

旧版在条件浮层内部修改 trailing 对齐线，最终布局仍把提示放回按钮区域，长名称还会向左溢出。本轮改为零宽锚点：文字框左边缘固定在按钮右边缘外 12pt，与图标垂直居中。定位集中在 `RelayNavigationTooltipPlacement`，悬停时机和隐藏行为沿用现有组件。

上一轮样式图使用并排排列，不能验证浮层的位置。这次将发行包的夹具渲染改为直接使用生产定位组件，真实 52pt 图标栏与相邻内容层一起参与布局；不再另写一套提示位置。

## 3. 验证与证据

离屏诊断使用修改前后的生产修饰器代码，仅将可见状态固定为显示。旧版能稳定复现图标被盖住，新版短名称和长名称都在右侧。诊断图标使用系统占位图标，其目的为核对定位，源码及结果见 [probe.swift](assets/2026-11-08-navigation-tooltip-position/probe.swift) 与 [position-probe.json](assets/2026-11-08-navigation-tooltip-position/position-probe.json)。

![旧版提示覆盖图标](assets/2026-11-08-navigation-tooltip-position/before-light.png)

最终包使用真实图标与生产定位组件离屏渲染，浅深色均已查看。以下两图来自该发行包，见 [render.json](assets/2026-11-08-navigation-tooltip-position/render.json)。

![最终包浅色提示位置](assets/2026-11-08-navigation-tooltip-position/light-tooltip-labels.png)

![最终包深色提示位置](assets/2026-11-08-navigation-tooltip-position/dark-tooltip-labels.png)

`npm run verify` 的边界、许可、类型和 28 文件／231 项测试通过，完整命令用时 17.973 秒。原生测试先构建当前源码，再独立运行 `RelaySessionTests`，65 项通过，用时 0.395 秒，测试命令用时 3.539 秒，硬超时 60 秒。见 [仓库检查](assets/2026-11-08-navigation-tooltip-position/repository.json)、[原生构建](assets/2026-11-08-navigation-tooltip-position/native-build.json) 与 [原生回归](assets/2026-11-08-navigation-tooltip-position/native-ui-tests.json)。

发行包为 1.1.0／`20261108151739`，构建用时 193.392 秒，严格签名检查通过，546 份源码在构建前后没有变化。15:24 安装到 `/Applications/Dravion.app`；启动、员工入口点击、侧栏收起与展开正常，核对后恢复员工页面。15:28 再次核对正式进程路径、构建号、摘要和签名一致。见 [构建记录](assets/2026-11-08-navigation-tooltip-position/build.json) 与 [安装记录](assets/2026-11-08-navigation-tooltip-position/installation.json)。

这些图证明布局和浅深色对比，不证明真实鼠标悬停时序。原生工具没有只移动鼠标的操作；本轮没有将点击或滚动当作真实悬停证据。上轮用户已经确认提示能够出现，这次针对位置进行修正。

验证均使用隔离数据，未发起真实模型调用。完整命令输出临时保留在 `/tmp/dravion-tooltip-right-20261108/`，可能随系统临时目录清理；关键结果、截图和修正补丁已保存到本报告的证据目录。

## 4. 自己复核

打开 Dravion，将鼠标停在左侧“员工”或底部“本机工作空间”图标上。文字应出现在按钮右侧，图标保持完整可见；展开或收起内容侧栏不应改变两者间距。

自动检查需要完整 Xcode 和已有依赖，在仓库根执行 `npm run verify`；桌面目录先执行 `swift build --build-tests`，再执行 `swift test --skip-build --filter RelaySessionTests`，测试进程组应限制在 60 秒。最终包的布局图通过既有 `--ui-test --render-fixture` 入口和 `RELAY_RENDER_NAVIGATION_TOOLTIPS=1` 生成，使用独立的数据目录。

## 5. 参考

需求见 [R65](../requirements.md)，完成记录见 [桌面阶段](../milestones/D-desktop-client.md)。修改位于 `platforms/desktop/Sources/Relay/RelayNavigationTooltip.swift` 和 `platforms/desktop/Sources/Relay/RelayFixtureRenderer.swift`。复用现有组件，不引入第三方库；未提交、推送或切换分支。
