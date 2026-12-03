# 消息与任务用量显示

日期：2026-11-08；最终安装复核于 2026-11-09。对应 R77，范围为 Mac 桌面端的 Bot、员工会话和项目任务。

## 1. 当前状态

每轮模型回复现在都有简洁的用量入口，点击展开输入、输出、缓存、模型和调用状态。成功回复、Bot 失败卡片及任务执行均已接入，并已更新到日常使用的应用。

## 2. 做完了什么

**消息下方查看用量。** Bot、员工私聊、常驻群和任务群共用同一个小按钮，默认只显示类似“用量 3.6M tok”。详细信息按需展开，正文中不增加说明段落。

**任务按实际调用记录。** 项目任务的群聊、过程页和执行记录使用同一套详情。连续调用、重试与并行执行通过调用编号区分；同一调用分成多个片段时，总量只挂在最后一个片段上。

**保留真实状态。** 已报告的失败用量照常展示。没有数据时显示“未报告”，真实的零显示“0 tok”；模型优先显示客户端报告值，没有报告时明确标作“请求模型”。统计继续使用既有口径，没有新增模型请求。

**应用已更新。** 最终版本为 1.1.0／`20261109001203`，安装在 `/Applications/Dravion.app`，已重新启动并确认入口可见。最后一次安装前后，消息 142 条、委派 37 条、任务 29 项及关键设置保持一致。

## 3. 数据范围

升级前没有记录用量的历史消息无法准确补算，继续显示“未报告”。有独立调用记录但缺少消息关联的历史任务，展示单独的执行回执，避免把其他调用的数字套到某条消息上。无需用户操作或迁移。

本轮没有发送真实聊天或调用付费模型。连接器取数沿用既有实现；新增数据链用可控执行器覆盖成功、提问、失败、取消、未确认和重新打开的场景。截图全部来自隔离数据。

## 4. 证据

自动化检查证明用量与调用身份关联、持久化兼容和缺失值语义；实机检查证明按钮能打开详情、Esc 能关闭、任务群与过程页数字一致。详细命令、测试名称和验证边界见 [验证记录](assets/2026-11-08-message-token-usage/validation.md)。

浅色与深色的以下两张图来自独立签名测试应用的真实窗口，采用与参考图一致的样例数字。

![浅色消息用量弹层](assets/2026-11-08-message-token-usage/light-message-popover.png)

![深色消息用量弹层](assets/2026-11-08-message-token-usage/dark-message-popover.png)

任务样例包含缓存写入；群聊和过程页都显示同一调用的 10,600 tok。

![任务用量明细](assets/2026-11-08-message-token-usage/dark-task-popover.png)

Bot 的失败卡片也已实测，样例显示已消耗 2,160 tok 和“调用失败”。最终包签名、源码指纹和安装核对见 [最终构建](assets/2026-11-08-message-token-usage/bundle-final.json) 与 [安装记录](assets/2026-11-08-message-token-usage/installed.json)。

## 5. 自己复核

在新版应用中打开 Bot 或员工会话，点击一条新回复下的“用量”。再进入“会话 → 项目任务”，在群聊或过程页打开同一调用的用量，核对总量与输入输出；按 Esc 收起。

开发验证需要本机已有 Xcode 与项目依赖。下列命令只运行隔离测试，不发送模型请求；测试进程应按项目规则限制为 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer python3 - <<'PY'
import os, signal, subprocess
p = subprocess.Popen(['swift', 'test', '--skip-build', '--filter',
    'MessageUsageTests|CallUsageAssociationTests|RelayTokenUsageTests|failedCallsStillRecordReportedUsage'],
    start_new_session=True)
try:
    raise SystemExit(p.wait(timeout=60))
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit(124)
PY
```

## 6. 参考

需求与完成记录分别见 [R77](../requirements.md)、[桌面端里程碑](../milestones/D-desktop-client.md) 和 [前端里程碑](../milestones/E-frontend-integration.md)。界面入口为 `platforms/desktop/Sources/Relay/RelayTokenUsageBadge.swift`，消息数据为 `platforms/desktop/Sources/RelayCore/Usage.swift`；未新增第三方依赖。

工作保留在已有 `desktop/scheduler-visuals` 分支，未提交、未推送；保留工作区其他任务的改动。
