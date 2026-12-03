# 额度悬浮卡精简

## 结论

额度悬浮卡已精简并合入源码，通过完整窗口验收；当前安装版尚未包含这次调整。

## 做完了什么

参考 Dragon API 桌面组件，账号名和套餐保留一行，每个额度窗口压成一行：周期、细进度条、剩余比例、简短重置时间。删除重复的已用比例、大号剩余数字及逐窗口的长说明，账号详情保持完整展示。

进度条与数字都表示剩余量。过期数据保留上次值并标注“上次读数”，不显示有效进度；读取失败仍有明确状态和完整原因提示。余额不生成百分比，未绑定账号保留说明，所有账号及窗口继续分别列出。长账号名单行省略，完整名称仍可通过提示和无障碍名称读取。

没有新增额度请求、刷新任务或配置状态。沿用原悬停宽限、键盘进入、Esc 返回焦点和设置深链。重置采用简短月日时分，不新增每分钟倒计时。

标准双账号、三个窗口的实际卡片高度由 502.17px 降到 256.5px，减少约 49%；每个额度行高 23px，进度条高 5px。浅深色、900×640 窗口和长账号名均没有横向溢出。

## 安装状态

上一批统一包构建期间，本轮仅在隔离副本实施；收到安装完成及冻结释放回执后，核对改前摘要并通过 apply_patch 合入五个精确文件。没有覆盖并行改动，也没有自行打包安装。

当前正式应用构建为 `20261123220807`，它不包含本轮额度卡精简。本轮源码已就绪，等待下一批统一打包；用户无需为代码交付补充操作。上一批安装事实见[安装回执](assets/2026-11-23-translation-toggle-state/installation.json)。

## 证据

合入后重新执行组件测试、类型检查、UI／Electron host 构建及实际 Electron 窗口验收，全部通过。窗口使用合成账号与隔离宿主，不代表真实账号在线请求或正式安装验证。

- [额度与账号页面 36 项回归](assets/2026-11-23-provider-quota-compact/quota-integrated.json)覆盖账号隔离、余额、未知、失败、过期、百分比语义、原生标签短写与既有键盘交互，60 秒进程组硬超时内完成。
- [类型检查](assets/2026-11-23-provider-quota-compact/typecheck-integrated.json)、[构建](assets/2026-11-23-provider-quota-compact/build-integrated.json)及[架构清单核验](assets/2026-11-23-provider-quota-compact/architecture-integrated.json)成功；构建保留既有大 chunk 提示。
- [窗口 18 项检查](assets/2026-11-23-provider-quota-compact/smoke/result.json)及[实际尺寸与请求记录](assets/2026-11-23-provider-quota-compact/smoke/provider-quota-checks.json)验证浅深色、窄窗、长名称、滚动、焦点、设置深链及无额外业务写入。没有页面异常或非预期接口错误。
- [本轮精确补丁](assets/2026-11-23-provider-quota-compact/implementation.patch)、[改前摘要](assets/2026-11-23-provider-quota-compact/baseline.json)、[冻结输入](assets/2026-11-23-provider-quota-compact/frozen-inputs.json)与[交接状态](assets/2026-11-23-provider-quota-compact/handoff.json)记录范围。

调整前后均为相同合成账号与三个窗口。左图取自先前设置整合验收，右图为本轮合入后的实际窗口；两次测量时间不同，重置时刻随夹具生成时间变化。

![额度卡调整前后](assets/2026-11-23-provider-quota-compact/comparison.png)

[浅色效果](assets/2026-11-23-provider-quota-compact/smoke/provider-quota-light-codex.png)、[过期读数](assets/2026-11-23-provider-quota-compact/smoke/provider-quota-stale.png)、[长账号名](assets/2026-11-23-provider-quota-compact/smoke/provider-quota-long-account.png)和[多账号滚动](assets/2026-11-23-provider-quota-compact/smoke/provider-quota-many-accounts.png)保留完整窗口截图。

早期隔离副本缺少根 TypeScript 配置、原生宿主的 Sparkle 与资源 bundle，补齐后组件测试和构建通过。并行窗口验收期间出现一次悬浮切换超时；等待另一批窗口关闭后原断言串行复验通过，没有修改交互或放宽检查。所有失败保留在 isolated 目录。[失败夹具清理](assets/2026-11-23-provider-quota-compact/isolated/failed-fixture-cleanup.json)、[前期进程与端口检查](assets/2026-11-23-provider-quota-compact/isolated/owned-process-cleanup.json)及[最终窗口清理](assets/2026-11-23-provider-quota-compact/smoke/fixture-cleanup.json)记录了退出、临时数据删除和端口状态。

## 自己复核

在本仓根目录且依赖已安装的环境执行以下命令。窗口检查需要先构建 UI／host，并提供本机原生宿主及其相邻资源；脚本自动使用隔离账号并清理测试进程，验证时应串行运行桌面窗口套件。

```sh
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/account-quota.vitest.config.ts
npm --workspace @dravion/desktop-client run typecheck
npm --workspace @dravion/desktop-client run build
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/out/Products/Release/DravionDesktopHost" node apps/desktop-client/scripts/smoke-electron.mjs --provider-quota
```

## 参考

本轮对应[需求细化](../requirements.md#provider-quota-compact-20261123)及 [U 阶段完成记录](../milestones/U-universal-desktop.md#provider-quota-compact-20261123)。布局来自已登记的 Dragon API QuotaStack，业务数据继续由 Dravion 原账号投影提供，详见[源码来源登记](../source-provenance.md)。
