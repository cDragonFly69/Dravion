# 聊天交互与 Codex 额度去重续作

日期为 2026-11-25。范围为工程师和私人助手最近留下的两份桌面补丁，关联 R29、R53、R78、R82、R96。

## 1. 结论

两份补丁已合入当前工作区。消息用量、处理中提示、文件变更、实时上下文和同账号额度去重已接入正常入口。

macOS Apple 芯片版已构建为 `0.1.0 / 20261125134218`，原生宿主编译和严格深度签名均通过。

## 2. 为什么原会话停在补丁阶段

外部 Codex 聊天有几轮直接因为订阅用量达到上限中断。工程师的续作还受员工会话写入范围限制，正式源码目录只读。它在可写副本完成补丁后，本机回环端口权限和进程检查权限导致隔离窗口及整仓验证没跑完。早一次签名核验也返回信任错误，[后续安装记录](2026-11-24-desktop-continuation-followup.md)已覆盖当时的长任务窗口缺口。

私人助手遇到同一源码写入限制。它完成了前端投影和原生身份边界检查，手工原生模块类型检查超时，缺少完整原生构建及窗口回执。产品问题来自官方订阅项与原生额度监控项分开入表，两边缺少可核验的同账号关联。[原会话核查](2026-11-25-conversation-id-audit.md)

更早的聊天故障还包括无效令牌、账号与所选接口不匹配、供应商并发或额度限制、旧会话加密上下文无法校验，以及 WorkBuddy 界面识别失败。这些失败分属各次调用。新包交付的是两条最近的桌面修复。

## 3. 完成的工作

悬浮在消息上可看到 Token 用量入口，点击展开总量、缓存和输出明细。运行提示排在私聊、群聊的最新输出之后。每轮文件变更和右栏快照使用原任务归属，历史卡片按原轮次回读。执行中的上下文圆环采用该轮的已报告计量。

同一可核验身份的官方订阅额度和原生监控项合为一项，保留官方额度窗口及过期说明。独立身份继续列出，旧监控读数会在取得可核验身份后参与匹配。原生构建使用已有额度读数服务。

两条外部 Codex 历史聊天已分别改名为“会话入口、用量与压缩验收”和“桌面聊天交互与模型设置”。第一条改名后恢复原归档状态，原会话 ID 仍可打开。

## 4. 验证和交付

整仓验证 1,892 项通过、10 项跳过，耗时 34.759 秒。类型检查、边界、许可和架构库存均通过。[整仓回执](assets/2026-11-25-desktop-session-followup/verify.json) · [测试输出](assets/2026-11-25-desktop-session-followup/verify.log)

原生两组测试通过 35 项，覆盖 Codex 原生续聊、等级一致性、账号指纹、登录发生变化时拒绝关联及认证文件读取上限。用于验证的账号和模型均为夹具。[原生测试输出](assets/2026-11-25-desktop-session-followup/native-tests.log)

候选包的 4,246 项输入在打包前后摘要一致，应用归档和原生宿主独立复核一致。打包后只调整了验证脚本，使其通过现有文件变更卡和通用右栏完成操作，并采用当前深色主题值。[构建与签名回执](assets/desktop-release-20261125-133616/build.json) · [首轮旧入口失败回执](assets/desktop-release-20261125-133616/workspace/failure-diagnostics.json)

同一构建的前端用量验证通过浅深色、鼠标悬停、点击明细、缺失用量以及项目任务独立用量，使用合成回执。[用量验收](assets/2026-11-25-desktop-session-followup/token-usage/result.json)

签名包通过工作区、输入框、长任务、额度、文件变更与历史会话六组隔离窗口验收。文件变更覆盖私聊、群聊、重载、浅深色和窄窗，额度覆盖同一身份与独立身份。窄窗首轮测到了侧栏过渡帧，加入稳定断言后通过。各套件的进程与临时目录均已回收，真实订阅账号额度没有参与窗口测试。[交付复核](assets/2026-11-25-desktop-session-followup/delivery-verification.json) · [文件变更验收](assets/2026-11-25-desktop-session-followup/turn-changes-retest/result.json) · [额度验收](assets/2026-11-25-desktop-session-followup/provider-quota/result.json)

![深色用量详情](assets/2026-11-25-desktop-session-followup/token-usage/conversation-tokens-dark.png)

![同一夹具账号合并后的额度](assets/2026-11-25-desktop-session-followup/provider-quota/provider-quota-same-account.png)

![右栏历史文件变更](assets/2026-11-25-desktop-session-followup/turn-changes-retest/changes-dark.png)

## 5. 打开新包

同日续接已完成正式安装：本报告中的修复随构建 `20261125143555` 交付，思考等级按用户要求保留原粗蓝色状态条。真实账号浮层已确认只显示一项，直接打开 `/Applications/Dravion.app` 即可。[最终安装与实际窗口核验](2026-11-25-effort-account-restore.md)
