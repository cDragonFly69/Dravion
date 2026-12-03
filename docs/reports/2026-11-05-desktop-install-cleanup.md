# D 最新版安装与历史构建清理

日期：2026-11-05

范围：R18 桌面应用交付，包含本轮已完成的 R48 组件改动。

## 1. 一句话结论

最新版已安装并正常启动，历史发布包和编译缓存已清理。磁盘可用空间实际增加约 15.16 GB。

## 2. 做完了什么

应用安装在 `/Applications/Dravion.app`，版本为 1.1.0，构建号为 `20261105173049`。已从安装目录启动，在“关于 Dravion”中核对版本，然后返回主窗口。主程序和 Widget 均使用安装目录中的文件。

清理覆盖本仓库、Dravion-oss、迁移前的 agent-console 原生目录、临时导出副本及一个 Dravion 工作树，共删除 29 个旧应用包和 15 处生成目录。按目录占用统计删除 15.84 GB；按文件系统清理前后的可用字节数计算，实际增加 15.16 GB，均采用十进制 GB。

853 个构建输入文件和 397 个既有报告、证据文件的 SHA-256 前后一致。任务数据、源码及可复用的打包依赖保留；最新版没有在仓库中另留一份重复应用包。

## 4. 证据

本轮重新执行正式打包、签名校验、安装和真实启动检查。构建与安装信息见 [验证记录](assets/2026-11-05-desktop-install-cleanup/verification.json)、[构建摘要](assets/2026-11-05-desktop-install-cleanup/build-summary.txt) 和 [安装后签名校验](assets/2026-11-05-desktop-install-cleanup/final-signature.txt)。主应用与 Widget 的构建号一致，两个 Info.plist 校验通过。

本轮未修改应用源码，未重复运行自动测试。同日上一轮的 397 项原生测试、231 项仓库测试均通过，原始摘要保存在 [R48 测试记录](assets/2026-11-05-notch-edge-peek/test-summary.txt)。本轮的真实启动检查证明安装包能打开、版本一致，不扩大此前的交互验收结论。

删除路径、旧包版本、清理前后空间和保留文件校验见 [清理清单](assets/2026-11-05-desktop-install-cleanup/cleanup-result.json)。旧 Widget 注册已移除，系统中该 Widget 只保留安装版的注册。

下图来自安装版的真实“关于”窗口。

![已安装的 Dravion 版本与构建号](assets/2026-11-05-desktop-install-cleanup/installed-about.png)

## 6. 怎么自己复核

在这台 Mac 的终端执行以下命令，可检查版本、签名和主程序校验和。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/MacOS/Relay
```

构建号应为 `20261105173049`，签名命令应成功退出，SHA-256 应为：

```text
2dc0626de0df362e0d5f3be0b3228a65568aa68facda135df3703dec19e1eac1
```

## 7. 参考

完整记录在 [D 桌面客户端完成记录](../milestones/D-desktop-client.md) 的“最新版安装与旧构建清理”一节。组件改动见 [R48 贴边优化报告](2026-11-05-notch-edge-peek.md)，打包入口为 [bundle.py](../../platforms/desktop/Scripts/bundle.py)。

本轮保留 `desktop/scheduler-visuals` 分支及已有改动，未提交或推送。历史构建目录中的临时日志、截图和测试副本随缓存清理，已归档到报告目录的证据全部保留。
