# Dravion 最新应用重建、清理与内存实测

日期：2026-11-09。范围：R18／D 桌面端的本机构建、正式安装、旧产物清理和资源占用检查。

## 1. 一句话结论

当前源码已重新构建为 Release 版并更新到正式应用，能够正常打开。旧应用副本和过期构建缓存已清理，聊天记录、任务和配置核对完整。

## 2. 做完了什么

**更新正式应用。** 已安装 1.1.0，构建号 `20261109131641`。正式应用与最新发行包的主程序哈希一致，均通过严格深度签名校验。构建前后核对的 976 个源码和资源文件没有增删或变化。本次没有修改业务代码。

**清理旧产物。** 删除 50 份旧 App 和一份过期的冻结构建缓存，按各目录 `du` 占用合计 14.93 GiB。发行目录只保留最新 App，正式安装也保留。当前 SwiftPM 缓存、依赖、冻结源码快照、永久报告与用户数据未删除。APFS 克隆可能共享磁盘块，这个数字不是精确的物理空间释放量。

**测量当前内存。** 13:30 的三次采样中，主程序物理内存占用为 183.1–183.2 MiB，小组件为 14.0–17.2 MiB；最后一次合计约 197.3 MiB。当时无 Agent 调用执行或排队。主程序自本次启动以来记录的峰值约 1.0 GiB，空闲值不能代表执行任务时的峰值。

磁盘上的单份 App 占用 251.70 MiB，常规文件字节合计为 263,149,413 字节（十进制约 263.15 MB）。内存与安装体积是两个不同指标。

## 3. 验证边界

本次验证覆盖打包、签名、正式启动、状态保留和清理结果，没有重新执行真实模型或视频任务，也没有重新跑原生全量测试。此前终端报告记录的原生全量时序超时不在本次修复范围，不能把这次成功打包称为所有业务场景均已通过。

## 4. 证据

以下证据保存在仓库，包含构建身份、验证结果、清理清单和实测值；没有复制正式用户数据库、聊天内容或配置原文。

| 检查 | 结果与证据 |
| --- | --- |
| Release 构建 | 构建成功，签名及 plist 校验通过；[构建摘要](assets/2026-11-09-desktop-rebuild-cleanup-memory/build.json) |
| 源码一致性 | 976 个文件完全一致；[校验结果](assets/2026-11-09-desktop-rebuild-cleanup-memory/source-verification.json) |
| 仓库验证 | 边界、许可、类型检查及 28 个文件／231 项测试通过，命令耗时 19.075 秒；[机器结果](assets/2026-11-09-desktop-rebuild-cleanup-memory/repository-check.json)、[摘要](assets/2026-11-09-desktop-rebuild-cleanup-memory/validation-summary.txt) |
| 安装与启动 | 已正常退出旧进程，安装并打开新版，原生窗口显示 7 位员工、0 执行／0 排队；[安装记录](assets/2026-11-09-desktop-rebuild-cleanup-memory/install.json) |
| 历史与设置 | 146 条消息、39 项委派、29 项任务及其状态分布保持一致；角色、连接、路由、模型策略、项目、分组语义一致；[安装后核对](assets/2026-11-09-desktop-rebuild-cleanup-memory/formal-state-after.json) |
| 旧产物清理 | 50 份旧 App 和一份冻结缓存已删除，清理前确认无进程从中运行；[清单](assets/2026-11-09-desktop-rebuild-cleanup-memory/cleanup-plan.json)、[结果](assets/2026-11-09-desktop-rebuild-cleanup-memory/cleanup-result.json) |
| 内存与体积 | 三次物理内存及 RSS 采样；[内存](assets/2026-11-09-desktop-rebuild-cleanup-memory/memory-after.json)、[安装包](assets/2026-11-09-desktop-rebuild-cleanup-memory/packages-after.json) |

内存主要采用 `vmmap` 的 Physical footprint 口径；`ps` 的 RSS 包含另一种驻留页统计，不能直接与它混用。此轮主程序 RSS 为 183.9–206.0 MiB，进程 RSS 相加还可能重复统计共享页。以上为空闲即时值，随页面、缓存和任务变化。

完整临时构建日志在 `/tmp/dravion-rebuild-20261109/bundle.log`，会随临时目录清理；必要结论、既有警告类别和签名结果已留在本报告的永久证据目录。两份本次及前轮创建的临时私有配置快照已删除。

## 6. 怎么自己复核

在当前 Mac 打开 Dravion 后，可以用以下只读命令查看版本、签名和磁盘占用。活动监视器中也可分别检查 Relay 主进程与 PulseWidget 小组件；执行 Agent 任务时应另计客户端子进程。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
du -sh /Applications/Dravion.app
ps -axo pid=,rss=,comm= | rg '/Applications/Dravion.app/'
```

如需复核物理内存，将上一步查到的 Relay 进程号代入 `vmmap -summary <进程号>`，读取 `Physical footprint`。不要将虚拟地址空间大小当作实际内存占用。

## 7. 参考

本次属于发布维护，沿用现有桌面端构建与数据边界。过程没有提交、推送或切换分支，用户已有源码改动保持。

- [D 桌面端完成记录](../milestones/D-desktop-client.md)
- [桌面端构建约定](../../platforms/desktop/AGENTS.md)
- [现有打包脚本](../../platforms/desktop/Scripts/bundle.py)
- [本机终端验证及已知原生测试限制](2026-11-09-local-terminal.md)
- [呈现规范](../reporting.md)
