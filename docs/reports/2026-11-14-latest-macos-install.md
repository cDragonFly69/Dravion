# 最新 macOS 安装与旧应用清理

日期：2026-11-14。对应 R82、ADR-061，以及已确认的唯一正式安装入口要求。

## 1. 一句话结论

最新版 Dravion 已安装并打开，旧应用副本已移入废纸篓，可重复安装的 DMG 已生成并验证。

## 2. 做完了什么

当前工作区重新生成了 `0.1.0／20261114153107`，正式应用为 `/Applications/Dravion.app`。新包包含上一轮 DeepSeek 多 MCP 生命周期修复；安装包内适配脚本与实际回归测试的源码一致。

[下载文件夹中的 DMG](/Users/dragonfly/Downloads/Dravion-0.1.0-20261114153107-mac-arm64.dmg) 大小约 289 MB，适用于 Apple Silicon Mac。镜像包含 Dravion 和 Applications 快捷入口；已只读挂载，核对签名、构建号和两个主要可执行产物的摘要，再正常卸载。

替换的旧安装和两份额外构建副本共三份，均移入 `/Users/dragonfly/.Trash/Dravion-latest-install-20261114153107/`。构建与 DMG 制作过程中的临时 App 已删除；应用目录、桌面、下载、已知备份位置、临时目录和本仓库的最终扫描仅发现当前正式安装。废纸篓沿用原有保留规则。

## 3. 验证边界

安装切换前后，297 条消息、126 条任务及员工、连接、路由、模型策略配置摘要一致，数据库检查正常。应用重新打开后出现新的用户会话活动，运行中消息、任务和配置摘要随后变化；最终实时快照不再作为“安装前后相同”的证据，也没有回滚运行中的数据。核对过程见[实时数据复核](assets/2026-11-14-latest-macos-install/live-data-followup.json)。

界面验证使用实际签名包和隔离数据，没有调用在线模型。上轮全仓 `npm run verify` 在 60 秒上限中止；本轮未修改产品业务源码，也未重复全仓测试，不将本次安装验证记为全仓测试通过。相关限制见[上一轮修复报告](2026-11-14-dsh-mcp-lifecycle.md)。

## 4. 证据

以下证据来自本轮构建、安装和核对。源码指纹在构建前后及交付核对时一致，覆盖 3,533 个输入文件。

| 检查 | 结果与证据 |
| --- | --- |
| 重新打包与签名 | 79.303 秒完成，严格签名通过；[构建记录](assets/2026-11-14-latest-macos-install/build.json)、[源码指纹](assets/2026-11-14-latest-macos-install/source-inputs.json) |
| 类型与 MCP 回归 | 桌面类型检查通过，真实 DSH 测试 4 项通过、0 跳过；[类型检查](assets/2026-11-14-latest-macos-install/typecheck.json)、[回归记录](assets/2026-11-14-latest-macos-install/dsh-tests.json) |
| 签名包运行 | 17.413 秒通过启动、两轮聊天、历史重载、主题、浏览器和退出清理；[运行记录](assets/2026-11-14-latest-macos-install/smoke.json) |
| DMG | 镜像校验、只读挂载、包内签名和构建一致性通过；[镜像记录](assets/2026-11-14-latest-macos-install/installer.json) |
| 安装与旧版清理 | [安装记录](assets/2026-11-14-latest-macos-install/installation.json)、[副本清理](assets/2026-11-14-latest-macos-install/cleanup.json)、[最终应用清单](assets/2026-11-14-latest-macos-install/apps-after.json) |
| 交付状态 | 正式主进程与原生宿主各一份，无调试参数；[最终核对](assets/2026-11-14-latest-macos-install/final-check.json) |

下面是当前签名包使用隔离数据的浅色首页；另有[深色聊天截图](assets/2026-11-14-latest-macos-install/packaged-chat-dark.png)。截图证明该包实际运行，不代表私人会话或在线模型的执行结果。

![当前签名包的隔离首页](assets/2026-11-14-latest-macos-install/packaged-home-light.png)

扫描保留了两个无关应用的 plist 解析异常和一个系统临时挂载目录异常，未处理这些应用或目录。调试端口 59469 已关闭，镜像已卸载，临时 App 与测试数据已清理；见[工具资源核对](assets/2026-11-14-latest-macos-install/package-fix-and-cleanup.json)和[临时产物清理](assets/2026-11-14-latest-macos-install/temporary-cleanup.json)。

## 6. 用户怎么自己复核

应用已经打开。需要再次安装时，打开上述 DMG，将 Dravion 拖到 Applications。以下命令可在本机终端核对构建号、签名和镜像完整性。

```sh
defaults read /Applications/Dravion.app/Contents/Info CFBundleVersion
codesign --verify --deep --strict /Applications/Dravion.app
hdiutil verify /Users/dragonfly/Downloads/Dravion-0.1.0-20261114153107-mac-arm64.dmg
```

构建号应为 `20261114153107`。DMG 的 SHA-256 为 `9614547055b6a9d579b6042f3127644aca0088f9cea02637b178187ddf82862a`。

## 7. 参考

本轮复用已有[打包程序](assets/2026-11-13-browser-source-learning-fix/package-verified-macos.py)、[安装程序](assets/2026-11-13-browser-source-learning-fix/install-verified-macos.py)和[扫描程序](assets/2026-11-13-browser-reading-and-app-cleanup/scan-apps.py)。[副本清理程序](assets/2026-11-14-latest-macos-install/cleanup-app-copies.py)将已有清理检查改为接收本轮清单与安装记录，保留身份、版本和进程检查。

完整参数、摘要和结果已保存在本报告资产目录；长构建与测试日志留在 `/tmp/dravion-latest-install-20261114-153037/checks/`，可随临时目录清理。完成记录见 [U 阶段](../milestones/U-universal-desktop.md#latest-macos-install-20261114)。保留当前分支和已有工作区改动，未提交或推送。
