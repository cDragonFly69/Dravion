# Dravion 新版安装与旧包清理

日期：2026-11-08。范围：R18 桌面交付，承接 R65 导航与 R66 会话排版。

## 1. 一句话结论

新版已安装并正常启动，聊天与项目任务分类、按需详情和连续回车发送均已核对。旧版及已结束的临时验证应用移入废纸篓，原会话、员工数据和源码保留。

## 2. 已完成的工作

正式版本为 1.1.0，构建号 20261108031946，包含聊天／项目任务分类、按需详情、导航和短文案，以及后续发送接受结果修复。主程序和小组件构建号一致，严格签名通过；安装主程序 SHA-256 为 `6e900f9c71810b3d2b44a89938b4ebc47929b608913252c02969e28858cbf51e`，与已验证的待安装包一致。

安装前确认旧版为 0 执行、0 排队、0 等待，通过菜单快捷键正常退出，再替换应用。正式新版从 `/Applications/Dravion.app` 启动，实际进程路径、原生“关于”窗口和会话分类均已核对；隐藏安装副本已改名为正式包。

已将 34 个旧包和已退出的临时应用移入废纸篓，逐项记录原路径、版本和恢复位置，累计普通文件大小 8,491,432,835 字节，约 8.49 GB。废纸篓没有清空，该数值不表示已释放相同磁盘空间。源码、测试、长期报告、构建依赖和用户数据目录保留。

另一验证会话仍在使用同版本的导航 QA 应用及最新发行源包，本轮保留这些正在使用的文件。正式旧版、本轮安装验证应用、旧发布包与旧备份均已移走；没有结束其他会话或清空其夹具数据。

## 3. 验证范围

最终包的隔离私聊实测：Shift+Enter 插入换行，切换员工、设置再回到会话，两行草稿完整恢复；连续 Return 两次并长按 900 毫秒后，数据库恰好保存一条用户消息，原生输入框清空且发送按钮不可用。测试使用独立数据目录和 `/usr/bin/false` 执行器，没有发送真实模型消息。

升级前 18,631 个用户数据文件在启动后均存在，工作数据库各表记录数量一致，其中消息为 121 条、对象为 74 条。启动产生的状态、额度缓存、数据库 WAL 和输入历史正常写入单独记录，不把运行中数据误报为逐字节不变。本轮没有修改应用源码，因此沿用既有自动测试与构建证据，补做最终包原生回归、安装检查和数据保留核对。

真实模型端到端调用和系统拼音候选窗不在本轮安装验收范围；此前自动组合态测试不能替代它们。这里记录的是已完成的键盘提交、消息落库、应用启动和清理结果。

## 4. 证据

版本、签名、主程序进程和实际安装时间见 [安装记录](assets/2026-11-08-desktop-install-cleanup/installation.json)，分类与默认详情状态见 [正式界面核对](assets/2026-11-08-desktop-install-cleanup/installed-ui-smoke.json)。下图只包含“关于”窗口，不保存真实聊天正文。

![正式安装版本](assets/2026-11-08-desktop-install-cleanup/installed-about.jpg)

键盘操作和参数化 SQLite 核对见 [最终发送回归](assets/2026-11-08-desktop-install-cleanup/return-regression.json)，两行草稿和发送后状态保存为 [草稿 AX](assets/2026-11-08-desktop-install-cleanup/return-regression-draft-ax.txt)、[发送后 AX](assets/2026-11-08-desktop-install-cleanup/return-regression-sent-ax.txt)。下图使用隔离夹具，只证明原生发送和清空状态。

![连续回车只保存一条消息](assets/2026-11-08-desktop-install-cleanup/return-regression.jpg)

旧包原路径、构建号、移动后位置与字节数见 [清理清单](assets/2026-11-08-desktop-install-cleanup/cleanup.json)。源码和既有证据保留情况见 [保留文件清单](assets/2026-11-08-desktop-install-cleanup/preserved-file-hashes.json) 与 [最终校验](assets/2026-11-08-desktop-install-cleanup/preservation-check.json)。用户数据只记录数量和变动文件名，见 [数据保留核对](assets/2026-11-08-desktop-install-cleanup/user-data-preservation.json)，没有复制其正文或凭据。

## 5. 自己复核

在这台 Mac 的终端运行以下命令，可以查看构建号、验证签名和主程序摘要。预期构建号为 20261108031946，签名验证退出码为 0，摘要与上文相同。

```sh
/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' /Applications/Dravion.app/Contents/Info.plist
codesign --verify --deep --strict /Applications/Dravion.app
shasum -a 256 /Applications/Dravion.app/Contents/MacOS/Relay
```

旧应用可从废纸篓中的 `Dravion-old-builds-20261108` 文件夹恢复。本轮未清空废纸篓，未提交或推送代码。

## 6. 参考

安装承接 [导航实施报告](2026-11-08-navigation-implementation.md) 与 [会话排版报告](2026-11-08-session-layout.md)。原生全量登记 546 项、544 项通过及 2 项条件跳过，仓库验证 231 项通过；后续发送接受结果补测 24 项通过、1 项条件跳过。具体测试性质与耗时保留在各自报告，未将早期中间包重复发送的失败证据覆盖为通过。

需求与交付记录见 [R18／R65／R66](../requirements.md)、[桌面阶段记录](../milestones/D-desktop-client.md) 和 [前端阶段记录](../milestones/E-frontend-integration.md)。本轮安装和清理不改变既有业务规则。
