# 额度悬浮卡确认稿落地

日期：2026-11-23。范围：R53／R65／R82／R89，U 阶段。

## 结论

用户确认的紧凑额度卡已落地并通过源码及实际窗口检查，已准备纳入统一包。当前正式安装版尚未包含这次调整。

## 做完了什么

额度按账号分组，每个窗口只占一行，显示周期、细条、剩余比例和重置时间。双账号三个窗口的实际浮卡为 320 × 275.5px，行高 27px，细条高 4px；长账号名省略，完整名称和重置时间可读取。

顶部可直接切换 Codex／Claude，切换时浮卡位置保持。Tab 可进入选择框与详情，Shift+Tab 返回，Esc 回到最初打开的轨道图标。底部“账号与用量”复用统一设置入口，切换服务不增加额度请求。

有效剩余额度不超过 10% 时使用确认稿中的橙色；0%、过期、失败和未绑定继续表达真实状态。没有加入新的抓取或轮询，也没有导入 21st.dev 源码。

## 验证边界

本轮由统一打包任务接手安装，本聊天不独立打包、替换应用。安装后的版本身份与包内验证由统一交付回执记录，不能把当前开发构建截图算成正式安装验收。用户新增的更新、会话入口、消息操作、权限配色及 WorkBuddy 接入另行实施。

macOS 原生选项菜单的方向键未由这套自动化证明：两次 Playwright 按键尝试未切换选项，失败证据保留。上游 issue 28860 记录相同限制并建议使用 selectOption；最终以该 API 验证双向切换，以真实 Tab／Shift+Tab／Esc 验证焦点路径。未为测试增加自定义按键行为。此处不需要用户操作，原生菜单逐键实机验证仍未完成。

## 证据

针对性测试 43 项通过，覆盖边界读数、到期状态、服务隔离、定位和焦点；桌面类型检查、UI／宿主构建均通过。整库 verify 为 1,795 项通过、10 项既有跳过，各命令使用 60 秒进程组硬上限。

相关回执为 [专项](assets/2026-11-23-provider-quota-approved/quota-tests-final.json)、[类型检查](assets/2026-11-23-provider-quota-approved/typecheck.json)、[构建](assets/2026-11-23-provider-quota-approved/build.json)和[整库检查](assets/2026-11-23-provider-quota-approved/verify.json)。架构库存首次过期的失败记录保留，刷新后整链通过。

最终实际 Electron 窗口完成 20 项检查，包含浅深色、窄窗、长名称、切换位置与请求、键盘焦点、过期、耗尽、未绑定及进程清理。使用隔离 synthetic 数据，authority=legacy、packaged=false、usedRealModel=false；证明原生壳内的组件交互，不证明真实账号服务或 Workspace 权威的端到端读取。

[窗口结果](assets/2026-11-23-provider-quota-approved/smoke-verified/result.json)、[几何与请求](assets/2026-11-23-provider-quota-approved/smoke-verified/provider-quota-checks.json)、[清理回执](assets/2026-11-23-provider-quota-approved/smoke-verified/fixture-cleanup.json)均持久保存。测试窗口、调试端口和隔离数据已清理。下图来自实际应用窗口，使用虚构账号和读数。

![深色紧凑额度卡](assets/2026-11-23-provider-quota-approved/smoke-verified/provider-quota-dark-codex.png)

前两次菜单自动化失败保留在 [首次](assets/2026-11-23-provider-quota-approved/smoke-final/failure-diagnostics.json)及[第二次](assets/2026-11-23-provider-quota-approved/smoke-native-select/failure-diagnostics.json)。方法说明见 [键盘边界](assets/2026-11-23-provider-quota-approved/native-select-limitation.json)。

## 自己复核

在本仓库已安装依赖、已有 Release 原生宿主时，可运行以下命令。GUI 使用隔离数据，无真实模型请求。

```sh
cd /Users/dragonfly/codeproject/Dravion
node node_modules/vitest/vitest.mjs run --config apps/desktop-client/renderer/account-quota.vitest.config.ts
npm run typecheck -w @dravion/desktop-client
DRAVION_NATIVE_HOST="$PWD/platforms/desktop/.build/out/Products/Release/DravionDesktopHost" DRAVION_SMOKE_OUTPUT="$PWD/apps/desktop-client/.build/quota-review" node apps/desktop-client/scripts/smoke-electron.mjs --provider-quota
```

## 参考

需求见[确认稿要求](../requirements.md#provider-quota-approved-20261123)，完整记录见 [U 阶段](../milestones/U-universal-desktop.md#provider-quota-approved-20261123)。实现位于 `apps/desktop-client/renderer/ProviderQuotaRail.tsx`、`ProviderQuotaReading.tsx` 和 `provider-quota-rail.css`；[产品增量](assets/2026-11-23-provider-quota-approved/implementation.patch)与[冻结交接](assets/2026-11-23-provider-quota-approved/handoff.json)可复核。

工作留在既有分支，保留其他任务的改动；没有提交或推送。
