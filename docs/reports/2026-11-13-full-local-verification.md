# U 知识回执优化与本地功能验证

日期：2026-11-13。范围：R33、R82、R91、R95 与 U 统一桌面客户端。

## 1. 一句话结论

优化版已安装并打开：学习结果显示为可打开的知识卡，保存详情默认折叠，窄窗口不会再把聊天挤成竖排。本地插件、MCP、桌面界面、滚动、窗口恢复和浏览器检查均已通过；需要其他设备、真实账号或录音的项目单独列为未测。

## 2. 做完了什么

**知识回执更清楚。** 默认显示知识标题、保存状态和“打开知识卡”，不再铺开卡片编号、长校验值和 0/0 配图信息。展开“保存详情”仍能查看原记录；回答正文、原消息和复制内容保留。

**打开的是实际保存内容。** 显示成功前先向本机知识库核对编号、修订与文件内容；点击后才读取正文。后续更新显示版本变化，删除、损坏或编号不符显示实际错误，不用旧回执冒充当前保存成功，也不读取私人记忆。

**预览不再遮错层。** 参考文档和任务轨迹加入原有浏览器遮挡机制。浏览器、文档、附件和差异预览的聊天留白使用同一条布局规则；窄窗口改为覆盖右侧，关闭后聊天宽度保持正常。

**本地插件与 MCP 实际执行。** 标准 SDK 完成握手、工具发现和全部 14 个新增工具调用，覆盖文件读取与搜索、原图返回、图片缩放、Git、知识检索及真实样例自动化。七个插件的导出、安装、启停、卸载和两次原生进程重启也已验证。

验证沿用现有程序。原生测试按完整清单分组，每组最多 60 秒；旧动效脚本按当前输入框和项目群入口修正。边界检查排除生成的 `.build` 副本，架构清单解析补齐 Swift 合并的命令分支；没有放宽正式源码的检查。

## 3. 没做完什么

Windows 只运行了 portable 单元测试，未在 Windows 实机验收。本轮未录音、添加系统 Widget、重新授权真实账号或调用付费模型；这些验收需要对应设备、账号及实际交互，不能由本地夹具推定通过。Widget 深链打开用量页已测，和向系统桌面添加 Widget 是两件事。

原生清单中五个显式启用项沿用原开关跳过，分别涉及真实服务或额外夹具输出；名称见[原生最终清单](assets/2026-11-13-full-local-verification/native-final.json)。本轮未启用远程服务，也没有把本地模型回放计为线上连接验证。

## 4. 证据

以下数量按独立运行器记录，存在重叠，不能相加为不重复总数。原始结论摘录见[测试记录](assets/2026-11-13-full-local-verification/test-results.txt)，命令和退出状态见[命令记录](assets/2026-11-13-full-local-verification/command-results.json)。

| 验证范围 | 已取得的结果 |
| --- | --- |
| 根仓库检查 | 57 个文件、651 项通过；完整检查 19.865 秒 |
| 桌面 TypeScript | 28 个文件、403 项通过；类型检查通过 |
| 侧栏、连接器、提示界面 | 分别 44、19、77 项通过 |
| 原生桌面宿主 | 88 项、12 个套件通过；3.363 秒 |
| 原生完整清单 | 当前 1,008 个函数；原 12 组最终通过，五个显式启用项跳过 |
| 原生过程相关补验 | 当前清单新增的两个用例包含在 139 项、5 个套件中，全部通过；17.425 秒 |
| 签名包界面 | 默认 20 组通过；执行器日志专项额外通过 |
| 窗口恢复与浏览器 | 分别 5 项、17 项通过；均使用真实本机窗口 |
| DeepSeek Harness 本地适配 | 4 项通过，使用已安装的真实运行时与隔离模型服务 |
| Windows portable | 22 项通过，1 项 Windows 专属命令用例跳过 |

[本地 MCP 回执](assets/2026-11-13-full-local-verification/local-mcp.json)记录了真实调用和越界拒绝结果。图片回执与原图核对、实际缩放、Git 无写入、排除私人记忆和自动化完成回执均已检查；工具发现共 16 项，其中两项为既有能力目录入口。

[签名包界面记录](assets/2026-11-13-full-local-verification/packaged-flow-verification.json)覆盖聊天、消息操作、输入框、项目群、技能、文件预览、图标、文字扫光、原图显示、文件变更、本地插件和知识卡。[执行器日志专项](assets/2026-11-13-full-local-verification/packaged-execution-notices.json)另行验证默认折叠、实际重连次数、鼠标键盘展开与历史保留。

[知识卡界面记录](assets/2026-11-13-full-local-verification/knowledge-receipt-checks.json)来自签名包、真实本机宿主和隔离聊天，回答部分使用回放夹具。它证明保存、读取和显示流程，不证明模型已经观看截图中的原视频。[插件重启回执](assets/2026-11-13-full-local-verification/packaged-plugin-host-checks.json)确认七包安装和两次真实进程重启后的状态。

锁屏期间滚动用例失败，窗口无法取得焦点，截图接口曾返回 `Current display surface not available for capture`。未修改滚动代码或放宽断言；在 2026-11-13 19:00:33 至 19:00:56（北京时间）开始和结束均确认解锁后，窗口恢复与余下原生组通过。前次失败和最终通过均保留在[桌面状态及命令](assets/2026-11-13-full-local-verification/console-interactions.json)、[窗口恢复](assets/2026-11-13-full-local-verification/window-lifecycle.json)和测试记录中。[浏览器回执](assets/2026-11-13-full-local-verification/browser.json)包含实际 PNG、AVIF 解码和三个时间点的视频取帧检查。

### 安装与数据

正式安装为 0.1.0／20261113184652，严格签名及前端、原生宿主摘要均与验收包一致。安装前发现另一项任务已安装执行器日志优化包，核对其产品源码已包含在本轮候选中，再正常更新；没有回退它的改动。见[版本核对](assets/2026-11-13-full-local-verification/installation-reconciliation.json)与[安装记录](assets/2026-11-13-full-local-verification/installation.json)。

安装前没有活动或未确认调用；前后 286 条消息、120 个任务和配置摘要一致。[额外数据核对](assets/2026-11-13-full-local-verification/data-after-installation.json)确认七个插件全部启用，远程连接记录和插件记录摘要一致。验证期间的期初消息数曾从 285 变为 286，单凭摘要无法判断来源；该观察另存于[数据变化说明](assets/2026-11-13-full-local-verification/data-change-observation.json)，未覆盖或回滚这些消息。

安装后用真实桌面打开原有学习回答，确认知识卡显示已保存、正文能打开、本地插件显示已安装七项且全部启用。没有发送测试消息或保存私人聊天截图，见[正式界面核对](assets/2026-11-13-full-local-verification/installed-ui-check.json)。旧版已移入废纸篓，额外候选副本已删除；本次调试进程均已退出，正式应用保持打开，见[最终核对](assets/2026-11-13-full-local-verification/final-check.json)。

### 当前界面

以下截图来自本轮签名包的隔离样例。卡片细节是原截图裁切；浅色、深色与窄窗口均已实际渲染，截图时结束有限过渡，避免留下进入动画的半透明状态。

![知识卡细节](assets/2026-11-13-full-local-verification/knowledge-card-detail.png)

完整画面见[浅色](assets/2026-11-13-full-local-verification/knowledge-receipt-light.png)、[深色](assets/2026-11-13-full-local-verification/knowledge-receipt-dark.png)、[窄窗口详情](assets/2026-11-13-full-local-verification/knowledge-receipt-narrow.png)、[正文阅读](assets/2026-11-13-full-local-verification/knowledge-receipt-reader.png)与[窄窗口浏览器](assets/2026-11-13-full-local-verification/knowledge-receipt-browser-narrow.png)。

## 6. 怎么自己复核

在已安装优化版本的 Dravion 中，打开含入库回执的历史回答，查看卡片的保存状态，展开详情，再打开正文。可以调整窗口宽度，并同时打开浏览器检查预览位置。

开发复核需要 macOS、Xcode、仓库依赖及本机正式安装。以下命令使用隔离数据；需要桌面的检查应在解锁后运行，并保持解锁到结束。

```sh
cd /Users/dragonfly/codeproject/Dravion
npm run verify
npm test -w @dravion/desktop-client
npm run test:notices -w @dravion/desktop-client
node apps/desktop-client/scripts/test-native-unit.mjs
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion node apps/desktop-client/scripts/verify-flows.mjs knowledge-receipt local-plugins artifacts browser-overlays turn-changes
```

完整日志留在 `/var/folders/0f/mjlt162d285c1mc1byhp2msh0000gn/T/dravion-full-verification-813eq9sw/`，会随临时目录清理；本报告引用的结果和截图已复制进仓库。

## 7. 参考

需求见[学习回执与本地复核](../requirements.md)，实现与原始完成记录见 [U 阶段文档](../milestones/U-universal-desktop.md#full-local-verification-20261113)。既有安装入口和分享包见[本地插件报告](2026-11-13-local-plugins.md)，本轮没有改变插件包格式。

主要实现为 `apps/desktop-client/shared/knowledge-receipts.ts`、`apps/desktop-client/renderer/knowledge-receipt.tsx` 和原生宿主 `Commands.swift`。源码复用与许可见[来源登记](../source-provenance.md)及 OpenMausBot 的适配记录。

本轮保留 `desktop/scheduler-visuals` 分支与工作区已有改动，未提交或推送。
