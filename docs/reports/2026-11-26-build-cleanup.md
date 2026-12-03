# Dravion 历史构建清理

已打开正式安装的 Dravion `20261126223726`。清理完成后再次确认应用进程仍在运行，安装包通过严格签名校验。[最终复核](assets/2026-11-26-build-cleanup/verified.json)

共删除 50 个旧 App，其中 35 个来自废纸篓，15 个来自本仓库的构建和发布目录。39 项构建路径已清理，另移除了只剩打包元数据的旧发布目录，以及已空的 Dravion 废纸篓备份目录。清理前后，可用磁盘空间增加约 90 GB。清理范围为当前仓库的生成产物与已核实的旧 Dravion App，保留源码、依赖、业务数据和报告。[旧 App 清单](assets/2026-11-26-build-cleanup/old-apps.json) · [构建产物回执](assets/2026-11-26-build-cleanup/artifacts-final.json)

构建清理首次被两个以仓库根目录为工作目录的 WorkBuddy 进程拦截。重新检查它们的命令参数和打开文件，确认均未引用清理目标后继续。两个 WorkBuddy 进程继续运行。[首次清理回执](assets/2026-11-26-build-cleanup/artifacts.json)
