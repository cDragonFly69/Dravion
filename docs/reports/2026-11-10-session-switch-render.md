# 工程师会话切换显示修复报告

日期：2026-11-10。范围：R63、R65、R66 的既有会话交互。

## 1. 一句话结论

切换工程师后聊天内容可以立即显示，不再需要滚一下鼠标才能出现；正式 App 已更新并完成实际切换验证。

## 2. 做完了什么

**切换后直接显示。** 原来的消息列表在长短消息混排时，可能用尚未测量的高度计算底部位置，把视口放到空白区域。现在进入会话时先实际布局最近 20 条消息，较早历史继续按需加载；在本次打开期间新增的回复加入已布局部分，保持已有消息控件的身份。修改位于 [私聊消息视图](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchPeople.swift)。

**原有聊天操作保留。** 切换往返后草稿恢复，新增回复和同一回复持续变高时继续跟随底部；用户上翻历史后，后台输出不抢走阅读位置。继续复用原有消息、执行过程和滚动组件。

**已更新正式应用。** 安装到 `/Applications/Dravion.app` 后，用正式会话实际切换 DeepSeek、Codex、WorkBuddy，再回到 Codex，消息均直接显示，未操作消息滚轮。没有发送真实模型请求，正式聊天正文和截图未写入报告证据。

## 3. 验证范围与限制

本轮修复已完成。实测系统为 macOS 27.2、Xcode 27.2；本机没有 macOS 14、15 的运行环境，因此未声明这些系统的实机结果。原生测试按本次影响范围执行，没有重跑原生全量。

安装前后 158 条消息和 44 项委派的完整内容摘要一致，29 项任务的数量和状态保持。连接、路由、项目等八组登记字段摘要一致；员工设置差异已通过仅排列星期集合还原原摘要，证明只是顺序变化。任务快照和模型时段的整体摘要仍不同，安装前只有整体摘要，无法证明每个字段完全一致；没有为消除差异改写设置，详见 [数据核对](assets/2026-11-10-session-switch-render/data-comparison.json) 与 [星期顺序核对](assets/2026-11-10-session-switch-render/weekday-order-check.json)。

## 4. 证据

自动回归使用生产消息组件和真实原生滚动视图。旧布局在八次切换中的四次长会话检查失败；修复后同时覆盖浅深色、空会话、短会话、长短消息混排、追加与流式增长、历史阅读位置。测试不会先滚动或强制布局来让切换检查通过。

| 验证 | 实际结果 | 永久记录 |
| --- | --- | --- |
| 原缺陷回归 | 旧布局可复现，退出 1 | [修复前原文](assets/2026-11-10-session-switch-render/regression-before.txt) |
| 六组原生定向测试 | 24 项通过，进程耗时 7.001 秒，硬限 60 秒 | [结果](assets/2026-11-10-session-switch-render/targeted-result.json)、[完整用例](assets/2026-11-10-session-switch-render/targeted-results.txt) |
| 仓库 verify | 边界、许可、类型检查及 29 文件／242 项测试通过，17.459 秒 | [结果](assets/2026-11-10-session-switch-render/repository-result.json)、[原文](assets/2026-11-10-session-switch-render/repository-results.txt) |
| Release 构建 | 退出 0，210.744 秒；669 个登记输入在构建及交付检查时均未变化 | [构建结果](assets/2026-11-10-session-switch-render/build-result.json)、[交付核对](assets/2026-11-10-session-switch-render/delivery-input-check.json) |
| 实际窗口操作 | 两种外观均完成员工往返、空会话切回长会话及草稿恢复 | [操作记录](assets/2026-11-10-session-switch-render/ui-checks.json)、[正式安装记录](assets/2026-11-10-session-switch-render/installed-ui-checks.json) |

正式版本为 1.1.0，构建号 `20261110095658`，深度严格验签通过。安装与发行主程序 SHA-256 均为 `220b5a61a6afaab371e00f62e35d10493c8dee06857b1014e19066c6867a27e9`，见 [安装记录](assets/2026-11-10-session-switch-render/installation.json)。

以下是发行包派生的隔离验收应用原生窗口截图，使用明确标注的合成消息；验收副本与发行包的主程序机器码节摘要一致。截图展示最终可见内容，切换是否无需滚动由上述操作记录和回归测试共同证明。

浅色窗口为 1240×820 点，从空会话切回长会话后末尾消息直接可见。

![浅色空会话切回长会话](assets/2026-11-10-session-switch-render/release-light-empty-to-long.png)

深色窗口为 1020×700 点，完成同样的切换检查。

![深色空会话切回长会话](assets/2026-11-10-session-switch-render/release-dark-empty-to-long.png)

完整验证过程见 [验证记录](assets/2026-11-10-session-switch-render/validation.md)。隔离验收进程全部退出，正式 App 保持运行，未启动调试浏览器，见 [清理记录](assets/2026-11-10-session-switch-render/qa-cleanup.json)。完整编译日志留在 `platforms/desktop/.build/session-switch-build.log` 和 `platforms/desktop/.build/session-switch-bundle.log`，随构建目录清理；关键结果已保存到本报告证据目录。

## 5. 怎么自己复核

打开正式 App 的工作台，选择有长消息的工程师，切换到短会话或空会话，再切回来。无需触碰消息区滚轮，应直接看到聊天末尾；在输入框留下未发送草稿，切换往返后草稿仍在。

代码验证需要本机 Xcode、Swift、Python 3 及仓库已有依赖；构建与测试应串行执行。以下命令先构建，再对同一组回归测试施加 60 秒进程组硬限制。

```sh
cd /Users/dragonfly/codeproject/Dravion/platforms/desktop
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
python3 - <<'PY'
import os
import signal
import subprocess

subprocess.run(["swift", "build", "--build-tests"], check=True)
filter_name = "RelayConversationSwitchTests|RelayFollowBottomTests|RelaySessionNavigationTests|RelayNavigationHistoryTests|RelayMessageDocumentTests|RelayInputHistoryKeysTests"
process = subprocess.Popen(
    ["swift", "test", "--skip-build", "--filter", filter_name],
    start_new_session=True,
)
try:
    result = process.wait(timeout=60)
except subprocess.TimeoutExpired:
    os.killpg(process.pid, signal.SIGKILL)
    process.wait()
    raise SystemExit("测试超过 60 秒，已停止整个测试进程组。")
raise SystemExit(result)
PY
```

## 6. 参考

需求、阶段和源码共同记录本次修复，没有新增架构决策或第三方依赖。

- [需求追踪](../requirements.md)、[桌面阶段完成记录](../milestones/D-desktop-client.md)、[前端阶段完成记录](../milestones/E-frontend-integration.md)。
- [消息布局](../../platforms/desktop/Sources/Relay/WorkforceUI/WorkbenchPeople.swift)、[原生回归测试](../../platforms/desktop/Tests/RelaySessionTests/RelayConversationSwitchTests.swift)。
- [合成消息夹具](../../platforms/desktop/Smoke/RelayUIFixture.swift)、[夹具命令入口](../../platforms/desktop/Smoke/RelaySmoke.swift)、[来源登记](../source-provenance.md)。

保留 `desktop/scheduler-visuals` 分支及其他已有改动；本轮未提交、推送或新建工作树。
