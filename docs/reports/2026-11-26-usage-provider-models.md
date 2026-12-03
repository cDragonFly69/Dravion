# 用量统计的供应商名称与关联模型

日期：2026-11-26。范围：R29／R77／R82／R96，网络设置中的用量统计。

## 1. 当前结论

供应商名称解析和关联模型展示已完成，源码与隔离签名包验证通过。正式应用尚未更新：并行群聊任务持续修改共享源码，连续两次重打包均被一致性检查拒绝，原应用保持不变。

## 2. 做完了什么

供应商名称缺失时，原查询把内部 ID 直接作为名称，因而出现整行 UUID。现在优先使用调用时保存的名称；历史只有 ID 时，按同客户端、同连接和同供应商 ID 匹配只读目录，并注明“目录名称”。不会使用当前选中供应商替代历史归属，也不回写旧记录。

供应商汇总增加“调用模型”列，同一行显示关联模型及各自调用次数。点击模型同时筛选供应商与模型，只有请求名称时注明“请求”；超过三个模型可以展开，超过查询上限时显示总数量。名称、模型名可以换行，ID 留在悬停详情。

新调用在执行前保存供应商名称快照，后续目录改名不覆盖快照。读取名称期间取消调用不会启动执行器，名称查找也不增加真实模型请求。汇总继续使用原去重账本，Token、未知与零值、部分回执及筛选语义保持。

## 3. 范围与未完成项

没有历史身份或原目录已移除的记录仍显示“未知供应商”或“名称未记录”，不能可靠恢复已丢失的名称。目录名称表示按原 ID 查到的现有名称，不等于调用当天名称；同一原 ID 有冲突名称时不猜测。

正式安装未完成。验证期间其他任务正在修改共享工作区，曾出现群聊组件缺失导出、测试类型不匹配和变量重复声明；相关任务随后修复，完整类型检查已通过。但随后两次构建期间仍有其他任务改写文件，须待该任务结束再重新打包验收，当前无须改动账号或用户数据。本轮没有覆盖其他任务文件或放宽检查。

## 4. 证据

最终专项宿主 147 项与 UI 20 项通过，类型检查通过，用时分别 5.455、0.669 和 2.203 秒。测试验证历史快照优先、目录精确匹配、缺失与冲突名称、跨客户端拒绝匹配、多模型计数、组合筛选、取消保护及重启保留，见[最终专项验证](assets/2026-11-26-usage-provider-models/targeted-stable/verification.json)。之前因并行群聊修改失败的检查保留原回执。

最终开发窗口 8.790 秒通过真实宿主查询，按历史 ID 从隔离 CC Switch 目录解析名称，验证明暗主题、筛选、分页、代理草稿和重载。900px 窗口的内容宽度与滚动宽度均为 657px，390px 布局均为 377px，页面无横向溢出。见[窗口回执](assets/2026-11-26-usage-provider-models/development-final/result.json)、[查询与交互数据](assets/2026-11-26-usage-provider-models/development-final/request-usage.json)、[无页面异常](assets/2026-11-26-usage-provider-models/development-final/renderer-diagnostics.json)和[隔离进程清理](assets/2026-11-26-usage-provider-models/development-final/fixture-cleanup.json)。

以下截图来自隔离的真实 Electron 窗口，名称、模型和调用次数均为测试数据，不是用户账单，也不能证明供应商线上调用可用。

![深色供应商与关联模型](assets/2026-11-26-usage-provider-models/development-final/request-usage-providers.png)

![浅色供应商与关联模型](assets/2026-11-26-usage-provider-models/development-final/request-usage-providers-light.png)

整仓 `npm run verify` 在 33.204 秒通过，150 个文件通过、1 个跳过，1,973 项测试通过、1 项跳过，见[通过回执](assets/2026-11-26-usage-provider-models/repository-fixed/verification.json)。初次[整仓失败](assets/2026-11-26-usage-provider-models/repository/verification.json)、定位器层级错误的[窗口失败](assets/2026-11-26-usage-provider-models/development.json)及清理回执保留；没有放宽断言。

后续整仓检查在 34.411 秒通过，151 个文件通过、1 个跳过，1,980 项测试通过、1 项跳过，见[整仓复验](assets/2026-11-26-usage-provider-models/repository-final/verification.json)。首包用量页 13.845 秒、工作区 16.834 秒、输入区 22.596 秒、长任务 19.962 秒通过，分别见[用量](assets/2026-11-26-usage-provider-models/packaged-usage/result.json)、[工作区](assets/2026-11-26-usage-provider-models/packaged-workspace/result.json)、[输入区](assets/2026-11-26-usage-provider-models/packaged-composer-fixed/result.json)和[长任务](assets/2026-11-26-usage-provider-models/packaged-long-task/result.json)。输入区首次在目录异步完成前断言 DSH 名称失败，脚本增加明确等待，仍保留原名称断言。

首包 `20261126013856` 构建期间 4,320 项输入保持一致，但包后共享群聊代码变化，未将该包安装。变更观察见[记录](assets/2026-11-26-usage-provider-models/post-build-observed-changes.json)；[稳定性检查](assets/2026-11-26-usage-provider-models/source-stability.json)确认后续连续 60 秒源码未变化，再启动最终构建。没有为过门禁接受过时源码或静默覆盖其他任务。

第二次构建期间群聊代码再次变化，原生安装守卫之外的打包输入检查已将其[拒绝](assets/2026-11-26-usage-provider-models/package-final/rejected.json)，未安装。拒绝文件明确记录变化的三个文件，原前后摘要保留。

连续观察源码稳定 120 秒后尝试第三次构建，期间 workspace-bootstrap、smoke-electron 及群聊启动测试再次变化，[第三次候选同样被拒绝](assets/2026-11-26-usage-provider-models/package-stable/rejected.json)。本轮到此保留通过的功能证据，停止重复打包；[最终核验](assets/2026-11-26-usage-provider-models/final-verification.json)确认正式应用仍是 `20261126005352`，ASAR 与开始时一致，八个隔离测试目录均已移除、调试端口均关闭。没有声称新功能已安装。

三份过时或拒绝的候选副本已[清理](assets/2026-11-26-usage-provider-models/candidate-cleanup.json)，构建指纹、原始失败和通过回执继续保留在仓库内。最终截图与报告可直接查看，无须访问构建目录。

## 6. 用户怎么自己复核

安装新版后，打开“设置 > 网络 > 用量统计 > 供应商”，查看名称、调用模型和次数，点击其中一个模型核对双重筛选。悬停供应商名称可核对 ID 和名称来源。

源码验证需要 Node／npm 依赖、Python 3 与桌面编译环境。以下命令使用一次性数据目录，目标证据目录须尚不存在。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite request-usage --evidence-dir /tmp/dravion-provider-usage-recheck
```

## 7. 参考

实现复用既有供应商目录和调用身份，不新增依赖。保留已有分支和用户改动，没有提交或推送。

- [需求](../requirements.md#network-usage-20261125)、[阶段记录](../milestones/U-universal-desktop.md#usage-provider-models-20261126)、[来源登记](../source-provenance.md)。
- 查询及身份：`apps/desktop-client/host/workspace-request-usage.ts`、`workspace-usage.ts`、`workspace-runtime.ts`。
- 界面和协议：`apps/desktop-client/renderer/request-usage.tsx`、`request-usage.css`、`apps/desktop-client/shared/request-usage.ts`。
