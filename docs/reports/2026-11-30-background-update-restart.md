# OT 桌面端后台任务期间的自动更新重启报告

日期：2026-11-30

范围：OT 桌面端更新生命周期

结论：普通和组织策略自动更新都已改为等待本机任务空闲；当前候选包签名无效，桌面 App 尚未完成可启动验收。

## 1. 一句话结论

普通自动更新和组织策略自动重启都会在本机智能体或终端仍有活动时保留更新，等任务空闲后再安装；用户手动安装仍沿用原操作。当前候选包签名无效，修复后的桌面 App 尚未完成可启动验收。

## 2. 做完了什么

**自动安装等待任务空闲。** 更新仍可按计划检查和下载；安装前会检查本机智能体与终端任务，有活动时保留“已下载”状态，每 30 秒重试。手动安装沿用原操作。实现位于 `src/main/updater/lifecycle/automatic-update-install-deferral.ts` 和 `src/main/updater/lifecycle/updater-install-support.ts`。

**组织策略更新也等待任务结束。** 强制自动更新此前在等待两小时后仍可能重启，并且不检查终端。现在倒计时结束后会显示等待状态，每 30 秒检查智能体和本机终端活动，空闲后才安装。手动安装不走这条等待路径；更新提示已同步到全部 11 种语言目录。实现位于 `src/main/updater/lifecycle/team-update-restart.ts`、`src/main/updater/lifecycle/updater-required-restart.ts` 和更新卡状态提示。

**准备过候选构建。** `/Applications/Tavro.app` 当前版本与安装回执中的 `1.4.214-local.1796024419925.c276d0b22a8a` 相同，ASAR 指纹也吻合。旧版仍保存在 `.dravion/background-update-restart/previous-Tavro.app`；当前候选和安装副本的签名复核均失败，而且候选包尚不包含本轮补上的组织策略等待逻辑。

**保护重试安装。** 安装脚本现在会保留已有回滚包，并为重装产生新的副本路径；如果旧安装签名无效，会明确记录为未验证副本。两个本地安全测试通过，但候选包签名无效时脚本仍会在替换前停止。

## 3. 没做完什么

**可启动的签名安装尚未验收。** 本轮对候选包和 `/Applications/Tavro.app` 执行深度严格签名校验均报 `invalid signature (code or signature have been modified)`，同时本机代码签名身份查询为 `0 valid identities found`。请先恢复固定 Apple Development 证书及其私钥到本机钥匙串；之后才能重新打包、安装并复验签名。

**完整类型检查和变更门禁未通过。** 本轮定向测试、格式和 lint 检查通过。Node 类型检查错误来自工作区其他缺失插件、Tavro／Orca 类型和既有测试；Web 类型检查因缺少 `@tavro/process-host` 无法启动。最终增量门禁选择 83,732 个路径、运行 54 项检查；多项全仓检查失败，关联测试运行 666 秒后被中止。门禁确认本轮文案与英文目录一致，但 3 个未引用目录键和过期的受保护文案清单仍令本地化检查失败。

**可启动签名包尚未验收。** 固定代码签名身份的证书与私钥当前不可用，候选包和 `/Applications/Tavro.app` 的严格签名校验均报告签名已修改。本轮没有运行安装替换或启动 App；恢复固定身份后仍需重建、签名、安装并验证。

## 4. 证据

### 测试

本轮使用仓库内 Node 24 直接运行 Vitest，16 个文件、48 项测试通过；覆盖普通自动更新、组织策略延迟重启、活动期间等待超过两小时、任务空闲后重试，以及用户手动安装豁免。18 个源码和语言目录文件格式检查通过，7 个 TypeScript 文件 lint 通过。Node 类型检查受工作区既有错误阻断，Web 类型检查缺少 `@tavro/process-host` 未能启动；详见[本轮复核记录](assets/2026-11-30-background-update-restart/current-verification.txt)。最终增量门禁选择 83,732 个路径，多个全仓检查失败且关联测试运行 666 秒后中止；结果见[门禁记录](assets/2026-11-30-background-update-restart/changed-gate-final.txt)。

```sh
export PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PATH"
PYTHONDONTWRITEBYTECODE=1 python3 docs/reports/assets/2026-11-30-background-update-restart/test_install.py
./node_modules/.bin/vitest run src/main/updater/lifecycle/team-update-restart.test.ts src/main/updater/lifecycle/updater-automatic-install-activity.test.ts --maxWorkers=2
./node_modules/.bin/oxlint src/main/updater/lifecycle/team-update-restart.ts src/main/updater/lifecycle/team-update-restart.test.ts src/main/updater/lifecycle/updater-install-support.ts src/main/updater/lifecycle/updater-required-restart.ts src/main/updater/lifecycle/updater-automatic-install-activity.test.ts src/shared/updater/update-status-types.ts src/renderer/src/components/maintenance/update-card/RequiredUpdateRestartContent.tsx
```

### 构建

已安装版本 `1.4.214-local.1796024419925.c276d0b22a8a` 的 ASAR SHA-256 仍与回执相同。早先安装回执记录了深度签名校验通过；本轮对当前安装副本和构建候选包的同项校验均失败，该结果覆盖早先的签名结论。候选包还早于组织策略等待修复，必须重新构建。旧版 `1.4.214-local.1796018899309.c276d0b22a8a` 保留作回滚。[安装回执](assets/2026-11-30-background-update-restart/install-result.json) · [候选包校验](assets/2026-11-30-background-update-restart/candidate-verification.json) · [安装记录](assets/2026-11-30-background-update-restart/packaging-status.txt) · [本轮复核](assets/2026-11-30-background-update-restart/current-verification.txt)

### 截图

用户提供的截图显示重启后的任务恢复提示和两个已恢复的 Bot，能证明当时出现过重启，但不能单独判定触发来源或证明本次修复效果。

![用户提供的重启后任务恢复提示](assets/2026-11-30-background-update-restart/restart-recovery-user.png)

## 6. 怎么自己复核

需要固定的 Apple Development 签名证书及私钥、完整工作区依赖和仓库内 Node 24.22.3。下面的命令复核回归测试、构建签名并通过安全替换脚本安装候选包。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/node/bin:$PATH"
PYTHONDONTWRITEBYTECODE=1 python3 docs/reports/assets/2026-11-30-background-update-restart/test_install.py
./node_modules/.bin/vitest run src/main/updater/lifecycle/team-update-restart.test.ts src/main/updater/lifecycle/updater-automatic-install-activity.test.ts --maxWorkers=2
./node_modules/.bin/oxlint src/main/updater/lifecycle/team-update-restart.ts src/main/updater/lifecycle/team-update-restart.test.ts src/main/updater/lifecycle/updater-install-support.ts src/main/updater/lifecycle/updater-required-restart.ts src/main/updater/lifecycle/updater-automatic-install-activity.test.ts src/shared/updater/update-status-types.ts src/renderer/src/components/maintenance/update-card/RequiredUpdateRestartContent.tsx
node config/scripts/desktop-distribution/macos/build-mac-local.mjs dir --arm64 --publish never
/usr/bin/codesign --verify --deep --strict dist/mac-arm64/Tavro.app
python3 docs/reports/assets/2026-11-30-background-update-restart/install.py
/usr/bin/codesign --verify --deep --strict /Applications/Tavro.app
```

## 7. 参考

以下文档保留需求、阶段完成记录和本轮复核证据。

- 阶段文档和完整记录：[OT 桌面阶段](../milestones/OT-desktop.md#background-update-waits-for-work-20261130)
- 需求编号：[R97 后台任务期间不因自动更新重启](../requirements.md#r97-background-update-waits-for-work-20261130)
- 源码位置：`src/main/updater/lifecycle/automatic-update-install-deferral.ts`、`src/main/updater/lifecycle/updater-install-support.ts`、`src/main/updater/lifecycle/team-update-restart.ts`
- 安装、签名及测试证据：`docs/reports/assets/2026-11-30-background-update-restart/`
