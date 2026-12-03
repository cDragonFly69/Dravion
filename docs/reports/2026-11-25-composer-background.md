# 聊天输入区黑框修复

日期：2026-11-25。范围：R29／R53／R82，统一桌面输入区背景。

## 一句话结论

输入框外侧的矩形色差已修复，新版已安装并重新打开。浅深色、窄窗口与多行草稿均验证通过，原有消息和配置保持一致。

## 做完了什么

深色聊天区此前直接指定背景为 `#181818`，输入框后方遮挡层却仍从全局读取 `#1e1e1e`。用户截图像素也分别为 24 和 30，矩形正是这层背景的边界。

现在聊天区通过局部 `--color-app` 统一表达背景色，输入框背板和滚动边缘跟随同一变量。产品代码仅修改一个 CSS 声明，圆角输入框、模型入口和权限操作保持原有行为。

## 证据

下面是签名包在隔离工作区中的实际 Electron 截图，分别展示深色和浅色多行草稿。样例未调用在线模型，原样式复现图只在隔离窗口临时恢复旧颜色，截图后立即撤销。

![修复后的深色输入区](assets/2026-11-25-composer-background/workspace-final/background-dark-1280-detail.png)

![浅色窄窗口多行草稿](assets/2026-11-25-composer-background/workspace-final/background-light-900-detail.png)

[原样式复现](assets/2026-11-25-composer-background/workspace-final/background-dark-before-detail.png)与[用户原图像素](assets/2026-11-25-composer-background/reference-pixels.json)说明问题来源；[颜色和尺寸记录](assets/2026-11-25-composer-background/workspace-final/background-metrics.json)证明修复后聊天与背板同色。

`npm run verify` 在 31.002 秒通过：146 个测试文件通过、3 个跳过，1,919 项测试通过、10 项跳过。桌面类型检查、前端与宿主构建通过。[验证摘要](assets/2026-11-25-composer-background/validation-summary.json)同时记录首次沙箱进程查询限制、旧验收脚本选择器失效和颜色过渡等待的处理。

签名包版本为 `0.1.0 / 20261125183735`，4,259 个构建输入前后一致，严格签名通过。原生兼容模式及当前工作区模式的包内验证均通过：[兼容模式](assets/2026-11-25-composer-background/packaged-final/result.json)、[工作区模式](assets/2026-11-25-composer-background/workspace-final/result.json)、[构建回执](assets/2026-11-25-composer-background/package/build.json)。

[安装回执](assets/2026-11-25-composer-background/installation.json)确认正式应用已重开、安装包与验收包一致。388 条消息、174 项分工以及配置、知识和附件摘要一致，没有活动或未确认工作；旧版保留在废纸篓的专用目录，额外候选副本已清理。

本次调试窗口、进程、端口和临时样例已清理，见[清理核对](assets/2026-11-25-composer-background/cleanup-verification.json)。长运行日志留在临时构建目录，随临时目录清理；仓库保留摘要、截图与结构化回执。

## 怎么自己复核

打开已更新的 Dravion，在设置中分别切换浅色和深色，查看 Bot 输入框外侧，再缩窄窗口并输入多行草稿。输入框以外应与聊天区连成同一背景。

开发验证需要本仓库已经安装 npm workspace 依赖、Node.js 22.12 以上与 Python 3。执行：

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm run typecheck -w @dravion/desktop-client
```

本次专项脚本副本保存在证据目录，用于复核测量方法；它复用现有 Electron 启动和清理器，未新增生产逻辑或常驻服务。

## 参考

实现见 [execution-timeline.css](../../apps/desktop-client/renderer/execution-timeline.css)，本次差异见 [fix.diff](assets/2026-11-25-composer-background/fix.diff)。完成记录见 [U 阶段文档](../milestones/U-universal-desktop.md#composer-background-20261125)，需求沿用 R29／R53／R82 及 ADR-061。

改动保留在当前 `desktop/scheduler-visuals` 分支，未提交，未改动已有的其他源码。
