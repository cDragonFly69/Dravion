# 原生任务轨迹接口报告

日期：2026-11-11。范围为 R38 任务轨迹在 R82 统一桌面壳中的原生读取适配，遵循 ADR-061。

## 1. 一句话结论

新桌面壳已能从原生宿主读取任务的完整轨迹、事件和真实员工交接。轨迹继续使用现有原生规则，已归档或已删除任务会明确报错；界面动效和最终安装由本轮主线统一验收。

## 2. 做完了什么

**保留同一份执行事实。** 新增只读命令 `run.trajectory`，先核对任务存在且未归档，再载入完整事件历史，并在异步读取结束后重新取得当前任务。任务在等待期间完成、更换员工、归档或删除时，响应使用当前状态或明确失败。

**直接复用原生轨迹。** 节点、泳道、连接、事件和图例取自 `RelayTrajectory`，跨员工交接取自 `RelayHandoffTrail`。普通文字、旧版换会话提示和同员工续接不会伪造跨员工交接；被移除员工仍保留实际交接所需的泳道。

**固定前端读取契约。** 返回值只包含 `runID`、`lanes`、`nodes`、`edges`、`handoffs`、`records`、`legend`。日期沿用 RelayJSON 的 ISO 字符串，空关联显式编码为 JSON null，不输出 `sourceEvent` 或整个任务状态。

命令本身不发布变更通知，读取也不改写持久化任务状态。首次完整历史填充仍可能触发宿主已有的缓存观察通知；本轮没有改变全局观察机制，也没有屏蔽其他真实状态变化。

## 3. 没做完什么

Web 轨迹显示、交接动画及安装包验收由主线同时集成，本报告不将原生测试当作界面或发布验证。这是本次任务分工，用户无需额外操作；本轮未修改 RelayCore、安装包或共享需求与阶段文档。

## 4. 证据

原生 Debug 构建通过，用时 18.71 秒。只出现现有 BotMarkData 的 `nonisolated(unsafe)` 编译警告，没有编译错误。构建命令、测试摘要、源码及样本摘要均保存在 [verification.json](assets/2026-11-11-native-trajectory/verification.json)。

2026-11-11 15:19:59（Asia/Shanghai）开始定向验证。`DesktopTrajectoryTests` 与 `AuthorityTests` 共 18 项测试、2 个 suite 通过，测试执行用时 0.505 秒，整个独立测试进程用时 3.668 秒，已设置 60 秒进程组硬超时。

本轮新增 9 个测试函数，其中两项分别运行两种参数，覆盖完整协议字段、650 条历史与稳定 ID、结构化交接、普通文字不伪造交接、读取期间状态变化、归档与删除、损坏与跨任务历史、显式 null，以及命令无直接变更通知。既有 9 项 authority 测试同时通过。

下列样本由测试实际调用原生命令生成。输入是临时目录中落盘的合成事件，固定纪元时间仅用于检查日期编码，没有读取真实聊天或调用模型。

- [输入事件](assets/2026-11-11-native-trajectory/trajectory-input-events.json)：原始用户要求、修改、回复、状态、追加要求和测试输出。
- [轨迹响应](assets/2026-11-11-native-trajectory/trajectory-response.json)：4 个节点、6 条可定位记录和 16 项图例，逐层检查全部字段。
- [交接响应](assets/2026-11-11-native-trajectory/trajectory-handoffs.json)：两次结构化交接，包含已移除员工及空任务关联，重复事件没有生成重复交接。

完整构建与测试日志位于 `apps/desktop-client/.build/trajectory-native/`，随构建目录清理；以上仓库内样本和结果不依赖该缓存目录。

## 6. 怎么自己复核

前置条件为 macOS 14 及以上、Xcode 和已解析的项目依赖。从仓库根目录运行已有脚本，它会构建原生测试，并对整个原生宿主测试进程施加 60 秒硬超时；完整套件包含本轮测试。

```sh
DRAVION_TRAJECTORY_EVIDENCE="$PWD/apps/desktop-client/.build/trajectory-native-recheck" \
  node apps/desktop-client/scripts/test-native-unit.mjs
```

本轮实际定向过滤条件为 `DesktopTrajectoryTests|AuthorityTests`，精确参数与执行结果见上面的 verification.json。复核样本会生成到单独的 recheck 目录，不覆盖本报告证据。

## 7. 参考

需求见 [R38 与 R82](../requirements.md)，平台适配决策见 [ADR-061](../decisions.md)。共享完成记录由主线统一追加到 [U 阶段](../milestones/U-universal-desktop.md)。

新增适配位于 [Trajectory.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Trajectory.swift)，命令登记位于 [Commands.swift](../../apps/desktop-client/native/Sources/DravionDesktopHost/Commands.swift)，独立测试位于 [DesktopTrajectoryTests.swift](../../apps/desktop-client/native/Tests/DesktopHostTests/DesktopTrajectoryTests.swift)。原生分类与历史分组没有另建实现。

保留分支 `desktop/scheduler-visuals` 和工作区既有修改，未创建分支或 worktree，未提交或推送。本轮临时宿主均已关闭并清理测试目录。
