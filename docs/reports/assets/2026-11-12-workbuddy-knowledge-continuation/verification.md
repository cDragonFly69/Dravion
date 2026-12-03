# WorkBuddy 知识库续答验证记录

## 失败根因

修复前的 Gateway 运行日志：

```text
2026-11-12 10:50:50.223  runTimeoutMs=2592000000
2026-11-12 10:50:50.226  Task timed out after 43200min
2026-11-12 10:50:50.226  Task ... failed: Task timed out after 43200min
```

2,592,000,000 毫秒超过 Node `setTimeout` 可安全表示的 2,147,483,647 毫秒，导致定时器立即触发。WorkBuddy 的 Agent 随后仍继续运行，但 run stream 已被移除，所以 Dravion 只能看到 404 和过程说明。

## 修复后的 Gateway 日志

```text
2026-11-12 11:05:42.539  runTimeoutMs=2147000000
2026-11-12 11:07:55.026  resolved from runState_idle, output length=1182
2026-11-12 11:07:55.026  AGENT_ENDED: lifecycle=idle, busy=false
2026-11-12 11:07:55.026  completed, output length=1182
```

本次运行中没有出现修复前的立即超时。Dravion 保持连接直到 WorkBuddy 返回最终正文。

## 数据库结果

assignment：

```text
asg-4460ceb0-66f  completed  idle  ended
attemptID = asg-4460ceb0-66f.o1.a1
```

用户消息：

```text
msg-d2a65f3a-2a4  序号 31  只存在 1 条
```

最终员工消息：

```text
msg-40bfc072-f17  序号 37  usage=succeeded  正文 1182 字符
摘要：能读，当前 3005 张卡片。
```

## 验证命令与结果

```text
npm run verify
47 test files passed
549 tests passed

python3 Scripts/test.py
WorkBuddy Bridge: 23 tests passed
RelaySession: 113 tests passed
RelayCore: 789 tests passed
Browser: 6 tests passed
Test exit: 0
```

## 安装包

```text
版本: 0.1.0
构建号: 20261112110423
签名: Apple Development
TeamIdentifier: GLW4LC32UW
严格签名校验: 通过
```

最终安装版截图：`workbuddy-knowledge-answer.jpg`。
