# 思考状态条恢复与聊天修复安装报告

日期：2026-11-25。范围：R29／R53／R67／R78／R82／R88／R96，续接“桌面聊天交互与模型设置”。

## 1. 一句话结论

已恢复原来的粗蓝色思考状态条，并完成新版安装。实际窗口中的 Codex 额度只显示一个账号；此前未安装的聊天、上下文和文件差异补丁也已生效。原有业务数据核对一致。

## 2. 做完了什么

**恢复原样式。** 思考等级卡恢复为 24px 蓝色胶囊轨道、28px 白色圆形滑块，上方居中显示等级、模型和供应商。撤销细轨道、额外标题和底部分行布局；继续使用同一个模型设置入口，保留拖动松手保存、键盘调节、恢复默认和下一次调用生效的规则。

**同一账号显示一次。** 本机只存在一个订阅账户，默认 Codex 登录与独立订阅目录的身份指纹均与它一致。旧安装版没有后续身份关联补丁，所以把订阅账户与原生监控项显示成两项。本轮交付已有的身份合并实现，正式应用现只显示一个脱敏邮箱和 Plus 套餐；没有删除账号或改写登录凭据。

**完成上一条聊天的交付。** 已安装工具摘要数量与失败计数、消息定位留白、每轮文件变更卡、代码行号和增删高亮、实时上下文以及悬浮 Token 明细。实际历史聊天已显示 23 个文件的变更卡；隔离窗口验证了右侧快照差异、浅深色、窄窗和历史重载。

上条聊天因用量上限中断；之后的候选包已经验收但未安装，正式版本仍是早上的构建。本轮按现有安装器完成替换、重启和数据核验。

## 4. 证据

测试覆盖控件保存、额度身份边界和聊天呈现。各集合存在重叠，不累计成独立测试总数。

| 检查 | 结果与证据 |
| --- | --- |
| 模型与等级 | 122 项通过；[回执](assets/2026-11-25-effort-account-restore/model-tests.json) |
| 额度界面 | 44 项通过；[回执](assets/2026-11-25-effort-account-restore/quota-tests.json) |
| 文件与工具摘要 | 66 项通过；[回执](assets/2026-11-25-effort-account-restore/chat-tests.json) |
| 类型与整仓 | 类型检查通过；整仓 1,892 项通过、10 项既有跳过，34.369 秒；[类型](assets/2026-11-25-effort-account-restore/typecheck.json)、[整仓](assets/2026-11-25-effort-account-restore/repository-verify.json) |
| 最终包窗口 | 模型、额度、文件变更、工作区、长任务、输出时间线六组通过；[综合回执](assets/2026-11-25-effort-account-restore/packaged-window-summary.json) |
| 真实身份与界面 | 仅一个订阅账户，两处登录身份一致；正常启动的正式窗口中只显示一个账号；[脱敏身份核对](assets/2026-11-25-effort-account-restore/account-identity-check.json)、[实际窗口观察](assets/2026-11-25-effort-account-restore/installed-ui-observation.json) |

macOS arm64 正式安装版本为 `0.1.0 / 20261125143555`。4,246 个输入在构建前后保持一致，严格深度签名通过，安装版归档和原生宿主摘要匹配候选包。[构建](assets/2026-11-25-effort-account-restore/package/build.json) · [安装](assets/2026-11-25-effort-account-restore/installation.json) · [独立复核](assets/2026-11-25-effort-account-restore/installed-proof.json)

安装时 382 条消息、171 项分工记录数量及消息、配置、知识库和附件摘要全部保持一致。最初预检发现一项正在运行的质量检查调用，待它自然结束后才安装；没有取消或重新发送。旧应用保留在安装回执中的废纸篓备份位置，未清空。[初次运行状态](assets/2026-11-25-effort-account-restore/installation-active-check.json) · [可安装预检](assets/2026-11-25-effort-account-restore/installation-preflight.json)

下图来自最终签名包的实际 Electron 窗口，数据为隔离夹具。正式账号的界面另以原生辅助功能树和截图目视核对，结果记录在上面的实际窗口观察中；这些验证未发送真实模型请求。真实账号的五小时窗口仍标记“上次读数”，不把过期数字当作新读数。

![恢复后的浅色粗滑条](assets/2026-11-25-effort-account-restore/composer/model-settings-light-popover.png)

![恢复后的深色粗滑条](assets/2026-11-25-effort-account-restore/composer/model-settings-dark-popover.png)

![文件变更卡与右侧差异视图](assets/2026-11-25-effort-account-restore/turn-changes/changes-dark.png)

![同一夹具账号只显示一项](assets/2026-11-25-effort-account-restore/quota/provider-quota-same-account.png)

本轮差异保留在[源码变更](assets/2026-11-25-effort-account-restore/task-changes.diff)与[审查摘要](assets/2026-11-25-effort-account-restore/source-change-review.json)。所有测试窗口与临时目录已关闭清理；正式应用正常运行，不带调试参数。长日志位于 `.build/effort-account-restore/`，随构建目录清理，关键回执和截图已存入仓库。

## 6. 怎么自己复核

打开已安装的 Dravion，在输入框点模型设置，可看到原来的粗滑条；将鼠标移到左下角 Codex 图标，额度浮层应只显示一个账号。点击聊天中的文件变更卡可打开右侧代码差异。

已安装仓库依赖的 macOS 环境可运行以下自动验证。窗口验收会启动隔离数据和测试进程，并在结束后清理。

```sh
cd /Users/dragonfly/codeproject/Dravion
npx vitest run --config apps/desktop-client/renderer/model-access.vitest.config.ts
npx vitest run --config apps/desktop-client/renderer/account-quota.vitest.config.ts
npm run verify
DRAVION_WORKSPACE_FIXTURE=1 \
DRAVION_SMOKE_BINARY=/Applications/Dravion.app/Contents/MacOS/Dravion \
DRAVION_SMOKE_OUTPUT=/private/tmp/dravion-restored-effort-review \
node apps/desktop-client/scripts/smoke-electron.mjs --composer-controls
```

## 7. 参考

需求与完成记录已同步，旧细轨道候选标记为撤销，保留历史证据。

- [需求](../requirements.md#model-settings-single-entry-20261125)、[U 阶段完成记录](../milestones/U-universal-desktop.md#effort-account-restore-20261125)。
- [上一轮聊天与额度补丁](2026-11-25-desktop-session-followup.md)、[已撤销的细轨道候选](2026-11-25-effort-bar-refinement.md)。
- 控件为 `apps/desktop-client/renderer/ComposerModelControls.tsx`、`SourceModelMenu.tsx` 与 `composer-model-controls.css`；身份合并复用 `apps/desktop-client/shared/account-usage.ts` 与原生 `RelayDesktopQuotaServices`。

保留共享工作区的已有改动，未提交或推送。
