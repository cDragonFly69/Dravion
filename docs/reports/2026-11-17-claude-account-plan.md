# Claude 双账号与自动“养号”方案报告

日期：2026-11-17。范围：本人本机两个 Claude Code Pro／Max 账号的管理与自动使用观察。状态：方案已整理，功能未实施。

## 1. 一句话结论

建议先完成两个账号的独立登录、选号和会话归属，再把“养号”做成低频真实任务的观察计划；可以验证执行稳定性，现有证据不足以承诺降低封禁率。

## 2. 做完了什么

完整方案在[Claude 账号管理与自动“养号”方案](../design/2026-11-17-claude-accounts-and-care.md)。它说明了账号接入、Bot 选号、定时内容、次数预算、异常停止、用量、页面和分期验收。

账号管理采用一账号一配置目录，官方 CLI 完成登录；所有检测、执行和续聊使用相同绑定。账号与连接分别建模，避免改昵称、换连接或重登之后混用旧会话。

自动计划建议每日最多一项有实际用途的轻量任务，先观察 7 天后复核；有日常使用、没有新材料或错过时段就跳过。数值是产品建议，不是平台风控阈值。

查清了两个接入限制：现有连接没有 Claude 账号目录字段，新壳也没有完整添加入口；普通自动化脚本按约定不调用模型，因此模型计划须接入原工作流和执行队列。

社区网页方案独立列为后续实验，避免把 Muse 网页对话与 Claude Code 的结果混在一起。

## 3. 没做完什么

功能尚未实施，因为本轮范围是输出方案。没有修改运行代码、真实账号配置或登录状态，也没有启用任务、订阅套餐、构建应用或安装新版本。

真实双账号调用、续聊及定时恢复需要在实施后验收；当前只读源码和官方文档不能替代这些证据。观察计划是否影响封禁风险也没有可验证结论。

## 4. 证据

源码现状由[文件定位与哈希](assets/2026-11-17-claude-account-plan/source-review.json)记录，社区依据由[原帖核对记录](assets/2026-11-17-claude-account-plan/community-research.md)保留。社区材料复用本次对话前面已完成的调研，本轮没有重新访问原帖。

官方认证、程序化调用、CLI 参考及使用边界于 2026-11-17 重新核对，来源列在方案第 10 节。文档引用与证据格式的检查结果见[文档校验](assets/2026-11-17-claude-account-plan/document-validation.json)。

本轮只做文档校验，没有产品测试或真实账号执行结果，不把方案中的验收项写成已通过。

## 5. 方案采用的默认

本方案按本机两个本人账号、显式选号、低优先级轻量计划设计；模型错误不自动换账号重放。账号额度无法准确读取时显示未知，网页实验和远程运行不进入第一批。

这些默认让实施范围具体可审阅，不代表已获得上线、启用任务或新增付费订阅的授权；本轮交付不需要额外审批。

## 6. 怎么自己复核

打开方案看第 3–6 节可复核产品行为，第 7–8 节可复核实施顺序和验收要求。源码依据基于本机工作区，包含未提交修改，因此后续实现前应再次核对。

如需在当前仓库复核关键缺口，执行以下只读命令：

```sh
cd /Users/dragonfly/codeproject/Dravion
rg -n 'CLAUDE_CONFIG_DIR|quotaAccountID|binaryPath' platforms/desktop/Sources/RelayCore/Models.swift platforms/desktop/Sources/RelayCore/Providers.swift platforms/desktop/Sources/Relay/RelayClientSessions.swift
rg -n 'without any model call|occurrence:|claimOccurrence' platforms/desktop/Sources/RelayCore/Automation/AutomationModules.swift platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift
```

## 7. 参考

完整方案见[设计文档](../design/2026-11-17-claude-accounts-and-care.md)，阶段与完成记录见 [CA 阶段文档](../milestones/CA-claude-accounts.md)。既有架构与权威边界参照[DSH 整合方案](../architecture/DSH_SELF_HOSTED_PRODUCT_PLAN.md)。

本轮仅新增方案、阶段记录、报告及证据，没有修改既有需求／决策文件，没有提交或推送；工作分支为 desktop/scheduler-visuals。
