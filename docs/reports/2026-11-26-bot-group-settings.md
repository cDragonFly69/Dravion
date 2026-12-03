# 机器人创建与群聊详情

日期：2026-11-26。范围：R19／R20／R29／R82／R88／R96。

## 结论

机器人创建已修复，群聊详情已经安装到客户端。现在可以修改群资料、项目与成员分工，并为每位成员单独指定本群使用的职责和模型。

## 做完了什么

新建机器人改为一张明确的表单，填写名称、职责、客户端连接、供应商、模型、原生思考等级和可选项目。此前合法的“客户端默认模型”以空字符串保存，却被旧入口当成未选择，导致请求缺失必填模型信息；现在保留这个合法值，并按连接和真实目录校验。

创建失败保留输入，提交期间阻止重复操作。每张表单使用固定创建身份，宿主以同一事务保存机器人、列表分组和默认项目；重试只返回同一个机器人，不产生重复身份，失败也不会留下半成品。

群聊头部改为群名、成员数量、关联项目和独立操作入口，给右侧栏开关预留空间。点击群名或“群聊详情”打开已有右栏中的独立标签，切换标签与收起侧栏保留未保存内容。

群详情可以修改群名称、说明、关联项目、默认回复人，添加或移除成员。成员默认沿用机器人的职责和模型，也可为这个群单独选择职责、连接、供应商、模型和原生思考等级；群内设置不会改写机器人默认配置。

已接收消息继续使用冻结配置，名称、说明、职责和模型修改用于后续新消息。更改成员、默认回复人或项目需要会话空闲。项目会话保留项目归属，受控协作群和任务详情展示冻结信息，不绕过原任务管理。模型时段、权限撤销和账号校验仍走原入口。

排队消息移到独立会话时携带群内成员设置。原生记忆读取期间修改群名称、说明或模型也不会误撤销已接收调用；全局权限或实际作用域变化仍会被拒绝。

## 验证范围

本轮使用隔离工作区与可控执行器，没有调用在线模型或向真实聊天写测试消息。实际 macOS 窗口和签名候选通过；Windows 实机未在本轮验证。窗口中的模型目录为显式合成数据，证明选择、保存和接线，不代表真实供应商当前服务状态。

## 证据

整仓最终验证通过 1,976 项测试，10 项跳过，含边界、许可证、架构与类型检查。机器人界面 60 项、群详情界面 10 项通过；宿主定向回归 115 项通过，覆盖创建事务、群设置持久化、并发修订、模型时段、权限、记忆准备和队列移转。最后的冻结作用域修订另有 31 项复测，专用隔离数据初始化另有 12 项通过，均包含于最终整仓代码。

可追溯结果见[整仓记录](assets/2026-11-26-bot-group-settings/repository-verified.json)、[宿主记录](assets/2026-11-26-bot-group-settings/host-final.json)、[冻结复测](assets/2026-11-26-bot-group-settings/host-freeze-final.json)及[界面与类型记录](assets/2026-11-26-bot-group-settings/ui-validation-final.json)。失败试运行保留，不计入通过证据。

实际窗口覆盖侧栏创建入口、同帧重复提交、注入 409 后保留输入、创建后自动选择、群成员与职责模型保存、详情重开及页面重载。浅深色 900×640 窗口检查头部不重叠、按钮可点击、面板无水平溢出，见[窗口结果](assets/2026-11-26-bot-group-settings/window-r3/result.json)、[功能与几何](assets/2026-11-26-bot-group-settings/window-r3/bot-groups.json)及[隔离清理](assets/2026-11-26-bot-group-settings/window-r3/fixture-cleanup.json)。首次两次窗口验收发现隔离模板没有连接可用性信息；为专项加入受显式开关保护的合成连接，没有放开真实登录、探测或推理权限。

签名候选为 `0.1.0 / 20261126015749`，4,321 个输入在构建前后完全一致，严格签名通过，见[构建回执](assets/2026-11-26-bot-group-settings/package/build.json)。包内的[机器人与群设置](assets/2026-11-26-bot-group-settings/packaged/result.json)、[工作区](assets/2026-11-26-bot-group-settings/workspace/result.json)、[输入区](assets/2026-11-26-bot-group-settings/composer/result.json)、[长任务](assets/2026-11-26-bot-group-settings/long-task/result.json)及[侧栏](assets/2026-11-26-bot-group-settings/right-panel/result.json)五组均通过，耗时见[专项回执](assets/2026-11-26-bot-group-settings/release-gates.json)。

既有保护安装器已将客户端从 `20261126005352` 更新到 `20261126015749` 并正常启动，见[安装记录](assets/2026-11-26-bot-group-settings/installation.json)。安装前后 390 条消息、175 条分工、配置、知识和附件摘要一致，数据库检查正常，旧应用已备份到废纸篓内独立目录，额外候选副本已清理。

安装版的[群设置复测](assets/2026-11-26-bot-group-settings/installed/result.json)通过。[最终复核](assets/2026-11-26-bot-group-settings/final-review.json)确认安装身份、签名、4,321 个源码输入和报告链接，九轮隔离运行的进程、调试端口与临时数据均已清理。

以下图片来自签名包的真实 Electron 隔离窗口，展示基本资料和每位成员独立的职责、连接、模型及等级。

![群聊基本信息](assets/2026-11-26-bot-group-settings/packaged/group-details-light.png)

![成员在本群的职责和模型](assets/2026-11-26-bot-group-settings/packaged/group-member-settings-dark.png)

## 自己复核

在已安装依赖的 macOS 开发环境中，从仓库根目录运行以下命令。脚本使用独立临时工作区，结束后关闭自己的窗口、子进程与调试端口。

```sh
DRAVION_SMOKE_BINARY="/Applications/Dravion.app/Contents/MacOS/Dravion" \
DRAVION_SMOKE_OUTPUT="$PWD/.build/recheck-bot-groups" \
node apps/desktop-client/scripts/smoke-electron.mjs --bot-groups
```

## 参考

需求见[机器人与群设置](../requirements.md#bot-group-settings-20261126)，完成记录见 [U 阶段](../milestones/U-universal-desktop.md#bot-group-settings-20261126)，源码复用见[来源登记](../source-provenance.md)。界面位于 `apps/desktop-client/renderer/bot-creation.tsx` 与 `group-details.tsx`，宿主配置入口位于 `apps/desktop-client/host/workspace-groups.ts`，有效调用配置由 `apps/desktop-client/host/workspace-admission.ts` 冻结。

保留已有未提交改动，未提交或推送。
