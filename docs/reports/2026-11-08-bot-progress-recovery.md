# Bot 进度文字与重连后回答丢失修复

日期：2026-11-08。范围：R57 的失败呈现与 R68 的真实进度。

## 1. 结论

截图显示的是内部工具结果，不能代表整轮回答完成。本次模型后来确实生成了完整回答，但客户端把中途的重连提示保留成最终错误，导致 Bot 没有显示答案。这两个问题已修复并安装到本机，原回答也已单独找回。

## 2. 修复内容

进度栏现在把资料查找、命令完成和连接重试转成短句。工具步骤结束会提示“继续整理回答”，不把单步完成描述成整轮成功；工具失败与中断也有明确文字。原始事件继续交给图片处理和执行器，格式化不会改变调用状态。

Codex 命令行的流错误单独保留为诊断。只有明确收到 `turn.completed` 才解除此前的流诊断；`turn.failed`、用量校验错误、非零退出码，以及没有完整结果的调用仍然失败。原始重连提示会进入状态事件，没有增加重试模型调用。

原来的架构图回答保存到了用户本机应用数据目录的 `recovered-replies/2026-11-08-bot-architecture.md`。没有重发消息或改写历史失败记录，也没有重新执行答案里的记忆或工具指令。恢复文件属于个人数据，不进入仓库证据。

## 3. 验证边界

本轮使用本地协议模拟器验证重连与完成语义，没有向真实模型发出请求，因此不声称验证了账号并发额度或线上服务稳定性。历史失败卡保留；可以直接查看已找回的回答，无需为取回内容重新消耗 token。

只读诊断确认模型在北京时间 19:01:44 写出完整答案，Bot 在 19:01:47 记录了包含 `Reconnecting... 1/5` 和 `Concurrency limit exceeded` 的失败。原调用的完整标准输出与退出码没有保存，本轮不补造这些证据；流诊断被永久当作失败的问题已由代码和隔离复现确认。

## 4. 证据

针对性回归 63 项通过，涵盖重连成功、重连耗尽、缺少完成事件、异常退出、用量校验、Bot 合批以及图片结果。完整原生回归分组执行，每组进程树硬上限 60 秒；登记 596 项，594 项通过，2 项按既有条件跳过。仓库 `npm run verify` 的边界、许可、类型检查及 231 项测试通过。

永久的验证摘要与源码校验和保存在同名 [证据目录](assets/2026-11-08-bot-progress-recovery/validation.json)。原始长日志位于 `/tmp/dravion-bot-progress-*.log`，会随临时目录清理；可复核结论已摘入永久摘要，不复制个人会话或数据库。

发行包 1.1.0／构建 `20261108192020` 已在 19:25 安装到 `/Applications/Dravion.app` 并重新打开。安装前确认没有正在执行或排队的调用，使用正常退出；安装前后的消息、assignment 与任务数量分别保持 140、36、29。`codesign --verify --deep --strict` 退出 0，发行包与安装程序的 SHA-256 一致：`899dfbc1f80e2d2f271334d4f83a4d70ef8147ff34097c804fdedefe97dc4af0`。具体记录见 [交付证据](assets/2026-11-08-bot-progress-recovery/delivery.json)。

浅深色截图使用生产进度文字组件和真实格式化函数，以隔离协议样例离屏渲染。它们证明文案、排版与外观，不冒充真实模型运行或鼠标操作验收。

![浅色进度文字](assets/2026-11-08-bot-progress-recovery/light-bot-progress.png)

![深色进度文字](assets/2026-11-08-bot-progress-recovery/dark-bot-progress.png)

## 5. 自己复核

本机需要 Xcode、SwiftPM 与已安装的仓库 npm 依赖。在仓库根目录运行以下脚本，会构建原生测试、逐组执行全部测试，再运行仓库检查。所有协议测试使用临时目录和本地模拟程序。

```sh
python3 docs/reports/assets/2026-11-08-bot-progress-recovery/reproduce.py
```

界面复核使用签名包、`RelaySmoke ui-fixture` 生成的隔离数据，以及 `RELAY_RENDER_BOT_PROGRESS=1` 和 `--ui-test --render-fixture`。不得将测试数据路径指向日常应用数据。

## 6. 参考

本轮延续 P 阶段的失败呈现和进度规则，没有变更调度架构、员工模型或执行权限。阶段记录见 [P 完成记录](../milestones/P-personal-butler.md)。

执行结果修复位于 `platforms/desktop/Sources/RelayCore/Providers.swift`。进度投影位于 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceProgress.swift`，由同目录 `WorkforceHost.swift` 使用；原始事件仍按既有流程处理。

界面复用组件位于 `platforms/desktop/Sources/Relay/RelayAssistantView.swift`，离屏入口位于 `platforms/desktop/Sources/Relay/RelayFixtureRenderer.swift`。回归位于 `platforms/desktop/Tests/RelayCoreTests/CodexCLITests.swift` 与 `platforms/desktop/Tests/RelayCoreTests/WorkforceProgressTests.swift`。

官方事件类型参考为 OpenAI Codex 的 non-interactive mode 文档：https://developers.openai.com/codex/noninteractive/ 。官方页面区分条目、轮次和错误事件；本次恢复行为的直接证据来自本机会话终态和隔离测试，未把文档类型列表当作本次调用的退出码证据。

保留 `desktop/scheduler-visuals` 分支与原有改动，未提交、未推送。没有启动调试浏览器。
