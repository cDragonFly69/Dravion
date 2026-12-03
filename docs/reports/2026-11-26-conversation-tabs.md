# 多会话标签与私人 Bot 详情

顶部会话标签已安装到桌面应用，可以切换不同会话继续操作；私人 Bot 详情默认关闭，并保留你主动选择的开关状态。

## 做完了什么

会话现在集中在聊天区顶部的一行标签里。每个标签显示头像和标题，运行、等待处理和新回复使用小状态标记；“＋”为当前 Bot 新建会话，原来的头像胶囊和历史入口保留。

同一 Bot 的多个会话、不同员工和项目群聊共用这行标签。切换沿用原线程导航和草稿系统，后台任务继续运行。关闭标签只收起入口，仍可从历史打开；最后一个标签保留，避免留下没有会话的空白界面。已打开标签的标识会保存在本机，重载时清理已经删除的会话。

私人 Bot 自动弹详情有三条来源：左侧大头像直接绑定详情、扩展入口强制打开详情、未配置时启动自动展开。现在它们统一为正常聊天选择，详情由聊天顶部的头像胶囊主动控制，切换时保留开关状态。

真实窗口验收还发现输入框自动聚焦会打断连续键盘切换，已在原焦点规则中修复。标签支持方向键、Home、End、Delete 和中键；减少动态时停止旋转和过渡。

## 证据

验证使用隔离 fixture，真实执行 UI、宿主导航和消息归属，不调用付费模型或改写用户业务数据。以下截图来自最终签名包，不是静态设计稿。

![深色会话标签](assets/2026-11-26-conversation-tabs/packaged/conversation-tabs-dark.png)

![浅色会话标签](assets/2026-11-26-conversation-tabs/packaged/conversation-tabs-light.png)

实际窗口检查覆盖标签新建、跨线程与跨员工切换、群聊、草稿、后台回复、关闭后恢复、重载和连续键盘导航。[专项回执](assets/2026-11-26-conversation-tabs/packaged/result.json)全部通过；[布局测量](assets/2026-11-26-conversation-tabs/packaged/conversation-tabs-geometry.json)覆盖浅深色各 1280／980／760px，标签栏高 42px，六种组合均无页面横向溢出。[窄窗口截图](assets/2026-11-26-conversation-tabs/packaged/conversation-tabs-dark-760.png)显示活动标签自动进入可见区域。

聊天与共享标签相关测试 778 项、侧栏测试 106 项通过。`npm run verify` 通过，包含 1,959 项测试和 10 项按既有配置跳过的测试；桌面类型检查与 diff 检查通过，见[验证摘要](assets/2026-11-26-conversation-tabs/validation.json)。完整的[聊天测试](assets/2026-11-26-conversation-tabs/chat-tests.json)与[侧栏测试](assets/2026-11-26-conversation-tabs/sidebar-tests.json)可追溯到具体用例。

最终包另外通过工作区、输入区、长任务与历史会话四组[发布回归](assets/2026-11-26-conversation-tabs/release-gates/summary.json)。这些检查验证原有功能没有因新增标签而改变，不代表远端真实模型可用性验证。

已安装版本为 `0.1.0 / 20261126005352`。[构建回执](assets/2026-11-26-conversation-tabs/build.json)确认 4,309 个构建输入前后一致、严格签名通过；[安装回执](assets/2026-11-26-conversation-tabs/installation.json)确认 390 条消息、175 条分工及配置、知识、附件摘要全部保留。旧应用移到废纸篓备份，没有清空废纸篓；安装器已移除额外候选副本。[最终复核](assets/2026-11-26-conversation-tabs/final-verification.json)记录已安装摘要和本次测试进程、端口、临时数据的清理结果。

## 没做完什么

本次请求已完成。这里实现的是多会话标签切换与原有后台执行，不增加并排聊天窗口，也不改变现有模型、连接和调度并发上限。

## 用户怎么自己复核

打开一个员工，点击顶部“＋”创建会话。分别输入两份草稿，再点击顶部标签切换；每个会话应恢复自己的输入。关闭其中一个标签，然后从“历史会话”重新打开，消息和草稿应仍在。

点击左侧私人 Bot 头像应进入聊天。点击上方 Bot 胶囊展开详情，切到员工后再返回私人 Bot，详情应保持打开；主动关闭后重复切换，应保持关闭。

在仓库根目录、已安装本项目 Node 依赖和 Electron 的环境中，可运行 `node apps/desktop-client/scripts/smoke-electron.mjs --conversation-tabs`。脚本启动隔离实例并在结束后清理；打包验证另外设置 `DRAVION_SMOKE_BINARY` 为候选包内的可执行文件。

## 参考

需求为 R18／R28／R66／R96，补充在[需求文档](../requirements.md)；实现位于 `apps/desktop-client/renderer/conversation-tabs.tsx` 与 `conversation-tabs-state.ts`。复用与许可见[来源登记](../source-provenance.md)，完整验收记录见[U 阶段文档](../milestones/U-universal-desktop.md)。
