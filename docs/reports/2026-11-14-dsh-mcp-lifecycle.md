# U DeepSeek 多工具启动失败修复

日期：2026-11-14。范围：R59／R82／R91／R95，修复截图中的 MCP 启动失败。

## 1. 一句话结论

已修复 DeepSeek 同时加载多项 Dravion 工具时的生命周期冲突。修复版已安装并重新打开；现有聊天与配置保留，可以在原会话继续。

## 2. 做完了什么

截图中的“previous connection cleanup is incomplete”不是证明上一轮卡住。当前 DSH 0.2.2-rc.3 按 Cordis 插件实例保存连接状态，而 Dravion 原来直接把浏览器、能力目录、媒体三个服务加载到同一个实例。第一个浏览器连接仍在正常使用时，第二个能力服务就将这个状态误判成“旧连接未清理”，因而在调用模型前退出。

现在每个服务都通过 `ctx.plugin` 创建独立的子插件，由原框架等待初始化并管理清理。保留原有工具名字、租约和白名单；不清空 DSH 状态、不忽略检查、不靠重复重启掩盖冲突。任意服务缺工具时，整轮继续明确失败。

上方图片错误属于旧调用：抖音登录区的 AVIF 背景被误当成作品配图，旧读图白名单拒绝该格式。现有安装包已经包含对应修复；最新调用只到 MCP 启动阶段，尚未再次读取图片。本次没有叠加图片补丁，也没有把旧失败消息改为成功，详见[历史图片复核](assets/2026-11-14-dsh-mcp-lifecycle/historical-image.json)及[既有修复报告](2026-11-13-browser-source-learning-fix.md)。

## 3. 验证边界

没有向私人会话发送测试消息或调用真实付费模型，因此不把本轮工具恢复声称为原视频已经学习、理解或入库。后续学习仍须读取当前作品的正文、图片与视频，并通过原有知识入库校验。

`npm run verify` 的应用测试阶段仍在 60 秒硬上限中止，完整全仓测试未通过；此前的边界、许可、架构、脚本与类型检查通过。该限制与本次可独立复现的 MCP 插件冲突分开记录，无需用户更改账户设置。

## 4. 证据

测试使用用户当前安装的 DSH 运行时、真实本地 MCP 服务器和禁止调用模型的 adapter。旧代码在相同运行时复现截图原错误，新代码通过；不是模拟 MCP client 成功。

| 验证 | 结果 |
| --- | --- |
| [旧代码复现及最终回归](assets/2026-11-14-dsh-mcp-lifecycle/verification.json) | 原 4 项测试中 1 项报同一错误；修复后 4 项全部通过，0 跳过，耗时 2.761 秒 |
| 三服务新会话与续接 | browser、capabilities、media 各自握手、列工具并实际调用；读图字节与保存指纹匹配 |
| 逐项失败与撤权 | 三个位置分别缺工具均退出 1，不执行后续 probe；令牌撤销后调用失败；父插件退出后工具注册清空 |
| [签名包检查](assets/2026-11-14-dsh-mcp-lifecycle/packaged-flow.json) | 实际包内聊天基线 16.78 秒通过，隔离模型回放、历史重载和资源清理正常 |
| [安装与数据核对](assets/2026-11-14-dsh-mcp-lifecycle/installation.json) | 严格签名通过，前后消息与配置摘要一致；旧应用移入废纸篓 |

新构建为 `0.1.0／20261114144012`，正式入口仍为 `/Applications/Dravion.app`。包内 `relay-dsh-tools.mjs` 与测试源码逐字节一致，SHA-256 为 `32bdc6b73d9b3f939f8ee5ef2947d906e1f0b6ada75882ebcc4f8821ab2bb342`。没有修改模型、思考等级、权限或 DSH 全局配置。

## 6. 怎么自己复核

在新版本的原 Bot 会话发送“继续”即可建立新的工具调用；历史上的错误记录继续保留。该操作的成功应以本次工具回执与学习结果判断，不以旧消息消失判断。

开发复现从仓库根目录运行以下命令。要求本机已安装当前采用 ASAR 布局的 DeepSeek Harness；直接使用其 Electron Node 运行时，才能读取同一安装包内的 MCP client。测试上限 60 秒，不使用真实模型。

```sh
ELECTRON_RUN_AS_NODE=1 \
DRAVION_DSH_NODE_MODULES='/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/node_modules' \
DRAVION_DSH_CLI='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh' \
'/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness' \
  --expose-internals --test --test-timeout=60000 platforms/desktop/Tests/relay-dsh-tools.test.mjs
```

## 7. 参考

实现位于 `platforms/desktop/Sources/RelayCore/Resources/relay-dsh-tools.mjs`，回归为 `platforms/desktop/Tests/relay-dsh-tools.test.mjs` 和 `Tests/Fixtures/dsh-tools-probe.mjs`。[准确差异](assets/2026-11-14-dsh-mcp-lifecycle/changes.patch)、[源码指纹](assets/2026-11-14-dsh-mcp-lifecycle/source-fingerprints.json)和[U 完成记录](../milestones/U-universal-desktop.md#dsh-mcp-lifecycle-20261114)可供追溯。

长日志在 `/tmp/dravion-dsh-cleanup-*.log`，可随临时目录清理；关键证据已进入报告资产目录。保留原分支与既有改动，未提交或推送。
