# 项目群聊显示与滚动修复

旧安装版在 980 × 480 的桌面测试窗口里复现了项目群标题覆盖消息滚动区。群聊原先把标题叠在消息上，展开协作分工会继续增加覆盖范围。现在标题和输入框各自占位，消息在中间滚动。首个候选包还复现了高度不足时展开分工会把消息区挤到零高度。最终给标题区和分工详情限高，超出时可滚动。[旧版复现](assets/2026-11-26-group-scroll/before/failure-diagnostics.json) · [首次候选结果](assets/2026-11-26-group-scroll/candidate/failure-diagnostics.json)

历史消息加载如果未推进到更早的消息，滚轮和顶部检测可能再次请求同一页。自动加载现在以会话和最早消息为界，避免反复切换加载状态。群聊提供手动加载入口。

短窗口滚轮验收还发现，离开底部时浮出的“跳到最新”按钮会遮住鼠标下方的消息，后续滚轮事件无法到达消息区。按钮现位于消息滚动区内部，点按仍可回到最新消息，停在按钮上也可继续滚动。[滚轮中断复现](assets/2026-11-26-group-scroll/candidate-final/failure-diagnostics.json)

输入框的 @ 菜单已移除截图里向 MausBot 报告错误的 `devs` 选项，群成员及 `everyone` 继续可选。本次调整对应 R29、R65、R92。

macOS 构建 `20261126223726` 已安装并重开。425 条消息、192 项分工及配置、知识和附件摘要在安装前后相同。[安装回执](assets/2026-11-26-group-scroll/installation.json)

在 980 × 480 的深色窗口中展开分工详情，标题区、消息区和输入框均有独立空间。上、上、下三次滚轮操作移动了消息位置，其中后两次悬停在“跳到最新”上。群标题下方打开的 @ 菜单逐项通过可点击检查。候选包与安装版均使用隔离执行器复测了派工进度和停止协作。[窗口回执](assets/2026-11-26-group-scroll/installed-final/result.json) · [滚轮记录](assets/2026-11-26-group-scroll/installed-final/project-team-scroll.json) · [菜单截图](assets/2026-11-26-group-scroll/installed-final/project-team-mentions.png)

整仓回归首次遇到 WorkBuddy 用例超时，复跑后 2,123 项通过、10 项跳过。聊天界面 865 项通过。首次安装版窗口操作通过，但测试窗口退出超时，由脚本清理。复跑正常退出并移除了隔离数据。[测试摘要](assets/2026-11-26-group-scroll/tests.json) · [首次退出记录](assets/2026-11-26-group-scroll/installed/fixture-cleanup.json) · [复跑清理记录](assets/2026-11-26-group-scroll/installed-final/fixture-cleanup.json)
