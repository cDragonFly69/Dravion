# 桌面端重新打包安装与旧构建清理

日期：2026-11-06。范围：R18（打包与安装），延续 R57、R58。

## 1. 一句话结论

新版 Dravion 已用当前工作区代码重新打包、安装到“应用程序”文件夹并正常运行；旧版本和全部构建产物已删除，本机只剩 `/Applications/Dravion.app` 一个 Dravion 应用。

## 2. 做完了什么

这次打包包含了本会话（Bot 改名、失败重试、本机 Agent 记忆）和另一个会话（R56 私人管家界面等）当前未提交的全部改动。安装前用同一份代码跑了全部原生测试，385 项通过。

- 安装：构建号 20261106162919，替换了原来安装的 20261105204010。安装后严格签名校验通过，主程序校验和与新包一致。
- 运行：已从 `/Applications/Dravion.app` 启动，主程序和小组件都在运行。
- 清理：删除 `platforms/desktop/release/`（17 个旧版本和两个界面验证包，共 19 个应用包）、`platforms/desktop/.build/`（编译缓存与小组件中间产物），以及一份 88 KB 的旧 Xcode 构建日志，合计释放约 8.52 GB。

删除前先关掉了两个旧进程：另一个会话留下的界面验证窗口（它用的是隔离的测试数据），以及旧版的小组件。原来安装的旧版主程序当时没有在运行。

## 3. 没做完什么

`.build/` 删掉之后，下一次构建或跑测试要从头编译，会比平时慢几分钟，这是清理的代价，不需要额外操作。

另一个会话如果还要用 `release/personal-butler-ui` 之类的验证包，需要它重新打包。

## 4. 证据

清理范围、大小、构建号和校验和记录在 [cleanup-result.json](assets/2026-11-06-desktop-reinstall-cleanup/cleanup-result.json)。用 Spotlight 按应用 Bundle ID 搜索，并在 `~/codeproject`、桌面、下载和“应用程序”里查找 `Dravion*.app`，结果都只有 `/Applications/Dravion.app`。

## 6. 用户怎么自己复核

```sh
/usr/libexec/PlistBuddy -c "Print CFBundleVersion" /Applications/Dravion.app/Contents/Info.plist   # 20261106162919
codesign --verify --deep --strict /Applications/Dravion.app && echo OK
mdfind "kMDItemCFBundleIdentifier == '$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' /Applications/Dravion.app/Contents/Info.plist)'"
ls /Users/dragonfly/codeproject/Dravion/platforms/desktop/release   # 不存在
```

## 7. 参考

上一次同类清理见 `docs/reports/2026-11-05-desktop-install-cleanup.md`；本次包含的功能见 `docs/reports/2026-11-06-bot-retry-and-agent-memory.md`；完成记录见 `docs/milestones/D-desktop-client.md` 末节。
