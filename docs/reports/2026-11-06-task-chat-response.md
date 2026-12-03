# 任务群消息响应修复报告

日期：2026-11-06。范围：R20、R29、R37，已有项目任务的群聊发送、回复和分工调整。

## 1. 当前结论

任务群消息无响应的修复已经完成，并包含在当前安装运行的新版中。发送后会安排员工回复，收件、排队、处理结果和失败原因都有明确反馈；旧构建和本轮遗留暂存包已清理。

## 2. 做完了什么

原来的发送动作只把消息追加为“下次执行时的要求”。总调度完成规划后通常没有下一次执行，所以会留下消息气泡，却没有任何响应。本轮把任务群接到已有员工消息宿主，使用独立讨论会话，绑定原任务和原项目。

**消息有明确反馈。** 默认发给负责人，也可以用成员菜单或精确的 @ 指定员工。消息和收件回执一起持久化，发送失败保留草稿。同一任务群按持久化消息序号依次处理，模型时段、连接占用和上条消息未结束都有具体原因。

**分工调整有实际结果。** 员工可以提出改派待办、增加工作或补充执行要求；宿主调用已有调度器，逐项显示真实结果。正在执行、已经完成或负责人已变化的子任务拒绝改派，不创建重复任务。调整调用中断时保留未确认状态，不猜测重放。

**提问和失败不会消失。** 结构化澄清问题显示背景、问题及选项，等待用户在群中回复，不覆盖原执行任务的问题卡。明确的业务失败保留失败状态和可见原因。顶部状态条与右侧成员卡共用消息状态来源；消息下方保留复制按钮，并沿用只在底部跟随滚动的规则。

## 3. 验证边界

本轮没有使用真实模型账户发送测试任务。模型回答和改派流程由可控执行器驱动，实际调度器、数据库、会话与权限规则参与验证；图片中的员工回复明确标为界面夹具。真实供应商的回答质量不在本轮证明范围内，无需用户额外操作才能使用修复。

旧版已经发出但没有安排回复的历史消息不会自动重放。升级后需要继续讨论时，请在原任务群重新发送一次要求；历史消息仍保留。

## 4. 证据

新增回归覆盖 13 项核心用例和 1 项消息展示用例，全部通过。安装前因工作区有并行更新，重新编译并跑完全量原生检查：桥接 14 项、界面 47 项通过，核心报告 385 项，其中 383 项通过、2 项按既有条件跳过。项目校验的 28 个测试文件、231 项测试通过。

命令、时间、逐项用例、现场操作记录和证据限制见 [验证记录](assets/2026-11-06-task-chat-response/validation.md)，构建版本、签名及源码指纹见 [交付清单](assets/2026-11-06-task-chat-response/manifest.json)。

当前 `/Applications/Dravion.app` 为 1.1.0，构建 `20261106162919`，严格签名通过。安装由同一工作区的并行重新安装流程完成；本轮独立核对了构建号、主程序 SHA-256、消息修复标记、源码快照和实际窗口，没有用较早的暂存包覆盖它。当前已有真实任务继续运行，核验没有发送测试消息或再次重启它。

并行流程清理旧发布包和编译产物约 8.52 GB，记录见 [安装清理报告](2026-11-06-desktop-reinstall-cleanup.md)。本轮另外删除了旧的隐藏安装暂存包，释放 248,954,880 字节（约 249 MB）。永久截图、验证摘要和源码保持保留。

清理后，正在执行的另一个开发任务重新生成了约 1.4 GB 的当前编译目录。本轮保留这份新缓存，避免干扰该任务；旧发布包目录和本轮安装暂存包均已不存在。

下面两张图片来自同一组隔离数据的原生离屏渲染，证明消息、回执、处理结果、输入区和浅深色可读性，不代表真实模型调用。现场另外点击验证了发送成功后的草稿清空，以及能力校验失败时错误可见、草稿保留；现场记录保存在验证记录中。

![浅色任务群消息与回执](assets/2026-11-06-task-chat-response/light-task-chat.png)

![深色任务群消息与回执](assets/2026-11-06-task-chat-response/dark-task-chat.png)

## 5. 怎么自己复核

在本机已有完整 Xcode 和项目依赖的环境运行以下命令。编译与测试分开，测试进程组的硬超时是 60 秒。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer swift build --build-tests
python3 - <<'PY'
import os, signal, subprocess
env = dict(os.environ, DEVELOPER_DIR='/Applications/Xcode.app/Contents/Developer')
p = subprocess.Popen(['swift', 'test', '--skip-build', '--no-parallel', '--filter', 'TaskChat'], env=env, start_new_session=True)
try:
    code = p.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(p.pid, signal.SIGKILL)
    p.wait()
    raise SystemExit('Tests exceeded 60 seconds')
raise SystemExit(code)
PY
```

界面复核时，打开原项目任务的“群聊”，发送给负责人。模型可用时会开始回复；不可用时会展示具体排队原因。需要调整分工时，处理结果会逐项说明成功或未执行原因；原任务中的待办和成员随实际结果更新。

## 6. 参考

核心实现位于 `platforms/desktop/Sources/RelayCore/Workforce/TaskChat.swift`，复用 `WorkforceHost.swift` 和 `Scheduler.swift`；界面位于 `RelayTeamView.swift`、`RelayTeamReport.swift`。没有新增第三方依赖。

阶段记录见 [E 数字员工](../milestones/E-digital-workforce.md) 和 [E 前端](../milestones/E-frontend-integration.md) 的“2026-11-06 任务群消息响应”记录，来源见 [源码来源登记](../source-provenance.md)。本轮保留工作区其他会话的既有改动，未提交、未推送。
