# 翻译开关文案与动画调整

日期：2026-11-25。范围：U 统一桌面客户端，R29／R78／R82／R96。

## 一句话结论

翻译开关已改为只显示“翻译已开／翻译已关”，点击保存时不再切换文案或闪灰，滑块和轨道颜色平滑过渡。当前安装的应用已包含修复，浅深色与真实窗口验收通过。

## 做完了什么

开关等待保存时保留已确认的开、关文案，正常保存没有额外提示。原实现闪现的是“保存中…”；本轮验收同时检查“保存中”和“已保存”均不出现。按钮宽度保持，保存失败仍显示原因，不把失败显示成开启。

滑块从原来 120 毫秒调整为 240 毫秒缓出，轨道与滑块颜色使用 180 毫秒过渡。系统开启减少动态效果时取消过渡；翻译执行、消息发送与宿主状态保存逻辑保持。

## 证据

现有翻译专项 49 项通过，覆盖开启、关闭、保存等待、失败和后续快照确认。桌面类型检查与构建通过；共享源码更新后的最终整仓验证 1,950 项通过、10 项跳过。测试命令均有 60 秒硬超时。

| 检查 | 耗时 | 回执 |
| --- | --- | --- |
| 翻译专项 | 1.467 秒 | [测试](assets/2026-11-25-translation-toggle/translation-tests.json) |
| 最新源码类型检查 | 2.375 秒 | [类型](assets/2026-11-25-translation-toggle/desktop-typecheck-delivery.json) |
| 前端与宿主构建 | 18.533 秒 | [构建](assets/2026-11-25-translation-toggle/desktop-build.json) |
| 最新源码整仓验证 | 34.348 秒 | [验证](assets/2026-11-25-translation-toggle/repository-verify-delivery.json) |
| 真实 Electron 窗口 | 17.645 秒 | [窗口](assets/2026-11-25-translation-toggle/window-final.json) |
| 签名候选包窗口 | 25.081 秒 | [候选包](assets/2026-11-25-translation-toggle/packaged.json) |
| 当前安装包窗口 | 17.765 秒 | [安装包](assets/2026-11-25-translation-toggle/installed.json) |

窗口使用隔离工作区，没有调用在线模型。验收包含浅深色、窄窗口、键盘操作、受控保存失败、减少动态效果和刷新后的关闭状态。700 毫秒观察期采集到 85 帧，其中 28 帧处于滑块中间位置，全程只出现开、关文案；见[测量](assets/2026-11-25-translation-toggle/window-final/right-panel-geometry.json)。

以下截图来自当前安装包的隔离窗口。

![深色开启](assets/2026-11-25-translation-toggle/installed/translation-text-dark-enabled.png)

![浅色关闭](assets/2026-11-25-translation-toggle/installed/translation-text-light-disabled.png)

前两轮窗口失败来自旧测试假设：网络页标题已改名，改为定位既有“网络设置”区域；全局减少动态规则仍设置 0.01 毫秒时长，因此改为确认实际过渡属性为 `none`。没有为通过测试修改产品行为。失败日志与进程、临时数据清理结果保留在 [首轮](assets/2026-11-25-translation-toggle/window.log)、[次轮](assets/2026-11-25-translation-toggle/window-verified.log)和各自证据目录。

前两次签名包因构建期间另一个任务更新共享源码而被安全检查拒绝，均没有安装。保留[首次](assets/2026-11-25-translation-toggle/package/rejection.json)和[第二次](assets/2026-11-25-translation-toggle/package-final/rejection.json)拒绝记录。重新验证时发现新增工具状态缺少界面类型声明，本轮补齐对既有 `WireTool.interrupted` 的类型引用，并按项目脚本刷新源码清单；没有增加运行时逻辑。上述最终验证已包含随后同步的共享更新。

最终候选 20261125205845 签名通过，4,280 个源码输入在构建前后保持一致。安装时检测到并行任务已装入更晚的 20261125205955，其源码指纹和前端 ASAR 与本轮候选完全一致，因此保留新版本。原生文件摘要不同，已对当前安装包的精确原生宿主另跑窗口验收，结果通过；见[构建](assets/2026-11-25-translation-toggle/package-delivery/build.json)和[安装来源](assets/2026-11-25-translation-toggle/installation-resolution.json)。

安装回执确认 388 条消息、174 项分工及配置、知识和文件摘要保持一致，安装时没有运行或待确认调用，见[回执副本](assets/2026-11-25-translation-toggle/installation.json)。构建后唯一更新为未进入产品包的独立测试脚本，记录在[差异说明](assets/2026-11-25-translation-toggle/post-build-test-only.json)。本轮调试进程与临时数据已清理，重复构建副本已删除；[最终复核](assets/2026-11-25-translation-toggle/delivery-review.json)和[构建清理](assets/2026-11-25-translation-toggle/build-cleanup.json)保留。

## 怎么自己复核

打开聊天输入框，点击翻译开关，确认只在“翻译已开／翻译已关”之间切换，滑块平滑移动。也可用 Tab 聚焦后按空格切换。

在已安装项目依赖的本机仓库中运行以下专项，不会调用在线模型。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/translation.vitest.config.ts
```

## 参考

本轮复用现有翻译组件和窗口验收，没有新增依赖。代码保留在现有 `desktop/scheduler-visuals` 工作区，未提交或推送。

- [需求记录](../requirements.md#translation-toggle-20261125)
- [阶段完成记录](../milestones/U-universal-desktop.md#translation-toggle-20261125)
- [组件](../../apps/desktop-client/renderer/translation.tsx)与[样式](../../apps/desktop-client/renderer/translation.css)
- [本轮差异](assets/2026-11-25-translation-toggle/changes.patch)
