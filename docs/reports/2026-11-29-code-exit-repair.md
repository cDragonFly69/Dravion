# Code 工作台退出阻塞修复

日期：2026-11-29（Asia/Shanghai）
范围：R97／ADR-077 的本机 Code 工作台退出与恢复流程。

## 结论

退出被拦住，是因为 Code 扩展没有报告文件状态，Dravion 无法判断是否还有未保存内容。旧版缺少连接超时和恢复入口，因而一直要求等待。现在可明确看到连接异常并重启 Code；取消重启、保存文件及正常退出已通过验证，新包已生成。

## 做完了什么

**补齐连接异常状态。** 扩展在工作台地址可用后 30 秒仍未连接，会显示恢复提示；断线也不再误报为“已就绪”。连接后来恢复时，继续接收真实文件状态，清除异常提示。

**提供可取消的恢复操作。** 使用原有“重启 Code”确认流程恢复同一文件夹，提醒用户先保存能保存的修改。取消不会卸载编辑器。状态未知或有草稿仍不能直接关闭，未新增强制退出或自动信任目录的路径。

**核实当前版本。** 排查时用户进程仍运行 `1.4.214-local.20261128.free-model-routing`。独立修复包版本为 `1.4.214-local.20261129.code-exit-repair`，位于 [Dravion.app](../../.dravion/code-exit-repair/package/mac-arm64/Dravion.app)。没有替换或关闭用户当前应用。

## 仍未确定的部分

实际故障目录的日志只有扩展宿主启动记录，没有 Dravion 桥接激活或连接记录。扩展清单允许未信任工作区，同版本新配置和明确的 Restricted Mode 均能连接，因此不能把信任状态当作已确认根因。首次未激活的具体触发条件，现有日志不足以确定。

恢复测试证明的是先保存到磁盘、再重启后文件仍在；没有承诺任意未备份草稿都能恢复。没有操作真实账号、调用模型或强行结束用户的旧版进程。使用新包前，应先在旧编辑器中保存修改。

## 证据

验证使用固定 1440×960 视口、临时 HOME 和合成文件，窗口始终隐藏。诊断摘要和补丁均在仓库内，原始用户日志没有复制进报告。

| 验证 | 结果与证据 |
| --- | --- |
| 旧包对照 | 对临时桥接扩展注入未激活故障，复现退出被拦、没有恢复入口；[结果](assets/2026-11-29-code-exit-repair/old-build-reproduction/result.json) |
| 修复后完整流程 | 超时提示、取消保留内容、保存后重启、再次保护草稿、干净退出均通过，实际进程退出码 0；[结果](assets/2026-11-29-code-exit-repair/verified-process-exit/result.json) |
| 定向回归 | 2 文件／17 项通过，覆盖连接期限、迟到连接、未知草稿和恢复授权；[回执](assets/2026-11-29-code-exit-repair/target-tests.json) |
| 增量门禁 | 42 类中 34 类通过，包含格式、lint、类型和关联测试；8 类失败为已有同步调用、本地化、定时器及 React 编译问题；[分析](assets/2026-11-29-code-exit-repair/gate-analysis.json) · [原文](assets/2026-11-29-code-exit-repair/gate-final.txt) |
| 构建与包 | 生产构建、Web 投影、标准打包及包内终端检查通过；签名通过，1339 个 renderer 文件、468 个 main 文件、1 个 preload 与构建一致；[包回执](assets/2026-11-29-code-exit-repair/package-result.json) |
| 最终包运行 | Restricted Mode 下正常连接，窗口关闭且进程退出码 0；[结果](assets/2026-11-29-code-exit-repair/packaged-restricted/result.json) |

连接失败时，编辑器仍可保存，顶部有明确的恢复入口。以下截图来自故障注入的隐藏验证，不是用户原工作区。

![连接异常及重启入口](assets/2026-11-29-code-exit-repair/verified-process-exit/connection-recovery.png)

恢复后仍保护新增草稿；保存后才完成退出。

![未保存编辑阻止关闭](assets/2026-11-29-code-exit-repair/verified-process-exit/dirty-close-blocked.png)

初次门禁及打包被沙箱禁止监听本机 socket；在既有授权环境下重跑后，关联测试与标准打包通过。一次验证误以 Playwright 的 `close` 事件判断进程退出，改为核对真实退出码后通过；该驱动已定向回收。[清理记录](assets/2026-11-29-code-exit-repair/interrupted-cleanup.json)

## 自行复核

本机需已有 Node 24、pnpm 12.18.0、仓库依赖、Code runtime 和桌面构建。新证据目录必须尚未用于其他测试；命令会启动隐藏应用并自动清理临时配置。桌面验证需可监听本机 socket 的环境。

```sh
cd /Users/dragonfly/codeproject/Dravion
export PATH="$PWD/.dravion/orca-toolchain/node_modules/.bin:$PATH"
ORCA_BACKGROUND_LAUNCH=1 timeout -k 10 180 node_modules/.bin/tsx \
  docs/reports/assets/2026-11-29-code-exit-repair/probe-code-exit.ts \
  out /private/tmp/code-exit-review --missing-bridge
```

## 参考

本轮只复用仓内扩展桥、恢复确认、窗口关闭协调和既有验证脚本，没有导入外部源码。11 个产品文件的补丁排除了并发的生图区文档及本地化改动。

- [诊断摘要](assets/2026-11-29-code-exit-repair/diagnosis.json)
- [产品补丁](assets/2026-11-29-code-exit-repair/source-changes.diff)与[源码指纹](assets/2026-11-29-code-exit-repair/source-changes.json)
- [R97 需求](../requirements.md#r97-code-exit-repair-20261129)及[OT 完成记录](../milestones/OT-desktop.md#code-exit-repair-20261129)

保留当前分支和其他任务改动，没有提交、推送或修改真实 Git 暂存区。
