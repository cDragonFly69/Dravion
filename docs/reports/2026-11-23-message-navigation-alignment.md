# 消息预览条定位修复

## 1. 结论

预览、点击定位和当前阅读高亮已能对应同一轮消息，键盘导航和历史加载也通过了实际窗口检查。已随统一版本 20261123220807 安装并重开，包内 11 组复验通过。

## 2. 做完了什么

**点击准确。** 虚拟列表切到目标窗口后才消费定位请求，先停止旧滚动，再按共享阅读线定位。等待回复的附属节点不再被误当成消息正文，快速连点以最后一次选择为准；默认搜索仍保持原有居中行为。

**预览跟随刻度。** 方向键先滚动刻度栏，再测量预览位置；滚动、卡片尺寸变化都会重新校准。静止鼠标不会因列表移动而打开另一条预览，预览显示消息序号及当前阅读状态。按 Enter 定位后，焦点回到对应刻度，可以继续用方向键。

**阅读位置稳定。** 定位后加载更早历史会同时移动有限窗口边界，保留正在阅读的消息。跟随最新消息时，标题留白变化也会触发补位，等待回复不再残留一段底部距离。

## 3. 安装结果

本次修复已与翻译状态、模型三列菜单一起交付至 `/Applications/Dravion.app`。275 个 renderer 文件逐项与 ASAR 校验一致，包内导航 11 组通过，安装包与验收包一致。见[包来源](assets/2026-11-23-message-navigation-alignment/packaged/source-proof.json)、[包内复验](assets/2026-11-23-message-navigation-alignment/packaged/packaged-navigation.json)和[统一安装回执](assets/2026-11-23-translation-toggle-state/installation.json)。

## 4. 证据

真实 Chrome 使用隔离工作区生成消息，完成 11 组交互检查，没有真实模型调用、页面异常或外网请求。浏览器、测试宿主及临时数据均已清理；下面保留独立构建证据，正式签名包另有上述包内复验及统一安装回执。

| 检查 | 结果 |
| --- | --- |
| 跨窗口定位 | 修前目标顶部为 3,281px，位于 690px 可视区之外；修后三次非尾部跳转均为 75px，与阅读线一致 |
| 末尾定位 | 到达真实底部，并高亮最后一轮 |
| 历史页前插 | 目标顶部前后均为 75px，消息与高亮保持 |
| 键盘预览 | 四种方向键的实际卡片坐标均等于期望坐标，Enter 后可继续选择 |
| 等待回复 | 修前距离底部 59px；修后距离为 0，当前刻度对应最新提问 |
| 聊天回归 | 34 个文件、543 项通过，3.497 秒 |
| 类型与构建 | 桌面类型检查 3.589 秒、独立 UI 构建 19.498 秒通过 |
| 整库验证 | npm run verify 通过，134 文件、1,771 项通过，3 文件、10 项跳过 |

原始记录包含[修前复现](assets/2026-11-23-message-navigation-alignment/before/reproduction.json)、[最终窗口检查](assets/2026-11-23-message-navigation-alignment/browser-delivery/checks.json)、[聊天回归](assets/2026-11-23-message-navigation-alignment/chat-delivery.json)、[类型检查](assets/2026-11-23-message-navigation-alignment/typecheck-delivery.json)、[构建](assets/2026-11-23-message-navigation-alignment/isolated-ui-build-delivery.json)、[整库验证](assets/2026-11-23-message-navigation-alignment/repository-delivery.json)和[资源清理](assets/2026-11-23-message-navigation-alignment/browser-delivery/cleanup.json)。测试进程组均使用 60 秒硬超时。

修前滚动、顶部留白与前插历史的失败记录保留在同名证据目录。首次整库检查因并发修改导致架构清单过期而退出，更新清单后的上述最终验证通过，未隐藏失败。

下面是深色窄窗口中的预览卡。书签常显、长短刻度及自适应卡片行为继续保留。

![深色窄窗口预览](assets/2026-11-23-message-navigation-alignment/browser-delivery/navigation-dark-800.png)

## 5. 自己复核

前置条件是本仓库依赖已安装，并有本机 Chrome。下列命令使用独立 renderer 和临时工作区，脚本结束时关闭本次浏览器并清理临时业务数据。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run build:ui -w @dravion/desktop-client -- --outDir ../../.build/message-navigation-alignment/renderer
DRAVION_SMOKE_RENDERER=.build/message-navigation-alignment/renderer \
DRAVION_SMOKE_OUTPUT=.build/message-navigation-alignment/recheck \
node --import tsx apps/desktop-client/scripts/smoke-message-navigation.ts
```

## 6. 参考

本轮细化 R29／R82／R96，需求见[消息导航](../requirements.md#message-navigation-20261123)，完整完成记录见[U 阶段](../milestones/U-universal-desktop.md#message-navigation-alignment-20261123)。

导航组件位于 `apps/desktop-client/renderer/message-navigation.tsx`；共享定位、窗口和跟随逻辑位于 `third_party/openmausbot-ui/src/lib/` 与 `src/hooks/use-transcript-viewport.ts`。十二份共享修改的原始摘要和当前摘要记录于上游补丁清单；[本轮源码摘要](assets/2026-11-23-message-navigation-alignment/source-final.json)及[统一交接状态](assets/2026-11-23-message-navigation-alignment/handoff.json)供打包时核对。没有提交或推送，保留原工作区的其他修改。
