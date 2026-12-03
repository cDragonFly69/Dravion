# Tavro 历史构建清理与桌面安装

最新版 Tavro 已重新安装并从桌面打开。正式应用位于 `/Applications/Tavro.app`，桌面的 `Tavro.app` 是指向它的快捷方式。版本为 `1.4.214-local.1795968123278.c276d0b22a8a`，与通过模型菜单验收的版本一致。[安装与窗口回执](assets/2026-11-30-tavro-install-cleanup/install-result.json)

## 清理结果

清理了 56 项，逐项列入清单并检查进程占用。其中包括 29 份旧主应用，以及 9 个经检查只包含旧 Dravion.app 的 ZIP。下面的数量按清理路径统计，每个打包目录只计一次。[原始清单](assets/2026-11-30-tavro-install-cleanup/plan.json)

| 位置 | 已清理 | 内容 |
| --- | ---: | --- |
| 项目与临时构建目录 | 45 项 | 24 个打包目录、6 份回滚 App，以及历史编译输出、旧辅助程序和残留空壳 |
| 系统应用程序目录 | 2 份 | 旧 Dravion 主应用和隐藏的 Dravion Code Bridge 安装副本 |
| 历史备份目录 | 9 个 | 只含旧 App 的 ZIP，周围的配置、数据库和会话备份保留 |

清理前逐项统计的磁盘占用合计约 41.02 GiB。APFS 可以共享文件数据，此数是各路径占用之和。上游官方 Orca 使用独立签名，继续保留。[工程构建](assets/2026-11-30-tavro-install-cleanup/builds-result.json) · [旧安装](assets/2026-11-30-tavro-install-cleanup/installed-result.json) · [打包归档](assets/2026-11-30-tavro-install-cleanup/archives-result.json)

## 安装与复核

安装器先核对正式包的版本、ASAR 和代码签名，再将已校验的副本放到同一卷。原进程正常退出后，安装器原子替换应用并再次验签。从桌面启动后，macOS 观测到新版进程的一个可见窗口。[原签名包](assets/2026-11-29-model-picker-reference/package-result.json) · [安装回执](assets/2026-11-30-tavro-install-cleanup/install-result.json)

双击桌面的 Tavro 即可打开本次安装。需要核对入口时，在 Finder 选中桌面图标并显示原身，会定位到应用程序目录的 Tavro。[最终核对](assets/2026-11-30-tavro-install-cleanup/verification.json) · [阶段记录](../milestones/OT-desktop.md#tavro-install-cleanup-20261130)
