# 桌面任务续接验收报告

日期：2026-11-24。范围：U 阶段，续接 R18、R29、R77、R78、R82、R96。

## 1. 结论

桌面新版本已安装并重新启动，长任务、会话入口及设置通过隔离窗口验收。项目总览请求不存在的会话导致的错误已修复。安装前后核对的消息、配置、知识和附件数据一致。

Codex 的原生 CLI 与 App Server 均在合成模型接口下完成两个子智能体调用并收到两个结果。真实模型账号、多智能体的策略强制继承，以及实际更新源仍未完成验收。

## 2. 完成的工作

**项目工作目录。** 项目总览是项目投影，不是可请求的会话。输入区现在复用项目工作区控件；选到真实任务时仍使用该任务冻结的工作目录。修复位于 `apps/desktop-client/renderer/composer-workspace.tsx`。

**长任务验收。** 旧脚本仍按改版前的按钮寻找任务轨迹与生成文件，现已改为经会话侧栏进入工作资料。脚本同时检查没有被宿主拒绝的命令；两批执行、确认、暂停、恢复及下载计划均经过实际隔离窗口验证。

**队列附件回归。** 队列转移测试改用附件存储生成的真实上传路径，并检查转移前后图片大小和摘要；图片来源校验没有放宽。源码架构清单也按当前工作区重新生成。

**Codex 子智能体。** 安装版工作区原生宿主分别连接真实 Codex CLI 和 App Server，本机合成接口控制两次子调用的响应。两条路径都创建了两个子智能体，父调用等待并收到两份完成回执；所有合成请求均使用本次指定的模型。此实验没有经过完整的员工排队调度，也没有请求真实模型。

## 3. 仍未完成的部分

**真实多智能体与策略。** 上述测试证明所测原生执行器可以完成两个子调用，但不能证明真实服务可用，也不能证明内部子调用强制继承模型时段、思考等级或员工权限。独立订阅账号路径目前显式关闭内置多智能体；普通原生连接启用该能力，但其内部子调用没有逐一经过 Dravion 的员工调度闸门。需要可强制继承的执行边界及真实员工链回执，不能仅靠提示词作保证。

**发布源和线上回执。** 应用更新源仍未提供，界面如实显示不可检查；真实 DeepSeek 用量、WorkBuddy 的实际长会话压缩及所有连接的线上压缩事件仍未验证。此前的设置窗口草稿前导空格只出现过一次，后续复验未重现，原因尚未定位。

## 4. 证据

`npm run verify` 在 60 秒上限内通过，144 个测试文件通过、3 个跳过，共 1,875 项通过、10 项跳过；桌面类型检查和构建也通过。首次整库验证因生成清单过期停止，更新清单后因旧队列图片测试失败，再修复测试数据并通过，记录均保留在[证据目录](assets/2026-11-24-desktop-continuation-followup/)。

候选包构建号为 `20261124155420`，构建前后源码摘要一致，严格签名检查通过。包内[工作区](assets/desktop-release-20261124-154919/workspace/result.json)、[输入区](assets/desktop-release-20261124-154919/composer/result.json)和[长任务](assets/desktop-release-20261124-154919/long-task/result.json)验收通过；[会话入口](assets/2026-11-24-desktop-continuation-followup/employee-conversations-packaged/result.json)与[设置](assets/2026-11-24-desktop-continuation-followup/settings-packaged/result.json)的额外包内检查也已通过。长任务[诊断记录](assets/desktop-release-20261124-154919/long-task/renderer-diagnostics.json)无页面异常或 HTTP 错误。

[安装回执](assets/desktop-release-20261124-154919/installation.json)确认安装版与验收包一致，主程序和原生宿主均已启动且未带调试参数。安装前无运行中或待确认的任务；旧版放入废纸篓中的独立备份目录，未清空废纸篓。

[Codex CLI 记录](assets/2026-11-24-desktop-continuation-followup/subagents-cli.json)和 [App Server 记录](assets/2026-11-24-desktop-continuation-followup/subagents-codexAppServer.json)分别保留程序哈希、两个子调用结果和零真实模型调用。测试脚本及临时宿主、端口清理记录均位于同一证据目录。

下面的截图来自合成回执的隔离浏览器，不代表已经请求 DeepSeek 的线上服务。实际包内的长任务画面另见[暂停等待下一批](assets/2026-11-24-desktop-continuation-followup/packaged-long-task-plan.png)。

![会话用量和逐条用量](assets/2026-11-24-desktop-continuation-followup/token-usage/conversation-tokens.png)

## 5. 自行复核

在仓库根目录和现有依赖下运行以下命令。模型回执和子智能体服务均为本机合成数据，窗口测试会使用临时数据目录。

```sh
npm run verify
npm run typecheck -w @dravion/desktop-client
DRAVION_WORKSPACE_FIXTURE=1 node apps/desktop-client/scripts/smoke-electron.mjs --long-task
DRAVION_PROBE_NATIVE_HOST='/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' node --import tsx docs/reports/assets/2026-11-24-desktop-continuation-followup/subagents-probe.ts
DRAVION_PROBE_NATIVE_HOST='/Applications/Dravion.app/Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost' DRAVION_PROBE_CODEX_TRANSPORT=cli node --import tsx docs/reports/assets/2026-11-24-desktop-continuation-followup/subagents-probe.ts
```

## 6. 参考

需求与早前工作见[原续接报告](2026-11-24-desktop-continuation.md)和 [U 阶段记录](../milestones/U-universal-desktop.md#desktop-continuation-20261124)。本轮保留工作区已有改动，未提交或推送。
