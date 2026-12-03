# ACP 核对与工作区清理报告

日期：2026-11-20。范围：R18／R26／R29／R82／R96 的协议核对、确认未使用源码和本机构建产物清理。

## 1. 一句话结论

Dravion 已使用 ACP，使用位置是平台沙箱执行链路；当前桌面 DSH 使用自己的桥接。已删除确认未引用的预览代码、旧参考克隆和重复构建产物，相关回归与桌面构建通过。另一项桌面打包仍使用共享构建目录，该部分保留。

## 2. 做完了什么

### ACP 的实际位置

平台任务由 Temporal Activity 调用沙箱宿主，再通过 ACP 与 Agent 通信。下面列出当前调用链的直接证据，表明它是保留中的实际实现；本轮没有启动线上沙箱。

| 代码 | 用途 |
| --- | --- |
| [task-activities.ts](../../apps/orchestrator/src/task-activities.ts) | 调用 `runInSandbox` |
| [run-in-sandbox.ts](../../apps/runtime-host/src/run-in-sandbox.ts) | 把沙箱输入输出转换为 ACP NDJSON 流 |
| [acp-session.ts](../../apps/runtime-host/src/acp-session.ts) | 使用官方 SDK 初始化、建立会话、发送提示、记录事件及取消 |
| [runtime-host/package.json](../../apps/runtime-host/package.json)、[Pi Dockerfile](../../agents/pi/Dockerfile) | 固定 ACP SDK 2.0.2，并安装 `pi-acp` |

当前桌面前端通过本机 HTTP／SSE 连接 Workspace 业务层。DSH 的 [Workspace 适配](../../apps/runtime-host/src/workspace-dsh.ts)、[桌面桥接](../../apps/runtime-host/dsh/desktop-bridge.mjs)和 [RPC 通道](../../apps/runtime-host/dsh/wire.mjs)使用自身的 JSONL／JSON-RPC 消息与 SessionController；不能把这些连接统称为 ACP。整体职责见[当前架构说明](2026-11-20-current-architecture-overview.md)。

### 删除确认没有使用的代码

删除 OpenMausBot 顶层十个独立预览入口，共 1,265 行。删除前检索产品、测试、构建脚本及文档，只发现文件自身和来源清单记录；实际桌面入口仍使用原 `main.tsx`。文件名、原始摘要和行数见[删除清单](assets/2026-11-20-workspace-cleanup/removed-previews.json)。

同时移除桌面投影、用量页、设置页、工作页、工作流测试、ACP 宿主及上游 App 中的未使用导入或辅助函数。ACP 行为保持；上游原始清单、许可和 NOTICE 保留，删除与 App 修改摘要写入[补丁清单](../../third_party/openmausbot-ui/patch-manifest.json)。

### 减少旧目录和重复产物

仓库根的 `test/` 是独立 Lancer 参考克隆；Dravion 的 `tests/` 和各模块测试目录继续保留。删除前确认其工作树干净、无 stash、本地提交均被已有远端跟踪引用覆盖、无活动进程使用；固定提交和源文件摘要保存在[删除回执](assets/2026-11-20-workspace-cleanup/reference-checkout.json)。该检查使用本机 Git 信息，没有重新连接远端。

另删除错误位置的 Swift 构建目录、Windows 下载缓存和旧 Electron 编译产物。[产物回执](assets/2026-11-20-workspace-cleanup/obsolete-builds.json)记录实际删除的三个目录，删除前活动进程检查为空。

| 删除类别 | 删除前分配空间 |
| --- | ---: |
| 独立 Lancer 参考克隆 | 1,799,352,320 字节 |
| 重复或旧构建产物 | 1,821,761,536 字节 |
| 合计 | 3,621,113,856 字节，约 3.62 GB／3.37 GiB |

空间口径是删除前文件系统分配块之和；没有把源码行数、其他会话的清理结果或本轮被保护规则拦截的目录算入。它不等于 APFS 可用空间必然增加的精确数值。

### 保留仍然有用途的模块

现有桌面构建实际引用 Windows 目录中的进程、模型、工作区与共享类型代码，也引用 Super-agent 业务核心。[构建输入证据](assets/2026-11-20-workspace-cleanup/build-inputs.json)保存这些路径，并确认十个删除的预览入口均不在构建输入中。

Swift 原生工具和未迁移兼容路径、平台 API／Temporal／ACP、管理后台、模型与工具网关、已复用的 Lancer 模块均继续保留。完整上游源码按复用约定保留；本轮没有把所有导出但未在默认入口执行的代码认定为无用。

### 让后续清理可重复执行

扩展已有[清理脚本](../../scripts/clean-build-artifacts.py)，从根 TypeScript 引用清单取得编译目录，并支持重复指定 `--target`。默认仍只预览；删除要求永久回执，并检查目标白名单、跟踪文件、符号链接、活动进程和路径身份。重复目标会去重，源码、依赖、运行 sidecar、日常数据及交付报告不进入自动清理范围。

README、架构入口和来源登记已说明当前桌面与平台服务的关系，避免继续把完整服务端部署当作个人桌面的必装入口。

## 3. 保留范围与未执行的验证

验证后尝试清理共享构建目录时，另一会话已启动主题与权限配色的桌面打包。脚本检测到活动进程后拒绝删除，已删除数量为零，见[拦截回执](assets/2026-11-20-workspace-cleanup/verification-builds.json)。这部分构建产物和 Windows 历史 smoke 输出保留；无需用户现在处理，打包完成后可用同一入口重新预览。

本轮没有重新安装应用，没有启动真实模型／线上沙箱，也没有执行 Windows／Linux 实机验收。测试和构建只能证明对应代码路径及当前编译通过，不代表这些独立环境已经验证；本次清理无需用户提供账号或设备。

## 4. 证据

所有回执与日志都保存在本报告同名 assets 目录。验证各自带命令、耗时、退出码及相关文件摘要，专项测试与全仓测试有重叠，不把两组数量相加。

| 验证 | 结果与证据 |
| --- | --- |
| 全仓 `npm run verify` | 23.319 秒通过；Vitest 116 文件、1,484 项通过，3 文件、10 项跳过；边界、许可、架构、类型检查及 6 项清理测试通过。[回执](assets/2026-11-20-workspace-cleanup/repository-final/verification.json)／[日志](assets/2026-11-20-workspace-cleanup/repository-final/output.txt) |
| ACP、桌面投影、工作流专项 | 3 文件、165 项通过，6.190 秒；使用协议与业务夹具。[回执](assets/2026-11-20-workspace-cleanup/focused/verification.json)／[日志](assets/2026-11-20-workspace-cleanup/focused/output.txt) |
| 桌面类型检查与构建 | 分别 1.894 秒、18.058 秒通过；保留现有大分块警告。[回执](assets/2026-11-20-workspace-cleanup/desktop/verification.json)／[构建日志](assets/2026-11-20-workspace-cleanup/desktop/2.txt) |

全仓首轮因已有架构清单过期失败，保存[原失败回执](assets/2026-11-20-workspace-cleanup/repository/verification.json)与[日志](assets/2026-11-20-workspace-cleanup/repository/output.txt)。执行现有 `npm run architecture:snapshot` 刷新到 60 条路由、88 个 Zod schema 后，完整重跑通过；没有改写失败记录。后端测试进程组均设置 60 秒硬超时。

工作区有其他任务同时修改图标与主题。开始时保存了 188 个既有已修改跟踪文件的[摘要基线](assets/2026-11-20-workspace-cleanup/baseline.json)，最终核对见[交付核对](assets/2026-11-20-workspace-cleanup/final-validation.json)。其他任务的改动保留，不把该基线称为全仓备份；构建结果只对应各自执行时的源码。

本轮 App 与删除入口的来源摘要核对通过，98 个文档链接有效。上游补丁清单另有四个非本批修改文件的摘要与现状不一致，已记入交付核对，未覆盖其他任务内容；本轮不宣称整个上游补丁清单全部一致。

## 6. 怎么自己复核

前置条件为本机仓库、Git、rg、Python 3 和当前已安装的 Node／npm 依赖。以下清理命令只预览；测试及构建会重新生成可删除的编译产物。

```sh
cd /Users/dragonfly/codeproject/Dravion
rg -n 'runInSandbox|runAcpSession|@agentclientprotocol' apps/orchestrator/src apps/runtime-host/src apps/runtime-host/package.json
npm run clean:build
npm run clean:build -- --target packages/workspace-core/dist
python3 -B scripts/clean-build-artifacts.test.py
npm run verify
npm run typecheck -w @dravion/desktop-client
npm run build -w @dravion/desktop-client
```

执行实际删除时，额外传 `--apply --report` 和尚不存在的回执路径；确认没有活动构建后才会执行。脚本的范围固定，不能用该参数删除任意源码目录。

## 7. 参考

需求、完成记录和来源分别记录在以下文档。本轮未提交或推送，工作保留在原分支；DSH 整体阶段状态不因这次清理改变。

- [需求记录](../requirements.md)
- [DSH 阶段清理完成记录](../milestones/DSH-local-first.md#workspace-cleanup-20261120)
- [当前架构说明](2026-11-20-current-architecture-overview.md)
- [源码来源登记](../source-provenance.md)
- [上游补丁说明](../../third_party/openmausbot-ui/DRAVION-PATCHES.md)
