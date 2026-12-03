# Dravion WorkBuddy 知识库续答修复报告

日期：2026-11-12
范围：WorkBuddy 后台调用、同一消息重试、个人知识库实机回答、macOS 安装包覆盖
结论：已修复，安装版已经继续原任务并读取知识库后返回最终答案。

## 1. 一句话结论

现在 WorkBuddy 被 Dravion 调用后不会再立刻误报超时，也不会只停在一句过程说明。用户点击同一条消息的重试后，Dravion 会继续等待真实运行结束，并把读取知识库后的完整正文写回原会话。

## 2. 做完了什么

**后台调用不会再被错误判超时。** Dravion 的 30 天空闲保护被原样换算成 2,592,000,000 毫秒发给 WorkBuddy，超过 Node 定时器上限后立刻触发超时，任务流也被提前删除。现在发送给 WorkBuddy 的值限制在 2,147,000,000 毫秒以内，Dravion 自己仍保留原有 30 天保护。实现位于 `platforms/desktop/Sources/RelayCore/WorkBuddyGateway.swift`。

**失败或中断后仍能重试同一条用户消息。** 原生宿主现在允许同一用户消息的最新失败或中断轮次重试，同时拒绝旧轮次、成功后的旧消息和仍在执行的任务。用户消息不会被复制，重试会追加新的 assignment。实现位于 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceHost.swift`、`WorkforceDatabase.swift` 和 `apps/desktop-client/host/server.ts`。

**“已取消”重新显示为可重试状态。** WorkBuddy 应用重启后写入的“已取消。”现在会显示为停止状态并提供重试入口，不再作为普通正文隐藏掉恢复操作。实现位于 `third_party/openmausbot-ui/shared/client-cancel.ts`。

**真实知识库问题已经回答。** 安装版复用原用户消息，没有新增重复消息。WorkBuddy 实际读取 Dravion 本地知识库后回答“能读，当前 3005 张卡片”，并给出类型分布、实际路径、计数方法和抽读卡片依据。

## 3. 没做完什么

本轮范围内没有未完成的修复项。安装包使用现有 Apple Development 开发签名，未做公证；这是当前本机开发和覆盖安装的既有配置，不影响本次安装版实机验证。

## 4. 证据

### 测试

仓库总验证通过，包含边界、许可、架构清单、架构审计、类型检查和全部 TypeScript 测试。原生全量测试也按项目脚本的 60 秒进程上限通过。

```sh
npm run verify
```

结果为 47 个测试文件、549 项测试通过。桌面原生结果为 WorkBuddy Bridge 23 项、RelaySession 113 项、RelayCore 789 项、浏览器 6 项，共 931 项通过；WorkBuddy 专项包含新增的超时上限测试和“失败后中断只允许重试最新轮次”测试。

```sh
cd platforms/desktop
env GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null DRAVION_SWIFTPM_DISABLE_SANDBOX=1 python3 Scripts/test.py
```

定向日志摘录和数据库结果见[验证记录](assets/2026-11-12-workbuddy-knowledge-continuation/verification.md)。

### 构建

安装包版本为 0.1.0，构建号 `20261112110423`。严格代码签名检查通过，安装位置为 `/Applications/Dravion.app`。旧版保存在 `/Users/dragonfly/.Trash/Dravion-timeout-previous-20261112110514.app`，可恢复。

| 内容 | SHA-256 |
| --- | --- |
| app.asar | `a8e1273d0a7ff1456a5415f7e2167dce0abefc5235d19387a515de0379248a67` |
| 原生宿主 | `adc720d4dde566159c83bbd04f05e892f5555c93b0170ee067426ac350ccc8c2` |
| WorkBuddy sidecar | `1a9f83046609b2ad4c89b9e016c198ee6cacfca142d463ca9f6f3266888f867c` |

### 安装版截图

截图来自最终安装版真实窗口，显示同一会话中的最终知识库回答。它证明界面已经收到并显示最终正文，不证明其他账号、其他 WorkBuddy 版本或云端资料库可用。

![安装版返回知识库读取结果](assets/2026-11-12-workbuddy-knowledge-continuation/workbuddy-knowledge-answer.jpg)

## 5. 怎么自己复核

先确认 WorkBuddy 已登录并保持运行，然后打开安装版 Dravion 的 WorkBuddy 私聊。原用户消息保持一条，点击“重试”，等待界面从“工作中”变为完成；最终正文应包含“能读，当前 3005 张卡片”。

```sh
sqlite3 "$HOME/Library/Application Support/RelayNative/workforce/workforce.sqlite" \
  "SELECT id, json_extract(body,'$.state'), json_extract(body,'$.callState'), json_extract(body,'$.result.execution') FROM objects WHERE kind='assignment' AND id='asg-4460ceb0-66f';"

sqlite3 "$HOME/Library/Application Support/RelayNative/workforce/workforce.sqlite" \
  "SELECT count(*) FROM messages WHERE id='msg-d2a65f3a-2a4';"
```

预期 assignment 为 `completed / idle / ended`，用户消息计数为 1。

## 6. 参考

- 阶段完成记录：`docs/milestones/U-universal-desktop.md` 第 24 节
- 知识库完成记录：`docs/milestones/K-knowledge-base.md` 的 2026-11-12 续验
- 需求：R31–R36、R82、R85／R86
- 决策：ADR-037–039、ADR-064
- 验证证据：`docs/reports/assets/2026-11-12-workbuddy-knowledge-continuation/`

本轮没有提交、切分支、创建 worktree、推送或部署。代码和文档仍留在现有 `desktop/scheduler-visuals` 工作区，仓库已有未提交改动保持不变。
