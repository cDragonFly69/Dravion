# 命令失败原因与修复

日期：2026-11-25。范围：R18／R29／R33／R78／R82／R96，聊天工具回执及截图所涉项目的验证入口。

## 1. 当前结论

截图中确实有失败命令，但不是每个操作都失败。已查明各自原因，修复测试配置，提供通过沙箱验证的本地校验构建入口；新版客户端已安装并运行，会直接显示具体错误，并正确区分明确中断。历史失败如实保留。

## 2. 查清了什么、改了什么

截图对应一轮共有 22 次工具操作，20 次完成、2 次失败。后续补跑验证一轮共有 29 次操作，24 次完成、5 次失败。统计按每个工具 ID 的最后回执去重，未把增量输出重复计数；原始会话、数据库和失败记录均未改写。

| 原因 | 处理 |
| --- | --- |
| Vitest 的 runner 加载方式不提供 `__dirname`，原配置引用它导致测试启动失败 | 使用相对当前配置文件的 ESM 路径，验证默认与 runner 两种入口 |
| 一次性 Python 命令把 JSON 数组当对象调用 `.get()` | 定位为生成的临时脚本错误，不是客户端执行器异常；保留具体 `AttributeError` |
| 凭猜测读取依赖文件，路径不存在，另有 zsh 通配符无匹配 | 保留缺文件与通配符错误；本次定位使用实际安装文件清单 |
| 构建被中断，退出码 130 | 保留原始退出码；新回执明确报告中断时，单独显示和计数，不再被非零退出码覆盖 |
| Taro 远程配置规范校验在沙箱内发生原生崩溃，Promise 未返回，最终超时 | 同一调用在普通环境和官方沙箱对照复现；新增显式本地规范校验入口，微信与 H5 构建均通过 |

客户端的失败操作行现在会显示例如 `退出码 1：ReferenceError: __dirname is not defined`。只有一个失败的操作组也直接展示该摘要；多个失败仍逐条保留。点击后可查看完整命令、栈和原始输出，后续成功的命令不会抹掉之前的失败。

截图所涉 `pipinew1/pipinew` 项目新增 `npm run build:weapp:local` 与 `npm run build:h5:local`。这两个入口先使用当前 Taro doctor 自带的本地规范验证实际配置，校验失败或异常立即阻止构建；成功后才跳过重复的远程规范获取，原微信产物检查继续运行。入口和边界已写入该项目 `docs/build-validation.md`。

截图里的 `codex_analytics::client` 是使用统计发送警告，独立于命令回执。它现在显示为“使用统计发送失败”，原文仍可展开；没有把模型请求错误隐藏为统计问题，也不以此宣称整轮调用成功。

## 3. 修复边界

本次不会把历史失败改成成功。退出码 130 或 124 本身不足以证明谁中断了进程或哪个计时器触发，因此只有执行器明确报告中断时才单独归类；其它记录继续保留失败状态和具体输出。

Taro 的原生依赖仍存在沙箱兼容问题。本地规范校验使用已安装版本自带的规范，不代表已经取得远程最新规范；未全局放宽 Codex 沙箱。普通构建仍沿用上游远程校验，在受限环境应使用新增的 `:local` 入口；取消环境变量即可恢复上游行为。没有修改依赖目录或用户的全局配置。

临时 Python 脚本与猜错的文件路径不属于客户端源码，无法通过修改客户端保证模型今后每条临时命令正确。本次保留这些真实失败，并让具体原因可见；不伪造重试成功或自动改写模型命令。

## 4. 证据

调查只读了有关调用的回执，仓库保留的是脱敏计数与合成复现，未复制用户数据库、会话日志或凭据。[调查摘要](assets/2026-11-25-command-failures/investigation-summary.json)记录两轮计数及错误类别。

定向宿主测试 193 项、界面测试 7 项通过，覆盖错误摘录、已知退出码、未知错误、明确中断、成功输出含错误关键词、历史回执和完整详情。原生回执测试 30 项通过。[定向结果](assets/2026-11-25-command-failures/targeted.json)及[原生测试](assets/2026-11-25-command-failures/native-tests.txt)保留命令与结果。

项目配置修复后，两种 Vitest 加载方式均通过 32 项测试，类型检查通过。在官方 Codex 禁网沙箱的隔离副本中，微信完整构建 56.964 秒通过，H5 27.356 秒通过；缺少配置字段和非法校验模式均明确失败。详见[项目验证说明](assets/2026-11-25-command-failures/project-validation/validation-summary.md)与[六文件补丁](assets/2026-11-25-command-failures/project-validation/pipinew-command-fixes.patch)。原项目构建产物和已有业务改动保持。

聊天界面 675 项、消息与附件接口 120 项通过；类型检查与桌面构建通过。仓库 `npm run verify` 通过 1959 项、跳过 1 项。证据分别见[聊天回归](assets/2026-11-25-command-failures/chat-validation/verification.json)、[构建](assets/2026-11-25-command-failures/desktop-build/verification.json)及[仓库校验](assets/2026-11-25-command-failures/repository-validation/verification.json)。

签名包版本为 `0.1.0 / 20261125205955`，4,280 个源码输入在构建前后保持一致。签名校验通过，包内应用未作后续修改；只调整验收脚本对单条操作的定位并增加可读截图，已单独记录[构建后验收脚本差异](assets/2026-11-25-command-failures/accepted-post-build-changes.json)。[构建回执](assets/2026-11-25-command-failures/package-2/build.json)保留完整摘要。

新版已安装到 `/Applications/Dravion.app` 并启动，安装版与已验收包一致，主进程和原生宿主均正常运行，没有调试参数。[安装记录](assets/2026-11-25-command-failures/installation.json)为 `passed / verified`；安装前后 388 条消息、174 项分工及配置、知识、附件摘要保持一致，数据库检查为 `ok`。旧版已移入废纸篓中的本轮备份目录，未清空废纸篓。

实际签名包验收两轮通过，最终一轮 21.048 秒，覆盖私聊、群聊、浅深色、窄窗口、日志展开、失败与成功并存、中断和历史重载。[窗口结果](assets/2026-11-25-command-failures/window-final/result.json)与[清理回执](assets/2026-11-25-command-failures/window-final/fixture-cleanup.json)记录隔离进程和目录清理。这些截图使用合成失败回执，缺文件命令真实执行，未调用付费模型或操作日常会话。

![浅色：折叠操作直接显示错误原因](assets/2026-11-25-command-failures/window-final/command-failures-light-collapsed.png)

![深色：展开后查看命令、退出码和原始错误](assets/2026-11-25-command-failures/window-final/command-failures-dark-reloaded.png)

验收保留失败记录：首次打包被另一构建修改宿主元数据的保护检查终止，待并行构建结束后重新生成稳定签名包；首次窗口脚本只定位操作组，漏掉已正确显示的单条失败，修正定位后用同一包复验通过。它们分别记录在 `package/package.log` 与 `window-development.log`，没有伪装为通过。

## 5. 自己复核

在已有依赖的本机仓库执行以下命令，验证脚本为测试进程组设置 60 秒硬超时；新的证据目录应避免覆盖此前结果。

```sh
cd /Users/dragonfly/codeproject/Dravion
python3 scripts/verify-dsh-desktop.py --suite markdown --evidence-dir .build/command-failure-recheck
python3 platforms/desktop/Scripts/test.py --locked --filter 'ToolActivityTests|WorkforceProgressTests'
```

打开聊天里的一条失败操作，检查折叠时的具体错误，点击展开核对命令和输出；重载后应保留相同结果。旧的未知中断仍按原失败回执显示。

## 6. 参考

实现复用原有执行投影与工具详情，没有新建执行器或另一份状态来源。具体代码见 `apps/desktop-client/shared/execution-failure.ts`、`apps/desktop-client/shared/execution-activity.ts`、`apps/desktop-client/shared/execution-notices.ts`、`apps/desktop-client/host/projection.ts` 和 `platforms/desktop/Sources/RelayCore/Workforce/WorkforceProgress.swift`。

第三方前端改动已登记于 `third_party/openmausbot-ui/DRAVION-PATCHES.md` 与 `patch-manifest.json`，保留原始来源和许可证。本次未提交或推送，保留工作区原有改动；[U 阶段完成记录](../milestones/U-universal-desktop.md#command-failures-20261125)包含交付及验证口径。
