# Claude 官方登录自动同步与模型错误修复

日期：2026-11-23。范围：R06／R19／R29／R67／R82／R88／R96。

## 1. 一句话结论

修复已安装到本机。你在官方 Claude Code 完成登录后，已接入的本机账号会在空闲时约每 30 秒自动同步；当前账号已启用，等待你完成登录。模型刷新和重复错误显示也已修复。

## 2. 做完了什么

**自动同步官方登录。** 原逻辑只在打开模型菜单时检查，还会跳过曾经登录的账号。现在沿用原官方 CLI 检测，在工作区后台更新登录、退出和重新登录的状态，界面随事件自动刷新。慢检测不会阻塞快照，关闭应用会取消并等待检测结束。

**使用已选的官方来源。** 已通过现有界面恢复账号 04512。“Claude · 总调度”原本就绑定这个账号并使用 `opus`，员工配置保持原值。同步复用本机官方登录目录，手动暂停、身份变化、占用和独立账号隔离继续有效。

**修正模型入口与重复错误。** Claude 菜单展开和手动刷新都会读取当前连接的模型设置。失败回执与相同的过程错误合并显示，兼容旧记录的错误前缀和截断；不同认证提示、原文和失败状态继续保留。

## 3. 没做完什么

真实账号授权由你稍后完成，本轮没有代你登录或发送真实模型请求。以官方 Claude Code 完成登录及其检测结果为准；单独登录网站不会写入 CLI 的登录状态。登录后保持 Dravion 运行即可等待同步。

本轮不认定旧截图中的精确模型 ID 已获得使用权限，也不提高 CA4 的双真实账号验收等级。若你更换的是另一身份，原有身份变化暂停规则仍会要求明确恢复。

## 4. 证据

后台、界面和整仓检查均已通过。浏览器操作使用从最终签名包提取的界面、同一冻结源码宿主及离线 CLI；它证明自动更新链路，不代表真实账号已经登录。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 修复前回归 | 后台 3 项失败，界面 2 项失败 | [后台复现](assets/2026-11-23-claude-model-source/backend-before.json)、[界面复现](assets/2026-11-23-claude-model-source/ui-before.json) |
| 后台专项 | 6 个文件、204 项通过，9.511 秒 | [测试回执](assets/2026-11-23-claude-model-source/backend-delivery.json) |
| 模型界面 | 4 个文件、97 项通过，1.458 秒 | [界面回执](assets/2026-11-23-claude-model-source/ui-final.json) |
| 整仓检查 | 1,663 项通过、10 项既有跳过，27.153 秒；边界、许可、架构和类型检查通过 | [整仓回执](assets/2026-11-23-claude-model-source/repository-delivery.json) |
| 桌面类型检查 | 退出 0，2.258 秒 | [类型检查](assets/2026-11-23-claude-model-source/desktop-typecheck-delivery.json) |
| 签名包界面 | 外部登录、退出、重新登录和浅深色均通过，13.165 秒 | [完整操作](assets/2026-11-23-claude-model-source/final-ui/ui-smoke.json)、[运行回执](assets/2026-11-23-claude-model-source/browser-delivery.json) |
| 实际 Electron 包 | 聊天、排队保护和重载等 10 项检查通过，24.300 秒 | [打包操作](assets/2026-11-23-claude-model-source/packaged-delivery/result.json) |
| 构建与安装 | 版本 20261123111209；构建 145.150 秒；4,116 个输入前后一致，严格签名通过，安装前后数据一致 | [构建](assets/2026-11-23-claude-model-source/package-final/build.json)、[安装](assets/2026-11-23-claude-model-source/installation-final.json)、[安装包核对](assets/2026-11-23-claude-model-source/installed-proof.json) |
| 本机账号准备 | 当前官方账号已启用；原员工绑定和模型未改；零聊天发送 | [准备记录](assets/2026-11-23-claude-model-source/account-preparation.json) |

测试进程组硬上限为 60 秒，均未超时；不同检查的数量独立统计。浏览器和登录子进程均已关闭，临时数据已清理。[界面输入指纹](assets/2026-11-23-claude-model-source/browser-final-inputs.json)将截图关联到最终签名包。

用户原图展示了旧默认连接的模型失败和重复显示。只读取证确认该次请求没有独立账号或供应商绑定，见[失败元数据](assets/2026-11-23-claude-model-source/failure-metadata.json)。

![用户提供的原问题](assets/2026-11-23-claude-model-source/before.png)

以下截图是隔离测试账号的签名包界面。外部离线 CLI 登录后，无需点“检测登录”或重载，状态自动更新；测试时钟跨过了 30 秒检查间隔。

![外部登录后自动同步，浅色](assets/2026-11-23-claude-model-source/final-ui/external-login-synced-light.png)

![外部登录后自动同步，深色](assets/2026-11-23-claude-model-source/final-ui/external-login-synced-dark.png)

退出后的对应状态见[退出同步截图](assets/2026-11-23-claude-model-source/final-ui/external-logout-synced.png)。这些截图中的演示身份不属于真实用户账号。

## 6. 怎么自己复核

实际使用时，在官方 Claude Code 完成登录，保持 Dravion 运行约 30 秒，再查看“模型与连接”中的账号状态。已经失败的旧消息保留，新消息使用当前官方账号。

开发复核需要已安装本仓库依赖及 Chrome。以下命令检查本机包及后台回归，测试受完整进程组硬超时保护。

```sh
cd /Users/dragonfly/codeproject/Dravion
node docs/reports/assets/2026-11-23-claude-model-source/bundle-proof.mjs \
  /Applications/Dravion.app reviewed-installed-proof
python3 docs/reports/assets/2026-11-23-claude-model-source/run-check.py \
  --cwd apps/desktop-client --label auth-review -- \
  node ../../node_modules/vitest/vitest.mjs run --config vitest.config.ts \
  test/claude-login-adoption.test.ts test/projection.test.ts
```

复核完整浏览器操作时，先提取上述已安装签名包的界面，再运行既有隔离脚本。复核截图写入构建目录，脚本会关闭本次浏览器、服务和 CLI 子进程。

```sh
node docs/reports/assets/2026-11-23-claude-model-source/bundle-proof.mjs \
  /Applications/Dravion.app reviewed-extraction --extract-renderer
DRAVION_SMOKE_RENDERER="$PWD/.build/claude-model-source-20261123/archive-7a90ff14e256/dist/renderer" \
DRAVION_SMOKE_OUTPUT="$PWD/.build/claude-model-source-20261123/review" \
  node --import tsx docs/reports/assets/2026-11-23-claude-model-source/ui-smoke.ts
```

## 7. 参考

本轮复用已有官方检测、工作区时钟、模型目录和隔离测试脚本，没有导入新的第三方模块。9 个源码文件的增量与指纹已归档，分支保持 desktop/scheduler-visuals，未提交或推送。

- [需求记录](../requirements.md#machine-claude-login-sync-20261123)与[CA 完成记录](../milestones/CA-claude-accounts.md#machine-login-sync-20261123)
- [任务增量](assets/2026-11-23-claude-model-source/changes.diff)与[源码指纹](assets/2026-11-23-claude-model-source/source-changes.json)
- [账号同步](../../apps/desktop-client/host/workspace-claude-accounts.ts)、[后台入口](../../apps/desktop-client/host/workspace-runtime.ts)、[消息投影](../../apps/desktop-client/host/projection.ts)
- [模型刷新](../../apps/desktop-client/renderer/model-source-refresh.ts)与[模型菜单](../../apps/desktop-client/renderer/SourceModelMenu.tsx)

正式入口仍为 `/Applications/Dravion.app`。旧应用保留在废纸篓，本次候选副本已移除；提取的界面和其他中间产物留在 `.build/claude-model-source-20261123/`，随构建目录清理，不作为持久证据。
