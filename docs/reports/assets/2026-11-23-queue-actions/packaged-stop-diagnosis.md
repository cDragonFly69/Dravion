# 包内队列停止用例：只读诊断

本记录对应候选构建 `20261123234952` 的首次包内队列失败。结论是原验收夹具存在确定的计时竞争；已有失败证据与宿主自动时段停止路径吻合，不能将这次失败计作手动停止按钮通过，也没有据此修改产品代码的依据。

## 观察到的事实

原始记录位于 [failure.json](../2026-11-23-claude-proxy-toggle/packaged-queue/failure.json)、[failure.png](../2026-11-23-claude-proxy-toggle/packaged-queue/failure.png) 和 [cleanup.json](../2026-11-23-claude-proxy-toggle/packaged-queue/cleanup.json)。前六组通过，页面异常及外网请求为空；全部请求中没有 `/interrupt`。点击日志记录按钮等待稳定期间被移出 DOM，截图显示当前任务“已停止”、下一条仍“等待所选模型开放时段”。浏览器、宿主和临时工作区已清理。

只读复核 `source-final.json` 的全部 39 项输入，全部匹配。冻结 smoke 的 SHA-256 仍为 `00ace617242fe9f0004496a8c38f356e1b45b0d1fb257d6b81c858ee7020e63c`，合并 runtime 仍为 `8a230f76b1272b383a456d2962fa99dcf706fa72c9dc0637f2d39026cf137ce0`。本诊断没有修改生产、冻结脚本或构建产物，也没有启动浏览器。

## 触发路径

`apps/desktop-client/scripts/smoke-queue-actions.ts:222` 先把注入时钟从开放时段推进到关闭时段，随后才发送待发消息并在第 224 行点击停止。`apps/desktop-client/host/workspace-runtime.ts:247` 每 1000 毫秒运行 tick；第 471–474 行对窗口外且尚未请求停止的运行工作写入 `model-window:` 停止命令。普通聊天不走 `workspace-runs.ts:184` 的任务专用挂起路径。

因此在 Playwright 等待按钮稳定时，宿主可以先完成自动停止，UI 随状态更新移除停止按钮。把越界距离从 500 毫秒改成一分钟，仍然没有解决“先越界、后点击”的因果顺序。失败记录没有保存自动停止命令的数据库内容，实际触发者的判断来自请求记录、最终画面与上述源码路径的一致性。

## 确定性补充验证

由统一打包者将冻结 smoke 复制到本轮永久证据目录，只调整副本中的导入路径、仓库路径和时钟控制；原候选及原脚本保持。先在开放时段排入下一条工作，绑定本轮预期 attempt，点击原 UI 停止按钮。在夹具 `agent.cancel` 收到该 attempt 时，同步将时钟推进 60,001 毫秒并清除单次标志，然后才 resolve 当前运行 promise 为 cancelled。

这个顺序保留真实 UI、HTTP、宿主停止和下一条准入检查。`engine.stop` 在调用执行器取消前已写入 `stopRequested`，时段 tick 不会重复停止该工作；执行器返回后 `engine.finish` 才设为 idle，下一条的 claim 会使用已关闭的时钟重新校验准入。依据为 `packages/workspace-core/src/engine.ts:227`、`apps/runtime-host/src/workspace-host.ts:86` / `:227` 以及 `workspace-admission.ts:296`。

保留全部原断言，并补充本轮停止 HTTP 增量恰为一次、响应成功且不是 already-stopped、请求 turnId/queueId 正确、取消命中预期 attempt 一次、原调用结果为 cancelled、待发项保持 queued/idle、未发生下一条执行。该方案不需要强制点击、跳过稳定等待或绕过时段限制。

## 当前验收口径

2026-11-24 补充复核：统一打包者已执行上述副本，队列 9 组和导航 11 组包内验收通过。[停止证明](../2026-11-23-claude-proxy-toggle/packaged-queue-final/manual-stop-proof.json)记录 HTTP 200 / requested、一次取消、调用数 4→4、当前 cancelled、下一条 queued/idle；[副本改动](../2026-11-23-claude-proxy-toggle/queue-fixture-amendment.json)可精确重建副本且保留原断言。独立只读复核无缺口，原失败保留。

统一安装回执为 passed，正式构建 `20261123234952`；本聊天读取正式应用确认版本及 ASAR 哈希与验收候选相同。仍需区分验收范围：这里实际运行了 UI、HTTP 和队列状态流转，执行器为合成夹具，不表示已验证所有真实模型进程的停止行为。
