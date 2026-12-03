# 工作流待处理入口验收

工作流列表现在显示「待处理」，复用现有 DutyWork 处理倡议与未知值班调用。没有新增页面、调度逻辑或第二套 initiative 操作。

实际入口是 MuseActivityRail 的「工作流」，经 showRoutines 打开 App 的 TriggersPage。该页面原来只挂自动化脚本；此次通过 DravionExtension 导出 DravionPendingWork，并挂在现有列表顶部。

挂接层读取同一宿主快照；断线保留记录并禁用操作；打开关联任务沿用 select 与 switchGroupTask。审批与未知结果确认继续由 DutyWork 原逻辑负责。

本次 UI 测试 33/33 通过，其中新增入口用例 7 项，进程 1.031 秒。类型检查通过，进程 1.808 秒；两次均有 60 秒进程组硬限。没有失败重跑。

证据包括 ui-tests-1.log.txt、ui-tests-1.json、typecheck.json、typecheck.log.txt 和 changes.patch.txt；manifest.json 记录源码与证据 SHA-256。类型检查成功没有输出，因此对应日志为空。

测试使用合成快照和宿主命令 mock，真实挂载 TriggersPage、DravionPendingWork 与 DutyWork。覆盖单次审批、未知调用明确确认、原任务跳转、能力缺失/fixture/断线禁用以及加载/错误状态。其他自动化子页面被隔离 mock；不代表 GUI 视觉、实际宿主执行或模型质量验收。

未启动构建、GUI 或网络调用。runtime/host 未改。本会话已停止源码修改，供主线程冻结和后续整链验收。
